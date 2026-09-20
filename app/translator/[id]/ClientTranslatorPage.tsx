'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import TranslationArea from '../../../components/TranslationArea';
import HyperTranslator from '../../../components/hyper/HyperTranslator';
import hyperEnabledIds from '../../../data/hypertranslator_enabled.json';
import TranslatorCard from '../../../components/TranslatorCard';
import CommentSection from '../../../components/CommentSection';
import MarkdownRenderer from '../../../components/MarkdownRenderer';
import AdSlot from "@/components/ads/AdSlot";
import { AD_CONFIG } from "@/lib/adConfig";
import ProductRecommendation from '../../../components/ProductRecommendation';
import AdBlockDetector from '../../../components/AdBlockDetector';
import { Translator } from '../../../types';
import { useTranslatorI18n } from '../../../components/translator/TranslatorI18nProvider';
import TranslatorLocaleSwitcher from '../../../components/translator/TranslatorLocaleSwitcher';
import { DEFAULT_TRANSLATOR_LOCALE, TranslatorLocale } from '../../../lib/translatorLocalesCore';

interface ClientTranslatorPageProps {
  translator: Translator;
  otherTranslators: Translator[];
  availableLocales: TranslatorLocale[];
  otherEnabledInLocaleIds: string[];
}

export default function ClientTranslatorPage({ translator, otherTranslators, availableLocales, otherEnabledInLocaleIds }: ClientTranslatorPageProps) {
  const { t, locale } = useTranslatorI18n();
  // Allowlist of translator pages to show HyperTranslator on (array of translator IDs)
  // Maintained in data/hypertranslator_enabled.json

  useEffect(() => {
    document.title = `${translator.name} | ${t('common.siteName')}`;
    const lang = locale === 'zh-tw' ? 'zh-TW' : locale;
    document.documentElement.lang = lang;
    
    return () => {
      document.title = t('common.siteName');
      document.documentElement.lang = 'en';
    };
  }, [translator.name, t, locale]);

  return (
    <div className="bg-gray-50 pb-16">
      <section className="bg-white py-4 sm:py-5 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-3">
            <Link
              href="/"
              className="inline-flex items-center text-sm text-slate-500 hover:text-slate-800 transition-colors"
            >
              <ArrowLeft size={16} className="mr-2" />
              {t('common.backToHome')}
            </Link>
            <TranslatorLocaleSwitcher translatorId={translator.id} availableLocales={availableLocales} />
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1">{translator.name}</h1>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">{translator.shortDescription}</p>
        </div>
      </section>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="flex-1 min-w-0 max-w-4xl">
            {/* Conditionally insert HyperTranslator above the translation area */}
            {hyperEnabledIds?.includes(translator.id) && (
              <div className="mb-8">
                <HyperTranslator locale={locale} />
              </div>
            )}
            <TranslationArea translatorId={translator.id} enableCommentNudge />
            
            {/* ProductRecommendation temporarily disabled to improve user experience 
                and reduce advertising clutter. Can be manually re-enabled in the future if needed. */}
            {/* <ProductRecommendation /> */}
            
            <div className="mt-6 sm:mt-8">
              <CommentSection />
            </div>

            <AdSlot slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL} minHeight={100} className="my-10 lg:hidden" />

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

          <aside className="hidden lg:block w-full lg:w-[320px] shrink-0 lg:sticky lg:top-24">
            <AdSlot 
              slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR} 
              format="vertical" 
              minHeight={600} 
            />
          </aside>
        </div>
      </div>
      <AdBlockDetector />
    </div>
  );
} 
