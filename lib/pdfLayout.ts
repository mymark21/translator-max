/**
 * Paragraph-level layout extraction for PDF documents using pdfjs-dist.
 *
 * Extracts structural layout models (lines and paragraph blocks) with bounding boxes,
 * font sizes, and line heights for client-side translation backfilling via pdf-lib.
 *
 * Coordinate system:
 * - Uses standard PDF user unit coordinates (points, 72 pt = 1 inch).
 * - Origin (0, 0) is at the BOTTOM-LEFT of the page.
 * - X increases towards the right; Y increases upwards.
 * - Text baseline is defined by line.y; block.y is the bottom boundary of the paragraph box.
 */

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_PAGES = 100;
const PDF_WORKER_SRC = '/pdf.worker.min.mjs';

export interface LayoutLine {
  text: string;
  x: number;      // 左边界（PDF 点，原点在左下）
  y: number;      // 基线 y
  width: number;
  height: number; // 行高
  fontSize: number;
}

export type BlockAlign = 'left' | 'right' | 'center';

export interface LayoutBlock {
  x: number;
  y: number;
  width: number;
  height: number; // 段落外接框，PDF 点，原点左下
  fontSize: number;   // 该段主字号
  lineHeight: number; // 行距
  lines: LayoutLine[];
  text: string;       // lines 用 \n 连接
  /**
   * 段落在页面上的对齐方式，按行几何推断。可选：缺省等价于 'left'，
   * 下游可安全忽略该字段。
   */
  align?: BlockAlign;
  /**
   * 旋转文本（侧边印章、竖排标题等）。旋转块不参与翻译、不擦除也不重绘，
   * 页面上的原始矢量文字保持可见。
   */
  rotated?: boolean;
}

export interface LayoutPage {
  width: number;
  height: number;
  blocks: LayoutBlock[];
}

