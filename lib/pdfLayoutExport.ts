import type { PDFPage, Color } from 'pdf-lib';
import type {
  BlockAlign,
  LayoutBlock,
  LayoutLine,
  LayoutPage,
  PdfLayoutDoc,
} from './pdfLayout';
import {
  buildMaskCopy,
  computeMaskGeometry,
  maskSubsetText,
  type MaskCopy,
} from './pdfMask';
import {
  rasterBlurredPage,
  rasterPage,
  type RasterPageResult,
} from './pdfPageRaster';
import { splitTextRuns, makeRunMeasurer } from './pdfTextRuns';

export interface LayoutExportOptions {
  sourceFile: File;
  layout: PdfLayoutDoc;
  translatedText: string;
  onProgress?: (stage: string) => void;
  maskFromPage?: number;
  /**
   * Per-layout-block translations. When present, the exporter places each
   * translation into its own block instead of distributing paragraphs, which is
   * what keeps headings, table cells and bullets where they belong.
   */
  blockTranslations?: Array<{ page: number; blockIndex: number; text: string }>;
  /**
   * Coverage audit. Receives every original text line on a translated page that
   * no erase rectangle covered, so a leftover English line can be reported
   * instead of silently showing through. Purely diagnostic: it never changes
   * what is drawn.
   */
  onUncoveredLines?: (lines: UncoveredLine[]) => void;
}

/**
 * One source text line that survived the export. `no_erase_rect` means nothing
 * was painted over the line at all (its block carried no translation); a
 * partial erase means rectangles covered its band but not its whole width or
 * height.
 */
export interface UncoveredLine {
  /** 1-based page number. */
  page: number;
  x: number;
  y: number;
  width: number;
  /** Leading characters of the source line, enough to find it in a render. */
  text: string;
  reason: 'no_erase_rect' | 'partial_erase';
}

/** Characters of the source line kept in an audit record. */
const UNCOVERED_TEXT_PREVIEW = 40;
/** Slack for rectangle edges: erase boxes are derived from the same line box. */
const UNCOVERED_EDGE_TOLERANCE = 0.75;

export interface BlockGroup {
  rect: { x: number; y: number; width: number; height: number };
  text: string;
  fontSize: number;
  lineHeight: number;
  topBaseline: number;
  /** Original alignment of the source block; undefined behaves as 'left'. */
  align?: BlockAlign;
  /** Original source lines, used for per-line background sampling. */
  sourceLines?: LayoutLine[];
}

/**
 * Normalizes \r\n to \n.
 * Tries splitting by /\n\s*\n/; if that produces > 1 paragraphs, uses them.
 * Otherwise falls back to splitting by /\n/.
 * Filters out empty paragraphs and trims each paragraph.
 */
