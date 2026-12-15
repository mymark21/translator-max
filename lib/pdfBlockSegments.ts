/**
 * Block-level segmentation for layout-preserving PDF translation.
 *
 * The layout exporter can only place a paragraph correctly when it knows which
 * layout block that paragraph came from. Page-level text loses that mapping, so
 * the PDF flow translates one numbered segment per layout block and maps the
 * results straight back by index.
 *
 * Pure logic only — no pdf-lib, no DOM.
 */

import type { PdfLayoutDoc } from './pdfLayout';

export interface BlockSegment {
  /** 1-based page number in the source document. */
  page: number;
  /** Index of the block inside that page's block array. */
  blockIndex: number;
  text: string;
}

/**
 * Collects the layout blocks of the pages that will actually be translated.
 * Pages beyond `maxPages` are never sent to the model (that is what saves
 * tokens and what the mask covers).
 */
export function buildBlockSegments(
  layout: PdfLayoutDoc,
  maxPages: number
): BlockSegment[] {
  const limit = Math.max(1, Math.min(layout.pages.length, maxPages));
  const segments: BlockSegment[] = [];
  for (let p = 0; p < limit; p++) {
    const blocks = layout.pages[p]?.blocks ?? [];
    for (let b = 0; b < blocks.length; b++) {
      // 旋转文本（竖排印章、侧边栏）不送翻译：它无法按横排重排回原处。
      if (blocks[b].rotated) continue;
      const text = (blocks[b].text ?? '').trim();
      if (text) segments.push({ page: p + 1, blockIndex: b, text });
    }
  }
  return segments;
}

/**
 * Parses the model output of a segmented translation back into block order.
 * Returns null when the model did not keep the markers, so callers can fall
 * back instead of silently misplacing text.
 */
export function parseSegmentedOutput(
  raw: string,
  expectedCount: number
): string[] | null {
  if (!raw || expectedCount <= 0) return null;

  const byIndex = new Map<number, string>();
  const re = /\[\[\s*(\d+)\s*\]\]\s*([\s\S]*?)(?=\n?\s*\[\[\s*\d+\s*\]\]|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const n = Number(m[1]);
    const body = m[2].replace(/\s+$/g, '').trim();
    if (n >= 1 && n <= expectedCount) byIndex.set(n, body);
  }

  if (byIndex.size === expectedCount) {
    const out: string[] = [];
    for (let i = 1; i <= expectedCount; i++) out.push(byIndex.get(i) ?? '');
    return out;
  }

  return null;
}

/**
 * Flat document text assembled from per-block translations, used for the
 * text/Markdown downloads and for on-screen output.
 */
export function assembleFlatText(
  segments: BlockSegment[],
  translations: string[]
): string {
  const parts: string[] = [];
  let page = -1;
  for (let i = 0; i < segments.length; i++) {
    const t = (translations[i] ?? '').trim();
    if (!t) continue;
    if (segments[i].page !== page) {
      if (page !== -1) parts.push('');
      page = segments[i].page;
    }
    parts.push(t);
  }
  return parts.join('\n');
}

/** Shape consumed by `exportLayoutPdf`. */
export function toBlockTranslations(
  segments: BlockSegment[],
  translations: string[]
): Array<{ page: number; blockIndex: number; text: string }> {
  const out: Array<{ page: number; blockIndex: number; text: string }> = [];
  for (let i = 0; i < segments.length; i++) {
    const text = (translations[i] ?? '').trim();
    if (!text) continue;
    out.push({ page: segments[i].page, blockIndex: segments[i].blockIndex, text });
  }
  return out;
}
