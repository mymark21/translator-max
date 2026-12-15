const DEFAULT_SITE_URL = 'https://www.translatormax.com';

function normalizeSiteUrl(raw?: string): string {
  const trimmed = (raw || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_SITE_URL;
  // Apex domain 301-redirects to www; keep canonical URLs and sitemaps aligned.
  if (trimmed === 'https://translatormax.com' || trimmed === 'http://translatormax.com') {
    return DEFAULT_SITE_URL;
  }
  return trimmed;
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_BASE_URL);
export const SITE_NAME = 'Translator Max';
export const SITE_TWITTER = '@translatormax';
export const CONTACT_EMAIL = 'hello@translatormax.com';

export function canonicalUrl(path = '/'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return normalizedPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${normalizedPath}`;
}
