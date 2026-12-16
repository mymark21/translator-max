'use client';

import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Loader2,
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Copy,
  Image as ImageIcon,
  RefreshCw,
  Send,
  Upload,
  Download,
  Volume2,
  VolumeX,
  ClipboardPaste,
  Square,
  X,
  Zap,
  Share2,
  ChevronDown,
} from 'lucide-react';
import { performTranslation, performCustomTranslation } from '../utils/translationUtils';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { canSubmit, recordSubmit, getRemaining } from '../utils/rateLimit';
import { track } from '../utils/analytics';
import LoginButton from '../components/auth/LoginButton';
import { useTranslatorI18n } from './translator/TranslatorI18nProvider';
import TranslatorRating from './TranslatorRating';
import type { ProWallVariant } from './pro/ProUpsellModal';
import QuotaBadge from './pro/QuotaBadge';
import ShareButton from './share/ShareButton';
import SharePrompt from './share/SharePrompt';
import { useShare } from './share/ShareProvider';
import { MAX_CHARS_BY_TIER } from '../lib/proPlan';
import { isPdfFile, orderExportFormats, type ExportFormat } from '../lib/exportCore';
import type { PdfLayout } from '../lib/pdfInput';
import type { PageSize } from '../lib/pagePresets';
import languagesData from '../data/languages.json';
import { getLanguageCore } from '../lib/languageCore';
import {
  buildTranslationCacheKey,
  getCachedTranslation,
  setCachedTranslation,
} from '../lib/translationCache';
import { useSpeech } from './translator/useSpeech';
import { getTranslatorExperience, type StyleModeOption } from '../lib/translatorExperience';
import { buildTranslatorUrl } from '../lib/translatorLocalesCore';

const PdfTranslator = dynamic(() => import('./PdfTranslator'), { ssr: false });
const ProUpsellModal = dynamic(() => import('./pro/ProUpsellModal'), { ssr: false });
const QuoteCardModal = dynamic(() => import('./translator/QuoteCardModal'), { ssr: false });

interface TranslationAreaProps {
  translatorId?: string;
  customRules?: string;
  /** Human-readable name used in the share copy, e.g. "Tagalog to Bicol Translator". */
  translatorName?: string;
  /** Preset format for this landing page: drives upload accept + export order. */
  formatHint?: 'txt' | 'md' | 'pdf';
}

interface TranslationOutputProps {
  isTranslating: boolean;
  translatedText: string;
  emptyStateLabel: string;
  workingLabel: string;
}

/**
 * INP: the streaming callback appends to `translatedText` many times per
 * request, re-rendering the whole TranslationArea. Isolating the result pane in
 * a memoized component means only this subtree re-renders on each chunk — the
 * input, buttons and rating bar are skipped.
 */
