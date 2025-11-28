import React from 'react';
import { listTranslatorsTemp } from '../../lib/translatorTempSource';
import { Metadata } from 'next';
import ClientAllTranslatorsPage from './ClientAllTranslatorsPage';

export const metadata: Metadata = {
  title: 'All Translators - Translator Max',
  description: 'Explore our full collection of translation tools for every language and purpose.',
};

export default async function AllTranslatorsPage() {
  const translators = await listTranslatorsTemp();
  return <ClientAllTranslatorsPage translators={translators} />;
}
