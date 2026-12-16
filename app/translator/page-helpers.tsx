import { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeftRight, ChevronRight } from 'lucide-react';
import TranslatorJsonLd from '../../components/seo/TranslatorJsonLd';
import TranslatorCard from '../../components/TranslatorCard';
import MarkdownRenderer from '../../components/MarkdownRenderer';
import LazyCommentSection from '../../components/LazyCommentSection';
import AdSlot from '../../components/ads/AdSlot';
import { AD_CONFIG, AD_SIZES } from '../../lib/adConfig';
import { listTranslatorsTemp, getTranslatorByIdTemp } from '../../lib/translatorTempSource';
import { TranslatorI18nProvider } from '../../components/translator/TranslatorI18nProvider';
import TranslatorLocaleSwitcher from '../../components/translator/TranslatorLocaleSwitcher';
import TranslatorInteractiveShell from '../../components/translator/TranslatorInteractiveShell';
import PopularPhrasesSection from '../../components/translator/PopularPhrasesSection';
import ProSidebarCta from '../../components/translator/ProSidebarCta';
import { getMessageFromDictionary, getTranslatorMessages } from '../../lib/translatorI18n';
import { getLocalizedTranslator } from '../../lib/translatorContent';
import {
  classifyTranslator,
  getTranslatorExperience,
  type TranslatorExperienceProfile,
} from '../../lib/translatorExperience';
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
  limit = 6,
  reverseSlug?: string
): Translator[] {
  const currentCategory = classifyTranslator(
    current.id,
    current.name,
    current.shortDescription
  );
  const targetTokens = tokenizeTranslator(current);

  const reverseCandidate = reverseSlug
    ? all.find((t) => t.id === reverseSlug && t.id !== current.id)
    : undefined;

  const scored = all
    .filter((t) => t.id !== current.id && t.id !== reverseCandidate?.id)
    .map((candidate) => {
      const candTokens = tokenizeTranslator(candidate);
      let overlap = 0;
      for (const tok of candTokens) {
        if (targetTokens.has(tok)) overlap += 1;
      }
      const candCategory = classifyTranslator(
        candidate.id,
        candidate.name,
        candidate.shortDescription
      );
      const sameCategoryBoost =
        currentCategory !== 'general' && candCategory === currentCategory ? 3 : 0;
      const score = overlap + sameCategoryBoost;
      const tieBreaker = stableHash(`${current.id}:${candidate.id}`);
      return { candidate, score, overlap, tieBreaker };
    });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.overlap !== a.overlap) return b.overlap - a.overlap;
    return a.tieBreaker - b.tieBreaker;
  });

  const rest = scored.slice(0, reverseCandidate ? limit - 1 : limit).map((s) => s.candidate);
  return reverseCandidate ? [reverseCandidate, ...rest] : rest;
}

const CTR_TUNED_SEO_OVERRIDE_IDS = new Set([
  'arabic-numbers-translator',
  'bicol-to-tagalog-translator',
  'hokkien-translator',
]);

