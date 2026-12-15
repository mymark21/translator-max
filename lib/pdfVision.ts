/**
 * Vision translation for scanned PDF pages.
 *
 * A scanned page has no text layer, so the layout-preserving pipeline has
 * nothing to work with. Instead the page image goes to a vision model that
 * returns the translated page directly as Markdown, which
 * `lib/pdfMarkdownExport.ts` then reflows into a clean PDF.
 *
 * Configuration deliberately mirrors app/api/translate/generic/route.ts:
 * the same `DEEPSEEK_API_KEY` / `AI_API_BASE_URL` / `AI_MODEL` env trio and
 * the same OpenAI client construction, so one deployment configures both
 * paths identically.
 */

import OpenAI from 'openai';

export type VisionErrorCode =
  | 'vision_unsupported'
  | 'vision_timeout'
  | 'vision_failed';

export class VisionError extends Error {
  code: VisionErrorCode;

  constructor(code: VisionErrorCode, message: string) {
    super(message);
    this.name = 'VisionError';
    this.code = code;
  }
}

export interface TranslatePageImageInput {
  /** Bare base64 (no data URL prefix). */
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png';
  targetLang: string;
  /** Budget for reasoning + answer together. */
  maxTokens?: number;
}

export interface TranslatePageImageResult {
  markdown: string;
}

/** One page may take ~12 s at low reasoning effort; 90 s covers a slow page. */
export const VISION_TIMEOUT_MS = 90_000;
const DEFAULT_MAX_TOKENS = 4000;

/**
 * Keywords that mark an upstream 4xx as "this endpoint/model cannot take
 * images", which is a configuration problem rather than a transient failure.
 */
const UNSUPPORTED_HINTS = [
  'image',
  'modality',
  'vision',
  'content type',
  'content_type',
  'multi-modal',
  'multimodal',
];

function buildInstruction(targetLang: string): string {
  return (
    `这是一页扫描文档。请直接把整页内容翻译成${targetLang}，用 Markdown 返回：` +
    '保留标题层级、项目符号列表和表格（用管道表格）。' +
    '不要先转写原文，不要加任何说明，不要用代码块包裹。'
  );
}

/** True when a 4xx rejection is about image support rather than a bad request. */
function looksUnsupported(status: number, rawBody: string): boolean {
  if (status < 400 || status >= 500) return false;
  const lower = rawBody.toLowerCase();
  return UNSUPPORTED_HINTS.some((hint) => lower.includes(hint));
}

/** Reads an upstream error body without leaking it into logs or responses. */
async function readErrorBody(err: unknown): Promise<{ status: number; text: string }> {
  const anyErr = err as any;
  const status = Number(anyErr?.status ?? 0);
  const body = anyErr?.error ?? anyErr?.response?.data;
  if (body != null) {
    try {
      return { status, text: typeof body === 'string' ? body : JSON.stringify(body) };
    } catch {
      return { status, text: '' };
    }
  }
  return { status, text: err instanceof Error ? err.message : '' };
}

function toVisionError(err: unknown, rawBody: string, status: number): VisionError {
  if (looksUnsupported(status, rawBody)) {
    return new VisionError(
      'vision_unsupported',
      'The configured model or endpoint does not accept image input.'
    );
  }
  if ((err as any)?.name === 'AbortError' || (err as any)?.name === 'TimeoutError') {
    return new VisionError('vision_timeout', 'Vision translation timed out.');
  }
  // Undici/AbortSignal.timeout surfaces as a TimeoutError inside AbortError in
  // some versions; a status of 0 with a timeout-ish message is the same thing.
  if (status === 0 && /timeout|timed out|aborted/i.test(rawBody)) {
    return new VisionError('vision_timeout', 'Vision translation timed out.');
  }
  return new VisionError('vision_failed', 'Vision translation failed.');
}

/**
 * Sends one page image to the vision model and returns the translated page as
 * Markdown. Rejects with a VisionError carrying one of the documented codes.
 */
export async function translatePageImage(
  input: TranslatePageImageInput
): Promise<TranslatePageImageResult> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new VisionError('vision_failed', 'Translation failed: API key is missing.');
  }

  const model = process.env.AI_MODEL || 'deepseek-chat';
  const openai = new OpenAI({
    apiKey,
    baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
  });

  const body: Record<string, unknown> = {
    model,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: buildInstruction(input.targetLang) },
          {
            type: 'image_url',
            image_url: { url: `data:${input.mimeType};base64,${input.imageBase64}` },
          },
        ],
      },
    ],
    temperature: 0.2,
    max_tokens: input.maxTokens ?? DEFAULT_MAX_TOKENS,
    reasoning: { effort: 'low' },
  };

  const requestOnce = () =>
    openai.chat.completions.create(body as any, {
      signal: AbortSignal.timeout(VISION_TIMEOUT_MS),
    });

  let completion: OpenAI.Chat.Completions.ChatCompletion;
  try {
    completion = await requestOnce();
  } catch (err) {
    const { status, text } = await readErrorBody(err);
    // Reasoning controls are not portable across providers. A 400/422 that is
    // not about images means the field was rejected, so drop it and retry once.
    if ((status === 400 || status === 422) && !looksUnsupported(status, text)) {
      const retryBody = { ...body };
      delete retryBody.reasoning;
      try {
        completion = await openai.chat.completions.create(retryBody as any, {
          signal: AbortSignal.timeout(VISION_TIMEOUT_MS),
        });
      } catch (retryErr) {
        const retryInfo = await readErrorBody(retryErr);
        throw toVisionError(retryErr, retryInfo.text, retryInfo.status);
      }
    } else {
      throw toVisionError(err, text, status);
    }
  }

  const raw = completion.choices?.[0]?.message?.content;
  const text = typeof raw === 'string' ? raw : '';
  const markdown = stripCodeFence(text).trim();
  if (!markdown) {
    throw new VisionError('vision_failed', 'Vision translation returned no content.');
  }
  return { markdown };
}

/** Some models wrap the answer in a fence despite the instruction. */
function stripCodeFence(value: string): string {
  const match = value.match(/^\s*```(?:markdown|md)?\s*\n([\s\S]*?)\n?```\s*$/i);
  return match ? match[1] : value;
}
