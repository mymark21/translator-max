'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import TranslationArea from '../../../components/TranslationArea';
import ToolPageLayout from '../../../components/layout/ToolPageLayout';
import { AD_CONFIG, AD_SIZES } from '../../../lib/adConfig';
import { TranslatorI18nProvider } from '../../../components/translator/TranslatorI18nProvider';

import enMessages from '../../../data/ui-locale-en.json';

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
    <ToolPageLayout
      className="bg-slate-50"
      headerAlign="left"
      header={
        <>
          <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
            <Link href="/profile" className="inline-flex items-center text-xs sm:text-sm text-slate-500 hover:text-slate-800 transition-colors">
              <ArrowLeft size={16} className="mr-1.5" />
              My Translators
            </Link>
            {creatorIsPro && (
              <span
                className="pro-gold-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm shrink-0"
                title="This translator is hosted by a Pro creator — ads are 100% removed for all visitors."
              >
                <Sparkles size={13} className="text-gold-600" />
                <span>Ad-Free by Creator Pro</span>
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight leading-snug break-words mb-1.5">
            {translator.title}
          </h1>
          {translator.description && (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2 sm:line-clamp-none">
              {translator.description}
            </p>
          )}
        </>
      }
      beforeToolAd={{
        slot: AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL,
        sizes: AD_SIZES.TOP_STRIP,
        suppressed: creatorIsPro,
      }}
    >
      <TranslationArea
        translatorId={translator.slug}
        customRules={translator.rules}
      />
    </ToolPageLayout>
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
        <p className="text-slate-500 text-lg">Please sign in to access this translator.</p>
        <Link href="/" className="mt-4 inline-block text-indigo-600 hover:underline">Go Home</Link>
      </div>
    );
  }

  if (translator.email !== user.email) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-500 text-lg">You don't have access to this translator.</p>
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