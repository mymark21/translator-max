'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Sparkles, X } from 'lucide-react';

export interface QuoteCardModalProps {
  open: boolean;
  onClose: () => void;
  translatorName: string;
  sourceLabel: string;
  targetLabel: string;
  sourceText: string;
  translatedText: string;
}

type CardAspect = '16:9' | '1:1';

const CARD_DIMENSIONS: Record<CardAspect, { width: number; height: number; label: string }> = {
  '16:9': { width: 1200, height: 675, label: 'Social 16:9' },
  '1:1': { width: 1080, height: 1080, label: 'Square 1:1' },
};

const FONT_STACK =
  'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

const CJK_OR_BREAKABLE_CHAR = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/;

function tokenizeForWrap(paragraph: string): string[] {
  const tokens: string[] = [];
  let buffer = '';
  let bufferType: 'space' | 'word' | null = null;

  for (const ch of Array.from(paragraph)) {
    if (/\s/.test(ch)) {
      if (bufferType === 'word' && buffer) {
        tokens.push(buffer);
        buffer = '';
      }
      bufferType = 'space';
      buffer += ch;
    } else if (CJK_OR_BREAKABLE_CHAR.test(ch)) {
      if (buffer) {
        tokens.push(buffer);
        buffer = '';
      }
      bufferType = null;
      tokens.push(ch);
    } else {
      if (bufferType === 'space' && buffer) {
        tokens.push(buffer);
        buffer = '';
      }
      bufferType = 'word';
      buffer += ch;
    }
  }

  if (buffer) {
    tokens.push(buffer);
  }
  return tokens;
}

