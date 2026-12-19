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

// Concise native-language labels keep the native <select> compact on mobile
const LOCALE_LABELS: Record<TranslatorLocale, string> = {
  en: 'English',
  es: 'Español',
  'zh-tw': '繁體中文',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  pt: 'Português',
  ja: '日本語',
  ko: '한국어',
};

export default function TranslatorLocaleSwitcher({ translatorId, availableLocales }: TranslatorLocaleSwitcherProps) {
  const { locale, t } = useTranslatorI18n();
  const router = useRouter();

  if (!availableLocales || availableLocales.length <= 1) {
    return null;
  }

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
    <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-slate-300 shadow-sm transition-colors shrink-0">
      <Globe size={13} className="text-slate-400 shrink-0" />
      <select
        value={locale}
        onChange={handleChange}
        className="bg-transparent text-slate-700 text-xs font-medium cursor-pointer focus:outline-none pr-0.5 max-w-[105px]"
        aria-label={t('localeSwitcher.label')}
      >
        {availableLocales.map((option) => (
          <option key={option} value={option}>
            {LOCALE_LABELS[option]}
          </option>
        ))}
      </select>
    </div>
  );
}
