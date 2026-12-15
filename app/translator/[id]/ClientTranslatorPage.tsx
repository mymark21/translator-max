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
import AdSlot from "@/components/ads/AdSlot";
import { AD_CONFIG } from "@/lib/adConfig";
import ProductRecommendation from '../../../components/ProductRecommendation';
import { Translator } from '../../../types';
import { useTranslatorI18n } from '../../../components/translator/TranslatorI18nProvider';
import TranslatorLocaleSwitcher from '../../../components/translator/TranslatorLocaleSwitcher';
import { DEFAULT_TRANSLATOR_LOCALE, TranslatorLocale } from '../../../lib/translatorLocalesCore';
import { useSubscription } from '../../../contexts/SubscriptionContext';
import { track } from '../../../utils/analytics';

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
  const { isPro, openPricingModal } = useSubscription();

  const formatHint =
    translator.id === 'ai-pdf-translator' ? 'pdf'
    : translator.id === 'ai-markdown-translator' ? 'md'
    : translator.id === 'ai-txt-translator' ? 'txt'
    : undefined;

  const hasHyper = Boolean(hyperEnabledIds?.includes(translator.id));
  const [activeMode, setActiveMode] = useState<'hyper' | 'standard'>('hyper');

  useEffect(() => {
    if (!isPro) {
      track('pro_cta_view', { placement: 'translator_sidebar' });
    }
  }, [isPro]);

  const handleSidebarCtaClick = () => {
    track('pro_cta_click', { placement: 'translator_sidebar' });
    openPricingModal();
  };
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

  return (
    <div className="bg-gray-50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-12">
        <div className="flex flex-col xl:flex-row gap-8 items-start">
          <div className="w-full xl:flex-1 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center text-sm text-slate-500 hover:text-slate-800 transition-colors mb-2.5"
            >
              <ArrowLeft size={16} className="mr-1.5" />
              {t('common.backToHome')}
            </Link>

            <div className="flex items-start justify-between gap-4 mb-1.5">
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 min-w-0 flex-1 break-words tracking-tight">
                {translator.name}
              </h1>
              <div className="shrink-0 pt-0.5 sm:pt-1">
                <TranslatorLocaleSwitcher translatorId={translator.id} availableLocales={availableLocales} />
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-5">{translator.shortDescription}</p>

            {/* On non-Hyper pages keep the top desktop banner; on Hyper pages move it
                below the tool so the primary interactive workspace sits above the fold. */}
            {!hasHyper && (
              <div className="mb-6 hidden xl:block">
                <AdSlot
                  slot={AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL}
                  format="horizontal"
                  minHeight={90}
                  className="w-full"
                />
              </div>
            )}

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
                    translatorId={translator.id}
                    translatorName={translator.name}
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
            ) : (
              <TranslationArea
                translatorId={translator.id}
                translatorName={translator.name}
                formatHint={formatHint}
              />
            )}
            
            {/* ProductRecommendation temporarily disabled to improve user experience 
                and reduce advertising clutter. Can be manually re-enabled in the future if needed. */}
            {/* <ProductRecommendation /> */}
            
            <div className="mt-6 sm:mt-8">
              <CommentSection />
            </div>

            <AdSlot slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL} minHeight={100} className="my-10 xl:hidden" />
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mt-6 text-sm text-yellow-800">
              <p>{t('translatorPage.entertainmentNotice')}</p>
            </div>
            
            <section className="mt-16 sm:mt-20">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-xl font-medium text-gray-600 mb-6 tracking-wide">{t('translatorPage.aboutHeading')}</h2>
                <MarkdownRenderer content={translator.description} />
              </div>
            </section>
            
            <section className="mt-16">
              <h2 className="text-2xl font-bold text-gray-900 mb-8">{t('translatorPage.otherHeading')}</h2>
              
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

          <aside className="hidden xl:block w-full xl:w-[320px] shrink-0 xl:sticky xl:top-24">
            {!isPro && (
              <div className="mb-4 rounded-xl border border-gold-200 bg-gold-50/60 p-4">
                <h3 className="text-sm font-semibold text-gold-900">
                  {t('proCta.sidebarTitle')}
                </h3>
                <p className="mt-1.5 text-xs text-gold-800/80 leading-relaxed">
                  {t('proCta.sidebarBody')}
                </p>
                <button
                  type="button"
                  onClick={handleSidebarCtaClick}
                  className="pro-gold-cta mt-3.5 inline-flex w-full items-center justify-center rounded-lg px-3 py-2 text-xs font-semibold transition-all active:scale-[0.99]"
                >
                  {t('proCta.upgrade')}
                </button>
              </div>
            )}
            <AdSlot 
              slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR} 
              format="vertical" 
              minHeight={600} 
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