function resolveTranslatorSeo(
  localizedTranslator: Translator,
  experience: TranslatorExperienceProfile,
  locale: TranslatorLocale
): { title: string; description: string } {
  if (
    locale === 'en' &&
    experience.seoOverride &&
    (!localizedTranslator.seoTitle || CTR_TUNED_SEO_OVERRIDE_IDS.has(localizedTranslator.id))
  ) {
    return {
      title: experience.seoOverride.title,
      description: experience.seoOverride.description,
    };
  }

  const seoTitle = localizedTranslator.seoTitle;
  const title = seoTitle
    ? seoTitle.includes('|') || seoTitle.includes('—')
      ? seoTitle
      : `${seoTitle} | Free & AI-Powered`
    : `${localizedTranslator.name} | Free & AI-Powered`;
  const description = localizedTranslator.seoDescription || localizedTranslator.shortDescription;

  return { title, description };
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

  const experience = getTranslatorExperience(
    localizedTranslator.id,
    localizedTranslator.name,
    localizedTranslator.shortDescription
  );
  const { title: resolvedSeoTitle } = resolveTranslatorSeo(
    localizedTranslator,
    experience,
    locale
  );
  const path = buildTranslatorUrl(translatorId, locale);
  const ogImage = `${SITE_URL}/api/og/translator?id=${encodeURIComponent(translatorId)}&locale=${locale}`;

  const allTranslators = await listTranslatorsTemp();
  const reverseTranslator = experience.reverseSlug
    ? allTranslators.find((t) => t.id === experience.reverseSlug && t.id !== localizedTranslator.id)
    : undefined;
  const otherTranslators = selectRelatedTranslators(
    translator,
    allTranslators,
    6,
    experience.reverseSlug
  );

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
        path={path}
        category={experience.category}
        ogImageUrl={ogImage}
        samplePairs={experience.samplePairs}
      />
      <div className="bg-gray-50 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-12">
          <div className="flex flex-col xl:flex-row gap-6 items-start">
            <div className="w-full xl:flex-1 min-w-0">
              <nav aria-label="Breadcrumb" className="mb-3">
                <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
                  <li>
                    <Link href="/" className="hover:text-slate-900 transition-colors">
                      Home
                    </Link>
                  </li>
                  <li aria-hidden="true">
                    <ChevronRight size={14} className="text-slate-400" />
                  </li>
                  <li>
                    <Link href="/translators" className="hover:text-slate-900 transition-colors">
                      All Translators
                    </Link>
                  </li>
                  {experience.category.id !== 'general' && (
                    <>
                      <li aria-hidden="true">
                        <ChevronRight size={14} className="text-slate-400" />
                      </li>
                      <li>
                        <Link
                          href={`/translators/category/${experience.category.slug}`}
                          className="hover:text-slate-900 transition-colors"
                        >
                          {experience.category.shortLabel}
                        </Link>
                      </li>
                    </>
                  )}
                  <li aria-hidden="true">
                    <ChevronRight size={14} className="text-slate-400" />
                  </li>
                  <li
                    aria-current="page"
                    className="font-medium text-slate-800 truncate max-w-[180px] sm:max-w-xs md:max-w-md"
                  >
                    {localizedTranslator.name}
                  </li>
                </ol>
              </nav>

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

              <p className="text-sm text-slate-600 leading-relaxed mb-3">
                {localizedTranslator.shortDescription}
              </p>

              {(experience.category.id !== 'general' || reverseTranslator) && (
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  {experience.category.id !== 'general' && (
                    <Link
                      href={`/translators/category/${experience.category.slug}`}
                      className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
                    >
                      {experience.category.label}
                    </Link>
                  )}
                  {reverseTranslator && (
                    <Link
                      href={buildTranslatorUrl(
                        reverseTranslator.id,
                        isLocaleEnabledForTranslator(reverseTranslator.id, locale)
                          ? locale
                          : DEFAULT_TRANSLATOR_LOCALE
                      )}
                      className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      <ArrowLeftRight size={12} />
                      <span>{reverseTranslator.name}</span>
                    </Link>
                  )}
                </div>
              )}

              <TranslatorInteractiveShell
                translatorId={localizedTranslator.id}
                translatorName={localizedTranslator.name}
                seoTitle={resolvedSeoTitle}
                hasHyper={hasHyper}
                formatHint={formatHint}
              />

              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL}
                sizes={AD_SIZES.BANNER}
                className="mt-5 mb-2 sm:mt-6 sm:mb-2"
              />

              <PopularPhrasesSection
                translatorName={localizedTranslator.name}
                sourceLabel={experience.sourceLabel}
                targetLabel={experience.targetLabel}
                samplePairs={experience.samplePairs}
              />

              <section className="mt-10 sm:mt-12">
                <div className="max-w-4xl mx-auto">
                  <h2 className="text-xl font-medium text-gray-600 mb-6 tracking-wide">
                    {tServer(messages, 'translatorPage.aboutHeading')}
                  </h2>
                  <MarkdownRenderer content={localizedTranslator.description} />
                </div>
              </section>

              {experience.isEntertainment && (
                <div className="bg-slate-100/80 border border-slate-200 rounded-xl p-3.5 mt-6 text-xs text-slate-600">
                  <p>{tServer(messages, 'translatorPage.entertainmentNotice')}</p>
                </div>
              )}

              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_IN_CONTENT}
                sizes={AD_SIZES.BANNER}
                className="mt-10"
              />

              <section className="mt-16">
                <div className="flex flex-wrap items-baseline justify-between gap-3 mb-8">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {tServer(messages, 'translatorPage.otherHeading')}
                  </h2>
                  {experience.category.id !== 'general' && (
                    <Link
                      href={`/translators/category/${experience.category.slug}`}
                      className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
                    >
                      Browse all {experience.category.shortLabel} →
                    </Link>
                  )}
                </div>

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

              <div className="mt-12">
                <LazyCommentSection />
              </div>
            </div>

            <aside className="hidden xl:block w-full xl:w-[314px] shrink-0 xl:sticky xl:top-20">
              <ProSidebarCta />
              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR}
                sizes={AD_SIZES.RECTANGLE}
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

  const experience = getTranslatorExperience(
    localizedTranslator.id,
    localizedTranslator.name,
    localizedTranslator.shortDescription
  );
  const { title, description } = resolveTranslatorSeo(localizedTranslator, experience, locale);
  const url = `${SITE_URL}${path}`;
  const canonical = `${SITE_URL}${path}`;
  const ogImage = `${SITE_URL}/api/og/translator?id=${encodeURIComponent(translatorId)}&locale=${locale}`;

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
      images: [{ url: ogImage, width: 1200, height: 630, alt: localizedTranslator.name }],
    },
    twitter: {
      title,
      description,
      card: 'summary_large_image',
      images: [ogImage],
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
