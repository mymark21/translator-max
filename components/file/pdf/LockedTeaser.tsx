'use client';

import React from 'react';
import { useSubscription } from '../../../contexts/SubscriptionContext';

export interface LockedTeaserProps {
  lockedCount: number;
  className?: string;
}

export const LockedTeaser: React.FC<LockedTeaserProps> = ({ lockedCount, className = '' }) => {
  const { openPricingModal } = useSubscription();

  if (lockedCount <= 0) return null;

  return (
    <div className={`relative mt-2 ${className}`}>
      {/* Frosted blurred page skeleton */}
      <div
        className="border border-[#e4e7ed] rounded-lg bg-white p-3.5 flex flex-col gap-2 min-h-[74px] select-none"
        style={{ filter: 'blur(2.1px)', opacity: 0.62 }}
        aria-hidden="true"
      >
        <div className="h-2 rounded-[2px] bg-[#e8eaef] w-2/3" />
        <div className="h-2 rounded-[2px] bg-[#e8eaef] w-5/6" />
        <div className="h-2 rounded-[2px] bg-[#e8eaef] w-3/5" />
      </div>

      {/* Lock overlay card */}
      <div className="absolute inset-0 grid place-items-center text-center p-2">
        <button
          type="button"
          onClick={openPricingModal}
          className="bg-white/95 border border-[#cdd3dd] rounded-[9px] px-3.5 py-2 text-[11.5px] text-[#1d2129] shadow-sm hover:border-[#2f6bff] hover:shadow transition-all group cursor-pointer text-center"
        >
          <span className="block text-xs font-bold text-[#1d2129] group-hover:text-[#2f6bff] transition-colors">
            {lockedCount} {lockedCount === 1 ? 'page' : 'pages'} locked
          </span>
          <span className="text-[11px] text-[#98a0ae] block mt-0.5">
            Free plan covers 10 pages a day
          </span>
        </button>
      </div>
    </div>
  );
};

export default LockedTeaser;
