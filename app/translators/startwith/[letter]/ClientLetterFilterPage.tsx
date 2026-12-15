import React from 'react';
import TranslatorCard, { type TranslatorCardSummary } from '../../../../components/TranslatorCard';
import AlphabetFilter from '../../../../components/AlphabetFilter';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AdSlot from '../../../../components/ads/AdSlot';
import { AD_CONFIG } from '../../../../lib/adConfig';

interface ClientLetterFilterPageProps {
  letter: string;
  translators: TranslatorCardSummary[];
}

export default function ClientLetterFilterPage({ letter, translators }: ClientLetterFilterPageProps) {
  const displayLetter = letter === 'special' ? '#' : letter.toUpperCase();

  return (
    <div className="bg-gray-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link 
          href="/translators" 
          className="inline-flex items-center text-indigo-600 hover:text-indigo-800 mb-6"
        >
          <ArrowLeft size={16} className="mr-2" />
          Back to all translators
        </Link>

        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Translators Starting With {displayLetter}
          </h1>
          
          {/* 字母表过滤器 */}
          <AlphabetFilter activeLetter={letter} />
        </div>
        
        {translators.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {translators.map((translator) => (
              <TranslatorCard key={translator.id} translator={translator} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">
              No translators found starting with {displayLetter}.
            </p>
          </div>
        )}

        <AdSlot
          slot={AD_CONFIG.SLOTS.DIRECTORY_AFTER_LIST}
          format="auto"
          minHeight={100}
          className="mt-12 max-w-5xl mx-auto"
        />
      </div>
    </div>
  );
} 