'use client';

import Script from 'next/script';
import { useSubscription } from '@/contexts/SubscriptionContext';
import AD_CONFIG from '@/lib/adConfig';
import { shouldLoadAdSense } from '@/lib/adGuard';

export default function AdSenseScript() {
  const { isPro, resolved, statusError } = useSubscription();

  // Fail closed: if subscription check is unresolved, errored, or active Pro,
  // load nothing so Pro members never download AdSense or receive Auto ads.
  if (shouldLoadAdSense({ isPro, resolved, statusError })) {
    return (
      <Script
        id="google-adsense"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CONFIG.CLIENT_ID}`}
        crossOrigin="anonymous"
        strategy="lazyOnload"
      />
    );
  }

  return null;
}
