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
    <aside className={`hidden xl:block w-[300px] shrink-0 ${className}`.trim()}>
      <div className="[@media(min-height:800px)]:sticky [@media(min-height:800px)]:top-20">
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
