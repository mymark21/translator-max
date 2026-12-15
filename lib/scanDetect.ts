/**
 * Scan detection: does a PDF body carry a usable text layer?
 *
 * A scanned page exposes no text items to pdf.js, so `extractPdfLayout` yields
 * zero blocks for it. Such documents cannot go through the layout-preserving
 * export and are sent through the vision path instead, which reflows the
 * translation rather than reproducing the original layout.
 *
 * Pure functions, no imports: the caller passes whatever page models it has.
 */

export interface ScanDetectPage {
  /** Layout blocks extracted from the page. Empty means no text layer. */
  blocks: unknown[];
  /** Character count for the page. Derived from block text when omitted. */
  chars?: number;
}

/** Below these, an extraction is treated as noise rather than real text. */
const MIN_TOTAL_CHARS = 50;
const MIN_AVERAGE_CHARS_PER_PAGE = 20;

function pageChars(page: ScanDetectPage): number {
  if (typeof page.chars === 'number' && Number.isFinite(page.chars)) {
    return Math.max(0, page.chars);
  }
  let total = 0;
  for (const block of page.blocks) {
    const text = (block as { text?: unknown })?.text;
    if (typeof text === 'string') total += text.length;
  }
  return total;
}

/**
 * True when the document has no meaningful text layer: every page is empty of
 * blocks, or the whole document is under 50 characters and averages under 20
 * characters per page.
 */
export function isScannedDocument(pages: ScanDetectPage[]): boolean {
  if (!Array.isArray(pages) || pages.length === 0) return false;

  if (pages.every((page) => !Array.isArray(page.blocks) || page.blocks.length === 0)) {
    return true;
  }

  const totalChars = pages.reduce((sum, page) => sum + pageChars(page), 0);
  const averageChars = totalChars / pages.length;
  return totalChars < MIN_TOTAL_CHARS && averageChars < MIN_AVERAGE_CHARS_PER_PAGE;
}

/**
 * Copy for the UI when the scan path is chosen. States plainly that layout and
 * images are not kept, without promising fidelity.
 */
export const SCAN_MODE_NOTICE =
  'This PDF looks like a scan with no text layer, so it is translated as reflowed text. ' +
  'The original layout, images, charts and stamps are not kept.';
