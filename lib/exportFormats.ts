import { PageSize, DEFAULT_PAGE_SIZE } from './pagePresets';
import type { PdfLayout } from './pdfInput';

export type ExportFormat = 'txt' | 'md' | 'pdf';

export const DEFAULT_FORMAT_ORDER: ExportFormat[] = ['txt', 'md', 'pdf'];

/**
 * Reorders export formats so that the specified input format comes first,
 * followed by the remaining formats in DEFAULT_FORMAT_ORDER.
 * Returns a new array. When input is null/undefined or invalid, returns a copy of DEFAULT_FORMAT_ORDER.
 */
export function orderExportFormats(input: ExportFormat | null | undefined): ExportFormat[] {
  if (!input || !DEFAULT_FORMAT_ORDER.includes(input)) {
    return [...DEFAULT_FORMAT_ORDER];
  }
  return [input, ...DEFAULT_FORMAT_ORDER.filter((fmt) => fmt !== input)];
}

const CP1252_EXTRA_CODES = new Set<number>([
  0x152, 0x153, // Œ, œ
  0x160, 0x161, // Š, š
  0x178,        // Ÿ
  0x17d, 0x17e, // Ž, ž
  0x192,        // ƒ
  0x2c6,        // ˆ
  0x2dc,        // ˜
  0x2013, 0x2014, // –—
  0x2018, 0x2019, 0x201a, 0x201b, 0x201c, 0x201d, 0x201e, // ‘’-”“„
  0x2020, 0x2021, 0x2022, // †‡•
  0x2026,       // …
  0x2030,       // ‰
  0x2039, 0x203a, // ‹›
  0x20ac,       // €
  0x2122,       // ™
]);

/**
 * Normalizes text for PDF export by converting newlines to \n and mapping
 * characters that jsPDF's standard fonts misrender into clean ASCII equivalents.
 */
export function normalizeForPdf(text: string): string {
  if (!text) {
    return '';
  }
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/↑/g, '^')
    .replace(/↓/g, 'v')
    .replace(/◊/g, '*')
    .replace(/ﬁ/g, 'fi')
    .replace(/ﬂ/g, 'fl');
}

/**
 * Checks whether the text falls entirely within the cp1252 / WinAnsi range supported by standard jsPDF fonts.
 * Returns true for empty text.
 */
export function canExportPdf(text: string): boolean {
  if (!text) {
    return true;
  }
  const normalized = normalizeForPdf(text);
  if (!normalized) {
    return true;
  }

  for (const char of normalized) {
    const cp = char.codePointAt(0);
    if (cp === undefined) {
      continue;
    }
    const isAllowed =
      cp === 0x0a || // \n
      cp === 0x09 || // \t
      cp === 0x0d || // \r
      (cp >= 0x20 && cp <= 0x7e) ||
      (cp >= 0xa0 && cp <= 0xff) ||
      CP1252_EXTRA_CODES.has(cp);

    if (!isAllowed) {
      return false;
    }
  }

  return true;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, '-');
}

/**
 * Triggers a client-side file download for a Blob using a temporary anchor tag.
 */
export function downloadBlob(filename: string, blob: Blob): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  const safeFilename = sanitizeFilename(filename);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Triggers a client-side file download using Blob and a temporary anchor tag.
 */
