import { NextRequest } from 'next/server';
import OpenAI from 'openai';
import {
  MAX_OUTPUT_TOKENS_GENERIC_BY_TIER,
  type UserTier,
} from '../../../../lib/proPlan';
import { TRUNCATION_NOTICE } from '../../../../lib/truncationNotice';
import {
  guardTranslation,
  releaseQuotaForFailure,
} from '../../../../lib/translationGuard';
import { getClientIp, logAiRequest } from '../../../../lib/requestMeta';

export const runtime = 'nodejs';

/**
 * Character budget for one model call on the segmented (layout PDF) path.
 * A single request can carry thousands of characters while the tier's output
 * cap is only 1,200 tokens, so the document is translated in several calls.
 */
const SEGMENT_BATCH_CHARS_BY_TIER: Record<UserTier, number> = {
  guest: 1200,
  verified: 1200,
  pro: 4000,
};

/**
 * Segments per model call. Marker overhead is real output too: a batch of
 * dozens of one-line segments spends a chunk of the tier's token cap on the
 * [[n]] markers alone and then gets cut before the last segments. Pro has the
 * larger output budget, so only it can afford a dense batch.
 */
const MAX_SEGMENTS_PER_BATCH_BY_TIER: Record<UserTier, number> = {
  guest: 20,
  verified: 20,
  pro: 40,
};

/** One hung upstream call must not stall the rest of the document. */
const SEGMENT_BATCH_TIMEOUT_MS = 90_000;

/**
 * Splits segment indexes into batches by cumulative source length. A segment
 * longer than the whole budget gets a batch of its own instead of looping.
 */
function planSegmentBatches(
  segments: string[],
  charLimit: number,
  maxSegments: number
): number[][] {
  const batches: number[][] = [];
  let current: number[] = [];
  let currentChars = 0;

  for (let i = 0; i < segments.length; i++) {
    const length = segments[i].length;
    if (
      current.length > 0 &&
      (currentChars + length > charLimit || current.length >= maxSegments)
    ) {
      batches.push(current);
      current = [];
      currentChars = 0;
    }
    current.push(i);
    currentChars += length;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

/**
 * Maps one batch's model output back to batch-local segment order. Missing
 * markers (an output that stopped at the token cap) stay empty rather than
 * failing the whole document. Returns null when the model ignored the marker
 * format entirely, so the caller can retry the batch.
 */
function parseBatchOutput(raw: string, expectedCount: number): string[] | null {
  const byIndex = new Map<number, string>();
  const re = /\[\[\s*(\d+)\s*\]\]\s*([\s\S]*?)(?=\n?\s*\[\[\s*\d+\s*\]\]|$)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw)) !== null) {
    const n = Number(match[1]);
    if (Number.isInteger(n) && n >= 1 && n <= expectedCount) {
      byIndex.set(n, match[2].replace(/\s+$/g, '').trim());
    }
  }

  if (byIndex.size === 0) {
    // A single segment needs no markers to be usable; a whole list does.
    if (expectedCount === 1) {
      const plain = raw.trim();
      return plain ? [plain] : null;
    }
    return null;
  }

  const out: string[] = [];
  for (let i = 1; i <= expectedCount; i++) out.push(byIndex.get(i) ?? '');
  return out;
}

export type TranslationTone = 'standard' | 'natural' | 'formal' | 'casual' | 'concise';

const VALID_TONES = new Set<TranslationTone>([
  'standard',
  'natural',
  'formal',
  'casual',
  'concise',
]);

const TONE_MODIFIERS: Record<TranslationTone, string> = {
  standard: '',
  natural:
    'Use natural, idiomatic phrasing that reads as if written by a native speaker while preserving the exact meaning.',
  formal:
    'Use a formal, polite, professional tone suitable for business, academic, or official communication.',
  casual: 'Use a relaxed, conversational, friendly everyday tone.',
  concise: 'Keep the translation clear, crisp, and concise without losing essential meaning.',
};

