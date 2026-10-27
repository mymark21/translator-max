'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Globe, Users, BookOpen, TrendingUp } from 'lucide-react';
import LanguageTranslator from '../../../components/LanguageTranslator';
import CommentSection from '../../../components/CommentSection';
import AdSlot from '../../../components/ads/AdSlot';
import ProCard from '@/components/ads/ProCard';
import AD_CONFIG from '../../../lib/adConfig';
import { Language, getLanguageSlug, generateLanguagePairUrl } from '../../../utils/languageUtils';

interface LanguagePair {
  source: Language;
  target: Language;
  sourceSlug: string;
  targetSlug: string;
}

interface ClientLanguagePairPageProps {
  languagePair: LanguagePair;
}

// Language information data
const languageInfo: Record<string, {
  speakers: string;
  regions: string[];
  difficulty: string;
  features: string[];
}> = {
  'english': {
    speakers: '1.5 billion',
    regions: ['United States', 'United Kingdom', 'Canada', 'Australia'],
    difficulty: 'Medium',
    features: ['Global lingua franca', 'Business language', 'Internet language']
  },
  'chinese': {
    speakers: '918 million',
    regions: ['China', 'Taiwan', 'Singapore', 'Malaysia'],
    difficulty: 'Hard',
    features: ['Tonal language', 'Logographic writing', 'Ancient culture']
  },
  'spanish': {
    speakers: '500 million',
    regions: ['Spain', 'Mexico', 'Argentina', 'Colombia'],
    difficulty: 'Easy',
    features: ['Phonetic spelling', 'Growing globally', 'Rich literature']
  },
  'french': {
    speakers: '280 million',
    regions: ['France', 'Canada', 'Belgium', 'Switzerland'],
    difficulty: 'Medium',
    features: ['Romance language', 'Diplomatic language', 'Cultural influence']
  },
  'german': {
    speakers: '130 million',
    regions: ['Germany', 'Austria', 'Switzerland'],
    difficulty: 'Hard',
    features: ['Complex grammar', 'Engineering precision', 'Philosophy language']
  },
  'japanese': {
    speakers: '125 million',
    regions: ['Japan'],
    difficulty: 'Very Hard',
    features: ['Three writing systems', 'Honorific system', 'Technology leader']
  },
  'korean': {
    speakers: '82 million',
    regions: ['South Korea', 'North Korea'],
    difficulty: 'Hard',
    features: ['Hangul alphabet', 'Agglutinative', 'K-culture influence']
  }
};


function getLanguageInfo(languageName: string) {
  const slug = getLanguageSlug(languageName);
  return languageInfo[slug] || {
    speakers: 'Millions',
    regions: ['Multiple regions'],
    difficulty: 'Medium',
    features: ['Rich cultural heritage', 'Unique characteristics', 'Global presence']
  };
}

