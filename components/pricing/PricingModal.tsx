'use client';

import React, { useEffect, useState } from 'react';
import { X, Sparkles, ShieldCheck, Crown, Zap, Loader2, Lock, FileText, Gauge, BadgeCheck, FileCheck2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { PENDING_CHECKOUT_KEY, useSubscription } from '../../contexts/SubscriptionContext';
import { track } from '../../utils/analytics';

interface CheckoutSessionResponse {
  checkout_url?: string;
  url?: string;
  error?: string;
}

export default function PricingModal() {
  const { user, openAuthDialog } = useAuth();
  const { pricingModalOpen, closePricingModal, isPro } = useSubscription();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pricingModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePricingModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pricingModalOpen, closePricingModal]);

  if (!pricingModalOpen) return null;

  const handleUpgrade = async () => {
    setError(null);

    // Require sign-in before checking out so subscription binds to account,
    // and auto-resume PricingModal once sign-in finishes.
    if (!user) {
      try {
        window.sessionStorage.setItem(PENDING_CHECKOUT_KEY, '1');
      } catch {
        /* ignore storage errors */
      }
      closePricingModal();
      openAuthDialog();
      return;
    }

    if (creating) return;
    setCreating(true);

    try {
      const successUrl = `${window.location.origin}/?payment=success`;
      const body = JSON.stringify({
        userId: user.uid,
        email: user.email,
        successUrl,
      });

      const res = await fetch('/api/checkout/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setError((errBody && (errBody as { error?: string }).error) || 'Failed to start checkout. Please try again.');
        return;
      }

      const data = (await res.json()) as CheckoutSessionResponse;
      const checkoutUrl = data.checkout_url;
      if (!checkoutUrl) {
        setError('Checkout session URL was not returned. Please try again.');
        return;
      }

      track('checkout_start', { source: 'pricing_modal' });

      window.location.href = checkoutUrl;
    } catch (err) {
      setError('An error occurred while connecting to checkout. Please try again.');
      if (process.env.NODE_ENV === 'development') {
        console.error('[PricingModal] Checkout error:', err);
      }
    } finally {
      setCreating(false);
    }
  };

  const benefits = [
    {
      icon: FileText,
      iconBg: 'bg-indigo-50 text-indigo-600 border border-indigo-200/60',
      title: '2× Longer Translations (6,000 Chars)',
      desc: 'Translate 6,000 characters in one pass — double the free 3,000 limit. Full articles and contracts without splitting.',
    },
    {
      icon: FileCheck2,
      iconBg: 'bg-emerald-50 text-emerald-600 border border-emerald-200/60',
      title: '50 Layout PDF Pages/Day & Unlimited TXT/MD',
      desc: '5× the free PDF daily allowance plus unmetered layout-preserving Markdown & TXT document runs.',
    },
    {
      icon: Gauge,
      iconBg: 'bg-gold-50 text-gold-600 border border-gold-200/60',
      title: '4,000,000 Characters a Month',
      desc: '600+ long-form translations a month, zero hourly cap, and up to 3,000 translations per day.',
    },
    {
      icon: ShieldCheck,
      iconBg: 'bg-emerald-50 text-emerald-600 border border-emerald-200/60',
      title: '100% Zero Ads Everywhere',
      desc: 'No banners, popups, or ad rails — on desktop, tablet, and phone.',
    },
    {
      icon: Crown,
      iconBg: 'bg-gold-50 text-gold-600 border border-gold-200/60',
      title: 'Creator Privilege',
      desc: 'Every custom translator you publish stays ad-free for every visitor, with no account needed.',
    },
    {
      icon: Zap,
      iconBg: 'bg-indigo-50 text-indigo-600 border border-indigo-200/60',
      title: 'Priority Translation Speed',
      desc: 'Higher output token ceiling (8,000 tokens) and front-of-the-queue AI processing during peak traffic.',
    },
    {
      icon: BadgeCheck,
      iconBg: 'bg-violet-50 text-violet-600 border border-violet-200/60',
      title: 'Exclusive Gold Pro Badge & Support',
      desc: 'Gold badge on your profile and published translators, plus priority email support.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Dimmed backdrop matching AuthDialog */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
        onClick={closePricingModal}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pricing-modal-title"
        className="relative flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header Section */}
        <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-5">
          <div>
            <div className="pro-gold-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold mb-2">
              <Sparkles size={13} className="text-gold-600" />
              Translator Max Pro
            </div>
            <h2 id="pricing-modal-title" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Upgrade to Pro
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Double your limits, erase every ad, and keep every visitor to your translators ad-free.
            </p>
          </div>

          <button
            type="button"
            onClick={closePricingModal}
            aria-label="Close dialog"
            className="-mr-2 -mt-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Pricing Card Strip */}
        <div className="px-6 pt-5">
          <div className="rounded-xl border border-gold-200 bg-gradient-to-br from-gold-50/70 to-gold-100/50 p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                Monthly Membership
              </div>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-3xl font-extrabold tracking-tight text-slate-900">$3.99</span>
                <span className="text-sm font-medium text-slate-500">/ month</span>
                <span className="text-xs font-semibold text-gold-800">
                  ($0.13/day · 54% less than DeepL Pro)
                </span>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm border border-slate-200/70">
              Cancel anytime
            </span>
          </div>
        </div>

        {/* Benefits List */}
        <div className="px-6 py-5 overflow-y-auto max-h-[48dvh]">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            What&apos;s Included
          </div>
          <ul className="space-y-3.5">
            {benefits.map((b, i) => {
              const IconComponent = b.icon;
              return (
                <li key={i} className="flex items-start gap-3">
                  <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${b.iconBg}`}>
                    <IconComponent size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 leading-snug">{b.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{b.desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}
        </div>

        {/* Footer & Action */}
        <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4">
          {isPro ? (
            <div className="pro-gold-chip w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">
              <BadgeCheck size={16} />
              <span>You Are an Active Pro Member</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleUpgrade}
              disabled={creating}
              className="pro-gold-cta w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              {creating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Connecting to Secure Checkout…
                </>
              ) : !user ? (
                <>
                  <Sparkles size={16} className="text-gold-800/70" />
                  Continue to Sign In &amp; Subscribe — $3.99/mo
                </>
              ) : (
                <>
                  <Sparkles size={16} className="text-gold-800/70" />
                  Subscribe Now — $3.99 / month
                </>
              )}
            </button>
          )}

          {!isPro && !user && (
            <p className="mt-2 text-center text-[11px] text-slate-500">
              Quick sign-in so Pro stays synced across all your devices
            </p>
          )}

          <div className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
            <Lock size={12} className="text-slate-400" />
            <span>Encrypted checkout powered by Creem &amp; Stripe • Single-click cancellation</span>
          </div>
        </div>
      </div>
    </div>
  );
}