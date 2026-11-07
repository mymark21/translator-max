'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  X as CloseIcon,
  Sparkles,
  ShieldCheck,
  Crown,
  Zap,
  HelpCircle,
  ChevronDown,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';

interface FAQItem {
  question: string;
  answer: string;
}

const faqs: FAQItem[] = [
  {
    question: 'How does the $3.99/month Pro subscription work?',
    answer:
      'Translator Max Pro is a simple, recurring monthly subscription priced at $3.99/month. Once active, all advertisements across the platform are immediately and completely hidden for your account.',
  },
  {
    question: 'What is Creator Privilege?',
    answer:
      'When you create custom translators on Translator Max, your Pro membership automatically grants an ad-free experience to any external visitor who uses your translator link (/my-translator/[slug]). Your audience, students, or colleagues will never see any ads on your translators.',
  },
  {
    question: 'Can I cancel my subscription at any time?',
    answer:
      'Yes, absolutely. You can cancel your subscription at any time with a single click. You will retain full Pro benefits until the end of your current billing period, with no further charges.',
  },
  {
    question: 'What payment methods are supported?',
    answer:
      'We accept all major credit and debit cards (Visa, Mastercard, American Express), as well as Apple Pay and Google Pay through our secure payment partners Creem and Stripe.',
  },
  {
    question: 'Do visitors need an account to view my custom translator ad-free?',
    answer:
      'No! Visitors do not need to register, log in, or pay anything. As long as you are a Pro subscriber, your custom translator pages remain 100% ad-free for everyone on the web.',
  },
  {
    question: 'How do I get customer support or manage my billing?',
    answer:
      'Our team is readily available at hello@translatormax.com. Pro subscribers receive dedicated priority email support for any billing, feature, or account inquiries.',
  },
];

export default function PricingClient() {
  const { user } = useAuth();
  const { isPro, openPricingModal } = useSubscription();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Title */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 px-3 py-1 text-xs font-semibold text-indigo-700 mb-4 shadow-2xs">
            <Sparkles size={13} className="text-indigo-600" />
            Simple, Transparent Pricing
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
            Supercharge Your Translation Experience
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Use Translator Max for free forever, or upgrade to Pro for just $3.99/month to eliminate all ads and give your visitors an ad-free experience.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="mt-12 sm:mt-16 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto items-stretch">
          {/* Free Tier */}
          <div className="flex flex-col rounded-2xl bg-white border border-slate-200/80 p-8 shadow-xs transition-all hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Free</h3>
                <p className="text-xs text-slate-500 mt-0.5">Essential translation tools for everyone</p>
              </div>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Forever Free
              </span>
            </div>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">$0</span>
              <span className="text-sm font-medium text-slate-500">/ forever</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">No credit card or payment required.</p>

            <div className="mt-8 border-t border-slate-100 pt-6 flex-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                What&apos;s included
              </div>
              <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <Check size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span>Unlimited basic translations across 60+ languages</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span>Automatic source language detection</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span>Create and share your own custom AI translators</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span>Full access to community-created translation tools</span>
                </li>
                <li className="flex items-start gap-3 text-slate-400">
                  <CloseIcon size={18} className="shrink-0 mt-0.5 text-slate-300" />
                  <span>Ad-supported browsing</span>
                </li>
                <li className="flex items-start gap-3 text-slate-400">
                  <CloseIcon size={18} className="shrink-0 mt-0.5 text-slate-300" />
                  <span>Standard processing queue</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100">
              <Link
                href="/"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 hover:border-slate-400 shadow-2xs"
              >
                Start Translating Free
              </Link>
            </div>
          </div>

          {/* Pro Tier (Featured) */}
          <div className="relative flex flex-col rounded-2xl bg-white border-2 border-indigo-600 p-8 shadow-xl shadow-indigo-100/50">
            {/* Top Tag */}
            <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
              <Sparkles size={12} />
              Recommended
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">Translator Max Pro</h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 text-[10px] font-bold text-indigo-700 uppercase tracking-wider">
                    PRO
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Pure, uncompromised translation power</p>
              </div>
              <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200/70 px-3 py-1 text-xs font-semibold text-indigo-700">
                Cancel anytime
              </span>
            </div>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">$3.99</span>
              <span className="text-sm font-medium text-slate-500">/ month</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">Billed monthly • Single-click instant cancellation.</p>

            <div className="mt-8 border-t border-slate-100 pt-6 flex-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700 mb-4">
                Everything in Free, plus:
              </div>
              <ul className="space-y-3.5 text-sm text-slate-800">
                <li className="flex items-start gap-3">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 mt-0.5">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <div>
                    <strong className="text-slate-900">6,000-character inputs:</strong> Translate long documents in a single pass (3,000 on the free plan).
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 mt-0.5">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <div>
                    <strong className="text-slate-900">No hourly limits:</strong> Translate all day — Pro is only capped by a generous daily fair-use allowance and a 4M-character monthly budget.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 mt-0.5">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <div>
                    <strong className="text-slate-900">100% Ad-Free Experience:</strong> Completely remove all banner and popup advertisements across Translator Max.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 mt-0.5">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <div>
                    <strong className="text-slate-900">Creator Privilege:</strong> Any custom translator you build is 100% ad-free for all your audience and external visitors.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 mt-0.5">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <div>
                    <strong className="text-slate-900">Exclusive Pro Member Badge:</strong> Displayed on your user profile and featured next to your custom translators.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 mt-0.5">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <div>
                    <strong className="text-slate-900">Support Independent Tools:</strong> Directly support ongoing maintenance, server capacity, and new translation models.
                  </div>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100">
              {isPro ? (
                <div className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-sm font-semibold text-emerald-800 shadow-2xs">
                  <Check size={16} />
                  <span>You Are an Active Pro Member</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={openPricingModal}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 active:scale-[0.99] transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <Sparkles size={16} className="text-indigo-200" />
                  <span>Upgrade to Pro — $3.99 / mo</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Creator Privilege Spotlight Feature Banner */}
        <div className="mt-16 max-w-5xl mx-auto rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/80 p-8 shadow-xs">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
              <Crown size={28} />
            </div>
            <div className="flex-1 text-center md:text-left">
              <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">
                Exclusive Feature
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Creator Privilege: Clean Experience for Your Audience
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Whether you create a custom slang translator, an industry jargon dictionary, or a creative dialect converter, your audience gets a distraction-free, ad-free page with zero interruptions.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                href="/create"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 transition"
              >
                <span>Create a Translator</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mt-20 max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Have questions about Translator Max Pro? We have answers.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="w-full flex items-center justify-between p-5 text-left text-sm sm:text-base font-semibold text-slate-900 hover:bg-slate-50/70 transition-colors"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={18}
                      className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-indigo-600' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Trust & Guarantee Strip */}
        <div className="mt-16 text-center text-xs text-slate-500 max-w-xl mx-auto flex flex-col items-center gap-2">
          <div className="flex items-center gap-1 text-slate-600 font-medium">
            <Lock size={14} className="text-slate-400" />
            <span>256-bit SSL Encrypted Payments powered by Creem &amp; Stripe</span>
          </div>
          <p>
            Cancel at any time with one click. Your payment information is securely processed and never stored on our servers.
          </p>
        </div>
      </div>
    </div>
  );
}
