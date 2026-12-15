import { readFile } from 'fs/promises';
import path from 'path';
import fontkit from '@pdf-lib/fontkit';
// @ts-expect-error - subset-font does not provide TypeScript declarations
import subsetFont from 'subset-font';

export interface CoverageResult {
  missing: string[];
  uniqueCount: number;
}

let cachedSourceFontPromise: Promise<{ bytes: Buffer; font: any }> | null = null;

export async function loadPdfSourceFont(): Promise<{ bytes: Buffer; font: any }> {
  if (!cachedSourceFontPromise) {
    const fontPath = path.join(process.cwd(), 'assets/fonts/NotoSansCJKsc-Regular.ttf');
    cachedSourceFontPromise = readFile(fontPath)
      .then((bytes) => {
        const font = fontkit.create(bytes);
        return { bytes, font };
      })
      .catch((err) => {
        cachedSourceFontPromise = null;
        throw err;
      });
  }
  return cachedSourceFontPromise;
}

export function checkCoverage(font: any, text: string): CoverageResult {
  const visibleChars = Array.from(text.replace(/[\n\r\t]/g, ''));
  const uniqueVisible = Array.from(new Set(visibleChars));

  const missing: string[] = [];
  for (const char of uniqueVisible) {
    const code = char.codePointAt(0)!;
    if (!font.hasGlyphForCodePoint(code)) {
      missing.push(char);
    }
  }

  return { missing, uniqueCount: uniqueVisible.length };
}

export function shouldRejectCoverage(result: CoverageResult): boolean {
  if (result.missing.length === 0) {
    return false;
  }
  if (result.missing.length > 30) {
    return true;
  }
  return result.uniqueCount > 0 && result.missing.length / result.uniqueCount > 0.02;
}

export function stripMissingChars(
  text: string,
  missing: string[]
): { text: string; omittedCount: number } {
  if (missing.length === 0) {
    return { text, omittedCount: 0 };
  }
  const missingSet = new Set(missing);
  let omittedCount = 0;
  let res = '';
  for (const ch of text) {
    if (missingSet.has(ch)) {
      omittedCount++;
    } else {
      res += ch;
    }
  }
  return { text: res, omittedCount };
}

export async function buildSubsetFont(sourceBytes: Buffer, text: string): Promise<Uint8Array> {
  const usedText = Array.from(new Set(text)).join('');
  const subsetBytes = await subsetFont(sourceBytes, usedText, { targetFormat: 'sfnt' });
  return subsetBytes;
}
