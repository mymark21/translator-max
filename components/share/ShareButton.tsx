'use client';

import React from 'react';
import { Share2 } from 'lucide-react';
import { useShare } from './ShareProvider';
import { SHARE_BONUS_PER_SHARE } from '../../lib/share';

interface ShareButtonProps {
  /** What the shared copy calls the page ("Tagalog to Bicol Translator"). */
  context?: string;
  variant?: 'icon' | 'inline' | 'cta';
  className?: string;
}

/**
 * Small, always-optional entry point. It never blocks the translation flow:
 * an icon in the navbar and beside the result, and a labelled button when the
 * visitor has just run into a limit.
 */
export default function ShareButton({ context, variant = 'icon', className = '' }: ShareButtonProps) {
  const { openShare } = useShare();

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={() => openShare({ context })}
        aria-label={`Share and get ${SHARE_BONUS_PER_SHARE} more translations`}
        title={`Share and get ${SHARE_BONUS_PER_SHARE} more translations`}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600 ${className}`}
      >
        <Share2 size={16} />
      </button>
    );
  }

  if (variant === 'cta') {
    return (
      <button
        type="button"
        onClick={() => openShare({ context })}
        className={`inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 ${className}`}
      >
        <Share2 size={14} />
        Share for {SHARE_BONUS_PER_SHARE} more
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => openShare({ context })}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 ${className}`}
    >
      <Share2 size={14} />
      Share for {SHARE_BONUS_PER_SHARE} more translations
    </button>
  );
}