export interface PdfLayoutDoc {
  pageCount: number;
  pages: LayoutPage[];
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function calculateMedian(numbers: number[]): number | undefined {
  if (numbers.length === 0) return undefined;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

/**
 * Weighted median: the smallest sample whose cumulative weight reaches half of
 * the total. A plain median lets a handful of one-character superscript items
 * outvote a long body span, so line font size is measured by characters.
 */
function calculateWeightedMedian(values: number[], weights: number[]): number | undefined {
  if (values.length === 0) return undefined;
  const pairs = values
    .map((value, i) => ({ value, weight: Math.max(1, weights[i] ?? 1) }))
    .sort((a, b) => a.value - b.value);
  const total = pairs.reduce((sum, p) => sum + p.weight, 0);
  const half = total / 2;
  let accumulated = 0;
  for (const pair of pairs) {
    accumulated += pair.weight;
    if (accumulated >= half) return pair.value;
  }
  return pairs[pairs.length - 1].value;
}

/** Font sizes rounded to 0.1 pt; values within 0.5 pt share one bucket. */
const FONT_SIZE_BUCKET_TOLERANCE = 0.5;

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * Quantise per-line font sizes into page-wide buckets (differences ≤ 0.5 pt
 * collapse), then rewrite every line with its bucket's representative size.
 * Downstream comparisons can therefore test "same bucket" by equality; a
 * superscript citation can no longer open a paragraph break of its own.
 *
 * Each line votes once here (the character-weighted median was already applied
 * at line level): letting characters weigh in again would let one long
 * paragraph in a neighbouring size drag a table's cells up with it.
 */
function bucketLineFontSizes(lines: LayoutLine[]): void {
  if (lines.length === 0) return;

  const samples = lines.map((line) => line.fontSize).sort((a, b) => a - b);

  const buckets: number[][] = [];
  for (const sample of samples) {
    const bucket = buckets[buckets.length - 1];
    if (bucket && sample - bucket[0] <= FONT_SIZE_BUCKET_TOLERANCE) {
      bucket.push(sample);
    } else {
      buckets.push([sample]);
    }
  }

  const bucketValueByRaw = new Map<number, number>();
  for (const bucket of buckets) {
    const bucketValue = round1(calculateMedian(bucket) ?? bucket[0]);
    for (const sample of bucket) bucketValueByRaw.set(sample, bucketValue);
  }

  for (const line of lines) {
    const bucketValue = bucketValueByRaw.get(line.fontSize);
    if (bucketValue !== undefined) line.fontSize = bucketValue;
  }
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

function normalizeCjkRadicals(text: string): string {
  return text.replace(/[⺀-⿕]/g, (ch) => ch.normalize('NFKC'));
}

interface ExtractedTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  /** 文本方向矩阵分量（pdfjs transform 前四项），用于还原旋转框。 */
  a: number;
  b: number;
  d: number;
  rotated: boolean;
}

/**
 * pdfjs 在 `transform` 里给出文字方向：水平文本 a≈1、b≈0，90° 竖排文本
 * a≈0、b≈1。这里取 `atan2(b, a)` 作为旋转角，超过 10° 即视为旋转文本；
 * `dir === 'ttb'`（东亚竖排）同样按旋转处理，避免它被当成横排重画。
 */
const ROTATED_TEXT_ANGLE_RAD = (10 * Math.PI) / 180;
/**
 * 同一 y 带内，相邻文本项的水平间隙超过该倍数×字号即视为不同 lane
 * （正文 / 浮动图注 / 侧栏）。间隙按已占用的最右边界算，不按上一个项算，
 * 这样窄项夹在中间也不会把两个真正分离的组串成一条 lane。
 */
const LANE_GAP_FONT_FACTOR = 1.0;
/** 旋转项归为同一条竖排线时允许的基线偏移（× 字号）。 */
const ROTATED_LINE_TOL_FACTOR = 0.7;
/** 旋转项沿文本方向的距离小于该值（× 字号）时视为同块。 */
const ROTATED_JOIN_TOL_FACTOR = 2.0;

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function codePoints(text: string): { first?: number; last?: number } {
  const chars = Array.from(text);
  return {
    first: chars.length > 0 ? chars[0].codePointAt(0) : undefined,
    last: chars.length > 0 ? chars[chars.length - 1].codePointAt(0) : undefined,
  };
}

/**
 * Vertical half-window (× font size) searched for ink when judging whether a
 * horizontal cavity inside one band is a real gutter. About four lines: wide
 * enough to cover the paragraph the caption sits beside, narrow enough that a
 * full-width line far above or below the figure cannot veto the gutter.
 */
const LANE_GUTTER_Y_WINDOW_FS = 4.0;

/**
 * How far an item must reach into a cavity before the cavity counts as filled:
 * text merely ending at the cavity edge must not veto a real gutter.
 */
const LANE_GUTTER_INTRUSION = 1.0;

/**
 * Whether ink in the vertically neighbouring bands fills the cavity [gapStart,
 * gapEnd]. A justified line's wide word spacing is filled in by words at other
 * baselines, so it never qualifies; the empty strip between a body column and a
 * floated figure caption does.
 */
function hasInkAcrossGap(
  bands: ExtractedTextItem[][],
  self: ExtractedTextItem[],
  gapStart: number,
  gapEnd: number,
  bandY: number,
  refFontSize: number
): boolean {
  const window = LANE_GUTTER_Y_WINDOW_FS * refFontSize;
  for (const other of bands) {
    if (other === self || Math.abs(other[0].y - bandY) > window) continue;
    for (const item of other) {
      if (
        item.x < gapEnd - LANE_GUTTER_INTRUSION &&
        item.x + item.width > gapStart + LANE_GUTTER_INTRUSION
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Splits one baseline band into horizontal lanes. Items are already sorted by
 * x; a gap wider than `LANE_GAP_FONT_FACTOR × font size` from the lane's right
 * edge opens a new lane, but only when the gap is corroborated as a gutter by
 * the bands above and below.
 *
 * This is finer than the line-level gap test below on purpose: a band can hold
 * a paragraph and a floated figure caption whose x intervals do not overlap at
 * all. Merging them into one line put the caption inside the paragraph (so the
 * body translation carried caption sentences) and stretched the block's box
 * across both columns.
 */
function splitBandIntoLanes(
  band: ExtractedTextItem[],
  bands: ExtractedTextItem[][]
): ExtractedTextItem[][] {
  const bandY = band[0].y;
  const lanes: ExtractedTextItem[][] = [];
  let lane: ExtractedTextItem[] = [];
  let laneRight = Number.NEGATIVE_INFINITY;
  let laneFontSize = 0;

  for (const item of band) {
    const refFontSize = Math.max(laneFontSize, item.fontSize, 1);
    const gap = lane.length === 0 ? Number.NEGATIVE_INFINITY : item.x - laneRight;
    const isGutter =
      gap > LANE_GAP_FONT_FACTOR * refFontSize &&
      !hasInkAcrossGap(bands, band, laneRight, item.x, bandY, refFontSize);
    if (isGutter) {
      lanes.push(lane);
      lane = [];
      laneRight = Number.NEGATIVE_INFINITY;
      laneFontSize = 0;
    }
    lane.push(item);
    laneRight = Math.max(laneRight, item.x + item.width);
    laneFontSize = Math.max(laneFontSize, item.fontSize);
  }
  if (lane.length > 0) lanes.push(lane);
  return lanes;
}

function parsePageBlocks(rawItems: unknown[]): LayoutBlock[] {
  const items: ExtractedTextItem[] = [];

  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    if (!('str' in rawItem) || typeof (rawItem as { str?: unknown }).str !== 'string') continue;
    const str = (rawItem as { str: string }).str;
    if (str.trim().length === 0) continue;

    const transform = (rawItem as { transform?: unknown }).transform;
    if (!Array.isArray(transform) || transform.length < 6) continue;

    const d = transform[3];
    const a = transform[0];
    const b = transform[1];
    const aNum = finiteOr(a, 0);
    const bNum = finiteOr(b, 0);
    const dNum = finiteOr(d, 0);

    // 旋转文本的 a/d 都是 0，字号要退回方向矩阵的模长。
    const rawFontSize = Math.abs(dNum) || Math.abs(aNum) || Math.hypot(aNum, bNum) || 11;
    const fontSize = rawFontSize > 0 ? rawFontSize : 11;

    const rawX = transform[4];
    const x = typeof rawX === 'number' && Number.isFinite(rawX) ? rawX : 0;

    const rawY = transform[5];
    const y = typeof rawY === 'number' && Number.isFinite(rawY) ? rawY : 0;

    const rawWidth = (rawItem as { width?: unknown }).width;
    const width = typeof rawWidth === 'number' && Number.isFinite(rawWidth) && rawWidth >= 0 ? rawWidth : 0;

    const rawHeight = (rawItem as { height?: unknown }).height;
    const height =
      typeof rawHeight === 'number' && Number.isFinite(rawHeight) && rawHeight > 0
        ? rawHeight
        : fontSize;

    const angle = Math.atan2(bNum, aNum);
    const dir = (rawItem as { dir?: unknown }).dir;
    const rotated = Math.abs(angle) > ROTATED_TEXT_ANGLE_RAD || dir === 'ttb';

    items.push({
      str,
      x,
      y,
      width,
      height,
      fontSize,
      a: aNum,
      b: bNum,
      d: dNum,
      rotated,
    });
  }

  if (items.length === 0) {
    return [];
  }

  // 旋转与水平文本在聚类阶段就分桶：竖排印章的 y 与正文共享基线，混在一起
  // 会被聚成同一个块，导出时按横排重画成一行压在正文上。
  const flowItems = items.filter((item) => !item.rotated);
  const rotatedItems = items.filter((item) => item.rotated);

  if (flowItems.length === 0) {
    return buildRotatedBlocks(rotatedItems);
  }

  // 4. Line clustering:
  // Sort items by y descending, then x ascending
  flowItems.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 0.001) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });

  // Group items into baseline bands where baseline y diff < 0.5 * fontSize.
  // The tolerance follows the band's largest font size: a superscript citation
  // is small, and keying the band on it sliced one visual line into two bands.
  const bands: ExtractedTextItem[][] = [];
  for (const item of flowItems) {
    let matchedBand: ExtractedTextItem[] | undefined;
    for (const band of bands) {
      const bandY = band[0].y;
      const bandFs = Math.max(...band.map((it) => it.fontSize));
      if (Math.abs(item.y - bandY) < 0.5 * bandFs) {
        matchedBand = band;
        break;
      }
    }
    if (matchedBand) {
      matchedBand.push(item);
    } else {
      bands.push([item]);
    }
  }

  // Split bands into horizontal lanes first, then into lines within each lane,
  // based on horizontal connectedness and sorted by x ascending.
  const lines: LayoutLine[] = [];
  for (const band of bands) {
    band.sort((a, b) => a.x - b.x);

    for (const laneBand of splitBandIntoLanes(band, bands)) {
      const lineGroups: ExtractedTextItem[][] = [];
      let currLineGroup: ExtractedTextItem[] = [laneBand[0]];

      for (let i = 1; i < laneBand.length; i++) {
        const prev = currLineGroup[currLineGroup.length - 1];
        const curr = laneBand[i];
        const prevRight = prev.x + prev.width;
        const gap = curr.x - prevRight;
        const maxGap = 2.0 * Math.max(prev.fontSize, curr.fontSize);

        if (gap <= maxGap) {
          currLineGroup.push(curr);
        } else {
          lineGroups.push(currLineGroup);
          currLineGroup = [curr];
        }
      }
      lineGroups.push(currLineGroup);

      for (const group of lineGroups) {
        let lineText = group[0].str;
        for (let i = 1; i < group.length; i++) {
          const prev = group[i - 1];
          const curr = group[i];
          const gap = curr.x - (prev.x + prev.width);
          const refFontSize = (prev.fontSize + curr.fontSize) / 2;

          const prevChars = Array.from(lineText);
          const prevLastChar = prevChars[prevChars.length - 1];
          const currChars = Array.from(curr.str);
          const currFirstChar = currChars[0];

          const prevCode = prevLastChar ? prevLastChar.codePointAt(0) : undefined;
          const currCode = currFirstChar ? currFirstChar.codePointAt(0) : undefined;

          const isAdjacentCjk =
            (prevCode !== undefined && isCjkCode(prevCode)) ||
            (currCode !== undefined && isCjkCode(currCode));

          const shouldInsertSpace =
            !isAdjacentCjk &&
            gap > 0.3 * refFontSize &&
            !lineText.endsWith(' ') &&
            !curr.str.startsWith(' ');

          if (shouldInsertSpace) {
            lineText += ' ';
          }
          lineText += curr.str;
        }

        const trimmedText = normalizeCjkRadicals(lineText).trim();
        if (trimmedText.length === 0) continue;

        const minX = Math.min(...group.map((it) => it.x));
        const maxX = Math.max(...group.map((it) => it.x + it.width));
        // Weight the baseline by characters as well: superscript citation
        // markers sit a few points above the body baseline and, counted one
        // vote each, dragged the line's y off the real text. The erase
        // rectangle built from that y then missed the lower half of the glyphs,
        // leaving untranslated English visible under the new translation.
        const lineY =
          calculateWeightedMedian(
            group.map((it) => it.y),
            group.map((it) => Array.from(it.str).length)
          ) ?? group[0].y;
        // Weight by characters so a short superscript run (citation markers such
        // as "[1]") cannot drag the line's size down to its own size.
        const lineFontSize =
          calculateWeightedMedian(
            group.map((it) => it.fontSize),
            group.map((it) => Array.from(it.str).length)
          ) ?? group[0].fontSize;
        const lineHeight = Math.max(...group.map((it) => (it.height > 0 ? it.height : it.fontSize)));

        lines.push({
          text: trimmedText,
          x: round2(minX),
          y: round2(lineY),
          width: round2(Math.max(0, maxX - minX)),
          height: round2(Math.max(lineFontSize, lineHeight)),
          fontSize: round2(lineFontSize),
        });
      }
    }
  }

  // Sort lines by y descending, then x ascending
  lines.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 0.001) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });

  if (lines.length === 0) {
    return buildRotatedBlocks(rotatedItems);
  }

  // Quantise line sizes into page-wide buckets before any paragraph comparison,
  // so 12.0 / 12.0 / 11.6 / 12.04 style jitter no longer breaks a paragraph.
  bucketLineFontSizes(lines);

  // 5. Paragraph clustering (open-block greedy matching):
  //    Lines are visited in reading order (y descending, x ascending). Each line
  //    joins the open block whose left edge is closest, provided the font size,
  //    left edge and vertical rhythm still match; otherwise it opens a new block.
  //
  //    Chained clustering (comparing only against the previous line) breaks down
  //    on multi-column pages: left and right column lines share the same baseline
  //    and therefore interleave as L1, R1, L2, R2 ... so every consecutive pair
  //    fails the left-edge test and every line becomes its own block. Matching
  //    against a list of open blocks keeps both columns intact.
  const openBlocks: LayoutLine[][] = [];

  for (const line of lines) {
    // A bullet / numbered line always starts a new block: it must never be
    // absorbed into the preceding paragraph.
    const startsNewItem = isBulletLine(line.text);

    let target: LayoutLine[] | undefined;
    let bestLeftDiff = Number.POSITIVE_INFINITY;
    let bestVertDist = Number.POSITIVE_INFINITY;

    if (!startsNewItem) {
      for (const candidate of openBlocks) {
        if (!canAppendLine(candidate, line)) continue;
        const last = candidate[candidate.length - 1];
        const leftDiff = Math.abs(last.x - line.x);
        const vertDist = Math.abs(last.y - line.y);
        const closer =
          leftDiff < bestLeftDiff - 0.001 ||
          (Math.abs(leftDiff - bestLeftDiff) <= 0.001 && vertDist < bestVertDist);
        if (closer) {
          target = candidate;
          bestLeftDiff = leftDiff;
          bestVertDist = vertDist;
        }
      }
    }

    if (target) {
      target.push(line);
    } else {
      openBlocks.push([line]);
    }
  }

  const blocks = mergeContinuationBlocks(openBlocks.map((bLines) => buildBlock(bLines)));

  // Single-line numeric blocks (table cells, page numbers, ...) carry no
  // alignment evidence of their own; infer it from the other numeric cells in
  // the same column on this page. Anything ambiguous stays 'left'.
  for (const block of blocks) {
    if (block.lines.length === 1 && isNumericLooking(block.text)) {
      block.align = inferNumericBlockAlign(block, blocks);
    }
  }

  return [...blocks, ...buildRotatedBlocks(rotatedItems)];
}

