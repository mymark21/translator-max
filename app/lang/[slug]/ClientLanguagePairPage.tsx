import React from 'react';
import Link from 'next/link';
import { Globe, Users, BookOpen, TrendingUp, ArrowRight, ChevronRight } from 'lucide-react';
import LanguageTranslator from '../../../components/LanguageTranslator';
import LazyCommentSection from '../../../components/LazyCommentSection';
import AdSlot from '../../../components/ads/AdSlot';
import DesktopLeftAdRail from '../../../components/ads/DesktopLeftAdRail';
import ProCompanionCard from '../../../components/ads/ProCompanionCard';
import AD_CONFIG from '../../../lib/adConfig';
import { type Language } from '../../../utils/languageUtils';
import {
  getLanguageMeta,
  getPairLinguisticTips,
  getRelatedLanguagePairs,
} from '../../../lib/languageMeta';

interface LanguagePair {
  source: Language;
  target: Language;
  sourceSlug: string;
  targetSlug: string;
}

interface ClientLanguagePairPageProps {
  languagePair: LanguagePair;
}

function formatWithNative(name: string, nativeName: string): string {
  if (!nativeName || nativeName.toLowerCase() === name.toLowerCase()) {
    return name;
  }
  return `${name} (${nativeName})`;
}

export default function ClientLanguagePairPage({ languagePair }: ClientLanguagePairPageProps) {
  const { source, target } = languagePair;
  const sourceMeta = getLanguageMeta(source.code);
  const targetMeta = getLanguageMeta(target.code);
  const tips = getPairLinguisticTips(source, target);
  const related = getRelatedLanguagePairs(source, target);

  const allRelatedLinks = [
    related.reverse,
    ...related.fromSource.slice(0, 4),
    ...related.toTarget.slice(0, 4),
  ];

  return (
    <div className="bg-gray-50 pb-16">
      {/* Header Section */}
      <section className="bg-white py-4 sm:py-6 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-2 sm:mb-3 flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 flex-wrap">
            <Link href="/" className="hover:text-slate-800 transition-colors">
              Home
            </Link>
            <ChevronRight size={14} className="text-slate-400" />
            <Link href="/all-languages" className="hover:text-slate-800 transition-colors">
              All Languages
            </Link>
            <ChevronRight size={14} className="text-slate-400" />
            <span className="font-medium text-slate-800">
              {source.name} to {target.name}
            </span>
          </nav>

          <div className="max-w-4xl">
            <h1 className="text-xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-1.5 sm:mb-2 tracking-tight">
              {source.name} to {target.name} AI Translator
            </h1>
            <p className="text-xs sm:text-base md:text-lg text-slate-600 sm:mb-4">
              Instant AI translation from {formatWithNative(source.name, sourceMeta.nativeName)} to {formatWithNative(target.name, targetMeta.nativeName)} with 5 tone modes, context hints, voice playback, and document export.
            </p>
            <div className="hidden sm:flex flex-wrap gap-2.5 text-xs sm:text-sm">
              <div className="flex items-center bg-slate-100 text-slate-700 border border-slate-200/80 px-3 py-1 rounded-full">
                <Globe size={15} className="mr-1.5 text-indigo-600" />
                {sourceMeta.script} → {targetMeta.script}
              </div>
              <div className="flex items-center bg-slate-100 text-slate-700 border border-slate-200/80 px-3 py-1 rounded-full">
                <TrendingUp size={15} className="mr-1.5 text-indigo-600" />
                5 AI Tones · PDF/MD/TXT Ready
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* AI Translator Component */}
        <div className="mb-14 flex flex-col xl:flex-row gap-6 items-start">
          <DesktopLeftAdRail />
          <div className="w-full xl:flex-1 min-w-0">
            <LanguageTranslator
              defaultSource={source}
              defaultTarget={target}
            />
            <AdSlot
              slot={AD_CONFIG.SLOTS.HOME_AFTER_TOOL}
              format="auto"
              minHeight={100}
              minHeightClassName="min-h-[250px] sm:min-h-[100px]"
              className="mt-3 mb-5 sm:mt-4 sm:mb-6"
            />
          </div>
          <aside className="hidden xl:block w-full xl:w-[310px] shrink-0 xl:sticky xl:top-20">
            <ProCompanionCard placement="lang_sidebar" />
            <AdSlot
              slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR}
              format="vertical"
              minHeight={600}
              responsive={false}
            />
          </aside>
        </div>

        {/* Language Information Section */}
        <section className="mb-14">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-8 text-center">
            About {formatWithNative(source.name, sourceMeta.nativeName)} &amp; {formatWithNative(target.name, targetMeta.nativeName)}
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Source Language Info */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 flex items-center">
                <BookOpen className="mr-3 text-indigo-600 shrink-0" size={22} />
                <span>
                  {source.name}
                  {sourceMeta.nativeName.toLowerCase() !== source.name.toLowerCase() && (
                    <span className="text-base font-normal text-slate-500"> ({sourceMeta.nativeName})</span>
                  )}
                </span>
              </h3>
              <div className="space-y-3 text-sm sm:text-base">
                <div>
                  <span className="font-semibold text-slate-700">Speakers:</span>
                  <span className="ml-2 text-slate-600">{sourceMeta.speakers} worldwide</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Language Family &amp; Script:</span>
                  <span className="ml-2 text-slate-600">{sourceMeta.family} · {sourceMeta.script}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Main Regions:</span>
                  <span className="ml-2 text-slate-600">{sourceMeta.regions.join(', ')}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Learning Difficulty:</span>
                  <span className="ml-2 text-slate-600">{sourceMeta.difficulty} for English speakers</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Key Linguistic Features:</span>
                  <ul className="mt-2 ml-1 space-y-1.5">
                    {sourceMeta.features.map((feature, index) => (
                      <li key={index} className="text-slate-600 flex items-start text-sm">
                        <span className="text-indigo-600 mr-2 font-bold">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Target Language Info */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 flex items-center">
                <Users className="mr-3 text-blue-600 shrink-0" size={22} />
                <span>
                  {target.name}
                  {targetMeta.nativeName.toLowerCase() !== target.name.toLowerCase() && (
                    <span className="text-base font-normal text-slate-500"> ({targetMeta.nativeName})</span>
                  )}
                </span>
              </h3>
              <div className="space-y-3 text-sm sm:text-base">
                <div>
                  <span className="font-semibold text-slate-700">Speakers:</span>
                  <span className="ml-2 text-slate-600">{targetMeta.speakers} worldwide</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Language Family &amp; Script:</span>
                  <span className="ml-2 text-slate-600">{targetMeta.family} · {targetMeta.script}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Main Regions:</span>
                  <span className="ml-2 text-slate-600">{targetMeta.regions.join(', ')}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Learning Difficulty:</span>
                  <span className="ml-2 text-slate-600">{targetMeta.difficulty} for English speakers</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Key Linguistic Features:</span>
                  <ul className="mt-2 ml-1 space-y-1.5">
                    {targetMeta.features.map((feature, index) => (
                      <li key={index} className="text-slate-600 flex items-start text-sm">
                        <span className="text-blue-600 mr-2 font-bold">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pair-Specific Translation Tips Section */}
        <section className="mb-14">
          <div className="bg-slate-100/80 border border-slate-200/80 rounded-2xl p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">
              {source.name} to {target.name} Translation Tips
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {tips.map((tip) => (
                <div key={tip.title} className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
                  <h3 className="font-semibold text-slate-900 mb-2">{tip.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{tip.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <AdSlot
          slot={AD_CONFIG.SLOTS.LANG_IN_CONTENT}
          format="auto"
          minHeight={120}
          className="mb-14 max-w-5xl mx-auto"
        />

        {/* Related Language Pairs */}
        <section className="mb-14">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Related Translation Directions</h2>
            <Link
              href="/all-languages"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View all 65+ languages
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allRelatedLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="bg-white p-4 rounded-xl shadow-2xs hover:shadow-md transition-all border border-slate-200 hover:border-indigo-300 flex items-center justify-between group"
              >
                <div>
                  <div className="font-medium text-slate-900 group-hover:text-indigo-600">
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{item.tag}</div>
                </div>
                <ArrowRight
                  size={16}
                  className="text-slate-400 group-hover:text-indigo-600 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            ))}
          </div>
        </section>

        {/* Comments Section */}
        <div className="mt-6 sm:mt-8">
          <LazyCommentSection />
        </div>

        {/* Disclaimer */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-6 text-sm text-amber-800">
          <p>
            This AI translator provides automatic translations between {source.name} and {target.name}.
            For legally binding contracts or medical documents, please review with a certified human translator.
          </p>
        </div>
      </div>
    </div>
  );
}
