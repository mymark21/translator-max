import { NextResponse } from 'next/server'
import AD_CONFIG from '@/lib/adConfig'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (AD_CONFIG.PROVIDER === 'mediavine') {
    // Mediavine manages this site's ads.txt (the file contains the Journey
    // manager line plus Mediavine's own authorized sellers). Serve it from our
    // own origin so crawlers that do not follow redirects can still read it.
    try {
      const res = await fetch(AD_CONFIG.MEDIAVINE_ADS_TXT_URL, {
        next: { revalidate: 3600 },
      })
      if (res.ok) {
        const body = await res.text()
        return new NextResponse(body, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
          },
        })
      }
    } catch (error) {
      console.warn('[ads.txt] Failed to fetch Mediavine ads.txt:', error)
    }

    // Fallback: Mediavine accepts a redirect to its hosted ads.txt.
    return NextResponse.redirect(AD_CONFIG.MEDIAVINE_ADS_TXT_URL, 302)
  }

  const body =
    process.env.ADS_TXT_CONTENT ??
    'google.com, pub-8051200444440795, DIRECT, f08c47fec0942fa0'

  return new NextResponse(body, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

