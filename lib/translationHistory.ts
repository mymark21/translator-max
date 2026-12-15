export interface HistoryEntry {
  id: string;
  sourceCode: string;
  sourceName: string;
  targetCode: string;
  targetName: string;
  sourceText: string;
  translatedText: string;
  tone?: string;
  favorite: boolean;
  timestamp: number;
}

const STORAGE_KEY = 'translatorMax:history:v1';
const MAX_ENTRIES = 50;

function safeRead(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryEntry =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.sourceText === 'string' &&
            typeof item.translatedText === 'string' &&
            typeof item.timestamp === 'number'
        )
    );
  } catch {
    return [];
  }
}

function safeWrite(entries: HistoryEntry[]): HistoryEntry[] {
  const favorites = entries.filter((e) => e.favorite);
  const nonFavorites = entries.filter((e) => !e.favorite);
  const combined = [...favorites, ...nonFavorites]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, Math.max(MAX_ENTRIES, favorites.length));

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(combined));
    } catch {
      // Ignore quota / private browsing storage errors
    }
  }
  return combined;
}

export function loadHistory(): HistoryEntry[] {
  return safeRead().sort((a, b) => b.timestamp - a.timestamp);
}

export function addHistoryEntry(
  input: Omit<HistoryEntry, 'id' | 'timestamp' | 'favorite'> & { favorite?: boolean }
): { entries: HistoryEntry[]; entry: HistoryEntry } {
  const existing = safeRead();
  const normalizedSource = input.sourceText.trim();
  const normalizedTranslated = input.translatedText.trim();
  const tone = input.tone || 'standard';

  const duplicate = existing.find(
    (item) =>
      item.sourceCode === input.sourceCode &&
      item.targetCode === input.targetCode &&
      (item.tone || 'standard') === tone &&
      item.sourceText.trim() === normalizedSource &&
      item.translatedText.trim() === normalizedTranslated
  );

  if (duplicate) {
    const updatedEntry: HistoryEntry = {
      ...duplicate,
      timestamp: Date.now(),
      favorite: input.favorite ?? duplicate.favorite,
    };
    const next = safeWrite([updatedEntry, ...existing.filter((e) => e.id !== duplicate.id)]);
    return { entries: next, entry: updatedEntry };
  }

  const newEntry: HistoryEntry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    sourceCode: input.sourceCode,
    sourceName: input.sourceName,
    targetCode: input.targetCode,
    targetName: input.targetName,
    sourceText: input.sourceText,
    translatedText: input.translatedText,
    tone,
    favorite: Boolean(input.favorite),
    timestamp: Date.now(),
  };

  const next = safeWrite([newEntry, ...existing]);
  return { entries: next, entry: newEntry };
}

export function toggleFavorite(id: string): HistoryEntry[] {
  const existing = safeRead();
  const next = existing.map((item) =>
    item.id === id ? { ...item, favorite: !item.favorite } : item
  );
  return safeWrite(next);
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const existing = safeRead();
  return safeWrite(existing.filter((item) => item.id !== id));
}

export function clearHistory(keepFavorites = true): HistoryEntry[] {
  const existing = safeRead();
  if (!keepFavorites) {
    return safeWrite([]);
  }
  return safeWrite(existing.filter((item) => item.favorite));
}
