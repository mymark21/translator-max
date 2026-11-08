'use client';

import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, AlertCircle, AlertTriangle, RefreshCw, Send, Upload, Download } from 'lucide-react';
import { performTranslation, performCustomTranslation } from '../utils/translationUtils';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { canSubmit, recordSubmit, getRemaining } from '../utils/rateLimit';
import { track } from '../utils/analytics';
import LoginButton from '../components/auth/LoginButton';
import { useTranslatorI18n } from './translator/TranslatorI18nProvider';
import TranslatorRating from './TranslatorRating';
import ProUpsellModal, { ProWallVariant } from './pro/ProUpsellModal';
import QuotaBadge from './pro/QuotaBadge';
import ShareButton from './share/ShareButton';
import SharePrompt from './share/SharePrompt';
import { useShare } from './share/ShareProvider';
import { MAX_CHARS_BY_TIER } from '../lib/proPlan';
import { isSupportedFile, extractTextFromFile } from '../lib/fileInput';
import { isPdfFile, extractPdfText } from '../lib/pdfInput';
import type { PdfLayout } from '../lib/pdfInput';
import type { PageSize } from '../lib/pagePresets';
import {
  orderExportFormats,
  canExportPdf,
  downloadTxt,
  downloadMarkdown,
  exportPdf,
} from '../lib/exportFormats';
import type { ExportFormat } from '../lib/exportFormats';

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
          <Loader2 size={24} className="animate-spin text-blue-600" />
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

