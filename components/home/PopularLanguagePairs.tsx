import { Languages, ArrowRight } from 'lucide-react';
import { InstantLink } from '@/components/ui';
import { popularLanguagePairs, generateLanguagePairUrl } from '../../utils/languageUtils';
import languages from '../../data/languages.json';

export default function PopularLanguagePairs() {
  return (
    <section className="py-16 bg-slate-50">
      <div className="page-container">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">
            Popular AI Translator Language Pairs
          </h2>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto">
            Instant AI translation for the most requested language combinations
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {popularLanguagePairs.slice(0, 12).map((pair, index) => (
            <InstantLink
              key={index}
              href={generateLanguagePairUrl(pair.source, pair.target)}
              className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 border border-slate-200 hover:border-indigo-300 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Languages size={20} className="text-indigo-600" />
                  <div>
                    <div className="font-medium text-slate-900 group-hover:text-indigo-600">
                      {pair.source} to {pair.target}
                    </div>
                    <div className="text-sm text-slate-500">
                      AI Translator
                    </div>
                  </div>
                </div>
                <ArrowRight 
                  size={16} 
                  className="text-slate-400 group-hover:text-indigo-600 transform group-hover:translate-x-1 transition-all duration-200" 
                />
              </div>
            </InstantLink>
          ))}
        </div>

        <div className="text-center space-y-6">
          <div>
            <InstantLink 
              href="/all-languages"
              className="inline-flex items-center rounded-xl bg-indigo-600 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-indigo-700"
            >
              <Languages size={20} className="mr-2" />
              View All {languages.languages.length} Languages
              <ArrowRight size={16} className="ml-2" />
            </InstantLink>
          </div>
          <div className="flex items-center justify-center space-x-2 text-indigo-600 font-medium">
            <Languages size={20} />
            <span>65+ languages supported with AI-powered accuracy</span>
          </div>
        </div>
      </div>
    </section>
  );
}
