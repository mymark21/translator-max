'use client';

import Script from 'next/script';
import { useSubscription } from '@/contexts/SubscriptionContext';
import AD_CONFIG from '@/lib/adConfig';
import { shouldLoadAdSense } from '@/lib/adGuard';

type WindowWithAdsenseBoot = Window & { __tmAdsenseInjected?: boolean };

export default function AdSenseScript() {
  const { isPro, resolved, statusError } = useSubscription();

  // Fail closed: if subscription check is unresolved, errored, or active Pro,
  // load nothing so Pro members never download AdSense or receive Auto ads.
  const shouldLoad = shouldLoadAdSense({ isPro, resolved, statusError });

  // The synchronous <head> boot script (app/layout.tsx) may have already injected
  // #google-adsense at t = 0ms for guests. `shouldLoad` is always false during SSR
  // and the initial hydration render (resolved starts false), so this client-only
  // DOM read can never cause a hydration mismatch.
  const alreadyBooted =
    shouldLoad &&
    typeof document !== 'undefined' &&
    (Boolean(document.getElementById('google-adsense')) ||
      Boolean((window as WindowWithAdsenseBoot).__tmAdsenseInjected));

  if (shouldLoad && !alreadyBooted) {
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
