'use client';

import { useSubscription } from '@/contexts/SubscriptionContext';

export default function HomePricingCtaButton() {
  const { openPricingModal, isPro } = useSubscription();

  return (
    <button
      type="button"
      onClick={openPricingModal}
      className="pro-gold-cta w-full py-3.5 px-4 rounded-xl font-bold transition-all duration-200 hover:shadow-md active:scale-[0.99]"
    >
      {isPro ? 'Manage Pro Subscription' : 'Upgrade to Pro — $3.99/mo'}
    </button>
  );
}
