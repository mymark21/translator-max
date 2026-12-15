import { NextRequest } from 'next/server';
import OpenAI from 'openai';
import { verifyFirebaseIdToken } from '../../../lib/firebaseVerify';
import { getClientIp, logAiRequest } from '../../../lib/requestMeta';
import { serverUserDailyLimit } from '../../../lib/serverRateLimit';

export const runtime = 'nodejs';

const MAX_TITLE_CHARS = 120;
const MAX_DESCRIPTION_CHARS = 1000;
const MAX_RULES_CHARS = 4000;
const DAILY_LIMIT_PER_USER = 10;

function jsonError(error: string, status: number, extra?: Record<string, unknown>) {
  return new Response(JSON.stringify({ error, ...extra }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export async function POST(req: NextRequest) {
  try {
    const { title, description, rules, idToken } = (await req.json().catch(() => ({}))) as {
      title?: unknown;
      description?: unknown;
      rules?: unknown;
      idToken?: unknown;
    };
    const clientIp = getClientIp(req);

    // This endpoint calls the model directly, so it requires a signed-in
    // Firebase user (the create page is already login-gated) and a per-user
    // daily cap. It previously accepted anonymous callers with unbounded input.
    if (typeof idToken !== 'string' || !idToken) {
      return jsonError('AUTH_REQUIRED', 401);
    }
    const user = await verifyFirebaseIdToken(idToken);
    if (!user) {
      return jsonError('INVALID_TOKEN', 401);
    }

    if (typeof title !== 'string' || typeof rules !== 'string' || !title.trim() || !rules.trim()) {
      return jsonError('title and rules are required', 400);
    }
    const desc = typeof description === 'string' ? description : '';
    if (
      title.length > MAX_TITLE_CHARS ||
      desc.length > MAX_DESCRIPTION_CHARS ||
      rules.length > MAX_RULES_CHARS
    ) {
      return jsonError('INPUT_TOO_LONG', 400, {
        maxTitleChars: MAX_TITLE_CHARS,
        maxDescriptionChars: MAX_DESCRIPTION_CHARS,
        maxRulesChars: MAX_RULES_CHARS,
      });
    }

    const limit = serverUserDailyLimit(user.uid, 'generate_translator', DAILY_LIMIT_PER_USER);
    if (limit.limited) {
      logAiRequest({
        route: '/api/generate-translator',
        status: 'blocked',
        ip: clientIp,
        uid: user.uid,
        inputChars: rules.length,
        detail: 'DAILY_LIMIT',
      });
      return jsonError('DAILY_LIMIT', 429, { retryAfter: limit.retryAfter });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return jsonError('AI API key missing', 500);
    }

    const startedAt = Date.now();
    logAiRequest({
      route: '/api/generate-translator',
      status: 'start',
      ip: clientIp,
      tier: 'verified',
      uid: user.uid,
      inputChars: rules.length,
    });

    const openai = new OpenAI({
      apiKey,
      baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
    });

    const prompt = `You are helping design a custom AI text translator. Based on the user's rough input, produce two things:

1. ENHANCED_RULES: A detailed, precise system prompt (in English) that instructs an AI to act as this translator. It should be comprehensive, cover edge cases, and clearly define the translation style and behavior. Write it in second person ("You are..."). 2-5 paragraphs.

   CRITICAL: The rules must make clear that the AI's job is to TRANSFORM or TRANSLATE the input text — not to respond to it conversationally, answer questions, or react to its content. The AI must always output the transformed result directly, without explanations or preamble.

2. DESCRIPTION: A short, engaging description (2-3 sentences) for end users explaining what this translator does.

User Input:
- Name: ${title}
- Description: ${desc || '(not provided)'}
- Rules: ${rules}

Respond in this exact format:
ENHANCED_RULES:
<the enhanced rules here>

DESCRIPTION:
<the description here>`;

    let stream;
    try {
      stream = await openai.chat.completions.create({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        stream: true,
        temperature: 0.7,
        max_tokens: 800,
      });
    } catch (modelErr) {
      logAiRequest({
        route: '/api/generate-translator',
        status: 'error',
        ip: clientIp,
        uid: user.uid,
        ms: Date.now() - startedAt,
        detail: 'upstream_error',
      });
      throw modelErr;
    }

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        let outputChars = 0;
        let failed = false;
        let detail: string | undefined;
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              outputChars += content.length;
              controller.enqueue(encoder.encode(content));
            }
          }
        } catch (err) {
          failed = true;
          detail = err instanceof Error ? err.message.slice(0, 160) : 'stream_error';
          controller.error(err);
        } finally {
          logAiRequest({
            route: '/api/generate-translator',
            status: failed ? 'error' : 'done',
            ip: clientIp,
            uid: user.uid,
            inputChars: rules.length,
            outputChars,
            ms: Date.now() - startedAt,
            ...(detail ? { detail } : {}),
          });
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Internal Server Error' }), { status: 500 });
  }
}
