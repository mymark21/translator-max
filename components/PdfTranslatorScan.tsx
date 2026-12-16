'use client';

/**
 * Scanned-PDF translation path for PdfTranslator.
 *
 * A scanned document has no text layer, so instead of translating extracted
 * text we rasterize each page in the browser and let the vision endpoint
 * translate the page image. The result is Markdown, which is re-typeset by
 * /api/export/reflow — the original layout cannot be preserved.
 *
 * Everything scan-specific lives here so PdfTranslator stays a thin dispatcher:
 * the batch pipeline, error copy, and the three small UI pieces.
 */

import React, { useCallback, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { rasterPageToJpeg } from '../lib/pdfRasterClient';
import { SCAN_MODE_NOTICE } from '../lib/scanDetect';

/**
 * Pages per vision request. The endpoint accepts 10 and 12 MB total, but one
 * request holds the connection for one model call per image; three pages is
 * roughly 60–120 s and stays far from the 300 s route limit.
 */
export const SCAN_BATCH_SIZE = 3;

/** A page image that still exceeds the cap after the whole ladder is broken. */
const MAX_RETRIES_PER_BATCH = 1;
const RETRY_BACKOFF_MS = 1200;
/** Guards the retry button: billing happens server-side before the model call. */
export const RETRY_DEBOUNCE_MS = 3000;

/**
 * Module-level so the debounce survives the banner being unmounted while a new
 * run is starting (the banner disappears as soon as `failure` clears).
 */
let lastRetryClickAt = 0;

export const SCAN_MODE_WHY =
  'This PDF has no selectable text layer, so the translation cannot be placed back onto the original pages.';

export interface ScanProgress {
  /** 1-based page currently being read. */
  current: number;
  total: number;
}

export interface ScanFailure {
  text: string;
  /** False for configuration errors (e.g. the model cannot read images). */
  retryable: boolean;
}

export interface ScanRunInput {
  file: File;
  pageCount: number;
  /** Human-readable target language name, as the vision prompt expects it. */
  targetLang: string;
  idToken?: string;
  signal?: AbortSignal;
}

export interface ScanRunResult {
  /** Page Markdown joined in reading order, page separators removed. */
  markdown: string;
  pages: number;
  /** Batches that failed twice and were left out of the output. */
  failedBatches: number;
}

/** A failed vision request, carrying enough context for the caller's policies. */
export class ScanRequestError extends Error {
  code: string;
  status: number;
  body: unknown;

  constructor(code: string, status: number, body: unknown) {
    super(code);
    this.name = 'ScanRequestError';
    this.code = code;
    this.status = status;
    this.body = body;
  }
}

const QUOTA_ERROR_CODES = [
  'pdf_quota_exceeded',
  'HOURLY_LIMIT',
  'DAILY_LIMIT',
  'MONTHLY_CHAR_LIMIT',
  'PRO_REQUIRED_LONG_TEXT',
  'TEXT_TOO_LONG',
];

const VISION_ERROR_COPY: Record<string, ScanFailure> = {
  vision_unsupported: {
    text:
      'The translation model currently in use cannot read images, so scanned PDFs ' +
      'cannot be translated right now. Please contact the site administrator.',
    retryable: false,
  },
  vision_timeout: {
    text: 'Reading a scanned page took too long. Please try again.',
    retryable: true,
  },
  vision_failed: {
    text: 'A scanned page could not be translated. Please try again.',
    retryable: true,
  },
  image_too_large: {
    text: 'A page image is too large to send. Please contact support.',
    retryable: false,
  },
  payload_too_large: {
    text: 'These page images are too large to send at once. Please contact support.',
    retryable: false,
  },
  too_many_images: {
    text: 'Too many pages were sent at once. Please contact support.',
    retryable: false,
  },
  invalid_image: {
    text: 'A page could not be converted to an image. Please contact support.',
    retryable: false,
  },
  empty_images: {
    text: 'No page images were produced. Please try again.',
    retryable: true,
  },
  raster_too_large: {
    text: 'A page is too large to convert even at the lowest quality. Please contact support.',
    retryable: false,
  },
  raster_invalid_page: {
    text: 'A page could not be read from this PDF. Please try another file.',
    retryable: false,
  },
  scan_no_pages: {
    text: 'This PDF has no pages to translate.',
    retryable: false,
  },
};

/**
 * Removes page separators a multiline model response may contain. Only a line
 * that is exactly `---` is dropped: table separator rows (`| --- |`) and
 * horizontal rules encoded inline are left alone, and `---` would otherwise be
 * drawn as a stray horizontal rule in the reflowed PDF.
 */
export function stripPageSeparators(markdown: string): string {
  return markdown
    .split('\n')
    .filter((line) => line.trim() !== '---')
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function isQuotaError(err: unknown): boolean {
  return err instanceof ScanRequestError && QUOTA_ERROR_CODES.includes(err.code);
}

/** 5xx (except 501) is transient; 4xx is a request/configuration problem. */
function isRetryableError(err: unknown): boolean {
  if (!(err instanceof ScanRequestError)) return false;
  if (err.code === 'vision_unsupported') return false;
  if (VISION_ERROR_COPY[err.code] && !VISION_ERROR_COPY[err.code].retryable) {
    return false;
  }
  return err.status === 0 || err.status >= 500;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Computes hex SHA-256 digest of a File or Blob for quota idempotency. */
export async function computeSha256Hex(file: File | Blob): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(digest));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Posts one batch of page images; normalizes every failure into ScanRequestError. */
async function postBatch(
  images: string[],
  targetLang: string,
  idToken: string | undefined,
  signal?: AbortSignal,
  opts?: { fileHash?: string; batchStart?: number }
): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/translate/vision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        images,
        targetLang,
        ...(idToken ? { idToken } : {}),
        ...(opts?.fileHash ? { fileHash: opts.fileHash } : {}),
        ...(opts?.batchStart ? { batchStart: opts.batchStart } : {}),
      }),
      signal,
    });
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new ScanRequestError('vision_failed', 0, null);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Non-JSON error page; the status still drives the message.
  }

  if (!res.ok) {
    const code =
      body && typeof (body as { error?: unknown }).error === 'string'
        ? (body as { error: string }).error
        : 'vision_failed';
    throw new ScanRequestError(code, res.status, body);
  }

  const markdown = (body as { markdown?: unknown })?.markdown;
  return typeof markdown === 'string' ? markdown : '';
}

