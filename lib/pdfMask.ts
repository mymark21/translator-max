/**
 * Pure calculation and copy definition for untranslated PDF page mask overlay.
 *
 * NOTE: DO NOT import pdf-lib in this file. This file must remain pure logic
 * and geometry computation, safe for both browser and server environments.
 */

export interface MaskCopy {
  title: string;
  body1: string;
  body2: string;
  cta: string;
  brand: string;
  /** @deprecated Kept for backward compatibility */
  body?: string;
}

/**
 * Copy is always English: the exported PDF outlives the request that produced
 * it and can be opened by anyone, so there is no reliable per-viewer locale to
 * translate into. English is the safe common denominator.
 */
export function buildMaskCopy(args: {
  pageNumber: number;
  totalPages: number;
  freeLimit: number;
}): MaskCopy {
  const body1 = `The free plan translates the first ${args.freeLimit} pages.`;
  const body2 = `This document has ${args.totalPages} pages.`;
  return {
    title: `Page ${args.pageNumber} not translated`,
    body1,
    body2,
    body: `${body1} ${body2}`,
    cta: 'Upgrade to Pro to translate 50 pages a day',
    brand: 'TranslatorMax',
  };
}

/**
 * Concatenates all copy strings to be drawn across mask pages for font subsetting.
 */
export function maskSubsetText(copies: MaskCopy[]): string {
  const parts: string[] = [];
  for (const c of copies) {
    parts.push(c.title, c.body1, c.body2, c.cta, c.brand);
  }
  return parts.join('\n');
}

export interface MaskLineSpec {
  text: string;
  size: number;
  color: [number, number, number];
  align: 'center';
}

export interface MaskGeometry {
  veilOpacity: number;
  scrimOpacity?: number;
  card: { x: number; y: number; width: number; height: number };
  lines: Array<MaskLineSpec & { baselineY: number }>;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function computeMaskGeometry(
  pageWidth: number,
  pageHeight: number,
  copy: MaskCopy,
  measure: (text: string, size: number) => number
): MaskGeometry {
  const cardWidth = round2(Math.min(pageWidth * 0.72, 360));
  const cardX = round2((pageWidth - cardWidth) / 2);

  // Fit text to the card minus its horizontal padding.
  const maxWidth = Math.max(0, cardWidth - 56);

  const fitSize = (text: string, initialSize: number): number => {
    const w = measure(text, initialSize);
    if (w > maxWidth && maxWidth > 0 && w > 0) {
      const scaled = initialSize * (maxWidth / w);
      return round2(Math.max(7, scaled));
    }
    return round2(initialSize);
  };

  const titleSize = fitSize(copy.title, 18);
  const body1Size = fitSize(copy.body1, 10.5);
  const body2Size = fitSize(copy.body2, 10.5);
  const ctaSize = fitSize(copy.cta, 12);
  const brandSize = fitSize(copy.brand, 8);

  // Line spacing: title->body1 26pt, body1->body2 16pt, body2->cta 24pt
  const gapTitleBody1 = 26;
  const gapBody1Body2 = 16;
  const gapBody2Cta = 24;

  const titleAscent = titleSize * 0.78;
  const ctaDescent = ctaSize * 0.25;
  const contentHeight =
    titleAscent +
    gapTitleBody1 +
    body1Size +
    gapBody1Body2 +
    body2Size +
    gapBody2Cta +
    ctaDescent;

  const cardHeight = round2(
    Math.min(
      Math.max(contentHeight + 56, 120),
      Math.min(pageHeight * 0.4, 260)
    )
  );
  const cardY = round2((pageHeight - cardHeight) / 2);

  const cardCenterY = cardY + cardHeight / 2;
  const titleY = round2(cardCenterY + contentHeight / 2 - titleAscent);
  const body1Y = round2(titleY - gapTitleBody1 - body1Size);
  const body2Y = round2(body1Y - gapBody1Body2 - body2Size);
  const ctaY = round2(body2Y - gapBody2Cta);
  const brandY = round2(cardY - 14);

  return {
    veilOpacity: 0.38,
    scrimOpacity: 0.38,
    card: {
      x: cardX,
      y: cardY,
      width: cardWidth,
      height: cardHeight,
    },
    lines: [
      {
        text: copy.title,
        size: titleSize,
        color: [17 / 255, 24 / 255, 39 / 255],
        align: 'center',
        baselineY: titleY,
      },
      {
        text: copy.body1,
        size: body1Size,
        color: [107 / 255, 114 / 255, 128 / 255],
        align: 'center',
        baselineY: body1Y,
      },
      {
        text: copy.body2,
        size: body2Size,
        color: [107 / 255, 114 / 255, 128 / 255],
        align: 'center',
        baselineY: body2Y,
      },
      {
        text: copy.cta,
        size: ctaSize,
        color: [79 / 255, 70 / 255, 229 / 255],
        align: 'center',
        baselineY: ctaY,
      },
      {
        text: copy.brand,
        size: brandSize,
        color: [154 / 255, 161 / 255, 173 / 255],
        align: 'center',
        baselineY: brandY,
      },
    ],
  };
}
