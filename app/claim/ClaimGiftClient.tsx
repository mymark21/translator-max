'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Gift, Crown, Lock, Check, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';

const DEFAULT_CODE = 'VIP_FOUNDER_GIFT';

function formatExpiry(iso?: string | null): string {
  if (iso) {
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    }
    return iso;
  }
  // Fallback: 30 days from now if the API doesn't return an explicit expiry.
  const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function ClaimGiftClient() {
  const searchParams = useSearchParams();
  const code = searchParams.get('code') || DEFAULT_CODE;

  const { user, openAuthDialog, logout } = useAuth();
  const { isPro, refreshSubscription } = useSubscription();

  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [notWhitelisted, setNotWhitelisted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expiry, setExpiry] = useState<string | null>(null);

  // Reset the not-whitelisted state whenever the signed-in user changes.
  useEffect(() => {
    setNotWhitelisted(false);
  }, [user]);

  const handleSwitchAccount = async () => {
    await logout();
    setNotWhitelisted(false);
    openAuthDialog();
  };

  const handleClaim = async () => {
    if (!user || claiming) return;
    setClaiming(true);
    setError(null);
    try {
      const res = await fetch('/api/gift/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          giftCode: code,
          userId: user.uid,
          email: user.email,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        claimed?: boolean;
        alreadyClaimed?: boolean;
        notWhitelisted?: boolean;
        expiresAt?: string;
        error?: string;
      };

      // The account is not on the invited core-supporter whitelist.
      if (res.status === 403 || data.notWhitelisted) {
        setNotWhitelisted(true);
        return;
      }

      if (data.alreadyClaimed) {
        setExpiry(data.expiresAt ?? null);
        setClaimed(true);
        refreshSubscription();
        return;
      }

      if (!res.ok || !data.success) {
        setError(data.error || 'Your gift could not be activated. Please try again.');
        return;
      }

      setExpiry(data.expiresAt ?? null);
      setClaimed(true);
      // Keep the global Pro state in sync across the site.
      refreshSubscription();
    } catch {
      setError('Something went wrong while claiming your gift. Please try again.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="min-h-[70vh] bg-gradient-to-b from-indigo-50 via-slate-50 to-slate-100 py-10 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-lg">
        {/* Card */}
        {notWhitelisted ? (
          <NotWhitelistedCard email={user?.email} onSwitchAccount={handleSwitchAccount} />
        ) : claimed ? (
          <SuccessCard expiry={expiry} />
        ) : isPro ? (
          <AlreadyProCard />
        ) : (
          <div className="relative rounded-3xl border border-indigo-100 bg-white p-7 shadow-[0_30px_80px_-40px_rgba(79,70,229,0.55)] sm:p-9">
            {/* Confetti / gift accents */}
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-indigo-500/30">
              <Gift size={16} className="text-amber-300" />
              Claim your gift
            </div>

            <div className="mt-4 flex flex-col items-center text-center">
              <div className="flex items-center gap-2 text-3xl">
                <Gift className="text-indigo-600" size={30} />
                <Crown className="text-amber-400" size={26} />
              </div>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                🎁 Founder&apos;s Gift: 30 Days of TranslatorMax Pro ($3.99 Value)
              </h1>
              <p className="mt-3 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Check size={12} className="text-emerald-500" /> No credit card required
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1">
                  <Check size={12} className="text-emerald-500" /> Zero automatic charges
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1">
                  <Check size={12} className="text-emerald-500" /> Cancel-free full access
                </span>
              </p>
            </div>

            {/* Benefits */}
            <div className="mt-7 space-y-3">
              {benefits.map((b) => (
                <div key={b} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                    <Check size={14} className="text-emerald-600" />
                  </span>
                  <span className="text-sm font-medium text-slate-700">{b}</span>
                </div>
              ))}
            </div>

            <div className="my-6 h-px bg-slate-100" />

            {/* Content */}
            {!user ? (
              <>
                <p className="text-center text-sm text-slate-500">
                  Sign in with your Google account to claim your gift.
                </p>
                <button
                  type="button"
                  onClick={openAuthDialog}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700"
                >
                  <Gift size={16} className="text-amber-300" />
                  Sign In with Google to Claim 🎁
                </button>
              </>
            ) : (
              <>
                <p className="text-center text-sm text-slate-500">
                  Claiming for{' '}
                  <span className="font-semibold text-slate-800">{user.email}</span>
                </p>
                {error && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {error}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleClaim}
                  disabled={claiming}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {claiming ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Activating your gift...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Claim &amp; Activate My 30 Days of Pro 🚀
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Global confetti styles (used by the success branch) */}
      <style jsx global>{`
        @keyframes confetti-fall {
          0% { transform: translateY(-10px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(320px) rotate(720deg); opacity: 0; }
        }
        .confetti-piece {
          position: absolute;
          top: 0;
          width: 8px;
          height: 12px;
          border-radius: 2px;
          animation: confetti-fall 2.2s linear infinite;
        }
        @keyframes pop-in {
          0% { transform: scale(0.6); opacity: 0; }
          70% { transform: scale(1.06); }
          100% { transform: scale(1); opacity: 1; }
        }
        .pop-in { animation: pop-in 0.5s ease-out forwards; }
      `}</style>
    </div>
  );
}

const benefits = [
  '100% Ad-Free Experience',
  'Creator Privilege for Custom Translators',
  'Priority AI Translation Speed',
];

function CheckCircle({ size = 12, className = '' }) {
  return <Check size={size} className={className} />;
}

function SuccessCard({ expiry }: { expiry: string | null }) {
  const dateText = formatExpiry(expiry);
  return (
    <div className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-[0_30px_80px_-40px_rgba(16,185,129,0.5)] sm:p-10">
      {/* Confetti */}
      {[
        { left: '8%', bg: '#6366f1', delay: 0 },
        { left: '20%', bg: '#10b981', delay: 0.4 },
        { left: '34%', bg: '#f59e0b', delay: 0.9 },
        { left: '55%', bg: '#ef4444', delay: 0.2 },
        { left: '70%', bg: '#3b82f6', delay: 0.6 },
        { left: '85%', bg: '#ec4899', delay: 1.1 },
        { left: '92%', bg: '#22c55e', delay: 0.75 },
      ].map((c, i) => (
        <span
          key={i}
          className="confetti-piece pointer-events-none"
          style={{ left: c.left, background: c.bg, animationDelay: `${c.delay}s` }}
        />
      ))}

      <div className="pop-in inline-flex items-center justify-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100 ring-8 ring-emerald-50">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500">
            <Check size={34} className="text-white" />
          </div>
        </div>
      </div>

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
        🎉 Pro Access Activated!
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Your benefits are active through <span className="font-semibold text-emerald-700">{dateText}</span>!
      </p>

      {/* Founder thank-you note */}
      <div className="mt-6 rounded-2xl bg-amber-50 border border-amber-100 px-5 py-4 text-left">
        <p className="text-sm leading-6 text-slate-700">
          Thank you for being an early supporter! If you ever have ideas, feedback, or need help, just
          reply to my email or reach out to{' '}
          <a href="mailto:hello@translatormax.com" className="font-semibold text-indigo-600 hover:underline">
            hello@translatormax.com
          </a>
          .
        </p>
      </div>

      <Link
        href="/"
        className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700"
      >
        Start Translating Now
      </Link>
    </div>
  );
}

function NotWhitelistedCard({
  email,
  onSwitchAccount,
}: {
  email?: string | null;
  onSwitchAccount: () => Promise<void>;
}) {
  return (
    <div className="relative rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-[0_30px_80px_-40px_rgba(79,70,229,0.55)] sm:p-10">
      <div className="absolute -top-6 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-amber-500/30">
        <Lock size={12} className="text-white" />
        🔒 Early Supporter Exclusive
        <span className="hidden sm:inline">(早期核心用户专属礼遇)</span>
      </div>

      <div className="mt-4 flex flex-col items-center text-center">
        <div className="inline-flex items-center justify-center rounded-full bg-amber-50 p-3 text-amber-500">
          <Lock size={30} className="text-amber-500" />
        </div>
        <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
          🎁 Reserved for Invited Core Users
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          This gift is reserved for our first cohort of invited early supporters. The logged-in
          account
          {email ? (
            <>
              {' '}
              <span className="font-semibold text-slate-800">({email})</span>
            </>
          ) : null}{' '}
          is not in the whitelist.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          If you received this invitation at another email address, please switch accounts below.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onSwitchAccount}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700"
        >
          Switch Account (切换账号)
        </button>
        <Link
          href="/"
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back to Home (返回首页)
        </Link>
      </div>
    </div>
  );
}

function AlreadyProCard() {
  return (
    <div className="rounded-3xl border border-indigo-100 bg-white p-8 text-center shadow-[0_30px_80px_-40px_rgba(79,70,229,0.55)] sm:p-10">
      <div className="inline-flex items-center justify-center rounded-full bg-amber-50 p-3">
        <Crown size={28} className="text-amber-400" />
      </div>
      <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
        You are already an active Pro member!
      </h1>
      <p className="mt-2 text-sm text-slate-600">Your perks are fully active.</p>
      <Link
        href="/"
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-700"
      >
        Back to Home
      </Link>
    </div>
  );
}