'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import LoginButton from '../../components/auth/LoginButton';
import { AlertTriangle, BadgeCheck, CheckCircle2, Crown, RefreshCw, Send } from 'lucide-react';

const RESEND_COOLDOWN_SECONDS = 60;

interface UserTranslator {
  slug: string;
  title: string;
  description: string;
  created_at: string;
}

interface UsageStatus {
  tier?: 'guest' | 'verified' | 'pro' | string;
  limit?: number;
  used?: number;
  remaining?: number | null;
  resetAt?: string;
  monthlyUsed?: number;
  monthlyLimit?: number;
  degraded?: boolean;
}

export default function ProfilePage() {
  const auth = useAuth() as ReturnType<typeof useAuth> & {
    getIdToken?: () => Promise<string | null>;
  };
  const { user, loading, isVerifiedUser, reloadUser, resendVerificationEmail, profileRevision, getIdToken } =
    auth;
  const { isPro } = useSubscription();
  const [usage, setUsage] = useState<UsageStatus | null>(null);
  const [translators, setTranslators] = useState<UserTranslator[]>([]);
  const [loadingTranslators, setLoadingTranslators] = useState(true);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const [checkSucceeded, setCheckSucceeded] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  // Tick down the resend cooldown once per second while it is active.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => (seconds <= 1 ? 0 : seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleCheckStatus = useCallback(async () => {
    setChecking(true);
    setCheckMessage(null);
    setCheckSucceeded(false);
    const verified = await reloadUser();
    setChecking(false);
    if (verified) {
      setCheckSucceeded(true);
      setCheckMessage('Email verified — your full member benefits are now active.');
    } else {
      setCheckMessage("Still unverified. Open the link we emailed you, then try again.");
    }
  }, [reloadUser]);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setResendMessage(null);
    const result = await resendVerificationEmail();
    setResending(false);
    if (result.ok) {
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setResendMessage('Verification email sent. Check your inbox.');
    } else {
      setResendMessage("We couldn't send the email just now. Please try again shortly.");
    }
  }, [resendCooldown, resending, resendVerificationEmail]);

  useEffect(() => {
    if (loading) return;
    if (!user?.email) { setLoadingTranslators(false); return; }
    setLoadingTranslators(true);
    fetch(`https://translator-api.tangchijin.workers.dev/api/user-translators?email=${encodeURIComponent(user.email)}`)
      .then(res => res.json() as Promise<{ success: boolean; data: UserTranslator[] }>)
      .then((data) => {
        if (data.success) setTranslators(data.data);
      })
      .catch(() => {})
      .finally(() => setLoadingTranslators(false));
  }, [user?.email, loading, profileRevision]);

  useEffect(() => {
    if (!user) {
      setUsage(null);
      return;
    }

    let isMounted = true;
    (async () => {
      try {
        const token = (getIdToken ? await getIdToken() : await user.getIdToken?.()) || null;
        const headers: Record<string, string> = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        const res = await fetch('/api/usage/status', { headers });
        if (!res.ok) return;
        const data = (await res.json()) as UsageStatus;
        if (isMounted) {
          setUsage(data);
        }
      } catch {
        // Silently keep null on failure
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [user, getIdToken, isPro, profileRevision]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Your Profile</h1>

      {user ? (
        <>
          {/* User Info */}
          <div className="bg-white shadow-md rounded-lg p-6 mb-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">{user.displayName || 'User'}</h2>
                <p className="text-gray-600">{user.email}</p>
              </div>
              {isVerifiedUser ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-sm font-medium text-green-700">
                  <BadgeCheck size={16} aria-hidden="true" />
                  Verified Member
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
                  <AlertTriangle size={16} aria-hidden="true" />
                  Unverified
                </span>
              )}
            </div>

            {isVerifiedUser ? (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-green-700">
                <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
                You've verified your email and enjoy all member benefits.
              </p>
            ) : (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                  <AlertTriangle size={16} aria-hidden="true" />
                  Email Verification Required
                </h3>
                <p className="mt-2 text-sm text-amber-800">
                  Your account currently has guest-level permissions. Please verify your email (
                  <span className="font-medium">{user.email}</span>) to unlock full member benefits:
                  higher translation limits (30/hour), custom translator creation, and comment
                  posting.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleCheckStatus}
                    disabled={checking}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw
                      size={14}
                      className={checking ? 'animate-spin' : undefined}
                      aria-hidden="true"
                    />
                    {checking ? 'Checking…' : 'Check Verification'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || resending}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send size={14} aria-hidden="true" />
                    {resending
                      ? 'Sending…'
                      : resendCooldown > 0
                        ? `Resend Verification Email (${resendCooldown}s)`
                        : 'Resend Verification Email'}
                  </button>
                </div>
                {checkMessage ? (
                  <p
                    className={
                      checkSucceeded
                        ? 'mt-3 flex items-start gap-1 text-sm text-green-700'
                        : 'mt-3 text-sm text-amber-800'
                    }
                  >
                    {checkSucceeded && (
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                    )}
                    {checkMessage}
                  </p>
                ) : null}
                {resendMessage ? (
                  <p className="mt-2 text-sm text-amber-800">{resendMessage}</p>
                ) : null}
              </div>
            )}
          </div>

          {/* Plan & Usage */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Plan &amp; usage</h2>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-500">Tier:</span>
              {isPro ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 px-3 py-1 text-sm font-semibold text-indigo-700">
                  <Crown size={15} className="text-indigo-600" aria-hidden="true" />
                  Pro
                </span>
              ) : isVerifiedUser ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                  Verified
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                  Free
                </span>
              )}
            </div>

            {usage && usage.remaining !== null && usage.remaining !== undefined && (
              <p className="mt-3 text-sm text-slate-600">
                {usage.remaining} of {usage.limit} translations left this hour
              </p>
            )}

            {isPro &&
              usage &&
              typeof usage.monthlyUsed === 'number' &&
              typeof usage.monthlyLimit === 'number' &&
              usage.monthlyLimit > 0 &&
              usage.monthlyUsed / usage.monthlyLimit >= 0.8 && (
                <p className="mt-2 text-sm font-medium text-amber-700">
                  {usage.monthlyUsed.toLocaleString('en-US')} of{' '}
                  {usage.monthlyLimit.toLocaleString('en-US')} characters used this month
                </p>
            )}

            {!isPro && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <Link
                  href="/pricing"
                  className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Get 3,000-character translations and 60 translations per hour &rarr;
                </Link>
              </div>
            )}
          </div>

          {/* Published Translators */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">Published Translator History</h2>
            {loadingTranslators ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
              </div>
            ) : translators.length === 0 ? (
              <div className="bg-white shadow-md rounded-lg p-6 text-center text-gray-500">
                <p className="mb-4">You haven't created any translators yet.</p>
                <a
                  href="/create"
                  className="inline-block bg-indigo-600 text-white px-5 py-2 rounded-md hover:bg-indigo-700 transition-colors"
                >
                  Create Your First Translator
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                {translators.map((t) => (
                  <a key={t.slug} href={`/my-translator/${t.slug}`} className="block bg-white shadow-md rounded-lg p-5 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-800">{t.title}</h3>
                      <div className="flex items-center gap-3 ml-4 shrink-0">
                        <span className="text-xs text-gray-400">{new Date(t.created_at).toLocaleDateString()}</span>
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm">{t.description}</p>
                  </a>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white shadow-md rounded-lg p-6 text-center">
          <h2 className="text-xl font-semibold mb-4">You are not logged in</h2>
          <p className="text-gray-600 mb-6">
            Sign in to access your profile and saved translators.
          </p>
          <div className="flex justify-center">
            <LoginButton />
          </div>
        </div>
      )}
    </div>
  );
}
