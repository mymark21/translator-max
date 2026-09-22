'use client';

import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { useSubscription } from '../../contexts/SubscriptionContext';

export default function SubscriptionSuccessBanner() {
  const { subscriptionSuccess, clearSubscriptionSuccess } = useSubscription();

  if (!subscriptionSuccess) return null;

  return (
    <div className="relative border-b border-emerald-200/80 bg-emerald-50 text-emerald-900 text-xs py-2 px-4 shadow-2xs">
      <div className="mx-auto max-w-7xl flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-emerald-600 shrink-0" />
          <span className="font-medium">
            Welcome to Translator Max Pro! Your subscription is now active and all ads have been removed.
          </span>
        </div>
        <button
          type="button"
          onClick={clearSubscriptionSuccess}
          className="rounded p-1 text-emerald-700 hover:bg-emerald-100 transition-colors"
          aria-label="Dismiss notification"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
