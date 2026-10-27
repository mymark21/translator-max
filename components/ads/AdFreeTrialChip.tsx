'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Clock, ArrowRight } from 'lucide-react';
import { useAdFreeTrial, AD_FREE_TRIAL_USED_KEY } from '@/contexts/AdFreeTrialContext';
import { useSubscription } from '@/contexts/SubscriptionContext';

export interface AdFreeTrialChipProps {
  className?: string;
}

export default function AdFreeTrialChip({ className = '' }: AdFreeTrialChipProps) {
  const { isPro } = useSubscription();
  const { phase, secondsLeft, startTrial } = useAdFreeTrial();
  const [usedInSession, setUsedInSession] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(AD_FREE_TRIAL_USED_KEY) === 'true') {
        setUsedInSession(true);
      }
    } catch {
      // ignore storage access issues
    }
  }, [phase]);

  // Pro users never see ad trial prompts
  if (isPro) {
    return null;
  }

  return (
    <aside
      aria-label="Ad-free trial"
      className={`w-full h-[60px] min-h-[56px] max-h-[72px] flex items-center justify-between gap-3 px-4 py-2 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-xl shadow-xs ${className}`}
    >
      {phase === 'trial' ? (
        <>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs sm:text-sm font-medium text-slate-800 truncate">
              Ad-free mode active
            </span>
          </div>
          <div className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>{secondsLeft}s left</span>
          </div>
        </>
      ) : phase === 'ended' ? (
        <>
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-slate-800 truncate">
              Trial ended. Keep this clean view?
            </span>
          </div>
          <Link
            href="/pricing"
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-2xs transition-colors"
          >
            <span>Keep it ad-free</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </>
      ) : usedInSession ? (
        <>
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-slate-800 truncate">
              Remove all ads forever
            </span>
          </div>
          <Link
            href="/pricing"
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-2xs transition-colors"
          >
            <span>Keep it ad-free</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-slate-800 truncate">
              Experience zero ads for 10s
            </span>
          </div>
          <button
            type="button"
            onClick={startTrial}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-2xs transition-colors cursor-pointer"
          >
            <span>Try ad-free</span>
          </button>
        </>
      )}
    </aside>
  );
}
