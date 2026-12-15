const STORAGE_KEY = 'tm:tr_cache_v1';
const MAX_MEMORY_ENTRIES = 80;
const MAX_STORAGE_ENTRIES = 30;
const MAX_STORAGE_BYTES = 60_000;

const memoryCache = new Map<string, string>();

export interface TranslationCacheKeyInput {
  sourceCode: string;
  targetCode: string;
  tone: string;
  context?: string;
  text: string;
}

export function buildTranslationCacheKey({
  sourceCode,
  targetCode,
  tone,
  context = '',
  text,
}: TranslationCacheKeyInput): string {
  const normSource = (sourceCode || 'auto').trim().toLowerCase();
  const normTarget = (targetCode || '').trim().toLowerCase();
  const normTone = (tone || 'standard').trim().toLowerCase();
  const normContext = context.trim();
  return `${normSource}|${normTarget}|${normTone}|${normContext}|${text}`;
}

function hydrateFromStorage(): void {
  if (memoryCache.size > 0 || typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (
        Array.isArray(item) &&
        typeof item[0] === 'string' &&
        typeof item[1] === 'string'
      ) {
        memoryCache.set(item[0], item[1]);
      }
    }
  } catch {
    /* ignore corrupt or unavailable sessionStorage */
  }
}

function persistToStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(memoryCache.entries()).slice(-MAX_STORAGE_ENTRIES);
    while (entries.length > 0) {
      const serialized = JSON.stringify(entries);
      if (serialized.length <= MAX_STORAGE_BYTES) {
        window.sessionStorage.setItem(STORAGE_KEY, serialized);
        return;
      }
      entries.shift();
    }
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore storage quota or private mode errors */
  }
}

export function getCachedTranslation(key: string): string | null {
  hydrateFromStorage();
  const hit = memoryCache.get(key);
  if (hit === undefined) return null;
  // Refresh LRU recency
  memoryCache.delete(key);
  memoryCache.set(key, hit);
  return hit;
}

export function setCachedTranslation(
  key: string,
  translated: string,
  maxMemoryEntries = MAX_MEMORY_ENTRIES
): void {
  if (!key || !translated) return;
  hydrateFromStorage();
  if (memoryCache.has(key)) {
    memoryCache.delete(key);
  }
  memoryCache.set(key, translated);
  while (memoryCache.size > maxMemoryEntries) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey === undefined) break;
    memoryCache.delete(oldestKey);
  }
  persistToStorage();
}

export function clearTranslationCache(): void {
  memoryCache.clear();
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
}
