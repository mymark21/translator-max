'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import TranslationArea from '../../../components/TranslationArea';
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

function MyTranslatorContent({ translator }: { translator: TranslatorData }) {
  return (
    <div className="bg-gray-50 pb-16">
      <section className="bg-white py-8 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href="/profile" className="inline-flex items-center text-slate-500 hover:text-slate-800 mb-2 transition-colors">
            <ArrowLeft size={16} className="mr-2" />
            My Translators
          </Link>
          <div className="w-full">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1">{translator.title}</h1>
            {translator.description && (
              <p className="text-sm text-slate-600 mb-2">{translator.description}</p>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <TranslationArea
          translatorId={translator.slug}
          customRules={translator.rules}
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
      <MyTranslatorContent translator={translator} />
    </TranslatorI18nProvider>
  );
}
