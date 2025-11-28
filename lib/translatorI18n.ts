import { TranslatorLocale } from './translatorLocalesCore';

type Messages = Record<string, any>;

// Unified UI locales single file (preferred source)
// Structure: { "en": {...}, "es": {...}, ... }
import uiLocales from '../data/ui-locales.json';

// Legacy per-locale files (fallback overlay to preserve existing translations during migration)
const legacyLoaders: Partial<Record<TranslatorLocale, () => Promise<Messages>>> = {
  en: () => import('../locales/translator/en.json').then((m) => m.default),
  es: () => import('../locales/translator/es.json').then((m) => m.default),
  'zh-tw': () => import('../locales/translator/zh-tw.json').then((m) => m.default),
  de: () => import('../locales/translator/de.json').then((m) => m.default),
  fr: () => import('../locales/translator/fr.json').then((m) => m.default),
};

function deepMerge(target: Messages, source: Messages): Messages {
  const result = { ...target };

  Object.keys(source).forEach((key) => {
    const sourceValue = source[key];
    const targetValue = result[key];

    if (Array.isArray(sourceValue)) {
      result[key] = sourceValue;
    } else if (sourceValue && typeof sourceValue === 'object' && targetValue && typeof targetValue === 'object' && !Array.isArray(targetValue)) {
      result[key] = deepMerge(targetValue, sourceValue);
    } else {
      result[key] = sourceValue;
    }
  });

  return result;
}

export async function getTranslatorMessages(locale: TranslatorLocale): Promise<Messages> {
  // 1) Base from unified single-file (en)
  const base = (uiLocales as any)['en'] as Messages | undefined;
  let baseMessages: Messages;
  if (base && typeof base === 'object') {
    baseMessages = base;
  } else {
    // Fallback to legacy en.json when single-file missing en
    baseMessages = legacyLoaders.en ? await legacyLoaders.en()! : {};
  }

  if (locale === 'en') return baseMessages;

  // 2) Overlay: prefer single-file locale block; if empty, try legacy file
  const overlayFromSingle = (uiLocales as any)[locale] as Messages | undefined;
  if (overlayFromSingle && Object.keys(overlayFromSingle).length > 0) {
    const merged = deepMerge(baseMessages, overlayFromSingle);
    // Strip hyperTranslator subtree to keep it out of the main UI bundle
    if (merged && typeof merged === 'object' && 'hyperTranslator' in merged) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete (merged as any).hyperTranslator;
      } catch {}
    }
    return merged;
  }

  const legacyLoader = legacyLoaders[locale as TranslatorLocale];
  if (legacyLoader) {
    const legacy = await legacyLoader();
    const merged = deepMerge(baseMessages, legacy);
    if (merged && typeof merged === 'object' && 'hyperTranslator' in merged) {
      try {
        delete (merged as any).hyperTranslator;
      } catch {}
    }
    return merged;
  }

  // No overlay available; just return base en
  const cleaned = { ...baseMessages };
  if (cleaned && typeof cleaned === 'object' && 'hyperTranslator' in cleaned) {
    try {
      delete (cleaned as any).hyperTranslator;
    } catch {}
  }
  return cleaned;
}

export function getMessageFromDictionary(messages: Messages, key: string): string | undefined {
  return key.split('.').reduce((acc: any, segment: string) => {
    if (acc && typeof acc === 'object' && segment in acc) {
      return acc[segment];
    }
    return undefined;
  }, messages);
}
