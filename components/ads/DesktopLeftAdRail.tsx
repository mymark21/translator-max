'use client';

import AdSlot from './AdSlot';
import AD_CONFIG from '@/lib/adConfig';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { shouldHideAdContainer } from '@/lib/adGuard';

interface DesktopLeftAdRailProps {
  className?: string;
}

/**
 * Wide-desktop (>=1536px / 2xl) sticky left 300x600 companion rail paired with
 * the right sidebar rail. Uses the dedicated TRANSLATOR_DESKTOP_SIDEBAR_LEFT
 * AdSense unit (9105429784) and fails closed for Pro members and errored states.
 */
export default function DesktopLeftAdRail({ className = '' }: DesktopLeftAdRailProps) {
  const { isPro, statusError } = useSubscription();

  if (shouldHideAdContainer({ isPro, statusError, suppressed: false })) {
    return null;
  }

  return (
    <aside
      className={`hidden 2xl:block w-[300px] shrink-0 2xl:sticky 2xl:top-20 ${className}`.trim()}
    >
      <AdSlot
        slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR_LEFT}
        format="vertical"
        minHeight={600}
        responsive={false}
        style={{ maxWidth: 300 }}
      />
    </aside>
  );
}
