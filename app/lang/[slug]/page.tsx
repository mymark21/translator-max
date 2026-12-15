import fs from 'fs';
import path from 'path';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ClientLanguagePairPage from './ClientLanguagePairPage';
import { parseLanguageSlug, generateLanguagePairUrl, popularLanguagePairs } from '../../../utils/languageUtils';
import { getLanguageMeta } from '../../../lib/languageMeta';
import { SITE_NAME, SITE_URL } from '../../../lib/siteConfig';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const languagePair = parseLanguageSlug(slug);

  if (!languagePair) {
    return {
      title: 'Language Translator Not Found',
      description: 'The requested language translator was not found.',
      robots: { index: false, follow: false },
    };
  }

  const { source, target } = languagePair;
  const srcMeta = getLanguageMeta(source.code);
  const tgtMeta = getLanguageMeta(target.code);
  const url = `${SITE_URL}/lang/${slug}`;

  const title = `${source.name} to ${target.name} AI Translator (${tgtMeta.nativeName}) - Free & Accurate`;
  const description = `Translate ${source.name} (${srcMeta.nativeName}) to ${target.name} (${tgtMeta.nativeName}) instantly with AI. Free streaming translation, 5 tone modes, voice playback, and PDF/Markdown/TXT export.`;

  return {
    title,
    description,
    keywords: `${source.name} to ${target.name} translator, ${source.name} translator, ${target.name} translator, ${srcMeta.nativeName}, ${tgtMeta.nativeName}, AI translator, free translation`,

    openGraph: {
      title,
      description,
      type: 'website',
      url,
      siteName: SITE_NAME,
    },

    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },

    alternates: {
      canonical: url,
    },
  };
}

export default async function LanguagePairPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const languagePair = parseLanguageSlug(slug);

  if (!languagePair) {
    notFound();
  }

  const { source, target } = languagePair;
  const url = `${SITE_URL}/lang/${slug}`;
  const srcMeta = getLanguageMeta(source.code);
  const tgtMeta = getLanguageMeta(target.code);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: `${source.name} to ${target.name} AI Translator`,
        description: `Instant AI translation from ${source.name} (${srcMeta.nativeName}) to ${target.name} (${tgtMeta.nativeName}) with tone control, voice playback, and PDF/Markdown/TXT support.`,
        url,
        applicationCategory: 'UtilitiesApplication',
        applicationSubCategory: 'Translator',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        provider: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: `${SITE_URL}/`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: SITE_NAME,
            item: `${SITE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'All Languages',
            item: `${SITE_URL}/all-languages`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${source.name} to ${target.name}`,
            item: url,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ClientLanguagePairPage languagePair={languagePair} />
    </>
  );
}

// Generate static params for popular + GSC-indexed language pairs for extreme SSG
export async function generateStaticParams() {
  const slugs = new Set<string>(
    popularLanguagePairs.map((pair) =>
      generateLanguagePairUrl(pair.source, pair.target).replace('/lang/', '')
    )
  );

  try {
    const sitemapPath = path.join(process.cwd(), 'public', 'lang-sitemap.xml');
    if (fs.existsSync(sitemapPath)) {
      const xml = fs.readFileSync(sitemapPath, 'utf8');
      const matches = xml.matchAll(/\/lang\/([a-z0-9-]+-to-[a-z0-9-]+-translator)(?=<)/gi);
      for (const m of matches) {
        const candidate = m[1];
        if (candidate && parseLanguageSlug(candidate)) {
          slugs.add(candidate);
        }
      }
    }
  } catch {
    // Fallback to popularLanguagePairs
  }

  return Array.from(slugs).map((slug) => ({ slug }));
}
