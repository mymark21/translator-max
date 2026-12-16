'use client';

import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Loader2,
  AlertCircle,
  ArrowLeftRight,
  ChevronDown,
  Search,
  Upload,
  Download,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  ClipboardPaste,
  Square,
  Star,
  History,
  X,
  Sparkles,
  Copy,
  Check,
  Columns2,
  RefreshCw,
  CheckCircle2,
  Zap,
  Share2,
} from 'lucide-react';
import {
  buildTranslationCacheKey,
  getCachedTranslation,
  setCachedTranslation,
} from '../lib/translationCache';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { canSubmit, recordSubmit, getRemaining } from '../utils/rateLimit';
import LoginButton from '../components/auth/LoginButton';
import languages from '../data/languages.json';
import TranslatorRating from './TranslatorRating';
import type { ProWallVariant } from './pro/ProUpsellModal';
import QuotaBadge from './pro/QuotaBadge';
import ShareButton from './share/ShareButton';
import SharePrompt from './share/SharePrompt';
import { useShare } from './share/ShareProvider';
import { MAX_CHARS_BY_TIER } from '../lib/proPlan';
import { track } from '../utils/analytics';
import { TranslatorI18nProvider, useTranslatorI18n } from './translator/TranslatorI18nProvider';
import uiLocaleEn from '../data/ui-locale-en.json';
import { isPdfFile, orderExportFormats, type ExportFormat } from '../lib/exportCore';
import type { PdfLayout } from '../lib/pdfInput';
import type { PageSize } from '../lib/pagePresets';
import { getLanguageCore, isRtlLanguage, searchLanguages } from '../lib/languageCore';
import {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  loadHistory,
  toggleFavorite,
  type HistoryEntry,
} from '../lib/translationHistory';
import { useSpeech } from './translator/useSpeech';

const PdfTranslator = dynamic(() => import('./PdfTranslator'), { ssr: false });
const ProUpsellModal = dynamic(() => import('./pro/ProUpsellModal'), { ssr: false });
const TranslationHistoryDrawer = dynamic(
  () => import('./translator/TranslationHistoryDrawer'),
  { ssr: false }
);

const fileErrorKey: Record<string, string> = {
  oversized_pdf: 'translationArea.upload.errors.oversized',
  oversized_file: 'translationArea.upload.errors.oversized',
  encrypted_pdf: 'translationArea.upload.errors.encrypted',
  too_many_pages: 'translationArea.upload.errors.tooManyPages',
  empty_pdf: 'translationArea.upload.errors.empty',
  no_extractable_text: 'translationArea.upload.errors.noText',
  empty_file: 'translationArea.upload.errors.empty',
  pdf_parse_failed: 'translationArea.upload.errors.parseFailed',
  unsupported: 'translationArea.upload.errors.unsupported',
};

interface Language {
  code: string;
  name: string;
}

type TranslationTone = 'standard' | 'natural' | 'formal' | 'casual' | 'concise';

const TONE_OPTIONS: Array<{ id: TranslationTone; label: string; hint: string }> = [
  { id: 'standard', label: 'Standard', hint: 'Balanced & faithful' },
  { id: 'natural', label: 'Natural', hint: 'Idiomatic native phrasing' },
  { id: 'formal', label: 'Formal', hint: 'Polite & business-ready' },
  { id: 'casual', label: 'Casual', hint: 'Warm & conversational' },
  { id: 'concise', label: 'Concise', hint: 'Crisp & to the point' },
];

const DEFAULT_RECENT_SOURCES: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'zh', name: 'Chinese (Simplified)' },
  { code: 'es', name: 'Spanish' },
];

const DEFAULT_RECENT_TARGETS: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'zh', name: 'Chinese (Simplified)' },
  { code: 'es', name: 'Spanish' },
];

interface LanguageTranslatorProps {
  defaultSource?: Language;
  defaultTarget?: Language;
}

interface LanguageOutputPaneProps {
  isTranslating: boolean;
  translatedText: string;
  isRtl: boolean;
  shareContext: string;
}

/**
 * INP optimization: streaming updates `translatedText` frequently. Isolating the
 * rendered text body inside a memoized component prevents re-rendering language
 * dropdowns, tone bars, and the source textarea on every token chunk.
 */
