// Browser-only PDF page rasterization for the scanned-document path.
//
// A scanned PDF has no text layer, so the page itself must be turned into an
// image before a vision model can translate it. Rendering happens with
// pdfjs-dist into a DOM <canvas>; this module must never be imported into a
// server bundle and must not depend on @napi-rs/canvas (the Node rasterizer in
// lib/pdfPageRaster.ts owns that side).
//
// The output is a JPEG data URL, kept under the vision route's per-image byte
// cap by walking a quality/width ladder.

// Same worker asset lib/pdfInput.ts and lib/pdfLayout.ts already configure.
const PDF_WORKER_SRC = '/pdf.worker.min.mjs';

const DEFAULT_TARGET_WIDTH = 1400;
const DEFAULT_QUALITY = 0.85;

/** Vision route accepts 3 MB per image; stay clear of the edge. */
const MAX_JPEG_BYTES = Math.floor(2.8 * 1024 * 1024);

/** Quality steps tried before narrowing the page further. */
const QUALITY_STEPS = [0.85, 0.7, 0.55];
/** Width steps, in CSS pixels of the rendered page. */
const WIDTH_STEPS = [1400, 1100, 900];

export interface RasterPageOptions {
  /** Rendered page width in pixels. Default 1400. */
  targetWidth?: number;
  /** JPEG quality for the first attempt. Default 0.85. */
  quality?: number;
}

export interface RasterPageJpeg {
  /** `data:image/jpeg;base64,...` — accepted directly by /api/translate/vision. */
  dataUrl: string;
  width: number;
  height: number;
  /** Decoded JPEG size in bytes, what the server meters and caps. */
  bytes: number;
}

interface LadderStep {
  targetWidth: number;
  quality: number;
}

/** Decoded byte length of a base64 payload, matching the server's accounting. */
function base64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function descendingSteps(start: number, steps: number[]): number[] {
  const values = [start, ...steps].filter((value) => value > 0 && value <= start);
  return Array.from(new Set(values)).sort((a, b) => b - a);
}

/**
 * Quality is lowered at full width first; only then is the page narrowed, and
 * the quality ladder is retried at each new width. The first step is always the
 * caller's requested width/quality.
 */
function buildLadder(opts?: RasterPageOptions): LadderStep[] {
  const startWidth = opts?.targetWidth ?? DEFAULT_TARGET_WIDTH;
  const startQuality = opts?.quality ?? DEFAULT_QUALITY;

  const widths = descendingSteps(
    startWidth,
    WIDTH_STEPS.filter((width) => width <= startWidth)
  );
  const qualities = descendingSteps(
    startQuality,
    QUALITY_STEPS.filter((quality) => quality <= startQuality)
  );

  const ladder: LadderStep[] = [];
  for (const targetWidth of widths) {
    for (const quality of qualities) {
      ladder.push({ targetWidth, quality });
    }
  }
  return ladder;
}

/**
 * Renders one page to a white-backed JPEG data URL at the given size.
 * The canvas is released immediately: a 1400 px page holds ~11 MB of pixels.
 */
async function renderPageJpeg(
  pdf: import('pdfjs-dist').PDFDocumentProxy,
  pageNumber: number,
  targetWidth: number,
  quality: number
): Promise<RasterPageJpeg> {
  const page = await pdf.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  if (!(baseViewport.width > 0) || !(baseViewport.height > 0)) {
    throw new Error('raster_invalid_page');
  }

  const scale = targetWidth / baseViewport.width;
  const viewport = page.getViewport({ scale });
  const width = Math.max(1, Math.floor(viewport.width));
  const height = Math.max(1, Math.floor(viewport.height));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('raster_canvas_unavailable');
  }

  try {
    // Scanned pages are opaque, but a transparent render would encode black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);

    await page.render({ canvasContext: context, viewport }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const comma = dataUrl.indexOf(',');
    if (comma < 0) {
      throw new Error('raster_encode_failed');
    }
    const bytes = base64Bytes(dataUrl.slice(comma + 1));
    return { dataUrl, width, height, bytes };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    try {
      page.cleanup();
    } catch {
      // ignore cleanup errors
    }
  }
}

/**
 * Rasterizes `pageNumber` (1-based) of `file` to a JPEG data URL.
 *
 * The ladder starts at `targetWidth`/`quality` (1400 px / 0.85 by default) and
 * steps quality down to 0.55, then width down to 900 px, until the encoded
 * image fits under 2.8 MB. Throws `raster_too_large` if even the last step
 * does not fit, and `raster_client_only` outside a browser.
 */
export async function rasterPageToJpeg(
  file: File,
  pageNumber: number,
  opts?: RasterPageOptions
): Promise<RasterPageJpeg> {
  if (typeof document === 'undefined') {
    throw new Error('raster_client_only');
  }
  if (!Number.isInteger(pageNumber) || pageNumber < 1) {
    throw new Error('raster_invalid_page');
  }

  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });

  try {
    const pdf = await loadingTask.promise;
    if (pageNumber > pdf.numPages) {
      throw new Error('raster_invalid_page');
    }

    for (const step of buildLadder(opts)) {
      const raster = await renderPageJpeg(
        pdf,
        pageNumber,
        step.targetWidth,
        step.quality
      );
      if (raster.bytes <= MAX_JPEG_BYTES) {
        return raster;
      }
    }

    throw new Error('raster_too_large');
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      // ignore destruction errors
    }
  }
}