interface RotatedItemGeometry {
  item: ExtractedTextItem;
  /** 到文本方向的垂直距离：同一条竖排线上的项相同。 */
  perp: number;
  /** 沿文本方向的起点：用来排序和判断相邻。 */
  along: number;
  corners: Array<{ x: number; y: number }>;
}

/**
 * 旋转文本的 bbox 不能直接用 x/y/width/height（那是横排语义），要按方向
 * 矩阵把局部框的四角旋转到页面上。
 */
function rotatedItemGeometry(item: ExtractedTextItem): RotatedItemGeometry {
  const angle = Math.atan2(item.b, item.a);
  const tilted = Math.abs(angle) > ROTATED_TEXT_ANGLE_RAD;
  // dir === 'ttb' 且矩阵近乎水平时，文本仍然自上而下排。
  const ux = tilted ? Math.cos(angle) : 0;
  const uy = tilted ? Math.sin(angle) : -1;
  const vx = -uy;
  const vy = ux;

  const corners = [
    [0, 0],
    [item.width, 0],
    [0, item.height],
    [item.width, item.height],
  ].map(([u, v]) => ({
    x: item.x + u * ux + v * vx,
    y: item.y + u * uy + v * vy,
  }));

  return {
    item,
    perp: item.x * vx + item.y * vy,
    along: item.x * ux + item.y * uy,
    corners,
  };
}

