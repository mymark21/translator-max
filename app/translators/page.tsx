import React from 'react';
import TranslatorCard from '../../components/TranslatorCard';
import { getAllTranslators } from '../../data/translators';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'All Translators - Translator Max',
  description: 'Explore our full collection of translation tools for every language and purpose.',
};

export default function AllTranslatorsPage() {
  const translators = getAllTranslators();
  
  return (
    <div className="bg-gray-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">All Translators</h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Explore our full collection of translation tools for every language and purpose
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {translators.map((translator) => (
            <TranslatorCard key={translator.id} translator={translator} />
          ))}
        </div>
      </div>
    </div>
  );
}
