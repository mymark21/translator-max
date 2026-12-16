'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Star } from 'lucide-react';

interface TranslatorRatingProps {
  title?: string;
  className?: string;
  translatorId?: string;
  resetKey?: string | number;
  onTryAnother?: () => void;
}

interface StoredRating {
  rating: number;
  savedAt: number;
}

interface RatingAggregate {
  translatorId: string;
  count: number;
  average: number;
}

interface SavedConfirmation {
  translatorId: string;
  resetKey: string | number | undefined;
}

const STORAGE_PREFIX = 'translatorMax:rating:';
const CLIENT_ID_STORAGE_KEY = 'tm:rating_client_id';
const TRANSLATOR_ID_REGEX = /^[a-z0-9-]{1,120}$/;

let memoryFallbackClientId: string | null = null;

function normalizeTranslatorId(translatorId?: string): string {
  const trimmed = translatorId?.trim().toLowerCase() || '';
  return TRANSLATOR_ID_REGEX.test(trimmed) ? trimmed : 'default';
}

function storageKey(translatorId: string): string {
  return `${STORAGE_PREFIX}${translatorId}`;
}

function isValidRatingValue(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0.5 &&
    value <= 5 &&
    Math.round(value * 2) === value * 2
  );
}

function readSavedRating(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRating> | null;
    return isValidRatingValue(parsed?.rating) ? parsed.rating : null;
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

function generateClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && existing.trim().length > 0) {
      return existing.trim();
    }
    const created = generateClientId();
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, created);
    return created;
  } catch {
    if (!memoryFallbackClientId) {
      memoryFallbackClientId = generateClientId();
    }
    return memoryFallbackClientId;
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
  const effectiveId = normalizeTranslatorId(translatorId);
  const key = storageKey(effectiveId);

  const [ratingByTranslator, setRatingByTranslator] = useState<Record<string, number | null>>({});
  const [hoverState, setHoverState] = useState<{ translatorId: string; value: number } | null>(null);
  const [savedMarker, setSavedMarker] = useState<SavedConfirmation | null>(null);
  const [aggregate, setAggregate] = useState<RatingAggregate | null>(null);

  const activeTranslatorRef = useRef(effectiveId);

  const rating = ratingByTranslator[effectiveId] ?? null;
  const hoverRating = hoverState?.translatorId === effectiveId ? hoverState.value : null;
  const activeRating = hoverRating ?? rating;
  const justSaved =
    savedMarker !== null &&
    savedMarker.translatorId === effectiveId &&
    savedMarker.resetKey === resetKey;
  const visibleAggregate = aggregate?.translatorId === effectiveId ? aggregate : null;

  // Restore saved local rating and load real aggregate stats when translatorId changes.
  useEffect(() => {
    activeTranslatorRef.current = effectiveId;
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;
      const savedValue = readSavedRating(key);
      setRatingByTranslator((prev) =>
        prev[effectiveId] === savedValue ? prev : { ...prev, [effectiveId]: savedValue }
      );
    });

    const controller = new AbortController();

    fetch(`/api/ratings?translatorId=${encodeURIComponent(effectiveId)}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { count?: unknown; average?: unknown } | null) => {
        if (
          !cancelled &&
          data &&
          typeof data.count === 'number' &&
          typeof data.average === 'number' &&
          activeTranslatorRef.current === effectiveId
        ) {
          setAggregate({
            translatorId: effectiveId,
            count: data.count,
            average: data.average,
          });
        }
      })
      .catch(() => {
        // Non-blocking: UI still works offline with localStorage
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [effectiveId, key]);

  const handleRate = async (value: number) => {
    const targetTranslatorId = effectiveId;
    setHoverState(null);
    setRatingByTranslator((prev) => ({ ...prev, [targetTranslatorId]: value }));
    setSavedMarker({ translatorId: targetTranslatorId, resetKey });
    persistRating(key, value);

    const clientId = getOrCreateClientId();

    try {
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          translatorId: targetTranslatorId,
          rating: value,
          clientId,
        }),
      });
      if (!res.ok) return;

      const data = (await res.json()) as { count?: unknown; average?: unknown };
      if (
        typeof data.count === 'number' &&
        typeof data.average === 'number' &&
        activeTranslatorRef.current === targetTranslatorId
      ) {
        setAggregate({
          translatorId: targetTranslatorId,
          count: data.count,
          average: data.average,
        });
      }
    } catch {
      // Non-blocking: optimistic state and localStorage already reflect the vote
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-sm sm:justify-start ${className}`}
    >
      <span className="hidden font-medium text-slate-500 sm:inline">{title}</span>

      <div
        className="flex items-center gap-1.5"
        onMouseLeave={() => setHoverState(null)}
        role="group"
        aria-label={title}
      >
        <div className="flex items-center">
          {Array.from({ length: 5 }, (_, index) => {
            const fillPercentage = activeRating ? getFillPercentage(activeRating, index) : 0;
            const leftValue = index + 0.5;
            const rightValue = index + 1;

            return (
              <div key={index} className="relative h-5 w-5 transition-transform hover:scale-105">
                <Star className="h-5 w-5 text-slate-300" strokeWidth={1.8} />
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ width: `${fillPercentage}%` }}
                >
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" strokeWidth={1.8} />
                </div>
                <div className="absolute inset-0 grid grid-cols-2">
                  <button
                    type="button"
                    aria-label={`Rate ${leftValue} out of 5`}
                    className="h-full w-full cursor-pointer rounded-l-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500"
                    onClick={() => handleRate(leftValue)}
                    onMouseEnter={() => setHoverState({ translatorId: effectiveId, value: leftValue })}
                  />
                  <button
                    type="button"
                    aria-label={`Rate ${rightValue} out of 5`}
                    className="h-full w-full cursor-pointer rounded-r-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500"
                    onClick={() => handleRate(rightValue)}
                    onMouseEnter={() => setHoverState({ translatorId: effectiveId, value: rightValue })}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <span
          className={`min-w-[3rem] font-semibold ${
            activeRating ? 'text-amber-600' : 'text-slate-500'
          }`}
        >
          {activeRating ? `${activeRating.toFixed(1)} / 5` : 'Rate it'}
        </span>
      </div>

      {visibleAggregate && visibleAggregate.count > 0 && (
        <span
          className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50/70 px-2 py-0.5 text-[11px] font-medium text-amber-700"
          title={`Average ${visibleAggregate.average.toFixed(1)} from ${visibleAggregate.count} ${
            visibleAggregate.count === 1 ? 'rating' : 'ratings'
          }`}
        >
          <span>{visibleAggregate.average.toFixed(1)}</span>
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" strokeWidth={1.8} />
          <span className="text-amber-600/80">({visibleAggregate.count})</span>
        </span>
      )}

      {justSaved && (
        <span
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1 font-medium text-emerald-600"
        >
          <Check size={13} />
          <span>
            Thanks for rating!{rating !== null ? ` (${rating.toFixed(1)} saved)` : ''}
          </span>
        </span>
      )}

      {justSaved && onTryAnother && (
        <button
          type="button"
          onClick={onTryAnother}
          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50/70 px-2.5 py-0.5 font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
        >
          <RotateCcw size={11} />
          Try another
        </button>
      )}
    </div>
  );
};

export default TranslatorRating;
