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

export const FILE_TRANSLATOR_SLUG_TO_ID = {
  'ai-pdf-translator': 'ai-pdf-translator',
  'ai-markdown-translator': 'ai-markdown-translator',
  'ai-txt-translator': 'ai-txt-translator',
} as const;

export type FileTranslatorSlug = keyof typeof FILE_TRANSLATOR_SLUG_TO_ID;

export const FILE_TRANSLATOR_ID_TO_SLUG: Record<string, FileTranslatorSlug> = {
  'ai-pdf-translator': 'ai-pdf-translator',
  'ai-markdown-translator': 'ai-markdown-translator',
  'ai-txt-translator': 'ai-txt-translator',
};

export const FILE_TRANSLATOR_IDS = Object.values(FILE_TRANSLATOR_SLUG_TO_ID);

export function isFileTranslatorId(id: string): boolean {
  return id in FILE_TRANSLATOR_ID_TO_SLUG;
}

export function isFileTranslatorSlug(slug: string): slug is FileTranslatorSlug {
  return slug in FILE_TRANSLATOR_SLUG_TO_ID;
}

export function getFileSlugByTranslatorId(id: string): FileTranslatorSlug | undefined {
  return FILE_TRANSLATOR_ID_TO_SLUG[id];
}

export function getTranslatorIdByFileSlug(slug: string): string | undefined {
  return FILE_TRANSLATOR_SLUG_TO_ID[slug as FileTranslatorSlug];
}

export function buildFileUrl(slug: FileTranslatorSlug, locale: TranslatorLocale): string {
  return locale === DEFAULT_TRANSLATOR_LOCALE
    ? `/file/${slug}`
    : `/file/${locale}/${slug}`;
}

export function buildTranslatorUrl(translatorId: string, locale: TranslatorLocale): string {
  const fileSlug = FILE_TRANSLATOR_ID_TO_SLUG[translatorId];
  if (fileSlug) {
    return buildFileUrl(fileSlug, locale);
  }
  return locale === DEFAULT_TRANSLATOR_LOCALE
    ? `/translator/${translatorId}`
    : `/translator/${locale}/${translatorId}`;
}

