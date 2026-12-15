import type { TranslatorLocale } from '../lib/translatorLocalesCore';

export interface TranslatorLocalizedCopy {
  name?: string;
  shortDescription?: string;
  description?: string;
  seoTitle?: string; // SEO Title 覆盖（不含站点后缀，或自带竖线时原样使用）
  seoDescription?: string; // SEO Meta Description 覆盖（与可见副标题 shortDescription 解耦）
}

export interface Translator {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  seoTitle?: string; // SEO Title 覆盖（不含站点后缀，或自带竖线时原样使用）
  seoDescription?: string; // SEO Meta Description 覆盖（与可见副标题 shortDescription 解耦）
  imageSrc?: string; // 可选字段，因为使用 geopattern 动态生成
  promptTemplate?: string;
  localized?: Partial<Record<TranslatorLocale, TranslatorLocalizedCopy>>;
}

export interface TranslationErrorInfo {
  status: number;
  code: string;
  tier?: string;
  limit?: number;
  used?: number;
  remaining?: number;
  resetAt?: string | null;
  monthlyUsed?: number | null;
  monthlyLimit?: number | null;
  maxChars?: number;
  textLength?: number;
  upgradeUrl?: string;
}

export interface TranslationUsage {
  tier?: string;
  limit?: number;
  used?: number;
  remaining?: number;
  resetAt?: string | null;
  monthlyUsed?: number | null;
  monthlyLimit?: number | null;
}

export interface TranslationResult {
  original: string;
  translated: string;
  aborted?: boolean;
  error?: TranslationErrorInfo;
  usage?: TranslationUsage;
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
