import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ClientLanguagePairPage from './ClientLanguagePairPage';
import { parseLanguageSlug, generateLanguagePairUrl, popularLanguagePairs } from '../../../utils/languageUtils';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const languagePair = parseLanguageSlug(slug);

  if (!languagePair) {
    return {
      title: 'Language Translator Not Found',
      description: 'The requested language translator was not found.',
    };
  }

  const { source, target } = languagePair;
  const title = `${source.name} to ${target.name} AI Translator - Free & Accurate Translation`;
  const description = `Free AI translator from ${source.name} to ${target.name}. Instant, accurate translations with auto-detection. Professional ${source.name}-${target.name} translation tool online.`;

  return {
    title,
    description,
    keywords: `${source.name} translator, ${target.name} translator, ${source.name} to ${target.name}, AI translator, free translation, online translator`,

    openGraph: {
      title,
      description,
      type: 'website',
      url: `https://translatormax.com/lang/${slug}`,
    },

    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },

    alternates: {
      canonical: `https://translatormax.com/lang/${slug}`,
    },
  };
}

export default async function LanguagePairPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const languagePair = parseLanguageSlug(slug);

  if (!languagePair) {
    notFound();
  }

  return <ClientLanguagePairPage languagePair={languagePair} />;
}

// Generate static params for popular language pairs for better performance
export async function generateStaticParams() {
  return popularLanguagePairs.map((pair) => ({
    slug: generateLanguagePairUrl(pair.source, pair.target).replace('/lang/', ''),
  }));
}