const LanguageOutputPane = memo(function LanguageOutputPane({
  isTranslating,
  translatedText,
  isRtl,
  shareContext,
}: LanguageOutputPaneProps) {
  if (isTranslating && !translatedText) {
    return (
      <div className="flex-1 flex justify-center items-center py-8">
        <div className="flex items-center space-x-3">
          <Loader2 size={22} className="animate-spin text-indigo-600" />
          <span className="text-sm font-medium text-slate-600">Translating...</span>
        </div>
      </div>
    );
  }

  if (translatedText) {
    return (
      <>
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          <p
            dir={isRtl ? 'rtl' : 'ltr'}
            className="text-base sm:text-lg leading-relaxed whitespace-pre-wrap text-slate-900"
          >
            {translatedText}
          </p>
        </div>
        {!isTranslating && (
          <div className="px-3 sm:px-4 pb-2">
            <SharePrompt context={shareContext} />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-8 text-center px-4">
      <p className="text-slate-400 text-base sm:text-lg">Translation will appear here...</p>
      <p className="mt-1.5 text-xs text-slate-400">
        Instant streaming · 5 AI tones · Free TXT, MD &amp; PDF export
      </p>
    </div>
  );
});

function formatMobileLanguageName(name: string): string {
  if (name === 'Chinese (Simplified)') return 'Chinese (SC)';
  if (name === 'Chinese (Traditional)') return 'Chinese (TC)';
  if (name === 'Myanmar (Burmese)') return 'Burmese';
  return name;
}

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
  fallbackSourceLanguage: Language;
  quickPills: Language[];
  align?: 'left' | 'right';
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
  fallbackSourceLanguage,
  quickPills,
  align = 'left',
}) => {
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const filteredLanguages = useMemo(() => {
    return searchTerm ? searchLanguages(searchTerm) : languages.languages;
  }, [searchTerm]);

  const selectableList = useMemo(() => {
    const items: Language[] = [];
    if (includeAutoDetect && !searchTerm) {
      items.push(fallbackSourceLanguage);
    }
    return [...items, ...filteredLanguages];
  }, [includeAutoDetect, searchTerm, fallbackSourceLanguage, filteredLanguages]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [searchTerm, isOpen]);

  const handleSelect = (lang: Language) => {
    onLanguageSelect(lang);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSearchTerm('');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        selectableList.length > 0 ? (prev + 1) % selectableList.length : 0
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        selectableList.length > 0
          ? (prev - 1 + selectableList.length) % selectableList.length
          : 0
      );
      return;
    }
    if (e.key === 'Enter' && selectableList[highlightedIdx]) {
      e.preventDefault();
      handleSelect(selectableList[highlightedIdx]);
    }
  };

  const visiblePills = useMemo(() => {
    const pills: Language[] = [];
    if (includeAutoDetect) pills.push(fallbackSourceLanguage);
    for (const p of quickPills) {
      if (pills.length >= (includeAutoDetect ? 4 : 3)) break;
      if (!pills.some((x) => x.code === p.code)) pills.push(p);
    }
    return pills;
  }, [includeAutoDetect, fallbackSourceLanguage, quickPills]);

  return (
    <div className="relative min-w-0 flex-1" ref={dropdownRef}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {/* Quick language pills (desktop & tablet) */}
        <div className="hidden sm:flex items-center gap-1 overflow-x-auto no-scrollbar">
          {visiblePills.map((pill) => {
            const active = selectedLanguage.code === pill.code;
            const shortLabel =
              pill.code === 'auto'
                ? 'Auto'
                : pill.name.replace(/\s*\([^)]*\)/g, '');
            return (
              <button
                key={pill.code}
                type="button"
                onClick={() => onLanguageSelect(pill)}
                className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={handleOpen}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="w-full flex items-center justify-between px-2.5 sm:px-3 py-2 sm:py-2.5 border border-slate-200 rounded-xl bg-white hover:border-slate-300 hover:bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-left transition-all"
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="sm:hidden truncate font-semibold text-sm text-slate-800">
            {formatMobileLanguageName(selectedLanguage.name)}
          </span>
          <span className="hidden sm:inline truncate font-semibold text-sm sm:text-base text-slate-800">
            {selectedLanguage.name}
          </span>
          {selectedLanguage.code !== 'auto' &&
            getLanguageCore(selectedLanguage.code).nativeName.toLowerCase() !==
              selectedLanguage.name.toLowerCase() && (
              <span className="hidden md:inline text-xs text-slate-400 truncate">
                {getLanguageCore(selectedLanguage.code).nativeName}
              </span>
            )}
        </span>
        <ChevronDown
          size={16}
          className={`text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute z-50 mt-1.5 w-[min(280px,calc(100vw-2rem))] sm:w-full sm:min-w-[240px] bg-white border border-slate-200 rounded-xl shadow-xl max-h-72 overflow-hidden flex flex-col ${
            align === 'right' ? 'right-0 sm:left-0 sm:right-auto' : 'left-0'
          }`}
        >
          <div className="p-2 border-b border-slate-100 sticky top-0 bg-white">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search 65+ languages (e.g. 日本語, es)..."
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="overflow-y-auto flex-1 py-1" role="listbox">
            {selectableList.length === 0 ? (
              <div className="px-4 py-4 text-sm text-slate-500 text-center">
                No languages found
              </div>
            ) : (
              selectableList.map((lang, idx) => {
                const isSelected = selectedLanguage.code === lang.code;
                const isHighlighted = idx === highlightedIdx;
                const meta = lang.code === 'auto' ? null : getLanguageCore(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => handleSelect(lang)}
                    className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : isHighlighted
                          ? 'bg-slate-100 text-slate-900'
                          : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{lang.name}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      {meta && meta.nativeName !== lang.name && (
                        <span className="text-xs text-slate-400">{meta.nativeName}</span>
                      )}
                      {isSelected && <Check size={14} className="text-indigo-600" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const LanguageTranslatorInner: React.FC<LanguageTranslatorProps> = ({
  defaultSource,
  defaultTarget,
}) => {
  const { t } = useTranslatorI18n();
  const { user, isVerifiedUser, getIdToken } = useAuth();
  const { isPro, openPricingModal } = useSubscription();
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [fileMessage, setFileMessage] = useState<{ type: 'error' | 'warn'; text: string } | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [inputFormat, setInputFormat] = useState<ExportFormat | null>(null);
  const [inputPageSize, setInputPageSize] = useState<PageSize | null>(null);
  const [inputLayout, setInputLayout] = useState<PdfLayout | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const scrolledToResult = useRef(false);
  const [isHydrated, setIsHydrated] = useState(false);

  const fallbackSourceLanguage: Language = useMemo(
    () => ({ code: 'auto', name: 'Auto Detect' }),
    []
  );
  const fallbackTargetLanguage: Language = languages.languages[0]; // English

  const [sourceLanguage, setSourceLanguage] = useState<Language>(
    defaultSource || fallbackSourceLanguage
  );
  const [targetLanguage, setTargetLanguage] = useState<Language>(
    defaultTarget || fallbackTargetLanguage
  );
  const [recentSources, setRecentSources] = useState<Language[]>(DEFAULT_RECENT_SOURCES);
  const [recentTargets, setRecentTargets] = useState<Language[]>(DEFAULT_RECENT_TARGETS);

  const [tone, setTone] = useState<TranslationTone>('standard');
  const [showContext, setShowContext] = useState(false);
  const [contextHint, setContextHint] = useState('');
  const [autoTranslate, setAutoTranslate] = useState(true);

  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedBilingual, setCopiedBilingual] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratingResetKey, setRatingResetKey] = useState(0);
  const [translationLatency, setTranslationLatency] = useState<{
    ms: number;
    cached: boolean;
  } | null>(null);
  const [backTranslation, setBackTranslation] = useState<{
    text: string;
    loading: boolean;
    error: string | null;
    targetLabel: string;
  } | null>(null);
  const [proNudgeDismissed, setProNudgeDismissed] = useState(false);

  // History & favorites
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);

  // Speech (TTS + STT)
  const {
    ttsSupported,
    speakingId,
    speak,
    stopSpeaking,
    sttSupported,
    isListening,
    toggleListening,
  } = useSpeech();

  const { bonus: shareBonus, openShare } = useShare();

  const MAX_CHARS = MAX_CHARS_BY_TIER[isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest'];
  const maxPerHour = 60 + shareBonus;
  const tier = isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest';

  const shareContext =
    sourceLanguage.code === 'auto'
      ? `${targetLanguage.name} translator`
      : `${sourceLanguage.name} to ${targetLanguage.name} translator`;

  const [hourlyRemaining, setHourlyRemaining] = useState<number | null>(null);
  const [quotaResetAt, setQuotaResetAt] = useState<string | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | undefined>(undefined);
  const [monthlyUsed, setMonthlyUsed] = useState<number | undefined>(undefined);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [upsellVariant, setUpsellVariant] = useState<ProWallVariant>('hourly');
  const hasPromptedLongTextRef = useRef(false);

  const activeAbortRef = useRef<AbortController | null>(null);
  const lastTranslatedSigRef = useRef<string>('');
  const dragDepthRef = useRef(0);

  // INP: defer word/character counting so fast typing never contends with textarea paint
  const deferredInputText = useDeferredValue(inputText);
  const deferredWordCount = useMemo(() => {
    const trimmed = deferredInputText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [deferredInputText]);

  const targetWordCount = useMemo(() => {
    const trimmed = translatedText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [translatedText]);

  // Sample chips customized to the active source language (when set)
  const sampleChips = useMemo(() => {
    const srcMeta =
      sourceLanguage.code !== 'auto' ? getLanguageCore(sourceLanguage.code) : null;
    const chips: Array<{ label: string; text: string; tone?: TranslationTone }> = [];
    if (srcMeta && srcMeta.code !== 'en') {
      chips.push({
        label: `Sample (${srcMeta.nativeName})`,
        text: srcMeta.samplePhrase,
      });
    }
    chips.push(
      {
        label: 'Business email',
        text: 'Hi team, could you share the updated launch timeline before Friday afternoon? Thank you!',
        tone: 'formal',
      },
      {
        label: 'Everyday chat',
        text: "Hey! Are we still on for coffee tomorrow morning? Let me know what time works best.",
        tone: 'casual',
      },
      {
        label: 'Product copy',
        text: 'Translate documents, websites, and everyday messages with natural tone control in seconds.',
        tone: 'natural',
      }
    );
    return chips.slice(0, 3);
  }, [sourceLanguage.code]);

  useEffect(() => {
    if (!translatedText || scrolledToResult.current) return;
    scrolledToResult.current = true;
    if (typeof window === 'undefined' || window.matchMedia('(min-width: 1024px)').matches) {
      return;
    }
    const node = outputRef.current;
    if (!node) return;
    requestAnimationFrame(() => node.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [translatedText]);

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
            if (typeof data.remaining === 'number') setHourlyRemaining(data.remaining);
            if (data.resetAt) setQuotaResetAt(data.resetAt);
            if (typeof data.monthlyLimit === 'number') setMonthlyLimit(data.monthlyLimit);
            if (typeof data.monthlyUsed === 'number') setMonthlyUsed(data.monthlyUsed);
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

  // Persist home page input & load history + auto-translate setting
  useEffect(() => {
    try {
      const saved = localStorage.getItem('translatorMax:home:input');
      if (saved) setInputText(saved);
      const savedAuto = localStorage.getItem('translatorMax:autoTranslate');
      if (savedAuto === 'false') setAutoTranslate(false);
      if (sessionStorage.getItem('tm:pro_nudge_dismissed') === '1') {
        setProNudgeDismissed(true);
      }
    } catch {
      // ignore
    }
    setHistoryEntries(loadHistory());
  }, []);

  useEffect(() => {
    try {
      if (inputText) {
        localStorage.setItem('translatorMax:home:input', inputText);
      } else {
        localStorage.removeItem('translatorMax:home:input');
      }
    } catch {
      // ignore
    }
  }, [inputText]);

  const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false);
  const [targetDropdownOpen, setTargetDropdownOpen] = useState(false);
  const [sourceSearchTerm, setSourceSearchTerm] = useState('');
  const [targetSearchTerm, setTargetSearchTerm] = useState('');
  const sourceDropdownRef = useRef<HTMLDivElement>(null);
  const targetDropdownRef = useRef<HTMLDivElement>(null);
  const sourceSearchInputRef = useRef<HTMLInputElement>(null);
  const targetSearchInputRef = useRef<HTMLInputElement>(null);

  const isSameLanguage =
    sourceLanguage.code !== 'auto' && sourceLanguage.code === targetLanguage.code;

  const saveLanguagePreferences = (source: Language, target: Language) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('translatorSourceLanguage', JSON.stringify(source));
      localStorage.setItem('translatorTargetLanguage', JSON.stringify(target));
    } catch {
      // ignore
    }
  };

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

  useEffect(() => {
    setIsHydrated(true);

    try {
      const savedRecSrc = localStorage.getItem('translatorMax:recentSources');
      const savedRecTgt = localStorage.getItem('translatorMax:recentTargets');
      if (savedRecSrc) {
        const parsed = JSON.parse(savedRecSrc);
        if (Array.isArray(parsed) && parsed.length > 0) setRecentSources(parsed);
      }
      if (savedRecTgt) {
        const parsed = JSON.parse(savedRecTgt);
        if (Array.isArray(parsed) && parsed.length > 0) setRecentTargets(parsed);
      }
    } catch {
      // ignore
    }

    if (!defaultSource && !defaultTarget) {
      try {
        const savedSource = localStorage.getItem('translatorSourceLanguage');
        const savedTarget = localStorage.getItem('translatorTargetLanguage');

        if (savedSource) {
          const parsedSource = JSON.parse(savedSource);
          if (
            parsedSource.code === 'auto' ||
            languages.languages.some((lang) => lang.code === parsedSource.code)
          ) {
            setSourceLanguage(parsedSource);
          }
        }

        if (savedTarget) {
          const parsedTarget = JSON.parse(savedTarget);
          if (languages.languages.some((lang) => lang.code === parsedTarget.code)) {
            setTargetLanguage(parsedTarget);
          }
        }
      } catch {
        // ignore
      }
    }
  }, [defaultSource, defaultTarget]);

  useEffect(() => {
    if (isHydrated) {
      saveLanguagePreferences(sourceLanguage, targetLanguage);
    }
  }, [sourceLanguage, targetLanguage, isHydrated]);

  const recordRecentLanguage = (side: 'source' | 'target', lang: Language) => {
    if (lang.code === 'auto') return;
    if (side === 'source') {
      setRecentSources((prev) => {
        const next = [lang, ...prev.filter((l) => l.code !== lang.code)].slice(0, 4);
        try {
          localStorage.setItem('translatorMax:recentSources', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    } else {
      setRecentTargets((prev) => {
        const next = [lang, ...prev.filter((l) => l.code !== lang.code)].slice(0, 4);
        try {
          localStorage.setItem('translatorMax:recentTargets', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  };

  const handleSelectSource = (lang: Language) => {
    setSourceLanguage(lang);
    recordRecentLanguage('source', lang);
  };

  const handleSelectTarget = (lang: Language) => {
    setTargetLanguage(lang);
    recordRecentLanguage('target', lang);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
    setPdfFile(null);
    setFileMessage(null);
    setSourceFileName(null);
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

  const handleFile = async (f: File) => {
    if (isTranslating) return;
    setFileMessage(null);
    if (isPdfFile(f)) {
      setPdfFile(f);
      return;
    }
    setPdfFile(null);
    setIsReadingFile(true);
    try {
      const lowerName = f.name.toLowerCase();
      const fmt: ExportFormat =
        lowerName.endsWith('.md') || lowerName.endsWith('.markdown') ? 'md' : 'txt';

      let text = '';
      const { isSupportedFile, extractTextFromFile } = await import('../lib/fileInput');
      if (isSupportedFile(f)) {
        text = await extractTextFromFile(f);
      } else {
        throw new Error('unsupported');
      }

      text = text.replace(/\r\n?/g, '\n');

      const clipped = text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
      if (text.length > MAX_CHARS) {
        setFileMessage({
          type: 'warn',
          text: t('translationArea.upload.truncated', { max: MAX_CHARS }),
        });
      }

      setInputFormat(fmt);
      setInputPageSize(null);
      setInputLayout(null);
      setInputText(clipped);
      setTranslatedText('');
      lastTranslatedSigRef.current = '';
      setRatingResetKey((k) => k + 1);

      const baseName = f.name.replace(/\.[^/.]+$/, '');
      setSourceFileName(baseName || null);
    } catch (err: unknown) {
      console.error('[LanguageTranslator] handleFile failed', err);
      const errCode = err instanceof Error ? err.message : '';
      let key = fileErrorKey[errCode];
      if (!key) {
        key =
          errCode === 'unsupported'
            ? 'translationArea.upload.errors.unsupported'
            : 'translationArea.upload.errors.unreadable';
      }
      setFileMessage({ type: 'error', text: t(key) });
    } finally {
      setIsReadingFile(false);
    }
  };

  // Smart swap: never discard inputText when translatedText is empty; avoid English->English dead-end
  const handleLanguageSwap = () => {
    stopSpeaking();
    if (sourceLanguage.code === 'auto') {
      const newSource = targetLanguage;
      let newTarget = languages.languages[0]; // English
      if (newSource.code === 'en') {
        newTarget =
          recentTargets.find((l) => l.code !== 'en') ||
          languages.languages.find((l) => l.code === 'es') ||
          languages.languages[1];
      }
      setSourceLanguage(newSource);
      setTargetLanguage(newTarget);
    } else {
      setSourceLanguage(targetLanguage);
      setTargetLanguage(sourceLanguage);
    }

    if (translatedText.trim()) {
      setInputText(translatedText);
      setTranslatedText('');
    }
    lastTranslatedSigRef.current = '';
    setCurrentHistoryId(null);
    setError(null);
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
    setPdfFile(null);
    setSourceFileName(null);
    setFileMessage(null);
  };

  const buildSignature = useCallback(
    (text: string, tTone: TranslationTone, ctx: string) =>
      `${sourceLanguage.code}->${targetLanguage.code}|${tTone}|${ctx.trim()}|${text}`,
    [sourceLanguage.code, targetLanguage.code]
  );

  const handleStopTranslation = useCallback(() => {
    if (activeAbortRef.current) {
      try {
        activeAbortRef.current.abort();
      } catch {
        // ignore
      }
      activeAbortRef.current = null;
    }
    setIsTranslating(false);
  }, []);

  const handleTranslate = useCallback(
    async (overrideTone?: TranslationTone, overrideText?: string) => {
      if (isReadingFile) return;
      const textToTranslate = overrideText ?? inputText;
      const activeTone = overrideTone ?? tone;
      if (!textToTranslate.trim() || isSameLanguage) return;

      if (!isPro && !canSubmit('translate', maxPerHour)) {
        setError(
          !user
            ? 'You have reached the limit. Please take a break and come back later. Login to unlock more quota.'
            : !isVerifiedUser
              ? "You have used this hour's translations. Sign in to keep going, or share to add more right now."
              : 'You have reached the limit. Please take a break and come back later.'
        );
        setUpsellVariant('hourly');
        setUpsellOpen(true);
        track('pro_wall_free_hourly', { tier });
        return;
      }

      const sig = buildSignature(textToTranslate, activeTone, contextHint);
      lastTranslatedSigRef.current = sig;

      const cacheKey = buildTranslationCacheKey({
        sourceCode: sourceLanguage.code,
        targetCode: targetLanguage.code,
        tone: activeTone,
        context: contextHint,
        text: textToTranslate,
      });

      const cached = getCachedTranslation(cacheKey);
      if (cached) {
        if (activeAbortRef.current) {
          try {
            activeAbortRef.current.abort();
          } catch {
            // ignore
          }
          activeAbortRef.current = null;
        }
        setIsTranslating(false);
        setError(null);
        setBackTranslation(null);
        setTranslatedText(cached);
        setTranslationLatency({ ms: 0, cached: true });
        setRatingResetKey((current) => current + 1);
        const saved = addHistoryEntry({
          sourceCode: sourceLanguage.code,
          sourceName: sourceLanguage.name,
          targetCode: targetLanguage.code,
          targetName: targetLanguage.name,
          sourceText: textToTranslate,
          translatedText: cached,
          tone: activeTone,
        });
        setHistoryEntries(saved.entries);
        setCurrentHistoryId(saved.entry.id);
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setError(
          'You appear to be offline. Your text is saved locally — tap Retry once reconnected.'
        );
        return;
      }

      if (activeAbortRef.current) {
        try {
          activeAbortRef.current.abort();
        } catch {
          // ignore
        }
      }
      const controller = new AbortController();
      activeAbortRef.current = controller;

      const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      setIsTranslating(true);
      scrolledToResult.current = false;
      setRatingResetKey((current) => current + 1);
      setTranslatedText('');
      setBackTranslation(null);
      setTranslationLatency(null);
      setCurrentHistoryId(null);
      setError(null);

      try {
        const idToken = await getIdToken();

        const payload = JSON.stringify({
          text: textToTranslate,
          sourceLanguage: sourceLanguage.name,
          sourceLanguageCode: sourceLanguage.code,
          targetLanguage: targetLanguage.name,
          targetLanguageCode: targetLanguage.code,
          tone: activeTone,
          context: contextHint.trim() || undefined,
          idToken: idToken || undefined,
        });

        let res: Response | null = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            res = await fetch('/api/translate/generic', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: payload,
              signal: controller.signal,
            });
            if (
              (res.status === 502 || res.status === 503 || res.status === 504) &&
              attempt === 0 &&
              !controller.signal.aborted
            ) {
              await new Promise((r) => setTimeout(r, 450));
              continue;
            }
            break;
          } catch (fetchErr: any) {
            if (fetchErr?.name === 'AbortError' || controller.signal.aborted || attempt === 1) {
              throw fetchErr;
            }
            await new Promise((r) => setTimeout(r, 450));
          }
        }

        if (!res || !res.ok || !res.body) {
          let parsedError: any = null;
          let rawText = '';
          if (res) {
            try {
              rawText = await res.text();
              parsedError = JSON.parse(rawText);
            } catch {
              // not JSON
            }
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

          if (res && (res.status === 502 || res.status === 503 || res.status === 504)) {
            setError(
              'Translator Max is experiencing peak demand. Your text is safe — tap Retry in a second.'
            );
            return;
          }

          setError(`Translation failed: ${rawText || res?.statusText || 'Temporary error'}`);
          return;
        }

        const remainingHeader = res.headers.get('x-tm-hourly-remaining');
        const resetHeader = res.headers.get('x-tm-hourly-reset');
        const monthlyLimitHeader = res.headers.get('x-tm-monthly-limit');
        const monthlyUsedHeader = res.headers.get('x-tm-monthly-used');

        if (remainingHeader !== null && remainingHeader !== '') {
          const parsed = parseInt(remainingHeader, 10);
          if (!isNaN(parsed)) setHourlyRemaining(parsed);
        } else if (tier === 'guest') {
          setHourlyRemaining(getRemaining('translate', maxPerHour));
        }

        if (resetHeader) setQuotaResetAt(resetHeader);
        if (monthlyLimitHeader) {
          const parsed = parseInt(monthlyLimitHeader, 10);
          if (!isNaN(parsed)) setMonthlyLimit(parsed);
        }
        if (monthlyUsedHeader) {
          const parsed = parseInt(monthlyUsedHeader, 10);
          if (!isNaN(parsed)) setMonthlyUsed(parsed);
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

        if (fullOutput.trim()) {
          const elapsed = Math.max(
            100,
            Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs)
          );
          setTranslationLatency({ ms: elapsed, cached: false });
          setCachedTranslation(cacheKey, fullOutput);
          const saved = addHistoryEntry({
            sourceCode: sourceLanguage.code,
            sourceName: sourceLanguage.name,
            targetCode: targetLanguage.code,
            targetName: targetLanguage.name,
            sourceText: textToTranslate,
            translatedText: fullOutput,
            tone: activeTone,
          });
          setHistoryEntries(saved.entries);
          setCurrentHistoryId(saved.entry.id);
        }

        // 异步写入翻译日志，不阻塞用户操作
        fetch('https://translator-api.tangchijin.workers.dev/api/translation-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            translator_id: `${sourceLanguage.code}-to-${targetLanguage.code}`,
            input_text: textToTranslate,
            output_text: fullOutput,
            email: user?.email || null,
          }),
        }).catch(() => {});
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return;
        }
        console.error('Translation error:', err);
        setError('An unexpected error occurred. Please try again later.');
      } finally {
        if (activeAbortRef.current === controller) {
          activeAbortRef.current = null;
          setIsTranslating(false);
        }
      }
    },
    [
      isReadingFile,
      inputText,
      tone,
      isSameLanguage,
      isPro,
      maxPerHour,
      user,
      isVerifiedUser,
      tier,
      buildSignature,
      contextHint,
      getIdToken,
      sourceLanguage,
      targetLanguage,
    ]
  );

  // Live auto-translate with 900ms debounce (only for texts <= 2000 chars)
  useEffect(() => {
    if (!isHydrated || !autoTranslate || isReadingFile || isSameLanguage) return;
    if (inputText.trim().length < 2 || inputText.length > 2000) return;

    const sig = buildSignature(inputText, tone, contextHint);
    if (sig === lastTranslatedSigRef.current) return;

    const timer = setTimeout(() => {
      void handleTranslate();
    }, 900);

    return () => clearTimeout(timer);
  }, [
    isHydrated,
    autoTranslate,
    isReadingFile,
    isSameLanguage,
    inputText,
    tone,
    contextHint,
    buildSignature,
    handleTranslate,
  ]);

  const handleToggleAutoTranslate = () => {
    setAutoTranslate((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('translatorMax:autoTranslate', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleToneChange = (nextTone: TranslationTone) => {
    setTone(nextTone);
    if (inputText.trim() && translatedText.trim() && !isSameLanguage) {
      void handleTranslate(nextTone);
    }
  };

  const copyToClipboard = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        } catch {
          /* ignore clipboard fallback errors */
        }
      });
    }
  };

  const handleCopy = () => {
    if (!translatedText) return;
    copyToClipboard(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyBilingual = () => {
    if (!translatedText || !inputText.trim()) return;
    copyToClipboard(`${inputText.trim()}\n---\n${translatedText.trim()}`);
    setCopiedBilingual(true);
    setTimeout(() => setCopiedBilingual(false), 2000);
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        const clipped = clip.slice(0, MAX_CHARS);
        setInputText(clipped);
        setError(null);
      }
    } catch {
      document.getElementById('inputText')?.focus();
    }
  };

  const handleBackTranslate = async () => {
    if (!translatedText.trim() || isTranslating || backTranslation?.loading) return;
    const verifyTarget =
      sourceLanguage.code !== 'auto'
        ? sourceLanguage
        : targetLanguage.code === 'en'
          ? { code: 'es', name: 'Spanish' }
          : { code: 'en', name: 'English' };

    if (verifyTarget.code === targetLanguage.code) return;

    const verifyKey = buildTranslationCacheKey({
      sourceCode: targetLanguage.code,
      targetCode: verifyTarget.code,
      tone: 'standard',
      context: '',
      text: translatedText,
    });
    const cachedVerify = getCachedTranslation(verifyKey);
    if (cachedVerify) {
      setBackTranslation({
        text: cachedVerify,
        loading: false,
        error: null,
        targetLabel: verifyTarget.name,
      });
      return;
    }

    setBackTranslation({
      text: '',
      loading: true,
      error: null,
      targetLabel: verifyTarget.name,
    });
    try {
      const idToken = await getIdToken();
      const res = await fetch('/api/translate/generic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: translatedText,
          sourceLanguage: targetLanguage.name,
          sourceLanguageCode: targetLanguage.code,
          targetLanguage: verifyTarget.name,
          targetLanguageCode: verifyTarget.code,
          tone: 'standard',
          idToken: idToken || undefined,
        }),
      });
      if (!res.ok || !res.body) {
        throw new Error('Verification failed. Please try again.');
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let out = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          out += chunk;
          setBackTranslation((prev) => (prev ? { ...prev, text: out } : prev));
        }
      }
      if (out.trim()) {
        setCachedTranslation(verifyKey, out);
      }
      setBackTranslation({
        text: out,
        loading: false,
        error: null,
        targetLabel: verifyTarget.name,
      });
    } catch {
      setBackTranslation({
        text: '',
        loading: false,
        error: 'Could not verify back-translation right now.',
        targetLabel: verifyTarget.name,
      });
    }
  };

  // Power-user keyboard shortcuts: Cmd/Ctrl+Shift+C (copy translation), Cmd/Ctrl+Shift+S (swap)
  const shortcutHandlersRef = useRef<{ copy: () => void; swap: () => void }>({
    copy: () => {},
    swap: () => {},
  });
  shortcutHandlersRef.current = {
    copy: handleCopy,
    swap: handleLanguageSwap,
  };
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || !e.shiftKey) return;
      const k = e.key.toLowerCase();
      if (k === 'c') {
        e.preventDefault();
        shortcutHandlersRef.current.copy();
      } else if (k === 's') {
        e.preventDefault();
        shortcutHandlersRef.current.swap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleClearInput = () => {
    stopSpeaking();
    handleStopTranslation();
    setInputText('');
    setTranslatedText('');
    setBackTranslation(null);
    setTranslationLatency(null);
    lastTranslatedSigRef.current = '';
    setCurrentHistoryId(null);
    setRatingResetKey((current) => current + 1);
    setError(null);
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
    setPdfFile(null);
    setSourceFileName(null);
    setFileMessage(null);
    try {
      localStorage.removeItem('translatorMax:home:input');
    } catch {
      // ignore
    }
  };

  const handleTryAnother = () => {
    handleClearInput();
    const input = document.getElementById('inputText') as HTMLTextAreaElement | null;
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  };

  const handleDownload = async (fmt: ExportFormat) => {
    if (!translatedText) return;
    const base = (sourceFileName || 'translation').replace(/[/\\?%*:|"<>]/g, '-');
    if (fmt === 'txt' || fmt === 'md') {
      const { downloadTxt, downloadMarkdown } = await import('../lib/exportFormats');
      if (fmt === 'txt') {
        downloadTxt(base, translatedText);
      } else {
        downloadMarkdown(base, translatedText);
      }
    } else {
      if (isExporting) return;
      setIsExporting(true);
      try {
        const { exportPdf } = await import('../lib/exportFormats');
        const result = await exportPdf(base, translatedText, {
          pageSize: inputPageSize ?? undefined,
          layout: inputLayout ?? undefined,
        });
        if (result && result.omitted > 0) {
          setFileMessage({
            type: 'warn',
            text: t('translationArea.output.pdfOmittedChars', { count: result.omitted }),
          });
        }
      } catch (err) {
        console.error('[LanguageTranslator] PDF export failed', err);
        const text =
          err instanceof Error && err.message === 'pdf_unsupported_characters'
            ? t('translationArea.output.pdfUnsupportedLanguage')
            : t('translationArea.output.exportFailed');
        setFileMessage({ type: 'error', text });
      } finally {
        setIsExporting(false);
      }
    }
  };

  const currentHistoryEntry = useMemo(
    () => historyEntries.find((e) => e.id === currentHistoryId) || null,
    [historyEntries, currentHistoryId]
  );

  const handleStarCurrent = () => {
    if (!translatedText.trim()) return;
    if (currentHistoryId) {
      setHistoryEntries(toggleFavorite(currentHistoryId));
    } else {
      const saved = addHistoryEntry({
        sourceCode: sourceLanguage.code,
        sourceName: sourceLanguage.name,
        targetCode: targetLanguage.code,
        targetName: targetLanguage.name,
        sourceText: inputText,
        translatedText,
        tone,
        favorite: true,
      });
      setHistoryEntries(saved.entries);
      setCurrentHistoryId(saved.entry.id);
    }
  };

  const handleRestoreHistory = (entry: HistoryEntry) => {
    const matchedSrc =
      entry.sourceCode === 'auto'
        ? fallbackSourceLanguage
        : languages.languages.find((l) => l.code === entry.sourceCode) || sourceLanguage;
    const matchedTgt =
      languages.languages.find((l) => l.code === entry.targetCode) || targetLanguage;
    setSourceLanguage(matchedSrc);
    setTargetLanguage(matchedTgt);
    if (entry.tone && TONE_OPTIONS.some((o) => o.id === entry.tone)) {
      setTone(entry.tone as TranslationTone);
    }
    setInputText(entry.sourceText);
    setTranslatedText(entry.translatedText);
    setCurrentHistoryId(entry.id);
    lastTranslatedSigRef.current = `${matchedSrc.code}->${matchedTgt.code}|${entry.tone || 'standard'}|${contextHint.trim()}|${entry.sourceText}`;
    setError(null);
  };

  if (pdfFile) {
    return (
      <PdfTranslator
        initialFile={pdfFile}
        defaultSource={sourceLanguage}
        defaultTarget={targetLanguage}
        onReset={() => setPdfFile(null)}
      />
    );
  }

  const sourceRtl = isRtlLanguage(sourceLanguage.code);
  const targetRtl = isRtlLanguage(targetLanguage.code);
  const sourceBcp47 =
    sourceLanguage.code === 'auto' ? 'en-US' : getLanguageCore(sourceLanguage.code).bcp47;
  const targetBcp47 = getLanguageCore(targetLanguage.code).bcp47;

  return (
    <>
      <div
        id="translator"
        className="relative bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-visible"
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepthRef.current += 1;
          setIsDraggingFile(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
          if (dragDepthRef.current === 0) setIsDraggingFile(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepthRef.current = 0;
          setIsDraggingFile(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
      >
        {/* Drag-and-Drop Overlay */}
        {isDraggingFile && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/95 backdrop-blur-xs pointer-events-none">
            <Upload size={32} className="text-indigo-600 mb-2" />
            <p className="text-base font-semibold text-indigo-950">
              Drop .txt, .md, or .pdf to translate
            </p>
            <p className="text-xs text-indigo-700 mt-1">
              Layout-preserving PDF export included
            </p>
          </div>
        )}

        {/* Language Selection Header */}
        <div className="p-2.5 sm:p-4 border-b border-slate-200/80 bg-slate-50/70 rounded-t-2xl">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5 sm:flex sm:flex-row sm:items-end sm:justify-between sm:gap-3">
            <SearchableDropdown
              label="From"
              selectedLanguage={sourceLanguage}
              onLanguageSelect={handleSelectSource}
              isOpen={sourceDropdownOpen}
              setIsOpen={setSourceDropdownOpen}
              searchTerm={sourceSearchTerm}
              setSearchTerm={setSourceSearchTerm}
              dropdownRef={sourceDropdownRef}
              searchInputRef={sourceSearchInputRef}
              includeAutoDetect={true}
              fallbackSourceLanguage={fallbackSourceLanguage}
              quickPills={recentSources}
            />

            <div className="flex items-center justify-center pb-1">
              <button
                type="button"
                onClick={handleLanguageSwap}
                aria-label="Swap source and target languages"
                className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl border border-transparent hover:border-indigo-100 transition-colors duration-150"
                title={
                  sourceLanguage.code === 'auto'
                    ? 'Move target language to source (⌘⇧S)'
                    : 'Swap languages (⌘⇧S)'
                }
              >
                <ArrowLeftRight size={18} />
              </button>
            </div>

            <SearchableDropdown
              label="To"
              selectedLanguage={targetLanguage}
              onLanguageSelect={handleSelectTarget}
              isOpen={targetDropdownOpen}
              setIsOpen={setTargetDropdownOpen}
              searchTerm={targetSearchTerm}
              setSearchTerm={setTargetSearchTerm}
              dropdownRef={targetDropdownRef}
              searchInputRef={targetSearchInputRef}
              includeAutoDetect={false}
              fallbackSourceLanguage={fallbackSourceLanguage}
              quickPills={recentTargets}
              align="right"
            />
          </div>

          {/* Tone & Context Control Bar */}
          <div className="mt-2.5 sm:mt-3 pt-2 sm:pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap min-w-0 flex-1 py-0.5"
              role="group"
              aria-label="Translation tone"
            >
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1 shrink-0">
                <Sparkles size={13} className="text-indigo-500" />
                Tone:
              </span>
              {TONE_OPTIONS.map((opt) => {
                const active = tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleToneChange(opt.id)}
                    title={opt.hint}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                      active
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowContext((v) => !v)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                  showContext || contextHint.trim()
                    ? 'bg-amber-50 text-amber-800 border border-amber-300'
                    : 'bg-white text-slate-500 border border-dashed border-slate-300 hover:border-slate-400 hover:text-slate-700'
                }`}
              >
                {contextHint.trim() ? '+ Context (active)' : '+ Context'}
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
                title="View local translation history and saved phrases"
                aria-label="Translation history"
              >
                <History size={13} />
                <span className="hidden sm:inline">History</span>
                {historyEntries.length > 0 && (
                  <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] font-semibold text-slate-700">
                    {historyEntries.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {showContext && (
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                value={contextHint}
                maxLength={200}
                onChange={(e) => setContextHint(e.target.value)}
                placeholder="Optional context to disambiguate meaning (e.g., SaaS checkout button, formal client apology)..."
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {contextHint && (
                <button
                  type="button"
                  onClick={() => setContextHint('')}
                  aria-label="Clear context hint"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}

          {isSameLanguage && (
            <div className="mx-auto max-w-2xl mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-center">
                <AlertCircle size={16} className="text-amber-500 mr-2 shrink-0" />
                <p className="text-xs sm:text-sm text-amber-800">
                  Source and target languages are identical. Choose a different target language to translate.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Main Translation Areas */}
        <div className="flex flex-col lg:flex-row min-h-0 lg:min-h-[320px]">
          {/* Input Section */}
          <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200/80 relative">
            <div className="flex items-center justify-between px-3 sm:px-4 py-2.5 border-b border-slate-100">
              <span className="text-sm font-medium text-slate-700">Source text</span>
              <div className="flex items-center gap-1.5">
                {!inputText && (
                  <button
                    type="button"
                    onClick={() => void handlePaste()}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                    title="Paste from clipboard"
                  >
                    <ClipboardPaste size={14} />
                    <span>Paste</span>
                  </button>
                )}

                {sttSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      toggleListening(sourceBcp47, (spoken) => {
                        setInputText((prev) =>
                          (prev ? `${prev.trimEnd()} ${spoken}` : spoken).slice(0, MAX_CHARS)
                        );
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                      isListening
                        ? 'bg-red-50 text-red-600 border border-red-200'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600'
                    }`}
                    title={isListening ? 'Stop voice dictation' : 'Voice dictation'}
                    aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
                  >
                    {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                    <span className="hidden sm:inline">{isListening ? 'Listening...' : 'Speak'}</span>
                  </button>
                )}

                {ttsSupported && inputText.trim() && (
                  <button
                    type="button"
                    onClick={() => speak('source', inputText, sourceBcp47)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                      speakingId === 'source'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600'
                    }`}
                    title="Listen to source text"
                    aria-label="Listen to source text"
                  >
                    {speakingId === 'source' ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isReadingFile || isTranslating}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-indigo-600 disabled:text-slate-400 disabled:cursor-wait transition-colors"
                  title={t('translationArea.upload.tooltip')}
                >
                  <Upload size={14} />
                  <span>
                    {isReadingFile ? t('translationArea.upload.reading') : t('translationArea.upload.button')}
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.markdown,.pdf,text/plain,text/markdown,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFile(f);
                    e.target.value = '';
                  }}
                />

                {inputText && (
                  <button
                    type="button"
                    onClick={handleClearInput}
                    aria-label="Clear source text"
                    title="Clear all text"
                    className="inline-flex items-center justify-center rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {fileMessage && (
              <p
                role="status"
                aria-live="polite"
                className={`px-4 pt-2 text-xs sm:text-sm ${
                  fileMessage.type === 'warn' ? 'text-amber-600' : 'text-red-500'
                }`}
              >
                {fileMessage.text}
              </p>
            )}

            <div className="flex-1 p-3 sm:p-4 flex flex-col relative">
              <textarea
                id="inputText"
                dir={sourceRtl ? 'rtl' : 'ltr'}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    void handleTranslate();
                  }
                }}
                aria-label="Source text to translate"
                className="flex-1 w-full p-1 border-0 resize-none focus:outline-none text-base sm:text-lg leading-relaxed placeholder-slate-400 min-h-[115px] sm:min-h-[200px] lg:min-h-[210px] bg-transparent"
                placeholder="Type, paste, or drop a .txt / .md / .pdf file here..."
              />

              {/* Quick Sample Chips (when empty) */}
              {!inputText && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400 mr-0.5">Try:</span>
                  {sampleChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        if (chip.tone) setTone(chip.tone);
                        setInputText(chip.text);
                      }}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap justify-between items-center gap-2 mt-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {user ? (
                    isPro ? (
                      monthlyUsed !== undefined && monthlyLimit !== undefined ? (
                        <span className="pro-gold-chip inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full">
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
                        <span className="text-xs text-slate-500">
                          Free: 3,000 chars · Pro: 6,000
                        </span>
                      </>
                    )
                  ) : null}
                </div>
                <div className="flex items-center gap-2 ml-auto text-xs text-slate-500 flex-wrap justify-end">
                  {!isPro && deferredInputText.length >= 2100 && (
                    <button
                      type="button"
                      onClick={() => openPricingModal()}
                      className="pro-gold-chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold hover:brightness-95 transition"
                    >
                      Unlock 6,000 chars with Pro →
                    </button>
                  )}
                  {deferredInputText.length >= MAX_CHARS && (
                    <span className="text-red-500 font-medium">Limit reached</span>
                  )}
                  <span>
                    {deferredWordCount > 0 ? `${deferredWordCount} words · ` : ''}
                    {deferredInputText.length.toLocaleString()}/{MAX_CHARS.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Action Bar */}
          <div className="p-3 border-b border-slate-200 bg-slate-50/80 lg:hidden flex items-center gap-2">
            {isTranslating ? (
              <button
                type="button"
                onClick={handleStopTranslation}
                className="flex-1 justify-center px-5 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-2 text-sm font-semibold shadow-sm"
              >
                <Square size={15} className="fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleTranslate()}
                disabled={!inputText.trim() || isSameLanguage || isReadingFile}
                className="flex-1 justify-center px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:bg-indigo-300 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-semibold shadow-sm"
              >
                <span>{isSameLanguage ? 'Select Different Languages' : 'Translate'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleAutoTranslate}
              aria-pressed={autoTranslate}
              className={`rounded-xl border px-3 py-3 text-xs font-medium transition-colors ${
                autoTranslate
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
              title="Automatically translate as you type"
            >
              Auto {autoTranslate ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Output Section */}
          <div
            ref={outputRef}
            className={`flex-1 flex flex-col bg-slate-50/50 relative scroll-mt-20 ${
              translatedText || isTranslating ? 'min-h-[240px] lg:min-h-0' : 'min-h-[150px] lg:min-h-0'
            }`}
          >
            <div className="flex items-center justify-between px-3 sm:px-4 py-2.5 border-b border-slate-200/70">
              <span className="text-sm font-medium text-slate-700">Translation</span>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {ttsSupported && translatedText && (
                  <button
                    type="button"
                    onClick={() => speak('target', translatedText, targetBcp47)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                      speakingId === 'target'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                    title="Listen to translation"
                    aria-label="Listen to translation"
                  >
                    {speakingId === 'target' ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    <span className="hidden sm:inline">Listen</span>
                  </button>
                )}

                {translatedText && (
                  <button
                    type="button"
                    onClick={handleStarCurrent}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-amber-600 transition-colors"
                    title={currentHistoryEntry?.favorite ? 'Saved to favorites' : 'Save phrase to favorites'}
                    aria-label="Save translation to favorites"
                  >
                    <Star
                      size={14}
                      className={
                        currentHistoryEntry?.favorite
                          ? 'text-amber-500 fill-amber-400'
                          : undefined
                      }
                    />
                  </button>
                )}

                {translatedText &&
                  orderExportFormats(inputFormat).map((fmt) => {
                    const isPdf = fmt === 'pdf';
                    const title = isPdf
                      ? isExporting
                        ? t('translationArea.output.layoutWorking')
                        : t('translationArea.output.pdfTooltip')
                      : fmt === 'md'
                        ? t('translationArea.output.mdTooltip')
                        : t('translationArea.output.txtTooltip');
                    const label = fmt === 'txt' ? 'TXT' : fmt === 'md' ? 'MD' : 'PDF';
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => void handleDownload(fmt)}
                        disabled={isPdf && isExporting}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed"
                        title={title}
                        aria-label={t('translationArea.output.downloadAs', { format: label })}
                      >
                        <Download size={13} />
                        <span>{label}</span>
                      </button>
                    );
                  })}

                {translatedText && inputText.trim() && (
                  <button
                    type="button"
                    onClick={handleCopyBilingual}
                    className="hidden sm:inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
                    title="Copy source and translation side by side"
                  >
                    {copiedBilingual ? <Check size={13} className="text-emerald-600" /> : <Columns2 size={13} />}
                    <span>{copiedBilingual ? 'Copied!' : 'Bilingual'}</span>
                  </button>
                )}

                {translatedText && !isTranslating && (
                  <button
                    type="button"
                    onClick={() => void handleBackTranslate()}
                    disabled={backTranslation?.loading}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                      backTranslation?.text
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'text-slate-600 hover:bg-white hover:text-indigo-600'
                    }`}
                    title="Translate back to source language to verify accuracy"
                    aria-label="Verify translation via back-translation"
                  >
                    <CheckCircle2 size={13} />
                    <span>{backTranslation?.loading ? 'Verifying…' : 'Verify'}</span>
                  </button>
                )}

                {translatedText && (
                  <button
                    type="button"
                    onClick={() => openShare({ context: shareContext })}
                    className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/80 px-2 py-1 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                    title="Share this translator"
                  >
                    <Share2 size={13} />
                    <span>Share</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!translatedText}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Copy translation (⌘⇧C)"
                >
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 p-1 sm:p-2 relative flex flex-col">
              {error && (
                <div className="m-3 p-3.5 bg-red-50 border border-red-200 rounded-xl flex flex-col items-start">
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div className="flex items-start">
                      <AlertCircle size={18} className="text-red-500 mr-2 mt-0.5 shrink-0" />
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                    {!isTranslating && !isSameLanguage && (
                      <button
                        type="button"
                        onClick={() => void handleTranslate()}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100/70 transition-colors"
                      >
                        <RefreshCw size={12} />
                        Retry
                      </button>
                    )}
                  </div>

                  {!user && error.includes('Login to unlock more quota') && (
                    <div className="mt-3 ml-6">
                      <p className="text-xs text-slate-600 mb-2">
                        Sign in to get higher translation limits:
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <LoginButton />
                        <ShareButton variant="cta" context={shareContext} />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        Or share it and keep translating for free.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="flex-1 flex flex-col justify-between">
                <LanguageOutputPane
                  isTranslating={isTranslating}
                  translatedText={translatedText}
                  isRtl={targetRtl}
                  shareContext={shareContext}
                />

                {backTranslation && (
                  <div className="mx-3 mb-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-slate-700">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-emerald-800 inline-flex items-center gap-1">
                        <CheckCircle2 size={13} />
                        Back-translation check (into {backTranslation.targetLabel})
                      </span>
                      <button
                        type="button"
                        onClick={() => setBackTranslation(null)}
                        aria-label="Close verification"
                        className="rounded p-0.5 text-slate-400 hover:bg-emerald-100 hover:text-slate-700"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    {backTranslation.error ? (
                      <p className="text-red-600">{backTranslation.error}</p>
                    ) : (
                      <p className="leading-relaxed whitespace-pre-wrap text-slate-800">
                        {backTranslation.text || 'Verifying accuracy…'}
                      </p>
                    )}
                  </div>
                )}

                {translatedText && (
                  <div className="mx-3 mb-1.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-500">
                    <span>
                      {targetWordCount} {targetWordCount === 1 ? 'word' : 'words'} ·{' '}
                      {translatedText.length.toLocaleString()} chars
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {translationLatency?.cached ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-full px-2 py-0.5">
                          <Zap size={11} />
                          Instant
                        </span>
                      ) : translationLatency ? (
                        <span className="text-slate-500">
                          Done in {(translationLatency.ms / 1000).toFixed(1)}s
                        </span>
                      ) : isTranslating ? (
                        <span className="text-indigo-600 font-medium animate-pulse">
                          Streaming…
                        </span>
                      ) : null}
                    </span>
                  </div>
                )}

                {!isPro && translatedText && !isTranslating && !proNudgeDismissed && (
                  <div className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-lg border border-gold-200 bg-gold-50/75 px-3 py-1.5 text-xs text-gold-900">
                    <span className="truncate">
                      Go 100% ad-free + 6,000 chars + 50 PDF pages/day — <strong>$3.99/mo</strong>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openPricingModal()}
                        className="font-semibold text-gold-800 hover:underline whitespace-nowrap"
                      >
                        Upgrade →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProNudgeDismissed(true);
                          try {
                            window.sessionStorage.setItem('tm:pro_nudge_dismissed', '1');
                          } catch {
                            /* ignore */
                          }
                        }}
                        aria-label="Dismiss Pro tip"
                        className="rounded p-0.5 text-gold-700/70 hover:bg-gold-100 hover:text-gold-900"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Rating bar */}
        {translatedText && (
          <div className="px-4 pb-3 pt-1">
            <TranslatorRating
              translatorId="home"
              resetKey={ratingResetKey}
              onTryAnother={handleTryAnother}
            />
          </div>
        )}

        {/* Desktop Action Bar */}
        <div className="px-4 py-3 border-t border-slate-200/80 bg-slate-50/70 rounded-b-2xl hidden lg:flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAutoTranslate}
              aria-pressed={autoTranslate}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                autoTranslate
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title="Automatically translate after you pause typing"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  autoTranslate ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              />
              Live auto-translate: {autoTranslate ? 'ON' : 'OFF'}
            </button>
            <span className="text-xs text-slate-400">or press ⌘/Ctrl + Enter</span>
          </div>

          <div className="flex items-center gap-2">
            {isTranslating ? (
              <button
                type="button"
                onClick={handleStopTranslation}
                className="px-8 py-2.5 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-2 font-medium text-sm shadow-sm"
              >
                <Square size={15} className="fill-current" />
                <span>Stop Generating</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleTranslate()}
                disabled={!inputText.trim() || isSameLanguage || isReadingFile}
                className="px-9 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:bg-indigo-300 disabled:cursor-not-allowed flex items-center gap-2 font-semibold text-sm shadow-sm"
                title={isSameLanguage ? 'Please select different languages' : 'Translate (⌘/Ctrl + Enter)'}
              >
                <span>{isSameLanguage ? 'Select Different Languages' : 'Translate'}</span>
                <kbd className="hidden xl:inline-block rounded bg-indigo-500/50 px-1.5 py-0.5 text-[10px] font-mono text-indigo-50">
                  ⌘↵
                </kbd>
              </button>
            )}
          </div>
        </div>

        {upsellOpen ? (
          <ProUpsellModal
            open={upsellOpen}
            variant={upsellVariant}
            onClose={() => setUpsellOpen(false)}
            resetAt={quotaResetAt}
            monthlyLimit={monthlyLimit}
          />
        ) : null}
      </div>

      {historyOpen ? (
        <TranslationHistoryDrawer
          open={historyOpen}
          entries={historyEntries}
          onClose={() => setHistoryOpen(false)}
          onRestore={handleRestoreHistory}
          onToggleFavorite={(id) => setHistoryEntries(toggleFavorite(id))}
          onDelete={(id) => setHistoryEntries(deleteHistoryEntry(id))}
          onClearNonFavorites={() => setHistoryEntries(clearHistory(true))}
        />
      ) : null}
    </>
  );
};

const LanguageTranslator: React.FC<LanguageTranslatorProps> = (props) => {
  return (
    <TranslatorI18nProvider locale="en" messages={uiLocaleEn}>
      <LanguageTranslatorInner {...props} />
    </TranslatorI18nProvider>
  );
};

export default LanguageTranslator;
