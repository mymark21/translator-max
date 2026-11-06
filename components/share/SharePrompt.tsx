'use client';

import React, { useState } from 'react';
import { Gift, X } from 'lucide-react';
import { useShare } from './ShareProvider';
import { SHARE_BONUS_PER_SHARE } from '../../lib/share';

const DISMISS_KEY = 'tm:share-prompt-dismissed';

interface SharePromptProps {
  context?: string;
  className?: string;
}

/**
 * Shown once a translation has finished. It is a single quiet row under the
 * result, dismissible for the rest of the session: the ask should never stand
 * between the visitor and their next translation.
 */
export default function SharePrompt({ context, className = '' }: SharePromptProps) {
  const { openShare } = useShare();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore: dismissal is a nicety, not state we depend on.
    }
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 ${className}`}
    >
      <Gift size={15} className="shrink-0 text-blue-600" />
      <p className="min-w-0 flex-1 text-xs text-blue-900">
        Like the result? Share it and get {SHARE_BONUS_PER_SHARE} extra translations this hour.
      </p>
      <button
        type="button"
        onClick={() => openShare({ context })}
        className="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 shadow-sm transition-colors hover:bg-blue-100"
      >
        Share
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="shrink-0 rounded p-1 text-blue-400 transition-colors hover:bg-blue-100 hover:text-blue-600"
      >
        <X size={13} />
      </button>
    </div>
  );
}
