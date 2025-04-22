import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { email, title, description, rules, is_pass } = await req.json();
    const apiUrl = `${process.env.NEXT_PUBLIC_NOCODB_API_URL || ''}/api/v2/tables/mfxs5e70utzlxwu/records`;
    
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xc-token': process.env.NEXT_PUBLIC_NOCODB_API_TOKEN || '',
      },
      body: JSON.stringify({
        email,
        title,
        description,
        rules,
        is_pass
      })
    });

    if (!res.ok) {
      const error = await res.text();
      return NextResponse.json({ success: false, error }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Unknown error' }, { status: 500 });
  }
} 