/**
 * 把旋转文本项聚成 block。旋转块只用于“不翻译、不擦除、不重绘”的判定与
 * 调试展示，几何只需要稳定，不需要参与重排。
 */
function buildRotatedBlocks(items: ExtractedTextItem[]): LayoutBlock[] {
  if (items.length === 0) return [];

  const prepared = items.map(rotatedItemGeometry);
  prepared.sort((l, r) =>
    Math.abs(l.perp - r.perp) > 0.001 ? l.perp - r.perp : l.along - r.along
  );

  const groups: RotatedItemGeometry[][] = [];
  for (const entry of prepared) {
    const fontSize = entry.item.fontSize > 0 ? entry.item.fontSize : 11;
    const target = groups.find((group) => {
      const groupFontSize = Math.max(group[0].item.fontSize, fontSize);
      if (Math.abs(group[0].perp - entry.perp) >= ROTATED_LINE_TOL_FACTOR * groupFontSize) {
        return false;
      }
      const start = Math.min(...group.map((g) => g.along));
      const end = Math.max(...group.map((g) => g.along + g.item.width));
      const gap = Math.max(entry.along - end, start - (entry.along + entry.item.width));
      return gap <= ROTATED_JOIN_TOL_FACTOR * groupFontSize;
    });
    if (target) target.push(entry);
    else groups.push([entry]);
  }

  return groups.map((group) => {
    group.sort((l, r) => l.along - r.along);

    let text = group[0].item.str;
    for (let i = 1; i < group.length; i++) {
      const prev = group[i - 1];
      const curr = group[i];
      const gap = curr.along - (prev.along + prev.item.width);
      const refFontSize = Math.max(prev.item.fontSize, curr.item.fontSize, 1);
      const touchesCjk =
        isCjkCode(codePoints(prev.item.str).last ?? 0) ||
        isCjkCode(codePoints(curr.item.str).first ?? 0);
      if (
        !touchesCjk &&
        gap > 0.3 * refFontSize &&
        !/\s$/.test(text) &&
        !/^\s/.test(curr.item.str)
      ) {
        text += ' ';
      }
      text += curr.item.str;
    }

    const xs = group.flatMap((g) => g.corners.map((c) => c.x));
    const ys = group.flatMap((g) => g.corners.map((c) => c.y));
    const x = round2(Math.min(...xs));
    const y = round2(Math.min(...ys));
    const width = round2(Math.max(...xs) - Math.min(...xs));
    const height = round2(Math.max(...ys) - Math.min(...ys));
    const fontSize =
      round2(calculateMedian(group.map((g) => g.item.fontSize)) ?? 11);

    const line: LayoutLine = { text, x, y, width, height, fontSize };

    return {
      x,
      y,
      width,
      height,
      fontSize,
      lineHeight: height,
      lines: [line],
      text,
      align: 'left',
      rotated: true,
    };
  });
}