const TranslationArea: React.FC<TranslationAreaProps> = ({
  translatorId,
  customRules,
  translatorName,
  formatHint,
}) => {
  const { user, isVerifiedUser, reloadUser, resendVerificationEmail, getIdToken } = useAuth();
  const { isPro } = useSubscription();
  const { t } = useTranslatorI18n();
  const { bonus: shareBonus } = useShare();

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
  const [inputFormat, setInputFormat] = useState<ExportFormat | null>(null);
  const [inputPageSize, setInputPageSize] = useState<PageSize | null>(null);
  const [inputLayout, setInputLayout] = useState<PdfLayout | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  // On phones the result sits below the input, so a finished translation can
  // land off-screen. Pull it into view once per run, the first time text
  // arrives (the rest streams in place).
  const outputRef = useRef<HTMLDivElement>(null);
  const scrolledToResult = useRef(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [ratingResetKey, setRatingResetKey] = useState(0);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [fileMessage, setFileMessage] = useState<{ type: 'error' | 'warn'; text: string } | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setIsReadingFile(true);
    try {
      const lowerName = f.name.toLowerCase();
      const fmt: ExportFormat = isPdfFile(f)
        ? 'pdf'
        : lowerName.endsWith('.md') || lowerName.endsWith('.markdown')
        ? 'md'
        : 'txt';

      let text = '';
      let pageSize: PageSize | null = null;
      let layout: PdfLayout | null = null;

      if (isPdfFile(f)) {
        const result = await extractPdfText(f);
        text = result.text;
        pageSize = result.pageSize ?? null;
        layout = result.layout ?? null;
      } else if (isSupportedFile(f)) {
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
      setInputPageSize(pageSize);
      setInputLayout(layout);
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
  }, [isPro]);

  const handleTranslate = async () => {
    if (isReadingFile) return;
    if (!inputText.trim()) return;
    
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

    setIsTranslating(true);
    scrolledToResult.current = false;
    setRatingResetKey((current) => current + 1);
    setTranslatedText('');
    setErrorKey(null);
    setErrorMessage(null);

    try {
      const idToken = await getIdToken();
      let result;
      if (customRules) {
        result = await performCustomTranslation(
          inputText,
          customRules,
          (chunk) => {
            setTranslatedText((prev) => prev + chunk);
          },
          idToken
        );
      } else {
        result = await performTranslation(
          inputText,
          translatorId!,
          (chunk) => {
            setTranslatedText((prev) => prev + chunk);
          },
          idToken
        );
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
          input_text: inputText,
          output_text: result.translated,
          email: user?.email || null,
        }),
      }).catch(() => {}); // 静默失败，不影响用户

      if (result.translated.includes('Translation failed')) {
        setErrorKey(null);
        setErrorMessage(result.translated);
      }
    } catch (error) {
      console.error('Translation error:', error);
      setErrorKey('unexpected');
      setErrorMessage(t('translationArea.errors.unexpected'));
    } finally {
      setIsTranslating(false);
    }
  };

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

  const handleCopy = () => {
    if (!translatedText) return;
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClearInput = () => {
    setFileMessage(null);
    setInputText('');
    setTranslatedText('');
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
    setSourceFileName(null);
    setRatingResetKey((current) => current + 1);
    setErrorKey(null);
    setErrorMessage(null);
    try {
      localStorage.removeItem(`translatorMax:input:${translatorId}`);
    } catch (e) {
      // ignore
    }
  };

  const handleTryAnother = () => {
    setFileMessage(null);
    setInputText('');
    setTranslatedText('');
    setInputFormat(null);
    setInputPageSize(null);
    setInputLayout(null);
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
    if (fmt === 'txt') {
      downloadTxt(exportBaseName, translatedText);
    } else if (fmt === 'md') {
      downloadMarkdown(exportBaseName, translatedText);
    } else {
      if (!canExportPdf(translatedText) || isExporting) return;
      setIsExporting(true);
      try {
        await exportPdf(exportBaseName, translatedText, {
          pageSize: inputPageSize ?? undefined,
          layout: inputLayout ?? undefined,
        });
      } catch (err) {
        console.error('[TranslationArea] PDF export failed', err);
        setFileMessage({ type: 'error', text: t('translationArea.output.exportFailed') });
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

  const shareContext = translatorName || undefined;
  const showLoginPrompt = !user && errorKey === 'quotaGuest';
  const showVerifyPrompt = !!user && !isVerifiedUser && errorKey === 'quotaGuest';

  return (
    <div id="translator" className="bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Main Translation Areas */}
      <div className="flex flex-col lg:flex-row min-h-0 lg:min-h-[340px]">
        {/* Input Section */}
        <div className="flex-1 flex flex-col border-r-0 lg:border-r border-gray-200 relative">
          <div className="flex items-center justify-between p-4 lg:py-2.5 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <span className="text-lg font-medium text-gray-700">{t('translationArea.labels.input')}</span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isReadingFile || isTranslating}
              className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-indigo-600 disabled:text-gray-400 disabled:cursor-wait transition-colors"
              title={t('translationArea.upload.tooltip')}
            >
              <Upload size={16} />
              <span>{isReadingFile ? t('translationArea.upload.reading') : t('translationArea.upload.button')}</span>
            </button>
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

          <div className="flex-1 p-4 lg:p-3 flex flex-col relative">
            <textarea
              id="inputText"
              value={inputText}
              onChange={handleInputChange}
              className="flex-1 w-full p-4 border-0 resize-none focus:outline-none text-lg leading-relaxed placeholder-gray-400 min-h-[140px] sm:min-h-[240px] lg:min-h-[210px]"
              placeholder={t('translationArea.placeholders.input')}
            />
            <div className="flex flex-wrap justify-between items-center gap-2 mt-2 pt-2 pr-16">
              <div className="flex items-center gap-3 flex-wrap">
                {/* Guests get a clean workspace: the meter is noise until
                    they have an account and a plan to compare against.
                    Pro has no hourly meter — its allowance is the monthly
                    character budget, which is what matters there. */}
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
                    <>
                      <QuotaBadge
                        remaining={hourlyRemaining}
                        limit={maxPerHour}
                        isPro={false}
                        onClick={handleBadgeClick}
                      />
                      <span className="text-xs text-gray-500">
                        {t('quota.upgradeHint')}
                      </span>
                    </>
                  )
                ) : null}
              </div>
              <div className="flex items-center gap-2 ml-auto">
                {inputText.length >= MAX_CHARS && (
                  <span className="text-sm text-red-500 font-medium">
                    {t('translationArea.charLimitReached')}
                  </span>
                )}
                <div
                  className={`text-sm ${
                    inputText.length >= MAX_CHARS ? 'text-red-500 font-medium' : 'text-gray-500'
                  }`}
                >
                  {charCountLabel}
                </div>
              </div>
            </div>
            
            {/* Clear Button - Right Bottom Corner */}
            <button
              onClick={handleClearInput}
              disabled={!inputText}
              className="absolute bottom-4 right-4 w-12 h-12 bg-gray-400 bg-opacity-30 hover:bg-indigo-600 disabled:bg-gray-300 disabled:bg-opacity-50 text-gray-600 hover:text-white disabled:text-gray-400 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group disabled:cursor-not-allowed"
              title={t('translationArea.clearAll')}
            >
              <ClearIcon />
              <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                {t('translationArea.clearTooltip')}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Action Bar (between input and output) */}
        <div className="p-4 border-t border-b border-gray-200 bg-gray-50 lg:hidden">
          <div className="flex justify-center">
            <button
              onClick={handleTranslate}
              disabled={isTranslating || isReadingFile || !inputText.trim()}
              className="w-full justify-center px-8 py-3.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center space-x-2 text-base font-semibold shadow-md"
            >
              {isTranslating ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  <span>{t('translationArea.buttons.working')}</span>
                </>
              ) : (
                <span>{t('translationArea.buttons.idle')}</span>
              )}
            </button>
          </div>
        </div>

        {/* Output Section */}
        <div
          ref={outputRef}
          className="flex-1 flex flex-col bg-gray-50 relative min-h-[400px] lg:min-h-0 scroll-mt-20"
        >
          <div className="flex items-center justify-between p-4 lg:py-2.5 border-b border-gray-200">
            <span className="text-lg font-medium text-gray-700">{t('translationArea.labels.output')}</span>
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {translatedText &&
                orderExportFormats(inputFormat ?? formatHint).map((fmt) => {
                  const isPdf = fmt === 'pdf';
                  const pdfSupported = !isPdf || canExportPdf(translatedText);
                  const title = isPdf
                    ? (pdfSupported
                        ? t('translationArea.output.pdfTooltip')
                        : t('translationArea.output.pdfUnsupported'))
                    : fmt === 'md'
                    ? t('translationArea.output.mdTooltip')
                    : t('translationArea.output.txtTooltip');
                  const label = fmt === 'txt' ? 'TXT' : fmt === 'md' ? 'MD' : 'PDF';
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => void handleDownload(fmt)}
                      disabled={isPdf && (!pdfSupported || isExporting)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-gray-500 transition-colors hover:bg-white hover:text-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={title}
                      aria-label={t('translationArea.output.downloadAs', { format: label })}
                    >
                      <Download size={14} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              {/* Copy lives in the header: a floating button collided with the
                  share rail and the result text on phones. */}
              <button
                type="button"
                onClick={handleCopy}
                disabled={!translatedText}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-gray-500 transition-colors hover:bg-white hover:text-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
                title={t('translationArea.copyTooltip')}
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
                <span>{copied ? t('translationArea.copySuccess') : t('translationArea.copyIdle')}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 p-4 lg:p-3 relative min-h-[300px] lg:min-h-0">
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
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                        className="text-xs font-medium text-blue-600 underline-offset-2 transition-colors hover:text-blue-700 hover:underline"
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
                  <div className="flex items-start">
                    <AlertCircle size={20} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                    <p className="text-red-700">{errorMessage}</p>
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

            <div className="h-full flex flex-col justify-between">
              <TranslationOutput
                isTranslating={isTranslating}
                translatedText={translatedText}
                emptyStateLabel={emptyStateLabel}
                workingLabel={workingLabel}
              />
              {/* The reward only means something to free tiers; Pro members
                  already have more than enough allowance. */}
              {translatedText && !isTranslating && !isPro && (
                <div className="px-4 pb-2">
                  <SharePrompt context={shareContext} />
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Rating bar — outside the translation card, below the workspace */}
      {translatedText && (
        <div className="px-4 pb-4">
          <TranslatorRating translatorId={translatorId} resetKey={ratingResetKey} onTryAnother={handleTryAnother} />
        </div>
      )}

      {/* Desktop Action Bar */}
      <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-lg hidden lg:block">
        <div className="flex justify-center">
          <button
            onClick={handleTranslate}
            disabled={isTranslating || isReadingFile || !inputText.trim()}
            className="px-12 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-all duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center space-x-3 font-medium text-lg shadow-sm hover:shadow"
          >
            {isTranslating ? (
              <>
                <Loader2 size={22} className="animate-spin" />
                <span>{t('translationArea.buttons.working')}</span>
              </>
            ) : (
              <span>{t('translationArea.buttons.idle')}</span>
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
  );
};

export default TranslationArea;
