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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 lg:pt-4 pb-12">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="flex-1 min-w-0 max-w-4xl">
            <div className="flex items-start justify-between gap-4 mb-1.5 lg:mb-1">
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 min-w-0 flex-1 break-words tracking-tight">
                {translator.name}
              </h1>
              <div className="shrink-0 pt-0.5 sm:pt-1">
                <TranslatorLocaleSwitcher translatorId={translator.id} availableLocales={availableLocales} />
              </div>
            </div>

            <div className="mb-6 lg:mb-3">
              <p
                ref={descRef}
                className={`text-sm text-slate-600 leading-relaxed ${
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

            {/* Conditionally insert HyperTranslator above the translation area */}
            {hyperEnabledIds?.includes(translator.id) && (
              <div className="mb-8">
                <HyperTranslator locale={locale} />
              </div>
            )}
            <TranslationArea translatorId={translator.id} />

            <div className="mb-6">
              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL}
                format="horizontal"
                minHeight={90}
                className="hidden lg:block w-full"
              />
            </div>
            
            {/* ProductRecommendation temporarily disabled to improve user experience 
                and reduce advertising clutter. Can be manually re-enabled in the future if needed. */}
            {/* <ProductRecommendation /> */}
            
            <div className="mt-6 sm:mt-8">
              <CommentSection />
            </div>

            <AdSlot slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL} minHeight={250} className="my-10 lg:hidden" />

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
            {!isPro && (
              <div className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                <h3 className="text-sm font-semibold text-indigo-950">
                  {t('proCta.sidebarTitle')}
                </h3>
                <p className="mt-1.5 text-xs text-indigo-900/80 leading-relaxed">
                  {t('proCta.sidebarBody')}
                </p>
                <button
                  type="button"
                  onClick={handleSidebarCtaClick}
                  className="mt-3.5 inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 active:scale-[0.99] transition-all"
                >
                  {t('proCta.upgrade')}
                </button>
              </div>
            )}
            <AdSlot 
              slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR} 
              format="rectangle" 
              minHeight={250} 
              responsive={false}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
