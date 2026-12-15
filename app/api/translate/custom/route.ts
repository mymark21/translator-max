import { NextRequest } from 'next/server';
import {
  STREAM_RESPONSE_HEADERS,
  createStreamWithRetry,
  getOpenAIClient,
  isAbortLikeError,
  isTransientAiError,
} from '../../../../lib/aiClient';
import { MAX_OUTPUT_TOKENS_BY_TIER } from '../../../../lib/proPlan';
import { TRUNCATION_NOTICE } from '../../../../lib/truncationNotice';
import {
  guardTranslation,
  releaseQuotaForFailure,
} from '../../../../lib/translationGuard';
import { getClientIp, logAiRequest } from '../../../../lib/requestMeta';

export const runtime = 'nodejs';

/**
 * Client-supplied custom rules are sent as the system prompt. The largest
 * built-in translator prompt is <5k chars, so 8k leaves headroom for custom
 * translators while blocking use of this endpoint as an unlimited free LLM.
 */
const MAX_CUSTOM_RULES_CHARS = 8000;

function jsonError(error: string, status: number, extra?: Record<string, unknown>) {
  return new Response(JSON.stringify({ error, ...extra }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const { text, rules, idToken } = (await req.json().catch(() => ({}))) as {
      text?: string;
      rules?: string;
      idToken?: string;
    };
    const clientIp = getClientIp(req);

    if (typeof text !== 'string' || typeof rules !== 'string' || !text || !rules) {
      return new Response('Bad Request', { status: 400 });
    }

    if (rules.length > MAX_CUSTOM_RULES_CHARS) {
      return jsonError('RULES_TOO_LONG', 400, { maxChars: MAX_CUSTOM_RULES_CHARS });
    }

    const guard = await guardTranslation(text, idToken, {
      clientIp,
      extraChars: rules.length,
    });
    if (!guard.ok) {
      logAiRequest({
        route: '/api/translate/custom',
        status: 'blocked',
        ip: clientIp,
        inputChars: text.length,
        rulesChars: rules.length,
        detail: String(guard.response.status),
      });
      return guard.response;
    }

    const startedAt = Date.now();
    logAiRequest({
      route: '/api/translate/custom',
      status: 'start',
      ip: clientIp,
      tier: guard.identity.tier,
      uid: guard.identity.uid,
      inputChars: text.length,
      rulesChars: rules.length,
    });

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      await releaseQuotaForFailure(guard.quota);
      return new Response('API key missing', { status: 500 });
    }

    const openai = getOpenAIClient(
      apiKey,
      process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1'
    );

    const systemPrompt = `${rules}

IMPORTANT INSTRUCTION: Your task is to transform or translate the user's input text according to the style and rules defined above. Do NOT respond conversationally to the input. Do NOT answer questions or react to the content. Simply output the transformed/translated result directly. Do not add explanations, introductions, or quotation marks around the result.`;

    let streamHandle: Awaited<
      ReturnType<typeof createStreamWithRetry<AsyncIterable<any>>>
    >;
    try {
      streamHandle = await createStreamWithRetry(
        (signal) =>
          openai.chat.completions.create(
            {
              model: process.env.AI_MODEL || 'deepseek-chat',
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: text },
              ],
              stream: true,
              temperature: 0.7,
              max_tokens: MAX_OUTPUT_TOKENS_BY_TIER[guard.identity.tier],
            },
            { signal }
          ),
        req.signal
      );
    } catch (modelErr) {
      await releaseQuotaForFailure(guard.quota);
      throw modelErr;
    }

    const { stream, cleanup } = streamHandle;
    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        let outputChars = 0;
        let failed = false;
        let detail: string | undefined;
        try {
          let truncated = false;
          for await (const chunk of stream) {
            if (req.signal.aborted) break;
            const choice = chunk.choices[0];
            if (choice?.finish_reason === 'length') truncated = true;
            const content = choice?.delta?.content || '';
            if (content) {
              outputChars += content.length;
              controller.enqueue(encoder.encode(content));
            }
          }
          if (truncated && !req.signal.aborted) {
            controller.enqueue(encoder.encode(TRUNCATION_NOTICE));
          }
        } catch (err) {
          failed = true;
          detail = err instanceof Error ? err.message.slice(0, 160) : 'stream_error';
          if (outputChars === 0) {
            await releaseQuotaForFailure(guard.quota);
          }
          controller.error(err);
        } finally {
          cleanup();
          logAiRequest({
            route: '/api/translate/custom',
            status: failed ? 'error' : 'done',
            ip: clientIp,
            tier: guard.identity.tier,
            uid: guard.identity.uid,
            inputChars: text.length,
            rulesChars: rules.length,
            outputChars,
            ms: Date.now() - startedAt,
            ...(detail ? { detail } : {}),
          });
          if (!failed) {
            controller.close();
          }
        }
      },
    });

    return new Response(readable, {
      headers: {
        ...STREAM_RESPONSE_HEADERS,
        ...guard.headers,
      },
    });
  } catch (err: any) {
    if (isAbortLikeError(err) || req.signal.aborted) {
      return new Response('Request aborted', { status: 499 });
    }
    if (isTransientAiError(err)) {
      return new Response('Service is experiencing high demand. Please retry in a moment.', {
        status: 503,
      });
    }
    return new Response(err?.message || 'Internal Server Error', { status: 500 });
  }
}
