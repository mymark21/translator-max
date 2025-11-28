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
  // Prefer file presence under migrate_temp as source of truth when available
  try {
    const dir = path.join(process.cwd(), 'migrate_temp', 'translator_data', translatorId);
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir);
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
    }
  } catch {}

  const configured = translatorLocaleMap[translatorId] || [];
  const unique = new Set([DEFAULT_TRANSLATOR_LOCALE, ...configured]);
  return Array.from(unique);
}

export function isLocaleEnabledForTranslator(translatorId: string, locale: any): boolean {
  if (locale === DEFAULT_TRANSLATOR_LOCALE) return true;
  const dir = path.join(process.cwd(), 'migrate_temp', 'translator_data', translatorId);
  const file = path.join(dir, `${locale}.json`);
  try {
    if (fs.existsSync(file)) return true;
  } catch {}
  const configured = translatorLocaleMap[translatorId] || [];
  return configured.includes(locale);
}

export function getAllLocalizedTranslatorParams() {
  const entries: { locale: any; id: string }[] = [];

  featuredTranslators.forEach((t) => {
    const dir = path.join(process.cwd(), 'migrate_temp', 'translator_data', t.id);
    let usedFileBased = false;
    try {
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        files.forEach((file) => {
          const m = file.match(/^(.*)\.json$/i);
          if (!m) return;
          const loc = m[1].toLowerCase();
          if (isTranslatorLocale(loc) && loc !== DEFAULT_TRANSLATOR_LOCALE) {
            entries.push({ id: t.id, locale: loc });
            usedFileBased = true;
          }
        });
      }
    } catch {}

    if (!usedFileBased) {
      const configured = translatorLocaleMap[t.id] || [];
      (configured as any[]).forEach((locale) => {
        if (isTranslatorLocale(locale)) {
          entries.push({ id: t.id, locale });
        }
      });
    }
  });

  return entries;
}
