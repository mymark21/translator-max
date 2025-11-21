import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ClientTranslatorPage from './[id]/ClientTranslatorPage';
import { getTranslatorById, featuredTranslators } from '../../data/translators';
import { TranslatorI18nProvider } from '../../components/translator/TranslatorI18nProvider';
import { getTranslatorMessages } from '../../lib/translatorI18n';
import {
  buildTranslatorUrl,
  DEFAULT_TRANSLATOR_LOCALE,
  getAllLocalizedTranslatorParams,
  getTranslatorLocales,
  isLocaleEnabledForTranslator,
  normalizeTranslatorLocale,
  TranslatorLocale,
} from '../../lib/translatorLocales';

const SITE_URL = 'https://translatormax.com';
const localeMap: Record<TranslatorLocale, string> = {
  en: 'en_US',
  es: 'es_ES',
  'zh-tw': 'zh_TW',
};

export async function renderTranslatorPage(translatorId: string, locale: TranslatorLocale) {
  const translator = getTranslatorById(translatorId);

  if (!translator) {
    notFound();
  }

  if (!isLocaleEnabledForTranslator(translatorId, locale)) {
    redirect(buildTranslatorUrl(translatorId, DEFAULT_TRANSLATOR_LOCALE));
  }

  const messages = await getTranslatorMessages(locale);

  const otherTranslators = featuredTranslators
    .filter((t) => t.id !== translator.id)
    .sort(() => 0.5 - Math.random())
    .slice(0, 3);

  const availableLocales = getTranslatorLocales(translatorId);

  return (
    <TranslatorI18nProvider locale={locale} messages={messages}>
      <ClientTranslatorPage
        translator={translator}
        otherTranslators={otherTranslators}
        availableLocales={availableLocales}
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

export function buildTranslatorMetadata(translatorId: string, locale: TranslatorLocale, path: string): Metadata {
  const translator = getTranslatorById(translatorId);

  if (!translator) {
    return {
      title: 'Translator Not Found - Translator Max',
      description: 'The translator you are looking for could not be found.',
    };
  }

  const title = `${translator.name} | Free & AI-Powered`;
  const description = translator.shortDescription;
  const url = `${SITE_URL}${path}`;
  const canonical = `${SITE_URL}${buildTranslatorUrl(translatorId, DEFAULT_TRANSLATOR_LOCALE)}`;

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