export function splitTranslatedParagraphs(text: string): string[] {
  if (!text) return [];
  const normalized = text.replace(/\r\n/g, '\n');
  const doubleParts = normalized
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (doubleParts.length > 1) {
    return doubleParts;
  }

  return normalized
    .split(/\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

function calculateMedian(numbers: number[]): number {
  if (numbers.length === 0) return 12;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

/**
 * Distributes P paragraphs across B blocks according to weighting and grouping rules.
 */
export function groupBlocksForParagraphs(
  blocks: LayoutBlock[],
  paragraphs: string[]
): BlockGroup[] {
  const P = paragraphs.length;
  const B = blocks.length;

  if (P === 0 || B === 0) {
    return [];
  }

  // Branch 1: P >= B
  if (P >= B) {
    const counts = new Array<number>(B).fill(1);
    const remaining = P - B;

    if (remaining > 0) {
      const totalChars = blocks.reduce(
        (sum, b) => sum + (b.text ? b.text.length : 0),
        0
      );

      if (totalChars > 0) {
        const ideals = blocks.map(
          (b) => (remaining * (b.text ? b.text.length : 0)) / totalChars
        );
        const baseExtra = ideals.map((v) => Math.floor(v));
        for (let i = 0; i < B; i++) {
          counts[i] += baseExtra[i];
        }

        let left = remaining - baseExtra.reduce((a, b) => a + b, 0);
        const remainders = ideals.map((v, i) => ({
          idx: i,
          rem: v - baseExtra[i],
        }));

        remainders.sort((a, b) => {
          if (Math.abs(b.rem - a.rem) > 1e-6) {
            return b.rem - a.rem;
          }
          return b.idx - a.idx;
        });

        for (let k = 0; k < remainders.length && left > 0; k++) {
          counts[remainders[k].idx]++;
          left--;
        }

        let endIdx = B - 1;
        while (left > 0) {
          counts[endIdx]++;
          left--;
          endIdx = (endIdx - 1 + B) % B;
        }
      } else {
        const base = Math.floor(remaining / B);
        for (let i = 0; i < B; i++) {
          counts[i] += base;
        }
        let left = remaining - base * B;
        let endIdx = B - 1;
        while (left > 0) {
          counts[endIdx]++;
          left--;
          endIdx--;
        }
      }
    }

    let pOffset = 0;
    const groups: BlockGroup[] = [];

    for (let i = 0; i < B; i++) {
      const block = blocks[i];
      const count = counts[i];
      const assignedParas = paragraphs.slice(pOffset, pOffset + count);
      pOffset += count;

      const topBaseline =
        block.lines && block.lines.length > 0 && typeof block.lines[0].y === 'number'
          ? block.lines[0].y
          : block.y + block.height;

      groups.push({
        rect: {
          x: block.x,
          y: block.y,
          width: block.width,
          height: block.height,
        },
        text: assignedParas.join('\n'),
        fontSize: block.fontSize > 0 ? block.fontSize : 12,
        lineHeight: block.lineHeight > 0 ? block.lineHeight : 14,
        topBaseline,
        align: block.align,
        sourceLines: block.lines,
      });
    }

    return groups;
  }

  // Branch 2: P < B
  const baseGroupSize = Math.floor(B / P);
  const extraCount = B % P;
  const groups: BlockGroup[] = [];

  let bOffset = 0;
  for (let g = 0; g < P; g++) {
    const size = baseGroupSize + (g < extraCount ? 1 : 0);
    const subBlocks = blocks.slice(bOffset, bOffset + size);
    bOffset += size;

    const minX = Math.min(...subBlocks.map((b) => b.x));
    const maxX = Math.max(...subBlocks.map((b) => b.x + b.width));
    const minY = Math.min(...subBlocks.map((b) => b.y));
    const maxTopY = Math.max(
      ...subBlocks.map((b) =>
        b.lines && b.lines.length > 0 && typeof b.lines[0].y === 'number'
          ? b.lines[0].y + (b.lines[0].height || 0)
          : b.y + b.height
      )
    );

    const topBaseline = Math.max(
      ...subBlocks.map((b) =>
        b.lines && b.lines.length > 0 && typeof b.lines[0].y === 'number'
          ? b.lines[0].y
          : b.y + b.height
      )
    );

    const fontSizes = subBlocks
      .map((b) => b.fontSize)
      .filter((s) => typeof s === 'number' && s > 0);
    const lineHeights = subBlocks
      .map((b) => b.lineHeight)
      .filter((h) => typeof h === 'number' && h > 0);

    groups.push({
      rect: {
        x: minX,
        y: minY,
        width: Math.max(0, maxX - minX),
        height: Math.max(0, maxTopY - minY),
      },
      text: paragraphs[g],
      fontSize: fontSizes.length > 0 ? calculateMedian(fontSizes) : 12,
      lineHeight: lineHeights.length > 0 ? calculateMedian(lineHeights) : 14,
      topBaseline,
      align: subBlocks[0]?.align,
      sourceLines: subBlocks.flatMap((b) => b.lines || []),
    });
  }

  return groups;
}


/**
 * One drawing group per layout block, carrying that block's own translation.
 * Blocks without a translation are left untouched (their original text shows
 * through only if the page is not masked).
 */
function buildGroupsFromBlockTranslations(
  pages: LayoutPage[],
  translations: Array<{ page: number; blockIndex: number; text: string }>
): BlockGroup[][] {
  const byKey = new Map<string, string>();
  for (const t of translations) {
    byKey.set(`${t.page}:${t.blockIndex}`, t.text);
  }

  return pages.map((page, idx) => {
    const groups: BlockGroup[] = [];
    const blocks = page.blocks || [];
    for (let bi = 0; bi < blocks.length; bi++) {
      const b = blocks[bi];
      // 旋转文本保留原矢量字形：既不擦除也不重绘。
      if (b.rotated) continue;
      const text = (byKey.get(`${idx + 1}:${bi}`) || '').trim();
      if (!text) continue;
      const hasLine = b.lines && b.lines.length > 0 && typeof b.lines[0].y === 'number';
      const topBaseline = hasLine ? b.lines[0].y : b.y + b.height;
      const topY = hasLine
        ? b.lines[0].y + (b.lines[0].height || 0)
        : b.y + b.height;
      groups.push({
        rect: {
          x: b.x,
          y: b.y,
          width: Math.max(0, b.width),
          height: Math.max(b.height, topY - b.y),
        },
        text,
        fontSize: typeof b.fontSize === 'number' && b.fontSize > 0 ? b.fontSize : 12,
        lineHeight:
          typeof b.lineHeight === 'number' && b.lineHeight > 0 ? b.lineHeight : 14,
        topBaseline,
        align: b.align,
        sourceLines: b.lines,
      });
    }
    return groups;
  });
}

function isCjkCode(code: number): boolean {
  return (
    (code >= 0x1100 && code <= 0x11ff) ||
    (code >= 0x2e80 && code <= 0x2fdf) ||
    (code >= 0x3000 && code <= 0x9fff) ||
    (code >= 0xac00 && code <= 0xd7af) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xff00 && code <= 0xffef) ||
    (code >= 0x20000 && code <= 0x2fa1f)
  );
}

function tokenizeParagraph(text: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < text.length) {
    const code = text.codePointAt(i)!;
    const len = code > 0xffff ? 2 : 1;
    const char = text.slice(i, i + len);

    if (isCjkCode(code)) {
      tokens.push(char);
      i += len;
    } else if (/\s/.test(char)) {
      let ws = char;
      i += len;
      while (i < text.length) {
        const nextCode = text.codePointAt(i)!;
        const nextLen = nextCode > 0xffff ? 2 : 1;
        const nextChar = text.slice(i, i + nextLen);
        if (/\s/.test(nextChar)) {
          ws += nextChar;
          i += nextLen;
        } else {
          break;
        }
      }
      tokens.push(ws);
    } else {
      let word = char;
      i += len;
      while (i < text.length) {
        const nextCode = text.codePointAt(i)!;
        const nextLen = nextCode > 0xffff ? 2 : 1;
        const nextChar = text.slice(i, i + nextLen);
        if (isCjkCode(nextCode) || /\s/.test(nextChar)) {
          break;
        }
        word += nextChar;
        i += nextLen;
      }
      tokens.push(word);
    }
  }
  return tokens;
}

function isSingleCjkToken(token: string): boolean {
  const chars = Array.from(token);
  if (chars.length !== 1) return false;
  const code = chars[0].codePointAt(0);
  return code !== undefined && isCjkCode(code);
}

/**
 * CJK 没有词间空格，逐字折行会把「谷歌研究院」切成「谷歌研 / 究院」。窄块
 * （作者栏、表格单元）里这种做法尤其难看。把能整段放进一行的短 CJK 词合并成
 * 一个 token，折行时就只能在词边界断开；长串仍然退回逐字，普通中文段落的
 * 折行结果因此保持不变。
 */
const MAX_CJK_WORD_CHARS = 8;

function mergeCjkRuns(
  tokens: string[],
  measureWidth: (s: string) => number,
  maxWidth: number
): string[] {
  if (tokens.length === 0) return tokens;
  const merged: string[] = [];

  for (let i = 0; i < tokens.length; ) {
    if (!isSingleCjkToken(tokens[i])) {
      merged.push(tokens[i]);
      i++;
      continue;
    }

    let end = i;
    let run = '';
    while (end < tokens.length && isSingleCjkToken(tokens[end])) {
      run += tokens[end];
      end++;
    }

    const runChars = Array.from(run).length;
    if (runChars <= MAX_CJK_WORD_CHARS && measureWidth(run) <= maxWidth) {
      merged.push(run);
    } else {
      for (let k = i; k < end; k++) merged.push(tokens[k]);
    }
    i = end;
  }

  return merged;
}

// ---------------------------------------------------------------------------
// CJK line-breaking rules (禁则 / kinsoku shori).
//
// Wrapping alone can leave a closing punctuation mark at the start of a line
// or an opening bracket at the end. These rules move whole characters between
// adjacent lines of the same paragraph, so the line count never changes and
// the shrink-to-fit loop in layoutTextInBox stays stable.
// ---------------------------------------------------------------------------

/** Punctuation that may not open a CJK line. */
const LINE_START_FORBIDDEN = new Set(
  '。，、；：？！）〕】」』〉》”’%‰℃·…～'.split('')
);

/**
 * ASCII punctuation is only forbidden at a line start when it really ends a
 * phrase; otherwise the "." of "2.37" or of a URL would be dragged upwards.
 */
const LINE_START_FORBIDDEN_ASCII = new Set([
  '.', ',', ';', ':', '!', '?', ')', ']', '}',
]);

/** Opening brackets / quotes that may not close a line. */
const LINE_END_FORBIDDEN = new Set('（〔【「『〈《“‘'.split(''));

/** A line may hang at most 6% wider than its box to absorb a moved mark. */
const KINSOKU_OVERFLOW_FACTOR = 1.06;
/** Safety cap for the iterative fix-point passes. */
const KINSOKU_MAX_PASSES = 8;

function isForbiddenLineStart(line: string): boolean {
  if (!line) return false;
  const lead = line[0];
  if (LINE_START_FORBIDDEN.has(lead)) return true;
  if (LINE_START_FORBIDDEN_ASCII.has(lead)) {
    // Phrase-final only: a blank follows, or nothing else is left in the line.
    return line.length === 1 || /\s/.test(line[1]);
  }
  return false;
}

function isForbiddenLineEnd(line: string): boolean {
  return line.length > 0 && LINE_END_FORBIDDEN.has(line.slice(-1));
}

export function applyCjkLineBreakRules(
  lines: string[],
  maxWidth: number,
  measureWidth: (s: string) => number
): string[] {
  if (lines.length <= 1) return lines;

  const out = [...lines];
  const overflowLimit = Math.max(1, maxWidth) * KINSOKU_OVERFLOW_FACTOR;

  for (let pass = 0; pass < KINSOKU_MAX_PASSES; pass++) {
    let changed = false;

    // 行尾禁则: an opening bracket must not terminate a line, so push it to
    // the next line. This shortens the line, so it is always safe.
    for (let i = 0; i < out.length - 1; i++) {
      while (out[i].length > 1 && isForbiddenLineEnd(out[i])) {
        const ch = out[i].slice(-1);
        out[i] = out[i].slice(0, -1);
        out[i + 1] = ch + out[i + 1];
        changed = true;
      }
    }

    // 行首禁则: lift a leading punctuation mark onto the previous line. The
    // previous line may hang by at most one character and at most 6%.
    for (let i = 1; i < out.length; i++) {
      while (
        out[i].length > 0 &&
        out[i - 1].length > 0 &&
        isForbiddenLineStart(out[i])
      ) {
        const ch = out[i][0];
        const candidate = out[i - 1] + ch;
        const limit = Math.min(
          overflowLimit,
          maxWidth + measureWidth(ch)
        );
        if (measureWidth(candidate) > limit) break;
        out[i - 1] = candidate;
        out[i] = out[i].slice(1);
        changed = true;
      }
    }

    if (!changed) break;
  }

  return out;
}

function wrapText(
  text: string,
  measureWidth: (s: string) => number,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const allLines: string[] = [];
  const safeMaxWidth = Math.max(1, maxWidth);

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const pText = paragraphs[pIdx];
    if (pText.length === 0) {
      allLines.push('');
      continue;
    }

    const tokens = mergeCjkRuns(
      tokenizeParagraph(pText),
      (s) => measureWidth(s),
      safeMaxWidth
    );
    const paraLines: string[] = [];
    let currentLine = '';

    for (let t = 0; t < tokens.length; t++) {
      const token = tokens[t];

      if (currentLine === '' && /^\s+$/.test(token)) {
        continue;
      }

      const testLine = currentLine + token;
      if (measureWidth(testLine) <= safeMaxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine !== '') {
          paraLines.push(currentLine);
          currentLine = '';
          if (/^\s+$/.test(token)) {
            continue;
          }
        }

        if (measureWidth(token) <= safeMaxWidth) {
          currentLine = token;
        } else {
          let forced = '';
          let j = 0;
          while (j < token.length) {
            const code = token.codePointAt(j)!;
            const len = code > 0xffff ? 2 : 1;
            const ch = token.slice(j, j + len);
            j += len;

            if (measureWidth(forced + ch) <= safeMaxWidth) {
              forced += ch;
            } else {
              if (forced.length > 0) {
                paraLines.push(forced);
                forced = ch;
              } else {
                paraLines.push(ch);
                forced = '';
              }
            }
          }
          if (forced.length > 0) {
            currentLine = forced;
          }
        }
      }
    }

    if (currentLine.length > 0) {
      paraLines.push(currentLine);
    }

    // Apply 禁则 per paragraph so punctuation never travels across a
    // paragraph break (where the first line has nowhere to move to).
    allLines.push(
      ...applyCjkLineBreakRules(paraLines, safeMaxWidth, measureWidth)
    );
  }

  return allLines.length > 0 ? allLines : [''];
}

