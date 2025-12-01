import { NextResponse } from 'next/server'

export function GET() {
  const body =
    process.env.ADS_TXT_CONTENT ??
    'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0'

  return new NextResponse(body, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

