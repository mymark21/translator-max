import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb, type Color, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {
  loadPdfSourceFont,
  checkCoverage,
  shouldRejectCoverage,
  stripMissingChars,
  buildSubsetFont,
} from '@/lib/pdfFont';
import { splitTextRuns, makeRunMeasurer } from '@/lib/pdfTextRuns';

export const runtime = 'nodejs';

interface RequestBody {
  text?: unknown;
  title?: unknown;
  pageSize?: {
    width?: unknown;
    height?: unknown;
  };
  layout?: {
    fontSize?: unknown;
    lineHeight?: unknown;
    margin?: {
      top?: unknown;
      right?: unknown;
      bottom?: unknown;
      left?: unknown;
    };
  };
}

function clamp(val: unknown, min: number, max: number, defaultVal: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return defaultVal;
  return Math.min(Math.max(val, min), max);
}

function isCJK(code: number): boolean {
  return (
    (code >= 0x3000 && code <= 0x9fff) ||
    (code >= 0xac00 && code <= 0xd7af) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xff00 && code <= 0xffef) ||
    (code >= 0x20000 && code <= 0x2fa1f)
  );
}

function tokenizeParagraph(text: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < text.length) {
    const code = text.codePointAt(i)!;
    const len = code > 0xffff ? 2 : 1;
    const char = text.slice(i, i + len);

    if (isCJK(code)) {
      tokens.push(char);
      i += len;
    } else if (/\s/.test(char)) {
      let ws = char;
      i += len;
      while (i < text.length) {
        const nextCode = text.codePointAt(i)!;
        const nextLen = nextCode > 0xffff ? 2 : 1;
        const nextChar = text.slice(i, i + nextLen);
        if (/\s/.test(nextChar)) {
          ws += nextChar;
          i += nextLen;
        } else {
          break;
        }
      }
      tokens.push(ws);
    } else {
      let word = char;
      i += len;
      while (i < text.length) {
        const nextCode = text.codePointAt(i)!;
        const nextLen = nextCode > 0xffff ? 2 : 1;
        const nextChar = text.slice(i, i + nextLen);
        if (isCJK(nextCode) || /\s/.test(nextChar)) {
          break;
        }
        word += nextChar;
        i += nextLen;
      }
      tokens.push(word);
    }
  }
  return tokens;
}

