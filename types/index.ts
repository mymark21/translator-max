import type { TranslatorLocale } from '../lib/translatorLocalesCore';

export interface TranslatorLocalizedCopy {
  name?: string;
  shortDescription?: string;
  description?: string;
}

export interface Translator {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  imageSrc?: string; // 可选字段，因为使用 geopattern 动态生成
  promptTemplate?: string;
  localized?: Partial<Record<TranslatorLocale, TranslatorLocalizedCopy>>;
}

export interface TranslationResult {
  original: string;
  translated: string;
}

export interface TranslatorSettings {
  translators: Translator[];
  metadata?: {
    lastUpdated: string;
    source: string;
    version: string;
    totalCount: number;
  };
}
