'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Loader2, AlertCircle, ArrowLeftRight, ChevronDown, Search, Send, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { canSubmit, recordSubmit, getRemaining } from '../utils/rateLimit';
import LoginButton from '../components/auth/LoginButton';
import languages from '../data/languages.json';
import TranslatorRating from './TranslatorRating';
import ProUpsellModal, { ProWallVariant } from './pro/ProUpsellModal';
import QuotaBadge from './pro/QuotaBadge';
import AdSlot from './ads/AdSlot';
import { AD_CONFIG } from '../lib/adConfig';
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
  const [isInputFocused, setIsInputFocused] = useState(false);
  
  // Default languages for SSR - always consistent
  const fallbackSourceLanguage: Language = {code: 'auto', name: 'Auto Detect'};
  const fallbackTargetLanguage: Language = languages.languages[0]; // English
  
  const [sourceLanguage, setSourceLanguage] = useState<Language>(defaultSource || fallbackSourceLanguage);
  const [targetLanguage, setTargetLanguage] = useState<Language>(defaultTarget || fallbackTargetLanguage);
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratingResetKey, setRatingResetKey] = useState(0);

  const MAX_CHARS = isPro ? 3000 : 1500;
  const maxPerHour = isPro ? 60 : isVerifiedUser ? 15 : 3;
  const tier = isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest';

  // Quota & Pro states
  const [hourlyRemaining, setHourlyRemaining] = useState<number | null>(null);
  const [quotaResetAt, setQuotaResetAt] = useState<string | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | undefined>(undefined);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [upsellVariant, setUpsellVariant] = useState<ProWallVariant>('hourly');
  const hasPromptedLongTextRef = useRef(false);
  // Mobile scroll anchor for the result flow: the 300x250 block above the
  // result. See anchorToOutput().
  const mobileAdRef = useRef<HTMLDivElement | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);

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

  // Mobile: the pinned bottom action bar is gone; the input's paper plane and
  // the compact action strip below the card are the only entry points, so the
  // tool no longer needs an IntersectionObserver to slide anything away.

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

  // Mobile: after tapping translate, bring the ad + result into view. The ad is
  // the scroll anchor, not the output: the unit lands at the very top of the
  // screen (just under the sticky navbar) so it is fully viewable, and the
  // translation peeks in below it. Jumping straight to the output skipped the
  // ad entirely — a wasted impression and a disorienting jump.
  // Desktop never scrolls: both panes already sit side by side.
  const anchorToOutput = () => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(min-width: 1024px)').matches) return;
    const el = mobileAdRef.current ?? outputRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Already parked at the anchor — leave the user where they are.
    if (rect.top > -8 && rect.top < 96) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;

    if (!canSubmit('translate', maxPerHour)) {
      setError(
        !user
          ? 'You have reached the limit. Please take a break and come back later. Login to unlock more quota.'
          : !isVerifiedUser
            ? 'You have reached the guest limit (3/hour). Please verify your email to unlock 30 translations per hour.'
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
    anchorToOutput();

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
          if (parsedError.error === 'HOURLY_LIMIT') {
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

  // Clear everything and return the caret to the input so the next
  // translation can start immediately. Focus stays synchronous for iOS Safari.
  const handleClearAndFocus = () => {
    handleClearInput();
    const input = document.getElementById('inputText') as HTMLTextAreaElement | null;
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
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
  const ClearIcon = ({ size = 16 }: { size?: number } = {}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    className?: string;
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
    includeAutoDetect = false,
    className = ''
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
      <div className={`relative min-w-0 w-full sm:w-auto sm:flex-1 ${className}`} ref={dropdownRef}>
        <div className="flex items-center gap-1.5 sm:block">
          <label className="w-8 shrink-0 text-xs sm:w-auto sm:text-sm font-medium text-gray-700 sm:mb-1">{label}</label>
          <div className="relative flex-1 min-w-0">
            <button
              type="button"
              onClick={handleOpen}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-sm sm:p-3 sm:text-base border border-gray-300 rounded-lg bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-left transition-colors"
            >
              <span className="font-medium text-gray-800 truncate">{selectedLanguage.name}</span>
              <ChevronDown size={16} className={`text-gray-500 shrink-0 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`} />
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
        </div>
      </div>
    );
  };

  return (
    <TranslatorI18nProvider locale="en" messages={uiLocales.en}>
      <div id="translator" className="bg-white rounded-lg shadow-lg border border-gray-200">
        {/* Language Selection Header */}
        <div className="px-2 py-1 sm:p-3 lg:p-2.5 border-b border-gray-200 bg-gray-50 rounded-t-lg">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 sm:flex sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            {/* Source Language */}
            <SearchableDropdown
              label="From"
              className="col-start-1 row-start-1"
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

            {/* Swap Button — sits to the right of the stacked selects on mobile */}
            <div className="col-start-2 row-start-1 row-span-2 flex items-center justify-center self-center sm:mx-4 sm:mt-6">
              <button
                onClick={handleLanguageSwap}
                className="p-1 sm:p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors duration-200"
                title={sourceLanguage.code === 'auto' ? 'Move target language to source and reset target' : 'Swap languages'}
              >
                <ArrowLeftRight size={18} />
              </button>
            </div>

            {/* Target Language */}
            <SearchableDropdown
              label="To"
              className="col-start-1 row-start-2"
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
        <div className="flex flex-col lg:flex-row lg:min-h-[400px]">
          {/* Input Section */}
          <div className="flex-1 flex flex-col border-r-0 lg:border-r border-gray-200 relative">
            <div className="hidden lg:flex items-center justify-between p-3 lg:p-2.5 border-b border-gray-200">
              <span className="text-lg font-medium text-gray-700">Enter text to translate</span>
            </div>

            <div className="flex-1 p-2 pb-1 sm:p-3 lg:p-2.5 flex flex-col relative">
              <div className="relative flex-1 flex flex-col min-h-0">
                <textarea
                  id="inputText"
                  value={inputText}
                  onChange={handleInputChange}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  className="flex-1 w-full p-2 sm:p-4 border-0 resize-none focus:outline-none text-lg leading-relaxed min-h-[110px] max-h-[300px] overflow-y-auto lg:min-h-[190px] lg:max-h-none"
                  aria-label="Type anything to translate"
                />
                {/* Placeholder rendered as an overlay so it can carry a blinking
                    caret — a native placeholder cannot be animated per-character
                    and would still show on desktop where the header says the same. */}
                {!inputText && !isInputFocused && (
                  <div className="pointer-events-none absolute left-2 top-2 right-2 text-lg text-gray-400">
                    Type anything to translate
                    <span className="caret-blink ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.18em] bg-gray-400 align-baseline" />
                  </div>
                )}
                {/* Chatbot-style send control: a paper plane reads as "send"
                    without explanation, which the plain arrow did not. */}
                <button
                  type="button"
                  onClick={handleTranslate}
                  disabled={isTranslating || !inputText.trim() || isSameLanguage}
                  className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition-all duration-200 hover:bg-indigo-700 hover:shadow-xl disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                  title={isSameLanguage ? 'Please select different languages' : 'Translate'}
                  aria-label="Translate"
                >
                  {isTranslating ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Send size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              <div className="mt-0.5 pt-1 sm:mt-1 sm:pt-1.5 border-t border-gray-100">
                <div className="flex items-center justify-between gap-3">
                  <QuotaBadge
                    remaining={hourlyRemaining}
                    limit={maxPerHour}
                    isPro={isPro}
                    onClick={() => openPricingModal()}
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    {inputText.length >= MAX_CHARS && (
                      <span className="text-sm text-red-500 font-medium">Maximum limit reached</span>
                    )}
                    <span className="text-sm text-gray-500 tabular-nums">
                      {inputText.length}/{MAX_CHARS} characters
                    </span>
                  </div>
                </div>
                {!isPro && (
                  <p className="mt-1.5 hidden text-xs text-gray-500 lg:block">
                    Free plan: 1,500 characters. Pro: 3,000.
                  </p>
                )}
              </div>

              {/* Desktop action row. On mobile this lives outside the input pane
                  as a compact 32px strip below the card, so the paper plane in
                  the textarea is the primary entry point. */}
              <div className="mt-2 hidden lg:block">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTranslate}
                    disabled={isTranslating || !inputText.trim() || isSameLanguage}
                    className="flex-1 h-12 min-h-12 px-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 active:bg-indigo-800 transition-all duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2 font-medium text-base shadow-sm hover:shadow"
                    title={isSameLanguage ? 'Please select different languages' : ''}
                  >
                    {isTranslating ? (
                      <>
                        <Loader2 size={20} className="animate-spin" />
                        <span>Translating...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={18} />
                        <span>{isSameLanguage ? 'Select Different Languages' : 'Click to Start Translate'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- Mobile-only blocks between input and result ---------- */}
          {/* Action row: same two buttons, demoted to a secondary strip. */}
          <div className="flex items-center gap-1.5 px-2 pb-1 pt-1.5 sm:pt-2 lg:hidden">
            {(inputText || translatedText) && (
              <button
                type="button"
                onClick={handleClearAndFocus}
                disabled={isTranslating}
                className="flex h-8 min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ClearIcon size={14} />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleTranslate}
              disabled={isTranslating || !inputText.trim() || isSameLanguage}
              className="flex h-8 min-h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-indigo-400"
              title={isSameLanguage ? 'Please select different languages' : ''}
            >
              {isTranslating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Translating...</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>{isSameLanguage ? 'Select Different Languages' : 'Click to Start Translate'}</span>
                </>
              )}
            </button>
          </div>

          {/* Guide: tells the user the result is below the ad, replacing the
              large empty result box that used to eat the first screen. */}
          <div className="px-2 pb-1 lg:hidden">
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-center text-[12.5px] text-gray-500 sm:py-2">
              <span aria-hidden="true">⬇️</span>
              <span>Scroll down to check the translation result</span>
              <span aria-hidden="true">⬇️</span>
            </div>
          </div>

          {/* Single 300x250 for the whole mobile page: the first-screen 320x100
              unit and the 90px bar below the tool were folded into this one.
              `scroll-mt` keeps the unit clear of the sticky navbar when it is
              used as the post-translate scroll anchor. */}
          <div ref={mobileAdRef} className="scroll-mt-14 px-2 py-1.5 sm:scroll-mt-16 sm:py-2 lg:hidden">
            <AdSlot
              slot={AD_CONFIG.SLOTS.TRANSLATOR_BETWEEN_TOOL_COMMENTS}
              fixedWidth={300}
              fixedHeight={250}
              minHeight={250}
            />
          </div>

          {/* Output Section */}
          <div ref={outputRef} className="flex flex-col bg-gray-50 relative min-h-[160px] lg:h-auto lg:flex-1 lg:min-h-0 border-t border-gray-200">
            <div className="flex items-center justify-center lg:justify-between px-2 py-1 lg:p-2.5 border-b border-gray-200">
              <span className="text-sm lg:text-lg font-medium text-gray-700">
                Translation
              </span>
            </div>

            <div className="flex-1 p-2 sm:p-3 lg:p-2.5 relative min-h-0">
              {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex flex-col items-start">
                  <div className="flex items-start">
                    <AlertCircle size={20} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                    <p className="text-red-700">{error}</p>
                  </div>
                  
                  {!user && error.includes('Login to unlock more quota') && (
                    <div className="mt-3 ml-7">
                      <p className="text-sm text-gray-600 mb-2">Sign in to get higher translation limits:</p>
                      <LoginButton />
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
                  <div className="flex-1 overflow-y-auto p-4 pb-24">
                    <p className="text-lg leading-relaxed whitespace-pre-wrap break-words">{translatedText}</p>
                  </div>
                ) : (
                  <div className="flex-1 flex items-start justify-start">
                    <p className="text-gray-400 italic text-base lg:text-lg">Translation will appear here...</p>
                  </div>
                )}
              </div>

              {/* Copy Button - Right Bottom Corner */}
              <button
                onClick={handleCopy}
                disabled={!translatedText}
                className="absolute bottom-2 right-2 w-10 h-10 bg-gray-400 bg-opacity-30 hover:bg-green-500 disabled:bg-gray-300 disabled:bg-opacity-50 text-gray-600 hover:text-white disabled:text-gray-400 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group disabled:cursor-not-allowed"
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
