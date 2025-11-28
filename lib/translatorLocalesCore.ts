export const SUPPORTED_TRANSLATOR_LOCALES = ['en', 'es', 'zh-tw', 'de', 'fr', 'it', 'pt', 'ja', 'ko'] as const;
export type TranslatorLocale = typeof SUPPORTED_TRANSLATOR_LOCALES[number];

export const DEFAULT_TRANSLATOR_LOCALE: TranslatorLocale = 'en';

export const PUBLIC_TRANSLATOR_LOCALES: TranslatorLocale[] = [...SUPPORTED_TRANSLATOR_LOCALES];

export function isTranslatorLocale(value: string | undefined): value is TranslatorLocale {
  if (!value) return false;
  return (SUPPORTED_TRANSLATOR_LOCALES as readonly string[]).includes(value.toLowerCase());
}

export function normalizeTranslatorLocale(value?: string): TranslatorLocale {
  if (!value) return DEFAULT_TRANSLATOR_LOCALE;
  const lower = value.toLowerCase();
  return isTranslatorLocale(lower) ? (lower as TranslatorLocale) : DEFAULT_TRANSLATOR_LOCALE;
}

export function buildTranslatorUrl(translatorId: string, locale: TranslatorLocale): string {
  return locale === DEFAULT_TRANSLATOR_LOCALE
    ? `/translator/${translatorId}`
    : `/translator/${locale}/${translatorId}`;
}
