import React from 'react';
import { getAllTranslators } from '../../data/translators';
import { Metadata } from 'next';
import ClientAllTranslatorsPage from './ClientAllTranslatorsPage';

export const metadata: Metadata = {
  title: 'All Translators - Translator Max',
  description: 'Explore our full collection of translation tools for every language and purpose.',
};

export default function AllTranslatorsPage() {
  const translators = getAllTranslators();
  
  return (
    <ClientAllTranslatorsPage translators={translators} />
  );
}
