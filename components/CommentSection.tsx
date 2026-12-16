'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Send, RefreshCw, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { canSubmit, recordSubmit } from '../utils/rateLimit';
import { useOptionalTranslatorI18n } from './translator/TranslatorI18nProvider';

import type { TurnstileStatus, TurnstileWidgetHandle } from './TurnstileWidget';

// INP: Turnstile pulls in Cloudflare's script. It is only needed for verified
// users right before posting, so load it client-side on demand instead of
// blocking the comment section's first interaction.
const TurnstileWidget = dynamic(
  () => import('./TurnstileWidget'),
  { ssr: false }
);

interface Comment {
  email: string;
  content: string;
  from_url: string;
  created_at: string;
}

/** Number of comments shown by default on the (collapsed) list. */
const DEFAULT_VISIBLE = 2;

/**
 * Privacy-first username masking. Both emails and nicknames are masked so the
 * middle characters are always replaced with `***` (never exposed raw).
 */
function maskUsername(name: string): string {
  if (name.length <= 3) {
    const mid = Math.floor(name.length / 2);
    return name.slice(0, mid) + '***' + name.slice(mid);
  }
  const start = Math.round((name.length - 3) / 2);
  return name.slice(0, start) + '***' + name.slice(start + 3);
}

/** Mask the local part of an email address while keeping the domain readable. */
function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) return maskUsername(email);
  return maskUsername(email.slice(0, at)) + email.slice(at);
}

/**
 * Normalise the current page to a clean URL: origin + pathname.
 * Query strings and hash fragments are stripped so comment threads load
 * consistently regardless of ?utm_* / #fragment parameters.
 */
function getCurrentPageUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

// English fallback used when TranslatorI18nProvider is absent (e.g. footer/home
// pages render this section outside the provider) or a key is not yet localised.
const COMMENT_EN: Record<string, any> = {
  comment: {
    heading: 'Comments',
    inputPlaceholder: 'What did you think of this translator?',
    guestPlaceholder: 'What are your thoughts on this translator?',
    empty: 'No comments yet. Be the first to share your thoughts.',
    postButton: 'Post Comment',
    posting: 'Posting…',
    turnstilePrompt: 'Please click the verification box first.',
    signInToComment: 'Sign in to Comment',
    viewAll: 'View all {{count}} comments',
    showLess: 'Show less',
    verifyToPost: 'Verify Email to Post',
    success: 'Your comment was submitted. Thanks for helping others decide.',
    charCount: '{{count}}/1000',
    status: {
      protected: 'Protected',
      interactive: 'Tap the box to verify',
      verifying: 'Verifying…',
      verified: 'Verified',
      expired: 'Verification expired · Tap to verify',
      failed: 'Verification failed · Tap to retry',
    },
    errors: {
      turnstileChallenge: 'Please complete the verification challenge.',
      turnstileRetry: "Verification didn't go through. Try again in a moment.",
      rateLimited: 'Your account has been rate limited. Please try again later.',
      userNotFound: 'User not found. Please sign in again.',
      verificationRequired: 'Email verification required. Please verify your email before posting a comment.',
      submitFailed: 'Failed to submit your comment. Please try again.',
      turnstileFailed: 'Verification failed. Please try again.',
      turnstileExpired: 'Verification expired. Please complete it again.',
    },
    verify: {
      statusLine: 'Email verification required. Please verify {{email}} to comment.',
      check: 'Check',
      checking: 'Checking…',
      resend: 'Resend',
      resendCountdown: 'Resend ({{count}}s)',
      sending: 'Sending…',
      verified: 'Email verified — you can post your comment now.',
      stillUnverified: 'Still unverified. Check your inbox and click the link.',
      sent: 'Verification email sent. Check your inbox.',
      failed: "We couldn't send the email right now. Please try again shortly.",
    },
  },
};

function resolveNested(obj: any, key: string): any {
  return key.split('.').reduce((acc: any, seg: string) => {
    return acc && typeof acc === 'object' && seg in acc ? acc[seg] : undefined;
  }, obj);
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{\{(.*?)\}\}/g, (_, token) => {
    const trimmed = token.trim();
    return Object.prototype.hasOwnProperty.call(vars, trimmed) ? String(vars[trimmed]) : '';
  });
}

function translateWithFallback(key: string, vars?: Record<string, string | number>): string {
  const value = resolveNested(COMMENT_EN, key);
  return typeof value === 'string' ? interpolate(value, vars) : key;
}

