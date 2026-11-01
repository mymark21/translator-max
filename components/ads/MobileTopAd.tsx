'use client';

import { useEffect, useState } from 'react';
import AdSlot from './AdSlot';
import AD_CONFIG from '@/lib/adConfig';
import { useSubscription } from '@/contexts/SubscriptionContext';

/**
 * First-screen mobile unit, rendered between the page title block and the
 * translator card. Runs edge to edge ("通栏") and uses AdSense's full-width
 * responsive mode, so the creative fills the screen width.
 *
 * Two deliberate choices:
 * - AdSense forbids hidden ad containers, so instead of CSS-hiding the unit on
 *   desktop (like the below-the-fold slots do) we never mount it there.
 * - The server already reserves the slot height, so the late AdSense fill
 *   cannot push the tool card down (CLS).
 *
 * Height: 100px is the shallowest standard banner. Anything taller (250+) pushes
 * the input behind the pinned action bar on a real phone viewport, and the big
 * rectangle belongs below the tool instead, where it costs no first-screen space.
 * The slot is rendered as a fixed 320x100 unit, not responsive `auto`: a
 * responsive unit treats the 100px reserve as a floor and is free to fill a
 * 390x390 creative on a phone, which is exactly what used to blow up the fold.
 * 320x100 is a standard mobile banner, so AdSense fills the height exactly;
 * the slot is centered and leaves a small gutter on wider phones.
 */
const MOBILE_QUERY = '(max-width: 1023px)'; // Tailwind's lg breakpoint - 1
const RESERVED_HEIGHT = 100;

export default function MobileTopAd() {
  const { isPro, resolved } = useSubscription();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Pro users get no ad and no blank gap.
  if (resolved && isPro) return null;

  return (
    // -mx-4/-mx-6 cancel the page container's px-4/px-6 so the slot reaches
    // both screen edges; a block box with negative margins grows to match.
    <div className="mb-1.5 -mx-4 sm:-mx-6 lg:hidden">
      <div className="w-full" style={{ minHeight: RESERVED_HEIGHT }}>
        {isMobile && (
          <AdSlot
            slot={AD_CONFIG.SLOTS.MOBILE_TOP}
            fixedWidth={320}
            fixedHeight={RESERVED_HEIGHT}
            minHeight={RESERVED_HEIGHT}
            className="w-full"
          />
        )}
      </div>
    </div>
  );
}
