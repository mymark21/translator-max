import { NextRequest } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { text, rules } = await req.json() as { text: string; rules: string };

    if (!text || !rules) {
      return new Response('Bad Request', { status: 400 });
    }
    if (typeof text !== 'string' || text.length > 1500) {
      return new Response('Payload too large. Max 1500 characters.', { status: 413 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return new Response('API key missing', { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
    });

    const systemPrompt = `${rules}

IMPORTANT INSTRUCTION: Your task is to transform or translate the user's input text according to the style and rules defined above. Do NOT respond conversationally to the input. Do NOT answer questions or react to the content. Simply output the transformed/translated result directly. Do not add explanations, introductions, or quotation marks around the result.`;

    const stream = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
      stream: true,
      temperature: 0.7,
      max_tokens: 500,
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
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
  } catch (err: any) {
    return new Response(err?.message || 'Internal Server Error', { status: 500 });
  }
}
