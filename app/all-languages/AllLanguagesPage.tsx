'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Languages, ArrowRight, Globe, Star, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import languages from '../../data/languages.json';
import { generateLanguagePairUrl, popularLanguagePairs } from '../../utils/languageUtils';
import AdSlot from '../../components/ads/AdSlot';
import { AD_CONFIG, AD_SIZES } from '../../lib/adConfig';

interface LanguagePair {
  source: string;
  target: string;
  isPopular: boolean;
}

export default function AllLanguagesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSourceLanguage, setSelectedSourceLanguage] = useState<string>('English');
  const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false);
  const [sourceSearchTerm, setSourceSearchTerm] = useState('');
  const [seoLinksExpanded, setSeoLinksExpanded] = useState(false);
  const sourceDropdownRef = useRef<HTMLDivElement>(null);

  // Generate all possible language pairs
  const allLanguagePairs = useMemo(() => {
    const pairs: LanguagePair[] = [];
    
    languages.languages.forEach((sourceLang) => {
      languages.languages.forEach((targetLang) => {
        if (sourceLang.code !== targetLang.code) {
          const isPopular = popularLanguagePairs.some(p => 
            p.source === sourceLang.name && p.target === targetLang.name
          );
          
          pairs.push({
            source: sourceLang.name,
            target: targetLang.name,
            isPopular
          });
        }
      });
    });

    // Sort by popularity first, then alphabetically
    return pairs.sort((a, b) => {
      if (a.isPopular && !b.isPopular) return -1;
      if (!a.isPopular && b.isPopular) return 1;
      
      const sourceCompare = a.source.localeCompare(b.source);
      if (sourceCompare !== 0) return sourceCompare;
      
      return a.target.localeCompare(b.target);
    });
  }, []);

  // Filter pairs for the selected source language
  const currentLanguagePairs = useMemo(() => {
    if (!selectedSourceLanguage) return [];
    
    return allLanguagePairs.filter(pair => {
      const matchesSource = pair.source === selectedSourceLanguage;
      const matchesSearch = searchTerm === '' || 
        pair.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${pair.source} to ${pair.target}`.toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchesSource && matchesSearch;
    });
  }, [allLanguagePairs, selectedSourceLanguage, searchTerm]);

  const uniqueLanguages = useMemo(
    () => languages.languages.map((lang) => lang.name).sort(),
    []
  );

  // Filter source languages based on search
  const filteredSourceLanguages = useMemo(() => {
    if (!sourceSearchTerm) return uniqueLanguages;
    return uniqueLanguages.filter(lang => 
      lang.toLowerCase().includes(sourceSearchTerm.toLowerCase())
    );
  }, [sourceSearchTerm, uniqueLanguages]);

  // Curated SEO links rendered on initial SSR/first paint (~150 links covering
  // all popular pairs + bidirectional English hubs for every supported language)
  // so mobile browsers avoid hydrating 4,160 hidden DOM nodes until expanded.
  const curatedSeoPairs = useMemo(() => {
    const seen = new Set<string>();
    const result: LanguagePair[] = [];
    const addPair = (source: string, target: string, isPopular: boolean) => {
      if (source === target) return;
      const key = `${source}::${target}`;
      if (seen.has(key)) return;
      seen.add(key);
      result.push({ source, target, isPopular });
    };
    for (const p of popularLanguagePairs) {
      addPair(p.source, p.target, true);
    }
    for (const lang of uniqueLanguages) {
      if (lang !== 'English') {
        const toIsPop = seen.has(`English::${lang}`);
        const fromIsPop = seen.has(`${lang}::English`);
        addPair('English', lang, toIsPop);
        addPair(lang, 'English', fromIsPop);
      }
    }
    return result;
  }, [uniqueLanguages]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sourceDropdownRef.current && !sourceDropdownRef.current.contains(event.target as Node)) {
        setSourceDropdownOpen(false);
        setSourceSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      {/* Header Section */}
      <section className="bg-white py-6 sm:py-8 border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center text-slate-500 hover:text-slate-800 mb-3 sm:mb-5 text-xs sm:text-sm transition-colors"
          >
            <ArrowLeft size={16} className="mr-2" />
            Back to home
          </Link>

          <div className="max-w-4xl">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-2 sm:mb-3 tracking-tight leading-snug">
              All Language AI Translators
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-slate-600 leading-relaxed mb-4 sm:mb-5">
              Complete directory of AI translator language pairs. Choose from over {allLanguagePairs.length} language combinations
              with instant, accurate translations powered by advanced AI.
            </p>
            <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
              <div className="flex items-center bg-slate-100 text-slate-700 border border-slate-200/80 px-2.5 py-1 rounded-full">
                <Globe size={14} className="mr-1.5" />
                {languages.languages.length} Languages Available
              </div>
              <div className="flex items-center bg-slate-100 text-slate-700 border border-slate-200/80 px-2.5 py-1 rounded-full">
                <Languages size={14} className="mr-1.5" />
                {allLanguagePairs.length}+ Translation Pairs
              </div>
              <div className="flex items-center bg-slate-100 text-slate-700 border border-slate-200/80 px-2.5 py-1 rounded-full">
                <Star size={14} className="mr-1.5" />
                AI-Powered Accuracy
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Popular Language Pairs Section - Always Visible */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
            <Star className="mr-3 text-yellow-500" size={24} />
            Popular AI Translator Pairs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {popularLanguagePairs.slice(0, 12).map((pair, index) => (
              <Link
                key={index}
                href={generateLanguagePairUrl(pair.source, pair.target)}
                className="bg-slate-50 p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 border border-indigo-200 hover:border-indigo-300 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center">
                      <Languages size={18} className="text-white" />
                    </div>
                    <div>
                      <div className="font-medium text-slate-900 group-hover:text-indigo-600">
                        {pair.source} to {pair.target}
                      </div>
                      <div className="text-sm text-indigo-600 font-medium">
                        Popular Choice
                      </div>
                    </div>
                  </div>
                  <ArrowRight 
                    size={16} 
                    className="text-indigo-400 group-hover:text-indigo-600 transform group-hover:translate-x-1 transition-all duration-200" 
                  />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Custom Language Selection Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 mb-2 flex items-center">
              <Search className="mr-3 text-indigo-600" size={20} />
              Find Specific Language Pairs
            </h2>
            <p className="text-slate-600 text-sm">
              Currently showing translations from <strong>{selectedSourceLanguage}</strong>. Change the source language below to explore other options.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Source Language Selector */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Change Source Language
              </label>
              <div className="relative" ref={sourceDropdownRef}>
                <button
                  onClick={() => setSourceDropdownOpen(!sourceDropdownOpen)}
                  className="w-full px-4 py-3 text-left border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white flex items-center justify-between"
                >
                  <span className="text-slate-900">
                    {selectedSourceLanguage}
                  </span>
                  <ChevronDown size={16} className={`transform transition-transform ${sourceDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {sourceDropdownOpen && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                    {/* Search Input for Source Languages */}
                    <div className="p-3 border-b border-slate-200">
                      <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search source languages..."
                          value={sourceSearchTerm}
                          onChange={(e) => setSourceSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    </div>

                    {/* Language Options */}
                    <div className="max-h-48 overflow-y-auto">
                      {/* Reset Option */}
                      <button
                        onClick={() => {
                          setSelectedSourceLanguage('English');
                          setSourceDropdownOpen(false);
                          setSourceSearchTerm('');
                          setSearchTerm('');
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-indigo-50 flex items-center text-sm border-b border-slate-100"
                      >
                        <Languages size={16} className="mr-3 text-indigo-500" />
                        <span className="font-medium text-indigo-600">Reset to English (Default)</span>
                      </button>

                      {filteredSourceLanguages.map((lang) => (
                        <button
                          key={lang}
                          onClick={() => {
                            setSelectedSourceLanguage(lang);
                            setSourceDropdownOpen(false);
                            setSourceSearchTerm('');
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-indigo-50 flex items-center text-sm"
                        >
                          <Languages size={16} className="mr-3 text-indigo-500" />
                          <span className="font-medium text-slate-900">{lang}</span>
                        </button>
                      ))}
                      
                      {filteredSourceLanguages.length === 0 && (
                        <div className="px-4 py-2 text-slate-500 text-sm">
                          No languages found
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Target Language Search */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Search Target Languages
              </label>
              <div className="relative">
                <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={`Search languages to translate from ${selectedSourceLanguage}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Results Count */}
          {selectedSourceLanguage && (
            <div className="mt-4 text-sm text-slate-600">
              From <strong>{selectedSourceLanguage}</strong> to {currentLanguagePairs.length} target language{currentLanguagePairs.length !== 1 ? 's' : ''}
              {searchTerm && ` matching "${searchTerm}"`}
            </div>
          )}
        </div>


        {/* Language Pair Results Section */}
        <section>
          {selectedSourceLanguage && (
            <>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <Languages className="mr-3 text-indigo-600" size={24} />
                From {selectedSourceLanguage} to Other Languages
                <span className="ml-3 text-sm font-normal text-slate-500">
                  ({currentLanguagePairs.length} options)
                </span>
              </h2>

              {currentLanguagePairs.length === 0 ? (
                <div className="bg-white rounded-lg p-8 text-center">
                  <div className="text-slate-500 mb-4">
                    <Search size={48} className="mx-auto mb-4 text-slate-300" />
                    <p className="text-lg font-medium">No target languages found</p>
                    <p className="text-sm">Try adjusting your search term or select a different source language</p>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {currentLanguagePairs.map((pair, index) => (
                      <Link
                        key={index}
                        href={generateLanguagePairUrl(pair.source, pair.target)}
                        className={`p-4 rounded-lg transition-all duration-200 border group ${
                          pair.isPopular 
                            ? 'bg-slate-50 border-indigo-200 hover:border-indigo-300' 
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {pair.isPopular && (
                              <Star size={14} className="text-yellow-500 flex-shrink-0" />
                            )}
                            <span className={`text-sm font-medium ${
                              pair.isPopular ? 'text-indigo-700' : 'text-slate-700'
                            } group-hover:text-indigo-600`}>
                              {pair.target}
                            </span>
                          </div>
                          <ArrowRight 
                            size={14} 
                            className="text-slate-400 group-hover:text-indigo-600 transform group-hover:translate-x-1 transition-all duration-200" 
                          />
                        </div>
                        {pair.isPopular && (
                          <div className="mt-2 text-xs text-indigo-600 font-medium">
                            Popular Choice
                          </div>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <AdSlot
          slot={AD_CONFIG.SLOTS.DIRECTORY_AFTER_LIST}
          sizes={AD_SIZES.BANNER}
          className="mt-10 max-w-5xl mx-auto"
        />

        {/* Footer Info */}
        <div className="mt-16 bg-slate-50 rounded-lg p-8 text-center">
          <h3 className="text-xl font-bold text-slate-900 mb-4">
            Why Choose Our AI Translator?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <div className="font-semibold text-indigo-600 mb-2">Instant Translation</div>
              <p className="text-slate-600">Get accurate translations in seconds with our advanced AI technology</p>
            </div>
            <div>
              <div className="font-semibold text-indigo-600 mb-2">60+ Languages</div>
              <p className="text-slate-600">Comprehensive language support for global communication</p>
            </div>
            <div>
              <div className="font-semibold text-indigo-600 mb-2">Free & Reliable</div>
              <p className="text-slate-600">Professional-quality translations at no cost, available 24/7</p>
            </div>
          </div>
        </div>

        {/* Complete SEO Links Directory */}
        <section className="mt-16">
          <div className="bg-white rounded-lg shadow-sm p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">
                Complete AI Translator Directory - All Language Combinations
              </h2>
              <button
                onClick={() => setSeoLinksExpanded(!seoLinksExpanded)}
                className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 text-sm font-medium"
              >
                {seoLinksExpanded ? (
                  <>
                    <EyeOff size={16} />
                    <span>Hide Directory</span>
                    <ChevronUp size={16} />
                  </>
                ) : (
                  <>
                    <Eye size={16} />
                    <span>Show Full Directory</span>
                    <ChevronDown size={16} />
                  </>
                )}
              </button>
            </div>
            
            <p className="text-slate-600 text-center mb-8 max-w-4xl mx-auto">
              Explore our comprehensive collection of AI translator tools for every language pair. 
              Click any link below to access instant, accurate translations between your chosen languages.
            </p>

            {/* Collapsible Links Container: render curated SEO hubs initially, expand all 4,160 pairs on click */}
            {seoLinksExpanded ? (
              <div className="space-y-8">
                {uniqueLanguages.map((sourceLang) => {
                  const targetLanguages = uniqueLanguages.filter(lang => lang !== sourceLang);
                  
                  return (
                    <div key={sourceLang} className="border-b border-slate-100 last:border-b-0 pb-6 last:pb-0">
                      <h3 className="text-lg font-semibold text-slate-900 mb-4 bg-slate-50 px-4 py-2 rounded-lg">
                        {sourceLang} AI Translator - Translate from {sourceLang} to:
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {targetLanguages.map((targetLang) => {
                          const isPopular = popularLanguagePairs.some(p => 
                            p.source === sourceLang && p.target === targetLang
                          );
                          
                          return (
                            <Link
                              key={`${sourceLang}-${targetLang}`}
                              href={generateLanguagePairUrl(sourceLang, targetLang)}
                              className={`text-sm px-3 py-2 rounded-md transition-colors duration-200 block text-center ${
                                isPopular 
                                  ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200 font-medium' 
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                              title={`${sourceLang} to ${targetLang} Online Translator - Free AI Translation Tool`}
                            >
                              {sourceLang} to {targetLang} Online Translator
                              {isPopular && <span className="ml-1 text-xs">⭐</span>}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {curatedSeoPairs.map((pair) => (
                    <Link
                      key={`${pair.source}-${pair.target}`}
                      href={generateLanguagePairUrl(pair.source, pair.target)}
                      className={`text-sm px-3 py-2 rounded-md transition-colors duration-200 block text-center ${
                        pair.isPopular
                          ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200 font-medium'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                      title={`${pair.source} to ${pair.target} Online Translator - Free AI Translation Tool`}
                    >
                      {pair.source} to {pair.target} Online Translator
                      {pair.isPopular && <span className="ml-1 text-xs">⭐</span>}
                    </Link>
                  ))}
                </div>
                <p className="mt-4 text-center text-xs text-slate-500">
                  Showing {curatedSeoPairs.length} popular &amp; English hub combinations. Click &ldquo;Show Full Directory&rdquo; above to browse all {allLanguagePairs.length} pairs.
                </p>
              </div>
            )}

            {/* SEO Footer Text */}
            <div className="mt-12 pt-8 border-t border-slate-200">
              <div className="text-center text-sm text-slate-600 space-y-2">
                <p>
                  <strong>Free AI Translator</strong> - Supporting {uniqueLanguages.length} languages with over {allLanguagePairs.length} translation combinations. 
                  Our advanced AI translator provides instant, accurate translations for all your multilingual communication needs.
                </p>
                <p>
                  Popular translation services include: English to Chinese translator, Spanish to English translator, 
                  French to English translator, German to English translator, and many more language pairs.
                </p>
                <p>
                  All translation tools are free to use, require no registration, and provide professional-quality results 
                  powered by state-of-the-art artificial intelligence technology.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}