import { NextRequest } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({})) as { text?: string; sourceLanguage?: string; sourceLanguageCode?: string; targetLanguage?: string; targetLanguageCode?: string };
    const { text, sourceLanguage, sourceLanguageCode, targetLanguage, targetLanguageCode } = body || {};

    if (!text || !targetLanguage) {
      return new Response('Bad Request', { status: 400 });
    }
    if (typeof text !== 'string' || text.length > 1500) {
      return new Response('Payload too large. Max 1500 characters.', { status: 413 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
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

    const stream = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: 'You are a professional translator. Respond with only the translated text.' },
        { role: 'user', content: `${instruction}\n\n${text}` },
      ],
      stream: true,
      temperature: 0.3,
      max_tokens: 1000,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) controller.enqueue(encoder.encode(content));
          }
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
      },
    });
  } catch (err: any) {
    return new Response(err?.message || 'Internal Server Error', { status: 500 });
  }
}
