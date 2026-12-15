// Client-side PDF text extraction for translator-max.
//
// Parsing happens entirely in the browser via pdfjs-dist (dynamically imported
// so the main bundle never includes the PDF engine). There is NO OCR: scanned
// or image-only PDFs have an empty text layer and are rejected with a clear
// error rather than submitting empty content. Only extracted text is kept; the
// original PDF bytes are never retained.

// Hard file size cap (10 MB) for a single PDF.
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

// Page count cap (100 pages).
export const MAX_PDF_PAGES = 100;

// Worker asset copied to public/ so Next.js can serve it without a CDN.
const PDF_WORKER_SRC = '/pdf.worker.min.mjs';

export interface PdfLayout {
  fontSize: number;      // pt
  lineHeight: number;    // pt
  margin: { top: number; right: number; bottom: number; left: number }; // pt
}

export interface PdfExtractionResult {
  /** Extracted, human-readable text (empty => callers should treat as scanned). */
  text: string;
  /** Total page count of the source document. */
  pageCount: number;
  /** Page count actually translated/extracted. */
  translatedPageCount: number;
  /** Page size of the first page in points. */
  pageSize?: { width: number; height: number };
  /** Extracted layout metrics of the first page in points. */
  layout?: PdfLayout;
}

/**
 * Cheap, synchronous name/MIME check used to route a file to the PDF path
 * before any heavier work. Extension `.pdf` or `application/pdf` MIME types.
 */
export function isPdfFile(file: File | undefined | null): boolean {
  if (!file) {
    return false;
  }
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) {
    return true;
  }
  const mime = (file.type || '').toLowerCase();
  return mime === 'application/pdf' || mime.startsWith('application/pdf');
}

/**
 * True when a PDF is supported for extraction: right type AND within the size
 * cap. Oversized/unsupported documents yield false here; the size cap is also
 * enforced again inside extraction so oversize is reported as a specific error.
 */
export async function isSupportedPdf(file: File): Promise<boolean> {
  if (!isPdfFile(file)) {
    return false;
  }
  return file.size <= MAX_PDF_BYTES;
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

interface LayoutItem {
  str: string;
  transform: number[];
  width: number;
}

/**
 * Extracts layout metrics (fontSize, lineHeight, margin) from the first page's
 * text items and viewport. Clamped to safe bounds to avoid malformed PDF issues.
 */
export function extractPdfLayout(
  items: unknown[],
  viewport: { width: number; height: number }
): PdfLayout {
  const textItems: LayoutItem[] = [];
  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    if (!('str' in rawItem) || typeof (rawItem as { str?: unknown }).str !== 'string') continue;
    const str = (rawItem as { str: string }).str;
    if (str.trim().length === 0) continue;
    const transform = (rawItem as { transform?: unknown }).transform;
    if (!Array.isArray(transform) || transform.length < 6) continue;
    const rawWidth = (rawItem as { width?: unknown }).width;
    const width = typeof rawWidth === 'number' && Number.isFinite(rawWidth) ? rawWidth : 0;
    textItems.push({
      str,
      transform: transform as number[],
      width,
    });
  }

  // 1. Font size: median of abs(item.transform[3]), fallback 11
  let rawFontSize = 11;
  if (textItems.length > 0) {
    const fontSizes = textItems.map((item) => Math.abs(item.transform[3]));
    const medianFontSize = calculateMedian(fontSizes);
    if (medianFontSize !== undefined) {
      rawFontSize = medianFontSize;
    }
  }

  let fontSize = 11;
  if (Number.isFinite(rawFontSize) && rawFontSize >= 0) {
    fontSize = Math.min(24, Math.max(8, rawFontSize));
  }

  // 2. Line height: median of adjacent distinct y differences, fallback fontSize * 1.4
  let rawLineHeight = fontSize * 1.4;
  if (textItems.length > 0) {
    const uniqueYs = Array.from(new Set(textItems.map((item) => item.transform[5]))).sort((a, b) => a - b);
    if (uniqueYs.length >= 2) {
      const diffs: number[] = [];
      for (let idx = 0; idx < uniqueYs.length - 1; idx++) {
        const diff = Math.abs(uniqueYs[idx + 1] - uniqueYs[idx]);
        if (diff > 0) {
          diffs.push(diff);
        }
      }
      const medianDiff = calculateMedian(diffs);
      if (medianDiff !== undefined) {
        rawLineHeight = medianDiff;
      }
    }
  }

  let lineHeight = 15.4;
  if (Number.isFinite(rawLineHeight) && rawLineHeight >= 0) {
    lineHeight = Math.min(40, Math.max(10, rawLineHeight));
  }
  lineHeight = Math.max(lineHeight, fontSize * 1.05);

  // 3. Margin: visual coordinates from left-bottom PDF coordinates
  let top = 36;
  let right = 36;
  let bottom = 36;
  let left = 36;

  if (textItems.length > 0) {
    let minX = Infinity;
    let maxXRight = -Infinity;
    let minYTop = Infinity;
    let maxYTop = -Infinity;

    for (const item of textItems) {
      const x = item.transform[4];
      const xRight = x + item.width;
      const yTop = viewport.height - item.transform[5];

      if (x < minX) minX = x;
      if (xRight > maxXRight) maxXRight = xRight;
      if (yTop < minYTop) minYTop = yTop;
      if (yTop > maxYTop) maxYTop = yTop;
    }

    const rawLeft = minX;
    const rawRight = viewport.width - maxXRight;
    const rawTop = minYTop;
    const rawBottom = viewport.height - maxYTop;

    const clampMargin = (raw: number): number => {
      if (!Number.isFinite(raw) || raw < 0) {
        return 36;
      }
      return Math.min(90, Math.max(18, raw));
    };

    left = clampMargin(rawLeft);
    right = clampMargin(rawRight);
    top = clampMargin(rawTop);
    bottom = clampMargin(rawBottom);
  }

  // 4. Final rounding: 2 decimal places
  const round2 = (val: number): number => Number(val.toFixed(2));
  const finalFontSize = round2(fontSize);
  let finalLineHeight = round2(lineHeight);
  if (finalLineHeight < round2(finalFontSize * 1.05)) {
    finalLineHeight = round2(finalFontSize * 1.05);
  }

  return {
    fontSize: finalFontSize,
    lineHeight: finalLineHeight,
    margin: {
      top: round2(top),
      right: round2(right),
      bottom: round2(bottom),
      left: round2(left),
    },
  };
}

