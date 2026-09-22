'use client';

import React, { useState } from 'react';
import { X, Sparkles, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';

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

    // Must sign in before checking out.
    if (!user) {
      closePricingModal();
      openAuthDialog();
      return;
    }

    if (creating) return; // prevent duplicate submissions
    setCreating(true);

    try {
      const successUrl = `${window.location.origin}?payment=success`;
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
        setError('Checkout URL missing. Please try again.');
        return;
      }

      window.location.href = checkoutUrl;
    } catch (err) {
      setError('Something went wrong while starting checkout. Please try again.');
      if (process.env.NODE_ENV === 'development') {
        console.error('[PricingModal] Checkout error:', err);
      }
    } finally {
      setCreating(false);
    }
  };

  const benefits = [
    {
      icon: '🚫',
      title: '100% 彻底去广告',
      desc: '全站完全去除所有广告，纯净无干扰体验。',
    },
    {
      icon: '👑',
      title: '创作者特权 (Creator Privilege)',
      desc: '你自定义的翻译器 (/my-translator/[slug]) 对所有外部访客一律彻底免除广告！',
    },
    {
      icon: '⚡',
      title: '极速 AI 翻译优先通道',
      desc: '获得 AI 翻译的加速优先处理。',
    },
    {
      icon: '🏷️',
      title: '每月仅需 $3.99',
      desc: '随时可取消，简单透明。',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={closePricingModal}
        aria-hidden="true"
      />

      {/* Card */}
      <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden animate-[fadeIn_0.3s_ease-out]">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-indigo-600 via-indigo-500 to-blue-500 px-6 py-7 text-white">
          <button
            onClick={closePricingModal}
            className="absolute right-4 top-4 rounded-full bg-white/20 p-1.5 text-white transition hover:bg-white/30"
            aria-label="Close"
          >
            <X size={18} />
          </button>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            <Sparkles size={14} />
            Translator Pro
          </div>
          <h2 className="text-2xl font-bold leading-tight">升级到 Pro，畅享纯净体验</h2>
          <div className="mt-3 flex items-end gap-1">
            <span className="text-4xl font-extrabold">$3.99</span>
            <span className="pb-1 text-sm text-white/90">/ 每月</span>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-6">
          <ul className="space-y-3">
            {benefits.map((b, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-lg">{b.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{b.title}</p>
                  <p className="text-xs text-slate-500">{b.desc}</p>
                </div>
              </li>
            ))}
          </ul>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
              {error}
            </div>
          )}

          <button
            onClick={handleUpgrade}
            disabled={creating}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {creating ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Redirecting to checkout…
              </>
            ) : (
              <>
                <Sparkles size={16} />
                立即升级 Pro ($3.99/mo)
              </>
            )}
          </button>

          <p className="mt-3 text-center text-xs text-slate-400">
            安全结账 · 随时取消 · 支持你的创作者
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}