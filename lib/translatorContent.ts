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
    // SEO 覆盖字段为「按 locale 生效」：只采用当前 locale 自己定义的值，
    // 绝不回退到 en 的 seoTitle/seoDescription（否则本地化页面会被英文 meta 覆盖）。
    // 未定义时置为 undefined，由 page-helpers 回退到该 locale 自己的 name/shortDescription。
    seoTitle: localized.seoTitle,
    seoDescription: localized.seoDescription,
  };

  return {
    translator: merged,
    isLocalized: Boolean(
      localized.name || localized.shortDescription || localized.description,
    ),
  };
}
