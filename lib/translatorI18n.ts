import { TranslatorLocale } from './translatorLocales';

type Messages = Record<string, any>;

const dictionaries: Record<TranslatorLocale, () => Promise<Messages>> = {
  en: () => import('../locales/translator/en.json').then((mod) => mod.default),
  es: () => import('../locales/translator/es.json').then((mod) => mod.default),
  'zh-tw': () => import('../locales/translator/zh-tw.json').then((mod) => mod.default),
  de: () => import('../locales/translator/de.json').then((mod) => mod.default),
  fr: () => import('../locales/translator/fr.json').then((mod) => mod.default),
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
  const baseMessages = await dictionaries['en']();

  if (locale === 'en') {
    return baseMessages;
  }

  const localeMessages = await dictionaries[locale]();
  return deepMerge(baseMessages, localeMessages);
}

export function getMessageFromDictionary(messages: Messages, key: string): string | undefined {
  return key.split('.').reduce((acc: any, segment: string) => {
    if (acc && typeof acc === 'object' && segment in acc) {
      return acc[segment];
    }
    return undefined;
  }, messages);
}