/** One batch, retried once on transient failures. */
type BatchResult =
  | { ok: true; markdown: string }
  | { ok: false; error: unknown };

async function requestBatch(
  images: string[],
  targetLang: string,
  idToken: string | undefined,
  signal?: AbortSignal,
  opts?: { fileHash?: string; batchStart?: number }
): Promise<BatchResult> {
  for (let attempt = 0; attempt <= MAX_RETRIES_PER_BATCH; attempt++) {
    try {
      return { ok: true, markdown: await postBatch(images, targetLang, idToken, signal, opts) };
    } catch (err) {
      if (isAbortError(err) || isQuotaError(err) || !isRetryableError(err)) {
        throw err;
      }
      if (attempt === MAX_RETRIES_PER_BATCH) return { ok: false, error: err };
      await delay(RETRY_BACKOFF_MS);
    }
  }
  return { ok: false, error: null };
}

/** Maps a thrown error to UI copy; null means the caller handles it (quota/abort). */
function describeScanError(err: unknown): ScanFailure | null {
  if (isAbortError(err)) return null;
  if (isQuotaError(err)) return null;
  if (err instanceof ScanRequestError) {
    return (
      VISION_ERROR_COPY[err.code] ?? {
        text: `Scanned page translation failed (${err.code}). Please try again.`,
        retryable: isRetryableError(err),
      }
    );
  }
  if (err instanceof Error && VISION_ERROR_COPY[err.message]) {
    return VISION_ERROR_COPY[err.message];
  }
  return {
    text: 'Scanned page translation failed. Please try again.',
    retryable: true,
  };
}

export interface UseScanTranslation {
  progress: ScanProgress | null;
  failure: ScanFailure | null;
  reset: () => void;
  run: (input: ScanRunInput) => Promise<ScanRunResult | null>;
}

/**
 * Runs the scanned-page pipeline: rasterize → 3 pages per vision request →
 * join Markdown. Quota errors are rethrown so the caller can reuse the PDF
 * flow's upsell handling; vision/raster errors become `failure` copy.
 */
