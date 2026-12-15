import { NextRequest } from 'next/server';
import OpenAI from 'openai';
import { MAX_OUTPUT_TOKENS_BY_TIER } from '../../../../lib/proPlan';
import { TRUNCATION_NOTICE } from '../../../../lib/truncationNotice';
import {
  guardTranslation,
  releaseQuotaForFailure,
} from '../../../../lib/translationGuard';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { text, rules, idToken } = (await req.json().catch(() => ({}))) as {
      text?: string;
      rules?: string;
      idToken?: string;
    };

    if (!text || !rules) {
      return new Response('Bad Request', { status: 400 });
    }

    const guard = await guardTranslation(text, idToken);
    if (!guard.ok) {
      return guard.response;
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      await releaseQuotaForFailure(guard.quota);
      return new Response('API key missing', { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
    });

    const systemPrompt = `${rules}

IMPORTANT INSTRUCTION: Your task is to transform or translate the user's input text according to the style and rules defined above. Do NOT respond conversationally to the input. Do NOT answer questions or react to the content. Simply output the transformed/translated result directly. Do not add explanations, introductions, or quotation marks around the result.`;

    let stream;
    try {
      stream = await openai.chat.completions.create({
        model: process.env.AI_MODEL || 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text },
        ],
        stream: true,
        temperature: 0.7,
        max_tokens: MAX_OUTPUT_TOKENS_BY_TIER[guard.identity.tier],
      });
    } catch (modelErr) {
      await releaseQuotaForFailure(guard.quota);
      throw modelErr;
    }

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          let truncated = false;
          for await (const chunk of stream) {
            const choice = chunk.choices[0];
            if (choice?.finish_reason === 'length') truncated = true;
            const content = choice?.delta?.content || '';
            if (content) controller.enqueue(encoder.encode(content));
          }
          if (truncated) controller.enqueue(encoder.encode(TRUNCATION_NOTICE));
        } catch (err) {
          controller.error(err);
        } finally {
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
