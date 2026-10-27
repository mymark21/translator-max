'use client';

import Script from 'next/script';
import { useSubscription } from '@/contexts/SubscriptionContext';
import AD_CONFIG from '@/lib/adConfig';

export default function AdSenseScript() {
  const { isPro, resolved } = useSubscription();

  if (!isPro && resolved) {
    return (
      <Script
        id="google-adsense"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CONFIG.CLIENT_ID}`}
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
    );
  }

  return null;
}