/**
 * Bullet / ordered-list marker at the start of a line. Such a line opens a new
 * block instead of continuing the previous paragraph.
 */
function isBulletLine(text: string): boolean {
  const t = text.replace(/^\s+/, '');
  if (/^[•·◦*]/.test(t)) return true;
  if (/^[-–]\s/.test(t)) return true;
  if (/^\(\d{1,3}\)(\s|$)/.test(t)) return true;
  return /^\d{1,3}[.)](\s|$)/.test(t);
}

/** Paragraph line pitch: measured median baseline gap, else a font-size estimate. */
function inferLineHeight(bLines: LayoutLine[]): number {
  const fs = calculateMedian(bLines.map((l) => l.fontSize)) ?? bLines[0].fontSize;
  if (bLines.length > 1) {
    const diffs: number[] = [];
    for (let j = 0; j < bLines.length - 1; j++) {
      const d = Math.abs(bLines[j].y - bLines[j + 1].y);
      if (d > 0) diffs.push(d);
    }
    const medianDiff = calculateMedian(diffs);
    if (medianDiff !== undefined && medianDiff > 0) return medianDiff;
  }
  return fs * 1.4;
}

/** 续行横向延伸容差（× 字号）：行尾超出块内已有最右端这么多即另起一块。 */
const BLOCK_RIGHT_EXTEND_FONT_FACTOR = 2.0;

