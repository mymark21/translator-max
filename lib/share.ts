/**
 * Social sharing copy and reward constants.
 *
 * The reward exists to move a search visitor one step closer to using the tool
 * again, so the defaults are deliberately plain-spoken rather than marketing
 * copy. Users can rewrite the message; whatever they save becomes the text
 * used for every later share.
 */

export const SHARE_SITE_URL = 'https://www.translatormax.com';

export const SHARE_BONUS_PER_SHARE = 10;
export const SHARE_BONUS_HOURLY_CAP = 10;

const COPY_KEY = 'tm:share-copy';

export const DEFAULT_SHARE_TEMPLATE =
  'I just used the {{context}} on Translator Max — free, instant, no sign-up: {{url}}';

export const DEFAULT_SHARE_CONTEXT = 'AI translator';

/** Articles are read, not used — "I just used the …" reads wrong on a post. */
export const ARTICLE_SHARE_TEMPLATE =
  'Worth a read: {{context}} on Translator Max — {{url}}';

export function defaultTemplateForPath(pathname: string | null | undefined): string {
  return pathname?.startsWith('/blog') ? ARTICLE_SHARE_TEMPLATE : DEFAULT_SHARE_TEMPLATE;
}

export interface ShareVars {
  context?: string;
  url?: string;
}

export function buildShareText(template: string, vars: ShareVars = {}): string {
  return template
    .replace(/\{\{context\}\}/g, vars.context || DEFAULT_SHARE_CONTEXT)
    .replace(/\{\{url\}\}/g, vars.url || SHARE_SITE_URL)
    .trim();
}

/**
 * The share buttons carry the URL as their own prop, so a message that also
 * spells it out would post the link twice. This trims the given URL off along
 * with the separator that introduced it.
 */
export function withoutUrl(text: string, url: string = SHARE_SITE_URL): string {
  return text
    .split(url)
    .join('')
    .replace(/[\s\u2014\u2013:,\-]+$/, '')
    .trim();
}

/** Absolute URL of the page the visitor is on, minus query and hash. */
export function pageShareUrl(pathname: string | null | undefined): string {
  if (!pathname || pathname === '/') return SHARE_SITE_URL;
  return `${SHARE_SITE_URL}${pathname.replace(/\/$/, '')}`;
}

/**
 * Fallback label when the document title is not available yet: turn
 * "tagalog-bicol-translator" into "Tagalog Bicol Translator".
 */
export function contextFromPath(pathname: string | null | undefined): string {
  const segment = (pathname || '').split('/').filter(Boolean).pop();
  if (!segment) return DEFAULT_SHARE_CONTEXT;
  return segment
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Document titles carry the brand suffix; the share copy should not. */
export function pageShareContext(title: string, pathname: string | null | undefined): string {
  const trimmed = title
    .split(' | ')[0]
    .replace(/\s*[-–—]\s*Translator Max\s*$/i, '')
    .trim();
  return trimmed || contextFromPath(pathname);
}

export function loadShareTemplate(fallback: string = DEFAULT_SHARE_TEMPLATE): string {
  try {
    return localStorage.getItem(COPY_KEY) || fallback;
  } catch {
    return fallback;
  }
}

export function saveShareTemplate(template: string): void {
  try {
    localStorage.setItem(COPY_KEY, template);
  } catch {
    // Private mode / blocked storage: the default copy still works.
  }
}
