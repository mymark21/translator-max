import { Metadata } from 'next';
import AllLanguagesPage from './AllLanguagesPage';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'AI Translator for All Languages - Complete Language Pairs Directory',
  description: 'Complete directory of AI translator language pairs. Find instant translation tools for any language combination from 65+ supported languages.',
  keywords: 'AI translator, all languages, language pairs, translation tools, multilingual translator, language directory',
  
  openGraph: {
    title: 'AI Translator for All Languages - Complete Language Pairs Directory',
    description: 'Complete directory of AI translator language pairs. Find instant translation tools for any language combination from 65+ supported languages.',
    type: 'website',
    url: `${SITE_URL}/all-languages`,
  },
  
  twitter: {
    card: 'summary_large_image',
    title: 'AI Translator for All Languages - Complete Language Pairs Directory',
    description: 'Complete directory of AI translator language pairs. Find instant translation tools for any language combination from 65+ supported languages.',
  },

  alternates: {
    canonical: `${SITE_URL}/all-languages`,
  },
};

export default function Page() {
  return <AllLanguagesPage />;
}