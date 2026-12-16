import { NextRequest, NextResponse } from 'next/server';
import { getClientIp } from '@/lib/requestMeta';

export const runtime = 'nodejs';

const TRANSLATOR_ID_REGEX = /^[a-z0-9-]{1,120}$/;
const DEFAULT_TRANSLATOR_ID = 'default';

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const MAX_RATE_LIMIT_BUCKETS = 20_000;
const MAX_TRANSLATORS = 10_000;
const MAX_VOTERS_PER_TRANSLATOR = 50_000;

interface RateLimitBucket {
  count: number;
  windowStart: number;
}

interface RatingsStoreState {
  votesByTranslator: Map<string, Map<string, number>>;
  rateLimits: Map<string, RateLimitBucket>;
}

const globalForRatings = globalThis as typeof globalThis & {
  __tmRatingsStore?: RatingsStoreState;
};

function getStore(): RatingsStoreState {
  if (!globalForRatings.__tmRatingsStore) {
    globalForRatings.__tmRatingsStore = {
      votesByTranslator: new Map<string, Map<string, number>>(),
      rateLimits: new Map<string, RateLimitBucket>(),
    };
  }
  return globalForRatings.__tmRatingsStore;
}

function noStoreJson(body: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function isValidRating(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0.5 &&
    value <= 5 &&
    Math.round(value * 2) === value * 2
  );
}

function computeAggregate(votes: Map<string, number> | undefined): {
  count: number;
  average: number;
} {
  if (!votes || votes.size === 0) {
    return { count: 0, average: 0 };
  }

  let sum = 0;
  for (const score of votes.values()) {
    sum += score;
  }

  const count = votes.size;
  const average = Math.round((sum / count) * 10) / 10;
  return { count, average };
}

function checkRateLimit(ip: string): { limited: boolean; retryAfter?: number } {
  const { rateLimits } = getStore();
  const now = Date.now();
  const existing = rateLimits.get(ip);

  if (!existing || now - existing.windowStart >= RATE_LIMIT_WINDOW_MS) {
    rateLimits.set(ip, { count: 1, windowStart: now });

    if (rateLimits.size > MAX_RATE_LIMIT_BUCKETS) {
      for (const [key, bucket] of rateLimits) {
        if (now - bucket.windowStart >= RATE_LIMIT_WINDOW_MS) {
          rateLimits.delete(key);
        }
      }
      while (rateLimits.size > MAX_RATE_LIMIT_BUCKETS) {
        const oldestKey = rateLimits.keys().next().value;
        if (oldestKey === undefined) break;
        rateLimits.delete(oldestKey);
      }
    }

    return { limited: false };
  }

  existing.count += 1;
  if (existing.count > RATE_LIMIT_MAX_REQUESTS) {
    const retryAfter = Math.max(
      1,
      Math.ceil((existing.windowStart + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    return { limited: true, retryAfter };
  }

  return { limited: false };
}

function setBoundedVote(
  votesByTranslator: Map<string, Map<string, number>>,
  translatorId: string,
  voterKey: string,
  rating: number
): Map<string, number> {
  let votes = votesByTranslator.get(translatorId);
  if (!votes) {
    if (votesByTranslator.size >= MAX_TRANSLATORS) {
      const oldestTranslator = votesByTranslator.keys().next().value;
      if (oldestTranslator !== undefined) {
        votesByTranslator.delete(oldestTranslator);
      }
    }
    votes = new Map<string, number>();
    votesByTranslator.set(translatorId, votes);
  }

  if (!votes.has(voterKey) && votes.size >= MAX_VOTERS_PER_TRANSLATOR) {
    const oldestVoter = votes.keys().next().value;
    if (oldestVoter !== undefined) {
      votes.delete(oldestVoter);
    }
  }

  votes.set(voterKey, rating);
  return votes;
}

export async function GET(req: NextRequest) {
  const rawId = req.nextUrl.searchParams.get('translatorId');
  const translatorId = rawId === null || rawId === '' ? DEFAULT_TRANSLATOR_ID : rawId;

  if (!TRANSLATOR_ID_REGEX.test(translatorId)) {
    return noStoreJson({ error: 'Invalid translatorId' }, 400);
  }

  const { votesByTranslator } = getStore();
  const { count, average } = computeAggregate(votesByTranslator.get(translatorId));

  return noStoreJson({
    translatorId,
    count,
    average,
  });
}

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateLimit = checkRateLimit(clientIp);
  if (rateLimit.limited) {
    return noStoreJson(
      { error: 'Too many requests. Please try again shortly.' },
      429,
      rateLimit.retryAfter ? { 'Retry-After': String(rateLimit.retryAfter) } : undefined
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return noStoreJson({ error: 'Invalid JSON body' }, 400);
  }

  if (!body || typeof body !== 'object') {
    return noStoreJson({ error: 'Invalid request payload' }, 400);
  }

  const payload = body as {
    translatorId?: unknown;
    rating?: unknown;
    clientId?: unknown;
  };

  if (
    typeof payload.translatorId !== 'string' ||
    !TRANSLATOR_ID_REGEX.test(payload.translatorId)
  ) {
    return noStoreJson({ error: 'Invalid translatorId' }, 400);
  }

  if (!isValidRating(payload.rating)) {
    return noStoreJson(
      { error: 'Rating must be between 0.5 and 5.0 in 0.5 steps' },
      400
    );
  }

  const rawClientId =
    typeof payload.clientId === 'string' ? payload.clientId.trim().slice(0, 128) : '';
  const voterKey = rawClientId ? `cid:${rawClientId}` : `ip:${clientIp}`;

  const { votesByTranslator } = getStore();
  const votes = setBoundedVote(
    votesByTranslator,
    payload.translatorId,
    voterKey,
    payload.rating
  );
  const { count, average } = computeAggregate(votes);

  return noStoreJson({
    ok: true,
    translatorId: payload.translatorId,
    count,
    average,
    userRating: payload.rating,
  });
}
