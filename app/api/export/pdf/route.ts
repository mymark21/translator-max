import { readFile } from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
// @ts-expect-error - subset-font does not provide TypeScript declarations
import subsetFont from 'subset-font';

export const runtime = 'nodejs';

let fontBytesPromise: Promise<Buffer> | null = null;
let cachedSourceFont: any = null;

function getFontBytes(): Promise<Buffer> {
  if (!fontBytesPromise) {
    const fontPath = path.join(process.cwd(), 'assets/fonts/NotoSansCJKsc-Regular.ttf');
    fontBytesPromise = readFile(fontPath).catch((err) => {
      fontBytesPromise = null;
      cachedSourceFont = null;
      throw err;
    });
  }
  return fontBytesPromise;
}

function getSourceFont(bytes: Buffer): any {
  if (!cachedSourceFont) {
    cachedSourceFont = fontkit.create(bytes);
  }
  return cachedSourceFont;
}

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
    fontBytes = await getFontBytes();
    sourceFont = getSourceFont(fontBytes);
  } catch (err) {
    console.error('[pdf export] Font unavailable:', err);
    return NextResponse.json({ error: 'font_unavailable' }, { status: 500 });
  }

  try {
    const rawTitle = typeof body.title === 'string' ? body.title : '';
    const rawCombined = `${rawTitle}${body.text}0123456789/ `;
    const uniqueChars = Array.from(new Set([...rawCombined]));

    const missing: string[] = [];
    for (const char of uniqueChars) {
      const code = char.codePointAt(0)!;
      if (code === 0x0a || code === 0x0d || code === 0x09) {
        continue;
      }
      if (!sourceFont.hasGlyphForCodePoint(code)) {
        missing.push(char);
      }
    }

    if (missing.length > 0) {
      return NextResponse.json(
        {
          error: 'unsupported_characters',
          missing: missing.slice(0, 10).join(''),
        },
        { status: 422 }
      );
    }

    const usedText = uniqueChars.join('');
    const subsetBytes = await subsetFont(fontBytes, usedText, { targetFormat: 'sfnt' });

    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);
    const font = await pdfDoc.embedFont(subsetBytes, { subset: false });

    const maxY = height - marginBottom - 15;
    let cursorY = marginTop;
    let page = pdfDoc.addPage([width, height]);

    const titleStr = typeof body.title === 'string' ? body.title.trim() : '';
    if (titleStr.length > 0) {
      const titleFontSize = Math.max(14, fontSize + 5);
      const titleLineHeight = Math.max(lineHeight, Math.round(titleFontSize * 1.25));
      const titleLines = wrapParagraph(
        titleStr,
        (s) => font.widthOfTextAtSize(s, titleFontSize),
        contentWidth
      );
      for (const tLine of titleLines) {
        if (cursorY + titleLineHeight > maxY) {
          page = pdfDoc.addPage([width, height]);
          cursorY = marginTop;
        }
        cursorY += titleLineHeight;
        if (tLine.length > 0) {
          page.drawText(tLine, {
            x: marginLeft,
            y: height - cursorY,
            size: titleFontSize,
            font,
            color: rgb(0, 0, 0),
          });
        }
      }
      cursorY += 10;
    }

    const normalizedText = body.text.replace(/\r\n?/g, '\n');
    const paragraphs = normalizedText.split('\n');
    const measure = (s: string) => font.widthOfTextAtSize(s, fontSize);

    for (const para of paragraphs) {
      const lines = wrapParagraph(para, measure, contentWidth);
      for (const line of lines) {
        if (cursorY + lineHeight > maxY) {
          page = pdfDoc.addPage([width, height]);
          cursorY = marginTop;
        }
        cursorY += lineHeight;
        if (line.length > 0) {
          page.drawText(line, {
            x: marginLeft,
            y: height - cursorY,
            size: fontSize,
            font,
            color: rgb(0, 0, 0),
          });
        }
      }
    }

    const pages = pdfDoc.getPages();
    const totalPages = pages.length;
    for (let p = 1; p <= totalPages; p++) {
      const pDoc = pages[p - 1];
      const footerText = `${p} / ${totalPages}`;
      const footerWidth = font.widthOfTextAtSize(footerText, 9);
      const footerX = (pDoc.getWidth() - footerWidth) / 2;
      pDoc.drawText(footerText, {
        x: footerX,
        y: 20,
        size: 9,
        font,
        color: rgb(0.5, 0.5, 0.5),
      });
    }

    const pdfBytes = await pdfDoc.save();
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[pdf export] Render failed:', err);
    return NextResponse.json({ error: 'render_failed' }, { status: 500 });
  }
}