export default function ClientLanguagePairPage({ languagePair }: ClientLanguagePairPageProps) {
  const { source, target } = languagePair;
  const sourceInfo = getLanguageInfo(source.name);
  const targetInfo = getLanguageInfo(target.name);

  return (
    <div className="bg-gray-50 pb-16">
      {/* Header Section */}
      <section className="bg-white py-8 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link 
            href="/" 
            className="inline-flex items-center text-slate-500 hover:text-slate-800 mb-6 transition-colors"
          >
            <ArrowLeft size={16} className="mr-2" />
            Back to home
          </Link>
          
          <div className="max-w-4xl">
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              {source.name} to {target.name} AI Translator
            </h1>
            <p className="text-xl text-slate-600 mb-6">
              Professional AI-powered translation from {source.name} to {target.name}. 
              Fast, accurate, and free online translation tool.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center bg-slate-100 text-slate-700 border border-slate-200/80 px-3 py-1 rounded-full">
                <Globe size={16} className="mr-2" />
                60+ Languages Supported
              </div>
              <div className="flex items-center bg-slate-100 text-slate-700 border border-slate-200/80 px-3 py-1 rounded-full">
                <TrendingUp size={16} className="mr-2" />
                AI-Powered Accuracy
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* AI Translator Component */}
        <div className="mb-16 flex flex-col lg:flex-row gap-8 items-start">
          <div className="w-full lg:flex-1 min-w-0">
            <LanguageTranslator 
              defaultSource={source}
              defaultTarget={target}
            />
            <AdSlot slot={AD_CONFIG.SLOTS.HOME_AFTER_TOOL} minHeight={250} className="my-8 lg:hidden" />
          </div>
          <aside className="hidden lg:block w-full lg:w-[320px] shrink-0 lg:sticky lg:top-24">
            <ProCard className="mb-4" />
            <AdSlot 
              slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR} 
              format="rectangle" 
              minHeight={250} 
              responsive={false}
            />
          </aside>
        </div>

        {/* Language Information Section */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
            About {source.name} and {target.name}
          </h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Source Language Info */}
            <div className="bg-white rounded-lg shadow-lg p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <BookOpen className="mr-3 text-indigo-600" size={24} />
                {source.name} Language
              </h3>
              <div className="space-y-4">
                <div>
                  <span className="font-semibold text-gray-700">Speakers:</span>
                  <span className="ml-2 text-gray-600">{sourceInfo.speakers} worldwide</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Main Regions:</span>
                  <span className="ml-2 text-gray-600">{sourceInfo.regions.join(', ')}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Difficulty:</span>
                  <span className="ml-2 text-gray-600">{sourceInfo.difficulty} for English speakers</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Key Features:</span>
                  <ul className="mt-2 ml-4 space-y-1">
                    {sourceInfo.features.map((feature, index) => (
                      <li key={index} className="text-gray-600 flex items-start">
                        <span className="text-indigo-600 mr-2">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Target Language Info */}
            <div className="bg-white rounded-lg shadow-lg p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Users className="mr-3 text-blue-600" size={24} />
                {target.name} Language
              </h3>
              <div className="space-y-4">
                <div>
                  <span className="font-semibold text-gray-700">Speakers:</span>
                  <span className="ml-2 text-gray-600">{targetInfo.speakers} worldwide</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Main Regions:</span>
                  <span className="ml-2 text-gray-600">{targetInfo.regions.join(', ')}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Difficulty:</span>
                  <span className="ml-2 text-gray-600">{targetInfo.difficulty} for English speakers</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Key Features:</span>
                  <ul className="mt-2 ml-4 space-y-1">
                    {targetInfo.features.map((feature, index) => (
                      <li key={index} className="text-gray-600 flex items-start">
                        <span className="text-blue-600 mr-2">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Translation Tips Section */}
        <section className="mb-16">
          <div className="bg-slate-50 rounded-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {source.name} to {target.name} Translation Tips
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">Context Matters</h3>
                <p className="text-gray-600 text-sm">
                  Provide context for better translations. Our AI considers cultural nuances between {source.name} and {target.name}.
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">Grammar Differences</h3>
                <p className="text-gray-600 text-sm">
                  {source.name} and {target.name} have different grammar structures. Our AI adapts to these differences automatically.
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">Cultural Context</h3>
                <p className="text-gray-600 text-sm">
                  Translations consider cultural context to provide more natural and appropriate {target.name} expressions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Popular Language Pairs */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Popular Translation Directions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link 
              href={generateLanguagePairUrl(target.name, source.name)}
              className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 hover:border-indigo-300"
            >
              <div className="font-medium text-gray-900">
                {target.name} to {source.name}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                Reverse translation direction
              </div>
            </Link>
            <Link 
              href="/lang/english-to-chinese-translator"
              className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 hover:border-indigo-300"
            >
              <div className="font-medium text-gray-900">English to Chinese</div>
              <div className="text-sm text-gray-600 mt-1">Most popular pair</div>
            </Link>
            <Link 
              href="/lang/chinese-to-english-translator"
              className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 hover:border-indigo-300"
            >
              <div className="font-medium text-gray-900">Chinese to English</div>
              <div className="text-sm text-gray-600 mt-1">Business translation</div>
            </Link>
          </div>
        </section>

        {/* Comments Section */}
        <div className="mt-6 sm:mt-8">
          <CommentSection />
        </div>

        {/* Disclaimer */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mt-6 text-sm text-yellow-800">
          <p>
            This AI translator provides automatic translations between {source.name} and {target.name}. 
            While our AI strives for accuracy, for critical documents, please consult professional human translators.
          </p>
        </div>
      </div>
    </div>
  );
}
