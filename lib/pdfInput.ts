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

export interface PdfExtractionResult {
  /** Extracted, human-readable text (empty => callers should treat as scanned). */
  text: string;
  /** Total page count of the source document. */
  pageCount: number;
  /** Page size of the first page in points. */
  pageSize?: { width: number; height: number };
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
export async function extractPdfText(file: File): Promise<PdfExtractionResult> {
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

    const pageTexts: string[] = [];
    let firstPageSize: { width: number; height: number } | undefined;

    for (let i = 1; i <= numPages; i++) {
      try {
        const page = await pdf.getPage(i);
        if (i === 1) {
          const viewport = page.getViewport({ scale: 1 });
          firstPageSize = { width: viewport.width, height: viewport.height };
        }
        const content = await page.getTextContent();
        // Join the text run items on a space so words stay intact (not letter soup),
        // but preserve line breaks when item.hasEOL is true, and separate pages with a blank line.
        const pageText = content.items
          .map((item) => {
            if (!('str' in item)) return '';
            const str = item.str;
            return (item as { hasEOL?: boolean }).hasEOL ? str + '\n' : str;
          })
          .join(' ');
        pageTexts.push(pageText);
      } catch (err) {
        console.error(`[pdfInput] failed to extract page ${i}`, err);
        throw new Error('pdf_parse_failed');
      }
    }

    const text = pageTexts.join('\n\n').trim();
    if (!text) {
      // Scanned / image-only PDF: nothing in the text layer to extract.
      throw new Error('no_extractable_text');
    }

    return {
      text,
      pageCount: numPages,
      ...(firstPageSize ? { pageSize: firstPageSize } : {}),
    };
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      // ignore destruction errors
    }
  }
}