/** Whether `line` may continue the block `bLines` (same font bucket, same left edge, tight leading). */
function canAppendLine(bLines: LayoutLine[], line: LayoutLine): boolean {
  const last = bLines[bLines.length - 1];

  // Condition 1: same quantised font-size bucket. Line sizes are bucketed
  // page-wide (see bucketLineFontSizes), so equality means "same bucket";
  // sub-point jitter no longer forces a paragraph break.
  if (Math.abs(last.fontSize - line.fontSize) > 0.01) return false;

  // Condition 2: 左边界差 < 1.5 * fontSize
  const refFs = (last.fontSize + line.fontSize) / 2;
  if (Math.abs(last.x - line.x) >= 1.5 * refFs) return false;

  // Condition 2b: 两行必须落在同一个 lane 的水平区间内（区间相交）。图注、
  // 侧栏与正文共享基线却分处左右两栏，左缘接近也不该续成同一段。
  if (Math.min(last.x + last.width, line.x + line.width) - Math.max(last.x, line.x) <= 0) {
    return false;
  }

  // Condition 2c: 行尾不得跨 lane 骤然变宽。一段文字绕浮动图片排布时，
  // 图旁窄行与图下通栏行左缘相同、字号相同，但横跨另一栏；并进同一块会让
  // 块的包围盒罩住图注，重排时译文压进图注区域。首行单独一块时还看不出
  // 段落右界（短首行很常见），因此至少已有两行才做此判断。
  if (bLines.length >= 2) {
    const blockRight = Math.max(...bLines.map((l) => l.x + l.width));
    if (line.x + line.width > blockRight + BLOCK_RIGHT_EXTEND_FONT_FACTOR * refFs) return false;
  }

  // Condition 3: 垂直间距 <= 1.8 * 该块行高
  return Math.abs(last.y - line.y) <= 1.8 * inferLineHeight(bLines);
}

