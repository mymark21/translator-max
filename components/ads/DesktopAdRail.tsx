'use client';

import AdSlot from './AdSlot';
import AD_CONFIG from '@/lib/adConfig';
import { useSubscription } from '@/contexts/SubscriptionContext';

export default function DesktopAdRail({ className = '' }: { className?: string }) {
  const { isPro } = useSubscription();

  if (isPro) {
    return null;
  }

  return (
    <aside className={`hidden lg:block w-[300px] shrink-0 ${className}`.trim()}>
      {/* Sticky at every desktop viewport height: the old >=800px gate made the
          rail scroll away on shorter windows. top-16 clears the compact 48px
          desktop navbar with a little breathing room. */}
      <div className="sticky top-16">
        <AdSlot
          slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR}
          format="vertical"
          minHeight={600}
          responsive={false}
          style={{ maxWidth: 300 }}
        />
      </div>
    </aside>
  );
}
