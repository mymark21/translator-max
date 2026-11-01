'use client';

import Script from 'next/script';
import { useSubscription } from '@/contexts/SubscriptionContext';
import AD_CONFIG from '@/lib/adConfig';

export default function AdSenseScript() {
  const { isPro, resolved, statusError } = useSubscription();

  // Fail closed: if the subscription check errored we do not know whether the
  // visitor pays, so load nothing. Showing an Auto ads anchor to a Pro user is
  // a worse outcome than a free user missing one pageview of ads.
  if (!isPro && resolved && !statusError) {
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