function spreadOf(values: number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/** Geometry-only alignment guess for a multi-line block; defaults to 'left'. */
function inferBlockAlign(bLines: LayoutLine[]): BlockAlign {
  if (bLines.length < 2) return 'left';

  const lefts = bLines.map((l) => l.x);
  const rights = bLines.map((l) => l.x + l.width);
  const centers = bLines.map((l) => l.x + l.width / 2);

  // Strict `<` keeps this order as the tie-break: left first, then right, center.
  const candidates: { align: BlockAlign; spread: number }[] = [
    { align: 'left', spread: spreadOf(lefts) },
    { align: 'right', spread: spreadOf(rights) },
    { align: 'center', spread: spreadOf(centers) },
  ];

  let best = candidates[0];
  for (const candidate of candidates) {
    if (candidate.spread < best.spread - 0.001) best = candidate;
  }
  return best.spread < 2 ? best.align : 'left';
}

const NUMERIC_TEXT_RE = /^[\d.,%+\-$€£¥\s]+$/;

function isNumericLooking(text: string): boolean {
  const t = text.trim();
  return t.length > 0 && NUMERIC_TEXT_RE.test(t);
}

function sameColumn(a: LayoutBlock, b: LayoutBlock): boolean {
  return Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0;
}

/**
 * Infer alignment of a single-line numeric block from the other numeric cells
 * that share its column. The whole column group is measured, not a single peer:
 * values of equal width can share a left edge by coincidence while only the
 * right edge is flush across the column. Ambiguous columns (both edges flush,
 * or neither) stay 'left'.
 */
function inferNumericBlockAlign(block: LayoutBlock, blocks: LayoutBlock[]): BlockAlign {
  const group = blocks.filter(
    (other) =>
      other === block ||
      (other.lines.length === 1 && isNumericLooking(other.text) && sameColumn(other, block))
  );
  if (group.length < 2) return 'left';

  // Strict `<` keeps this order as the tie-break: left first, then right, center.
  const candidates: { align: BlockAlign; spread: number }[] = [
    { align: 'left', spread: spreadOf(group.map((b) => b.x)) },
    { align: 'right', spread: spreadOf(group.map((b) => b.x + b.width)) },
    { align: 'center', spread: spreadOf(group.map((b) => b.x + b.width / 2)) },
  ];

  let best = candidates[0];
  for (const candidate of candidates) {
    if (candidate.spread < best.spread - 0.001) best = candidate;
  }
  return best.spread < 2 ? best.align : 'left';
}

function buildBlock(bLines: LayoutLine[]): LayoutBlock {
  const minX = Math.min(...bLines.map((l) => l.x));
  const minY = Math.min(...bLines.map((l) => l.y));
  const maxX = Math.max(...bLines.map((l) => l.x + l.width));
  const maxY = Math.max(...bLines.map((l) => l.y + l.height));
  const blockFs = calculateMedian(bLines.map((l) => l.fontSize)) ?? bLines[0].fontSize;
  const blockLineHeight = inferLineHeight(bLines);

  return {
    x: round2(minX),
    y: round2(minY),
    width: round2(Math.max(0, maxX - minX)),
    height: round2(Math.max(0, maxY - minY)),
    fontSize: round2(blockFs),
    lineHeight: round2(blockLineHeight),
    lines: bLines,
    text: bLines.map((l) => l.text).join('\n'),
    align: inferBlockAlign(bLines),
  };
}

/** A paragraph's final line is usually short; a full-width line means it continues. */
const SHORT_LAST_LINE_RATIO = 0.7;
/** Continuation must stay within ordinary paragraph leading (same bound as line clustering). */
const MAX_CONTINUATION_GAP_FACTOR = 1.8;

/** `. ! ? 。！？` plus `: ;`, ignoring trailing closing quotes / brackets. */
function endsWithSentenceTerminal(text: string): boolean {
  const stripped = text
    .trim()
    .replace(/[)\]}"'”’】」』]+$/u, '')
    .trimEnd();
  return /[.!?。！？:;]$/.test(stripped);
}

/**
 * Conservative paragraph-continuation test between two already-built blocks.
 * It only rescues a paragraph that a size / leading inference split in two:
 * the upper block must end mid-sentence on a full-width line, both blocks must
 * share a left edge and a font-size bucket, the leading must stay close, and
 * nothing else may overlap the horizontal span between them. Two-column prose,
 * tables, KPI cards and author rows fail at least one of those checks.
 */
