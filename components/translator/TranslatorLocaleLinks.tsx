'use client';

import Link from 'next/link';
import { useTranslatorI18n } from './TranslatorI18nProvider';
import { buildTranslatorUrl, TranslatorLocale } from '../../lib/translatorLocalesCore';

interface TranslatorLocaleLinksProps {
  translatorId: string;
  availableLocales: TranslatorLocale[];
}

// Same English labels the switcher uses, so the two never disagree.
const LOCALE_LABELS_EN: Record<TranslatorLocale, string> = {
  en: 'English',
  es: 'Spanish',
  'zh-tw': 'Traditional Chinese',
  de: 'German',
  fr: 'French',
  it: 'Italian',
  pt: 'Portuguese',
  ja: 'Japanese',
  ko: 'Korean',
};

/**
 * Bottom-of-page language section (mobile). The header dropdown is hidden
 * below `lg`, so this is the only way to reach a sibling locale on a phone.
 * Renders nothing when the translator exists in one language only — a list of
 * one is just noise.
 */
export default function TranslatorLocaleLinks({ translatorId, availableLocales }: TranslatorLocaleLinksProps) {
  const { locale, t } = useTranslatorI18n();

  if (!availableLocales || availableLocales.length <= 1) {
    return null;
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-3">
      <h2 className="mb-2 text-[13px] font-bold text-slate-900">
        {t('translatorPage.moreLanguages')}
      </h2>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px] leading-relaxed">
        {availableLocales.map((option, index) => (
          <span key={option} className="inline-flex items-baseline gap-2">
            {index > 0 && <span className="text-gray-300" aria-hidden="true">·</span>}
            <Link
              href={buildTranslatorUrl(translatorId, option)}
              hrefLang={option === 'zh-tw' ? 'zh-Hant' : option}
              aria-current={option === locale ? 'page' : undefined}
              className={
                option === locale
                  ? 'font-semibold text-slate-900'
                  : 'text-blue-600 hover:underline'
              }
            >
              {LOCALE_LABELS_EN[option]}
            </Link>
          </span>
        ))}
      </div>
    </section>
  );
}
