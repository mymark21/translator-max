import Link from 'next/link';
import { Languages, ArrowRight } from 'lucide-react';
import { popularLanguagePairs, generateLanguagePairUrl } from '../../utils/languageUtils';
import languages from '../../data/languages.json';

export default function PopularLanguagePairs() {
  return (
    <section className="py-16 bg-gradient-to-r from-indigo-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Popular AI Translator Language Pairs
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Instant AI translation for the most requested language combinations
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {popularLanguagePairs.slice(0, 12).map((pair, index) => (
            <Link
              key={index}
              href={generateLanguagePairUrl(pair.source, pair.target)}
              className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 border border-gray-200 hover:border-indigo-300 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Languages size={20} className="text-indigo-600" />
                  <div>
                    <div className="font-medium text-gray-900 group-hover:text-indigo-600">
                      {pair.source} to {pair.target}
                    </div>
                    <div className="text-sm text-gray-500">
                      AI Translator
                    </div>
                  </div>
                </div>
                <ArrowRight 
                  size={16} 
                  className="text-gray-400 group-hover:text-indigo-600 transform group-hover:translate-x-1 transition-all duration-200" 
                />
              </div>
            </Link>
          ))}
        </div>

        <div className="text-center space-y-6">
          <div>
            <Link 
              href="/all-languages"
              className="inline-flex items-center px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 font-medium shadow-md hover:shadow-lg"
            >
              <Languages size={20} className="mr-2" />
              View All {languages.languages.length} Languages
              <ArrowRight size={16} className="ml-2" />
            </Link>
          </div>
          <div className="flex items-center justify-center space-x-2 text-indigo-600 font-medium">
            <Languages size={20} />
            <span>60+ languages supported with AI-powered accuracy</span>
          </div>
        </div>
      </div>
    </section>
  );
}