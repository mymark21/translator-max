import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Translator } from '../types';
import geopattern from 'geopattern';
import { buildTranslatorUrl, DEFAULT_TRANSLATOR_LOCALE, isLocaleEnabledForTranslator, TranslatorLocale } from '../lib/translatorLocales';

interface TranslatorCardProps {
  translator: Translator;
  locale?: TranslatorLocale;
  ctaLabel?: string;
}

const TranslatorCard: React.FC<TranslatorCardProps> = ({ translator, locale, ctaLabel }) => {
  // Generate geo pattern based on translator's name
  const rawDataUrl = geopattern.generate(translator.name).toDataUrl();
  const patternUrl = rawDataUrl.slice(5, -2); // Remove url('') wrapper
  const targetLocale = locale && isLocaleEnabledForTranslator(translator.id, locale)
    ? locale
    : DEFAULT_TRANSLATOR_LOCALE;
  const href = buildTranslatorUrl(translator.id, targetLocale);

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      <Link href={href} className="block">
        <div className="h-32 overflow-hidden relative cursor-pointer group">
          <Image
            src={patternUrl}
            alt={`${translator.name} - Translator`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          {/* Enhanced glass morphism overlay for entire image */}
          <div className="absolute inset-0 bg-white bg-opacity-30 backdrop-blur-md border border-white border-opacity-40"></div>
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <h3 className="text-2xl font-black text-white drop-shadow-2xl text-center">{translator.name}</h3>
          </div>
        </div>
      </Link>
      <div className="p-6">
        <p className="text-gray-600 mb-4">{translator.shortDescription}</p>
        <Link
          href={href}
          className="inline-block bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors duration-200"
        >
          {ctaLabel || 'Try it out'}
        </Link>
      </div>
    </div>
  );
};

export default TranslatorCard;
