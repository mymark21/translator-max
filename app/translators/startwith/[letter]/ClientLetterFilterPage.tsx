'use client';

import React from 'react';
import { Translator } from '../../../../types';
import TranslatorCard from '../../../../components/TranslatorCard';
import AlphabetFilter from '../../../../components/AlphabetFilter';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface ClientLetterFilterPageProps {
  letter: string;
  translators: Translator[];
}

export default function ClientLetterFilterPage({ letter, translators }: ClientLetterFilterPageProps) {
  // 根据字母过滤翻译器
  const filteredTranslators = React.useMemo(() => {
    if (letter === 'special') {
      // 非字母开头的翻译器（数字、符号等）
      return translators.filter(translator => 
        !/^[a-zA-Z]/.test(translator.name.charAt(0))
      );
    } else {
      // 以指定字母开头的翻译器
      return translators.filter(translator => 
        translator.name.charAt(0).toLowerCase() === letter.toLowerCase()
      );
    }
  }, [translators, letter]);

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
        
        {filteredTranslators.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredTranslators.map((translator) => (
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
      </div>
    </div>
  );
} 