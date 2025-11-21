import translatorLocales from '../data/translator-locales.json';

export const SUPPORTED_TRANSLATOR_LOCALES = ['en', 'es', 'zh-tw', 'de', 'fr'] as const;
export type TranslatorLocale = typeof SUPPORTED_TRANSLATOR_LOCALES[number];

export const DEFAULT_TRANSLATOR_LOCALE: TranslatorLocale = 'en';

export const PUBLIC_TRANSLATOR_LOCALES: TranslatorLocale[] = [...SUPPORTED_TRANSLATOR_LOCALES];

const translatorLocaleMap: Record<string, TranslatorLocale[]> = translatorLocales as Record<string, TranslatorLocale[]>;

export function isTranslatorLocale(value: string | undefined): value is TranslatorLocale {
  if (!value) return false;
  return (SUPPORTED_TRANSLATOR_LOCALES as readonly string[]).includes(value.toLowerCase());
}

export function normalizeTranslatorLocale(value?: string): TranslatorLocale {
  if (!value) return DEFAULT_TRANSLATOR_LOCALE;
  const lower = value.toLowerCase();
  return isTranslatorLocale(lower) ? (lower as TranslatorLocale) : DEFAULT_TRANSLATOR_LOCALE;
}

export function getTranslatorLocales(translatorId: string): TranslatorLocale[] {
  const configured = translatorLocaleMap[translatorId] || [];
  const unique = new Set<TranslatorLocale>([DEFAULT_TRANSLATOR_LOCALE, ...configured]);
  return Array.from(unique);
}

export function isLocaleEnabledForTranslator(translatorId: string, locale: TranslatorLocale): boolean {
  if (locale === DEFAULT_TRANSLATOR_LOCALE) return true;
  const configured = translatorLocaleMap[translatorId] || [];
  return configured.includes(locale);
}

export function buildTranslatorUrl(translatorId: string, locale: TranslatorLocale): string {
  return locale === DEFAULT_TRANSLATOR_LOCALE
    ? `/translator/${translatorId}`
    : `/translator/${locale}/${translatorId}`;
}

export function getAllLocalizedTranslatorParams() {
  const entries: { locale: TranslatorLocale; id: string }[] = [];
  Object.entries(translatorLocaleMap).forEach(([id, locales]) => {
    locales.forEach((locale) => {
      if (isTranslatorLocale(locale)) {
        entries.push({ id, locale });
      }
    });
  });
  return entries;
}
