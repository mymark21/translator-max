'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Loader2, AlertCircle, ArrowLeftRight, ChevronDown, Search, Share2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { canSubmit, recordSubmit, getRemaining } from '../utils/rateLimit';
import LoginButton from '../components/auth/LoginButton';
import languages from '../data/languages.json';
import TranslatorRating from './TranslatorRating';
import ProUpsellModal, { ProWallVariant } from './pro/ProUpsellModal';
import QuotaBadge from './pro/QuotaBadge';
import ProInlineCta from './pro/ProInlineCta';
import ShareButton from './share/ShareButton';
import SharePrompt from './share/SharePrompt';
import { useShare } from './share/ShareProvider';
import { SHARE_BONUS_PER_SHARE } from '../lib/share';
import { track } from '../utils/analytics';
import { TranslatorI18nProvider } from './translator/TranslatorI18nProvider';
import uiLocales from '../data/ui-locales.json';
// Use server API for translation; avoid exposing API keys in client

interface Language {
  code: string;
  name: string;
}

interface LanguageTranslatorProps {
  defaultSource?: Language;
  defaultTarget?: Language;
}

const LanguageTranslator: React.FC<LanguageTranslatorProps> = ({
  defaultSource,
  defaultTarget,
}) => {
  const { user, isVerifiedUser, getIdToken } = useAuth();
  const { isPro, openPricingModal } = useSubscription();
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isHydrated, setIsHydrated] = useState(false);
  
  // Default languages for SSR - always consistent
  const fallbackSourceLanguage: Language = {code: 'auto', name: 'Auto Detect'};
  const fallbackTargetLanguage: Language = languages.languages[0]; // English
  
  const [sourceLanguage, setSourceLanguage] = useState<Language>(defaultSource || fallbackSourceLanguage);
  const [targetLanguage, setTargetLanguage] = useState<Language>(defaultTarget || fallbackTargetLanguage);
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratingResetKey, setRatingResetKey] = useState(0);

  const { bonus: shareBonus, openShare } = useShare();

  const MAX_CHARS = isPro ? 6000 : 1500;
  // Share credits (per hour) count toward the client gate, so a visitor who
  // shared is not stopped here while the API would still accept the request.
  // Pro has no hourly cap (the worker meters it per rolling day), so the local
  // hourly gate is skipped for Pro below.
  const maxPerHour = 60 + shareBonus;
  const tier = isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest';
  const shareContext =
    sourceLanguage.code === 'auto'
      ? `${targetLanguage.name} translator`
      : `${sourceLanguage.name} to ${targetLanguage.name} translator`;

  // Quota & Pro states
  const [hourlyRemaining, setHourlyRemaining] = useState<number | null>(null);
  const [quotaResetAt, setQuotaResetAt] = useState<string | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | undefined>(undefined);
  const [monthlyUsed, setMonthlyUsed] = useState<number | undefined>(undefined);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [upsellVariant, setUpsellVariant] = useState<ProWallVariant>('hourly');
  const hasPromptedLongTextRef = useRef(false);

  // Initialize remaining quota
  useEffect(() => {
    if (tier === 'guest') {
      setHourlyRemaining(getRemaining('translate', maxPerHour));
      return;
    }

    let active = true;
    async function initUsage() {
      try {
        const token = await getIdToken();
        if (!token || !active) return;
        const res = await fetch('/api/usage/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (active && data) {
            if (typeof data.remaining === 'number') {
              setHourlyRemaining(data.remaining);
            }
            if (data.resetAt) {
              setQuotaResetAt(data.resetAt);
            }
            if (typeof data.monthlyLimit === 'number') {
              setMonthlyLimit(data.monthlyLimit);
            }
            if (typeof data.monthlyUsed === 'number') {
              setMonthlyUsed(data.monthlyUsed);
            }
          }
        }
      } catch {
        // Silently keep remaining on error
      }
    }

    initUsage();
    return () => {
      active = false;
    };
  }, [tier, getIdToken, maxPerHour]);

  // Persist home page input to localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('translatorMax:home:input');
      if (saved) setInputText(saved);
    } catch (e) {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      if (inputText) {
        localStorage.setItem('translatorMax:home:input', inputText);
      } else {
        localStorage.removeItem('translatorMax:home:input');
      }
    } catch (e) {
      // ignore
    }
  }, [inputText]);

  // Searchable dropdown states
  const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false);
  const [targetDropdownOpen, setTargetDropdownOpen] = useState(false);
  const [sourceSearchTerm, setSourceSearchTerm] = useState('');
  const [targetSearchTerm, setTargetSearchTerm] = useState('');
  const sourceDropdownRef = useRef<HTMLDivElement>(null);
  const targetDropdownRef = useRef<HTMLDivElement>(null);
  const sourceSearchInputRef = useRef<HTMLInputElement>(null);
  const targetSearchInputRef = useRef<HTMLInputElement>(null);

  // All translation is proxied via /api/translate/generic

  // Check if source and target languages are the same
  const isSameLanguage = sourceLanguage.code !== 'auto' && sourceLanguage.code === targetLanguage.code;

  // Filter languages based on search term
  const getFilteredLanguages = (searchTerm: string) => {
    if (!searchTerm) return languages.languages;
    return languages.languages.filter(lang =>
      lang.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.code.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Save language preferences to localStorage
  const saveLanguagePreferences = (source: Language, target: Language) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('translatorSourceLanguage', JSON.stringify(source));
        localStorage.setItem('translatorTargetLanguage', JSON.stringify(target));
      } catch (e) {
        console.warn('Failed to save language preferences to localStorage');
      }
    }
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sourceDropdownRef.current && !sourceDropdownRef.current.contains(event.target as Node)) {
        setSourceDropdownOpen(false);
        setSourceSearchTerm('');
      }
      if (targetDropdownRef.current && !targetDropdownRef.current.contains(event.target as Node)) {
        setTargetDropdownOpen(false);
        setTargetSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle client-side hydration and load saved preferences
  useEffect(() => {
    setIsHydrated(true);
    
    // Only load saved preferences if no default languages are provided
    if (!defaultSource && !defaultTarget) {
      const loadSavedPreferences = () => {
        try {
          const savedSource = localStorage.getItem('translatorSourceLanguage');
          const savedTarget = localStorage.getItem('translatorTargetLanguage');
          
          if (savedSource && !defaultSource) {
            const parsedSource = JSON.parse(savedSource);
            if (parsedSource.code === 'auto' || 
                languages.languages.some(lang => lang.code === parsedSource.code)) {
              setSourceLanguage(parsedSource);
            }
          }
          
          if (savedTarget && !defaultTarget) {
            const parsedTarget = JSON.parse(savedTarget);
            if (languages.languages.some(lang => lang.code === parsedTarget.code)) {
              setTargetLanguage(parsedTarget);
            }
          }
        } catch (e) {
          console.warn('Failed to load saved language preferences');
        }
      };
      
      loadSavedPreferences();
    }
  }, [defaultSource, defaultTarget]);

  // Save preferences whenever languages change (only after hydration)
  useEffect(() => {
    if (isHydrated) {
      saveLanguagePreferences(sourceLanguage, targetLanguage);
    }
  }, [sourceLanguage, targetLanguage, isHydrated]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    if (text.length > MAX_CHARS) {
      setInputText(text.slice(0, MAX_CHARS));
      if (!hasPromptedLongTextRef.current && !isPro) {
        hasPromptedLongTextRef.current = true;
        setUpsellVariant('longText');
        setUpsellOpen(true);
        track('pro_wall_long_text', { tier });
      }
    } else {
      setInputText(text);
    }
  };

  const handleLanguageSwap = () => {
    if (sourceLanguage.code === 'auto') {
      // If source is Auto Detect, move target to source and reset source to first language
      setSourceLanguage(targetLanguage);
      setTargetLanguage(languages.languages[0]); // Reset target to English (first language)
    } else {
      // Normal swap for specific languages
      setSourceLanguage(targetLanguage);
      setTargetLanguage(sourceLanguage);
    }
    setInputText(translatedText);
    setTranslatedText('');
    setError(null);
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;

    if (!isPro && !canSubmit('translate', maxPerHour)) {
      setError(
        !user
          ? 'You have reached the limit. Please take a break and come back later. Login to unlock more quota.'
          : !isVerifiedUser
            ? 'You have used this hour\'s translations. Sign in to keep going, or share to add more right now.'
            : 'You have reached the limit. Please take a break and come back later.'
      );
      if (isPro) {
        setUpsellVariant('proHourly');
        setUpsellOpen(true);
        track('pro_wall_pro_hourly', {});
      } else {
        setUpsellVariant('hourly');
        setUpsellOpen(true);
        track('pro_wall_free_hourly', { tier });
      }
      return;
    }

    setIsTranslating(true);
    setRatingResetKey((current) => current + 1);
    setTranslatedText('');
    setError(null);

    try {
      // Abort previous request if any to避免重复调用浪费
      try { (window as any).__tm_translate_abort?.abort(); } catch {}
      const controller = new AbortController();
      (window as any).__tm_translate_abort = controller;

      const idToken = await getIdToken();

      const res = await fetch('/api/translate/generic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          sourceLanguage: sourceLanguage.name,
          sourceLanguageCode: sourceLanguage.code,
          targetLanguage: targetLanguage.name,
          targetLanguageCode: targetLanguage.code,
          idToken: idToken || undefined,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        let parsedError: any = null;
        let rawText = '';
        try {
          rawText = await res.text();
          parsedError = JSON.parse(rawText);
        } catch {
          // not JSON
        }

        if (parsedError && parsedError.error) {
          if (parsedError.resetAt) setQuotaResetAt(parsedError.resetAt);
          if (typeof parsedError.monthlyLimit === 'number') {
            setMonthlyLimit(parsedError.monthlyLimit);
          }
          if (typeof parsedError.remaining === 'number') {
            setHourlyRemaining(parsedError.remaining);
          }

          if (parsedError.error === 'PRO_REQUIRED_LONG_TEXT') {
            setUpsellVariant('longText');
            setUpsellOpen(true);
            track('pro_wall_long_text', { tier });
            return;
          }
          if (parsedError.error === 'HOURLY_LIMIT' || parsedError.error === 'DAILY_LIMIT') {
            if (isPro) {
              setUpsellVariant('proHourly');
              setUpsellOpen(true);
              track('pro_wall_pro_hourly', {});
            } else {
              setUpsellVariant('hourly');
              setUpsellOpen(true);
              track('pro_wall_free_hourly', { tier });
            }
            return;
          }
          if (parsedError.error === 'MONTHLY_CHAR_LIMIT') {
            setUpsellVariant('monthly');
            setUpsellOpen(true);
            track('pro_wall_pro_monthly', {
              used: parsedError.monthlyUsed,
              limit: parsedError.monthlyLimit,
            });
            return;
          }
        }

        setError(`Translation failed: ${rawText || res.statusText}`);
        return;
      }

      // Read x-tm-* response headers
      const remainingHeader = res.headers.get('x-tm-hourly-remaining');
      const resetHeader = res.headers.get('x-tm-hourly-reset');
      const monthlyLimitHeader = res.headers.get('x-tm-monthly-limit');
      const monthlyUsedHeader = res.headers.get('x-tm-monthly-used');

      if (remainingHeader !== null && remainingHeader !== '') {
        const parsed = parseInt(remainingHeader, 10);
        if (!isNaN(parsed)) {
          setHourlyRemaining(parsed);
        }
      } else if (tier === 'guest') {
        setHourlyRemaining(getRemaining('translate', maxPerHour));
      }

      if (resetHeader) {
        setQuotaResetAt(resetHeader);
      }
      if (monthlyLimitHeader) {
        const parsed = parseInt(monthlyLimitHeader, 10);
        if (!isNaN(parsed)) {
          setMonthlyLimit(parsed);
        }
      }
      if (monthlyUsedHeader) {
        const parsed = parseInt(monthlyUsedHeader, 10);
        if (!isNaN(parsed)) {
          setMonthlyUsed(parsed);
        }
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let fullOutput = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          fullOutput += chunk;
          setTranslatedText((prev) => prev + chunk);
        }
      }

      recordSubmit('translate');
      if (tier === 'guest' && (remainingHeader === null || remainingHeader === '')) {
        setHourlyRemaining(getRemaining('translate', maxPerHour));
      }

      // 异步写入翻译日志，不阻塞用户操作
      fetch('https://translator-api.tangchijin.workers.dev/api/translation-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          translator_id: `${sourceLanguage.code}-to-${targetLanguage.code}`,
          input_text: inputText,
          output_text: fullOutput,
          email: user?.email || null,
        }),
      }).catch(() => {}); // 静默失败，不影响用户
    } catch (error) {
      console.error('Translation error:', error);
      setError('An unexpected error occurred. Please try again later.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleCopy = () => {
    if (!translatedText) return;
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClearInput = () => {
    setInputText('');
    setTranslatedText('');
    setRatingResetKey((current) => current + 1);
    setError(null);
    try {
      localStorage.removeItem('translatorMax:home:input');
    } catch (e) {
      // ignore
    }
  };

  const handleTryAnother = () => {
    setInputText('');
    setTranslatedText('');
    setRatingResetKey((current) => current + 1);
    setError(null);
    try {
      localStorage.removeItem('translatorMax:home:input');
    } catch (e) {
      // ignore
    }

    const input = document.getElementById('inputText') as HTMLTextAreaElement | null;
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  };

  // SVG Icons
  const ClearIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );

  const CopyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );

  const CheckIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20,6 9,17 4,12" />
    </svg>
  );

  // Searchable Dropdown Component
  const SearchableDropdown: React.FC<{
    label: string;
    selectedLanguage: Language;
    onLanguageSelect: (lang: Language) => void;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    searchTerm: string;
    setSearchTerm: (term: string) => void;
    dropdownRef: React.RefObject<HTMLDivElement>;
    searchInputRef: React.RefObject<HTMLInputElement>;
    includeAutoDetect?: boolean;
  }> = ({
    label,
    selectedLanguage,
    onLanguageSelect,
    isOpen,
    setIsOpen,
    searchTerm,
    setSearchTerm,
    dropdownRef,
    searchInputRef,
    includeAutoDetect = false
  }) => {
    const filteredLanguages = getFilteredLanguages(searchTerm);

    const handleSelect = (lang: Language) => {
      onLanguageSelect(lang);
      setIsOpen(false);
      setSearchTerm('');
    };

    const handleOpen = () => {
      setIsOpen(!isOpen);
      if (!isOpen) {
        setTimeout(() => {
          searchInputRef.current?.focus();
        }, 100);
      }
    };

    return (
      <div className="relative min-w-0 flex-1" ref={dropdownRef}>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <button
          type="button"
          onClick={handleOpen}
          className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-left transition-colors"
        >
          <span className="truncate pr-1 font-medium text-gray-800">{selectedLanguage.name}</span>
          <ChevronDown size={16} className={`text-gray-500 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-hidden flex flex-col">
            {/* Search Input */}
            <div className="p-2 border-b border-gray-200 sticky top-0 bg-white">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search languages..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Language List */}
            <div className="overflow-y-auto flex-1">
              {includeAutoDetect && !searchTerm && (
                <button
                  type="button"
                  onClick={() => handleSelect(fallbackSourceLanguage)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 flex items-center justify-between transition-colors ${
                    selectedLanguage.code === 'auto' ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-gray-700'
                  }`}
                >
                  <span>Auto Detect</span>
                  {selectedLanguage.code === 'auto' && <CheckIcon />}
                </button>
              )}

              {filteredLanguages.length === 0 ? (
                <div className="px-4 py-3 text-sm text-gray-500 text-center">No languages found</div>
              ) : (
                filteredLanguages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSelect(lang)}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 flex items-center justify-between transition-colors ${
                      selectedLanguage.code === lang.code ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-gray-700'
                    }`}
                  >
                    <span>{lang.name}</span>
                    {selectedLanguage.code === lang.code && <CheckIcon />}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <TranslatorI18nProvider locale="en" messages={uiLocales.en}>
      <div id="translator" className="bg-white rounded-lg shadow-lg border border-gray-200">
        {/* Language Selection Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50 rounded-t-lg">
          {/* Phones: From / To sit side by side with the swap between them, so
              the header stays one row instead of stacking into a tall column. */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex sm:flex-row sm:justify-between sm:gap-4">
            {/* Source Language */}
            <SearchableDropdown
              label="From"
              selectedLanguage={sourceLanguage}
              onLanguageSelect={setSourceLanguage}
              isOpen={sourceDropdownOpen}
              setIsOpen={setSourceDropdownOpen}
              searchTerm={sourceSearchTerm}
              setSearchTerm={setSourceSearchTerm}
              dropdownRef={sourceDropdownRef}
              searchInputRef={sourceSearchInputRef}
              includeAutoDetect={true}
            />

            {/* Swap Button */}
            <div className="mt-6 flex items-center justify-center sm:mx-4">
              <button
                onClick={handleLanguageSwap}
                className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors duration-200"
                title={sourceLanguage.code === 'auto' ? 'Move target language to source and reset target' : 'Swap languages'}
              >
                <ArrowLeftRight size={20} />
              </button>
            </div>

            {/* Target Language */}
            <SearchableDropdown
              label="To"
              selectedLanguage={targetLanguage}
              onLanguageSelect={setTargetLanguage}
              isOpen={targetDropdownOpen}
              setIsOpen={setTargetDropdownOpen}
              searchTerm={targetSearchTerm}
              setSearchTerm={setTargetSearchTerm}
              dropdownRef={targetDropdownRef}
              searchInputRef={targetSearchInputRef}
              includeAutoDetect={false}
            />
          </div>
          
          {/* Same Language Warning */}
          {isSameLanguage && (
            <div className="mx-auto max-w-2xl mt-3 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <div className="flex items-center">
                <AlertCircle size={16} className="text-amber-500 mr-2 flex-shrink-0" />
                <p className="text-sm text-amber-700">
                  Please select different languages for translation. Both source and target languages cannot be the same.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Main Translation Areas */}
        <div className="flex flex-col lg:flex-row min-h-[500px]">
          {/* Input Section */}
          <div className="flex-1 flex flex-col border-r-0 lg:border-r border-gray-200 relative">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <span className="text-lg font-medium text-gray-700">Enter text to translate</span>
            </div>

            <div className="flex-1 p-4 flex flex-col relative">
              <textarea
                id="inputText"
                value={inputText}
                onChange={handleInputChange}
                className="flex-1 w-full p-4 border-0 resize-none focus:outline-none text-lg leading-relaxed placeholder-gray-400"
                placeholder="Type your text here..."
                style={{ minHeight: '300px' }}
              />
              <div className="flex flex-wrap justify-between items-center gap-2 mt-2 pt-2 pr-16">
                <div className="flex items-center gap-3 flex-wrap">
                  {/* No meter for guests — only members see a quota to compare.
                      Pro is not metered by the hour, so it shows its monthly
                      character budget instead. */}
                  {user ? (
                    isPro ? (
                      monthlyUsed !== undefined && monthlyLimit !== undefined ? (
                        <span className="inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full border bg-indigo-50 text-indigo-700 border-indigo-200">
                          {monthlyUsed.toLocaleString()} / {monthlyLimit.toLocaleString()} characters this month
                        </span>
                      ) : null
                    ) : (
                      <>
                        <QuotaBadge
                          remaining={hourlyRemaining}
                          limit={maxPerHour}
                          isPro={false}
                          onClick={() => openPricingModal()}
                        />
                        <span className="text-xs text-gray-500">
                          Free plan: 1,500 characters. Pro: 6,000.
                        </span>
                      </>
                    )
                  ) : null}
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  {inputText.length >= MAX_CHARS && (
                    <span className="text-sm text-red-500 font-medium">Maximum limit reached</span>
                  )}
                  <div className="text-sm text-gray-500">
                    {inputText.length}/{MAX_CHARS} characters
                  </div>
                </div>
              </div>
              
              {/* Clear Button - Right Bottom Corner */}
              <button
                onClick={handleClearInput}
                disabled={!inputText}
                className="absolute bottom-4 right-4 w-12 h-12 bg-gray-400 bg-opacity-30 hover:bg-indigo-600 disabled:bg-gray-300 disabled:bg-opacity-50 text-gray-600 hover:text-white disabled:text-gray-400 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group disabled:cursor-not-allowed"
                title="Clear all text"
              >
                <ClearIcon />
                <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  Clear all
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Action Bar (between input and output) */}
          <div className="p-4 border-t border-b border-gray-200 bg-gray-50 lg:hidden">
            <div className="flex justify-center">
              <button
                onClick={handleTranslate}
                disabled={isTranslating || !inputText.trim() || isSameLanguage}
                className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center space-x-2 font-medium"
                title={isSameLanguage ? 'Please select different languages' : ''}
              >
                {isTranslating ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Translating...</span>
                  </>
                ) : (
                  <span>{isSameLanguage ? 'Select Different Languages' : 'Click to Start Translate'}</span>
                )}
              </button>
            </div>
          </div>

          {/* Output Section */}
          <div className="flex-1 flex flex-col bg-gray-50 relative min-h-[400px] lg:min-h-0">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <span className="text-lg font-medium text-gray-700">Translation</span>
            </div>

            <div className="flex-1 p-4 relative min-h-[300px] lg:min-h-0">
              {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex flex-col items-start">
                  <div className="flex items-start">
                    <AlertCircle size={20} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                    <p className="text-red-700">{error}</p>
                  </div>
                  
                  {!user && error.includes('Login to unlock more quota') && (
                    <div className="mt-3 ml-7">
                      <p className="text-sm text-gray-600 mb-2">Sign in to get higher translation limits:</p>
                      <div className="flex flex-wrap items-center gap-3">
                        <LoginButton />
                        <ShareButton variant="cta" context={shareContext} />
                      </div>
                      <p className="mt-2 text-xs text-gray-500">
                        Or share it and keep translating for free.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="h-full flex flex-col justify-between">
                {isTranslating && !translatedText ? (
                  <div className="flex-1 flex justify-center items-center">
                    <div className="flex items-center space-x-3">
                      <Loader2 size={24} className="animate-spin text-indigo-600" />
                      <span className="text-gray-600">Translating...</span>
                    </div>
                  </div>
                ) : translatedText ? (
                  <>
                    <div className="flex-1 overflow-y-auto p-4 pb-32">
                      <p className="text-lg leading-relaxed whitespace-pre-wrap">{translatedText}</p>
                    </div>
                    {!isTranslating && !isPro && (
                      <div className="px-4 pb-2">
                        <SharePrompt context={shareContext} />
                      </div>
                    )}
                    {!isPro && (
                      <div className="p-4 pt-0 pr-20">
                        <ProInlineCta placement="result_inline_home" />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <p className="text-gray-400 italic text-lg">Translation will appear here...</p>
                  </div>
                )}
              </div>

              {/* Share Button - beside Copy. Optional, never in the way. */}
              {translatedText && (
                <button
                  type="button"
                  onClick={() => openShare({ context: shareContext })}
                  title={`Share and get ${SHARE_BONUS_PER_SHARE} more translations this hour`}
                  aria-label={`Share and get ${SHARE_BONUS_PER_SHARE} more translations this hour`}
                  className="absolute bottom-[4.75rem] right-4 w-12 h-12 bg-gray-400 bg-opacity-30 hover:bg-indigo-600 text-gray-600 hover:text-white rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group"
                >
                  <Share2 size={20} />
                  <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                    Share for +{SHARE_BONUS_PER_SHARE}
                  </span>
                </button>
              )}

              {/* Copy Button - Right Bottom Corner */}
              <button
                onClick={handleCopy}
                disabled={!translatedText}
                className="absolute bottom-4 right-4 w-12 h-12 bg-gray-400 bg-opacity-30 hover:bg-green-500 disabled:bg-gray-300 disabled:bg-opacity-50 text-gray-600 hover:text-white disabled:text-gray-400 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group disabled:cursor-not-allowed"
                title="Copy translation"
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
                <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  {copied ? 'Copied!' : 'Copy text'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Rating bar — outside the translation card, below the workspace */}
        {translatedText && (
          <div className="px-4 pb-4">
            <TranslatorRating translatorId="home" resetKey={ratingResetKey} onTryAnother={handleTryAnother} />
          </div>
        )}

        {/* Desktop Action Bar */}
        <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-lg hidden lg:block">
          <div className="flex justify-center">
            <button
              onClick={handleTranslate}
              disabled={isTranslating || !inputText.trim() || isSameLanguage}
              className="px-12 py-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center space-x-3 font-medium text-lg shadow-md"
              title={isSameLanguage ? 'Please select different languages' : ''}
            >
              {isTranslating ? (
                <>
                  <Loader2 size={22} className="animate-spin" />
                  <span>Translating...</span>
                </>
              ) : (
                <span>{isSameLanguage ? 'Select Different Languages' : 'Click to Start Translate'}</span>
              )}
            </button>
          </div>
        </div>

        {/* Pro Upsell Modal */}
        <ProUpsellModal
          open={upsellOpen}
          variant={upsellVariant}
          onClose={() => setUpsellOpen(false)}
          resetAt={quotaResetAt}
          monthlyLimit={monthlyLimit}
        />
      </div>
    </TranslatorI18nProvider>
  );
};

export default LanguageTranslator;
