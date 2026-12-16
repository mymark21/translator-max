import React from 'react';
import Link from 'next/link';
import { Translator } from '../types';
import { buildTranslatorUrl, DEFAULT_TRANSLATOR_LOCALE, TranslatorLocale } from '../lib/translatorLocalesCore';

export type TranslatorCardSummary = Pick<Translator, 'id' | 'name' | 'shortDescription'>;

interface TranslatorCardProps {
  translator: TranslatorCardSummary;
  locale?: TranslatorLocale;
  ctaLabel?: string;
}

const CARD_THEMES = [
  { from: '#312e81', to: '#4f46e5', accent: 'rgba(199, 210, 254, 0.22)' }, // indigo
  { from: '#1e3a8a', to: '#2563eb', accent: 'rgba(191, 219, 254, 0.22)' }, // blue
  { from: '#4c1d95', to: '#7c3aed', accent: 'rgba(221, 214, 254, 0.22)' }, // violet
  { from: '#134e4a', to: '#0d9488', accent: 'rgba(153, 246, 228, 0.20)' }, // teal
  { from: '#064e3b', to: '#059669', accent: 'rgba(167, 243, 208, 0.20)' }, // emerald
  { from: '#0f172a', to: '#334155', accent: 'rgba(203, 213, 225, 0.20)' }, // slate
  { from: '#164e63', to: '#0284c7', accent: 'rgba(186, 230, 253, 0.22)' }, // cyan
  { from: '#881337', to: '#e11d48', accent: 'rgba(254, 205, 211, 0.20)' }, // rose
];

function hashName(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const TranslatorCard: React.FC<TranslatorCardProps> = ({ translator, locale, ctaLabel }) => {
  const hash = hashName(translator.name || translator.id);
  const theme = CARD_THEMES[hash % CARD_THEMES.length];
  const angle = 115 + (hash % 5) * 15;
  const targetLocale = locale || DEFAULT_TRANSLATOR_LOCALE;
  const href = buildTranslatorUrl(translator.id, targetLocale);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
      <Link href={href} className="block">
        <div
          className="h-32 overflow-hidden relative cursor-pointer group flex items-center justify-center p-4"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 25%, ${theme.accent} 0%, transparent 55%), radial-gradient(circle at 85% 80%, ${theme.accent} 0%, transparent 50%), linear-gradient(${angle}deg, ${theme.from} 0%, ${theme.to} 100%)`,
          }}
        >
          <h3 className="text-xl sm:text-2xl font-black text-white drop-shadow-sm text-center line-clamp-2 leading-snug">
            {translator.name}
          </h3>
        </div>
      </Link>
      <div className="p-6">
        <p className="text-slate-600 mb-4 line-clamp-3">{translator.shortDescription}</p>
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
