import { NextRequest } from 'next/server';
import OpenAI from 'openai';
import { MAX_OUTPUT_TOKENS_GENERIC_BY_TIER } from '../../../../lib/proPlan';
import { TRUNCATION_NOTICE } from '../../../../lib/truncationNotice';
import {
  guardTranslation,
  releaseQuotaForFailure,
} from '../../../../lib/translationGuard';
import { getClientIp, logAiRequest } from '../../../../lib/requestMeta';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      text?: string;
      sourceLanguage?: string;
      sourceLanguageCode?: string;
      targetLanguage?: string;
      targetLanguageCode?: string;
      idToken?: string;
    };
    const {
      text,
      sourceLanguage,
      sourceLanguageCode,
      targetLanguage,
      targetLanguageCode,
      idToken,
    } = body || {};

    void sourceLanguageCode;
    void targetLanguageCode;
    const clientIp = getClientIp(req);

    if (!text || !targetLanguage) {
      return new Response('Bad Request', { status: 400 });
    }

    const guard = await guardTranslation(text, idToken, { clientIp });
    if (!guard.ok) {
      logAiRequest({
        route: '/api/translate/generic',
        status: 'blocked',
        ip: clientIp,
        inputChars: text.length,
        detail: String(guard.response.status),
      });
      return guard.response;
    }

    const startedAt = Date.now();
    logAiRequest({
      route: '/api/translate/generic',
      status: 'start',
      ip: clientIp,
      tier: guard.identity.tier,
      uid: guard.identity.uid,
      inputChars: text.length,
    });

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      await releaseQuotaForFailure(guard.quota);
      return new Response('Translation failed: API key is missing.', { status: 500 });
    }

    const autoDetect = !sourceLanguage || sourceLanguageCode === 'auto';
    const direction = autoDetect
      ? `Detect the language and translate the following text to ${targetLanguage}.`
      : `Translate the following text from ${sourceLanguage} to ${targetLanguage}.`;

    const instruction = `${direction} Provide only the translation without any additional explanations, brackets, or quotes.`;

    const openai = new OpenAI({
      apiKey,
      baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
    });

    let stream;
    try {
      stream = await openai.chat.completions.create({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: 'You are a professional translator. Respond with only the translated text.' },
          { role: 'user', content: `${instruction}\n\n${text}` },
        ],
        stream: true,
        temperature: 0.3,
        max_tokens: MAX_OUTPUT_TOKENS_GENERIC_BY_TIER[guard.identity.tier],
      });
    } catch (modelErr) {
      await releaseQuotaForFailure(guard.quota);
      throw modelErr;
    }

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        let outputChars = 0;
        let failed = false;
        let detail: string | undefined;
        try {
          let truncated = false;
          for await (const chunk of stream) {
            const choice = chunk.choices[0];
            if (choice?.finish_reason === 'length') truncated = true;
            const content = choice?.delta?.content || '';
            if (content) {
              outputChars += content.length;
              controller.enqueue(encoder.encode(content));
            }
          }
          if (truncated) controller.enqueue(encoder.encode(TRUNCATION_NOTICE));
        } catch (err) {
          failed = true;
          detail = err instanceof Error ? err.message.slice(0, 160) : 'stream_error';
          controller.error(err);
        } finally {
          logAiRequest({
            route: '/api/translate/generic',
            status: failed ? 'error' : 'done',
            ip: clientIp,
            tier: guard.identity.tier,
            uid: guard.identity.uid,
            inputChars: text.length,
            outputChars,
            ms: Date.now() - startedAt,
            ...(detail ? { detail } : {}),
          });
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        ...guard.headers,
      },
    });
  } catch (err: any) {
    return new Response(err?.message || 'Internal Server Error', { status: 500 });
  }
}
