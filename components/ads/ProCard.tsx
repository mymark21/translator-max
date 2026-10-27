'use client';

import React from 'react';
import Link from 'next/link';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';

export interface ProCardProps {
  className?: string;
}

export default function ProCard({ className = '' }: ProCardProps) {
  const { isPro } = useSubscription();

  if (isPro) {
    return null;
  }

  return (
    <Link
      href="/pricing"
      className={`group block w-full rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs hover:border-indigo-300 hover:shadow-xs transition-all duration-200 ${className}`}
      style={{ minHeight: '96px', maxHeight: '120px', boxSizing: 'border-box' }}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <h3 className="text-xs font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
            Go ad-free
          </h3>
        </div>
        <span className="inline-flex items-center text-[11px] font-medium text-indigo-600 group-hover:translate-x-0.5 transition-transform">
          Upgrade <ArrowRight className="w-3 h-3 ml-0.5" />
        </span>
      </div>

      <ul className="space-y-0.5 text-[11px] text-slate-600 leading-tight">
        <li className="flex items-center gap-1.5">
          <Check className="w-3 h-3 text-emerald-500 shrink-0" />
          <span>Unlimited translations</span>
        </li>
        <li className="flex items-center gap-1.5">
          <Check className="w-3 h-3 text-emerald-500 shrink-0" />
          <span>No ads, ever</span>
        </li>
        <li className="flex items-center gap-1.5">
          <Check className="w-3 h-3 text-emerald-500 shrink-0" />
          <span>Support the project</span>
        </li>
      </ul>
    </Link>
  );
}
