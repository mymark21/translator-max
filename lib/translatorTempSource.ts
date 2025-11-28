import fs from 'fs/promises';
import path from 'path';
import type { Translator, TranslatorLocalizedCopy } from '../types';
import type { TranslatorLocale } from './translatorLocalesCore';
import { CACHE_CONFIG } from './config';

const BASE_DIR = path.join(process.cwd(), 'migrate_temp', 'translator_data');

type CacheKey = string;
interface CacheEntry<T> { value: T; expiresAt: number; }
const cache = new Map<CacheKey, CacheEntry<any>>();

async function readJsonSafe<T = any>(filePath: string): Promise<T | undefined> {
  try {
    const buf = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(buf) as T;
  } catch {
    return undefined;
  }
}

function getCache<T>(key: CacheKey): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function setCache<T>(key: CacheKey, value: T) {
  const ttl = CACHE_CONFIG.TRANSLATOR_CACHE_DURATION || 300000;
  cache.set(key, { value, expiresAt: Date.now() + ttl });
}

export async function getTranslatorByIdTemp(id: string, locale?: TranslatorLocale): Promise<Translator | undefined> {
  const cacheKey = `temp:${id}:${locale || 'base'}`;
  const cached = getCache<Translator>(cacheKey);
  if (cached) return cached;

  const dir = path.join(BASE_DIR, id);
  const enPath = path.join(dir, 'en.json');
  const en = await readJsonSafe<any>(enPath);
  if (!en) return undefined;

  // Build base translator from en.json
  const base: Translator = {
    id: en.id || id,
    name: en.name || id,
    shortDescription: en.shortDescription || '',
    description: en.description || '',
    promptTemplate: en.promptTemplate,
  };

  // Attach localized copy for requested locale (if provided and not 'en')
  if (locale && locale !== 'en') {
    const localePath = path.join(dir, `${locale}.json`);
    const loc = await readJsonSafe<any>(localePath);
    if (loc) {
      const localized: TranslatorLocalizedCopy = {
        name: loc.name,
        shortDescription: loc.shortDescription,
        description: loc.description,
      };
      (base as any).localized = { [locale]: localized };
    }
  }

  setCache(cacheKey, base);
  return base;
}
