'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import Link from 'next/link';
import TranslatorCard from '../../components/TranslatorCard';
import { Translator } from '../../types';

export default function SearchPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<Translator[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // 懒加载静态索引以减少函数调用
  const hasLoadedIndex = useRef(false);
  const staticIndex = useRef<Translator[]>([]);

  useEffect(() => {
    const q = searchTerm.trim();
    if (q === '' || q.length < 2) {
      setResults([]);
      setIsSearching(false); // Immediately set isSearching to false when input is empty
      return;
    }

    setIsSearching(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        // 首选静态索引，失败时回退到服务端搜索
        if (!hasLoadedIndex.current) {
          const res = await fetch('/translators.index.json', { signal: controller.signal });
          if (res.ok) {
            const data = await res.json() as { translators?: any[] };
            staticIndex.current = data?.translators || [];
            hasLoadedIndex.current = true;
          }
        }

        if (hasLoadedIndex.current && staticIndex.current.length > 0) {
          const list = staticIndex.current;
          const filtered = list.filter(t =>
            t.name.toLowerCase().includes(q.toLowerCase()) ||
            (t.shortDescription || '').toLowerCase().includes(q.toLowerCase())
          ).slice(0, 60);
          setResults(filtered);
        } else {
          const res = await fetch(`/api/translators/search?q=${encodeURIComponent(q)}&limit=60`, {
            signal: controller.signal,
          });
          const data = await res.json() as { translators?: any[] };
          setResults(data?.translators || []);
        }
      } catch (e) {
        if ((e as any)?.name !== 'AbortError') {
          setResults([]);
        }
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [searchTerm]);

  return (
    <div className="bg-gray-50 py-16 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Find Your Perfect Translator</h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Search through our extensive collection of translators to find exactly what you need
          </p>

          <div className="max-w-2xl mx-auto relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={20} className="text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or description..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Search Results */}
        <div className="mt-12">
          {isSearching ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Searching...</p>
            </div>
          ) : searchTerm.trim() !== '' ? (
            results.length > 0 ? (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  {results.length} {results.length === 1 ? 'result' : 'results'} for "{searchTerm}"
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {results.map((translator) => (
                    <TranslatorCard key={translator.id} translator={translator} />
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">No results found for "{searchTerm}"</h2>
                <p className="text-gray-600 mb-6">
                  Try a different search term or browse our collection of translators.
                </p>
                {searchTerm.length > 3 && (
                  <div className="mt-6 p-6 bg-indigo-50 border border-indigo-100 rounded-lg">
                    <h3 className="text-xl font-semibold text-indigo-800 mb-3">Create Your Own Translator</h3>
                    <p className="text-gray-700 mb-4">
                      Can't find what you're looking for? Why not create your own custom translator?
                    </p>
                    <Link
                      href="/create"
                      className="inline-block bg-indigo-600 text-white px-5 py-2 rounded-md hover:bg-indigo-700 transition-colors duration-200"
                    >
                      Create a Translator
                    </Link>
                  </div>
                )}
              </div>
            )
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600">
                Enter a search term to find translators.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
