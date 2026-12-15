import { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import TranslatorJsonLd from '../../components/seo/TranslatorJsonLd';
import TranslatorCard from '../../components/TranslatorCard';
import MarkdownRenderer from '../../components/MarkdownRenderer';
import LazyCommentSection from '../../components/LazyCommentSection';
import AdSlot from '../../components/ads/AdSlot';
import DesktopLeftAdRail from '../../components/ads/DesktopLeftAdRail';
import { AD_CONFIG } from '../../lib/adConfig';
import { listTranslatorsTemp, getTranslatorByIdTemp } from '../../lib/translatorTempSource';
import { TranslatorI18nProvider } from '../../components/translator/TranslatorI18nProvider';
import TranslatorLocaleSwitcher from '../../components/translator/TranslatorLocaleSwitcher';
import TranslatorInteractiveShell from '../../components/translator/TranslatorInteractiveShell';
import ProSidebarCta from '../../components/translator/ProSidebarCta';
import { getMessageFromDictionary, getTranslatorMessages } from '../../lib/translatorI18n';
import { getLocalizedTranslator } from '../../lib/translatorContent';
import hyperEnabledIds from '../../data/hypertranslator_enabled.json';
import {
  buildTranslatorUrl,
  DEFAULT_TRANSLATOR_LOCALE,
  getAllLocalizedTranslatorParams,
  getTranslatorLocales,
  isLocaleEnabledForTranslator,
  normalizeTranslatorLocale,
  TranslatorLocale,
} from '../../lib/translatorLocalesServer';
import { SITE_NAME, SITE_URL } from '../../lib/siteConfig';
import type { Translator } from '../../types';

const STOP_WORDS = new Set([
  'translator',
  'translate',
  'translation',
  'ai',
  'free',
  'online',
  'tool',
  'text',
  'converter',
  'generator',
  'to',
  'and',
  'the',
  'for',
  'of',
  'in',
  'with',
  'a',
  'an',
]);

function tokenizeTranslator(item: Translator): Set<string> {
  const raw = `${item.id} ${item.name} ${item.shortDescription || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ');
  const tokens = new Set<string>();
  for (const part of raw.split(/[\s-]+/)) {
    if (part.length >= 2 && !STOP_WORDS.has(part)) {
      tokens.add(part);
    }
  }
  return tokens;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function selectRelatedTranslators(
  current: Translator,
  all: Translator[],
  limit = 6
): Translator[] {
  const targetTokens = tokenizeTranslator(current);

  const scored = all
    .filter((t) => t.id !== current.id)
    .map((candidate) => {
      const candTokens = tokenizeTranslator(candidate);
      let overlap = 0;
      for (const tok of candTokens) {
        if (targetTokens.has(tok)) overlap += 1;
      }
      const tieBreaker = stableHash(`${current.id}:${candidate.id}`);
      return { candidate, overlap, tieBreaker };
    });

  scored.sort((a, b) => {
    if (b.overlap !== a.overlap) return b.overlap - a.overlap;
    return a.tieBreaker - b.tieBreaker;
  });

  return scored.slice(0, limit).map((s) => s.candidate);
}

const localeMap: Record<TranslatorLocale, string> = {
  en: 'en_US',
  es: 'es_ES',
  'zh-tw': 'zh_TW',
  de: 'de_DE',
  fr: 'fr_FR',
  it: 'it_IT',
  pt: 'pt_PT',
  ja: 'ja_JP',
  ko: 'ko_KR',
};

function tServer(messages: Record<string, any>, key: string): string {
  const value = getMessageFromDictionary(messages, key);
  return typeof value === 'string' ? value : key;
}

export async function renderTranslatorPage(translatorId: string, locale: TranslatorLocale) {
  const temp = await getTranslatorByIdTemp(translatorId, locale);
  const translator = temp;

  if (!translator) {
    notFound();
  }

  if (!isLocaleEnabledForTranslator(translatorId, locale)) {
    redirect(buildTranslatorUrl(translatorId, DEFAULT_TRANSLATOR_LOCALE));
  }

  const { translator: localizedTranslator } = getLocalizedTranslator(translator, locale);
  const messages = await getTranslatorMessages(locale);

  const allTranslators = await listTranslatorsTemp();
  const otherTranslators = selectRelatedTranslators(translator, allTranslators, 6);

  const availableLocales = getTranslatorLocales(translatorId);
  const otherEnabledInLocaleIds = otherTranslators
    .filter((t) => isLocaleEnabledForTranslator(t.id, locale))
    .map((t) => t.id);

  const formatHint =
    localizedTranslator.id === 'ai-pdf-translator'
      ? 'pdf'
      : localizedTranslator.id === 'ai-markdown-translator'
        ? 'md'
        : localizedTranslator.id === 'ai-txt-translator'
          ? 'txt'
          : undefined;

  const hasHyper = Boolean(hyperEnabledIds?.includes(localizedTranslator.id));

  return (
    <TranslatorI18nProvider locale={locale} messages={messages}>
      <TranslatorJsonLd
        translator={localizedTranslator}
        locale={locale}
        path={buildTranslatorUrl(translatorId, locale)}
      />
      <div className="bg-gray-50 pb-16">
        <div className="max-w-7xl 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-12">
          <div className="flex flex-col xl:flex-row gap-6 items-start">
            <DesktopLeftAdRail />
            <div className="w-full xl:flex-1 min-w-0">
              <Link
                href="/"
                className="inline-flex items-center text-sm text-slate-500 hover:text-slate-800 transition-colors mb-2.5"
              >
                <ArrowLeft size={16} className="mr-1.5" />
                {tServer(messages, 'common.backToHome')}
              </Link>

              <div className="flex items-start justify-between gap-4 mb-1.5">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 min-w-0 flex-1 break-words tracking-tight">
                  {localizedTranslator.name}
                </h1>
                <div className="shrink-0 pt-0.5 sm:pt-1">
                  <TranslatorLocaleSwitcher
                    translatorId={localizedTranslator.id}
                    availableLocales={availableLocales}
                  />
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed mb-5">
                {localizedTranslator.shortDescription}
              </p>

              <TranslatorInteractiveShell
                translatorId={localizedTranslator.id}
                translatorName={localizedTranslator.name}
                seoTitle={localizedTranslator.seoTitle}
                hasHyper={hasHyper}
                formatHint={formatHint}
              />

              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL}
                format="auto"
                minHeight={100}
                minHeightClassName="min-h-[250px] sm:min-h-[100px]"
                className="mt-3 mb-5 sm:mt-4 sm:mb-6"
              />

              <div className="mt-6 sm:mt-8">
                <LazyCommentSection />
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mt-6 text-sm text-yellow-800">
                <p>{tServer(messages, 'translatorPage.entertainmentNotice')}</p>
              </div>

              <section className="mt-16 sm:mt-20">
                <div className="max-w-4xl mx-auto">
                  <h2 className="text-xl font-medium text-gray-600 mb-6 tracking-wide">
                    {tServer(messages, 'translatorPage.aboutHeading')}
                  </h2>
                  <MarkdownRenderer content={localizedTranslator.description} />
                </div>
              </section>

              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_IN_CONTENT}
                format="auto"
                minHeight={120}
                className="mt-12"
              />

              <section className="mt-16">
                <h2 className="text-2xl font-bold text-gray-900 mb-8">
                  {tServer(messages, 'translatorPage.otherHeading')}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {otherTranslators.map((item) => {
                    const targetLocale = otherEnabledInLocaleIds.includes(item.id)
                      ? locale
                      : DEFAULT_TRANSLATOR_LOCALE;
                    return (
                      <TranslatorCard
                        key={item.id}
                        translator={item}
                        locale={targetLocale}
                        ctaLabel={tServer(messages, 'translatorCard.cta')}
                      />
                    );
                  })}
                </div>
              </section>
            </div>

            <aside className="hidden xl:block w-full xl:w-[310px] shrink-0 xl:sticky xl:top-20">
              <ProSidebarCta />
              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR}
                format="vertical"
                minHeight={600}
                responsive={false}
              />
            </aside>
          </div>
        </div>
      </div>
    </TranslatorI18nProvider>
  );
}

function buildAlternates(translatorId: string) {
  const locales = getTranslatorLocales(translatorId);
  const languages: Record<string, string> = {};

  locales.forEach((locale) => {
    const key = locale === 'zh-tw' ? 'zh-TW' : locale;
    languages[key] = `${SITE_URL}${buildTranslatorUrl(translatorId, locale)}`;
  });

  languages['x-default'] = `${SITE_URL}${buildTranslatorUrl(translatorId, DEFAULT_TRANSLATOR_LOCALE)}`;
  return languages;
}

export async function buildTranslatorMetadata(
  translatorId: string,
  locale: TranslatorLocale,
  path: string
): Promise<Metadata> {
  const temp = await getTranslatorByIdTemp(translatorId, locale);
  const translator = temp;

  if (!translator) {
    return {
      title: 'Translator Not Found - Translator Max',
      description: 'The translator you are looking for could not be found.',
    };
  }

  const { translator: localizedTranslator } = getLocalizedTranslator(translator, locale);

  const seoTitle = localizedTranslator.seoTitle;
  const title = seoTitle
    ? seoTitle.includes('|')
      ? seoTitle
      : `${seoTitle} | Free & AI-Powered`
    : `${localizedTranslator.name} | Free & AI-Powered`;
  const description = localizedTranslator.seoDescription || localizedTranslator.shortDescription;
  const url = `${SITE_URL}${path}`;
  const canonical = `${SITE_URL}${path}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      siteName: SITE_NAME,
      locale: localeMap[locale],
    },
    twitter: {
      title,
      description,
      card: 'summary_large_image',
    },
    alternates: {
      canonical,
      languages: buildAlternates(translatorId),
    },
  };
}

export function getLocalizedStaticParams() {
  const params = getAllLocalizedTranslatorParams();
  return params.map((item) => ({
    locale: item.locale,
    id: item.id,
  }));
}

export { normalizeTranslatorLocale };
