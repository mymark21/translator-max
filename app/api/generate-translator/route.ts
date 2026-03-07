import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { email, title, description, rules } = await req.json();

    if (!email || !title || !rules) {
      return NextResponse.json({ error: 'email, title, and rules are required' }, { status: 400 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'AI API key missing' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
    });

    const prompt = `You are helping create a custom text translator tool. Based on the user's input below, write a clear, engaging, and accurate description (2-4 sentences) for this translator. The description should explain what the translator does, what style or transformation it applies, and who might find it useful. Be specific and natural.

Translator Name: ${title}
User's Description: ${description || '(not provided)'}
Translation Rules: ${rules}

Write only the description text, nothing else.`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 300,
    });

    const generatedDescription = completion.choices[0]?.message?.content?.trim() || '';

    // Save to D1 via Cloudflare Worker
    const workerRes = await fetch('https://translator-api.tangchijin.workers.dev/api/user-translators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, title, description: generatedDescription, rules }),
    });

    if (!workerRes.ok) {
      const err = await workerRes.json() as { error?: string };
      return NextResponse.json({ error: err.error || 'Failed to save translator' }, { status: 500 });
    }

    const result = await workerRes.json() as { success: boolean; slug: string };
    return NextResponse.json({ success: true, slug: result.slug, description: generatedDescription });

  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal Server Error' }, { status: 500 });
  }
}
