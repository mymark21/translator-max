import languages from '../data/languages.json';

export interface Language {
  code: string;
  name: string;
}

export function getLanguageSlug(languageName: string): string {
  return languageName
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, '') // Remove parentheses content like "(Simplified)"
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

export function findLanguageBySlug(slug: string): Language | null {
  // Convert slug to proper case for matching
  const searchName = slug.replace(/[-_]/g, ' ').toLowerCase();
  
  return languages.languages.find(lang => {
    const langName = lang.name.toLowerCase();
    const langCode = lang.code.toLowerCase();
    
    // Match by name or common variations
    return langName === searchName ||
           langName.includes(searchName) ||
           langCode === searchName ||
           getLanguageSlug(lang.name) === slug;
  }) || null;
}

export function parseLanguageSlug(slug: string): {
  source: Language;
  target: Language;
  sourceSlug: string;
  targetSlug: string;
} | null {
  const match = slug.match(/^(.+)-to-(.+)-translator$/);
  if (!match) return null;

  const sourceSlug = match[1];
  const targetSlug = match[2];

  const sourceLanguage = findLanguageBySlug(sourceSlug);
  const targetLanguage = findLanguageBySlug(targetSlug);

  if (!sourceLanguage || !targetLanguage) return null;

  return {
    source: sourceLanguage,
    target: targetLanguage,
    sourceSlug,
    targetSlug
  };
}

export function generateLanguagePairUrl(sourceLang: string, targetLang: string): string {
  const sourceSlug = getLanguageSlug(sourceLang);
  const targetSlug = getLanguageSlug(targetLang);
  return `/lang/${sourceSlug}-to-${targetSlug}-translator`;
}

// Popular language pairs for SEO
export const popularLanguagePairs = [
  { source: 'English', target: 'Chinese' },
  { source: 'Chinese', target: 'English' },
  { source: 'English', target: 'Spanish' },
  { source: 'Spanish', target: 'English' },
  { source: 'English', target: 'French' },
  { source: 'French', target: 'English' },
  { source: 'English', target: 'German' },
  { source: 'German', target: 'English' },
  { source: 'English', target: 'Japanese' },
  { source: 'Japanese', target: 'English' },
  { source: 'English', target: 'Korean' },
  { source: 'Korean', target: 'English' },
  { source: 'Chinese', target: 'Japanese' },
  { source: 'Japanese', target: 'Chinese' },
  { source: 'Spanish', target: 'French' },
  { source: 'French', target: 'German' },
];