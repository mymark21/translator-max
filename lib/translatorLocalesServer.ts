import translatorLocales from '../data/translator-locales.json';
import { APP_CONFIG } from './config';
import fs from 'fs';
import path from 'path';
import { featuredTranslators } from '../data/translators';
import {
  buildTranslatorUrl,
  DEFAULT_TRANSLATOR_LOCALE,
  isTranslatorLocale,
  normalizeTranslatorLocale,
  PUBLIC_TRANSLATOR_LOCALES,
  SUPPORTED_TRANSLATOR_LOCALES,
} from './translatorLocalesCore';

export {
  buildTranslatorUrl,
  DEFAULT_TRANSLATOR_LOCALE,
  isTranslatorLocale,
  normalizeTranslatorLocale,
  PUBLIC_TRANSLATOR_LOCALES,
  SUPPORTED_TRANSLATOR_LOCALES,
};

export type { TranslatorLocale } from './translatorLocalesCore';

const translatorLocaleMap: Record<string, any> = translatorLocales as Record<string, any>;

export function getTranslatorLocales(translatorId: string) {
  if (APP_CONFIG.USE_TEMP_TRANSLATOR_DATA) {
    try {
      const dir = path.join(process.cwd(), 'migrate_temp', 'translator_data', translatorId);
      const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
      const locales = new Set<string>([DEFAULT_TRANSLATOR_LOCALE]);
      files.forEach((file) => {
        const m = file.match(/^(.*)\.json$/i);
        if (!m) return;
        const locale = m[1].toLowerCase();
        if (isTranslatorLocale(locale) && locale !== DEFAULT_TRANSLATOR_LOCALE) {
          locales.add(locale);
        }
      });
      return Array.from(locales) as any[];
    } catch {
      return [DEFAULT_TRANSLATOR_LOCALE];
    }
  }

  const configured = translatorLocaleMap[translatorId] || [];
  const unique = new Set([DEFAULT_TRANSLATOR_LOCALE, ...configured]);
  return Array.from(unique);
}

export function isLocaleEnabledForTranslator(translatorId: string, locale: any): boolean {
  if (locale === DEFAULT_TRANSLATOR_LOCALE) return true;
  if (APP_CONFIG.USE_TEMP_TRANSLATOR_DATA) {
    const dir = path.join(process.cwd(), 'migrate_temp', 'translator_data', translatorId);
    const file = path.join(dir, `${locale}.json`);
    try {
      return fs.existsSync(file);
    } catch {
      return false;
    }
  }
  const configured = translatorLocaleMap[translatorId] || [];
  return configured.includes(locale);
}

export function getAllLocalizedTranslatorParams() {
  const entries: { locale: any; id: string }[] = [];

  if (APP_CONFIG.USE_TEMP_TRANSLATOR_DATA) {
    featuredTranslators.forEach((t) => {
      const dir = path.join(process.cwd(), 'migrate_temp', 'translator_data', t.id);
      let files: string[] = [];
      try {
        files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
      } catch {
        files = [];
      }
      files.forEach((file) => {
        const m = file.match(/^(.*)\.json$/i);
        if (!m) return;
        const loc = m[1].toLowerCase();
        if (isTranslatorLocale(loc) && loc !== DEFAULT_TRANSLATOR_LOCALE) {
          entries.push({ id: t.id, locale: loc });
        }
      });
    });
    return entries;
  }

  Object.entries(translatorLocaleMap).forEach(([id, locales]) => {
    (locales as any[]).forEach((locale) => {
      if (isTranslatorLocale(locale)) {
        entries.push({ id, locale });
      }
    });
  });
  return entries;
}

