import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ClientTranslatorPage from './[id]/ClientTranslatorPage';
import { getTranslatorById, featuredTranslators } from '../../data/translators';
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

const SITE_URL = 'https://translatormax.com';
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
  const translator = temp ?? getTranslatorById(translatorId);

  if (!translator) {
    notFound();
  }

  if (!isLocaleEnabledForTranslator(translatorId, locale)) {
    redirect(buildTranslatorUrl(translatorId, DEFAULT_TRANSLATOR_LOCALE));
  }

  const { translator: localizedTranslator } = getLocalizedTranslator(translator, locale);

  const messages = await getTranslatorMessages(locale);

  const otherTranslators = featuredTranslators
    .filter((t) => t.id !== translator.id)
    .sort(() => 0.5 - Math.random())
    .slice(0, 3);

  const availableLocales = getTranslatorLocales(translatorId);
  const otherEnabledInLocaleIds = otherTranslators
    .filter((t) => isLocaleEnabledForTranslator(t.id, locale))
    .map((t) => t.id);

  return (
    <TranslatorI18nProvider locale={locale} messages={messages}>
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
    languages[key] = buildTranslatorUrl(translatorId, locale);
  });

  return languages;
}

export async function buildTranslatorMetadata(translatorId: string, locale: TranslatorLocale, path: string): Promise<Metadata> {
  // Prefer temp-based localized source so meta.description comes from the locale JSON
  const temp = await getTranslatorByIdTemp(translatorId, locale);
  const translator = temp ?? getTranslatorById(translatorId);

  if (!translator) {
    return {
      title: 'Translator Not Found - Translator Max',
      description: 'The translator you are looking for could not be found.',
    };
  }

  const { translator: localizedTranslator } = getLocalizedTranslator(translator, locale);

  const title = `${localizedTranslator.name} | Free & AI-Powered`;
  const description = localizedTranslator.shortDescription;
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
      siteName: 'Translator Max',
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
