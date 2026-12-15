import { UserTier } from './proPlan';

export interface QuotaSnapshot {
  allowed: boolean | number;
  degraded?: boolean;
  code?: string;
  reason?: 'HOURLY_LIMIT' | 'DAILY_LIMIT' | 'MONTHLY_CHAR_LIMIT' | 'PDF_PAGE_LIMIT' | 'PDF_DAILY_LIMIT' | 'FILE_DAILY_LIMIT' | string;
  limit?: number;
  used?: number;
  remaining?: number;
  requested?: number;
  allowedPages?: number;
  resetAt?: string;
  monthlyUsed?: number;
  monthlyLimit?: number;
  /** Window the count limit applies to: an hour for verified, a day for Pro. */
  window?: 'hour' | 'day';
  /** Extra translations granted for sharing in the current hour bucket. */
  bonus?: number;
  eventId?: number;
  pdfPagesUsed?: number;
  pdfPagesLimit?: number;
  pdfPagesRemaining?: number | null;
  pdfJobsUsed?: number;
  pdfJobsLimit?: number;
  textFilesUsed?: number;
  textFilesLimit?: number | null;
  textFilesRemaining?: number | null;
  idempotent?: boolean;
  deducted?: boolean;
}

function getApiBase(): string {
  return (
    process.env.CLOUDFLARE_WORKER_API_BASE ||
    'https://translator-api.tangchijin.workers.dev'
  );
}

let secretMissingWarned = false;

function getInternalSecret(): string | null {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) {
    if (!secretMissingWarned) {
      console.warn(
        '[usageQuota] INTERNAL_API_SECRET is missing; running in degraded fail-open mode'
      );
      secretMissingWarned = true;
    }
    return null;
  }
  return secret;
}

function getFetchDispatcher(url?: string) {
  if (url && (url.includes('mock') || url.includes('localhost') || url.includes('127.0.0.1'))) {
    return undefined;
  }
  const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
  if (!proxyUrl) return undefined;
  try {
    const { ProxyAgent } = require('undici');
    return new ProxyAgent(proxyUrl);
  } catch {
    return undefined;
  }
}

export interface ConsumeQuotaOptions {
  fileHash?: string;
  pageIndex?: number;
  kind?: string;
  files?: number;
}

export async function consumeQuota(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier,
  chars: number,
  pages?: number,
  opts?: ConsumeQuotaOptions
): Promise<QuotaSnapshot> {
  const secret = getInternalSecret();
  if (!secret) {
    return { allowed: true, degraded: true };
  }

  const isPageMode = typeof pages === 'number' && Number.isFinite(pages) && pages > 0;
  const isFileMode = opts?.files !== undefined || opts?.kind === 'text_file' || opts?.kind === 'file';

  const requestBody: Record<string, unknown> = {
    userKey,
    tier,
    chars: isPageMode ? 0 : chars,
  };
  if (isPageMode) {
    requestBody.pages = pages;
  }
  if (opts?.fileHash) {
    requestBody.fileHash = opts.fileHash;
  }
  if (typeof opts?.pageIndex === 'number') {
    requestBody.pageIndex = opts.pageIndex;
  }
  if (opts?.kind) {
    requestBody.kind = opts.kind;
  }
  if (typeof opts?.files === 'number') {
    requestBody.files = opts.files;
  }

  const apiBase = getApiBase();
  const url = `${apiBase}/api/usage/consume`;
  const dispatcher = getFetchDispatcher(url);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify(requestBody),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (!res.ok) {
      console.warn(`[usageQuota] consumeQuota failed with status ${res.status}`);
      return { allowed: true, degraded: true };
    }

    const data = (await res.json()) as QuotaSnapshot;
    return data;
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown consumeQuota error';
    console.warn('[usageQuota] consumeQuota request error, failing open:', message);
    return { allowed: true, degraded: true };
  }
}

/**
 * Idempotently consume quota for a batch of PDF pages identified by (fileHash, pageIndex).
 */
export async function consumePdfPageQuota(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier,
  fileHash: string,
  pageIndex: number,
  pages: number = 1
): Promise<QuotaSnapshot> {
  return consumeQuota(userKey, tier, 0, pages, { fileHash, pageIndex, kind: 'pdf' });
}

/**
 * Consume quota for a TXT or Markdown file (1 file count).
 */
export async function consumeFileQuota(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier,
  fileHash?: string,
  chars?: number
): Promise<QuotaSnapshot> {
  return consumeQuota(userKey, tier, chars ?? 0, undefined, {
    fileHash,
    files: 1,
    kind: 'text_file',
  });
}

export async function readQuota(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier
): Promise<QuotaSnapshot | null> {
  const secret = getInternalSecret();
  if (!secret) {
    return null;
  }

  const apiBase = getApiBase();
  const url = `${apiBase}/api/usage/status?userKey=${encodeURIComponent(userKey)}&tier=${encodeURIComponent(tier)}`;
  const dispatcher = getFetchDispatcher(url);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'x-internal-secret': secret,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (!res.ok) {
      console.warn(`[usageQuota] readQuota failed with status ${res.status}`);
      return null;
    }

    const data = (await res.json()) as QuotaSnapshot;
    return data;
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown readQuota error';
    console.warn('[usageQuota] readQuota request error:', message);
    return null;
  }
}

/**
 * Credits one share's worth of extra translations for the current hour.
 * Returns the hour's total credits, or 0 when the worker could not be reached.
 */
export async function creditQuotaBonus(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier
): Promise<number> {
  const secret = getInternalSecret();
  if (!secret) {
    return 0;
  }

  const apiBase = getApiBase();
  const url = `${apiBase}/api/usage/bonus`;
  const dispatcher = getFetchDispatcher(url);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify({ userKey, tier }),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (!res.ok) {
      console.warn(`[usageQuota] creditQuotaBonus failed with status ${res.status}`);
      return 0;
    }

    const data = (await res.json()) as { bonus?: number };
    return Number(data.bonus ?? 0);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown creditQuotaBonus error';
    console.warn('[usageQuota] creditQuotaBonus request error:', message);
    return 0;
  }
}

export async function releaseQuota(eventId?: number): Promise<void> {  if (typeof eventId !== 'number') {
    return;
  }

  const secret = getInternalSecret();
  if (!secret) {
    return;
  }

  const apiBase = getApiBase();
  const url = `${apiBase}/api/usage/release`;
  const dispatcher = getFetchDispatcher(url);
  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify({ eventId }),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown releaseQuota error';
    console.warn('[usageQuota] releaseQuota request error:', message);
  }
}
