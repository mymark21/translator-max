'use client';

import React from 'react';
import { Share2 } from 'lucide-react';
import { useShare } from './ShareProvider';
import { SHARE_BONUS_PER_SHARE } from '../../lib/share';

/**
 * Global share entry point, pinned to the right edge of the viewport so it is
 * reachable from every page without taking a slot in the navigation bar. It
 * sits at mid-height to stay clear of the pinned translate bar on phones and
 * the back-to-top control.
 */
export default function ShareFab() {
  const { openShare } = useShare();

  return (
    <div className="fixed right-0 top-1/2 z-40 -translate-y-1/2">
      <button
        type="button"
        onClick={() => openShare({})}
        aria-label={`Share Translator Max and get ${SHARE_BONUS_PER_SHARE} more translations`}
        title={`Share and get ${SHARE_BONUS_PER_SHARE} more translations this hour`}
        className="group flex items-center gap-1.5 rounded-l-xl border border-r-0 border-slate-200 bg-white/95 px-2.5 py-3 text-slate-600 shadow-lg backdrop-blur transition-colors duration-200 hover:bg-blue-600 hover:text-white hover:shadow-xl"
      >
        <Share2 size={18} aria-hidden="true" />
        <span className="text-[11px] font-semibold leading-none">
          +{SHARE_BONUS_PER_SHARE}
        </span>
      </button>
    </div>
  );
}
