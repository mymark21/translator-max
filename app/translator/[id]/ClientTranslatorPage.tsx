'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowLeft, Sparkles, Languages } from 'lucide-react';
import TranslationArea from '../../../components/TranslationArea';
import HyperTranslator from '../../../components/hyper/HyperTranslator';
import hyperEnabledIds from '../../../data/hypertranslator_enabled.json';
import TranslatorCard from '../../../components/TranslatorCard';
import MarkdownRenderer from '../../../components/MarkdownRenderer';
import { AD_CONFIG, AD_SIZES } from "@/lib/adConfig";
import ToolPageLayout from '../../../components/layout/ToolPageLayout';
import { Translator } from '../../../types';
import { useTranslatorI18n } from '../../../components/translator/TranslatorI18nProvider';
import TranslatorLocaleSwitcher from '../../../components/translator/TranslatorLocaleSwitcher';
import { DEFAULT_TRANSLATOR_LOCALE, TranslatorLocale } from '../../../lib/translatorLocalesCore';

// INP: the comment thread is below the fold and only needed after the user
// scrolls/engages. Load it lazily on the client so it never blocks first
// interaction. `ssr: false` keeps the thread out of the initial HTML payload.
const CommentSection = dynamic(() => import('../../../components/CommentSection'), {
  ssr: false,
});

interface ClientTranslatorPageProps {
  translator: Translator;
  otherTranslators: Translator[];
  availableLocales: TranslatorLocale[];
  otherEnabledInLocaleIds: string[];
}

export default function ClientTranslatorPage({ translator, otherTranslators, availableLocales, otherEnabledInLocaleIds }: ClientTranslatorPageProps) {
  const { t, locale } = useTranslatorI18n();

  const formatHint =
    translator.id === 'ai-pdf-translator' ? 'pdf'
    : translator.id === 'ai-markdown-translator' ? 'md'
    : translator.id === 'ai-txt-translator' ? 'txt'
    : undefined;

  const hasHyper = Boolean(hyperEnabledIds?.includes(translator.id));
  const [activeMode, setActiveMode] = useState<'hyper' | 'standard'>('hyper');

  // Allowlist of translator pages to show HyperTranslator on (array of translator IDs)
  // Maintained in data/hypertranslator_enabled.json

  useEffect(() => {
    // SEO Title 与可见 H1（translator.name）解耦：
    // 有 seoTitle 时与 SSR 保持完全一致（含 '|' 判断 + 同一后缀），避免客户端二次覆盖；
    // 无 seoTitle 时保持历史行为。
    const seoTitle = translator.seoTitle;
    document.title = seoTitle
      ? (seoTitle.includes('|') ? seoTitle : `${seoTitle} | Free & AI-Powered`)
      : `${translator.name} | ${t('common.siteName')}`;
    const lang = locale === 'zh-tw' ? 'zh-TW' : locale;
    document.documentElement.lang = lang;

    return () => {
      document.title = t('common.siteName');
      document.documentElement.lang = 'en';
    };
  }, [translator.name, translator.seoTitle, t, locale]);

  const header = (
    <>
      <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
        <Link
          href="/"
          className="inline-flex items-center text-xs sm:text-sm text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft size={16} className="mr-1.5" />
          {t('common.backToHome')}
        </Link>
        <TranslatorLocaleSwitcher translatorId={translator.id} availableLocales={availableLocales} />
      </div>

      <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight leading-snug break-words mb-1.5">
        {translator.name}
      </h1>

      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2 sm:line-clamp-none">
        {translator.shortDescription}
      </p>
    </>
  );

  const belowFold = (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div>
        <CommentSection />
      </div>

      <div className="bg-slate-100/80 border border-slate-200 rounded-xl p-3.5 mt-6 text-xs text-slate-600">
        <p>{t('translatorPage.entertainmentNotice')}</p>
      </div>

      <section className="mt-10 sm:mt-12">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl font-medium text-slate-600 mb-6 tracking-wide">{t('translatorPage.aboutHeading')}</h2>
          <MarkdownRenderer content={translator.description} />
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold text-slate-900 mb-8">{t('translatorPage.otherHeading')}</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {otherTranslators.map((item) => {
            const targetLocale = otherEnabledInLocaleIds.includes(item.id) ? locale : DEFAULT_TRANSLATOR_LOCALE;
            return (
              <TranslatorCard
                key={item.id}
                translator={item}
                locale={targetLocale}
                ctaLabel={t('translatorCard.cta')}
              />
            );
          })}
        </div>
      </section>
    </div>
  );

  return (
    <ToolPageLayout
      headerAlign="left"
      header={header}
      beforeToolAd={{
        slot: AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL,
        sizes: AD_SIZES.TOP_STRIP,
      }}
      belowFold={belowFold}
    >
      {hasHyper ? (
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
              translatorId={translator.id}
              translatorName={translator.name}
              formatHint={formatHint}
            />
          )}
        </div>
      ) : (
        <TranslationArea
          translatorId={translator.id}
          translatorName={translator.name}
          formatHint={formatHint}
        />
      )}
    </ToolPageLayout>
  );
}