const TranslationOutput = memo(function TranslationOutput({
  isTranslating,
  translatedText,
  emptyStateLabel,
  workingLabel,
}: TranslationOutputProps) {
  if (isTranslating && !translatedText) {
    return (
      <div className="flex-1 flex justify-center items-center">
        <div className="flex items-center space-x-3">
          <Loader2 size={24} className="animate-spin text-indigo-600" />
          <span className="text-gray-600">{workingLabel}</span>
        </div>
      </div>
    );
  }

  if (translatedText) {
    return (
      <div className="flex-1 overflow-y-auto p-4">
        <p className="text-lg leading-relaxed whitespace-pre-wrap">{translatedText}</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-gray-400 italic text-lg">{emptyStateLabel}</p>
    </div>
  );
});

const fileErrorKey: Record<string, string> = {
  oversized_pdf: 'translationArea.upload.errors.oversized',
  oversized_file: 'translationArea.upload.errors.oversized',
  encrypted_pdf: 'translationArea.upload.errors.encrypted',
  too_many_pages: 'translationArea.upload.errors.tooManyPages',
  empty_pdf: 'translationArea.upload.errors.empty',
  no_extractable_text: 'translationArea.upload.errors.noText',
  empty_file: 'translationArea.upload.errors.empty',
  pdf_parse_failed: 'translationArea.upload.errors.parseFailed',
};

function getNowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

const TranslationArea: React.FC<TranslationAreaProps> = ({
  translatorId,
  customRules,
  translatorName,
  formatHint,
}) => {
  const { user, isVerifiedUser, reloadUser, resendVerificationEmail, getIdToken } = useAuth();
  const { isPro, openPricingModal } = useSubscription();
  const { t, locale } = useTranslatorI18n();
  const { bonus: shareBonus, openShare } = useShare();

  const experience = useMemo(
    () =>
      !formatHint && !customRules && translatorId
        ? getTranslatorExperience(translatorId, translatorName || translatorId)
        : null,
    [formatHint, customRules, translatorId, translatorName]
  );

  const TIER = isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest';
  const MAX_CHARS = MAX_CHARS_BY_TIER[TIER];
  // Share credits are granted per hour by the worker or, for guests, in
  // localStorage. The client gate has to count them too, otherwise a visitor is
  // stopped here while the API would still have allowed the request.
  // Pro is not metered by the hour at all — the worker caps it per rolling day —
  // so the local hourly gate below is skipped for Pro.
  const maxPerHour = 60 + shareBonus;

  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [targetLangCode, setTargetLangCode] = useState('auto');
  const selectedLang = languagesData.languages.find((l) => l.code === targetLangCode);
  const targetLanguageName = selectedLang?.name ?? '';
  const [inputFormat, setInputFormat] = useState<ExportFormat | null>(null);
  const [inputPageSize, setInputPageSize] = useState<PageSize | null>(null);
  const [inputLayout, setInputLayout] = useState<PdfLayout | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  // On phones the result sits below the input, so a finished translation can
  // land off-screen. Pull it into view once per run, the first time text
  // arrives (the rest streams in place).
  const outputRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const scrolledToResult = useRef(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [styleModeState, setStyleModeState] = useState<{
    translatorId?: string;
    mode: StyleModeOption['id'];
  }>({ translatorId, mode: 'standard' });
  const rawStyleMode: StyleModeOption['id'] =
    styleModeState.translatorId === translatorId ? styleModeState.mode : 'standard';
  const styleMode: StyleModeOption['id'] =
    experience && !experience.styleModes.some((m) => m.id === rawStyleMode)
      ? experience.styleModes[0]?.id ?? 'standard'
      : rawStyleMode;
  const setStyleMode = useCallback(
    (mode: StyleModeOption['id']) => {
      setStyleModeState({ translatorId, mode });
    },
    [translatorId]
  );
  const [quoteCardOpen, setQuoteCardOpen] = useState(false);
  const runCountRef = useRef(0);
  const [runCount, setRunCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [ratingResetKey, setRatingResetKey] = useState(0);
  const [translationLatency, setTranslationLatency] = useState<{
    ms: number;
    cached: boolean;
  } | null>(null);
  const [proNudgeDismissed, setProNudgeDismissed] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [fileMessage, setFileMessage] = useState<{ type: 'error' | 'warn'; text: string } | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { ttsSupported, speakingId, speak, stopSpeaking } = useSpeech();

  // Pro & Quota states
  const [hourlyRemaining, setHourlyRemaining] = useState<number | null>(null);
  const [quotaResetAt, setQuotaResetAt] = useState<string | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | undefined>(undefined);
  const [monthlyUsed, setMonthlyUsed] = useState<number | undefined>(undefined);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [upsellVariant, setUpsellVariant] = useState<ProWallVariant>('hourly');
  const hasPromptedLongTextRef = useRef(false);

  // INP: typing must stay urgent, but the derived character counter is not.
  // Defer it so large pastes / fast typing never compete with the textarea's
  // own paint. The textarea keeps the raw (urgent) `inputText` value.
  const deferredInputText = useDeferredValue(inputText);
  const charCount = deferredInputText.length;
  const wordCount = useMemo(() => {
    const trimmed = deferredInputText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [deferredInputText]);
  const targetWordCount = useMemo(() => {
    const trimmed = translatedText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [translatedText]);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem('tm:pro_nudge_dismissed') === '1') {
        setProNudgeDismissed(true);
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);
  const charCountLabel = useMemo(
    () => t('translationArea.charCount', { count: charCount, max: MAX_CHARS }),
    [t, charCount, MAX_CHARS]
  );
  const emptyStateLabel = t('translationArea.emptyState');
  const workingLabel = t('translationArea.buttons.working');

  useEffect(() => {
    if (!translatedText || scrolledToResult.current) return;
    scrolledToResult.current = true;
    // Side-by-side layout on desktop already shows both panes.
    if (typeof window === 'undefined' || window.matchMedia('(min-width: 1024px)').matches) {
      return;
    }
    const node = outputRef.current;
    if (!node) return;
    requestAnimationFrame(() => node.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [translatedText]);

  // Initial fetch for verified/pro server remaining, or guest localStorage remaining
  useEffect(() => {
    if (TIER === 'guest') {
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
        // Silently keep remaining as null on error
      }
    }

    initUsage();
    return () => {
      active = false;
    };
  }, [TIER, getIdToken, maxPerHour]);

  // Persist input text per translator to localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`translatorMax:input:${translatorId}`);
      if (saved) {
        setInputText(saved);
      }
    } catch (e) {
      // ignore storage read errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translatorId]);

  useEffect(() => {
    try {
      if (inputText) {
        localStorage.setItem(`translatorMax:input:${translatorId}`, inputText);
      } else {
        localStorage.removeItem(`translatorMax:input:${translatorId}`);
      }
    } catch (e) {
      // ignore storage write errors
    }
  }, [inputText, translatorId]);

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
      if (!hasPromptedLongTextRef.current) {
        hasPromptedLongTextRef.current = true;
        setUpsellVariant('longText');
        setUpsellOpen(true);
        track('pro_wall_long_text', { tier: TIER });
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
        lowerName.endsWith('.md') || lowerName.endsWith('.markdown')
        ? 'md'
        : 'txt';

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
      setRatingResetKey((k) => k + 1);

      const baseName = f.name.replace(/\.[^/.]+$/, '');
      setSourceFileName(baseName || null);
    } catch (err: unknown) {
      console.error('[TranslationArea] handleFile failed', err);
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

  const handleBadgeClick = useCallback(() => {
    track('pro_cta_click', { placement: 'quota_badge' });
    setUpsellVariant(isPro ? 'proHourly' : 'hourly');
    setUpsellOpen(true);
  }, [isPro, setUpsellVariant, setUpsellOpen]);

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

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setInputText(clip.slice(0, MAX_CHARS));
        setErrorKey(null);
        setErrorMessage(null);
      }
    } catch {
      textareaRef.current?.focus();
    }
  };

  const runTranslation = async (
    overrideText?: string,
    opts?: { styleMode?: StyleModeOption['id']; bypassCache?: boolean }
  ) => {
    if (isReadingFile) return;
    const textToTranslate = overrideText ?? inputText;
    if (!textToTranslate.trim()) return;

    const activeStyleMode = opts?.styleMode ?? styleMode;
    const bypassCache = opts?.bypassCache ?? false;

    const cacheKey = buildTranslationCacheKey({
      sourceCode: customRules ? 'custom' : translatorId || 'tool',
      targetCode: targetLangCode || 'auto',
      tone: customRules ? customRules.slice(0, 120) : activeStyleMode,
      text: textToTranslate,
    });

    if (!bypassCache) {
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
        runCountRef.current += 1;
        setRunCount(runCountRef.current);
        setIsTranslating(false);
        setErrorKey(null);
        setErrorMessage(null);
        setTranslatedText(cached);
        setTranslationLatency({ ms: 0, cached: true });
        setRatingResetKey((current) => current + 1);
        return;
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setErrorKey('offline');
      setErrorMessage(
        'You appear to be offline. Your text is saved locally — check your connection and tap Retry.'
      );
      return;
    }

    if (!isPro && !canSubmit('translate', maxPerHour)) {
      const quotaKey = isVerifiedUser ? 'quotaSignedIn' : 'quotaGuest';
      setErrorKey(quotaKey);
      setErrorMessage(t(`translationArea.errors.${quotaKey}`));

      if (isPro) {
        setUpsellVariant('proHourly');
        setUpsellOpen(true);
        track('pro_wall_pro_hourly', {});
      } else {
        setUpsellVariant('hourly');
        setUpsellOpen(true);
        track('pro_wall_free_hourly', { tier: TIER });
      }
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

    const startMs = getNowMs();
    setIsTranslating(true);
    scrolledToResult.current = false;
    setRatingResetKey((current) => current + 1);
    setTranslatedText('');
    setTranslationLatency(null);
    setErrorKey(null);
    setErrorMessage(null);

    try {
      const idToken = await getIdToken();
      let result;
      if (customRules) {
        result = await performCustomTranslation(
          textToTranslate,
          customRules,
          (chunk) => {
            setTranslatedText((prev) => prev + chunk);
          },
          idToken,
          { signal: controller.signal }
        );
      } else if (targetLangCode !== 'auto') {
        result = await performTranslation(
          textToTranslate,
          translatorId!,
          (chunk) => {
            setTranslatedText((prev) => prev + chunk);
          },
          idToken,
          {
            targetLang: targetLanguageName,
            autoDetect: false,
            signal: controller.signal,
            styleMode: activeStyleMode,
          }
        );
      } else {
        result = await performTranslation(
          textToTranslate,
          translatorId!,
          (chunk) => {
            setTranslatedText((prev) => prev + chunk);
          },
          idToken,
          {
            signal: controller.signal,
            styleMode: activeStyleMode,
          }
        );
      }

      if (result.aborted) {
        return;
      }

      if (result.error) {
        const err = result.error;
        if (err.resetAt) setQuotaResetAt(err.resetAt);
        if (err.monthlyLimit !== undefined && err.monthlyLimit !== null) {
          setMonthlyLimit(err.monthlyLimit);
        }
        if (typeof err.remaining === 'number') {
          setHourlyRemaining(err.remaining);
        }

        if (err.code === 'PRO_REQUIRED_LONG_TEXT') {
          setUpsellVariant('longText');
          setUpsellOpen(true);
          track('pro_wall_long_text', { tier: TIER });
        } else if (err.code === 'HOURLY_LIMIT' || err.code === 'DAILY_LIMIT') {
          if (isPro) {
            setUpsellVariant('proHourly');
            setUpsellOpen(true);
            track('pro_wall_pro_hourly', {});
          } else {
            setUpsellVariant('hourly');
            setUpsellOpen(true);
            track('pro_wall_free_hourly', { tier: TIER });
          }
        } else if (err.code === 'MONTHLY_CHAR_LIMIT') {
          setUpsellVariant('monthly');
          setUpsellOpen(true);
          track('pro_wall_pro_monthly', {
            used: err.monthlyUsed,
            limit: err.monthlyLimit,
          });
        } else {
          setErrorKey('unexpected');
          setErrorMessage(t('translationArea.errors.unexpected'));
        }
        return;
      }

      recordSubmit('translate');

      if (result.usage && typeof result.usage.remaining === 'number') {
        setHourlyRemaining(result.usage.remaining);
      } else if (TIER === 'guest') {
        setHourlyRemaining(getRemaining('translate', maxPerHour));
      }

      if (result.usage) {
        if (result.usage.resetAt) setQuotaResetAt(result.usage.resetAt);
        if (result.usage.monthlyLimit !== undefined && result.usage.monthlyLimit !== null) {
          setMonthlyLimit(result.usage.monthlyLimit);
        }
        if (result.usage.monthlyUsed !== undefined && result.usage.monthlyUsed !== null) {
          setMonthlyUsed(result.usage.monthlyUsed);
        }
      }

      // 异步写入翻译日志，不阻塞用户操作
      fetch('https://translator-api.tangchijin.workers.dev/api/translation-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          translator_id: translatorId,
          input_text: textToTranslate,
          output_text: result.translated,
          email: user?.email || null,
        }),
      }).catch(() => {}); // 静默失败，不影响用户

      if (result.translated.includes('Translation failed')) {
        setErrorKey(null);
        setErrorMessage(result.translated);
      } else if (result.translated.trim()) {
        const elapsed = Math.max(100, Math.round(getNowMs() - startMs));
        runCountRef.current += 1;
        setRunCount(runCountRef.current);
        setTranslationLatency({ ms: elapsed, cached: false });
        setCachedTranslation(cacheKey, result.translated);
      }
    } catch (error) {
      console.error('Translation error:', error);
      setErrorKey('unexpected');
      setErrorMessage(t('translationArea.errors.unexpected'));
    } finally {
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
        setIsTranslating(false);
      }
    }
  };

  const handleTranslate = () => runTranslation();

  const handleStyleModeChange = (nextMode: StyleModeOption['id']) => {
    if (nextMode === styleMode) return;
    setStyleMode(nextMode);
    if (inputText.trim() && translatedText.trim() && !isTranslating) {
      void runTranslation(inputText, { styleMode: nextMode });
    }
  };

  const handleTryPill = (phraseText: string) => {
    if (!phraseText.trim()) return;
    const clipped = phraseText.slice(0, MAX_CHARS);
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
    setPdfFile(null);
    setFileMessage(null);
    setSourceFileName(null);
    setErrorKey(null);
    setErrorMessage(null);
    setInputText(clipped);
    void runTranslation(clipped, { styleMode });
  };

  const tryPhraseHandlerRef = useRef<(text: string) => void>(() => {});
  useEffect(() => {
    tryPhraseHandlerRef.current = (phraseText: string) => {
      const el = document.getElementById('translator');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      handleTryPill(phraseText);
    };
  });

  useEffect(() => {
    const onTryPhrase = (event: Event) => {
      const customEvent = event as CustomEvent<{ text?: string }>;
      const phrase = customEvent.detail?.text;
      if (typeof phrase === 'string' && phrase.trim()) {
        tryPhraseHandlerRef.current(phrase);
      }
    };
    window.addEventListener('tm:try-phrase', onTryPhrase);
    return () => window.removeEventListener('tm:try-phrase', onTryPhrase);
  }, []);

  // Tick down the resend cooldown once per second while it is active.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => (seconds <= 1 ? 0 : seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleCheckVerification = useCallback(async () => {
    setCheckingVerification(true);
    setVerificationMessage(null);
    const verified = await reloadUser();
    setCheckingVerification(false);
    if (verified) {
      // Unlock in place: clear the quota error so the user can translate again
      // without losing their draft.
      setErrorKey(null);
      setErrorMessage(null);
    } else {
      setVerificationMessage('Still unverified. Please check your inbox and click the link.');
    }
  }, [reloadUser]);

  const handleResendVerification = useCallback(async () => {
    if (resendCooldown > 0 || resendingEmail) return;
    setResendingEmail(true);
    setVerificationMessage(null);
    const result = await resendVerificationEmail();
    setResendingEmail(false);
    if (result.ok) {
      setResendCooldown(60);
      setVerificationMessage('Verification email sent. Check your inbox.');
    } else {
      setVerificationMessage("We couldn't send the email just now. Please try again shortly.");
    }
  }, [resendCooldown, resendingEmail, resendVerificationEmail]);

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

  const handleCopyRef = useRef<() => void>(() => {});
  useEffect(() => {
    handleCopyRef.current = handleCopy;
  });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopyRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  const handleClearInput = () => {
    stopSpeaking();
    handleStopTranslation();
    setExportMenuOpen(false);
    setFileMessage(null);
    setInputText('');
    setTranslatedText('');
    setTranslationLatency(null);
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
    setPdfFile(null);
    setSourceFileName(null);
    setRatingResetKey((current) => current + 1);
    setErrorKey(null);
    setErrorMessage(null);
    try {
      localStorage.removeItem(`translatorMax:input:${translatorId}`);
    } catch (e) {
      // ignore
    }
    textareaRef.current?.focus();
  };

  const handleTryAnother = () => {
    setExportMenuOpen(false);
    setFileMessage(null);
    setInputText('');
    setTranslatedText('');
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
    setPdfFile(null);
    setSourceFileName(null);
    setRatingResetKey((current) => current + 1);
    setErrorKey(null);
    setErrorMessage(null);
    try {
      localStorage.removeItem(`translatorMax:input:${translatorId}`);
    } catch (e) {
      // ignore
    }

    const input = document.getElementById('inputText') as HTMLTextAreaElement | null;
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  };

  const exportBaseName = (sourceFileName || translatorName || 'translation').replace(/[/\\?%*:|"<>]/g, '-');
  const handleDownload = async (fmt: ExportFormat) => {
    if (!translatedText) return;
    if (fmt === 'txt' || fmt === 'md') {
      const { downloadTxt, downloadMarkdown } = await import('../lib/exportFormats');
      if (fmt === 'txt') {
        downloadTxt(exportBaseName, translatedText);
      } else {
        downloadMarkdown(exportBaseName, translatedText);
      }
    } else {
      if (isExporting) return;
      setIsExporting(true);
      try {
        const { exportPdf } = await import('../lib/exportFormats');
        const result = await exportPdf(exportBaseName, translatedText, {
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
        console.error('[TranslationArea] PDF export failed', err);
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

  const uploadAccept =
    formatHint === 'pdf'
      ? '.pdf,application/pdf'
      : formatHint === 'md'
      ? '.md,.markdown,.txt,text/markdown,text/plain'
      : formatHint === 'txt'
      ? '.txt,text/plain'
      : '.txt,.md,.pdf,text/plain,text/markdown,application/pdf';

  const effectiveTtsLang: string | null = formatHint
    ? targetLangCode !== 'auto'
      ? getLanguageCore(targetLangCode).bcp47
      : 'en-US'
    : experience
    ? experience.ttsBcp47
    : null;

  const showProNudge =
    !isPro && !proNudgeDismissed && (runCount >= 2 || inputText.length >= 600);

  const shareContext = translatorName || undefined;
  const showLoginPrompt = !user && errorKey === 'quotaGuest';
  const showVerifyPrompt = !!user && !isVerifiedUser && errorKey === 'quotaGuest';

  if (formatHint === 'pdf' || pdfFile) {
    return (
      <PdfTranslator
        initialFile={pdfFile}
        onReset={() => setPdfFile(null)}
        translatorId={translatorId}
        translatorName={translatorName}
      />
    );
  }

  return (
    <div
      id="translator"
      className="relative bg-white rounded-2xl shadow-sm border border-slate-200/90"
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
      {isDraggingFile && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/95 backdrop-blur-xs pointer-events-none">
          <Upload size={32} className="text-indigo-600 mb-2" />
          <p className="text-base font-semibold text-indigo-950">
            Drop .txt, .md, or .pdf to translate
          </p>
        </div>
      )}

      {/* Direction & Flavor Header Bar */}
      {experience && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 sm:px-4 py-2.5 border-b border-slate-200/80 bg-slate-50/70 rounded-t-2xl">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-800">
              <span className="truncate max-w-[140px] sm:max-w-none">{experience.sourceLabel}</span>
              <ArrowRight size={14} className="text-indigo-500 shrink-0" aria-hidden="true" />
              <span className="text-indigo-700 truncate max-w-[160px] sm:max-w-none">
                {experience.targetLabel}
              </span>
            </div>
            {experience.reverseSlug && (
              <Link
                href={buildTranslatorUrl(experience.reverseSlug, locale)}
                title="Swap direction"
                aria-label="Swap translation direction"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
              >
                <ArrowLeftRight size={12} aria-hidden="true" />
                <span>Reverse</span>
              </Link>
            )}
          </div>

          {experience.styleModes.length > 1 && (
            <div
              role="group"
              aria-label="Translation flavor"
              className="flex items-center gap-1.5 flex-wrap"
            >
              {experience.styleModes.map((mode) => {
                const active = styleMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleStyleModeChange(mode.id)}
                    title={mode.hint}
                    aria-pressed={active}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                      active
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Translation Areas */}
      <div className="flex flex-col lg:flex-row min-h-0 lg:min-h-[340px]">
        {/* Input Section */}
        <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200/80 relative">
          <div className="flex items-center justify-between p-3 sm:px-4 lg:py-2.5 border-b border-slate-100 gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-sm sm:text-base font-medium text-slate-700 truncate">
                {experience ? experience.sourceLabel : t('translationArea.labels.input')}
              </span>
              {formatHint && (
                <select
                  value={targetLangCode}
                  onChange={(e) => setTargetLangCode(e.target.value)}
                  aria-label={t('translationArea.targetLanguage.label')}
                  className="text-sm border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
                >
                  <option value="auto">{t('translationArea.targetLanguage.auto')}</option>
                  {languagesData.languages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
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
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isReadingFile || isTranslating}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-indigo-600 disabled:text-slate-400 disabled:cursor-wait transition-colors"
                title={t('translationArea.upload.tooltip')}
              >
                <Upload size={14} />
                <span>{isReadingFile ? t('translationArea.upload.reading') : t('translationArea.upload.button')}</span>
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept={uploadAccept}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = ''; // 允许重复选择同一文件
              }}
            />
          </div>

          {fileMessage && (
            <p
              role="status"
              aria-live="polite"
              className={`px-4 pt-2 text-sm ${fileMessage.type === 'warn' ? 'text-amber-600' : 'text-red-500'}`}
            >
              {fileMessage.text}
            </p>
          )}

          <div className="flex-1 p-3 sm:p-4 flex flex-col relative">
            <textarea
              ref={textareaRef}
              id="inputText"
              value={inputText}
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleTranslate();
                }
              }}
              className="flex-1 w-full p-1 border-0 resize-none focus:outline-none focus:ring-0 text-base sm:text-lg leading-relaxed placeholder-slate-400 min-h-[140px] sm:min-h-[220px] lg:min-h-[210px] bg-transparent"
              placeholder={t('translationArea.placeholders.input')}
            />
            {!inputText && experience && experience.tryPills.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-400 mr-0.5">Try:</span>
                {experience.tryPills.map((pill) => (
                  <button
                    key={pill.label}
                    type="button"
                    onClick={() => handleTryPill(pill.text)}
                    title={pill.text}
                    className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            )}
            <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {inputText && (
                  <button
                    type="button"
                    onClick={handleClearInput}
                    aria-label={t('translationArea.clearAll')}
                    title={t('translationArea.clearTooltip')}
                    className="hidden lg:inline-flex items-center gap-1 h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <X size={14} />
                    <span>Clear</span>
                  </button>
                )}
                <div
                  className={`text-xs ${
                    inputText.length >= MAX_CHARS ? 'text-red-500 font-medium' : 'text-slate-500'
                  }`}
                >
                  {wordCount > 0 ? `${wordCount} words · ` : ''}
                  {charCountLabel}
                  {inputText.length >= MAX_CHARS && (
                    <span className="ml-1.5 text-red-500 font-medium">
                      {t('translationArea.charLimitReached')}
                    </span>
                  )}
                </div>
                {!isPro && charCount >= 2100 && (
                  <button
                    type="button"
                    onClick={() => openPricingModal()}
                    className="pro-gold-chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold hover:brightness-95 transition"
                  >
                    Unlock 6,000 chars with Pro →
                  </button>
                )}
                {user ? (
                  isPro ? (
                    monthlyUsed !== undefined && monthlyLimit !== undefined ? (
                      <span className="pro-gold-chip inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full">
                        {t('quota.monthlyChars', {
                          used: monthlyUsed.toLocaleString(),
                          limit: monthlyLimit.toLocaleString(),
                        })}
                      </span>
                    ) : null
                  ) : (
                    <QuotaBadge
                      remaining={hourlyRemaining}
                      limit={maxPerHour}
                      isPro={false}
                      onClick={handleBadgeClick}
                    />
                  )
                ) : null}
              </div>

              <div className="hidden lg:flex items-center shrink-0">
                {isTranslating ? (
                  <button
                    type="button"
                    onClick={handleStopTranslation}
                    className="h-9 bg-slate-800 hover:bg-slate-900 text-white rounded-xl px-4 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Square size={14} className="fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleTranslate}
                    disabled={isReadingFile || !inputText.trim()}
                    className="h-9 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white rounded-xl px-5 text-sm font-semibold shadow-xs inline-flex items-center gap-2 transition-all"
                  >
                    <span>{t('translationArea.buttons.idle')}</span>
                    <kbd className="rounded bg-indigo-500/50 px-1.5 py-0.5 text-[10px] font-mono text-indigo-50">
                      ⌘↵
                    </kbd>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Action Bar (between input and output) */}
        <div className="p-3 border-b border-slate-200 bg-slate-50 lg:hidden">
          <div className="flex items-center gap-2">
            {inputText && !isTranslating && (
              <button
                type="button"
                onClick={handleClearInput}
                aria-label={t('translationArea.clearAll')}
                title={t('translationArea.clearTooltip')}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 text-sm font-medium transition-colors"
              >
                <X size={15} />
                <span>Clear</span>
              </button>
            )}
            {isTranslating ? (
              <button
                type="button"
                onClick={handleStopTranslation}
                className="flex-1 justify-center px-6 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-2 text-base font-semibold shadow-sm"
              >
                <Square size={16} className="fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTranslate}
                disabled={isReadingFile || !inputText.trim()}
                className="flex-1 justify-center px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 active:bg-indigo-800 transition-colors duration-200 disabled:bg-indigo-300 disabled:cursor-not-allowed flex items-center gap-2 text-base font-semibold shadow-sm"
              >
                <span>{t('translationArea.buttons.idle')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Output Section */}
        <div
          ref={outputRef}
          className={`flex-1 flex flex-col bg-slate-50/50 relative scroll-mt-20 ${
            translatedText || isTranslating ? 'min-h-[220px] lg:min-h-0' : 'min-h-[130px] lg:min-h-0'
          }`}
        >
          <div className="flex items-center justify-between p-3 sm:px-4 lg:py-2.5 border-b border-slate-200/70 gap-2">
            <span className="text-sm sm:text-base font-medium text-slate-700 truncate">
              {experience ? experience.targetLabel : t('translationArea.labels.output')}
            </span>
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {ttsSupported && translatedText && effectiveTtsLang !== null && (
                <button
                  type="button"
                  onClick={() => speak('area-target', translatedText, effectiveTtsLang)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    speakingId === 'area-target'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                  title="Listen to translation"
                  aria-label="Listen to translation"
                >
                  {speakingId === 'area-target' ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
              )}
              {translatedText && !isTranslating && (
                <>
                  <button
                    type="button"
                    onClick={() => void runTranslation(inputText, { styleMode, bypassCache: true })}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-indigo-600"
                    title="Regenerate translation"
                    aria-label="Regenerate translation"
                  >
                    <RefreshCw size={14} />
                    <span>Regenerate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuoteCardOpen(true)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-indigo-600"
                    title="Create shareable quote card"
                    aria-label="Create shareable quote card"
                  >
                    <ImageIcon size={14} />
                    <span>Card</span>
                  </button>
                </>
              )}
              {translatedText && (
                <button
                  type="button"
                  onClick={() => openShare({ context: shareContext })}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                  title="Share this translator"
                >
                  <Share2 size={13} />
                  <span>Share</span>
                </button>
              )}
            </div>
          </div>

          <div
            className={`flex-1 p-3 sm:p-4 flex flex-col relative ${
              translatedText || isTranslating ? 'min-h-[200px] lg:min-h-0' : 'min-h-[110px] lg:min-h-0'
            }`}
          >
            {showVerifyPrompt ? (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/95 p-4 text-amber-900">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      Translation limit reached for unverified accounts
                    </p>
                    <p className="mt-1 text-sm">
                      You have used this hour&apos;s translations. Verify your email (
                      <span className="font-medium break-all">{user?.email}</span>) to keep going,
                      or share to add more right now.
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCheckVerification}
                        disabled={checkingVerification}
                        className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <RefreshCw
                          size={14}
                          className={checkingVerification ? 'animate-spin' : undefined}
                          aria-hidden="true"
                        />
                        {checkingVerification ? 'Checking…' : 'Check Verification'}
                      </button>

                      <button
                        type="button"
                        onClick={handleResendVerification}
                        disabled={resendCooldown > 0 || resendingEmail}
                        className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Send size={14} aria-hidden="true" />
                        {resendingEmail
                          ? 'Sending…'
                          : resendCooldown > 0
                            ? `Resend Verification Email (${resendCooldown}s)`
                            : 'Resend Verification Email'}
                      </button>

                      <a
                        href="/profile"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-indigo-600 underline-offset-2 transition-colors hover:text-indigo-700 hover:underline"
                      >
                        Or open Profile ↗
                      </a>

                      <ShareButton variant="cta" context={shareContext} />
                    </div>

                    {verificationMessage ? (
                      <p className="mt-2 text-xs text-amber-800">{verificationMessage}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              errorMessage && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex flex-col items-start">
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div className="flex items-start">
                      <AlertCircle size={20} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                      <p className="text-red-700">{errorMessage}</p>
                    </div>
                    {!isTranslating && errorKey !== 'quotaGuest' && errorKey !== 'quotaSignedIn' && (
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

                  {showLoginPrompt && (
                    <div className="mt-3 ml-7">
                      <p className="text-sm text-gray-600 mb-2">{t('translationArea.loginPrompt')}</p>
                      <div className="flex flex-wrap items-center gap-3">
                        <LoginButton />
                        <ShareButton variant="cta" context={shareContext} />
                      </div>
                      <p className="mt-2 text-xs text-gray-500">
                        Not ready to sign up? Share the translator and keep going for free.
                      </p>
                    </div>
                  )}
                </div>
              )
            )}

            <div className="flex-1 flex flex-col min-h-0">
              <TranslationOutput
                isTranslating={isTranslating}
                translatedText={translatedText}
                emptyStateLabel={emptyStateLabel}
                workingLabel={workingLabel}
              />
            </div>

            {/* Output Bottom Bar */}
            <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 min-w-0">
                {(translatedText || isTranslating) && (
                  <>
                    {translatedText && (
                      <span>
                        {targetWordCount} {targetWordCount === 1 ? 'word' : 'words'} ·{' '}
                        {translatedText.length.toLocaleString()} chars
                      </span>
                    )}
                    {translationLatency?.cached ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-full px-2 py-0.5">
                        <Zap size={11} />
                        Instant
                      </span>
                    ) : translationLatency ? (
                      <span className="text-[11px] text-slate-500">
                        Done in {(translationLatency.ms / 1000).toFixed(1)}s
                      </span>
                    ) : isTranslating ? (
                      <span className="text-[11px] text-indigo-600 font-medium animate-pulse">
                        Streaming…
                      </span>
                    ) : null}
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {translatedText && (
                  <div ref={exportMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setExportMenuOpen((prev) => !prev)}
                      aria-haspopup="menu"
                      aria-expanded={exportMenuOpen}
                      className="h-9 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
                    >
                      <Download size={14} />
                      <span>Export</span>
                      <ChevronDown size={13} />
                    </button>
                    {exportMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 bottom-full mb-1.5 z-40 w-44 rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
                      >
                        {orderExportFormats(inputFormat ?? formatHint).map((fmt) => {
                          const isPdf = fmt === 'pdf';
                          const label =
                            fmt === 'txt'
                              ? 'TXT — Plain text'
                              : fmt === 'md'
                              ? 'MD — Markdown'
                              : 'PDF — Document';
                          const title = isPdf
                            ? t('translationArea.output.pdfTooltip')
                            : fmt === 'md'
                            ? t('translationArea.output.mdTooltip')
                            : t('translationArea.output.txtTooltip');
                          return (
                            <button
                              key={fmt}
                              type="button"
                              role="menuitem"
                              disabled={isPdf && isExporting}
                              title={title}
                              aria-label={t('translationArea.output.downloadAs', {
                                format: fmt.toUpperCase(),
                              })}
                              onClick={() => {
                                setExportMenuOpen(false);
                                void handleDownload(fmt);
                              }}
                              className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!translatedText}
                  title={t('translationArea.copyTooltip')}
                  className={
                    !translatedText
                      ? 'h-9 bg-slate-200/80 text-slate-400 cursor-not-allowed rounded-xl px-4 text-sm font-medium inline-flex items-center gap-1.5'
                      : copied
                      ? 'h-9 bg-emerald-600 text-white shadow-xs rounded-xl px-4 text-sm font-semibold inline-flex items-center gap-1.5'
                      : 'h-9 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-xs rounded-xl px-4 text-sm font-semibold inline-flex items-center gap-1.5 transition-all'
                  }
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copied ? t('translationArea.copySuccess') : t('translationArea.copyIdle')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Post-translation Rating + Single Growth Nudge Strip */}
      {translatedText && !isTranslating && (
        <div className="px-3.5 sm:px-4 py-3 border-t border-slate-200/80 bg-slate-50/70 rounded-b-2xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <TranslatorRating
            translatorId={translatorId}
            resetKey={ratingResetKey}
            onTryAnother={handleTryAnother}
            className="shrink-0"
          />
          <div className="min-w-0 lg:max-w-xl lg:ml-auto">
            {showProNudge ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-gold-200 bg-gold-50/75 px-3 py-1.5 text-xs text-gold-900">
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
            ) : (
              <SharePrompt context={shareContext} />
            )}
          </div>
        </div>
      )}
      {/* Pro Upsell Modal */}
      {upsellOpen ? (
        <ProUpsellModal
          open={upsellOpen}
          variant={upsellVariant}
          onClose={() => setUpsellOpen(false)}
          resetAt={quotaResetAt}
          monthlyLimit={monthlyLimit}
        />
      ) : null}
      {/* Visual Quote Card Modal */}
      {quoteCardOpen ? (
        <QuoteCardModal
          open={quoteCardOpen}
          onClose={() => setQuoteCardOpen(false)}
          translatorName={translatorName || 'Translator Max'}
          sourceLabel={experience?.sourceLabel ?? 'Original'}
          targetLabel={
            experience?.targetLabel ??
            (targetLangCode !== 'auto' && selectedLang ? selectedLang.name : 'Translation')
          }
          sourceText={inputText}
          translatedText={translatedText}
        />
      ) : null}
    </div>
  );
};

export default TranslationArea;
