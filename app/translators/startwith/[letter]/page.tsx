import React from 'react';
import { listTranslatorsTemp } from '../../../../lib/translatorTempSource';
import { Metadata } from 'next';
import ClientLetterFilterPage from './ClientLetterFilterPage';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/siteConfig';

interface PageProps {
  params: Promise<{
    letter: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { letter: rawLetter } = await params;
  const letter = rawLetter.toLowerCase();
  const isValidLetter = /^[a-z]$/.test(letter) || letter === 'special';
  const baseUrl = SITE_URL;

  if (!isValidLetter) {
    const title = 'Page Not Found - Translator Max';
    const description = 'The requested page does not exist.';
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: 'website',
        url: `${baseUrl}/translators/startwith/${letter}`, // Use actual letter in URL even for not found
        siteName: 'Translator Max', // Corrected: site_name to siteName
        images: [{ url: `${baseUrl}/og-default.png` }], // Default OG image
      },
    };
  }

  const displayLetter = letter === 'special' ? '#' : letter.toUpperCase();
  const title = `Translators Starting with ${displayLetter} - Translator Max`;
  const description = `Browse all translators starting with the letter ${displayLetter}. Find fun and unique ways to express yourself.`;
  const canonicalUrl = `${baseUrl}/translators/startwith/${letter}`;

  return {
    title,
    description,
    alternates: { // Added for SEO
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Translator Max', // Corrected: site_name to siteName
      images: [
        {
          url: `${baseUrl}/og-image-letter-${letter}.png`, // Suggesting a dynamic or specific image per letter
          width: 1200,
          height: 630,
          alt: `Translators starting with ${displayLetter}`,
        },
        {
          url: `${baseUrl}/og-default.png`, // Fallback default image
          width: 1200,
          height: 630,
          alt: 'Translator Max',
        }
      ],
      type: 'website',
    },
    twitter: { // Added for Twitter Card support
      card: 'summary_large_image',
      title,
      description,
      images: [`${baseUrl}/og-image-letter-${letter}.png`], // Use the same image as og:image
    },
  };
}

export function generateStaticParams() {
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
  return [...letters, 'special'].map((letter) => ({ letter }));
}

export default async function LetterFilterPage({ params }: PageProps) {
  const { letter: rawLetter } = await params;
  const letter = rawLetter.toLowerCase();
  // 验证letter参数是否有效（单个字母或special）
  const isValidLetter = /^[a-z]$/.test(letter) || letter === 'special';

  if (!isValidLetter) {
    notFound();
  }

  const allTranslators = await listTranslatorsTemp();
  const filteredTranslators = allTranslators
    .filter((t) =>
      letter === 'special'
        ? !/^[a-zA-Z]/.test(t.name.charAt(0))
        : t.name.charAt(0).toLowerCase() === letter
    )
    .map((t) => ({
      id: t.id,
      name: t.name,
      shortDescription: t.shortDescription,
    }));

  return (
    <ClientLetterFilterPage
      letter={letter}
      translators={filteredTranslators}
    />
  );
} 
