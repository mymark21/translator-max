/**
 * Page rasterization using pdfjs-dist, shared by the browser and Node.
 *
 * In the browser a DOM <canvas> is used. In Node the optional
 * `@napi-rs/canvas` package provides the canvas implementation (pdfjs also
 * needs its DOMMatrix / ImageData / Path2D exports as globals). When that
 * package is unavailable every entry point degrades to `null` instead of
 * throwing, so callers keep their existing fallbacks.
 *
 * NOTE: DO NOT import pdf-lib in this file.
 */

export interface RasterPageOptions {
  scale?: number;
  blurPx?: number;
  quality?: number;
  timeoutMs?: number;
}

export interface RasterPageResult {
  /** RGBA pixels, row-major, origin at the top-left of the page. */
  data: Uint8ClampedArray;
  width: number;
  height: number;
  scale: number;
}

/** Minimal canvas surface shared by DOM canvas and @napi-rs/canvas. */
interface CanvasLike {
  width: number;
  height: number;
  getContext(type: '2d'): CanvasContextLike | null;
  toDataURL?(type?: string, quality?: number): string;
}

interface CanvasContextLike {
  filter?: string;
  fillStyle: unknown;
  getImageData(
    sx: number,
    sy: number,
    sw: number,
    sh: number
  ): { data: Uint8ClampedArray; width: number; height: number };
  fillRect(x: number, y: number, w: number, h: number): void;
  drawImage(image: CanvasLike, dx: number, dy: number): void;
}

interface NodeCanvasModule {
  createCanvas(width: number, height: number): CanvasLike;
  DOMMatrix?: unknown;
  ImageData?: unknown;
  Path2D?: unknown;
}

interface PageSurface {
  canvas: CanvasLike;
  context: CanvasContextLike;
  width: number;
  height: number;
  scale: number;
}

const DEFAULT_TIMEOUT_MS = 8000;

function isBrowserEnvironment(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

let nodeCanvasPromise: Promise<NodeCanvasModule | null> | null = null;

/**
 * Resolves a CommonJS `require` anchored at the working directory, so a
 * bundled server chunk can still find the project's node_modules.
 */
function getNodeRequire(): ((id: string) => unknown) | null {
  try {
    const proc = (
      globalThis as unknown as {
        process?: {
          cwd?: () => string;
          getBuiltinModule?: (id: string) => unknown;
        };
      }
    ).process;
    if (proc?.getBuiltinModule && proc.cwd) {
      const nodeModule = proc.getBuiltinModule('module') as {
        createRequire?: (filename: string) => (id: string) => unknown;
      };
      if (nodeModule?.createRequire) {
        return nodeModule.createRequire(proc.cwd() + '/package.json');
      }
    }
  } catch {
    // process.getBuiltinModule is unavailable (older Node) — fall through.
  }

  try {
    if (typeof require === 'function') {
      return require;
    }
  } catch {
    // no require in this module system
  }

  return null;
}

function normalizeNodeCanvasModule(mod: unknown): NodeCanvasModule | null {
  const maybe = mod as
    | (Partial<NodeCanvasModule> & { default?: Partial<NodeCanvasModule> })
    | null;
  const canvasMod = (maybe?.default ?? maybe) as
    | Partial<NodeCanvasModule>
    | null;
  if (!canvasMod || typeof canvasMod.createCanvas !== 'function') {
    return null;
  }
  return canvasMod as NodeCanvasModule;
}

async function loadNodeCanvas(): Promise<NodeCanvasModule | null> {
  if (isBrowserEnvironment()) return null;
  if (!nodeCanvasPromise) {
    nodeCanvasPromise = (async () => {
      try {
        let mod: unknown = null;
        const req = getNodeRequire();
        if (req) {
          // Non-literal package name keeps bundlers from trying to inline the
          // native addon; it is resolved at runtime from node_modules.
          const packageName = '@napi-rs/canvas';
          mod = req(packageName);
        } else {
          // Last resort: an indirect dynamic import (no static referrer).
          const dynamicImport = new Function(
            'specifier',
            'return import(specifier)'
          ) as (specifier: string) => Promise<unknown>;
          mod = await dynamicImport('@napi-rs/canvas');
        }

        const canvasMod = normalizeNodeCanvasModule(mod);
        if (!canvasMod) return null;

        const globals = globalThis as Record<string, unknown>;
        if (!globals.DOMMatrix && canvasMod.DOMMatrix) {
          globals.DOMMatrix = canvasMod.DOMMatrix;
        }
        if (!globals.ImageData && canvasMod.ImageData) {
          globals.ImageData = canvasMod.ImageData;
        }
        if (!globals.Path2D && canvasMod.Path2D) {
          globals.Path2D = canvasMod.Path2D;
        }
        return canvasMod;
      } catch (err) {
        console.warn('[pdfPageRaster] @napi-rs/canvas unavailable:', err);
        return null;
      }
    })();
  }
  return nodeCanvasPromise;
}

async function createSurface(
  width: number,
  height: number
): Promise<CanvasLike | null> {
  if (width <= 0 || height <= 0) return null;
  if (isBrowserEnvironment()) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas as unknown as CanvasLike;
  }
  const canvasMod = await loadNodeCanvas();
  if (!canvasMod) return null;
  return canvasMod.createCanvas(width, height);
}

