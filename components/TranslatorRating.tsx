'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, MessageSquareQuote, Sparkles, Star } from 'lucide-react';
import { scrollToCommentSection } from '../utils/useCommentNudge';

interface TranslatorRatingProps {
  title?: string;
  className?: string;
  enableCommentPrompt?: boolean;
  resetKey?: string | number;
}

function getFillPercentage(rating: number, starIndex: number): number {
  const fill = Math.min(Math.max(rating - starIndex, 0), 1);
  return fill * 100;
}

const TranslatorRating: React.FC<TranslatorRatingProps> = ({
  title = 'Rate this translator',
  className = '',
  enableCommentPrompt = false,
  resetKey,
}) => {
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [showCommentPrompt, setShowCommentPrompt] = useState(false);
  const activeRating = hoverRating ?? rating;
  const isLowRating = rating !== null && rating < 3;

  useEffect(() => {
    setRating(null);
    setHoverRating(null);
    setShowCommentPrompt(false);
  }, [resetKey]);

  const handleRate = (value: number) => {
    setRating(value);
    if (enableCommentPrompt) {
      setShowCommentPrompt(true);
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
        <>
          {isLowRating ? (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-white/95 p-4 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-full bg-amber-100 p-2 text-amber-600">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Not what you wanted?</p>
                    <p className="mt-1 text-sm leading-6 text-gray-600">
                      Create your own translator with custom tone, rules, and personality. You can also leave feedback
                      below if you want to tell us what missed the mark.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    href="/create"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 py-3 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 focus:outline-none focus:ring-4 focus:ring-amber-100"
                  >
                    <Sparkles size={16} />
                    Create My Own Translator
                    <ArrowRight size={16} />
                  </Link>
                  <button
                    type="button"
                    onClick={scrollToCommentSection}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-white px-4 py-3 text-center text-sm font-semibold text-amber-700 transition hover:border-amber-400 hover:text-amber-800 focus:outline-none focus:ring-4 focus:ring-amber-100"
                  >
                    <MessageSquareQuote size={16} />
                    Tell us what went wrong
                  </button>
                </div>
              </div>
            </div>
          ) : (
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
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                >
                  <MessageSquareQuote size={16} />
                  Leave a comment
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TranslatorRating;
