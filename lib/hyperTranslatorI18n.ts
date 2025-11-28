import { TranslatorLocale } from './translatorLocalesCore';

type Messages = Record<string, any>;

// Preferred dedicated hyper UI strings file.
// Structure: { "en": { "hyperTranslator": { ... } }, "es": { ... } }
import hyperLocales from '../data/ui-locales-hyper.json';

function deepMerge(target: Messages, source: Messages): Messages {
  const result = { ...target };
  Object.keys(source).forEach((key) => {
    const s = (source as any)[key];
    const t = (result as any)[key];
    if (Array.isArray(s)) {
      (result as any)[key] = s;
    } else if (s && typeof s === 'object' && t && typeof t === 'object' && !Array.isArray(t)) {
      (result as any)[key] = deepMerge(t, s);
    } else {
      (result as any)[key] = s;
    }
  });
  return result;
}

export async function getHyperTranslatorMessages(locale: TranslatorLocale): Promise<Messages> {
  // Base from dedicated file (en), default to empty
  const baseFromDedicated = (hyperLocales as any)['en'] as Messages | undefined;
  const base: Messages = baseFromDedicated && Object.keys(baseFromDedicated).length
    ? baseFromDedicated
    : {};

  if (locale === 'en') return base;

  const overlayDedicated = (hyperLocales as any)[locale] as Messages | undefined;
  if (overlayDedicated && Object.keys(overlayDedicated).length) {
    return deepMerge(base, overlayDedicated);
  }

  return base;
}

export function mergeHyperInto(messages: Messages, hyper: Messages): Messages {
  return deepMerge(messages, hyper);
}
