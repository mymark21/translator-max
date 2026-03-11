'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, MessageSquareQuote, Star } from 'lucide-react';
import { scrollToCommentSection } from '../utils/useCommentNudge';

interface TranslatorRatingProps {
  storageKey: string;
  title?: string;
  className?: string;
  enableCommentPrompt?: boolean;
}

const STORAGE_PREFIX = 'translatorMax:rating';

function normalizeRating(value: string | null): number | null {
  if (!value) return null;

  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return null;

  const stepped = Math.round(parsed * 2) / 2;
  if (stepped < 0.5 || stepped > 5) return null;

  return stepped;
}

function getFillPercentage(rating: number, starIndex: number): number {
  const fill = Math.min(Math.max(rating - starIndex, 0), 1);
  return fill * 100;
}

const TranslatorRating: React.FC<TranslatorRatingProps> = ({
  storageKey,
  title = 'Rate this translator',
  className = '',
  enableCommentPrompt = false,
}) => {
  const pathname = usePathname();
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [showCommentPrompt, setShowCommentPrompt] = useState(false);
  const activeRating = hoverRating ?? rating;
  const localStorageKey = `${STORAGE_PREFIX}:${pathname ?? 'unknown'}:${storageKey}`;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      setRating(normalizeRating(window.localStorage.getItem(localStorageKey)));
    } catch {
      setRating(null);
    }
  }, [localStorageKey]);

  const handleRate = (value: number) => {
    setRating(value);
    if (enableCommentPrompt) {
      setShowCommentPrompt(true);
    }

    if (typeof window === 'undefined') return;

    try {
      window.localStorage.setItem(localStorageKey, value.toString());
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className={`rounded-2xl border border-amber-200 bg-amber-50/70 p-4 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          {rating && <p className="mt-1 text-xs text-gray-500">{`Your rating: ${rating.toFixed(1)} / 5`}</p>}
        </div>

        <div
          className="flex items-center gap-3"
          onMouseLeave={() => setHoverRating(null)}
          role="group"
          aria-label={title}
        >
          <div className="flex items-center">
            {Array.from({ length: 5 }, (_, index) => {
              const fillPercentage = activeRating ? getFillPercentage(activeRating, index) : 0;
              const leftValue = index + 0.5;
              const rightValue = index + 1;

              return (
                <div key={index} className="relative h-8 w-8">
                  <Star className="h-8 w-8 text-gray-300" strokeWidth={1.8} />
                  <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ width: `${fillPercentage}%` }}>
                    <Star className="h-8 w-8 fill-amber-400 text-amber-400" strokeWidth={1.8} />
                  </div>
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
                </div>
              );
            })}
          </div>

          <span className="min-w-[4.5rem] text-right text-sm font-semibold text-amber-700">
            {activeRating ? `${activeRating.toFixed(1)} / 5` : 'Rate it'}
          </span>
        </div>
      </div>

      {enableCommentPrompt && showCommentPrompt && (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-white/90 p-4 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-emerald-100 p-2 text-emerald-600">
                <Check size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Rating saved</p>
                <p className="mt-1 text-sm leading-6 text-gray-600">
                  Nice. One quick comment makes your feedback much more useful for the next visitor.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToCommentSection}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
            >
              <MessageSquareQuote size={16} />
              Leave a comment
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TranslatorRating;