function clampLineWithEllipsis(
  ctx: CanvasRenderingContext2D,
  line: string,
  maxWidth: number
): string {
  const trimmed = line.replace(/\s+$/g, '');
  if (ctx.measureText(`${trimmed}…`).width <= maxWidth) {
    return `${trimmed}…`;
  }
  const chars = Array.from(trimmed);
  while (chars.length > 0) {
    chars.pop();
    const candidate = `${chars.join('').replace(/\s+$/g, '')}…`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      return candidate;
    }
  }
  return '…';
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  maxLines: number
): { lines: string[]; truncated: boolean } {
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return { lines: [], truncated: false };

  const paragraphs = normalized.split('\n');
  const lines: string[] = [];
  let truncated = false;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx].trim();
    if (!para) {
      if (lines.length > 0 && lines.length < maxLines) {
        lines.push('');
      }
      continue;
    }

    const tokens = tokenizeForWrap(para);
    let currentLine = '';

    for (const token of tokens) {
      const isSpace = /^\s+$/.test(token);
      if (!currentLine && isSpace) continue;

      const candidate = currentLine + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        lines.push(currentLine.replace(/\s+$/g, ''));
        if (lines.length >= maxLines) {
          truncated = true;
          break;
        }
        currentLine = isSpace ? '' : token;
      }

      // Single token wider than maxWidth (e.g., long URL or cipher string)
      if (currentLine && ctx.measureText(currentLine).width > maxWidth) {
        const chars = Array.from(currentLine);
        let chunk = '';
        for (const ch of chars) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) {
              lines.push(chunk);
              if (lines.length >= maxLines) {
                truncated = true;
                break;
              }
            }
            chunk = ch;
          }
        }
        if (truncated) {
          currentLine = '';
          break;
        }
        currentLine = chunk;
      }
    }

    if (truncated) break;

    if (currentLine.trim()) {
      lines.push(currentLine.replace(/\s+$/g, ''));
      if (lines.length >= maxLines) {
        if (pIdx < paragraphs.length - 1) {
          truncated = true;
        }
        break;
      }
    }
  }

  if (truncated && lines.length > 0) {
    lines[lines.length - 1] = clampLineWithEllipsis(ctx, lines[lines.length - 1], maxWidth);
  }

  return { lines, truncated };
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function renderQuoteCard(
  canvas: HTMLCanvasElement,
  aspect: CardAspect,
  data: {
    translatorName: string;
    sourceLabel: string;
    targetLabel: string;
    sourceText: string;
    translatedText: string;
  }
) {
  const { width, height } = CARD_DIMENSIONS[aspect];
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Slate-to-indigo gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(0.55, '#1e1b4b');
  bgGrad.addColorStop(1, '#312e81');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Ambient radial glows
  const topGlow = ctx.createRadialGradient(
    width * 0.86,
    height * 0.14,
    20,
    width * 0.86,
    height * 0.14,
    width * 0.55
  );
  topGlow.addColorStop(0, 'rgba(99, 102, 241, 0.34)');
  topGlow.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, height);

  const bottomGlow = ctx.createRadialGradient(
    width * 0.15,
    height * 0.88,
    20,
    width * 0.15,
    height * 0.88,
    width * 0.5
  );
  bottomGlow.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  bottomGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, width, height);

  const padX = aspect === '16:9' ? 76 : 80;
  const padY = aspect === '16:9' ? 56 : 72;

  // Subtle inner border frame
  roundedRectPath(ctx, 24, 24, width - 48, height - 48, 28);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Top direction pill ("sourceLabel → targetLabel")
  const pillText = `${data.sourceLabel}  →  ${data.targetLabel}`;
  ctx.font = `600 22px ${FONT_STACK}`;
  const pillTextWidth = ctx.measureText(pillText).width;
  const pillW = Math.min(width - padX * 2, pillTextWidth + 44);
  const pillH = 46;

  roundedRectPath(ctx, padX, padY, pillW, pillH, 23);
  ctx.fillStyle = 'rgba(99, 102, 241, 0.24)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(165, 180, 252, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#e0e7ff';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, padX + 22, padY + pillH / 2 + 1, pillW - 44);

  const contentMaxWidth = width - padX * 2;
  const footerHeight = 64;
  const bodyTop = padY + pillH + (aspect === '16:9' ? 38 : 54);
  const bodyBottom = height - padY - footerHeight;
  const availableBodyHeight = bodyBottom - bodyTop;

  // 3. Original quote block (compact, muted)
  let currentY = bodyTop;
  const sourceClean = data.sourceText.trim();
  if (sourceClean) {
    const sourceFontSize = aspect === '16:9' ? 24 : 26;
    const sourceLineHeight = Math.round(sourceFontSize * 1.42);
    ctx.font = `400 ${sourceFontSize}px ${FONT_STACK}`;
    const maxSourceLines = aspect === '16:9' ? 2 : 3;
    const wrappedSource = wrapCanvasText(
      ctx,
      `“${sourceClean}”`,
      contentMaxWidth,
      maxSourceLines
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.textBaseline = 'top';
    for (const line of wrappedSource.lines) {
      ctx.fillText(line, padX, currentY);
      currentY += sourceLineHeight;
    }

    currentY += aspect === '16:9' ? 24 : 34;

    // Subtle divider line
    ctx.beginPath();
    ctx.moveTo(padX, currentY);
    ctx.lineTo(padX + 84, currentY);
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.65)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    currentY += aspect === '16:9' ? 28 : 38;
  }

  // 4. Bold translated quote (dynamically sized to fit cleanly)
  const targetBudgetHeight = Math.max(120, bodyBottom - currentY);
  const fontCandidates = aspect === '16:9' ? [46, 38, 32, 27] : [50, 42, 35, 29];

  let chosenFont = fontCandidates[fontCandidates.length - 1];
  let chosenLines: string[] = [];
  let chosenLineHeight = Math.round(chosenFont * 1.34);

  for (const size of fontCandidates) {
    const lh = Math.round(size * 1.34);
    const maxLines = Math.max(2, Math.floor(targetBudgetHeight / lh));
    ctx.font = `700 ${size}px ${FONT_STACK}`;
    const result = wrapCanvasText(ctx, data.translatedText, contentMaxWidth - 26, maxLines);
    chosenFont = size;
    chosenLines = result.lines;
    chosenLineHeight = lh;
    if (!result.truncated && result.lines.length * lh <= targetBudgetHeight) {
      break;
    }
  }

  // Accent vertical bar alongside translated quote
  const totalTargetHeight = Math.max(chosenLineHeight, chosenLines.length * chosenLineHeight);
  if (chosenLines.length > 0) {
    roundedRectPath(ctx, padX, currentY + 4, 6, Math.min(totalTargetHeight - 8, targetBudgetHeight), 3);
    ctx.fillStyle = '#818cf8';
    ctx.fill();
  }

  ctx.font = `700 ${chosenFont}px ${FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'top';
  let lineY = currentY;
  for (const line of chosenLines) {
    if (lineY + chosenLineHeight > bodyBottom + 6) break;
    ctx.fillText(line, padX + 26, lineY);
    lineY += chosenLineHeight;
  }

  // Silence unused variable warning if aspect body check changes
  void availableBodyHeight;

  // 5. Footer bar
  const footerLineY = height - padY - 46;
  ctx.beginPath();
  ctx.moveTo(padX, footerLineY);
  ctx.lineTo(width - padX, footerLineY);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const footerTextY = footerLineY + 26;
  ctx.textBaseline = 'middle';

  ctx.font = `500 20px ${FONT_STACK}`;
  ctx.fillStyle = '#a5b4fc';
  ctx.fillText(data.translatorName, padX, footerTextY, contentMaxWidth * 0.6);

  const brandText = 'translatormax.com';
  ctx.font = `600 20px ${FONT_STACK}`;
  const brandW = ctx.measureText(brandText).width;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(brandText, width - padX - brandW, footerTextY);

  // Subtle indigo brand dot before brandText
  ctx.beginPath();
  ctx.arc(width - padX - brandW - 16, footerTextY, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#818cf8';
  ctx.fill();
}

export default function QuoteCardModal({
  open,
  onClose,
  translatorName,
  sourceLabel,
  targetLabel,
  sourceText,
  translatedText,
}: QuoteCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [aspect, setAspect] = useState<CardAspect>('16:9');
  const [copiedImage, setCopiedImage] = useState(false);
  const [copyStatusMessage, setCopyStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    renderQuoteCard(canvasRef.current, aspect, {
      translatorName,
      sourceLabel,
      targetLabel,
      sourceText,
      translatedText,
    });
  }, [open, aspect, translatorName, sourceLabel, targetLabel, sourceText, translatedText]);

  const handleDownloadPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = translatorName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      link.download = `${slug || 'translation'}-quote-card-${aspect === '16:9' ? '1200x675' : '1080x1080'}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [aspect, translatorName]);

  const handleCopyImage = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setCopyStatusMessage(null);

    const supportsClipboardImage =
      typeof navigator !== 'undefined' &&
      !!navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof ClipboardItem !== 'undefined';

    if (!supportsClipboardImage) {
      setCopyStatusMessage('Direct image copy is not supported in this browser. Use Download PNG instead.');
      return;
    }

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) {
        setCopyStatusMessage('Could not render PNG image. Try Download PNG instead.');
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImage(true);
      window.setTimeout(() => setCopiedImage(false), 2000);
    } catch {
      setCopyStatusMessage('Clipboard image permission was blocked. Please use Download PNG.');
    }
  }, []);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-card-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Sparkles size={15} />
            </span>
            <div>
              <h2 id="quote-card-modal-title" className="text-sm font-semibold text-slate-900">
                Share Quote Card
              </h2>
              <p className="text-xs text-slate-500">
                High-res PNG ready for X, Instagram, or WhatsApp
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quote card modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 bg-slate-50/70 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div
              role="group"
              aria-label="Card aspect ratio"
              className="inline-flex rounded-xl border border-slate-200 bg-white p-1"
            >
              {(['16:9', '1:1'] as CardAspect[]).map((ratio) => {
                const active = aspect === ratio;
                return (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => {
                      setAspect(ratio);
                      setCopyStatusMessage(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {CARD_DIMENSIONS[ratio].label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-slate-500 font-medium">
              {CARD_DIMENSIONS[aspect].width} × {CARD_DIMENSIONS[aspect].height} px
            </span>
          </div>

          <div className="flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="w-full h-auto max-h-[52vh] object-contain rounded-xl shadow-lg border border-slate-200/80"
            />
          </div>

          {copyStatusMessage && (
            <p role="status" className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {copyStatusMessage}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 px-5 py-3.5 bg-white">
          <button
            type="button"
            onClick={() => void handleCopyImage()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            {copiedImage ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
            <span>{copiedImage ? 'Copied Image!' : 'Copy Image'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 shadow-xs transition-colors"
          >
            <Download size={15} />
            <span>Download PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