/**
 * Line wraps and adapts font size to fit text inside the designated box.
 */
export function layoutTextInBox(
  text: string,
  box: { width: number; height: number },
  startFontSize: number,
  startLineHeight: number,
  measure: (s: string, size: number) => number,
  opts?: { minFontSize?: number; maxOverflowFactor?: number }
): { lines: string[]; fontSize: number; lineHeight: number } {
  const minFontSize = Math.max(4, opts?.minFontSize ?? 6);
  const maxOverflowFactor = opts?.maxOverflowFactor ?? 1;

  const validStartFontSize = startFontSize > 0 ? startFontSize : 12;
  const initialFontSize = Math.max(validStartFontSize, minFontSize);
  const initialLineHeight =
    startLineHeight > 0 ? startLineHeight : initialFontSize * 1.2;

  let currentFontSize = initialFontSize;
  let bestResult: { lines: string[]; fontSize: number; lineHeight: number } | null =
    null;

  while (currentFontSize >= minFontSize - 1e-4) {
    const currentLineHeight =
      (initialLineHeight * currentFontSize) / initialFontSize;
    const lines = wrapText(text, (s) => measure(s, currentFontSize), box.width);
    const totalHeight = lines.length * currentLineHeight;

    bestResult = {
      lines,
      fontSize: currentFontSize,
      lineHeight: currentLineHeight,
    };

    if (totalHeight <= box.height * maxOverflowFactor) {
      return bestResult;
    }

    currentFontSize -= 0.5;
  }

  return (
    bestResult ?? {
      lines: wrapText(text, (s) => measure(s, minFontSize), box.width),
      fontSize: minFontSize,
      lineHeight: (initialLineHeight * minFontSize) / initialFontSize,
    }
  );
}

function distributeParagraphsToPages(
  paragraphs: string[],
  pages: LayoutPage[]
): string[][] {
  const P = paragraphs.length;
  const numPages = pages.length;
  const pageAllocations: string[][] = Array.from({ length: numPages }, () => []);

  const pageBlockCounts = pages.map((p) => p.blocks?.length || 0);
  const totalBlocks = pageBlockCounts.reduce((a, b) => a + b, 0);

  if (totalBlocks === 0 || P === 0) {
    return pageAllocations;
  }

  const counts = new Array<number>(numPages).fill(0);
  const activePages = pageBlockCounts
    .map((cnt, idx) => ({ idx, cnt }))
    .filter((p) => p.cnt > 0);

  if (P >= activePages.length) {
    for (const p of activePages) {
      counts[p.idx] = 1;
    }
    const remaining = P - activePages.length;
    if (remaining > 0) {
      const ideals = activePages.map((p) => (remaining * p.cnt) / totalBlocks);
      const floors = ideals.map((v) => Math.floor(v));
      for (let i = 0; i < activePages.length; i++) {
        counts[activePages[i].idx] += floors[i];
      }
      let left = remaining - floors.reduce((a, b) => a + b, 0);
      const remainders = ideals.map((v, i) => ({
        pageIdx: activePages[i].idx,
        rem: v - floors[i],
      }));
      remainders.sort((a, b) => {
        if (Math.abs(b.rem - a.rem) > 1e-6) return b.rem - a.rem;
        return b.pageIdx - a.pageIdx;
      });
      for (let k = 0; k < remainders.length && left > 0; k++) {
        counts[remainders[k].pageIdx]++;
        left--;
      }
      let idx = activePages.length - 1;
      while (left > 0) {
        counts[activePages[idx].idx]++;
        left--;
        idx = (idx - 1 + activePages.length) % activePages.length;
      }
    }
  } else {
    for (let i = 0; i < P; i++) {
      counts[activePages[i].idx] = 1;
    }
  }

  let pOffset = 0;
  for (let i = 0; i < numPages; i++) {
    const count = counts[i];
    if (count > 0) {
      pageAllocations[i] = paragraphs.slice(pOffset, pOffset + count);
      pOffset += count;
    }
  }

  return pageAllocations;
}

