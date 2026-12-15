import { NextResponse } from 'next/server'

export const dynamic = 'force-static'

export function GET() {
  const body =
    process.env.ADS_TXT_CONTENT ??
    'google.com, pub-8051200444440795, DIRECT, f08c47fec0942fa0'

  return new NextResponse(body, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