/**
 * Extracts human-readable text from a PDF entirely in the browser.
 *
 * Throws an Error whose `.message` is one of these codes (callers should map
 * them to a user-facing i18n message):
 *   - "oversized_pdf"      file bigger than MAX_PDF_BYTES
 *   - "encrypted_pdf"      password-protected / encrypted document
 *   - "too_many_pages"     more pages than MAX_PDF_PAGES
 *   - "empty_pdf"          document with zero pages
 *   - "no_extractable_text"  no text layer (scanned / image-only)
 *   - "pdf_parse_failed"   damaged file, worker failure, or parse error
 */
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

export async function extractPdfText(
  file: File,
  opts?: { maxPages?: number }
): Promise<PdfExtractionResult> {
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('oversized_pdf');
  }

  // Dynamic import only: the main bundle must stay free of the PDF engine.
  const pdfjs = await import('pdfjs-dist');

  if (typeof window !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
  }

  const data = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data });

  try {
    let pdf: import('pdfjs-dist').PDFDocumentProxy;
    try {
      pdf = await loadingTask.promise;
    } catch (err) {
      if (err instanceof Error) {
        // Password-protected / encrypted documents surface as PasswordException
        // or EncryptedPDFException on the loader promise.
        if (/PasswordException|EncryptedPDFException/i.test(err.name)) {
          throw new Error('encrypted_pdf');
        }
      }
      console.error('[pdfInput] failed to load PDF', err);
      throw new Error('pdf_parse_failed');
    }

    const numPages = pdf.numPages;
    if (!numPages || numPages === 0) {
      throw new Error('empty_pdf');
    }
    if (numPages > MAX_PDF_PAGES) {
      throw new Error('too_many_pages');
    }

    const pagesToRead =
      typeof opts?.maxPages === 'number' && opts.maxPages > 0
        ? Math.min(numPages, Math.floor(opts.maxPages))
        : numPages;

    const pageTexts: string[] = [];
    let firstPageSize: { width: number; height: number } | undefined;
    let firstPageLayout: PdfLayout | undefined;

    for (let i = 1; i <= pagesToRead; i++) {
      try {
        const page = await pdf.getPage(i);
        let viewport: import('pdfjs-dist').PageViewport | undefined;
        if (i === 1) {
          viewport = page.getViewport({ scale: 1 });
          firstPageSize = { width: viewport.width, height: viewport.height };
        }
        const content = await page.getTextContent();
        if (i === 1 && viewport) {
          firstPageLayout = extractPdfLayout(content.items, viewport);
        }
        let out = '';
        let prevLastChar: string | null = null;

        for (const item of content.items) {
          if (!item || typeof item !== 'object' || !('str' in item)) continue;
          const rawStr = (item as { str?: unknown }).str;
          if (typeof rawStr !== 'string' || rawStr.length === 0) continue;

          const hasEOL = Boolean((item as { hasEOL?: boolean }).hasEOL);

          if (out.length > 0 && prevLastChar !== null && !out.endsWith('\n')) {
            const prevCode = prevLastChar.codePointAt(0)!;
            const nextCode = rawStr.codePointAt(0)!;
            const isAdjacentCjk = isCjkCode(prevCode) || isCjkCode(nextCode);
            const sep = isAdjacentCjk || out.endsWith(' ') || rawStr.startsWith(' ') ? '' : ' ';
            out += sep;
          }

          out += rawStr;

          if (hasEOL) {
            out += '\n';
            prevLastChar = null;
          } else {
            const chars = Array.from(rawStr);
            prevLastChar = chars[chars.length - 1] || null;
          }
        }
        pageTexts.push(out);
      } catch (err) {
        console.error(`[pdfInput] failed to extract page ${i}`, err);
        throw new Error('pdf_parse_failed');
      }
    }

    const text = normalizeCjkRadicals(pageTexts.join('\n\n').trim());
    if (!text) {
      // Scanned / image-only PDF: nothing in the text layer to extract.
      throw new Error('no_extractable_text');
    }

    return {
      text,
      pageCount: numPages,
      translatedPageCount: pagesToRead,
      ...(firstPageSize ? { pageSize: firstPageSize } : {}),
      ...(firstPageLayout ? { layout: firstPageLayout } : {}),
    };
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      // ignore destruction errors
    }
  }
}
