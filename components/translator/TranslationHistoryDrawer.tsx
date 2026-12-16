'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, Star, Trash2, Copy, Check, RotateCcw, Search, Clock, ShieldCheck } from 'lucide-react';
import type { HistoryEntry } from '../../lib/translationHistory';

interface TranslationHistoryDrawerProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onRestore: (entry: HistoryEntry) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onClearNonFavorites: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

export default function TranslationHistoryDrawer({
  open,
  entries,
  onClose,
  onRestore,
  onToggleFavorite,
  onDelete,
  onClearNonFavorites,
}: TranslationHistoryDrawerProps) {
  const [tab, setTab] = useState<'recent' | 'saved'>('recent');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const savedCount = useMemo(() => entries.filter((e) => e.favorite).length, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (tab === 'saved' && !item.favorite) return false;
      if (!q) return true;
      return (
        item.sourceText.toLowerCase().includes(q) ||
        item.translatedText.toLowerCase().includes(q) ||
        item.sourceName.toLowerCase().includes(q) ||
        item.targetName.toLowerCase().includes(q)
      );
    });
  }, [entries, tab, query]);

  if (!open) return null;

  const handleCopy = (entry: HistoryEntry) => {
    try {
      navigator.clipboard.writeText(entry.translatedText);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId((c) => (c === entry.id ? null : c)), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Translation history and saved phrases"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Translation History</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs + Search */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5">
              <button
                type="button"
                onClick={() => setTab('recent')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  tab === 'recent'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Recent ({entries.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('saved')}
                className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  tab === 'saved'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Star size={12} className="text-amber-500 fill-amber-400" />
                Saved ({savedCount})
              </button>
            </div>

            {entries.some((e) => !e.favorite) && (
              <button
                type="button"
                onClick={onClearNonFavorites}
                className="text-xs text-slate-500 hover:text-red-600 transition-colors"
              >
                Clear unsaved
              </button>
            )}
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter history by phrase or language..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center px-4">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                {tab === 'saved' ? <Star size={20} /> : <Clock size={20} />}
              </div>
              <p className="text-sm font-medium text-slate-700">
                {query
                  ? 'No matching translations'
                  : tab === 'saved'
                    ? 'No saved translations yet'
                    : 'No translation history yet'}
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-xs">
                {tab === 'saved'
                  ? 'Click the star icon on any translation to keep it handy here.'
                  : 'Your recent translations are saved locally in your browser—never stored on external ad trackers.'}
              </p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="group rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-indigo-200 hover:bg-slate-50/40"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 truncate">
                      {item.sourceName} → {item.targetName}
                    </span>
                    {item.tone && item.tone !== 'standard' && (
                      <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 capitalize">
                        {item.tone}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 mb-1">{item.sourceText}</p>
                <p className="text-sm font-medium text-slate-900 line-clamp-3">{item.translatedText}</p>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onRestore(item);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    <RotateCcw size={13} />
                    Restore
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      title="Copy translation"
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    >
                      {copiedId === item.id ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item.id)}
                      title={item.favorite ? 'Remove from saved' : 'Save phrase'}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-500"
                    >
                      <Star
                        size={14}
                        className={item.favorite ? 'text-amber-500 fill-amber-400' : undefined}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      title="Delete entry"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Privacy Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
          <span>Stored locally on your device only.</span>
        </div>
      </div>
    </div>
  );
}