function base64ToUint8Array(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// ---------------------------------------------------------------------------
// Background / text colour sampling from a rasterised source page.
//
// PDF user space is measured in points with the origin at the bottom-left;
// the raster is pixels with the origin at the top-left, so y is flipped.
// ---------------------------------------------------------------------------

type Rgb = [number, number, number];

interface LineColors {
  background: Rgb;
  text: Rgb;
}

interface ColorSample {
  r: number;
  g: number;
  b: number;
  /** Perceived luminance in 0..1. */
  lum: number;
}

interface PixelBounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface PdfRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const SAMPLE_PAD_PT = 2;
const MAX_SAMPLES_PER_REGION = 4000;
const MIN_RING_SAMPLES = 24;
const MIN_CONTRAST = 0.35;
const WHITE: Rgb = [1, 1, 1];
const BLACK: Rgb = [0, 0, 0];

/** Leading list markers (vector bullets) live this close to the block edge. */
const MARKER_BAND_FONT_FACTOR = 1.2;
/** A band needs at least this much ink before we read it as a marker. */
const MARKER_MIN_INK_RATIO = 0.01;
/**
 * Ink that runs down (almost) the whole band is a rule or a filled cell, not a
 * bullet, so it must not widen the erase strip.
 */
const MARKER_MAX_ROW_COVERAGE = 0.7;
/** Per-channel distance from the sampled background that counts as ink. */
const INK_CHANNEL_THRESHOLD = 38;

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function medianOf(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function luminance01(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function pdfRectToPixelBounds(
  rect: PdfRect,
  pageHeightPt: number,
  raster: RasterPageResult
): PixelBounds {
  const { scale, width, height } = raster;
  return {
    x0: clampNumber(Math.floor(rect.left * scale), 0, width),
    x1: clampNumber(Math.ceil(rect.right * scale), 0, width),
    y0: clampNumber(Math.floor((pageHeightPt - rect.top) * scale), 0, height),
    y1: clampNumber(Math.ceil((pageHeightPt - rect.bottom) * scale), 0, height),
  };
}

function sampleStride(bounds: PixelBounds): number {
  const area = Math.max(1, (bounds.x1 - bounds.x0) * (bounds.y1 - bounds.y0));
  return Math.max(1, Math.ceil(Math.sqrt(area / MAX_SAMPLES_PER_REGION)));
}

/**
 * Reads one RGBA pixel and composites it over white. pdf.js leaves unpainted
 * page areas transparent; a transparent pixel means white paper.
 */
function readPixel(
  data: Uint8ClampedArray,
  index: number
): { r: number; g: number; b: number } {
  const alpha = data[index + 3] / 255;
  if (alpha >= 1) {
    return { r: data[index], g: data[index + 1], b: data[index + 2] };
  }
  const over = (channel: number) => channel * alpha + 255 * (1 - alpha);
  return {
    r: over(data[index]),
    g: over(data[index + 1]),
    b: over(data[index + 2]),
  };
}

function collectCoreSamples(
  raster: RasterPageResult,
  bounds: PixelBounds
): ColorSample[] {
  const { data, width } = raster;
  const stride = sampleStride(bounds);
  const samples: ColorSample[] = [];

  for (let y = bounds.y0; y < bounds.y1; y += stride) {
    for (let x = bounds.x0; x < bounds.x1; x += stride) {
      const pixel = readPixel(data, (y * width + x) * 4);
      samples.push({
        r: pixel.r,
        g: pixel.g,
        b: pixel.b,
        lum: luminance01(pixel.r / 255, pixel.g / 255, pixel.b / 255),
      });
    }
  }

  return samples;
}

function collectRingSamples(
  raster: RasterPageResult,
  outer: PixelBounds,
  inner: PixelBounds
): { r: number[]; g: number[]; b: number[] } {
  const { data, width } = raster;
  const stride = sampleStride(outer);
  const r: number[] = [];
  const g: number[] = [];
  const b: number[] = [];

  for (let y = outer.y0; y < outer.y1; y += stride) {
    for (let x = outer.x0; x < outer.x1; x += stride) {
      const insideCore =
        x >= inner.x0 && x < inner.x1 && y >= inner.y0 && y < inner.y1;
      if (insideCore) continue;
      const pixel = readPixel(data, (y * width + x) * 4);
      r.push(pixel.r);
      g.push(pixel.g);
      b.push(pixel.b);
    }
  }

  return { r, g, b };
}

function medianRgb(r: number[], g: number[], b: number[]): Rgb {
  return [medianOf(r) / 255, medianOf(g) / 255, medianOf(b) / 255];
}

/** Median of the brightest `fraction` of samples — the page-edge fallback. */
function brightestMedianRgb(
  samples: ColorSample[],
  fraction: number
): Rgb {
  const sorted = [...samples].sort((a, b) => b.lum - a.lum);
  const take = Math.max(1, Math.floor(sorted.length * fraction));
  const pick = sorted.slice(0, take);
  return [
    medianOf(pick.map((s) => s.r)) / 255,
    medianOf(pick.map((s) => s.g)) / 255,
    medianOf(pick.map((s) => s.b)) / 255,
  ];
}

/**
 * For a single original text line: sample the background just outside its
 * box, then infer the ink colour from the strongest contrast cluster inside
 * it (darkest 5% on a light background, brightest 5% on a dark one).
 */
function sampleLineColors(
  raster: RasterPageResult,
  pageHeightPt: number,
  line: LayoutLine,
  fallbackFontSize: number
): LineColors {
  const fallback: LineColors = { background: WHITE, text: BLACK };
  if (!raster.data || raster.width <= 0 || raster.height <= 0) {
    return fallback;
  }
  if (!(line.width > 0)) {
    return fallback;
  }

  const fontSize =
    line.fontSize > 0
      ? line.fontSize
      : fallbackFontSize > 0
        ? fallbackFontSize
        : 10;
  const lineHeight = Math.max(line.height, fontSize);

  const corePdf: PdfRect = {
    left: line.x,
    right: line.x + line.width,
    top: line.y + lineHeight,
    bottom: line.y - 0.25 * fontSize,
  };
  const outerPdf: PdfRect = {
    left: corePdf.left - SAMPLE_PAD_PT,
    right: corePdf.right + SAMPLE_PAD_PT,
    top: corePdf.top + SAMPLE_PAD_PT,
    bottom: corePdf.bottom - SAMPLE_PAD_PT,
  };

  const core = pdfRectToPixelBounds(corePdf, pageHeightPt, raster);
  const outer = pdfRectToPixelBounds(outerPdf, pageHeightPt, raster);
  if (core.x1 <= core.x0 || core.y1 <= core.y0) {
    return fallback;
  }

  const coreSamples = collectCoreSamples(raster, core);
  if (coreSamples.length === 0) {
    return fallback;
  }

  const ring = collectRingSamples(raster, outer, core);
  const background =
    ring.r.length >= MIN_RING_SAMPLES
      ? medianRgb(ring.r, ring.g, ring.b)
      : brightestMedianRgb(coreSamples, 0.1);

  const bgLum = luminance01(background[0], background[1], background[2]);

  const sortedByLum = [...coreSamples].sort((a, b) => a.lum - b.lum);
  const take = Math.max(1, Math.floor(sortedByLum.length * 0.05));
  const cluster =
    bgLum >= 0.5
      ? sortedByLum.slice(0, take)
      : sortedByLum.slice(sortedByLum.length - take);
  let text: Rgb = [
    medianOf(cluster.map((s) => s.r)) / 255,
    medianOf(cluster.map((s) => s.g)) / 255,
    medianOf(cluster.map((s) => s.b)) / 255,
  ];

  // Contrast guard: if the sampled ink is too close to the background, force
  // the conventional colour for that background instead of an unreadable one.
  const inkLum = luminance01(text[0], text[1], text[2]);
  if (Math.abs(bgLum - inkLum) < MIN_CONTRAST) {
    text = bgLum >= 0.5 ? BLACK : WHITE;
  }

  return { background, text };
}

/** Component-wise median of per-line backgrounds — the block's paper colour. */
function medianBackground(colors: Rgb[]): Rgb {
  if (colors.length === 0) return WHITE;
  return [
    medianOf(colors.map((c) => c[0] * 255)) / 255,
    medianOf(colors.map((c) => c[1] * 255)) / 255,
    medianOf(colors.map((c) => c[2] * 255)) / 255,
  ];
}

/**
 * Nearest block to the right that shares vertical space with `rect`. Used to
 * stop a relaxed box from spilling into the next column.
 */
function limitRightOf(blocks: LayoutBlock[], rect: PdfRect): number {
  let limit = Infinity;
  for (const b of blocks) {
    if (b.x <= rect.left) continue;
    if (b.y >= rect.top || b.y + b.height <= rect.bottom) continue;
    // 上标 ∗ / † 之类的记号块紧贴正文右缘，成不了列边界；把它当成边界会把
    // 译文框锁死在原宽（作者栏里就是这样）。
    const flushMarker =
      b.x - rect.right < 1 && b.width < 2 * Math.max(b.fontSize, 1);
    if (flushMarker) continue;
    if (b.x < limit) limit = b.x;
  }
  return limit;
}

/**
 * Ink statistics for the strip immediately left of a block, where list bullets
 * drawn as vector shapes sit (they never appear in `line.x`).
 */
function measureLeadingBandInk(
  raster: RasterPageResult,
  pageHeightPt: number,
  band: PdfRect,
  background: Rgb
): { inkRatio: number; rowCoverage: number } | null {
  if (!raster.data || raster.width <= 0 || raster.height <= 0) return null;
  const bounds = pdfRectToPixelBounds(band, pageHeightPt, raster);
  if (bounds.x1 <= bounds.x0 || bounds.y1 <= bounds.y0) return null;

  const { data, width } = raster;
  const stride = sampleStride(bounds);
  const bgR = background[0] * 255;
  const bgG = background[1] * 255;
  const bgB = background[2] * 255;

  let total = 0;
  let ink = 0;
  let rows = 0;
  let rowsWithInk = 0;

  for (let y = bounds.y0; y < bounds.y1; y += stride) {
    rows++;
    let rowInk = 0;
    for (let x = bounds.x0; x < bounds.x1; x += stride) {
      const p = readPixel(data, (y * width + x) * 4);
      total++;
      const diff = Math.max(
        Math.abs(p.r - bgR),
        Math.abs(p.g - bgG),
        Math.abs(p.b - bgB)
      );
      if (diff > INK_CHANNEL_THRESHOLD) {
        ink++;
        rowInk++;
      }
    }
    if (rowInk > 0) rowsWithInk++;
  }

  if (total === 0 || rows === 0) return null;
  return { inkRatio: ink / total, rowCoverage: rowsWithInk / rows };
}

/**
 * Left edge to widen the erase strip to (PDF points), or null to keep the
 * default `line.x - 2`. Only returns a value when the strip left of the block
 * holds its own bullet-like ink and no neighbouring block claims that space.
 */
function detectLeadingMarker(
  raster: RasterPageResult,
  pageHeightPt: number,
  rect: PdfRect,
  fontSize: number,
  background: Rgb,
  pageBlocks: LayoutBlock[]
): number | null {
  if (!(fontSize > 0)) return null;
  const bandWidth = MARKER_BAND_FONT_FACTOR * fontSize;
  const band: PdfRect = {
    left: Math.max(0, rect.left - bandWidth),
    right: rect.left,
    top: rect.top,
    bottom: rect.bottom,
  };
  if (band.right <= band.left) return null;

  // Snap down to the raster's pixel grid: an un-snapped edge leaves the
  // anti-aliased fringe of the marker's first pixel column uncovered.
  const eraseLeft =
    raster.scale > 0
      ? Math.floor(band.left * raster.scale) / raster.scale
      : band.left;

  // Another block occupying the strip means the ink belongs to it (e.g. the
  // neighbouring column), so widening would eat foreign text.
  for (const b of pageBlocks) {
    if (b.x + b.width <= eraseLeft || b.x >= band.right) continue;
    if (b.y >= rect.top || b.y + b.height <= rect.bottom) continue;
    return null;
  }

  const stats = measureLeadingBandInk(raster, pageHeightPt, band, background);
  if (!stats) return null;
  if (stats.inkRatio <= MARKER_MIN_INK_RATIO) return null;
  if (stats.rowCoverage > MARKER_MAX_ROW_COVERAGE) return null;

  return eraseLeft;
}

// ---------------------------------------------------------------------------
// Leading-marker geometry sampling.
//
// T-39 erases the vector bullet together with the original line; without a
// redraw a bulleted list turns into plain indented text. The sampled geometry
// (centre, baseline offset, size, colour) is reused to paint one marker per
// reflowed line.
// ---------------------------------------------------------------------------

/** Fewer ink pixels than this cannot describe a marker reliably. */
const MIN_MARKER_INK_PIXELS = 8;
/** Below this width/height ratio a marker is a dash, not a dot. */
const MARKER_DASH_ASPECT = 0.4;
/**
 * A vertical rule or a table border can also be ink in the band. Real markers
 * are roughly one em, so anything far taller/narrower is not a marker.
 */
const MARKER_MAX_FONT_FACTOR = 2;
const MARKER_MIN_ASPECT = 0.15;

interface MarkerGeometry {
  /** Horizontal centre of the marker, PDF points. */
  x: number;
  /** Marker centre Y minus the text baseline, PDF points. */
  dy: number;
  /** Half-size of the marker, PDF points. */
  radius: number;
  /** Ink bounding-box width / height, PDF points. */
  width: number;
  height: number;
  color: Rgb;
  kind: 'circle' | 'dash';
}

/**
 * Reads the marker's shape from the ink in `band`. Returns null when the ink
 * is too sparse or clearly not bullet-shaped, in which case the caller keeps
 * the T-39 "erase but do not redraw" behaviour.
 */
function sampleLeadingMarkerGeometry(
  raster: RasterPageResult,
  pageHeightPt: number,
  band: PdfRect,
  baselineY: number,
  fontSize: number,
  background: Rgb
): MarkerGeometry | null {
  if (!raster.data || raster.width <= 0 || raster.height <= 0) return null;
  const bounds = pdfRectToPixelBounds(band, pageHeightPt, raster);
  if (bounds.x1 <= bounds.x0 || bounds.y1 <= bounds.y0) return null;

  const { data, width, scale } = raster;
  const bgR = background[0] * 255;
  const bgG = background[1] * 255;
  const bgB = background[2] * 255;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const ink: Array<{ r: number; g: number; b: number; d: number }> = [];

  // No subsampling: the band is small and the bbox / centre have to be exact.
  for (let y = bounds.y0; y < bounds.y1; y++) {
    for (let x = bounds.x0; x < bounds.x1; x++) {
      const p = readPixel(data, (y * width + x) * 4);
      const d = Math.max(
        Math.abs(p.r - bgR),
        Math.abs(p.g - bgG),
        Math.abs(p.b - bgB)
      );
      if (d <= INK_CHANNEL_THRESHOLD) continue;
      ink.push({ r: p.r, g: p.g, b: p.b, d });
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (ink.length < MIN_MARKER_INK_PIXELS) return null;

  // Median over the strongest half of the ink: anti-aliased edge pixels blend
  // towards the paper and would otherwise lighten the sampled colour.
  const strongest = [...ink]
    .sort((a, b) => b.d - a.d)
    .slice(0, Math.max(1, Math.ceil(ink.length / 2)));
  const color: Rgb = [
    medianOf(strongest.map((s) => s.r)) / 255,
    medianOf(strongest.map((s) => s.g)) / 255,
    medianOf(strongest.map((s) => s.b)) / 255,
  ];

  const widthPt = (maxX - minX + 1) / scale;
  const heightPt = (maxY - minY + 1) / scale;
  const aspect = widthPt / Math.max(heightPt, 1e-6);

  // Reject rules and borders that happen to sit in the strip.
  if (aspect < MARKER_MIN_ASPECT) return null;
  if (heightPt > MARKER_MAX_FONT_FACTOR * fontSize) return null;
  if (widthPt > MARKER_MAX_FONT_FACTOR * fontSize) return null;

  const x = (minX + maxX + 1) / 2 / scale;
  const centerY = pageHeightPt - (minY + maxY + 1) / 2 / scale;

  return {
    x,
    dy: centerY - baselineY,
    radius: (widthPt + heightPt) / 4,
    width: widthPt,
    height: heightPt,
    color,
    kind: aspect < MARKER_DASH_ASPECT ? 'dash' : 'circle',
  };
}

/**
 * 窄块向右扩展的上限倍数（仍然受 limitRight / gutterMidLimit 列边界约束）。
 */
const MAX_BLOCK_WIDEN_FACTOR = 2.2;
/** 非窄块沿用原来的松弛比例，避免整段正文被拉到页边距外。 */
const DEFAULT_BLOCK_WIDEN_FACTOR = 1.35;
/** 原宽不到可用横向空间的这个比例，才算“明显窄”的块。 */
const NARROW_BLOCK_WIDTH_RATIO = 0.5;
/** shrink-to-fit 的字号下限：原字号的 75%。 */
const MIN_FONT_SHRINK_FACTOR = 0.75;
/** 字号到底后行距还能压到字号的多少倍；再低字形会互相叠上。 */
const MIN_PITCH_FACTOR = 0.9;

/**
 * 绘制块的最终行距与可画行数。shrink-to-fit 覆盖大多数溢出；缩到字号下限仍
 * 放不下时压缩行距，让最后一行基线不低于「块底 − 0.5 行距」。行距压到下限
 * 仍然超出的尾部行会被裁掉——宁可少画，也不跨块压到下一段上。单行来源块额外
 * 给一行空间，否则任何换行后的标题都会被压进半行里。
 */
function fitBlockVertical(
  lineCount: number,
  topBaseline: number,
  rect: { y: number },
  sourceLineCount: number,
  sourceLineHeight: number,
  pitch: number,
  fontSize: number
): { pitch: number; count: number } {
  if (lineCount <= 1 || !(pitch > 0)) return { pitch, count: lineCount };

  const bottom = sourceLineCount <= 1 ? rect.y - sourceLineHeight : rect.y;
  const maxPitch = (topBaseline - bottom) / (lineCount - 1.5);
  if (!(maxPitch > 0) || maxPitch >= pitch) return { pitch, count: lineCount };

  const compressed = Math.max(maxPitch, fontSize * MIN_PITCH_FACTOR);
  const floorY = bottom - 0.5 * compressed;
  const count = Math.max(
    1,
    Math.min(lineCount, Math.floor((topBaseline - floorY) / compressed + 1e-6) + 1)
  );

  return { pitch: compressed, count };
}

/**
 * The box a source line must be erased over for its ink to disappear. Mirrors
 * the rectangle the renderer paints per line (a little wider than the text, a
 * little taller than the glyphs) and is clamped to the page.
 */
function sourceLineEraseBox(
  line: LayoutLine,
  fallbackFontSize: number,
  pageWidth: number,
  pageHeight: number
): PdfRect {
  const fontSize = line.fontSize > 0 ? line.fontSize : fallbackFontSize;
  return {
    left: clampNumber(line.x - 2, 0, pageWidth),
    right: clampNumber(line.x + line.width + 2, 0, pageWidth),
    bottom: clampNumber(line.y - 0.25 * fontSize, 0, pageHeight),
    top: clampNumber(
      line.y + Math.max(line.height, fontSize) + 0.15 * fontSize,
      0,
      pageHeight
    ),
  };
}

/**
 * Reports source lines on a translated page that the painted erase rectangles
 * do not fully cover. A line counts as covered when the rectangles that span
 * its vertical band also cover its whole width (edge tolerance for clamping).
 */
function auditPageCoverage(
  page: LayoutPage | undefined,
  pageNumber: number,
  rects: PdfRect[],
  pageWidth: number,
  pageHeight: number
): UncoveredLine[] {
  const uncovered: UncoveredLine[] = [];
  if (!page || !Array.isArray(page.blocks)) return uncovered;

  for (const block of page.blocks) {
    // Rotated text is deliberately left untouched.
    if (block.rotated) continue;
    for (const line of block.lines || []) {
      if (!line.text || line.text.trim().length === 0) continue;
      const box = sourceLineEraseBox(line, block.fontSize, pageWidth, pageHeight);
      const boxWidth = box.right - box.left;
      if (boxWidth <= 0) continue;

      const spanning = rects.filter(
        (rect) => rect.bottom <= box.bottom + UNCOVERED_EDGE_TOLERANCE &&
          rect.top >= box.top - UNCOVERED_EDGE_TOLERANCE
      );
      const record = (reason: UncoveredLine['reason']): void => {
        uncovered.push({
          page: pageNumber,
          x: Math.round(box.left * 100) / 100,
          y: Math.round(line.y * 100) / 100,
          width: Math.round(boxWidth * 100) / 100,
          text: line.text.slice(0, UNCOVERED_TEXT_PREVIEW),
          reason,
        });
      };

      if (spanning.length === 0) {
        record('no_erase_rect');
        continue;
      }

      // Union of the x intervals the spanning rectangles paint over the band.
      const intervals = spanning
        .map((rect) => [Math.max(box.left, rect.left), Math.min(box.right, rect.right)])
        .filter(([start, end]) => end > start)
        .sort((a, b) => a[0] - b[0]);
      let covered = 0;
      let cursor = box.left;
      for (const [start, end] of intervals) {
        const from = Math.max(start, cursor);
        if (end <= from) continue;
        covered += end - from;
        cursor = end;
      }
      if (boxWidth - covered > UNCOVERED_EDGE_TOLERANCE) {
        record('partial_erase');
      }
    }
  }

  return uncovered;
}

/**
 * Exports a PDF with original layout preserved, covering existing text with white rectangles
 * and reflowing translated text into corresponding block locations.
 */
export async function exportLayoutPdf(
  opts: LayoutExportOptions
): Promise<{ blob: Blob; omitted: number; uncoveredLines: UncoveredLine[] }> {
  try {
    // Step 1: Validate layout
    if (
      !opts.layout ||
      !Array.isArray(opts.layout.pages) ||
      opts.layout.pages.every((p) => !p.blocks || p.blocks.length === 0)
    ) {
      throw new Error('no_layout');
    }

    // Step 2/3: Build drawing groups.
    opts.onProgress?.('grouping');
    let pageGroups: BlockGroup[][];
    if (opts.blockTranslations && opts.blockTranslations.length > 0) {
      pageGroups = buildGroupsFromBlockTranslations(
        opts.layout.pages,
        opts.blockTranslations
      );
    } else {
      const paragraphs = splitTranslatedParagraphs(opts.translatedText);
      if (paragraphs.length === 0) {
        throw new Error('layout_export_failed');
      }
      const pageAllocations = distributeParagraphsToPages(
        paragraphs,
        opts.layout.pages
      );
      pageGroups = opts.layout.pages.map((page, idx) => {
        const pageParas = pageAllocations[idx] || [];
        // 旋转块不参与段落分配，否则会被当成横排擦掉重画。
        return groupBlocksForParagraphs(
          (page.blocks || []).filter((b) => !b.rotated),
          pageParas
        );
      });
    }

    // Step 4: Font subsetting request
    opts.onProgress?.('subsetting');
    const allTexts: string[] = [];
    for (const groups of pageGroups) {
      for (const g of groups) {
        if (g.text) allTexts.push(g.text);
      }
    }
    let textToSubset =
      allTexts.length > 0 ? allTexts.join('\n') : opts.translatedText;

    if (
      typeof opts.maskFromPage === 'number' &&
      opts.maskFromPage > 0
    ) {
      const freeLimit = Math.max(0, opts.maskFromPage - 1);
      const totalPages = Math.max(
        opts.layout.pageCount,
        opts.layout.pages.length,
        opts.maskFromPage
      );
      const maskCopies: MaskCopy[] = [];
      for (let p = opts.maskFromPage; p <= totalPages; p++) {
        maskCopies.push(
          buildMaskCopy({
            pageNumber: p,
            totalPages,
            freeLimit,
          })
        );
      }
      const maskText = maskSubsetText(maskCopies);
      if (maskText) {
        textToSubset += '\n' + maskText;
      }
    }

    let subsetRes: Response;
    try {
      subsetRes = await fetch('/api/export/font-subset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSubset }),
      });
    } catch (fetchErr) {
      console.error(
        '[pdfLayoutExport] font-subset fetch network failure:',
        fetchErr
      );
      throw new Error('layout_export_failed');
    }

    if (subsetRes.status === 422) {
      throw new Error('pdf_unsupported_characters');
    }
    if (!subsetRes.ok) {
      throw new Error('layout_export_failed');
    }

    const subsetData = (await subsetRes.json()) as {
      font?: unknown;
      missing?: unknown;
    };
    if (!subsetData || typeof subsetData.font !== 'string') {
      throw new Error('layout_export_failed');
    }

    const missingChars: string[] = Array.isArray(subsetData.missing)
      ? subsetData.missing.filter((item): item is string => typeof item === 'string')
      : [];

    // Step 5: Strip missing characters and count omitted
    let totalOmitted = 0;
    const missingSet = new Set(missingChars);
    if (missingSet.size > 0) {
      for (const groups of pageGroups) {
        for (const g of groups) {
          if (!g.text) continue;
          let clean = '';
          for (const ch of g.text) {
            if (missingSet.has(ch)) {
              totalOmitted++;
            } else {
              clean += ch;
            }
          }
          g.text = clean;
        }
      }
    }

    // Step 6: Dynamic imports of pdf-lib and @pdf-lib/fontkit
    opts.onProgress?.('rendering');
    const [{ PDFDocument, StandardFonts, rgb }, fontkitModule] = await Promise.all([
      import('pdf-lib'),
      import('@pdf-lib/fontkit'),
    ]);
    const fontkit = (fontkitModule as unknown as { default?: unknown }).default ?? fontkitModule;

    // Step 7: Load PDF and embed font
    const sourceBytes = await opts.sourceFile.arrayBuffer();
    const pdfDoc = await PDFDocument.load(sourceBytes, {
      ignoreEncryption: true,
    });
    // Register fontkit for custom font embedding
    pdfDoc.registerFontkit(
      fontkit as Parameters<typeof pdfDoc.registerFontkit>[0]
    );

    const subsetBytes = base64ToUint8Array(subsetData.font);
    const embeddedFont = await pdfDoc.embedFont(subsetBytes, { subset: false });
    const latinFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const drawMixed = (
      p: PDFPage,
      text: string,
      x: number,
      y: number,
      size: number,
      color: Color
    ) => {
      let cursor = x;
      for (const run of splitTextRuns(text)) {
        const f = run.latin ? latinFont : embeddedFont;
        p.drawText(run.text, { x: cursor, y, size, font: f, color });
        cursor += f.widthOfTextAtSize(run.text, size);
      }
    };

    /** Repaints a sampled list marker at the given line baseline. */
    const drawMarker = (p: PDFPage, m: MarkerGeometry, baselineY: number) => {
      const y = baselineY + m.dy;
      const color = rgb(m.color[0], m.color[1], m.color[2]);
      if (m.kind === 'dash') {
        p.drawLine({
          start: { x: m.x - m.width / 2, y },
          end: { x: m.x + m.width / 2, y },
          thickness: Math.max(0.5, m.height),
          color,
        });
      } else {
        p.drawCircle({ x: m.x, y, size: Math.max(0.3, m.radius), color });
      }
    };

    const measure = makeRunMeasurer(
      { latin: latinFont, cjk: embeddedFont },
      (f, s, size) => f.widthOfTextAtSize(s, size)
    );

    // Step 8: Render pages
    const docPages = pdfDoc.getPages();
    const pagesToProcess =
      typeof opts.maskFromPage === 'number' && opts.maskFromPage > 0
        ? docPages.length
        : Math.min(docPages.length, opts.layout.pages.length);

    const maskedPageCount =
      typeof opts.maskFromPage === 'number' && opts.maskFromPage > 0
        ? Math.max(0, docPages.length - (opts.maskFromPage - 1))
        : 0;
    const canRaster = maskedPageCount <= 10;

    // One entry at a time: a 2x RGBA raster of a page costs ~8 MB, so keeping
    // 100 pages alive would be hundreds of megabytes.
    const pageRasterCache = new Map<number, RasterPageResult | null>();

    // Coverage audit across every page that is actually re-rendered.
    const uncoveredLines: UncoveredLine[] = [];

    for (let i = 0; i < pagesToProcess; i++) {
      const page = docPages[i];
      const pageWidth = page.getWidth();
      const pageHeight = page.getHeight();
      const isMasked =
        typeof opts.maskFromPage === 'number' &&
        opts.maskFromPage > 0 &&
        i + 1 >= opts.maskFromPage;

      if (isMasked) {
        let img: { jpegBase64: string; width: number; height: number } | null = null;
        if (canRaster) {
          try {
            img = await rasterBlurredPage(opts.sourceFile, i + 1);
          } catch (rasterErr) {
            console.warn('[pdfLayoutExport] rasterBlurredPage failed:', rasterErr);
            img = null;
          }
        }

        if (img) {
          try {
            const embedded = await pdfDoc.embedJpg(base64ToUint8Array(img.jpegBase64));
            page.drawImage(embedded, {
              x: 0,
              y: 0,
              width: pageWidth,
              height: pageHeight,
            });
          } catch (embedErr) {
            console.warn('[pdfLayoutExport] embedJpg failed:', embedErr);
            img = null;
          }
        }

        // Full-page white veil. Without a blurred raster the original text is
        // still underneath, so the fallback has to be opaque enough to make it
        // illegible rather than merely washed out.
        page.drawRectangle({
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
          color: rgb(1, 1, 1),
          opacity: img ? 0.38 : 0.72,
        });

        // Copy & geometry for card
        const freeLimit = Math.max(0, opts.maskFromPage! - 1);
        const copy = buildMaskCopy({
          pageNumber: i + 1,
          totalPages: docPages.length,
          freeLimit,
        });
        const geometry = computeMaskGeometry(
          pageWidth,
          pageHeight,
          copy,
          measure
        );

        // White card: rgb(1, 1, 1), opacity 1, borderColor rgb(0.886, 0.902, 0.933), borderWidth 1
        page.drawRectangle({
          x: geometry.card.x,
          y: geometry.card.y,
          width: geometry.card.width,
          height: geometry.card.height,
          color: rgb(1, 1, 1),
          borderColor: rgb(0.886, 0.902, 0.933),
          borderWidth: 1,
          opacity: 1,
        });

        // Draw each line centered horizontally in the card
        const cardCenterX = geometry.card.x + geometry.card.width / 2;
        for (const line of geometry.lines) {
          if (!line.text) continue;
          const textWidth = measure(line.text, line.size);
          const x = Math.max(0, cardCenterX - textWidth / 2);
          drawMixed(
            page,
            line.text,
            x,
            line.baselineY,
            line.size,
            rgb(line.color[0], line.color[1], line.color[2])
          );
        }
        continue;
      }

      const groups = pageGroups[i] || [];
      // Rectangles painted over the original ink, used by the coverage audit.
      const eraseRects: PdfRect[] = [];
      // 旋转块不参与列边界与项目符号的几何判断。
      const pageBlocks = (opts.layout.pages[i]?.blocks || []).filter(
        (b) => !b.rotated
      );

      // Rasterise this page once (only when at least one group is drawable)
      // and reuse it for every line of every group on the page. A null raster
      // (timeout / failure / no canvas backend) makes the whole page fall back
      // to the legacy white-box behaviour below.
      const needsRaster = groups.some(
        (g) =>
          g.rect.width > 0 &&
          g.rect.height > 0 &&
          !!g.sourceLines &&
          g.sourceLines.length > 0
      );
      let pageRaster: RasterPageResult | null = null;
      if (needsRaster) {
        if (!pageRasterCache.has(i)) {
          let raster: RasterPageResult | null = null;
          try {
            raster = await rasterPage(opts.sourceFile, i + 1, { scale: 2 });
          } catch (rasterErr) {
            console.warn('[pdfLayoutExport] rasterPage failed:', rasterErr);
            raster = null;
          }
          pageRasterCache.clear();
          pageRasterCache.set(i, raster);
        }
        pageRaster = pageRasterCache.get(i) ?? null;
      }

      for (const group of groups) {
        const rect = group.rect;
        if (rect.width <= 0 || rect.height <= 0) continue;

        const sourceLines = group.sourceLines;
        const canSample =
          !!pageRaster && !!sourceLines && sourceLines.length > 0;

        // Per-line background / ink inferred from the original page raster.
        let lineColors: LineColors[] | null = null;
        // Bullet geometry sampled from the strip left of the first line.
        let marker: MarkerGeometry | null = null;

        if (canSample && pageRaster && sourceLines) {
          lineColors = sourceLines.map((line) =>
            sampleLineColors(pageRaster, pageHeight, line, group.fontSize)
          );

          // Vector bullets are not part of `line.x`, so widen the erase strip
          // left of this block when it owns marker ink there.
          const markerLeftX = detectLeadingMarker(
            pageRaster,
            pageHeight,
            {
              left: rect.x,
              right: rect.x + rect.width,
              top: rect.y + rect.height,
              bottom: rect.y,
            },
            group.fontSize,
            medianBackground(lineColors.map((c) => c.background)),
            pageBlocks
          );

          if (markerLeftX !== null) {
            const firstLine = sourceLines[0];
            const firstFontSize =
              firstLine.fontSize > 0 ? firstLine.fontSize : group.fontSize;
            const bandWidth = MARKER_BAND_FONT_FACTOR * group.fontSize;
            marker = sampleLeadingMarkerGeometry(
              pageRaster,
              pageHeight,
              {
                left: Math.min(
                  markerLeftX,
                  Math.max(0, rect.x - bandWidth)
                ),
                // Stop one raster pixel short of the text so its anti-aliased
                // fringe is not counted as marker ink.
                right: rect.x - 1 / Math.max(pageRaster.scale, 1e-6),
                top: firstLine.y + Math.max(firstLine.height, firstFontSize),
                bottom: firstLine.y - 0.35 * firstFontSize,
              },
              firstLine.y,
              firstFontSize,
              lineColors[0].background
            );
          }

          // Repaint only the text's own line boxes with the sampled colour,
          // expanded in proportion to the font size. Unlike the old fixed
          // white box this leaves grid lines, zebra stripes and dark header
          // cells intact, and reaches far enough down for large descenders.
          for (let li = 0; li < sourceLines.length; li++) {
            const line = sourceLines[li];
            const fontSize = line.fontSize > 0 ? line.fontSize : group.fontSize;
            const down = 0.25 * fontSize;
            const up = 0.15 * fontSize;
            const defaultLeft = line.x - 2;
            const x0 = clampNumber(
              markerLeftX === null ? defaultLeft : Math.min(defaultLeft, markerLeftX),
              0,
              pageWidth
            );
            const x1 = clampNumber(line.x + line.width + 2, 0, pageWidth);
            const y0 = clampNumber(line.y - down, 0, pageHeight);
            const y1 = clampNumber(
              line.y + Math.max(line.height, fontSize) + up,
              0,
              pageHeight
            );
            if (x1 <= x0 || y1 <= y0) continue;
            const bg = lineColors[li].background;
            page.drawRectangle({
              x: x0,
              y: y0,
              width: x1 - x0,
              height: y1 - y0,
              color: rgb(bg[0], bg[1], bg[2]),
            });
            eraseRects.push({ left: x0, right: x1, bottom: y0, top: y1 });
          }
        } else {
          // Legacy fallback: plain white box around the whole block.
          const rx = rect.x - 1.5;
          const ry = rect.y - 2.5;
          const rw = rect.width + 3;
          const rh = rect.height + 5;

          const x0 = Math.max(0, Math.min(pageWidth, rx));
          const y0 = Math.max(0, Math.min(pageHeight, ry));
          const x1 = Math.max(0, Math.min(pageWidth, rx + rw));
          const y1 = Math.max(0, Math.min(pageHeight, ry + rh));

          const drawW = x1 - x0;
          const drawH = y1 - y0;
          if (drawW > 0 && drawH > 0) {
            page.drawRectangle({
              x: x0,
              y: y0,
              width: drawW,
              height: drawH,
              color: rgb(1, 1, 1),
            });
            eraseRects.push({ left: x0, right: x1, bottom: y0, top: y1 });
          }
        }

        if (!group.text || group.text.length === 0) continue;

        // Box width calculation. A relaxed box must never reach the next block
        // to the right: in two-column pages that turned reflowed text into
        // text spilling across the gutter. The stricter midpoint cap keeps
        // every reflowed line on its own side of the gutter.
        const availableWidth = Math.max(0, pageWidth - rect.x - 12);
        const widenFactor =
          rect.width < availableWidth * NARROW_BLOCK_WIDTH_RATIO
            ? MAX_BLOCK_WIDEN_FACTOR
            : DEFAULT_BLOCK_WIDEN_FACTOR;
        const relaxed = Math.min(availableWidth, rect.width * widenFactor);
        const gap = Math.max(6, 0.5 * group.fontSize);
        const limitRight = limitRightOf(pageBlocks, {
          left: rect.x,
          right: rect.x + rect.width,
          top: rect.y + rect.height,
          bottom: rect.y,
        });
        const columnLimit = limitRight - rect.x - gap;
        const gutterMidLimit =
          limitRight === Infinity
            ? Infinity
            : (rect.x + rect.width + limitRight) / 2 - rect.x;
        const boxWidth = Math.min(
          pageWidth - rect.x,
          Math.max(
            rect.width,
            Math.min(relaxed, columnLimit, gutterMidLimit)
          )
        );
        const box = { width: Math.max(10, boxWidth), height: rect.height };

        const { lines, fontSize, lineHeight } = layoutTextInBox(
          group.text,
          box,
          group.fontSize,
          group.lineHeight,
          measure,
          { minFontSize: Math.max(4, group.fontSize * MIN_FONT_SHRINK_FACTOR) }
        );

        // 缩到字号下限仍旧放不下时压缩行距，把最后一行基线收回块内。
        const fitted = fitBlockVertical(
          lines.length,
          group.topBaseline,
          rect,
          sourceLines ? sourceLines.length : 0,
          group.lineHeight,
          lineHeight,
          fontSize
        );
        const pitch = fitted.pitch;

        for (let k = 0; k < fitted.count; k++) {
          const y = group.topBaseline - k * pitch;
          if (y < 0) break;
          const lineText = lines[k];
          if (lineText.length === 0) continue;

          const lineWidth = measure(lineText, fontSize);
          // 译文比原块宽时，居中/右对齐不能把起点推到块左缘以左（会压住
          // 左侧相邻列）。左缘是硬下限。
          const rawX = rect.x;
          let x = rawX;
          if (group.align === 'right') {
            x = rect.x + rect.width - lineWidth;
          } else if (group.align === 'center') {
            x = rect.x + (rect.width - lineWidth) / 2;
          }
          x = Math.max(rawX, Math.min(x, pageWidth - lineWidth));

          // Reflowed lines do not map 1:1 onto source lines; reuse the last
          // known ink for any extra wrapped line.
          const ink = lineColors
            ? lineColors[Math.min(k, lineColors.length - 1)].text
            : BLACK;
          drawMixed(
            page,
            lineText,
            Math.max(0, x),
            y,
            fontSize,
            rgb(ink[0], ink[1], ink[2])
          );

          // Re-draw the list marker that the erase strip above removed, once
          // per reflowed line, at the sampled offset from this line's baseline.
          if (marker) {
            drawMarker(page, marker, y);
          }
        }
      }

      uncoveredLines.push(
        ...auditPageCoverage(
          opts.layout.pages[i],
          i + 1,
          eraseRects,
          pageWidth,
          pageHeight
        )
      );
    }

    opts.onUncoveredLines?.(uncoveredLines);

    // Step 9: Save PDF
    opts.onProgress?.('saving');
    const pdfBytes = await pdfDoc.save();
    const arrayBuffer = (pdfBytes.buffer as ArrayBuffer).slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([arrayBuffer], { type: 'application/pdf' });

    return { blob, omitted: totalOmitted, uncoveredLines };
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      (err.message === 'pdf_unsupported_characters' ||
        err.message === 'layout_export_failed' ||
        err.message === 'no_layout')
    ) {
      throw err;
    }
    console.error('[pdfLayoutExport]', err);
    throw new Error('layout_export_failed');
  }
}
