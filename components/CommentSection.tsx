'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquareQuote, Send, Sparkles, MailWarning, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LoginButton from './auth/LoginButton';
import { canSubmit, recordSubmit } from '../utils/rateLimit';
import TurnstileWidget from './TurnstileWidget';

interface Comment {
  email: string;
  content: string;
  from_url: string;
  created_at: string;
}

const discussionPrompts = [
  'Was this translator useful for you?',
  'What result surprised you most?',
  'Would you recommend this translator to others?'
];

function maskUsername(name: string): string {
  if (name.length <= 3) {
    const mid = Math.floor(name.length / 2);
    return name.slice(0, mid) + '***' + name.slice(mid);
  }
  const start = Math.round((name.length - 3) / 2);
  return name.slice(0, start) + '***' + name.slice(start + 3);
}

const CommentSection: React.FC = () => {
  const { user, isVerifiedUser, reloadUser, resendVerificationEmail } = useAuth();
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const socialPrompt =
    comments.length > 0 ? 'Join the discussion already happening here.' : 'A single comment can start the whole thread.';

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
      setVerificationMessage('Email verified — you can post your comment now.');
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

  useEffect(() => {
    let isMounted = true;
    const pageUrl = typeof window !== 'undefined' ? window.location.href : '';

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
      setError('Please complete the verification challenge.');
      return;
    }

    if (!canSubmit('comment')) {
      setIsSubmitting(false);
      setError('Your account has been rate limited. Please try again later.');
      return;
    }

    if (!user) {
      setError('User not found. Please sign in again.');
      setIsSubmitting(false);
      return;
    }

    if (!isVerifiedUser) {
      setError('Email verification required. Please verify your email before posting a comment.');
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
          from_url: typeof window !== 'undefined' ? window.location.href : '',
          turnstile_token: turnstileToken,
        })
      });

      if (!res.ok) throw new Error('Failed to submit comment.');

      recordSubmit('comment');
      setIsSubmitting(false);
      setSubmitted(true);
      setComments((prev) => [
        {
          email,
          content: comment,
          from_url: typeof window !== 'undefined' ? window.location.href : '',
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setComment('');
      setTurnstileToken(null);
      setTimeout(() => {
        setSubmitted(false);
      }, 5000);
    } catch (err) {
      setIsSubmitting(false);
      setError('Failed to submit comment. Please try again.');
    }
  };

  return (
    <section
      id="comment-section"
      className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-[0_20px_60px_-40px_rgba(79,70,229,0.45)]"
    >
      <div className="border-b border-indigo-100 bg-slate-50 px-6 py-8 sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-700">
              <Sparkles size={14} />
              Join the discussion
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              What do you think of this translator?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-gray-600 sm:text-base">
              Share your opinion, your experience, or the funniest result you got. A real comment tells the next
              visitor whether this translator is worth trying.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:w-[28rem]">
            <div className="rounded-2xl border border-white/80 bg-white/80 p-4 shadow-sm backdrop-blur">
              <div className="text-2xl font-bold text-gray-900">{comments.length}</div>
              <div className="mt-1 text-sm text-gray-600">visible comments</div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/80 p-4 shadow-sm backdrop-blur">
              <div className="text-2xl font-bold text-gray-900">3</div>
              <div className="mt-1 text-sm text-gray-600">easy ways to start</div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/80 p-4 shadow-sm backdrop-blur">
              <div className="text-2xl font-bold text-gray-900">1 take</div>
              <div className="mt-1 text-sm text-gray-600">can start the thread</div>
            </div>
          </div>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {discussionPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setComment(prompt)}
              className="rounded-2xl border border-indigo-100 bg-white/85 p-4 text-left text-sm font-medium text-gray-700 transition hover:border-indigo-300 hover:bg-white"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-8 px-6 py-8 sm:px-8">
        <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <h3 className="text-xl font-semibold text-gray-900">
                Leave your{' '}
                <span className="relative inline-block pr-10">
                  comment
                  <span className="absolute -right-0.5 -top-2 rounded-full bg-yellow-400 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none text-indigo-900 shadow-sm ring-2 ring-yellow-200">
                    hot
                  </span>
                </span>
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                Tell other visitors whether this translator felt useful, funny, accurate, surprising, or completely
                off. A strong opinion is better than an empty page.
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-800">
              {socialPrompt}
            </div>
          </div>

          {submitted && (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              Your comment was submitted. It can help the next visitor decide whether this translator is worth trying.
            </div>
          )}
          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {user ? (
            <form onSubmit={handleSubmit} className="mt-6">
              {!isVerifiedUser && (
                <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  <p>
                    Email verification is required to post comments. Please verify{' '}
                    <span className="font-medium break-all">{user.email}</span> to join the
                    discussion.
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
                  </div>
                  {verificationMessage ? (
                    <p className="mt-2 text-xs text-amber-800">{verificationMessage}</p>
                  ) : null}
                </div>
              )}
              <div className="mb-4">
                <label htmlFor="comment" className="mb-2 block text-sm font-medium text-gray-700">
                  Your comment
                </label>
                <textarea
                  id="comment"
                  data-comment-input="true"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-40 w-full rounded-2xl border border-gray-300 px-4 py-3 text-sm text-gray-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  placeholder="Tell us what you think about this translator, what you used it for, or the result that stood out to you..."
                  required
                />
              </div>

              <div className="mb-6 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">
                Good comments tell people whether this translator felt useful, funny, accurate, surprising, or not
                worth using.
              </div>

              {/* Turnstile is only meaningful once the user can actually post. */}
              {isVerifiedUser && (
                <div className="mb-6">
                  <TurnstileWidget
                    onSuccess={(token) => setTurnstileToken(token)}
                    onError={() => {
                      setTurnstileToken(null);
                      setError('Verification failed. Please try again.');
                    }}
                    onExpire={() => {
                      setTurnstileToken(null);
                      setError('Verification expired. Please complete it again.');
                    }}
                  />
                </div>
              )}

              {isVerifiedUser ? (
                <button
                  type="submit"
                  disabled={isSubmitting || !turnstileToken}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
                >
                  <Send size={16} />
                  {isSubmitting ? 'Posting...' : 'Post Comment'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCheckVerification}
                  disabled={checkingVerification}
                  className="inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-6 py-3 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <MailWarning size={16} />
                  Verify Email to Post
                </button>
              )}
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="comment-draft" className="mb-2 block text-sm font-medium text-gray-700">
                  Start your comment
                </label>
                <textarea
                  id="comment-draft"
                  data-comment-input="true"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-40 w-full rounded-2xl border border-gray-300 px-4 py-3 text-sm text-gray-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  placeholder="Write what you think first. Then sign in when you are ready to post it..."
                />
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
                <p className="text-sm leading-6">
                  Draft your comment here first. Sign in only when you are ready to share your take.
                </p>
                <div className="mt-4 flex justify-start">
                  <LoginButton />
                </div>
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <MessageSquareQuote size={20} />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Recent comments</h3>
              <p className="text-sm text-gray-500">What other people thought about this translator.</p>
            </div>
          </div>

          {comments.length > 0 ? (
            <div className="space-y-4">
              {comments.map((c, i) => (
                <article key={i} className="rounded-2xl border border-gray-200 bg-gray-50/70 p-5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-gray-800">{maskUsername(c.email.split('@')[0])}</span>
                    <span className="text-xs text-gray-400">{new Date(c.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">{c.content}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-indigo-200 bg-indigo-50/50 p-6">
              <h4 className="text-lg font-semibold text-gray-900">No comments yet. Be the first to say what you think.</h4>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                Tried this translator? Tell other visitors whether it was fun, useful, accurate, disappointing, or
                totally unexpected.
              </p>
              <div className="mt-5 grid gap-3">
                <div className="rounded-2xl bg-white p-4 text-sm text-gray-700 shadow-sm">
                  &ldquo;This was actually pretty fun for character dialogue.&rdquo;
                </div>
                <div className="rounded-2xl bg-white p-4 text-sm text-gray-700 shadow-sm">
                  &ldquo;Cool idea, but the results felt too repetitive for me.&rdquo;
                </div>
                <div className="rounded-2xl bg-white p-4 text-sm text-gray-700 shadow-sm">
                  &ldquo;I would actually recommend this one just for funny social posts.&rdquo;
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default CommentSection;