/**
 * pdfjs takes a CanvasFactory class through getDocument(); the default Node
 * factory resolves the native addon through `import.meta.url`, which bundlers
 * rewrite to `undefined`. Supplying our own keeps intermediate canvases
 * (patterns, images, masks) working in Node.
 */
function makeCanvasFactoryClass(canvasMod: NodeCanvasModule) {
  type Entry = {
    canvas: CanvasLike | null;
    context: CanvasContextLike | null;
  };

  return class BundledNodeCanvasFactory {
    // pdfjs constructs the factory with { ownerDocument, enableHWA }.
    constructor(_options?: unknown) {}

    create(width: number, height: number): Entry {
      const canvas = canvasMod.createCanvas(width, height);
      const context = canvas.getContext('2d');
      return { canvas, context };
    }

    reset(entry: Entry | null, width: number, height: number): void {
      if (!entry || !entry.canvas) return;
      entry.canvas.width = width;
      entry.canvas.height = height;
    }

    destroy(entry: Entry | null): void {
      if (!entry) return;
      if (entry.canvas) {
        entry.canvas.width = 0;
        entry.canvas.height = 0;
      }
      entry.canvas = null;
      entry.context = null;
    }
  };
}

/**
 * pdfjs in Node draws text from its bundled standard font data. Without this
 * URL non-embedded fonts (Helvetica et al.) render as nothing, which would
 * break colour sampling and blurred backgrounds. Resolves to null when the
 * directory is missing so callers fall back to pdfjs's own warning path.
 */
function getStandardFontDataUrl(): string | null {
  if (isBrowserEnvironment()) return null;
  try {
    const proc = (
      globalThis as unknown as { process?: { cwd?: () => string } }
    ).process;
    const cwd = proc?.cwd?.();
    const req = getNodeRequire();
    if (!cwd || !req) return null;

    const dir = `${cwd}/node_modules/pdfjs-dist/standard_fonts/`;
    const fs = req('node:fs') as { existsSync?: (target: string) => boolean };
    if (!fs?.existsSync?.(dir)) return null;
    return dir;
  } catch {
    return null;
  }
}

/**
 * Hard deadline around a rasterisation. pdf.js can leave render()/destroy()
 * pending forever when its worker is wedged; every rasterisation must fall
 * back to the caller's plain (un-sampled) output instead of hanging.
 */
