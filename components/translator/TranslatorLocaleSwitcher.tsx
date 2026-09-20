'use client';

import { Globe } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslatorI18n } from './TranslatorI18nProvider';
import { buildTranslatorUrl, TranslatorLocale } from '../../lib/translatorLocalesCore';

interface TranslatorLocaleSwitcherProps {
  translatorId: string;
  availableLocales: TranslatorLocale[];
}

const STORAGE_KEY = 'translatorMax:preferredLocale';

export default function TranslatorLocaleSwitcher({ translatorId, availableLocales }: TranslatorLocaleSwitcherProps) {
  const { locale, t } = useTranslatorI18n();
  const router = useRouter();

  if (!availableLocales || availableLocales.length <= 1) {
    return null;
  }

  // Fixed English labels for all locales for a simpler, consistent UX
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

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextLocale = event.target.value as TranslatorLocale;

    try {
      localStorage.setItem(STORAGE_KEY, nextLocale);
    } catch (error) {
      // ignore storage errors
    }

    router.push(buildTranslatorUrl(translatorId, nextLocale));
  };

  return (
    <div className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-md px-2.5 py-1 text-xs text-slate-700 shadow-sm transition-colors shrink-0">
      <Globe size={14} className="text-slate-400" />
      <select
        value={locale}
        onChange={handleChange}
        className="bg-transparent text-slate-700 text-xs font-medium cursor-pointer focus:outline-none shrink-0"
        aria-label={t('localeSwitcher.label')}
      >
        {availableLocales.map((option) => (
          <option key={option} value={option}>
            {LOCALE_LABELS_EN[option]}
          </option>
        ))}
      </select>
    </div>
  );
}
