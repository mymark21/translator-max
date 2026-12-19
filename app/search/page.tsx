'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Languages, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import TranslatorCard from '../../components/TranslatorCard';
import { Translator } from '../../types';
import { getLanguageMeta, searchLanguages } from '../../lib/languageMeta';
import { generateLanguagePairUrl } from '../../utils/languageUtils';

export default function SearchPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<Translator[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const hasLoadedIndex = useRef(false);
  const staticIndex = useRef<Translator[]>([]);

  // Initialize from ?q= URL parameter without forcing Suspense bailout
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get('q');
    if (initialQ) {
      setSearchTerm(initialQ);
    }
  }, []);

  // Sync search term to URL cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const trimmed = searchTerm.trim();
    const url = new URL(window.location.href);
    if (trimmed) {
      url.searchParams.set('q', trimmed);
    } else {
      url.searchParams.delete('q');
    }
    window.history.replaceState({}, '', url.pathname + url.search);
  }, [searchTerm]);

  const matchingLanguagePairs = useMemo(() => {
    const q = searchTerm.trim();
    if (q.length < 2) return [];
    const matches = searchLanguages(q).slice(0, 4);
    const pairs: Array<{ title: string; subtitle: string; href: string }> = [];
    for (const lang of matches) {
      const meta = getLanguageMeta(lang.code);
      const partner = lang.code === 'en' ? 'Spanish' : 'English';
      pairs.push({
        title: `${partner} to ${lang.name} Translator`,
        subtitle: `Native: ${meta.nativeName} · ${meta.speakers} speakers`,
        href: generateLanguagePairUrl(partner, lang.name),
      });
      pairs.push({
        title: `${lang.name} to ${partner} Translator`,
        subtitle: `Reverse direction · Tone & PDF support`,
        href: generateLanguagePairUrl(lang.name, partner),
      });
    }
    return pairs.slice(0, 6);
  }, [searchTerm]);

  useEffect(() => {
    const q = searchTerm.trim();
    if (q === '' || q.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        if (!hasLoadedIndex.current) {
          const res = await fetch('/translators.index.json', { signal: controller.signal });
          if (res.ok) {
            const data = (await res.json()) as { translators?: any[] };
            staticIndex.current = data?.translators || [];
            hasLoadedIndex.current = true;
          }
        }

        if (hasLoadedIndex.current && staticIndex.current.length > 0) {
          const list = staticIndex.current;
          const lowerQ = q.toLowerCase();
          const filtered = list
            .filter(
              (t) =>
                t.name.toLowerCase().includes(lowerQ) ||
                (t.shortDescription || '').toLowerCase().includes(lowerQ)
            )
            .slice(0, 60);
          setResults(filtered);
        } else {
          const res = await fetch(`/api/translators/search?q=${encodeURIComponent(q)}&limit=60`, {
            signal: controller.signal,
          });
          const data = (await res.json()) as { translators?: any[] };
          setResults(data?.translators || []);
        }
      } catch (e) {
        if ((e as any)?.name !== 'AbortError') {
          setResults([]);
        }
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [searchTerm]);

  return (
    <div className="bg-slate-50 py-8 sm:py-12 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-7 sm:mb-10">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2 sm:mb-3 tracking-tight">Find Your Perfect Translator</h1>
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto mb-5 sm:mb-7">
            Search 65+ languages (including native names like 日本語 or Español) and 500+ specialty AI translators
          </p>

          <div className="max-w-2xl mx-auto relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search size={20} className="text-slate-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search languages, dialects, or styles (e.g. Japanese, Legal, 100 times)..."
              className="w-full pl-11 pr-4 py-3.5 border border-slate-200 rounded-xl bg-white shadow-sm focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Search Results */}
        <div className="mt-10 space-y-10">
          {matchingLanguagePairs.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Languages size={20} className="text-indigo-600" />
                <span>Matching Language Pairs</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchingLanguagePairs.map((pair) => (
                  <Link
                    key={pair.href}
                    href={pair.href}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all group"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="font-semibold text-slate-900 group-hover:text-indigo-600 truncate">
                        {pair.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 truncate">{pair.subtitle}</div>
                    </div>
                    <ArrowRight
                      size={16}
                      className="text-slate-400 group-hover:text-indigo-600 shrink-0 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {isSearching ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500 mx-auto" />
              <p className="mt-4 text-slate-600 text-sm">Searching translators...</p>
            </div>
          ) : searchTerm.trim() !== '' ? (
            results.length > 0 ? (
              <section>
                <h2 className="text-xl font-bold text-slate-900 mb-5">
                  {results.length} {results.length === 1 ? 'specialty translator' : 'specialty translators'} for &ldquo;{searchTerm}&rdquo;
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {results.map((translator) => (
                    <TranslatorCard key={translator.id} translator={translator} />
                  ))}
                </div>
              </section>
            ) : matchingLanguagePairs.length === 0 ? (
              <div className="text-center py-12">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">
                  No results found for &ldquo;{searchTerm}&rdquo;
                </h2>
                <p className="text-slate-600 mb-6">
                  Try a different search term or create a custom AI translator for this exact task.
                </p>
                {searchTerm.length > 3 && (
                  <div className="mt-6 p-6 bg-indigo-50 border border-indigo-100 rounded-xl max-w-xl mx-auto">
                    <h3 className="text-xl font-semibold text-indigo-800 mb-2">
                      Create Your Own Translator
                    </h3>
                    <p className="text-slate-700 mb-4 text-sm">
                      Can&apos;t find what you&apos;re looking for? Build your own custom AI translator in seconds.
                    </p>
                    <Link
                      href="/create"
                      className="inline-block bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm"
                    >
                      Create a Translator
                    </Link>
                  </div>
                )}
              </div>
            ) : null
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-600">
                Enter a language, dialect, or style above to search, or press <kbd className="rounded bg-white px-1.5 py-0.5 text-xs border border-slate-200 font-mono">⌘K</kbd> from anywhere.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