function shouldMergeContinuation(
  prev: LayoutBlock,
  next: LayoutBlock,
  blocks: LayoutBlock[]
): boolean {
  if (prev.rotated || next.rotated) return false;
  if (prev.lines.length === 0 || next.lines.length === 0) return false;
  // A single-line predecessor is the shape of a table cell / KPI card, not of a
  // paragraph proven to continue: merging those chains table rows by column.
  if (prev.lines.length < 2) return false;

  const prevLast = prev.lines[prev.lines.length - 1];
  const nextFirst = next.lines[0];

  // A bullet / numbered line is a fresh list item, never a continuation.
  if (isBulletLine(nextFirst.text)) return false;

  // Reading order: the upper block's last line must sit above the lower block.
  if (prevLast.y <= nextFirst.y) return false;

  const refFs = Math.max(prevLast.fontSize, nextFirst.fontSize, 1);
  if (Math.abs(prevLast.x - nextFirst.x) > 1.5 * refFs) return false;
  if (Math.abs(prevLast.fontSize - nextFirst.fontSize) > 0.01) return false;

  // 两块必须共处同一 lane 的水平区间；跨栏（左正文 / 右图注）不做续段合并。
  if (Math.min(prev.x + prev.width, next.x + next.width) - Math.max(prev.x, next.x) <= 0) {
    return false;
  }

  if (endsWithSentenceTerminal(prevLast.text)) return false;

  // A short last line means the paragraph already ended there.
  const blockWidth = Math.max(...prev.lines.map((l) => l.x + l.width)) - prev.x;
  const lastLineWidth = prevLast.x + prevLast.width - prev.x;
  if (blockWidth > 0 && lastLineWidth < SHORT_LAST_LINE_RATIO * blockWidth) return false;

  const gap = prevLast.y - nextFirst.y;
  if (gap > MAX_CONTINUATION_GAP_FACTOR * Math.max(prev.lineHeight, next.lineHeight, refFs)) {
    return false;
  }

  // No other block may sit between them over the same horizontal span.
  const spanLeft = Math.min(prev.x, next.x);
  const spanRight = Math.max(prev.x + prev.width, next.x + next.width);
  for (const other of blocks) {
    if (other === prev || other === next || other.rotated) continue;
    const liesBetween = other.lines.some((l) => l.y < prevLast.y - 0.01 && l.y > nextFirst.y + 0.01);
    if (!liesBetween) continue;
    const overlaps = other.x < spanRight && other.x + other.width > spanLeft;
    if (overlaps) return false;
  }

  return true;
}

/**
 * Post-pass that merges a block into the following one when `shouldMergeContinuation`
 * holds. Only reading-order neighbours are considered, so a paragraph split by a
 * figure caption or a second column is left split rather than guessed at.
 */
function mergeContinuationBlocks(blocks: LayoutBlock[]): LayoutBlock[] {
  const flow = blocks.filter((b) => !b.rotated);
  const rotated = blocks.filter((b) => b.rotated);
  flow.sort((a, b) => {
    const aTop = a.lines[0]?.y ?? a.y;
    const bTop = b.lines[0]?.y ?? b.y;
    if (Math.abs(bTop - aTop) > 0.001) return bTop - aTop;
    return a.x - b.x;
  });

  const merged: LayoutBlock[] = [];
  for (let i = 0; i < flow.length; i++) {
    let current = flow[i];
    let j = i + 1;
    while (j < flow.length && shouldMergeContinuation(current, flow[j], flow)) {
      current = buildBlock([...current.lines, ...flow[j].lines]);
      j += 1;
    }
    merged.push(current);
    i = j - 1;
  }

  return [...merged, ...rotated];
}

export async function extractPdfLayout(
  file: File,
  opts?: { maxPages?: number }
): Promise<PdfLayoutDoc> {
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('oversized_pdf');
  }

  const pdfjs = await import('pdfjs-dist');

  if (typeof window !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
  }

  const arrayBuffer = await file.arrayBuffer();
  const data = new Uint8Array(arrayBuffer);
  const loadingTask = pdfjs.getDocument({ data });

  try {
    let pdf: import('pdfjs-dist').PDFDocumentProxy;
    try {
      pdf = await loadingTask.promise;
    } catch (err) {
      if (err instanceof Error && /PasswordException|EncryptedPDFException/i.test(err.name)) {
        throw new Error('encrypted_pdf');
      }
      console.error('[pdfLayout] failed to load PDF', err);
      throw new Error('pdf_parse_failed');
    }

    const numPages = pdf.numPages;
    if (!numPages || numPages === 0) {
      throw new Error('empty_pdf');
    }

    if (numPages > MAX_PDF_PAGES) {
      throw new Error('too_many_pages');
    }

    const pagesToExtract =
      typeof opts?.maxPages === 'number' && opts.maxPages > 0
        ? Math.min(numPages, Math.floor(opts.maxPages))
        : numPages;

    const pages: LayoutPage[] = [];

    for (let pageNum = 1; pageNum <= pagesToExtract; pageNum++) {
      try {
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        const blocks = parsePageBlocks(textContent.items);

        pages.push({
          width: round2(viewport.width),
          height: round2(viewport.height),
          blocks,
        });
      } catch (err) {
        console.warn(`[pdfLayout] Failed to extract page ${pageNum}:`, err);
      }
    }

    return {
      pageCount: numPages,
      pages,
    };
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      // ignore destruction errors
    }
  }
}
