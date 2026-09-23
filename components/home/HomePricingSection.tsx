'use client';

import React from 'react';
import Link from 'next/link';
import { useSubscription } from '@/contexts/SubscriptionContext';

export default function HomePricingSection() {
  const { openPricingModal, isPro } = useSubscription();

  return (
    <section className="py-20 bg-slate-50 border-t border-slate-200/80" id="pricing-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="inline-block px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full mb-4">
            Transparent Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Simple Plans for Every Language Need
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Translate seamlessly with our generous free tier, or unlock 100% ad-free productivity and custom translator creator privileges with TranslatorMax Pro.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free Tier Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all duration-200">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-slate-900">Starter Free</h3>
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                  Forever Free
                </span>
              </div>
              <p className="text-sm text-slate-500 mb-6">
                Essential language translation for everyday readers, students, and casual travelers.
              </p>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-slate-900">$0</span>
                <span className="text-sm font-medium text-slate-500"> / forever</span>
              </div>
              <ul className="space-y-3.5 text-sm text-slate-600 mb-8">
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-emerald-500 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Instant translation across 60+ global languages</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-emerald-500 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Intelligent auto-detection of source language</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-emerald-500 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Access to popular community translators</span>
                </li>
                <li className="flex items-start text-slate-400">
                  <svg className="w-5 h-5 text-slate-300 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <span>Standard speed · Supported by non-intrusive ads</span>
                </li>
              </ul>
            </div>
            <a
              href="#language-translator"
              className="w-full text-center py-3 px-4 rounded-xl border border-slate-300 font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 transition-colors duration-200"
            >
              Use Free Translator
            </a>
          </div>

          {/* Pro Tier Card */}
          <div className="relative rounded-2xl bg-white border-2 border-indigo-600 p-8 shadow-md flex flex-col justify-between hover:shadow-lg transition-all duration-200">
            <div className="absolute -top-3.5 right-6 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-sm">
              Most Popular
            </div>
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-slate-900">TranslatorMax Pro</h3>
                <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
                  Monthly Subscription
                </span>
              </div>
              <p className="text-sm text-slate-500 mb-6">
                For researchers, professionals, creators, and teams seeking pure focus and custom AI workflows.
              </p>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-slate-900">$3.99</span>
                <span className="text-sm font-medium text-slate-500"> / month (cancel anytime)</span>
              </div>
              <ul className="space-y-3.5 text-sm text-slate-700 mb-8">
                <li className="flex items-start font-medium text-indigo-950">
                  <svg className="w-5 h-5 text-indigo-600 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>100% Ad-Free</strong> on all devices and tool pages</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-indigo-600 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>Creator Privileges</strong>: Build, customize &amp; publish translators</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-indigo-600 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>Creator Audience Benefit</strong>: Visitors to your tools enjoy zero ads</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-indigo-600 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Priority AI translation processing &amp; tone adjustment</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-indigo-600 mr-2.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Fast email customer support (<a href="mailto:hello@translatormax.com" className="underline hover:text-indigo-700">hello@translatormax.com</a>)</span>
                </li>
              </ul>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={openPricingModal}
                className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 shadow-sm hover:shadow-md transition-all duration-200"
              >
                {isPro ? 'Manage Pro Subscription' : 'Upgrade to Pro — $3.99/mo'}
              </button>
              <Link
                href="/pricing"
                className="block text-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 py-1 transition-colors"
              >
                View Full Plan Comparison &amp; FAQ →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center text-xs text-slate-500">
          Secure international billing powered by Creem. Supports Visa, MasterCard, American Express, Apple Pay, and Google Pay.
        </div>
      </div>
    </section>
  );
}
