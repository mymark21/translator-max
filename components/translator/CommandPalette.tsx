'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Languages, FileText, Sparkles, ArrowRight, X } from 'lucide-react';
import { searchLanguages } from '../../lib/languageCore';
import { generateLanguagePairUrl } from '../../utils/languageUtils';

interface TranslatorIndexItem {
  id: string;
  name: string;
  shortDescription?: string;
}

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  group: 'Language Pair' | 'Document Translator' | 'Specialty Translator';
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const FILE_TOOLS: PaletteItem[] = [
  {
    id: 'file-pdf',
    title: 'AI PDF Translator',
    subtitle: 'Translate PDF documents while preserving layout, tables & images',
    href: '/file/ai-pdf-translator',
    group: 'Document Translator',
  },
  {
    id: 'file-md',
    title: 'AI Markdown Translator',
    subtitle: 'Translate .md files while keeping headings, links & code blocks intact',
    href: '/file/ai-markdown-translator',
    group: 'Document Translator',
  },
  {
    id: 'file-txt',
    title: 'AI TXT Translator',
    subtitle: 'Fast batch plain-text document translation with instant export',
    href: '/file/ai-txt-translator',
    group: 'Document Translator',
  },
];

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [translators, setTranslators] = useState<TranslatorIndexItem[]>([]);
  const loadedIndexRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => inputRef.current?.focus(), 20);

    if (!loadedIndexRef.current) {
      loadedIndexRef.current = true;
      fetch('/translators.index.json')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { translators?: TranslatorIndexItem[] } | null) => {
          if (data?.translators && Array.isArray(data.translators)) {
            setTranslators(data.translators);
          }
        })
        .catch(() => {
          loadedIndexRef.current = false;
        });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim();
    const list: PaletteItem[] = [];

    if (!q) {
      list.push(
        {
          id: 'pair-en-es',
          title: 'English to Spanish Translator',
          subtitle: 'Instant AI translation with tone control',
          href: '/lang/english-to-spanish-translator',
          group: 'Language Pair',
        },
        {
          id: 'pair-en-zh',
          title: 'English to Chinese Translator',
          subtitle: 'Instant AI translation with tone control',
          href: '/lang/english-to-chinese-translator',
          group: 'Language Pair',
        },
        {
          id: 'pair-en-ja',
          title: 'English to Japanese Translator',
          subtitle: 'Keigo & natural phrasing support',
          href: '/lang/english-to-japanese-translator',
          group: 'Language Pair',
        },
        ...FILE_TOOLS
      );
      return list;
    }

    // 1. Parse explicit "X to Y" or "X -> Y"
    const pairMatch = q.match(/^(.+?)\s+(?:to|->|=>|→)\s+(.+)$/i);
    if (pairMatch) {
      const srcMatches = searchLanguages(pairMatch[1]);
      const tgtMatches = searchLanguages(pairMatch[2]);
      if (srcMatches.length > 0 && tgtMatches.length > 0) {
        const s = srcMatches[0];
        const t = tgtMatches[0];
        if (s.code !== t.code) {
          list.push({
            id: `pair-direct-${s.code}-${t.code}`,
            title: `${s.name} to ${t.name} AI Translator`,
            subtitle: `Open dedicated ${s.name} → ${t.name} workspace`,
            href: generateLanguagePairUrl(s.name, t.name),
            group: 'Language Pair',
          });
          list.push({
            id: `pair-reverse-${t.code}-${s.code}`,
            title: `${t.name} to ${s.name} AI Translator`,
            subtitle: `Open reverse ${t.name} → ${s.name} workspace`,
            href: generateLanguagePairUrl(t.name, s.name),
            group: 'Language Pair',
          });
        }
      }
    } else {
      // Single language query: offer top bidirectional pairs with English (or Spanish if English)
      const langMatches = searchLanguages(q).slice(0, 3);
      for (const lang of langMatches) {
        const partner = lang.code === 'en' ? 'Spanish' : 'English';
        list.push({
          id: `lang-to-${lang.code}`,
          title: `${partner} to ${lang.name} AI Translator`,
          subtitle: `Translate ${partner} into ${lang.name}`,
          href: generateLanguagePairUrl(partner, lang.name),
          group: 'Language Pair',
        });
        list.push({
          id: `lang-from-${lang.code}`,
          title: `${lang.name} to ${partner} AI Translator`,
          subtitle: `Translate ${lang.name} into ${partner}`,
          href: generateLanguagePairUrl(lang.name, partner),
          group: 'Language Pair',
        });
      }
    }

    // 2. File translators
    const lowerQ = q.toLowerCase();
    for (const ft of FILE_TOOLS) {
      if (
        ft.title.toLowerCase().includes(lowerQ) ||
        ft.subtitle.toLowerCase().includes(lowerQ)
      ) {
        list.push(ft);
      }
    }

    // 3. Specialty translators from /translators.index.json
    const specialtyMatches = translators
      .filter(
        (t) =>
          t.name.toLowerCase().includes(lowerQ) ||
          (t.shortDescription || '').toLowerCase().includes(lowerQ) ||
          t.id.toLowerCase().includes(lowerQ)
      )
      .slice(0, 8);

    for (const t of specialtyMatches) {
      list.push({
        id: `spec-${t.id}`,
        title: t.name,
        subtitle: t.shortDescription || 'Specialty AI translator',
        href: `/translator/${t.id}`,
        group: 'Specialty Translator',
      });
    }

    return list;
  }, [query, translators]);

  useEffect(() => {
    setActiveIndex(0);
  }, [items.length, query]);

  if (!open) return null;

  const navigateTo = (href: string) => {
    onClose();
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length > 0 ? (prev - 1 + items.length) % items.length : 0));
      return;
    }
    if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      navigateTo(items[activeIndex].href);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-[2px] px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search translators and languages"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center border-b border-slate-200 px-4 py-3">
          <Search size={18} className="text-slate-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Jump to language pair ("en to ja"), PDF, or 500+ translators...'
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="ml-2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={16} />
          </button>
        </div>

        {/* Results */}
        <div
          role="listbox"
          aria-label="Quick search results"
          className="max-h-[55vh] overflow-y-auto p-2"
        >
          {items.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">No direct match for &ldquo;{query}&rdquo;</p>
              <button
                type="button"
                onClick={() => navigateTo(`/search?q=${encodeURIComponent(query.trim())}`)}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Search full directory
                <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIndex;
              const Icon =
                item.group === 'Language Pair'
                  ? Languages
                  : item.group === 'Document Translator'
                    ? FileText
                    : Sparkles;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => navigateTo(item.href)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    active ? 'bg-indigo-50 text-indigo-950' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{item.title}</div>
                      <div className="text-xs text-slate-500 truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </div>
          <span>65+ Languages · 500+ Translators</span>
        </div>
      </div>
    </div>
  );
}
