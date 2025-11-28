import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import {
  buildTranslatorMetadata,
  normalizeTranslatorLocale,
  renderTranslatorPage,
  getLocalizedStaticParams,
} from '../page-helpers';
import { DEFAULT_TRANSLATOR_LOCALE, TranslatorLocale, buildTranslatorUrl } from '../../../lib/translatorLocalesCore';

interface PageProps {
  params: {
    slug?: string[];
  };
}

function resolveParams(slug?: string[]): { locale: TranslatorLocale; id: string } {
  if (!slug || slug.length === 0) {
    notFound();
  }

  if (slug.length === 1) {
    return {
      locale: DEFAULT_TRANSLATOR_LOCALE,
      id: slug[0],
    };
  }

  if (slug.length === 2) {
    const locale = normalizeTranslatorLocale(slug[0]);
    return {
      locale,
      id: slug[1],
    };
  }

  notFound();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, id } = resolveParams(params.slug);
  const path = buildTranslatorUrl(id, locale);
  return buildTranslatorMetadata(id, locale, path);
}

export function generateStaticParams() {
  const localized = getLocalizedStaticParams();
  return localized.map(({ locale, id }) => ({ slug: [locale, id] }));
}

export default async function TranslatorRoute({ params }: PageProps) {
  const { locale, id } = resolveParams(params.slug);

  if (locale === DEFAULT_TRANSLATOR_LOCALE && params.slug && params.slug.length === 2) {
    redirect(buildTranslatorUrl(id, DEFAULT_TRANSLATOR_LOCALE));
  }

  return renderTranslatorPage(id, locale);
}
