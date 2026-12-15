'use client';

import React from 'react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { track } from '@/utils/analytics';

interface ProCompanionCardProps {
  placement: string;
}

export default function ProCompanionCard({ placement }: ProCompanionCardProps) {
  const { isPro, openPricingModal } = useSubscription();

  if (isPro) return null;

  const handleClick = () => {
    track('pro_cta_click', { placement });
    openPricingModal();
  };

  return (
    <div className="mb-3 rounded-xl border border-gold-200 bg-gold-50/70 p-3.5 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gold-900">Go Ad-Free with Pro</h3>
        <span className="rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-gold-800 border border-gold-200">
          $3.99/mo
        </span>
      </div>
      <p className="mt-1 text-xs text-gold-800/85 leading-snug">
        Zero ads across every device, 6,000-char limit &amp; priority PDF/AI translation.
      </p>
      <button
        type="button"
        onClick={handleClick}
        className="pro-gold-cta mt-2.5 inline-flex w-full items-center justify-center rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.99]"
      >
        Remove All Ads — Upgrade to Pro
      </button>
    </div>
  );
}
