'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import TranslatorCard, { type TranslatorCardSummary } from '../../components/TranslatorCard';
import Pagination from '../../components/Pagination';
import AlphabetFilter from '../../components/AlphabetFilter';
import AdSlot from '../../components/ads/AdSlot';
import { AD_CONFIG, AD_SIZES } from '../../lib/adConfig';
import { PUBLIC_CATEGORY_IDS, TRANSLATOR_CATEGORIES } from '../../lib/translatorExperience';

interface ClientAllTranslatorsPageProps {
  translators: TranslatorCardSummary[];
}

const ITEMS_PER_PAGE = 9;

export default function ClientAllTranslatorsPage({ translators }: ClientAllTranslatorsPageProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  // Filter translators based on search term
  const filteredTranslators = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (query === '') {
      return [];
    }
    return translators.filter(translator =>
      translator.name.toLowerCase().includes(query) ||
      (translator.shortDescription || '').toLowerCase().includes(query)
    );
  }, [translators, searchTerm]);

  // Calculate pagination data for default view (when not searching)
  const { defaultTranslators, defaultTotalPages } = useMemo(() => {
    if (searchTerm.trim() !== '') {
      return { defaultTranslators: [], defaultTotalPages: 0 };
    }
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const defaultTranslators = translators.slice(startIndex, endIndex);
    const defaultTotalPages = Math.ceil(translators.length / ITEMS_PER_PAGE);

    return {
      defaultTranslators,
      defaultTotalPages
    };
  }, [translators, currentPage, searchTerm]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of the page
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  // Immediately restore paginated directory whenever search input is empty
  const showDefaultView = searchTerm.trim() === '';
  const showSearchResults = searchTerm.trim() !== '';

  return (
    <div className="bg-slate-50 py-8 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2 sm:mb-3 tracking-tight">All Translators</h1>
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto mb-5 sm:mb-7">
            Explore our full collection of translation tools for every language and purpose
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={20} className="text-slate-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Search translators by name or description..."
              className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          
          {/* Browse by Topic */}
          <nav aria-label="Browse by Topic" className="mt-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Browse by Topic
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {PUBLIC_CATEGORY_IDS.map((catId) => {
                const cat = TRANSLATOR_CATEGORIES[catId];
                return (
                  <Link
                    key={cat.id}
                    href={`/translators/category/${cat.slug}`}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                  >
                    {cat.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Alphabet Filter */}
          <div className="mt-6">
            <AlphabetFilter />
          </div>
        </div>
        
        {/* Default View - Show all translators with pagination */}
        {showDefaultView && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {defaultTranslators.map((translator) => (
                <TranslatorCard key={translator.id} translator={translator} />
              ))}
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={defaultTotalPages}
              onPageChange={handlePageChange}
            />
          </>
        )}

        {/* Search Results View */}
        {showSearchResults && (
          <>
            {/* Search Results Header */}
            {searchTerm.trim() !== '' && (
              <div className="text-center mb-6">
                <p className="text-slate-600">
                  {filteredTranslators.length} {filteredTranslators.length === 1 ? 'result' : 'results'} 
                  {searchTerm && ` for "${searchTerm}"`}
                </p>
              </div>
            )}

            {/* Search Results */}
            {searchTerm.trim() !== '' ? (
              filteredTranslators.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredTranslators.map((translator) => (
                    <TranslatorCard key={translator.id} translator={translator} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold text-slate-900 mb-4">No results found for "{searchTerm}"</h2>
                  <p className="text-slate-600">
                    Try a different search term or browse our collection of translators.
                  </p>
                </div>
              )
            ) : (
              <div className="text-center py-12">
                <p className="text-slate-600">
                  Start typing to search for translators...
                </p>
              </div>
            )}
          </>
        )}

        <AdSlot
          slot={AD_CONFIG.SLOTS.DIRECTORY_AFTER_LIST}
          sizes={AD_SIZES.BANNER}
          className="mt-12 max-w-5xl mx-auto"
        />
      </div>
    </div>
  );
}