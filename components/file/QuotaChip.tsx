'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { PDF_FREE_PAGES_PER_DAY } from '../../lib/proPlan';

export interface QuotaChipProps {
  format?: 'pdf' | 'txt' | 'md';
  className?: string;
}

export const QuotaChip: React.FC<QuotaChipProps> = ({ format = 'pdf', className = '' }) => {
  const { user, isVerifiedUser, getIdToken } = useAuth();
  const { isPro } = useSubscription();
  const tier = isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest';

  const [pdfDailyLimit, setPdfDailyLimit] = useState<number>(isPro ? 50 : PDF_FREE_PAGES_PER_DAY);
  const [textFilesLimit, setTextFilesLimit] = useState<number>(10);

  useEffect(() => {
    if (tier === 'guest') {
      setPdfDailyLimit(PDF_FREE_PAGES_PER_DAY);
      return;
    }

    let active = true;
    async function loadStatus() {
      try {
        const token = await getIdToken();
        if (!token || !active) return;
        const res = await fetch('/api/usage/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (active && data) {
            if (typeof data.pdfPagesLimit === 'number') {
              setPdfDailyLimit(data.pdfPagesLimit);
            } else if (isPro) {
              setPdfDailyLimit(50);
            }
          }
        }
      } catch {
        // Fallback to tier limits
      }
    }
    void loadStatus();
    return () => {
      active = false;
    };
  }, [tier, getIdToken, isPro]);

  const planPrefix = isPro ? 'Pro' : 'Free';
  const unitLabel = format === 'pdf' ? 'pages' : 'files';
  const limit = format === 'pdf' ? (isPro ? 50 : pdfDailyLimit) : (isPro ? 'Unlimited' : textFilesLimit);

  return (
    <span
      className={`inline-flex items-center gap-1.5 border border-[#cdd3dd] rounded-full px-2.5 py-1 text-[11.5px] text-[#5c6472] bg-[#f4f5f8] tabular-nums font-medium select-none ${className}`}
    >
      <span className="hidden sm:inline">
        {planPrefix} · {limit} {unitLabel} / day
      </span>
      <span className="sm:hidden">
        {limit} {unitLabel}/day
      </span>
    </span>
  );
};

export default QuotaChip;
