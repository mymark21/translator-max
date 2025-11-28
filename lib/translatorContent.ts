import { Translator } from '../types';
import { DEFAULT_TRANSLATOR_LOCALE, TranslatorLocale } from './translatorLocalesCore';

interface LocalizedResult {
  translator: Translator;
  isLocalized: boolean;
}

export function getLocalizedTranslator(translator: Translator, locale: TranslatorLocale): LocalizedResult {
  if (locale === DEFAULT_TRANSLATOR_LOCALE) {
    return { translator, isLocalized: true };
  }

  const localized = translator.localized?.[locale];

  if (!localized) {
    return { translator, isLocalized: false };
  }

  const merged: Translator = {
    ...translator,
    name: localized.name || translator.name,
    shortDescription: localized.shortDescription || translator.shortDescription,
    description: localized.description || translator.description,
  };

  return {
    translator: merged,
    isLocalized: Boolean(
      localized.name || localized.shortDescription || localized.description,
    ),
  };
}
