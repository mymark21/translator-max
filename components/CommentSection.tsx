'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Send, RefreshCw, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { canSubmit, recordSubmit } from '../utils/rateLimit';
import { useTranslatorI18n } from './translator/TranslatorI18nProvider';

// INP: Turnstile pulls in Cloudflare's script. It is only needed for verified
// users right before posting, so load it client-side on demand instead of
// blocking the comment section's first interaction.
const TurnstileWidget = dynamic(() => import('./TurnstileWidget'), {
  ssr: false,
});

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
    turnstileVerifying: 'Verifying…',
    signInToComment: 'Sign in to Comment',
    viewAll: 'View all {{count}} comments',
    showLess: 'Show less',
    verifyToPost: 'Verify Email to Post',
    success: 'Your comment was submitted. Thanks for helping others decide.',
    errors: {
      turnstileChallenge: 'Please complete the verification challenge.',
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
  let contextT: ((key: string, vars?: Record<string, string | number>) => string) | null = null;
  try {
    contextT = useTranslatorI18n().t;
  } catch {
    contextT = null;
  }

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<'verifying' | 'ready' | 'error'>('verifying');
  // Bumped after a successful submission so the widget re-mounts and fetches a
  // fresh token instead of re-using the one the server already consumed.
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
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
    const verified = await reloadUser();
    setCheckingVerification(false);
    if (verified) {
      setError(null);
      setVerificationMessage(t('comment.verify.verified'));
    } else {
      setVerificationMessage(t('comment.verify.stillUnverified'));
    }
  }, [reloadUser, t]);

  const handleResendVerification = useCallback(async () => {
    if (resendCooldown > 0 || resendingEmail) return;
    setResendingEmail(true);
    setVerificationMessage(null);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSubmitted(false);

    if (!turnstileToken) {
      setIsSubmitting(false);
      setError(t('comment.errors.turnstileChallenge'));
      return;
    }

    if (!canSubmit('comment')) {
      setIsSubmitting(false);
      setError(t('comment.errors.rateLimited'));
      return;
    }

    if (!user) {
      setError(t('comment.errors.userNotFound'));
      setIsSubmitting(false);
      return;
    }

    if (!isVerifiedUser) {
      setError(t('comment.errors.verificationRequired'));
      setIsSubmitting(false);
      return;
    }

    try {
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
          turnstile_token: turnstileToken,
        }),
      });

      if (!res.ok) {
        // Surface the server's error message when it sends one.
        let message = t('comment.errors.submitFailed');
        try {
          const payload = (await res.json()) as { error?: string };
          if (typeof payload?.error === 'string' && payload.error.trim()) {
            message = payload.error;
          }
        } catch {
          // Non-JSON body — keep the generic message.
        }
        setIsSubmitting(false);
        setError(message);
        return;
      }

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
      setTurnstileState('verifying');
      setTurnstileResetKey((key) => key + 1);
      setTimeout(() => {
        setSubmitted(false);
      }, 5000);
    } catch {
      setIsSubmitting(false);
      setError(t('comment.errors.submitFailed'));
    }
  };

  return (
    <section
      id="comment-section"
      className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-[0_20px_60px_-40px_rgba(79,70,229,0.45)]"
    >
      {/* Compact header: a single refined line */}
      <div className="border-b border-indigo-100 bg-white px-5 py-3 sm:px-6">
        <h2 className="text-lg font-bold tracking-tight text-gray-900">{t('comment.heading')}</h2>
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
                onChange={(e) => setComment(e.target.value)}
                className="min-h-[80px] w-full resize-none rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                placeholder={t('comment.inputPlaceholder')}
                required
              />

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
              {verificationMessage ? <p className="mt-1.5 text-xs text-amber-700">{verificationMessage}</p> : null}
              {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
              {submitted && <p className="mt-2 text-xs text-emerald-700">{t('comment.success')}</p>}

              {/* Turnstile starts interaction-only and shows itself if needed. */}
              {isVerifiedUser && (
                <div className="mt-2">
                  <TurnstileWidget
                    key={turnstileResetKey}
                    onSuccess={(token) => {
                      setTurnstileToken(token);
                      setTurnstileState('ready');
                    }}
                    onError={() => {
                      setTurnstileToken(null);
                      setTurnstileState('error');
                      setError(t('comment.errors.turnstileFailed'));
                    }}
                    onExpire={() => {
                      // The widget re-acquires a fresh token on its own.
                      setTurnstileToken(null);
                      setTurnstileState('verifying');
                    }}
                  />
                </div>
              )}

              <div className="mt-3 flex justify-end">
                {isVerifiedUser ? (
                  <button
                    type="submit"
                    disabled={isSubmitting || !turnstileToken}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
                  >
                    {isSubmitting || (!turnstileToken && turnstileState !== 'error') ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Send size={15} />
                    )}
                    {isSubmitting
                      ? t('comment.posting')
                      : !turnstileToken && turnstileState !== 'error'
                        ? t('comment.turnstileVerifying')
                        : t('comment.postButton')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCheckVerification}
                    disabled={checkingVerification}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw size={15} className={checkingVerification ? 'animate-spin' : undefined} />
                    {t('comment.verifyToPost')}
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-2">
              <textarea
                id="comment-draft"
                data-comment-input="true"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="min-h-[80px] w-full resize-none rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                placeholder={t('comment.guestPlaceholder')}
              />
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
                className="flex flex-col gap-1 rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-gray-800">{maskUsername(c.email.split('@')[0])}</span>
                  <span className="text-[11px] text-gray-400">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">{c.content}</p>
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
          <p className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-3 text-sm text-gray-600">
            {t('comment.empty')}
          </p>
        )}
      </div>
    </section>
  );
};

export default CommentSection;