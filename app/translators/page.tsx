import React from 'react';
import { listTranslatorsTemp } from '../../lib/translatorTempSource';
import { Metadata } from 'next';
import ClientAllTranslatorsPage from './ClientAllTranslatorsPage';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'All Translators - 500+ AI & Specialty Translation Tools | Translator Max',
  description: 'Explore our full collection of 500+ AI translation tools, regional dialects, constructed languages, and creative text transformers.',
  alternates: {
    canonical: `${SITE_URL}/translators`,
  },
  openGraph: {
    title: 'All Translators - 500+ AI & Specialty Translation Tools | Translator Max',
    description: 'Explore our full collection of 500+ AI translation tools, regional dialects, constructed languages, and creative text transformers.',
    url: `${SITE_URL}/translators`,
    type: 'website',
  },
};

export default async function AllTranslatorsPage() {
  const translators = await listTranslatorsTemp();
  const summaries = translators.map((t) => ({
    id: t.id,
    name: t.name,
    shortDescription: t.shortDescription,
  }));
  return <ClientAllTranslatorsPage translators={summaries} />;
}
