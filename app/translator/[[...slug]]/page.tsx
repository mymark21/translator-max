import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import {
  buildTranslatorMetadata,
  normalizeTranslatorLocale,
  renderTranslatorPage,
  getLocalizedStaticParams,
} from '../page-helpers';
import {
  DEFAULT_TRANSLATOR_LOCALE,
  TranslatorLocale,
  buildTranslatorUrl,
  isFileTranslatorId,
} from '../../../lib/translatorLocalesCore';
import { listTranslatorsTemp } from '../../../lib/translatorTempSource';

interface PageProps {
  params: Promise<{
    slug?: string[];
  }>;
}

function resolveParams(slug?: string[]): { locale: TranslatorLocale; id: string } {
  if (!slug || slug.length === 0) {
    notFound();
  }

  let locale: TranslatorLocale;
  let id: string;

  if (slug.length === 1) {
    locale = DEFAULT_TRANSLATOR_LOCALE;
    id = slug[0];
  } else if (slug.length === 2) {
    locale = normalizeTranslatorLocale(slug[0]);
    id = slug[1];
  } else {
    notFound();
  }

  if (isFileTranslatorId(id)) {
    notFound();
  }

  return { locale, id };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { locale, id } = resolveParams(slug);
  const path = buildTranslatorUrl(id, locale);
  return buildTranslatorMetadata(id, locale, path);
}

export async function generateStaticParams() {
  const [allTranslators, localized] = await Promise.all([
    listTranslatorsTemp(),
    Promise.resolve(getLocalizedStaticParams()),
  ]);

  const seen = new Set<string>();
  const params: { slug: string[] }[] = [];

  for (const item of allTranslators) {
    if (!item?.id || isFileTranslatorId(item.id)) continue;
    const key = `en:${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    params.push({ slug: [item.id] });
  }

  for (const { locale, id } of localized) {
    if (isFileTranslatorId(id)) continue;
    const key = `${locale}:${id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    params.push({ slug: [locale, id] });
  }

  return params;
}

export default async function TranslatorRoute({ params }: PageProps) {
  const resolvedParams = await params;
  const { locale, id } = resolveParams(resolvedParams.slug);

  if (locale === DEFAULT_TRANSLATOR_LOCALE && resolvedParams.slug && resolvedParams.slug.length === 2) {
    redirect(buildTranslatorUrl(id, DEFAULT_TRANSLATOR_LOCALE));
  }

  return renderTranslatorPage(id, locale);
}
