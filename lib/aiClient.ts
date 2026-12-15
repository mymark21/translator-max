import OpenAI from 'openai';

const clientPool = new Map<string, OpenAI>();

export const STREAM_RESPONSE_HEADERS = {
  'Content-Type': 'text/plain; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no',
  'X-Content-Type-Options': 'nosniff',
} as const;

const TRANSIENT_HTTP_STATUS = new Set([429, 500, 502, 503, 504]);
const TRANSIENT_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
  'EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_SOCKET',
  'UND_ERR_HEADERS_TIMEOUT',
]);

/**
 * Reuse OpenAI SDK instances per (baseURL, apiKey) to keep HTTP keep-alive
 * sockets warm and eliminate per-request client allocation under peak traffic.
 */
export function getOpenAIClient(apiKey: string, baseURL?: string): OpenAI {
  const resolvedBase = baseURL || 'https://api.deepseek.com/v1';
  const cacheKey = `${resolvedBase}|${apiKey}`;
  const cached = clientPool.get(cacheKey);
  if (cached) return cached;

  const client = new OpenAI({
    apiKey,
    baseURL: resolvedBase,
    maxRetries: 0, // retries handled explicitly with abort awareness
  });
  clientPool.set(cacheKey, client);
  return client;
}

export function combineAbortSignals(
  reqSignal?: AbortSignal | null,
  timeoutMs = 45_000
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();

  const onReqAbort = () => {
    controller.abort(reqSignal?.reason ?? new DOMException('Client disconnected', 'AbortError'));
  };

  if (reqSignal) {
    if (reqSignal.aborted) {
      onReqAbort();
    } else {
      reqSignal.addEventListener('abort', onReqAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    controller.abort(new DOMException('Upstream LLM timeout', 'TimeoutError'));
  }, timeoutMs);

  const cleanup = () => {
    clearTimeout(timer);
    if (reqSignal) {
      reqSignal.removeEventListener('abort', onReqAbort);
    }
  };

  return { signal: controller.signal, cleanup };
}

export function isAbortLikeError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { name?: string; code?: string };
  return anyErr.name === 'AbortError' || anyErr.code === 'ABORT_ERR';
}

export function isTransientAiError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  if (isAbortLikeError(err)) return false;

  const anyErr = err as {
    name?: string;
    status?: number;
    code?: string;
    cause?: { code?: string };
  };
  if (anyErr.name === 'TimeoutError') return true;
  if (typeof anyErr.status === 'number') {
    if (TRANSIENT_HTTP_STATUS.has(anyErr.status)) return true;
    return false;
  }
  const code = anyErr.code || anyErr.cause?.code;
  if (typeof code === 'string' && TRANSIENT_NETWORK_CODES.has(code)) {
    return true;
  }
  return false;
}

export async function createStreamWithRetry<T>(
  factory: (signal: AbortSignal) => Promise<T>,
  reqSignal?: AbortSignal | null,
  opts?: { timeoutMs?: number; maxAttempts?: number; retryDelayMs?: number }
): Promise<{ stream: T; cleanup: () => void }> {
  const timeoutMs = opts?.timeoutMs ?? 45_000;
  const maxAttempts = opts?.maxAttempts ?? 2;
  const retryDelayMs = opts?.retryDelayMs ?? 350;

  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (reqSignal?.aborted) {
      throw reqSignal.reason ?? new DOMException('Client disconnected', 'AbortError');
    }
    const { signal, cleanup } = combineAbortSignals(reqSignal, timeoutMs);
    try {
      const stream = await factory(signal);
      return { stream, cleanup };
    } catch (err) {
      cleanup();
      lastErr = err;
      const canRetry =
        attempt < maxAttempts && !reqSignal?.aborted && isTransientAiError(err);
      if (!canRetry) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 200);
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs + jitter));
    }
  }
  throw lastErr;
}
