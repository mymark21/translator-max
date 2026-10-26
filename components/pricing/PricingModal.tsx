'use client';

import React, { useState } from 'react';
import { X, Sparkles, ShieldCheck, Crown, Zap, Check, Loader2, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { track } from '../../utils/analytics';

interface CheckoutSessionResponse {
  checkout_url?: string;
  url?: string;
  error?: string;
}

export default function PricingModal() {
  const { user, openAuthDialog } = useAuth();
  const { pricingModalOpen, closePricingModal } = useSubscription();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pricingModalOpen) return null;

  const handleUpgrade = async () => {
    setError(null);

    // Require sign-in before checking out so subscription binds to account
    if (!user) {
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
      icon: ShieldCheck,
      iconBg: 'bg-blue-50 text-blue-600 border border-blue-200/60',
      title: '100% Ad-Free Experience',
      desc: 'Completely eliminate all banner and popup advertisements across the entire platform.',
    },
    {
      icon: Crown,
      iconBg: 'bg-amber-50 text-amber-600 border border-amber-200/60',
      title: 'Creator Privilege',
      desc: 'All custom translators you create are 100% ad-free for every external visitor who uses them.',
    },
    {
      icon: Zap,
      iconBg: 'bg-indigo-50 text-indigo-600 border border-indigo-200/60',
      title: 'Priority AI Translation Speed',
      desc: 'Accelerated processing pipeline with instant responses, even during peak traffic periods.',
    },
    {
      icon: Sparkles,
      iconBg: 'bg-violet-50 text-violet-600 border border-violet-200/60',
      title: 'Support Independent Development',
      desc: 'Directly fund the ongoing development of custom AI tools and high-accuracy translation models.',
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
        className="relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header Section */}
        <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 mb-2">
              <Sparkles size={13} className="text-indigo-600" />
              Translator Max Pro
            </div>
            <h2 id="pricing-modal-title" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Upgrade to Pro
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Unlock a clean, distraction-free environment for yourself and your audience.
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
          <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 to-blue-50/40 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Monthly Membership
              </div>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight text-slate-900">$3.99</span>
                <span className="text-sm font-medium text-slate-500">/ month</span>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-xs border border-slate-200/70">
              Cancel anytime
            </span>
          </div>
        </div>

        {/* Benefits List */}
        <div className="px-6 py-5 overflow-y-auto max-h-[42dvh]">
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
          <button
            type="button"
            onClick={handleUpgrade}
            disabled={creating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {creating ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Connecting to Secure Checkout…
              </>
            ) : (
              <>
                <Sparkles size={16} className="text-indigo-200" />
                Subscribe Now — $3.99 / month
              </>
            )}
          </button>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
            <Lock size={12} className="text-slate-400" />
            <span>Encrypted checkout powered by Creem &amp; Stripe • Single-click cancellation</span>
          </div>
        </div>
      </div>
    </div>
  );
}