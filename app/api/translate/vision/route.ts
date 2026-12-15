import { NextRequest } from 'next/server';
import {
  translatePageImage,
  VisionError,
} from '../../../../lib/pdfVision';
import {
  guardTranslation,
  releaseQuotaForFailure,
} from '../../../../lib/translationGuard';
import { getClientIp } from '../../../../lib/requestMeta';

export const runtime = 'nodejs';
/** Ten scanned pages at roughly 12 s each still fits well inside this. */
export const maxDuration = 300;

const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_TOTAL_BYTES = 12 * 1024 * 1024;

/** Shared placeholder for the guard: the scan path is metered by page count. */
const GUARD_PLACEHOLDER = '[scanned page]';

interface ParsedImage {
  base64: string;
  mimeType: 'image/jpeg' | 'image/png';
  bytes: number;
}

function json(body: unknown, status: number, headers?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

/** Decoded byte length of a base64 payload without materialising it. */
function base64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

/**
 * Accepts a data URL (`data:image/jpeg;base64,...`) or bare base64 plus an
 * optional mime hint. Returns null when the mime type is not one we can send.
 */
function parseImage(
  raw: unknown,
  mimeHint: unknown
): ParsedImage | null {
  if (typeof raw !== 'string' || raw.trim().length === 0) return null;

  const value = raw.trim();
  let base64 = value;
  let mimeType: string | undefined;

  const dataUrl = value.match(/^data:([^;,]+);base64,([\s\S]*)$/);
  if (dataUrl) {
    mimeType = dataUrl[1].toLowerCase();
    base64 = dataUrl[2];
  } else if (typeof mimeHint === 'string' && mimeHint.trim().length > 0) {
    mimeType = mimeHint.trim().toLowerCase();
  }

  mimeType = mimeType || 'image/jpeg';
  if (mimeType !== 'image/jpeg' && mimeType !== 'image/png') return null;

  return {
    base64,
    mimeType: mimeType as 'image/jpeg' | 'image/png',
    bytes: base64Bytes(base64),
  };
}

function visionStatus(code: VisionError['code']): number {
  switch (code) {
    case 'vision_unsupported':
      return 501;
    case 'vision_timeout':
      return 504;
    default:
      return 502;
  }
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    images?: unknown;
    mimeType?: unknown;
    mimeTypes?: unknown;
    targetLang?: unknown;
    idToken?: unknown;
    fileHash?: unknown;
    batchStart?: unknown;
  };

  const { images, targetLang, idToken } = body || {};

  const rawFileHash = typeof body?.fileHash === 'string' ? body.fileHash.trim() : undefined;
  const fileHash =
    rawFileHash && /^[a-fA-F0-9]{1,64}$/.test(rawFileHash)
      ? rawFileHash.toLowerCase()
      : undefined;

  const rawBatchStart = body?.batchStart;
  const batchStart =
    typeof rawBatchStart === 'number' && Number.isInteger(rawBatchStart) && rawBatchStart > 0
      ? rawBatchStart
      : undefined;

  if (typeof targetLang !== 'string' || targetLang.trim().length === 0) {
    return json({ error: 'invalid_target_lang' }, 400);
  }

  if (!Array.isArray(images) || images.length === 0) {
    return json({ error: 'empty_images' }, 400);
  }

  if (images.length > MAX_IMAGES) {
    return json({ error: 'too_many_images', limit: MAX_IMAGES }, 400);
  }

  const mimeHints = Array.isArray(body.mimeTypes)
    ? body.mimeTypes
    : Array.isArray(body.mimeType)
    ? body.mimeType
    : [];

  const parsed: ParsedImage[] = [];
  for (let i = 0; i < images.length; i++) {
    const image = parseImage(images[i], mimeHints[i]);
    if (!image) {
      return json({ error: 'invalid_image', index: i }, 400);
    }
    if (image.bytes > MAX_IMAGE_BYTES) {
      return json(
        { error: 'image_too_large', index: i, limit: MAX_IMAGE_BYTES },
        413
      );
    }
    parsed.push(image);
  }

  const totalBytes = parsed.reduce((sum, image) => sum + image.bytes, 0);
  if (totalBytes > MAX_TOTAL_BYTES) {
    return json({ error: 'payload_too_large', limit: MAX_TOTAL_BYTES }, 413);
  }

  const clientIp = getClientIp(req);

  // One guard call for the whole request, metered by page count exactly like
  // the PDF path in app/api/translate/generic/route.ts.
  const guard = await guardTranslation(GUARD_PLACEHOLDER, idToken, {
    clientIp,
    pdfPages: parsed.length,
    fileHash,
    batchStart,
  });
  if (!guard.ok) {
    if (guard.response.status === 429) {
      try {
        const raw = await guard.response.text();
        const parsedBody = JSON.parse(raw);
        if (parsedBody.error === 'pdf_quota_exceeded') {
          return new Response(
            JSON.stringify({
              ...parsedBody,
              code: 'page_budget',
              remaining: parsedBody.remaining ?? 0,
              requested: parsed.length,
              allowed: false,
            }),
            {
              status: 429,
              headers: guard.response.headers,
            }
          );
        }
        return new Response(raw, {
          status: guard.response.status,
          headers: guard.response.headers,
        });
      } catch {
        return guard.response;
      }
    }
    return guard.response;
  }

  const sections: string[] = [];
  try {
    for (const image of parsed) {
      const { markdown } = await translatePageImage({
        imageBase64: image.base64,
        mimeType: image.mimeType,
        targetLang: targetLang.trim(),
      });
      sections.push(markdown);
    }
  } catch (err) {
    // A failed request must not eat the user's page allowance.
    await releaseQuotaForFailure(guard.quota);
    if (err instanceof VisionError) {
      return json({ error: err.code }, visionStatus(err.code), guard.headers);
    }
    return json({ error: 'vision_failed' }, 502, guard.headers);
  }

  return json(
    {
      markdown: sections.join('\n\n---\n\n'),
      pages: sections.length,
      ...(guard.quota?.idempotent !== undefined ? { idempotent: guard.quota.idempotent } : {}),
      ...(guard.quota?.deducted !== undefined ? { deducted: guard.quota.deducted } : {}),
    },
    200,
    guard.headers
  );
}