export function downloadText(filename: string, text: string, mime: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  const safeFilename = sanitizeFilename(filename);
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Revoke on the next tick: revoking synchronously can cancel the download in
  // some browsers (notably mobile Safari), which reads the blob asynchronously.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads text as a plain text file (.txt).
 */
export function downloadTxt(filenameBase: string, text: string): void {
  downloadText(`${filenameBase}.txt`, text, 'text/plain;charset=utf-8');
}

/**
 * Downloads text as Markdown (.md). Prepends title as '# {title}\n\n' if title is provided.
 */
export function downloadMarkdown(filenameBase: string, text: string, title?: string): void {
  const content =
    title && title.trim().length > 0 ? `# ${title.trim()}\n\n${text}\n` : text;
  downloadText(`${filenameBase}.md`, content, 'text/markdown;charset=utf-8');
}

const MIN_USABLE_DIMENSION = 200;

/**
 * Renders and downloads a PDF via the server-side export API (pdf-lib + Noto Sans CJK).
 */
export async function exportPdfViaServer(
  filenameBase: string,
  text: string,
  opts?: { title?: string; pageSize?: PageSize; layout?: PdfLayout }
): Promise<{ omitted: number }> {
  const res = await fetch('/api/export/pdf', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      title: opts?.title,
      pageSize: opts?.pageSize,
      layout: opts?.layout,
    }),
  });

  if (!res.ok) {
    if (res.status === 422) {
      try {
        const data = (await res.json()) as { error?: string };
        if (data?.error === 'unsupported_characters') {
          throw new Error('pdf_unsupported_characters');
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'pdf_unsupported_characters') {
          throw err;
        }
      }
    }
    throw new Error('pdf_export_failed');
  }

  const omitted = Number(res.headers.get('x-omitted-chars') || 0);
  const blob = await res.blob();
  downloadBlob(`${filenameBase}.pdf`, blob);
  return { omitted };
}

/**
 * Generates and downloads a PDF file using dynamic jsPDF import for pure Latin text,
 * or delegates to the server-side export route for CJK / non-Latin texts.
 */
export async function exportPdf(
  filenameBase: string,
  text: string,
  opts?: { title?: string; pageSize?: PageSize; layout?: PdfLayout }
): Promise<{ omitted: number }> {
  if (!canExportPdf(text)) {
    return exportPdfViaServer(filenameBase, text, opts);
  }

  const { jsPDF } = await import('jspdf');

  const pageSize =
    opts?.pageSize && opts.pageSize.width >= MIN_USABLE_DIMENSION && opts.pageSize.height >= MIN_USABLE_DIMENSION
      ? opts.pageSize
      : DEFAULT_PAGE_SIZE;
  const { width, height } = pageSize;
  const orientation = width > height ? 'landscape' : 'portrait';

  const doc = new jsPDF({
    orientation,
    unit: 'pt',
    format: [width, height],
  });

  const fontSize = opts?.layout?.fontSize ?? 11;
  const lineHeight = opts?.layout?.lineHeight ?? 14;
  let marginLeft = opts?.layout?.margin.left ?? 36;
  let marginRight = opts?.layout?.margin.right ?? 36;
  const marginTop = opts?.layout?.margin.top ?? 36;
  const marginBottom = opts?.layout?.margin.bottom ?? 36;

  let contentWidth = width - marginLeft - marginRight;
  if (contentWidth < 100) {
    marginLeft = 36;
    marginRight = 36;
    contentWidth = width - marginLeft - marginRight;
  }

  const maxY = Math.max(marginTop + lineHeight, height - marginBottom - 15);
  let cursorY = marginTop;

  const titleFontSize = Math.max(14, fontSize + 5);
  const titleLineHeight = Math.max(lineHeight, Math.round(titleFontSize * 1.25));

  if (opts?.title && opts.title.trim().length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(titleFontSize);
    const safeTitle = normalizeForPdf(opts.title.trim());
    const titleLines: string[] = doc.splitTextToSize(safeTitle, contentWidth);
    for (const line of titleLines) {
      if (cursorY + titleLineHeight > maxY) {
        doc.addPage();
        cursorY = marginTop;
      }
      cursorY += titleLineHeight;
      doc.text(line, marginLeft, cursorY);
    }
    cursorY += 10;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  const safeBody = normalizeForPdf(text);
  const bodyLines: string[] = doc.splitTextToSize(safeBody, contentWidth);

  for (const line of bodyLines) {
    if (cursorY + lineHeight > maxY) {
      doc.addPage();
      cursorY = marginTop;
    }
    cursorY += lineHeight;
    if (line.length > 0) {
      doc.text(line, marginLeft, cursorY);
    }
  }

  // Footer: 页码 / 总页数
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(128, 128, 128);
    const footerText = `${p} / ${totalPages}`;
    doc.text(footerText, width / 2, height - 20, { align: 'center' });
  }

  const safeFilename = sanitizeFilename(filenameBase);
  doc.save(`${safeFilename || 'document'}.pdf`);
  return { omitted: 0 };
}
