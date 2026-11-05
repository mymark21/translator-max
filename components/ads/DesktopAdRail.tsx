'use client';

import AdSlot from './AdSlot';
import AD_CONFIG from '@/lib/adConfig';
import { useSubscription } from '@/contexts/SubscriptionContext';

interface DesktopAdRailProps {
  className?: string;
  side?: 'left' | 'right';
}

export default function DesktopAdRail({
  className = '',
  side = 'right',
}: DesktopAdRailProps) {
  const { isPro } = useSubscription();

  if (AD_CONFIG.PROVIDER !== 'adsense' || isPro) {
    return null;
  }

  // Left rail is displayed from xl (>=1280px) to form a symmetrical couplet layout —
  // lowered from the previous 1440px gate so both rails can still show on a
  // narrower/un-maximized laptop window; right rail retains the default
  // desktop visibility (lg: >=1024px).
  const displayClass = side === 'left' ? 'hidden xl:block' : 'hidden lg:block';
  const slot =
    side === 'left'
      ? AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR_LEFT
      : AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR;

  return (
    <aside className={`${displayClass} w-[300px] shrink-0 ${className}`.trim()}>
      {/* Sticky at every desktop viewport height: the old >=800px gate made the
          rail scroll away on shorter windows. top-16 clears the compact 48px
          desktop navbar with a little breathing room.
          Left rail mirrors the right rail sticky behavior at top-16. */}
      <div className="sticky top-16">
        <AdSlot
          slot={slot}
          format="vertical"
          minHeight={600}
          responsive={false}
          style={{ maxWidth: 300 }}
        />
      </div>
    </aside>
  );
}