async function withDeadline<T>(
  pageNumber: number,
  timeoutMs: number,
  work: () => Promise<T | null>
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      console.warn('[pdfPageRaster] timed out on page', pageNumber);
      resolve(null);
    }, timeoutMs);
  });

  try {
    return await Promise.race([work(), deadline]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Single shared rendering pipeline for both plain and blurred rasters. */
async function renderPageSurface(
  file: File,
  pageNumber: number,
  scale: number
): Promise<PageSurface | null> {
  const browser = isBrowserEnvironment();
  const nodeCanvas = browser ? null : await loadNodeCanvas();
  if (!browser && !nodeCanvas) {
    return null;
  }

  let loadingTask: import('pdfjs-dist').PDFDocumentLoadingTask | null = null;

  try {
    const pdfjs = await import('pdfjs-dist');
    if (browser) {
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    }

    const arrayBuffer = await file.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);

    const params: Record<string, unknown> = { data };
    if (!browser && nodeCanvas) {
      params.CanvasFactory = makeCanvasFactoryClass(nodeCanvas);
      params.isOffscreenCanvasSupported = false;
      params.isImageDecoderSupported = false;
      const standardFontDataUrl = getStandardFontDataUrl();
      if (standardFontDataUrl) {
        params.standardFontDataUrl = standardFontDataUrl;
      }
    }

    loadingTask = pdfjs.getDocument(
      params as Parameters<typeof pdfjs.getDocument>[0]
    );

    const pdf = await loadingTask.promise;
    if (pageNumber < 1 || pageNumber > pdf.numPages) {
      return null;
    }

    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale });

    const width = Math.floor(viewport.width);
    const height = Math.floor(viewport.height);
    if (width <= 0 || height <= 0) {
      return null;
    }

    const canvas = await createSurface(width, height);
    if (!canvas) {
      return null;
    }

    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }

    await page.render({
      canvasContext: context as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;

    return { canvas, context, width, height, scale };
  } catch (err) {
    console.warn('[pdfPageRaster] failed to raster page', err);
    return null;
  } finally {
    if (loadingTask) {
      try {
        await loadingTask.destroy();
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Renders one page and returns its raw RGBA pixels (no blur, no JPEG).
 * Returns null on failure, timeout, or when no canvas implementation exists.
 */
export async function rasterPage(
  file: File,
  pageNumber: number,
  opts?: RasterPageOptions
): Promise<RasterPageResult | null> {
  const scale = opts?.scale ?? 2;
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return withDeadline(pageNumber, timeoutMs, async () => {
    const surface = await renderPageSurface(file, pageNumber, scale);
    if (!surface) return null;

    try {
      const image = surface.context.getImageData(
        0,
        0,
        surface.width,
        surface.height
      );
      if (
        !image ||
        !image.data ||
        image.data.length < surface.width * surface.height * 4
      ) {
        return null;
      }
      return {
        data: new Uint8ClampedArray(image.data),
        width: surface.width,
        height: surface.height,
        scale,
      };
    } catch (err) {
      console.warn('[pdfPageRaster] getImageData failed:', err);
      return null;
    }
  });
}

/**
 * Renders a page blurred into JPEG base64 (without the data: prefix).
 * Returns null on failure, timeout, or when no canvas implementation exists.
 */
export async function rasterBlurredPage(
  file: File,
  pageNumber: number,
  opts?: RasterPageOptions
): Promise<{ jpegBase64: string; width: number; height: number } | null> {
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return withDeadline(pageNumber, timeoutMs, async () => {
    const scale = opts?.scale ?? 2;
    const blurPx = opts?.blurPx ?? 10;
    const quality = opts?.quality ?? 0.82;

    const surface = await renderPageSurface(file, pageNumber, scale);
    if (!surface) return null;

    const blurCanvas = await createSurface(surface.width, surface.height);
    if (!blurCanvas || typeof blurCanvas.toDataURL !== 'function') {
      return null;
    }
    const blurCtx = blurCanvas.getContext('2d');
    if (!blurCtx) return null;

    // Fill white background to prevent dark edge artifacts in JPEG encoding
    blurCtx.fillStyle = '#ffffff';
    blurCtx.fillRect(0, 0, surface.width, surface.height);

    // Apply blur filter if supported
    try {
      if (typeof blurCtx.filter === 'string') {
        blurCtx.filter = `blur(${blurPx}px)`;
      }
    } catch {
      // Fallback without blur if filter is unsupported
    }

    blurCtx.drawImage(surface.canvas, 0, 0);

    try {
      const dataUrl = blurCanvas.toDataURL('image/jpeg', quality);
      const commaIdx = dataUrl.indexOf(',');
      const jpegBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      if (!jpegBase64) return null;
      return {
        jpegBase64,
        width: surface.width,
        height: surface.height,
      };
    } catch (err) {
      console.warn('[pdfPageRaster] toDataURL failed:', err);
      return null;
    }
  });
}
