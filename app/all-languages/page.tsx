import { Metadata } from 'next';
import AllLanguagesPage from './AllLanguagesPage';

export const metadata: Metadata = {
  title: 'AI Translator for All Languages - Complete Language Pairs Directory',
  description: 'Complete directory of AI translator language pairs. Find instant translation tools for any language combination from 60+ supported languages.',
  keywords: 'AI translator, all languages, language pairs, translation tools, multilingual translator, language directory',
  
  openGraph: {
    title: 'AI Translator for All Languages - Complete Language Pairs Directory',
    description: 'Complete directory of AI translator language pairs. Find instant translation tools for any language combination from 60+ supported languages.',
    type: 'website',
    url: 'https://translatormax.com/all-languages',
  },
  
  twitter: {
    card: 'summary_large_image',
    title: 'AI Translator for All Languages - Complete Language Pairs Directory',
    description: 'Complete directory of AI translator language pairs. Find instant translation tools for any language combination from 60+ supported languages.',
  },

  alternates: {
    canonical: 'https://translatormax.com/all-languages',
  },
};

export default function Page() {
  return <AllLanguagesPage />;
}