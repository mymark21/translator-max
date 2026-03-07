import { NextRequest } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { title, description, rules } = await req.json() as { title: string; description?: string; rules: string };

    if (!title || !rules) {
      return new Response(JSON.stringify({ error: 'title and rules are required' }), { status: 400 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'AI API key missing' }), { status: 500 });
    }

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
- Description: ${description || '(not provided)'}
- Rules: ${rules}

Respond in this exact format:
ENHANCED_RULES:
<the enhanced rules here>

DESCRIPTION:
<the description here>`;

    const stream = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: prompt }],
      stream: true,
      temperature: 0.7,
      max_tokens: 800,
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
    return new Response(JSON.stringify({ error: err?.message || 'Internal Server Error' }), { status: 500 });
  }
}
