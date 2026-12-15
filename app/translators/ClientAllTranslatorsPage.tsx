'use client';

import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import TranslatorCard, { type TranslatorCardSummary } from '../../components/TranslatorCard';
import Pagination from '../../components/Pagination';
import AlphabetFilter from '../../components/AlphabetFilter';
import AdSlot from '../../components/ads/AdSlot';
import { AD_CONFIG } from '../../lib/adConfig';

interface ClientAllTranslatorsPageProps {
  translators: TranslatorCardSummary[];
}

const ITEMS_PER_PAGE = 9;

export default function ClientAllTranslatorsPage({ translators }: ClientAllTranslatorsPageProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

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
    if (isSearchFocused || searchTerm.trim() !== '') {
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
  }, [translators, currentPage, isSearchFocused, searchTerm]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of the page
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleSearchFocus = () => {
    setIsSearchFocused(true);
  };

  const handleSearchBlur = () => {
    // Only hide search results if search term is empty
    if (searchTerm.trim() === '') {
      setIsSearchFocused(false);
    }
  };

  // Determine what to show
  const showDefaultView = !isSearchFocused && searchTerm.trim() === '';
  const showSearchResults = isSearchFocused || searchTerm.trim() !== '';

  return (
    <div className="bg-gray-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">All Translators</h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Explore our full collection of translation tools for every language and purpose
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={20} className="text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              placeholder="Search translators by name or description..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          
          {/* Alphabet Filter */}
          <div className="mt-8">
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
                <p className="text-gray-600">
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
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">No results found for "{searchTerm}"</h2>
                  <p className="text-gray-600">
                    Try a different search term or browse our collection of translators.
                  </p>
                </div>
              )
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-600">
                  Start typing to search for translators...
                </p>
              </div>
            )}
          </>
        )}

        <AdSlot
          slot={AD_CONFIG.SLOTS.DIRECTORY_AFTER_LIST}
          format="auto"
          minHeight={100}
          className="mt-12 max-w-5xl mx-auto"
        />
      </div>
    </div>
  );
}