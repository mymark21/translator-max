'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Sparkles, Languages } from 'lucide-react';
import TranslationArea from '../TranslationArea';
import AdSlot from '../ads/AdSlot';
import { AD_CONFIG } from '@/lib/adConfig';
import { useTranslatorI18n } from './TranslatorI18nProvider';

const HyperTranslator = dynamic(() => import('../hyper/HyperTranslator'), {
  ssr: false,
  loading: () => (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
      Loading HyperTranslator...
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
      ? (seoTitle.includes('|') ? seoTitle : `${seoTitle} | Free & AI-Powered`)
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
      <>
        <TranslationArea
          translatorId={translatorId}
          translatorName={translatorName}
          formatHint={formatHint}
        />
        <div className="mt-6 hidden xl:block">
          <AdSlot
            slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL}
            format="horizontal"
            minHeight={100}
            className="w-full"
          />
        </div>
      </>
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
              ? 'bg-white text-indigo-700 shadow-xs'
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
              ? 'bg-white text-indigo-700 shadow-xs'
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

      <div className="mt-6 hidden xl:block">
        <AdSlot
          slot={AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL}
          format="horizontal"
          minHeight={90}
          className="w-full"
        />
      </div>
    </div>
  );
}
