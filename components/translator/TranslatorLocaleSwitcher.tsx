'use client';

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
    <div className="bg-white/10 backdrop-blur rounded-lg p-4 text-sm text-white/90">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold tracking-wide">{t('localeSwitcher.label')}</p>
          <p className="text-white/70 text-xs">{t('localeSwitcher.hint')}</p>
        </div>
        <select
          value={locale}
          onChange={handleChange}
          className="bg-white text-gray-900 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          aria-label={t('localeSwitcher.label')}
        >
          {availableLocales.map((option) => (
            <option key={option} value={option}>
              {LOCALE_LABELS_EN[option]}
            </option>
          ))}
        </select>
      </div>
      <p className="text-white/70 text-xs mt-2">{t('localeSwitcherMessage')}</p>
    </div>
  );
}
