'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Sparkles, Languages } from 'lucide-react';
import TranslationArea from '../TranslationArea';
import { useTranslatorI18n } from './TranslatorI18nProvider';

const HyperTranslator = dynamic(() => import('../hyper/HyperTranslator'), {
  ssr: false,
  loading: () => (
    <div
      className="grid min-h-[340px] gap-4 lg:grid-cols-2"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading translator…</span>
      {[0, 1].map((i) => (
        <div
          key={i}
          className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="h-5 w-24 rounded-md bg-slate-200/80" />
            <div className="h-5 w-16 rounded-full bg-slate-200/60" />
          </div>
          <div className="space-y-3">
            <div className="h-3.5 w-full rounded bg-slate-200/70" />
            <div className="h-3.5 w-11/12 rounded bg-slate-200/60" />
            <div className="h-3.5 w-4/5 rounded bg-slate-200/60" />
            <div className="h-3.5 w-2/3 rounded bg-slate-200/50" />
          </div>
        </div>
      ))}
    </div>
  ),
});

interface TranslatorInteractiveShellProps {
  translatorId: string;
  translatorName: string;
  seoTitle?: string;
  hasHyper: boolean;
  formatHint?: 'txt' | 'md' | 'pdf';
}

export default function TranslatorInteractiveShell({
  translatorId,
  translatorName,
  seoTitle,
  hasHyper,
  formatHint,
}: TranslatorInteractiveShellProps) {
  const { t, locale } = useTranslatorI18n();
  const [activeMode, setActiveMode] = useState<'hyper' | 'standard'>('hyper');

  useEffect(() => {
    document.title = seoTitle
      ? (seoTitle.includes('|') || seoTitle.includes('—') ? seoTitle : `${seoTitle} | Free & AI-Powered`)
      : `${translatorName} | ${t('common.siteName')}`;
    const lang = locale === 'zh-tw' ? 'zh-TW' : locale;
    document.documentElement.lang = lang;

    return () => {
      document.title = t('common.siteName');
      document.documentElement.lang = 'en';
    };
  }, [translatorName, seoTitle, t, locale]);

  if (!hasHyper) {
    return (
      <TranslationArea
        translatorId={translatorId}
        translatorName={translatorName}
        formatHint={formatHint}
      />
    );
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Translator mode"
        className="mb-4 inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'hyper'}
          onClick={() => setActiveMode('hyper')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
            activeMode === 'hyper'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles size={15} />
          <span>Hyper 100x Mode</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'standard'}
          onClick={() => setActiveMode('standard')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
            activeMode === 'standard'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Languages size={15} />
          <span>Standard &amp; File Mode</span>
        </button>
      </div>

      {activeMode === 'hyper' ? (
        <HyperTranslator locale={locale} />
      ) : (
        <TranslationArea
          translatorId={translatorId}
          translatorName={translatorName}
          formatHint={formatHint}
        />
      )}
    </div>
  );
}
