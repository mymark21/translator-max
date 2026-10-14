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
    seoTitle: en.seoTitle,
    seoDescription: en.seoDescription,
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
        seoTitle: loc.seoTitle,
        seoDescription: loc.seoDescription,
      };
      (base as any).localized = { [locale]: localized };
    }
  }

  setCache(cacheKey, base);
  return base;
}

/**
 * 列出所有 translator（基于 temp 目录），仅返回精简字段
 * 读取每个子目录下的 en.json
 */
export async function listTranslatorsTemp(): Promise<Translator[]> {
  const cacheKey = 'temp:list:all';
  const cached = getCache<Translator[]>(cacheKey);
  if (cached) return cached;

  let entries: string[] = [];
  try {
    entries = (await fs.readdir(BASE_DIR, { withFileTypes: true }))
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
  } catch {
    entries = [];
  }

  const result: Translator[] = [];
  for (const dirName of entries) {
    const enPath = path.join(BASE_DIR, dirName, 'en.json');
    const en = await readJsonSafe<any>(enPath);
    if (!en) continue;
    result.push({
      id: en.id || dirName,
      name: en.name || dirName,
      shortDescription: en.shortDescription || '',
      description: en.description || '',
      // 不在列表中返回 promptTemplate，避免被客户端或 API 扫描
    } as Translator);
  }

  setCache(cacheKey, result);
  return result;
}

/**
 * 仅在服务端使用：读取单个 translator 的 promptTemplate
 */
export async function getPromptTemplateTemp(id: string): Promise<string | undefined> {
  const cacheKey = `temp:prompt:${id}`;
  const cached = getCache<string | null>(cacheKey);
  if (cached !== undefined) return cached || undefined;

  const enPath = path.join(BASE_DIR, id, 'en.json');
  const en = await readJsonSafe<any>(enPath);
  const tpl = en?.promptTemplate as string | undefined;
  setCache(cacheKey, tpl ?? null);
  return tpl ?? undefined;
}