/** Use the translator i18n when a Provider exists; otherwise fall back to English. */
function useCommentI18n() {
  // Hook must run unconditionally; the optional variant returns null when no
  // TranslatorI18nProvider is mounted, so no try/catch is needed.
  const i18n = useOptionalTranslatorI18n();
  const contextT: ((key: string, vars?: Record<string, string | number>) => string) | null =
    i18n?.t ?? null;

  return useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      if (contextT) {
        const val = contextT(key, vars);
        if (val && val !== key) {
          return val;
        }
      }
      return translateWithFallback(key, vars);
    },
    [contextT]
  );
}

const CommentSection: React.FC = () => {
  const t = useCommentI18n();
  const { user, isVerifiedUser, reloadUser, resendVerificationEmail, openAuthDialog } = useAuth();
  const [comment, setComment] = useState('');
  const [composerEngaged, setComposerEngaged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [tokenTimestamp, setTokenTimestamp] = useState<number>(0);
  const [turnstileStatus, setTurnstileStatus] = useState<TurnstileStatus>('idle');
  const widgetRef = useRef<TurnstileWidgetHandle | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const visibleComments = showAll ? comments : comments.slice(0, DEFAULT_VISIBLE);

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
    setError(null);
    const verified = await reloadUser();
    setCheckingVerification(false);
    if (verified) {
      setVerificationMessage(t('comment.verify.verified'));
    } else {
      setVerificationMessage(t('comment.verify.stillUnverified'));
    }
  }, [reloadUser, t]);

  const handleResendVerification = useCallback(async () => {
    if (resendCooldown > 0 || resendingEmail) return;
    setResendingEmail(true);
    setVerificationMessage(null);
    setError(null);
    const result = await resendVerificationEmail();
    setResendingEmail(false);
    if (result.ok) {
      setResendCooldown(60);
      setVerificationMessage(t('comment.verify.sent'));
    } else {
      setVerificationMessage(t('comment.verify.failed'));
    }
  }, [resendCooldown, resendingEmail, resendVerificationEmail, t]);

  useEffect(() => {
    let isMounted = true;
    const pageUrl = getCurrentPageUrl();

    fetch(`https://translator-api.tangchijin.workers.dev/api/comments?url=${encodeURIComponent(pageUrl)}`)
      .then((res) => res.json() as Promise<{ success: boolean; data: Comment[] }>)
      .then((data) => {
        if (isMounted && data.success) setComments(data.data);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefreshChip = useCallback(async () => {
    if (isSubmitting) return;
    setError(null);
    setTurnstileStatus('verifying');
    try {
      const freshToken = (await widgetRef.current?.refresh()) ?? null;
      if (freshToken) {
        setTurnstileToken(freshToken);
        setTokenTimestamp(Date.now());
        setTurnstileStatus('ready');
      } else {
        setTurnstileToken(null);
        setTurnstileStatus('error');
      }
    } catch {
      setTurnstileToken(null);
      setTurnstileStatus('error');
    }
  }, [isSubmitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setError(null);
    setSubmitted(false);

    if (!canSubmit('comment')) {
      setError(t('comment.errors.rateLimited'));
      return;
    }

    if (!user) {
      setError(t('comment.errors.userNotFound'));
      return;
    }

    if (!isVerifiedUser) {
      setError(t('comment.errors.verificationRequired'));
      return;
    }

    setIsSubmitting(true);

    const postPayload = async (tokenToSend: string) => {
      const email = user.email ?? 'anonymous@example.com';
      const res = await fetch('https://translator-api.tangchijin.workers.dev/api/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          reply_content: comment,
          from_url: getCurrentPageUrl(),
          turnstile_token: tokenToSend,
        }),
      });

      let payload: { error?: string; code?: string } | null = null;
      try {
        payload = (await res.json()) as { error?: string; code?: string };
      } catch {
        // Non-JSON response
      }

      return { res, payload, email };
    };

    const isTurnstileFailure = (status: number, code?: string) => {
      return status === 403 || status === 409 || (Boolean(code) && String(code).startsWith('TURNSTILE_'));
    };

    const handleSuccess = (email: string) => {
      recordSubmit('comment');
      setIsSubmitting(false);
      setSubmitted(true);
      setComments((prev) => [
        {
          email,
          content: comment,
          from_url: getCurrentPageUrl(),
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setComment('');
      setTurnstileToken(null);
      setTokenTimestamp(0);
      void widgetRef.current?.refresh();
      setTimeout(() => {
        setSubmitted(false);
      }, 5000);
    };

    try {
      // 3. Submit-at-intent: if missing or > 240s old, refresh first
      let currentToken = turnstileToken || widgetRef.current?.getToken() || null;
      const now = Date.now();

      if (!currentToken || now - tokenTimestamp > 240 * 1000) {
        setTurnstileStatus('verifying');
        const freshToken = (await widgetRef.current?.refresh()) ?? null;
        if (!freshToken) {
          setIsSubmitting(false);
          setTurnstileToken(null);
          setTurnstileStatus('error');
          setError(t('comment.errors.turnstileChallenge'));
          return;
        }
        currentToken = freshToken;
        setTurnstileToken(freshToken);
        setTokenTimestamp(Date.now());
        setTurnstileStatus('ready');
      }

      // First attempt
      const attempt1 = await postPayload(currentToken);

      if (attempt1.res.ok) {
        handleSuccess(attempt1.email);
        return;
      }

      // 4. Self-healing 403 / TURNSTILE_*
      if (isTurnstileFailure(attempt1.res.status, attempt1.payload?.code)) {
        setTurnstileToken(null);
        setTurnstileStatus('verifying');
        const retryToken = (await widgetRef.current?.refresh()) ?? null;

        if (retryToken) {
          setTurnstileToken(retryToken);
          setTokenTimestamp(Date.now());
          setTurnstileStatus('ready');

          // Second POST attempt
          const attempt2 = await postPayload(retryToken);

          if (attempt2.res.ok) {
            handleSuccess(attempt2.email);
            return;
          }

          // Second attempt also failed
          setIsSubmitting(false);
          setTurnstileToken(null);
          setTokenTimestamp(0);
          setTurnstileStatus('error');
          void widgetRef.current?.refresh();

          if (isTurnstileFailure(attempt2.res.status, attempt2.payload?.code)) {
            setError(t('comment.errors.turnstileRetry'));
          } else {
            setError(attempt2.payload?.error || t('comment.errors.submitFailed'));
          }
          return;
        } else {
          // Token refresh failed on retry
          setIsSubmitting(false);
          setTurnstileToken(null);
          setTokenTimestamp(0);
          setTurnstileStatus('error');
          void widgetRef.current?.refresh();
          setError(t('comment.errors.turnstileRetry'));
          return;
        }
      }

      // Non-turnstile error on attempt 1
      setIsSubmitting(false);
      setTurnstileToken(null);
      setTokenTimestamp(0);
      setTurnstileStatus('error');
      void widgetRef.current?.refresh();
      setError(attempt1.payload?.error || t('comment.errors.submitFailed'));
    } catch {
      setIsSubmitting(false);
      setTurnstileToken(null);
      setTokenTimestamp(0);
      setTurnstileStatus('error');
      void widgetRef.current?.refresh();
      setError(t('comment.errors.submitFailed'));
    }
  };

  const renderStatusChip = () => {
    if (!composerEngaged) {
      return null;
    }

    switch (turnstileStatus) {
      case 'ready':
        return (
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 text-xs font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            {t('comment.status.verified')}
          </span>
        );
      case 'interactive':
        return (
          <button
            type="button"
            onClick={handleRefreshChip}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 text-xs font-medium text-amber-800 transition hover:bg-amber-100 cursor-pointer"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            {t('comment.status.interactive')}
          </button>
        );
      case 'verifying':
        return (
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-500">
            <Loader2 size={12} className="animate-spin text-slate-400" aria-hidden="true" />
            {t('comment.status.verifying')}
          </span>
        );
      case 'expired':
        return (
          <button
            type="button"
            onClick={handleRefreshChip}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 text-xs font-medium text-amber-800 transition hover:bg-amber-100 cursor-pointer"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            {t('comment.status.expired')}
          </button>
        );
      case 'error':
        return (
          <button
            type="button"
            onClick={handleRefreshChip}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 transition hover:bg-red-100 cursor-pointer"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
            {t('comment.status.failed')}
          </button>
        );
      case 'idle':
      case 'loading':
      default:
        return (
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" aria-hidden="true" />
            {t('comment.status.protected')}
          </span>
        );
    }
  };

  return (
    <section
      id="comment-section"
      className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-[0_20px_60px_-40px_rgba(79,70,229,0.45)]"
    >
      {/* Compact header: a single refined line */}
      <div className="border-b border-indigo-100 bg-white px-5 py-3 sm:px-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">{t('comment.heading')}</h2>
      </div>

      <div className="space-y-5 px-5 py-4 sm:px-6">
        {/* Composer */}
        <div className="space-y-3">
          {user ? (
            <form onSubmit={handleSubmit}>
              <textarea
                id="comment"
                data-comment-input="true"
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (e.target.value.length > 0) setComposerEngaged(true);
                }}
                maxLength={1000}
                className="min-h-[80px] w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                placeholder={t('comment.inputPlaceholder')}
                required
              />

              {/* Character counter under the textarea */}
              <div className="mt-1 flex items-center justify-end">
                <span className="text-xs text-slate-400">
                  {t('comment.charCount', { count: comment.length })}
                </span>
              </div>

              {!isVerifiedUser && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-amber-700">
                    {t('comment.verify.statusLine', { email: maskEmail(user.email ?? '') })}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCheckVerification}
                      disabled={checkingVerification}
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <RefreshCw
                        size={12}
                        className={checkingVerification ? 'animate-spin' : undefined}
                        aria-hidden="true"
                      />
                      {checkingVerification ? t('comment.verify.checking') : t('comment.verify.check')}
                    </button>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resendCooldown > 0 || resendingEmail}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Send size={12} aria-hidden="true" />
                      {resendingEmail
                        ? t('comment.verify.sending')
                        : resendCooldown > 0
                          ? t('comment.verify.resendCountdown', { count: resendCooldown })
                          : t('comment.verify.resend')}
                    </button>
                  </div>
                </div>
              )}

              {/* Single non-stacking message line */}
              {error ? (
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-red-600">
                  <span>{error}</span>
                  {error === t('comment.errors.turnstileRetry') && (
                    <button
                      type="button"
                      onClick={handleRefreshChip}
                      className="shrink-0 font-medium underline hover:text-red-700 cursor-pointer"
                    >
                      Retry
                    </button>
                  )}
                </div>
              ) : verificationMessage ? (
                <p className="mt-2 text-xs text-amber-700">{verificationMessage}</p>
              ) : submitted ? (
                <p className="mt-2 text-xs text-emerald-700">{t('comment.success')}</p>
              ) : null}

              {/* Verification status chip on the left, post button on the right */}
              {isVerifiedUser ? (
                <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center min-h-[42px]">
                  <div className="flex items-center gap-2 min-h-[32px]">
                    {renderStatusChip()}
                    <div className="empty:hidden">
                      {composerEngaged && (
                        <TurnstileWidget
                          onReady={(handle) => {
                            widgetRef.current = handle;
                          }}
                          onSuccess={(token: string) => {
                            setTurnstileToken(token);
                            setTokenTimestamp(Date.now());
                            setTurnstileStatus('ready');
                          }}
                          onError={() => {
                            setTurnstileToken(null);
                            setTurnstileStatus('error');
                          }}
                          onExpire={() => {
                            setTurnstileToken(null);
                            setTurnstileStatus('expired');
                          }}
                          onStatusChange={(status: TurnstileStatus) => {
                            setTurnstileStatus(status);
                          }}
                        />
                      )}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting || !comment.trim()}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition sm:w-auto ${
                      isSubmitting || !comment.trim()
                        ? 'cursor-not-allowed bg-slate-200 text-slate-400'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                    {isSubmitting ? t('comment.posting') : t('comment.postButton')}
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleCheckVerification}
                    disabled={checkingVerification}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw size={15} className={checkingVerification ? 'animate-spin' : undefined} />
                    {t('comment.verifyToPost')}
                  </button>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-2">
              <textarea
                id="comment-draft"
                data-comment-input="true"
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (e.target.value.length > 0) setComposerEngaged(true);
                }}
                maxLength={1000}
                className="min-h-[80px] w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                placeholder={t('comment.guestPlaceholder')}
              />
              <div className="mt-1 flex items-center justify-end">
                <span className="text-xs text-slate-400">
                  {t('comment.charCount', { count: comment.length })}
                </span>
              </div>
              <button
                type="button"
                onClick={openAuthDialog}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Send size={15} />
                {t('comment.signInToComment')}
              </button>
            </div>
          )}
        </div>

        {/* Collapsible comment list */}
        {comments.length > 0 ? (
          <div className="space-y-2">
            {visibleComments.map((c, i) => (
              <article
                key={i}
                className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-800">{maskUsername(c.email.split('@')[0])}</span>
                  <span className="text-[11px] text-slate-400">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{c.content}</p>
              </article>
            ))}

            {comments.length > DEFAULT_VISIBLE && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="w-full rounded-xl border border-indigo-200 bg-indigo-50/60 px-3 py-2 text-center text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                {showAll
                  ? t('comment.showLess')
                  : t('comment.viewAll', { count: comments.length })}
              </button>
            )}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-3 text-sm text-slate-600">
            {t('comment.empty')}
          </p>
        )}
      </div>
    </section>
  );
};

export default CommentSection;
