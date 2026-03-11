import { NextResponse } from 'next/server';

export async function GET() {
  const siteKey = process.env.TURNSTILE_SITE_KEY || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  if (!siteKey) {
    return NextResponse.json(
      { error: 'Turnstile site key is not configured.' },
      {
        status: 500,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  return NextResponse.json(
    { siteKey },
    {
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
