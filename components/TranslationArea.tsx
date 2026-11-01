'use client';

import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, AlertCircle, AlertTriangle, RefreshCw, Send, Sparkles } from 'lucide-react';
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
import AdSlot from './ads/AdSlot';
import { AD_CONFIG } from '../lib/adConfig';

interface TranslationAreaProps {
  translatorId?: string;
  customRules?: string;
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
      <div className="flex-1 overflow-y-auto min-h-0 p-4 pb-24">
        <p className="text-lg lg:text-base leading-relaxed whitespace-pre-wrap break-words">{translatedText}</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-start justify-start">
      <p className="text-gray-400 italic text-base lg:text-base">{emptyStateLabel}</p>
    </div>
  );
});

const TranslationArea: React.FC<TranslationAreaProps> = ({
  translatorId,
  customRules,
}) => {
  const { user, isVerifiedUser, reloadUser, resendVerificationEmail, getIdToken } = useAuth();
  const { isPro } = useSubscription();
  const { t } = useTranslatorI18n();

  const TIER = isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest';
  const MAX_CHARS = isPro ? 3000 : 1500;
  const maxPerHour = isPro ? 60 : isVerifiedUser ? 15 : 3;

  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [ratingResetKey, setRatingResetKey] = useState(0);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Pro & Quota states
  const [hourlyRemaining, setHourlyRemaining] = useState<number | null>(null);
  const [quotaResetAt, setQuotaResetAt] = useState<string | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | undefined>(undefined);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [upsellVariant, setUpsellVariant] = useState<ProWallVariant>('hourly');
  const hasPromptedLongTextRef = useRef(false);
  const outputRef = useRef<HTMLDivElement | null>(null);
  // Scroll anchor for the mobile result flow: the 300x250 block above the
  // result. See anchorToOutput().
  const mobileAdRef = useRef<HTMLDivElement | null>(null);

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

  const handleBadgeClick = useCallback(() => {
    track('pro_cta_click', { placement: 'quota_badge' });
    setUpsellVariant(isPro ? 'proHourly' : 'hourly');
    setUpsellOpen(true);
  }, [isPro]);

  // Mobile: after tapping translate, bring the ad + result into view. The ad is
  // the scroll anchor, not the output: the unit lands at the very top of the
  // screen (just under the sticky navbar) so it is fully viewable, and the
  // translation peeks in below it. Jumping straight to the output skipped the
  // ad entirely — a wasted impression and a disorienting jump.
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
    setRatingResetKey((current) => current + 1);
    setTranslatedText('');
    setErrorKey(null);
    setErrorMessage(null);
    anchorToOutput();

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
        } else if (err.code === 'HOURLY_LIMIT') {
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
    setInputText('');
    setTranslatedText('');
    setRatingResetKey((current) => current + 1);
    setErrorKey(null);
    setErrorMessage(null);
    try {
      localStorage.removeItem(`translatorMax:input:${translatorId}`);
    } catch (e) {
      // ignore
    }
  };

  // Clear everything and put the caret back in the input so the next
  // translation can start immediately. Focus must stay synchronous inside the
  // click handler for iOS Safari to open the keyboard.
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

  const showLoginPrompt = !user && errorKey === 'quotaGuest';
  const showVerifyPrompt = !!user && !isVerifiedUser && errorKey === 'quotaGuest';

  return (
    <div id="translator" className="bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Main Translation Areas */}
      <div className="flex flex-col lg:flex-row lg:min-h-[500px] lg:h-[clamp(400px,54vh,520px)]">
        {/* Input Section */}
        <div className="flex-1 flex flex-col border-r-0 lg:border-r border-gray-200 relative min-h-0">
          <div className="hidden lg:flex items-center justify-between p-4 lg:py-2.5 lg:px-4 border-b border-gray-200">
            <span className="text-lg lg:text-sm font-medium lg:font-semibold text-gray-700">{t('translationArea.labels.input')}</span>
          </div>

          <div className="flex-1 p-2 pb-1 sm:p-4 flex flex-col min-h-0">
            <div className="flex-1 flex flex-col relative min-h-0">
              <div className="relative flex-1 flex flex-col min-h-0">
                <textarea
                  id="inputText"
                  value={inputText}
                  onChange={handleInputChange}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  className="flex-1 w-full p-2 sm:p-4 border-0 resize-none focus:outline-none text-lg lg:text-base leading-relaxed lg:leading-normal min-h-[110px] max-h-[300px] overflow-y-auto lg:min-h-[300px] lg:max-h-none"
                  aria-label={t('translationArea.placeholders.input')}
                />
                {/* Overlay placeholder so it can carry a blinking caret; the native
                    placeholder cannot be animated and would duplicate the header. */}
                {!inputText && !isInputFocused && (
                  <div className="pointer-events-none absolute left-2 top-2 right-2 text-lg lg:text-base text-gray-400">
                    {t('translationArea.placeholders.input')}
                    <span className="caret-blink ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.18em] bg-gray-400 align-baseline" />
                  </div>
                )}
                {/* Chatbot-style send control: a paper plane reads as "send"
                    without explanation, which the plain arrow did not. */}
                <button
                  type="button"
                  onClick={handleTranslate}
                  disabled={isTranslating || !inputText.trim()}
                  className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition-all duration-200 hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                  title={t('translationArea.buttons.idle')}
                  aria-label={t('translationArea.buttons.idle')}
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
                    onClick={handleBadgeClick}
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    {inputText.length >= MAX_CHARS && (
                      <span className="text-sm text-red-500 font-medium">
                        {t('translationArea.charLimitReached')}
                      </span>
                    )}
                    <span
                      className={`text-sm tabular-nums ${
                        inputText.length >= MAX_CHARS ? 'text-red-500 font-medium' : 'text-gray-500'
                      }`}
                    >
                      {charCountLabel}
                    </span>
                  </div>
                </div>
                {!isPro && (
                  // Below lg the action bar is pinned to the viewport bottom,
                  // so this copy would sit inside the bar's covered band on
                  // short viewports (phones with browser chrome). It is rendered
                  // inside the bar instead (<lg), and here only on desktop.
                  <p className="mt-1.5 hidden text-xs text-gray-500 lg:block">
                    {t('quota.upgradeHint')}
                  </p>
                )}
              </div>
            </div>

            {/* Desktop action row. On mobile this lives outside the input pane
                as a compact 32px row below the card, so the paper plane inside
                the textarea is the primary entry point. */}
            <div className="mt-2.5 hidden lg:block">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTranslate}
                  disabled={isTranslating || !inputText.trim()}
                  className="flex-1 h-14 min-h-14 px-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-all duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2 font-medium text-base shadow-sm hover:shadow"
                >
                  {isTranslating ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      <span>{t('translationArea.buttons.working')}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      <span>{t('translationArea.buttons.idle')}</span>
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
              <span>{t('translationArea.buttons.clear')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleTranslate}
            disabled={isTranslating || !inputText.trim()}
            className="flex h-8 min-h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-400"
          >
            {isTranslating ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>{t('translationArea.buttons.working')}</span>
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>{t('translationArea.buttons.idle')}</span>
              </>
            )}
          </button>
        </div>

        {/* Guide: tells the user the result is below the ad, replacing the
            large empty result box that used to eat the first screen. */}
        <div className="px-2 pb-1 lg:hidden">
          <div className="flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-center text-[12.5px] text-gray-500 sm:py-2">
            <span aria-hidden="true">⬇️</span>
            <span>{t('translationArea.guide.scrollToResult')}</span>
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
          <div className="flex items-center justify-center lg:justify-between px-2 py-1 lg:py-2.5 lg:px-4 border-b border-gray-200">
            <span className="text-sm lg:text-sm font-medium lg:font-semibold text-gray-700">
              {t('translationArea.labels.output')}
            </span>
          </div>

          <div className="flex-1 p-2 sm:p-4 relative min-h-0 flex flex-col">
            {showVerifyPrompt ? (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/95 p-4 text-amber-900 shrink-0">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      Translation limit reached for unverified accounts
                    </p>
                    <p className="mt-1 text-sm">
                      Your account is currently operating with guest privileges (3
                      translations/hour). Please verify your email (
                      <span className="font-medium break-all">{user?.email}</span>) to unlock full
                      member access (30 translations/hour).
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
                    </div>

                    {verificationMessage ? (
                      <p className="mt-2 text-xs text-amber-800">{verificationMessage}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              errorMessage && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex flex-col items-start shrink-0">
                  <div className="flex items-start">
                    <AlertCircle size={20} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                    <p className="text-red-700">{errorMessage}</p>
                  </div>

                  {showLoginPrompt && (
                    <div className="mt-3 ml-7">
                      <p className="text-sm text-gray-600 mb-2">{t('translationArea.loginPrompt')}</p>
                      <LoginButton />
                    </div>
                  )}
                </div>
              )
            )}

            <div className="flex-1 min-h-0 flex flex-col justify-between">
              <TranslationOutput
                isTranslating={isTranslating}
                translatedText={translatedText}
                emptyStateLabel={emptyStateLabel}
                workingLabel={workingLabel}
              />
            </div>

            {/* Copy Button - Right Bottom Corner */}
            <button
              onClick={handleCopy}
              disabled={!translatedText}
              className="absolute bottom-2 right-2 w-10 h-10 bg-gray-400 bg-opacity-30 hover:bg-green-500 disabled:bg-gray-300 disabled:bg-opacity-50 text-gray-600 hover:text-white disabled:text-gray-400 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group disabled:cursor-not-allowed"
              title={t('translationArea.copyTooltip')}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
              <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                {copied ? t('translationArea.copySuccess') : t('translationArea.copyIdle')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Rating bar — outside the translation card, below the workspace */}
      {translatedText && (
        <div className="px-4 pb-4">
          <TranslatorRating translatorId={translatorId} resetKey={ratingResetKey} onTryAnother={handleTryAnother} />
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
  );
};

export default TranslationArea;
