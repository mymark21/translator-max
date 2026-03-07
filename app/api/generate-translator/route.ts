import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { title, description, rules } = await req.json();

    if (!title || !rules) {
      return NextResponse.json({ error: 'title and rules are required' }, { status: 400 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'AI API key missing' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
    });

    const prompt = `You are helping design a custom AI text translator. Based on the user's rough input, produce two things:

1. ENHANCED_RULES: A detailed, precise system prompt (in English) that instructs an AI to act as this translator. It should be comprehensive, cover edge cases, and clearly define the translation style and behavior. Write it in second person ("You are..."). 2-5 paragraphs.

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

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 800,
    });

    const output = completion.choices[0]?.message?.content?.trim() || '';

    const rulesMatch = output.match(/ENHANCED_RULES:\n([\s\S]*?)\n\nDESCRIPTION:/);
    const descMatch = output.match(/DESCRIPTION:\n([\s\S]*?)$/);

    const enhancedRules = rulesMatch?.[1]?.trim() || rules;
    const generatedDescription = descMatch?.[1]?.trim() || '';

    return NextResponse.json({ success: true, enhancedRules, description: generatedDescription });

  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal Server Error' }, { status: 500 });
  }
}
