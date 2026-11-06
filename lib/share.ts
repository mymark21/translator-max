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
 * spells it out would post the link twice. This trims ours off along with the
 * separator that introduced it.
 */
export function withoutSiteUrl(text: string): string {
  return text
    .split(SHARE_SITE_URL)
    .join('')
    .replace(/[\s\u2014\u2013:,\-]+$/, '')
    .trim();
}

export function loadShareTemplate(): string {
  try {
    return localStorage.getItem(COPY_KEY) || DEFAULT_SHARE_TEMPLATE;
  } catch {
    return DEFAULT_SHARE_TEMPLATE;
  }
}

export function saveShareTemplate(template: string): void {
  try {
    localStorage.setItem(COPY_KEY, template);
  } catch {
    // Private mode / blocked storage: the default copy still works.
  }
}
