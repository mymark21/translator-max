import React from 'react';
import type { Metadata } from 'next';
import LanguageTranslator from '../../../components/LanguageTranslator';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Language Translator Test - Translator Max',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TestPage() {
  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <section className="bg-white py-8 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link 
            href="/" 
            className="inline-flex items-center text-slate-500 hover:text-slate-800 mb-6 transition-colors"
          >
            <ArrowLeft size={16} className="mr-2" />
            Back to home
          </Link>
          
          <div className="max-w-3xl">
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Language Translator Test</h1>
            <p className="text-xl text-slate-600 mb-2">
              Test page for the new language translation component
            </p>
          </div>
        </div>
      </section>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <LanguageTranslator />
        
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mt-8 text-sm text-yellow-800">
          <p>
            This is a test page for the new Language Translator component. The component provides 
            real language translation between multiple language pairs with an intuitive interface.
          </p>
        </div>
        
        <section className="mt-12">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-xl font-medium text-slate-600 mb-6 tracking-wide">About this Component</h2>
            <div className="prose max-w-none text-slate-700">
              <p>
                The Language Translator component provides a clean, professional interface for translating 
                text between real languages. Key features include:
              </p>
              <ul className="mt-4 space-y-2">
                <li>• Dropdown menus for selecting source and target languages</li>
                <li>• Language swap functionality with a convenient button</li>
                <li>• Real-time character counting and input validation</li>
                <li>• Streaming translation results for better user experience</li>
                <li>• Copy and clear functionality for ease of use</li>
                <li>• Responsive design that works on both desktop and mobile</li>
                <li>• Rate limiting and authentication integration</li>
              </ul>
              
              <h3 className="text-lg font-semibold mt-8 mb-4">Supported Languages</h3>
              <p>
                The component supports over 60 languages including major world languages like English, 
                Chinese (Simplified & Traditional), Spanish, French, German, Japanese, Korean, Arabic, 
                Hindi, and many more regional languages.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}