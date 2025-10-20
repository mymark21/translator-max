'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import TranslationArea from '../../../components/TranslationArea';
import TranslatorCard from '../../../components/TranslatorCard';
import GoogleFormComment from '../../../components/GoogleFormComment';
import MarkdownRenderer from '../../../components/MarkdownRenderer';
import ProductRecommendation from '../../../components/ProductRecommendation';
import AdBlockDetector from '../../../components/AdBlockDetector';
import HyperTranslator from '../../../components/HyperTranslator';
import { Translator } from '../../../types';

interface ClientTranslatorPageProps {
  translator: Translator;
  otherTranslators: Translator[];
}

export default function ClientTranslatorPage({ translator, otherTranslators }: ClientTranslatorPageProps) {
  useEffect(() => {
    document.title = `${translator.name} | Translator Max`;
    
    return () => {
      document.title = 'Translator Max';
    };
  }, [translator.name]);

  return (
    <div className="bg-gray-50 pb-16">
      <section className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link 
            href="/" 
            className="inline-flex items-center text-white/80 hover:text-white mb-2"
          >
            <ArrowLeft size={16} className="mr-2" />
            Back to home
          </Link>
          
          <div className="w-full">
            <h1 className="text-2xl md:text-3xl font-bold mb-1">{translator.name}</h1>
            <p className="text-sm text-indigo-100 mb-2">
              {translator.shortDescription}
            </p>
          </div>
        </div>
      </section>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {(translator.id === 'google-translated-100-times-translator' || translator.id === 'google-translate-1000-times-translator') && (
          <div className="mb-8">
            <HyperTranslator />
            {/* 
              Note for future programmers:
              - There are multiple translator areas on this page by design
              - The hyper translator only shows under specific conditions (translator.id === 'google-translated-100-times-translator' || translator.id === 'google-translate-1000-times-translator')
              - The hyper translator and original translator area work in parallel and do not affect each other
              - This is intentional functionality, not a bug
            */}
          </div>
        )}
        <TranslationArea translatorId={translator.id} />
        
        {/* ProductRecommendation temporarily disabled to improve user experience 
            and reduce advertising clutter. Can be manually re-enabled in the future if needed. */}
        {/* <ProductRecommendation /> */}
        
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mt-8 text-sm text-yellow-800">
          <p>
            This tool is designed for entertainment and creative exploration. It may not be linguistically accurate. 
            For professional needs, consult certified translators.
          </p>
        </div>
        
        <GoogleFormComment />
        
        <section className="mt-12">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-xl font-medium text-gray-600 mb-6 tracking-wide">About this Translator</h2>
            <MarkdownRenderer content={translator.description} />
          </div>
        </section>
        
        <section className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Other Translators You Might Like</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {otherTranslators.map((t) => (
              <TranslatorCard key={t.id} translator={t} />
            ))}
          </div>
        </section>
      </div>
      <AdBlockDetector />
    </div>
  );
} 