function wrapParagraph(
  text: string,
  measureWidth: (str: string) => number,
  maxWidth: number
): string[] {
  if (text.length === 0) {
    return [''];
  }

  const tokens = tokenizeParagraph(text);
  const lines: string[] = [];
  let currentLine = '';

  for (let t = 0; t < tokens.length; t++) {
    const token = tokens[t];

    if (currentLine === '' && /^\s+$/.test(token)) {
      continue;
    }

    const testLine = currentLine + token;
    if (measureWidth(testLine) <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine !== '') {
        lines.push(currentLine);
        currentLine = '';
        if (/^\s+$/.test(token)) {
          continue;
        }
      }

      if (measureWidth(token) <= maxWidth) {
        currentLine = token;
      } else {
        let forced = '';
        let j = 0;
        while (j < token.length) {
          const code = token.codePointAt(j)!;
          const len = code > 0xffff ? 2 : 1;
          const ch = token.slice(j, j + len);
          j += len;

          if (measureWidth(forced + ch) <= maxWidth) {
            forced += ch;
          } else {
            if (forced.length > 0) {
              lines.push(forced);
              forced = ch;
            } else {
              lines.push(ch);
              forced = '';
            }
          }
        }
        if (forced.length > 0) {
          currentLine = forced;
        }
      }
    }
  }

  if (currentLine.length > 0 || lines.length === 0) {
    lines.push(currentLine);
  }

  return lines;
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (typeof body?.text !== 'string' || body.text.trim().length === 0) {
    return NextResponse.json({ error: 'empty_text' }, { status: 400 });
  }

  if (body.text.length > 100000) {
    return NextResponse.json({ error: 'text_too_long' }, { status: 400 });
  }

  const DEFAULT_PAGE_SIZE = { width: 595.28, height: 841.89 };
  let width = DEFAULT_PAGE_SIZE.width;
  let height = DEFAULT_PAGE_SIZE.height;

  if (
    typeof body.pageSize?.width === 'number' &&
    typeof body.pageSize?.height === 'number' &&
    body.pageSize.width >= 200 &&
    body.pageSize.width <= 2000 &&
    body.pageSize.height >= 200 &&
    body.pageSize.height <= 2000
  ) {
    width = body.pageSize.width;
    height = body.pageSize.height;
  }

  const fontSize = clamp(body.layout?.fontSize, 8, 24, 11);
  const lineHeight = clamp(body.layout?.lineHeight, 10, 40, 14);
  const marginTop = clamp(body.layout?.margin?.top, 18, 90, 36);
  const marginRight = clamp(body.layout?.margin?.right, 18, 90, 36);
  const marginBottom = clamp(body.layout?.margin?.bottom, 18, 90, 36);
  const marginLeft = clamp(body.layout?.margin?.left, 18, 90, 36);

  let contentWidth = width - marginLeft - marginRight;
  if (contentWidth < 50) {
    contentWidth = width;
  }

  let fontBytes: Buffer;
  let sourceFont: any;
  try {
    const loaded = await loadPdfSourceFont();
    fontBytes = loaded.bytes;
    sourceFont = loaded.font;
  } catch (err) {
    console.error('[pdf export] Font unavailable:', err);
    return NextResponse.json({ error: 'font_unavailable' }, { status: 500 });
  }

  try {
    const rawTitle = typeof body.title === 'string' ? body.title : '';
    const fullContent = `${rawTitle}${body.text}`;
    const coverage = checkCoverage(sourceFont, fullContent);

    let omittedCount = 0;
    let titleToRender = rawTitle;
    let textToRender = body.text;

    if (coverage.missing.length > 0) {
      if (shouldRejectCoverage(coverage)) {
        return NextResponse.json(
          {
            error: 'unsupported_characters',
            missing: coverage.missing.slice(0, 10).join(''),
          },
          { status: 422 }
        );
      }

      const strippedTitle = stripMissingChars(rawTitle, coverage.missing);
      const strippedText = stripMissingChars(body.text, coverage.missing);
      titleToRender = strippedTitle.text;
      textToRender = strippedText.text;
      omittedCount = strippedTitle.omittedCount + strippedText.omittedCount;
    }

    const subsetBytes = await buildSubsetFont(
      fontBytes,
      `${titleToRender}${textToRender}0123456789/ `
    );

    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);
    const font = await pdfDoc.embedFont(subsetBytes, { subset: false });
    const latinFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const drawMixed = (
      p: PDFPage,
      text: string,
      x: number,
      y: number,
      size: number,
      color: Color
    ) => {
      let cursor = x;
      for (const run of splitTextRuns(text)) {
        const f = run.latin ? latinFont : font;
        p.drawText(run.text, { x: cursor, y, size, font: f, color });
        cursor += f.widthOfTextAtSize(run.text, size);
      }
    };

    const measure = makeRunMeasurer(
      { latin: latinFont, cjk: font },
      (f, s, size) => f.widthOfTextAtSize(s, size)
    );

    const maxY = height - marginBottom - 15;
    let cursorY = marginTop;
    let page = pdfDoc.addPage([width, height]);

    const titleStr = titleToRender.trim();
    if (titleStr.length > 0) {
      const titleFontSize = Math.max(14, fontSize + 5);
      const titleLineHeight = Math.max(lineHeight, Math.round(titleFontSize * 1.25));
      const titleLines = wrapParagraph(
        titleStr,
        (s) => measure(s, titleFontSize),
        contentWidth
      );
      for (const tLine of titleLines) {
        if (cursorY + titleLineHeight > maxY) {
          page = pdfDoc.addPage([width, height]);
          cursorY = marginTop;
        }
        cursorY += titleLineHeight;
        if (tLine.length > 0) {
          drawMixed(
            page,
            tLine,
            marginLeft,
            height - cursorY,
            titleFontSize,
            rgb(0, 0, 0)
          );
        }
      }
      cursorY += 10;
    }

    const normalizedText = textToRender.replace(/\r\n?/g, '\n');
    const paragraphs = normalizedText.split('\n');

    for (const para of paragraphs) {
      const lines = wrapParagraph(
        para,
        (s) => measure(s, fontSize),
        contentWidth
      );
      for (const line of lines) {
        if (cursorY + lineHeight > maxY) {
          page = pdfDoc.addPage([width, height]);
          cursorY = marginTop;
        }
        cursorY += lineHeight;
        if (line.length > 0) {
          drawMixed(
            page,
            line,
            marginLeft,
            height - cursorY,
            fontSize,
            rgb(0, 0, 0)
          );
        }
      }
    }

    const pages = pdfDoc.getPages();
    const totalPages = pages.length;
    for (let p = 1; p <= totalPages; p++) {
      const pDoc = pages[p - 1];
      const footerText = `${p} / ${totalPages}`;
      const footerWidth = measure(footerText, 9);
      const footerX = (pDoc.getWidth() - footerWidth) / 2;
      drawMixed(pDoc, footerText, footerX, 20, 9, rgb(0.5, 0.5, 0.5));
    }

    const pdfBytes = await pdfDoc.save();
    const headers: Record<string, string> = {
      'Content-Type': 'application/pdf',
      'Cache-Control': 'no-store',
    };
    if (omittedCount > 0) {
      headers['X-Omitted-Chars'] = String(omittedCount);
    }
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error('[pdf export] Render failed:', err);
    return NextResponse.json({ error: 'render_failed' }, { status: 500 });
  }
}
