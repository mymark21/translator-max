import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ClientTranslatorPage from './[id]/ClientTranslatorPage';
import TranslatorJsonLd from '../../components/seo/TranslatorJsonLd';
import { listTranslatorsTemp } from '../../lib/translatorTempSource';
import { TranslatorI18nProvider } from '../../components/translator/TranslatorI18nProvider';
import { getTranslatorMessages } from '../../lib/translatorI18n';
import { getLocalizedTranslator } from '../../lib/translatorContent';
import {
  buildTranslatorUrl,
  DEFAULT_TRANSLATOR_LOCALE,
  getAllLocalizedTranslatorParams,
  getTranslatorLocales,
  isLocaleEnabledForTranslator,
  normalizeTranslatorLocale,
  TranslatorLocale,
} from '../../lib/translatorLocalesServer';
import { APP_CONFIG } from '../../lib/config';
import { getTranslatorByIdTemp } from '../../lib/translatorTempSource';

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

export async function renderTranslatorPage(translatorId: string, locale: TranslatorLocale) {
  // Prefer temp-based source when available; fallback to static bundled data
  const temp = await getTranslatorByIdTemp(translatorId, locale);
  const translator = temp; // 以 temp 数据源为准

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

  return (
    <TranslatorI18nProvider locale={locale} messages={messages}>
      <TranslatorJsonLd
        translator={localizedTranslator}
        locale={locale}
        path={buildTranslatorUrl(translatorId, locale)}
      />
      <ClientTranslatorPage
        translator={localizedTranslator}
        otherTranslators={otherTranslators}
        availableLocales={availableLocales}
        otherEnabledInLocaleIds={otherEnabledInLocaleIds}
      />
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

export async function buildTranslatorMetadata(translatorId: string, locale: TranslatorLocale, path: string): Promise<Metadata> {
  // Prefer temp-based localized source so meta.description comes from the locale JSON
  const temp = await getTranslatorByIdTemp(translatorId, locale);
  const translator = temp;

  if (!translator) {
    return {
      title: 'Translator Not Found - Translator Max',
      description: 'The translator you are looking for could not be found.',
    };
  }

  const { translator: localizedTranslator } = getLocalizedTranslator(translator, locale);

  // SEO Title：优先取 seoTitle（与可见 H1/name 解耦）。
  // - seoTitle 已含 '|' → 原样使用（自带后缀）；
  // - seoTitle 不含 '|' → 追加 ' | Free & AI-Powered'；
  // - 无 seoTitle → 回退到 `${name} | Free & AI-Powered`（历史行为不变）。
  const seoTitle = localizedTranslator.seoTitle;
  const title = seoTitle
    ? (seoTitle.includes('|') ? seoTitle : `${seoTitle} | Free & AI-Powered`)
    : `${localizedTranslator.name} | Free & AI-Powered`;
  // Meta Description：优先取 seoDescription（与可见副标题 shortDescription 解耦）。
  const description = localizedTranslator.seoDescription || localizedTranslator.shortDescription;
  const url = `${SITE_URL}${path}`;
  // Canonical should point to the current locale-specific URL, not always default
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
