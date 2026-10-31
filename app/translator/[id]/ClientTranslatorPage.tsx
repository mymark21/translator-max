'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ChevronDown, ChevronUp } from 'lucide-react';
import TranslationArea from '../../../components/TranslationArea';
import HyperTranslator from '../../../components/hyper/HyperTranslator';
import hyperEnabledIds from '../../../data/hypertranslator_enabled.json';
import TranslatorCard from '../../../components/TranslatorCard';
import MarkdownRenderer from '../../../components/MarkdownRenderer';
import AdSlot from "@/components/ads/AdSlot";
import MobileTopAd from "@/components/ads/MobileTopAd";
import DesktopAdRail from '@/components/ads/DesktopAdRail';
import { AD_CONFIG } from "@/lib/adConfig";
import ProductRecommendation from '../../../components/ProductRecommendation';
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
  const [descExpanded, setDescExpanded] = useState(false);
  const [descOverflowing, setDescOverflowing] = useState(false);
  const descRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const el = descRef.current;
    if (!el) return;

    setDescExpanded(false);

    const checkOverflow = () => {
      const target = descRef.current;
      if (target) {
        setDescOverflowing(target.scrollHeight > target.clientHeight);
      }
    };

    checkOverflow();
    const rafId = requestAnimationFrame(checkOverflow);

    const handleResize = () => {
      const target = descRef.current;
      if (target && target.classList.contains('line-clamp-2')) {
        setDescOverflowing(target.scrollHeight > target.clientHeight);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [translator.shortDescription]);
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
      <div className="page-container pt-1 sm:pt-8 lg:pt-3 pb-12 lg:px-3 min-[1440px]:max-w-[1836px]">
        <div className="flex flex-col lg:flex-row lg:items-stretch gap-8 lg:gap-4">
          <DesktopAdRail side="left" />
          <div className="w-full flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4 mb-0.5 sm:mb-1.5 lg:mb-0.5">
              <h1 className="text-lg sm:text-2xl md:text-3xl lg:text-2xl xl:text-3xl font-bold text-slate-900 min-w-0 flex-1 break-words tracking-tight leading-tight">
                {translator.name}
              </h1>
              <div className="shrink-0 pt-0.5 sm:pt-1">
                <TranslatorLocaleSwitcher translatorId={translator.id} availableLocales={availableLocales} />
              </div>
            </div>

            <div className="mb-1 sm:mb-6 lg:mb-1">
              <p
                ref={descRef}
                className={`text-[13px] sm:text-sm text-slate-600 leading-snug lg:leading-snug ${
                  descExpanded ? 'line-clamp-none' : 'line-clamp-2'
                }`}
              >
                {translator.shortDescription}
                {descOverflowing && (
                  <button
                    type="button"
                    onClick={() => setDescExpanded((prev) => !prev)}
                    className="ml-1 inline-flex items-center gap-0.5 align-middle text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    <span>{descExpanded ? 'Less' : 'More'}</span>
                    {descExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                )}
              </p>
            </div>

            <MobileTopAd />

            {/* Conditionally insert HyperTranslator above the translation area */}
            {hyperEnabledIds?.includes(translator.id) && (
              <div className="mb-8">
                <HyperTranslator locale={locale} />
              </div>
            )}
            <TranslationArea translatorId={translator.id} />

            {/* ProductRecommendation temporarily disabled to improve user experience
                and reduce advertising clutter. Can be manually re-enabled in the future if needed. */}
            {/* <ProductRecommendation /> */}

            <div className="my-3 lg:my-1">
              <AdSlot slot={AD_CONFIG.SLOTS.TRANSLATOR_BETWEEN_TOOL_COMMENTS} format="horizontal" minHeight={90} fixedHeight={90} className="w-full" />
            </div>
            
            <div className="mt-6 sm:mt-8">
              <CommentSection />
            </div>

            <AdSlot slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL} minHeight={250} fixedHeight={250} className="my-10 lg:hidden" />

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

          <DesktopAdRail />
        </div>
      </div>
    </div>
  );
}
