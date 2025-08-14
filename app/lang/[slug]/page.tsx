import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ClientLanguagePairPage from './ClientLanguagePairPage';
import { parseLanguageSlug, generateLanguagePairUrl, popularLanguagePairs } from '../../../utils/languageUtils';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const languagePair = parseLanguageSlug(params.slug);
  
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
      url: `https://translatormax.com/lang/${params.slug}`,
    },
    
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },

    alternates: {
      canonical: `https://translatormax.com/lang/${params.slug}`,
    },
  };
}

export default function LanguagePairPage({ params }: { params: { slug: string } }) {
  const languagePair = parseLanguageSlug(params.slug);
  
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