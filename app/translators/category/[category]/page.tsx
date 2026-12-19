import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { listTranslatorsTemp } from '../../../../lib/translatorTempSource';
import {
  PUBLIC_CATEGORY_IDS,
  TRANSLATOR_CATEGORIES,
  classifyTranslator,
  getCategoryBySlug,
} from '../../../../lib/translatorExperience';
import TranslatorCard from '../../../../components/TranslatorCard';
import AdSlot from '../../../../components/ads/AdSlot';
import { AD_CONFIG, AD_SIZES } from '../../../../lib/adConfig';
import { SITE_NAME, SITE_URL } from '@/lib/siteConfig';

interface CategoryPageProps {
  params: Promise<{
    category: string;
  }>;
}

export function generateStaticParams() {
  return PUBLIC_CATEGORY_IDS.map((category) => ({ category }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const cat = getCategoryBySlug(category);

  if (!cat || !PUBLIC_CATEGORY_IDS.includes(cat.id)) {
    return {
      title: 'Category Not Found - Translator Max',
      description: 'The requested translator category could not be found.',
    };
  }

  const title = `${cat.label} Translators — Free AI Collection | ${SITE_NAME}`;
  const description = cat.description;
  const canonical = `${SITE_URL}/translators/category/${cat.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function CategoryHubPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const cat = getCategoryBySlug(category);

  if (!cat || !PUBLIC_CATEGORY_IDS.includes(cat.id)) {
    notFound();
  }

  const allTranslators = await listTranslatorsTemp();
  const matchingTranslators = allTranslators
    .filter((t) => classifyTranslator(t.id, t.name, t.shortDescription) === cat.id)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((t) => ({
      id: t.id,
      name: t.name,
      shortDescription: t.shortDescription,
    }));

  const canonical = `${SITE_URL}/translators/category/${cat.slug}`;
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'All Translators',
        item: `${SITE_URL}/translators`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: cat.label,
        item: canonical,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <div className="bg-slate-50 py-6 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-3 sm:mb-5">
            <ol className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap overflow-x-auto no-scrollbar">
              <li>
                <Link href="/" className="hover:text-slate-900 transition-colors">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight size={14} className="text-slate-400 shrink-0" />
              </li>
              <li>
                <Link href="/translators" className="hover:text-slate-900 transition-colors">
                  All Translators
                </Link>
              </li>
              <li aria-hidden="true" className="hidden sm:inline">
                <ChevronRight size={14} className="text-slate-400 shrink-0" />
              </li>
              <li aria-current="page" className="font-medium text-slate-800 hidden sm:inline">
                {cat.label}
              </li>
            </ol>
          </nav>

          <header className="mb-6 sm:mb-8">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 tracking-tight leading-snug">
                {cat.label}
              </h1>
              <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {matchingTranslators.length} {matchingTranslators.length === 1 ? 'translator' : 'translators'}
              </span>
            </div>
            <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-3xl leading-relaxed">
              {cat.description}
            </p>
          </header>

          <nav aria-label="Category hubs" className="mb-10">
            <div className="flex flex-wrap items-center gap-2">
              {PUBLIC_CATEGORY_IDS.map((id) => {
                const meta = TRANSLATOR_CATEGORIES[id];
                const isActive = meta.id === cat.id;
                return (
                  <Link
                    key={meta.id}
                    href={`/translators/category/${meta.slug}`}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                  >
                    {meta.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {matchingTranslators.map((translator) => (
              <TranslatorCard key={translator.id} translator={translator} />
            ))}
          </div>

          <AdSlot
            slot={AD_CONFIG.SLOTS.DIRECTORY_AFTER_LIST}
            sizes={AD_SIZES.BANNER}
            className="mt-12 max-w-5xl mx-auto"
          />
        </div>
      </div>
    </>
  );
}
