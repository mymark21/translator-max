import { TranslationResult, TranslationUsage } from '../types';

function parseUsageHeaders(headers: Headers): TranslationUsage | undefined {
  const parseNum = (val: string | null): number | undefined => {
    if (val === null || val === '') return undefined;
    const n = Number(val);
    return isNaN(n) ? undefined : n;
  };
  const tier = headers.get('x-tm-tier') || undefined;
  const limit = parseNum(headers.get('x-tm-hourly-limit'));
  const used = parseNum(headers.get('x-tm-hourly-used'));
  const remaining = parseNum(headers.get('x-tm-hourly-remaining'));
  const resetAt = headers.get('x-tm-hourly-reset') || undefined;
  const monthlyUsed = parseNum(headers.get('x-tm-monthly-used'));
  const monthlyLimit = parseNum(headers.get('x-tm-monthly-limit'));

  if (
    tier !== undefined ||
    limit !== undefined ||
    used !== undefined ||
    remaining !== undefined ||
    resetAt !== undefined ||
    monthlyUsed !== undefined ||
    monthlyLimit !== undefined
  ) {
    return {
      tier,
      limit,
      used,
      remaining,
      resetAt,
      monthlyUsed,
      monthlyLimit,
    };
  }
  return undefined;
}

export const performCustomTranslation = async (
  text: string,
  rules: string,
  onStream: (chunk: string) => void,
  idToken?: string | null,
  opts?: { signal?: AbortSignal }
): Promise<TranslationResult> => {
  if (!text.trim()) {
    return { original: text, translated: '' };
  }
  try {
    const bodyPayload: Record<string, any> = { text, rules };
    if (idToken) {
      bodyPayload.idToken = idToken;
    }

    const res = await fetch('/api/translate/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
      signal: opts?.signal,
    });

    if (!res.ok) {
      let body: any = null;
      let textBody = '';
      try {
        textBody = await res.text();
        body = JSON.parse(textBody);
      } catch {}

      if (body && typeof body.error === 'string') {
        return {
          original: text,
          translated: '',
          error: {
            status: res.status,
            code: body.error,
            tier: body.tier,
            limit: body.limit !== undefined ? Number(body.limit) : undefined,
            used: body.used !== undefined ? Number(body.used) : undefined,
            remaining: body.remaining !== undefined ? Number(body.remaining) : undefined,
            resetAt: body.resetAt !== undefined ? body.resetAt : undefined,
            monthlyUsed: body.monthlyUsed !== undefined ? Number(body.monthlyUsed) : undefined,
            monthlyLimit: body.monthlyLimit !== undefined ? Number(body.monthlyLimit) : undefined,
            maxChars: body.maxChars !== undefined ? Number(body.maxChars) : undefined,
            textLength: body.textLength !== undefined ? Number(body.textLength) : undefined,
            upgradeUrl: body.upgradeUrl,
          },
        };
      }

      return {
        original: text,
        translated: `Translation failed: ${textBody || res.statusText}`,
      };
    }

    if (!res.body) {
      return { original: text, translated: `Translation failed: ${res.statusText}` };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let translatedText = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (chunk) {
        translatedText += chunk;
        onStream(chunk);
      }
    }

    const usage = parseUsageHeaders(res.headers);
    return { original: text, translated: translatedText, usage };
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      return { original: text, translated: '', aborted: true };
    }
    console.error('Translation error:', error);
    return { original: text, translated: 'Translation failed. Please try again later.' };
  }
};

export const performTranslation = async (
  text: string,
  translatorId: string,
  onStream: (chunk: string) => void,
  idToken?: string | null,
  opts?: { targetLang?: string; autoDetect?: boolean; signal?: AbortSignal; styleMode?: string }
): Promise<TranslationResult> => {
  if (!text.trim()) {
    return { original: text, translated: '' };
  }
  try {
    const bodyPayload: Record<string, any> = { text, translatorId };
    if (idToken) {
      bodyPayload.idToken = idToken;
    }
    if (opts?.targetLang !== undefined) {
      bodyPayload.targetLang = opts.targetLang;
    }
    if (opts?.autoDetect !== undefined) {
      bodyPayload.autoDetect = opts.autoDetect;
    }
    if (opts?.styleMode && opts.styleMode !== 'standard') {
      bodyPayload.styleMode = opts.styleMode;
    }

    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
      signal: opts?.signal,
    });

    if (!res.ok) {
      let body: any = null;
      let textBody = '';
      try {
        textBody = await res.text();
        body = JSON.parse(textBody);
      } catch {}

      if (body && typeof body.error === 'string') {
        return {
          original: text,
          translated: '',
          error: {
            status: res.status,
            code: body.error,
            tier: body.tier,
            limit: body.limit !== undefined ? Number(body.limit) : undefined,
            used: body.used !== undefined ? Number(body.used) : undefined,
            remaining: body.remaining !== undefined ? Number(body.remaining) : undefined,
            resetAt: body.resetAt !== undefined ? body.resetAt : undefined,
            monthlyUsed: body.monthlyUsed !== undefined ? Number(body.monthlyUsed) : undefined,
            monthlyLimit: body.monthlyLimit !== undefined ? Number(body.monthlyLimit) : undefined,
            maxChars: body.maxChars !== undefined ? Number(body.maxChars) : undefined,
            textLength: body.textLength !== undefined ? Number(body.textLength) : undefined,
            upgradeUrl: body.upgradeUrl,
          },
        };
      }

      return {
        original: text,
        translated: `Translation failed: ${textBody || res.statusText}`,
      };
    }

    if (!res.body) {
      return { original: text, translated: `Translation failed: ${res.statusText}` };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let translatedText = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (chunk) {
        translatedText += chunk;
        onStream(chunk);
      }
    }

    const usage = parseUsageHeaders(res.headers);
    return { original: text, translated: translatedText, usage };
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      return { original: text, translated: '', aborted: true };
    }
    console.error('Translation error:', error);
    return { original: text, translated: 'Translation failed. Please try again later.' };
  }
};