function sanitizeContextHint(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\r\n\t<>`]/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
}

function buildStyleSuffix(tone: TranslationTone, safeContext: string): string {
  const parts: string[] = [];
  if (TONE_MODIFIERS[tone]) parts.push(TONE_MODIFIERS[tone]);
  if (safeContext) {
    parts.push(`Context for disambiguation (do not translate this context itself): "${safeContext}".`);
  }
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

function buildSegmentInstruction(direction: string, count: number, styleSuffix: string): string {
  return (
    `${direction}${styleSuffix} Provide only the translation without any additional explanations, brackets, or quotes. ` +
    `The user input is a numbered list of ${count} segments, each prefixed with a marker like [[1]]. ` +
    'Translate every segment and output exactly one line per marker, in the same order, formatted as "[[n]] translated text". ' +
    'Do not merge, split, drop or reorder segments, and do not translate or alter the markers themselves. ' +
    'The [[n]] markers are the only brackets allowed in the output.'
  );
}

/** One model call for a batch. Throws on transport/model errors. */
async function translateSegmentBatch(
  openai: OpenAI,
  model: string,
  batch: string[],
  maxTokens: number,
  direction: string,
  styleSuffix: string,
  temperature: number
): Promise<{ texts: string[] | null; truncated: boolean }> {
  const stream = await openai.chat.completions.create(
    {
      model,
      messages: [
        {
          role: 'system',
          content: 'You are a professional translator. Respond with only the translated text.',
        },
        {
          role: 'user',
          content: `${buildSegmentInstruction(direction, batch.length, styleSuffix)}\n\n${batch
            .map((segment, i) => `[[${i + 1}]] ${segment}`)
            .join('\n')}`,
        },
      ],
      stream: true,
      temperature,
      max_tokens: maxTokens,
    },
    { signal: AbortSignal.timeout(SEGMENT_BATCH_TIMEOUT_MS) }
  );

  let raw = '';
  let truncated = false;
  for await (const chunk of stream) {
    if (chunk.choices[0]?.finish_reason === 'length') truncated = true;
    const content = chunk.choices[0]?.delta?.content || '';
    if (content) raw += content;
  }
  return { texts: parseBatchOutput(raw, batch.length), truncated };
}

/**
 * A batch is retried once; if it still fails, its segments stay empty and the
 * remaining batches continue, so one bad batch never loses the whole document.
 */
async function translateSegmentBatchWithRetry(
  openai: OpenAI,
  model: string,
  batch: string[],
  maxTokens: number,
  direction: string,
  styleSuffix: string,
  temperature: number
): Promise<{ texts: string[]; ok: boolean; truncated: boolean }> {
  let truncated = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const parsed = await translateSegmentBatch(
        openai,
        model,
        batch,
        maxTokens,
        direction,
        styleSuffix,
        temperature
      );
      truncated = parsed.truncated;
      if (parsed.texts) return { texts: parsed.texts, ok: true, truncated };
    } catch (err) {
      console.error('[translate/generic] segment batch failed', err);
    }
  }
  return { texts: batch.map(() => ''), ok: false, truncated };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      text?: string;
      segments?: unknown;
      sourceLanguage?: string;
      sourceLanguageCode?: string;
      targetLanguage?: string;
      targetLanguageCode?: string;
      tone?: unknown;
      context?: unknown;
      idToken?: string;
      pdfPages?: unknown;
      fileHash?: unknown;
      batchStart?: unknown;
      pageIndex?: unknown;
      kind?: unknown;
      files?: unknown;
    };
    const {
      text,
      segments,
      sourceLanguage,
      sourceLanguageCode,
      targetLanguage,
      targetLanguageCode,
      idToken,
      pdfPages,
    } = body || {};

    void sourceLanguageCode;
    void targetLanguageCode;
    const clientIp = getClientIp(req);

    // Layout-preserving PDF export sends the document as numbered segments so
    // each translation can be placed back into its own layout block. Same
    // filtering rules as app/api/translate/route.ts.
    const segmentList = Array.isArray(segments)
      ? segments.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : undefined;
    const hasSegments = Boolean(segmentList && segmentList.length > 0);
    const sourceText = hasSegments ? segmentList!.join('\n') : text;

    if (!sourceText || !targetLanguage) {
      return new Response('Bad Request', { status: 400 });
    }

    const parsedPdfPages =
      typeof pdfPages === 'number' && Number.isInteger(pdfPages) && pdfPages > 0
        ? pdfPages
        : undefined;

    const rawFileHash = typeof body?.fileHash === 'string' ? body.fileHash.trim() : undefined;
    const fileHash =
      rawFileHash && /^[a-fA-F0-9]{1,64}$/.test(rawFileHash)
        ? rawFileHash.toLowerCase()
        : undefined;

    const rawBatchStart = body?.batchStart ?? body?.pageIndex;
    const batchStart =
      typeof rawBatchStart === 'number' && Number.isInteger(rawBatchStart) && rawBatchStart > 0
        ? rawBatchStart
        : undefined;

    const kind = body?.kind === 'text_file' || body?.kind === 'pdf' ? body.kind : undefined;
    const files =
      typeof body?.files === 'number' && Number.isInteger(body.files) && body.files > 0
        ? body.files
        : undefined;

    // One guard call per request. Batches below are an implementation detail
    // and must never consume quota again.
    const guard = await guardTranslation(sourceText, idToken, {
      clientIp,
      pdfPages: parsedPdfPages,
      fileHash,
      batchStart,
      kind,
      files,
    });
    if (!guard.ok) {
      logAiRequest({
        route: '/api/translate/generic',
        status: 'blocked',
        ip: clientIp,
        inputChars: sourceText.length,
        detail: String(guard.response.status),
      });
      return guard.response;
    }

    const startedAt = Date.now();
    logAiRequest({
      route: '/api/translate/generic',
      status: 'start',
      ip: clientIp,
      tier: guard.identity.tier,
      uid: guard.identity.uid,
      inputChars: sourceText.length,
    });

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      await releaseQuotaForFailure(guard.quota);
      return new Response('Translation failed: API key is missing.', { status: 500 });
    }

    const autoDetect = !sourceLanguage || sourceLanguageCode === 'auto';
    const direction = autoDetect
      ? `Detect the language and translate the following text to ${targetLanguage}.`
      : `Translate the following text from ${sourceLanguage} to ${targetLanguage}.`;

    const rawTone = typeof body?.tone === 'string' ? body.tone.trim().toLowerCase() : 'standard';
    const tone: TranslationTone = VALID_TONES.has(rawTone as TranslationTone)
      ? (rawTone as TranslationTone)
      : 'standard';
    const safeContext = sanitizeContextHint(body?.context);
    const styleSuffix = buildStyleSuffix(tone, safeContext);
    const temperature = tone === 'natural' || tone === 'casual' ? 0.45 : 0.25;

    const model = process.env.AI_MODEL || 'deepseek-chat';
    const maxTokens = MAX_OUTPUT_TOKENS_GENERIC_BY_TIER[guard.identity.tier];

    const openai = new OpenAI({
      apiKey,
      baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com/v1',
    });

    if (!hasSegments) {
      const instruction = `${direction}${styleSuffix} Provide only the translation without any additional explanations, brackets, or quotes.`;
      const userInputPayload = text ?? '';

      let stream;
      try {
        stream = await openai.chat.completions.create({
          model,
          messages: [
            { role: 'system', content: 'You are a professional translator. Respond with only the translated text.' },
            { role: 'user', content: `${instruction}\n\n${userInputPayload}` },
          ],
          stream: true,
          temperature,
          max_tokens: maxTokens,
        });
      } catch (modelErr) {
        await releaseQuotaForFailure(guard.quota);
        throw modelErr;
      }

      const encoder = new TextEncoder();
      const readable = new ReadableStream<Uint8Array>({
        async start(controller) {
          let outputChars = 0;
          let failed = false;
          let detail: string | undefined;
          try {
            let truncated = false;
            for await (const chunk of stream) {
              const choice = chunk.choices[0];
              if (choice?.finish_reason === 'length') truncated = true;
              const content = choice?.delta?.content || '';
              if (content) {
                outputChars += content.length;
                controller.enqueue(encoder.encode(content));
              }
            }
            if (truncated) controller.enqueue(encoder.encode(TRUNCATION_NOTICE));
          } catch (err) {
            failed = true;
            detail = err instanceof Error ? err.message.slice(0, 160) : 'stream_error';
            controller.error(err);
          } finally {
            logAiRequest({
              route: '/api/translate/generic',
              status: failed ? 'error' : 'done',
              ip: clientIp,
              tier: guard.identity.tier,
              uid: guard.identity.uid,
              inputChars: sourceText.length,
              outputChars,
              ms: Date.now() - startedAt,
              ...(detail ? { detail } : {}),
            });
            controller.close();
          }
        },
      });

      return new Response(readable, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache',
          ...guard.headers,
        },
      });
    }

    const list = segmentList!;
    const batches = planSegmentBatches(
      list,
      SEGMENT_BATCH_CHARS_BY_TIER[guard.identity.tier] ?? SEGMENT_BATCH_CHARS_BY_TIER.guest,
      MAX_SEGMENTS_PER_BATCH_BY_TIER[guard.identity.tier] ??
        MAX_SEGMENTS_PER_BATCH_BY_TIER.guest
    );

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        let anySucceeded = false;
        let outputChars = 0;
        let failed = false;
        let detail: string | undefined;
        try {
          for (let b = 0; b < batches.length; b++) {
            // The client navigated away or aborted: stop spending model calls.
            if (req.signal.aborted) break;
            const batch = batches[b];
            const batchTexts = batch.map((index) => list[index]);
            const { texts, ok, truncated } = await translateSegmentBatchWithRetry(
              openai,
              model,
              batchTexts,
              maxTokens,
              direction,
              styleSuffix,
              temperature
            );
            if (ok) anySucceeded = true;
            console.log(
              `[translate/generic] ${new Date().toISOString()} batch ${b + 1}/${batches.length}: ` +
                `${batch.length} segments, ` +
                `${batchTexts.reduce((sum, s) => sum + s.length, 0)} source chars, ` +
                `filled=${texts.filter((t) => t.trim().length > 0).length}/${batch.length}, ` +
                `truncated=${truncated}, ok=${ok}`
            );

            // Re-number this batch back to global segment order. Emitting a
            // marker for every segment keeps the client parser deterministic
            // even when a batch came back empty.
            let chunk = '';
            for (let i = 0; i < batch.length; i++) {
              chunk += `[[${batch[i] + 1}]] ${texts[i] ?? ''}\n`;
            }
            outputChars += chunk.length;
            controller.enqueue(encoder.encode(chunk));
          }

          if (!anySucceeded) {
            // Nothing was translated at all: give the quota back. The client
            // still receives the (empty) markers, sees no readable text and
            // shows its error instead of exporting a blank document.
            await releaseQuotaForFailure(guard.quota);
          }
        } catch (err) {
          failed = true;
          detail = err instanceof Error ? err.message.slice(0, 160) : 'stream_error';
          controller.error(err);
          return;
        } finally {
          logAiRequest({
            route: '/api/translate/generic',
            status: failed ? 'error' : 'done',
            ip: clientIp,
            tier: guard.identity.tier,
            uid: guard.identity.uid,
            inputChars: sourceText.length,
            outputChars,
            ms: Date.now() - startedAt,
            ...(detail ? { detail } : {}),
          });
        }
        controller.close();
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        ...guard.headers,
      },
    });
  } catch (err: any) {
    return new Response(err?.message || 'Internal Server Error', { status: 500 });
  }
}