export function useScanTranslation(): UseScanTranslation {
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [failure, setFailure] = useState<ScanFailure | null>(null);

  const reset = useCallback(() => {
    setProgress(null);
    setFailure(null);
  }, []);

  const run = useCallback(
    async (input: ScanRunInput): Promise<ScanRunResult | null> => {
      const { file, pageCount, targetLang, idToken, signal } = input;
      if (!Number.isInteger(pageCount) || pageCount <= 0) {
        setFailure(VISION_ERROR_COPY.scan_no_pages);
        return null;
      }

      setFailure(null);
      setProgress({ current: 1, total: pageCount });

      const sections: string[] = [];
      let failedBatches = 0;
      let lastBatchError: unknown = null;
      const fileHash = await computeSha256Hex(file).catch(() => undefined);

      try {
        for (let start = 0; start < pageCount; start += SCAN_BATCH_SIZE) {
          const end = Math.min(start + SCAN_BATCH_SIZE, pageCount);
          const batchStart = start + 1;
          const images: string[] = [];

          for (let page = start + 1; page <= end; page++) {
            setProgress({ current: page, total: pageCount });
            const raster = await rasterPageToJpeg(file, page);
            images.push(raster.dataUrl);
          }

          const batch = await requestBatch(images, targetLang, idToken, signal, {
            fileHash,
            batchStart,
          });
          if (!batch.ok) {
            // This batch failed twice: leave it out and keep the rest.
            failedBatches += 1;
            lastBatchError = batch.error;
            continue;
          }
          sections.push(stripPageSeparators(batch.markdown));
        }
      } catch (err) {
        const described = describeScanError(err);
        if (!described) throw err; // quota / abort: caller decides
        setFailure(described);
        return null;
      } finally {
        setProgress(null);
      }

      if (sections.every((section) => section.length === 0)) {
        const described = describeScanError(lastBatchError);
        setFailure(
          described ?? {
            text:
              'None of the pages could be translated, so no PDF was produced. ' +
              'Please try again.',
            retryable: true,
          }
        );
        return null;
      }

      return {
        markdown: sections.filter((section) => section.length > 0).join('\n\n'),
        pages: pageCount,
        failedBatches,
      };
    },
    []
  );

  return { progress, failure, reset, run };
}

/** Re-typesets Markdown into an A4 PDF via the server renderer. */
export async function exportReflowedPdf(markdown: string): Promise<Blob> {
  const clean = stripPageSeparators(markdown);
  if (!clean) throw new Error('reflow_empty');

  const res = await fetch('/api/export/reflow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ markdown: clean }),
  });
  if (!res.ok) throw new Error('reflow_failed');
  return res.blob();
}

/** Amber notice explaining why the scan path was chosen. */
export const ScanModeNotice: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    className="mx-4 mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
  >
    <p className="font-medium">{SCAN_MODE_NOTICE}</p>
    <p className="mt-1 text-amber-700">{SCAN_MODE_WHY}</p>
  </div>
);

/** "Page i / N" while the scanned pages are read. */
export const ScanProgressText: React.FC<{ progress: ScanProgress }> = ({ progress }) => (
  <span className="text-slate-600">
    Page {Math.min(progress.current, progress.total)} / {progress.total}
  </span>
);

/**
 * Failure copy with an optional retry action. The button debounces itself: the
 * server bills pages before the model call, so a double click must not start a
 * second run.
 */
export const ScanFailureBanner: React.FC<{
  failure: ScanFailure;
  busy: boolean;
  onRetry: () => void;
}> = ({ failure, busy, onRetry }) => {
  const handleRetry = () => {
    if (busy) return;
    const now = Date.now();
    if (now - lastRetryClickAt < RETRY_DEBOUNCE_MS) return;
    lastRetryClickAt = now;
    onRetry();
  };

  return (
    <div className="m-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-start">
      <AlertCircle size={18} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-sm text-red-700">{failure.text}</p>
        {failure.retryable && (
          <>
            <button
              type="button"
              onClick={handleRetry}
              disabled={busy}
              className="mt-2 inline-flex items-center gap-1 rounded-md border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? <Loader2 size={12} className="animate-spin" /> : null}
              Retry translation
            </button>
            <p className="mt-1 text-xs text-red-500">
              Retrying reads the pages again and uses the page allowance again.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
