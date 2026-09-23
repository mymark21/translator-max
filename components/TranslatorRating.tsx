'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, RotateCcw, Star } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface TranslatorRatingProps {
  title?: string;
  className?: string;
  translatorId?: string;
  resetKey?: string | number;
  onTryAnother?: () => void;
}

const STORAGE_PREFIX = 'translatorMax:rating:';
const DISPLAY_WINDOW_MS = 24 * 60 * 60 * 1000;

interface StoredRating {
  rating: number;
  savedAt: number;
}

function storageKey(translatorId?: string): string {
  return `${STORAGE_PREFIX}${translatorId || 'default'}`;
}

function readStoredRating(key: string): StoredRating | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.rating !== 'number') return null;
    return { rating: parsed.rating, savedAt: Number(parsed.savedAt) || 0 };
  } catch {
    return null;
  }
}

function persistRating(key: string, value: number): void {
  try {
    const payload: StoredRating = { rating: value, savedAt: Date.now() };
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // ignore storage errors — rating still reflects in-session
  }
}

function getFillPercentage(rating: number, starIndex: number): number {
  const fill = Math.min(Math.max(rating - starIndex, 0), 1);
  return fill * 100;
}

const TranslatorRating: React.FC<TranslatorRatingProps> = ({
  title = 'Rate this translator',
  className = '',
  translatorId,
  resetKey,
  onTryAnother,
}) => {
  const { user, openAuthDialog } = useAuth();
  const key = storageKey(translatorId);

  const [rating, setRating] = useState<number | null>(null);
  const [pendingRating, setPendingRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);

  const isSignedIn = !!user;
  const activeRating = hoverRating ?? pendingRating ?? rating;
  const locked = saved;

  const resetState = useCallback(() => {
    setRating(null);
    setPendingRating(null);
    setHoverRating(null);
    setSaved(false);
  }, []);

  const loadStored = useCallback(() => {
    const stored = readStoredRating(key);
    if (stored && Date.now() - stored.savedAt < DISPLAY_WINDOW_MS) {
      setRating(stored.rating);
      setSaved(true);
    } else {
      setRating(null);
      setSaved(false);
    }
    setPendingRating(null);
    setHoverRating(null);
  }, [key]);

  useEffect(() => {
    resetState();
    loadStored();
  }, [loadStored, resetKey, resetState]);

  // Persist a guest's pending rating once they sign in.
  useEffect(() => {
    if (isSignedIn && !saved && pendingRating !== null) {
      persistRating(key, pendingRating);
      setRating(pendingRating);
      setPendingRating(null);
      setSaved(true);
    }
  }, [isSignedIn, saved, pendingRating, key]);

  const handleRate = (value: number) => {
    if (locked) return;
    setHoverRating(null);

    if (isSignedIn) {
      persistRating(key, value);
      setRating(value);
      setPendingRating(null);
      setSaved(true);
    } else {
      // Guest: highlight the selection and prompt them to sign in to submit.
      setPendingRating(value);
    }
  };

  const handleSignInToSubmit = () => {
    openAuthDialog();
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm sm:justify-start ${className}`}
    >
      <span className="hidden text-xs font-medium text-slate-500 sm:inline">{title}</span>

      <div
        className={`flex items-center gap-2 ${locked ? 'pointer-events-none' : ''}`}
        onMouseLeave={() => setHoverRating(null)}
        role="group"
        aria-label={title}
        aria-disabled={locked}
      >
        <div className="flex items-center">
          {Array.from({ length: 5 }, (_, index) => {
            const fillPercentage = activeRating ? getFillPercentage(activeRating, index) : 0;
            const leftValue = index + 0.5;
            const rightValue = index + 1;

            return (
              <div key={index} className="relative h-6 w-6">
                <Star className="h-6 w-6 text-gray-300" strokeWidth={1.8} />
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ width: `${fillPercentage}%` }}
                >
                  <Star className="h-6 w-6 fill-amber-400 text-amber-400" strokeWidth={1.8} />
                </div>
                {!locked && (
                  <div className="absolute inset-0 grid grid-cols-2">
                    <button
                      type="button"
                      aria-label={`Rate ${leftValue} out of 5`}
                      className="h-full w-full cursor-pointer"
                      onClick={() => handleRate(leftValue)}
                      onMouseEnter={() => setHoverRating(leftValue)}
                    />
                    <button
                      type="button"
                      aria-label={`Rate ${rightValue} out of 5`}
                      className="h-full w-full cursor-pointer"
                      onClick={() => handleRate(rightValue)}
                      onMouseEnter={() => setHoverRating(rightValue)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <span className="min-w-[3.5rem] text-xs font-semibold text-amber-600">
          {activeRating ? `${activeRating.toFixed(1)} / 5` : 'Rate it'}
        </span>
      </div>

      {!isSignedIn && pendingRating !== null && !saved && (
        <button
          type="button"
          onClick={handleSignInToSubmit}
          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
        >
          Sign in to submit
        </button>
      )}

      {saved && (
        <>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
            <Check size={14} />
            {rating !== null ? `${rating.toFixed(1)} saved` : 'saved'}
          </span>
          {onTryAnother && (
            <button
              type="button"
              onClick={onTryAnother}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
            >
              <RotateCcw size={12} />
              Try another
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default TranslatorRating;
