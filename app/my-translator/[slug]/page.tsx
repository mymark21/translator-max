'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import TranslationArea from '../../../components/TranslationArea';
import AdSlot from '../../../components/ads/AdSlot';
import { AD_CONFIG } from '../../../lib/adConfig';
import { TranslatorI18nProvider } from '../../../components/translator/TranslatorI18nProvider';

import uiLocales from '../../../data/ui-locales.json';

const enMessages = (uiLocales as any)['en'] ?? {};

interface TranslatorData {
  slug: string;
  email: string;
  title: string;
  description: string;
  rules: string;
  created_at: string;
}

function MyTranslatorContent({
  translator,
  creatorIsPro,
}: {
  translator: TranslatorData;
  creatorIsPro: boolean;
}) {
  return (
    <div className="bg-gray-50 pb-16">
      <section className="bg-white py-8 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href="/profile" className="inline-flex items-center text-slate-500 hover:text-slate-800 mb-2 transition-colors">
            <ArrowLeft size={16} className="mr-2" />
            My Translators
          </Link>
          <div className="w-full">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900">{translator.title}</h1>
              {creatorIsPro && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-2xs"
                  title="This translator is hosted by a Pro creator — ads are 100% removed for all visitors."
                >
                  <Sparkles size={13} className="text-indigo-600" />
                  <span>Ad-Free by Creator Pro</span>
                </span>
              )}
            </div>
            {translator.description && (
              <p className="text-sm text-slate-600 mb-2">{translator.description}</p>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Creator Privilege: ads are stripped on the creator's own custom
            translators when that creator holds Translator Pro. */}
        <div className="mb-6">
          <AdSlot
            slot={AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL}
            format="horizontal"
            minHeight={90}
            className="hidden lg:block w-full"
            suppressed={creatorIsPro}
          />
        </div>

        <TranslationArea
          translatorId={translator.slug}
          customRules={translator.rules}
        />

        <AdSlot
          slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL}
          minHeight={100}
          fixedHeight={100}
          className="my-8 lg:hidden"
          suppressed={creatorIsPro}
        />
      </div>
    </div>
  );
}

export default function MyTranslatorPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, loading: authLoading } = useAuth();
  const [translator, setTranslator] = useState<TranslatorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Creator Privilege: whether the translator's author is a Pro member.
  const [creatorIsPro, setCreatorIsPro] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(`https://translator-api.tangchijin.workers.dev/api/user-translators/by-slug?slug=${encodeURIComponent(slug)}`)
      .then(res => res.json() as Promise<{ success?: boolean; data?: TranslatorData; error?: string }>)
      .then((data) => {
        if (data.success && data.data) setTranslator(data.data);
        else setError(data.error || 'Translator not found');
      })
      .catch(() => setError('Failed to load translator'))
      .finally(() => setLoading(false));
  }, [slug]);

  // Once we know the translator, check whether its creator is a Pro member.
  useEffect(() => {
    if (!translator?.email) {
      setCreatorIsPro(false);
      return;
    }
    let active = true;
    fetch(`/api/subscription/status?email=${encodeURIComponent(translator.email)}`)
      .then((res) => res.json() as Promise<{ isPro?: boolean }>)
      .then((data) => {
        if (active) setCreatorIsPro(!!data.isPro);
      })
      .catch(() => {
        if (active) setCreatorIsPro(false);
      });
    return () => {
      active = false;
    };
  }, [translator]);

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !translator) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-red-500 text-lg">{error || 'Translator not found'}</p>
        <Link href="/profile" className="mt-4 inline-block text-indigo-600 hover:underline">Back to Profile</Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500 text-lg">Please sign in to access this translator.</p>
        <Link href="/" className="mt-4 inline-block text-indigo-600 hover:underline">Go Home</Link>
      </div>
    );
  }

  if (translator.email !== user.email) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500 text-lg">You don't have access to this translator.</p>
        <Link href="/profile" className="mt-4 inline-block text-indigo-600 hover:underline">Back to Profile</Link>
      </div>
    );
  }

  return (
    <TranslatorI18nProvider locale="en" messages={enMessages}>
      <MyTranslatorContent translator={translator} creatorIsPro={creatorIsPro} />
    </TranslatorI18nProvider>
  );
}