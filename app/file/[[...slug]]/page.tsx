import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import {
  buildTranslatorMetadata,
  normalizeTranslatorLocale,
  renderTranslatorPage,
} from '../../translator/page-helpers';
import {
  DEFAULT_TRANSLATOR_LOCALE,
  FILE_TRANSLATOR_SLUG_TO_ID,
  TranslatorLocale,
  buildTranslatorUrl,
  getTranslatorIdByFileSlug,
  isFileTranslatorSlug,
} from '../../../lib/translatorLocalesCore';
import { getTranslatorLocales, isLocaleEnabledForTranslator } from '../../../lib/translatorLocalesServer';
import { TranslatorI18nProvider } from '../../../components/translator/TranslatorI18nProvider';
import TranslatorJsonLd from '../../../components/seo/TranslatorJsonLd';
import { getTranslatorMessages } from '../../../lib/translatorI18n';
import { getLocalizedTranslator } from '../../../lib/translatorContent';
import { getTranslatorByIdTemp } from '../../../lib/translatorTempSource';
import PdfFileClientPage from '../../../components/file/pdf/PdfFileClientPage';

interface PageProps {
  params: Promise<{
    slug?: string[];
  }>;
}

interface ResolvedParams {
  locale: TranslatorLocale;
  id: string;
}

function resolveParams(slugParams?: string[]): ResolvedParams {
  if (!slugParams || slugParams.length === 0) {
    notFound();
  }

  if (slugParams.length === 1) {
    const rawSlug = slugParams[0];
    if (!isFileTranslatorSlug(rawSlug)) {
      notFound();
    }
    const id = getTranslatorIdByFileSlug(rawSlug);
    if (!id) {
      notFound();
    }
    return {
      locale: DEFAULT_TRANSLATOR_LOCALE,
      id,
    };
  }

  if (slugParams.length === 2) {
    const locale = normalizeTranslatorLocale(slugParams[0]);
    const rawSlug = slugParams[1];
    if (!isFileTranslatorSlug(rawSlug)) {
      notFound();
    }
    const id = getTranslatorIdByFileSlug(rawSlug);
    if (!id) {
      notFound();
    }
    return {
      locale,
      id,
    };
  }

  notFound();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { locale, id } = resolveParams(slug);
  const path = buildTranslatorUrl(id, locale);
  return buildTranslatorMetadata(id, locale, path);
}

export function generateStaticParams() {
  const params: { slug: string[] }[] = [];

  for (const [slug, id] of Object.entries(FILE_TRANSLATOR_SLUG_TO_ID)) {
    params.push({ slug: [slug] });

    const locales = getTranslatorLocales(id);
    for (const locale of locales) {
      if (locale !== DEFAULT_TRANSLATOR_LOCALE) {
        params.push({ slug: [locale, slug] });
      }
    }
  }

  return params;
}

export default async function FileTranslatorRoute({ params }: PageProps) {
  const resolvedParams = await params;
  const { locale, id } = resolveParams(resolvedParams.slug);

  if (locale === DEFAULT_TRANSLATOR_LOCALE && resolvedParams.slug && resolvedParams.slug.length === 2) {
    redirect(buildTranslatorUrl(id, DEFAULT_TRANSLATOR_LOCALE));
  }

  if (id === 'ai-pdf-translator') {
    const temp = await getTranslatorByIdTemp(id, locale);
    if (!temp) {
      notFound();
    }
    if (!isLocaleEnabledForTranslator(id, locale)) {
      redirect(buildTranslatorUrl(id, DEFAULT_TRANSLATOR_LOCALE));
    }
    const { translator: localizedTranslator } = getLocalizedTranslator(temp, locale);
    const messages = await getTranslatorMessages(locale);

    return (
      <TranslatorI18nProvider locale={locale} messages={messages}>
        <TranslatorJsonLd
          translator={localizedTranslator}
          locale={locale}
          path={buildTranslatorUrl(id, locale)}
        />
        <PdfFileClientPage
          title={localizedTranslator.name || 'AI PDF Translator'}
          description={
            localizedTranslator.shortDescription ||
            'Upload a PDF and get a translated copy that keeps its original layout, images and tables.'
          }
        />
      </TranslatorI18nProvider>
    );
  }

  return renderTranslatorPage(id, locale);
}
