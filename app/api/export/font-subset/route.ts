import { NextRequest, NextResponse } from 'next/server';
import {
  loadPdfSourceFont,
  checkCoverage,
  shouldRejectCoverage,
  stripMissingChars,
  buildSubsetFont,
} from '@/lib/pdfFont';

export const runtime = 'nodejs';

interface RequestBody {
  text?: unknown;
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

  if (body.text.length > 200000) {
    return NextResponse.json({ error: 'text_too_long' }, { status: 400 });
  }

  let sourceBytes: Buffer;
  let sourceFont: any;
  try {
    const loaded = await loadPdfSourceFont();
    sourceBytes = loaded.bytes;
    sourceFont = loaded.font;
  } catch (err) {
    console.error('[font subset] Font unavailable:', err);
    return NextResponse.json({ error: 'font_unavailable' }, { status: 500 });
  }

  try {
    const coverage = checkCoverage(sourceFont, body.text);

    if (shouldRejectCoverage(coverage)) {
      return NextResponse.json(
        {
          error: 'unsupported_characters',
          missing: coverage.missing.slice(0, 20).join(''),
        },
        { status: 422 }
      );
    }

    const { text: usableText, omittedCount } = stripMissingChars(body.text, coverage.missing);
    const subsetBytes = await buildSubsetFont(sourceBytes, usableText + ' 0123456789/');
    const base64 = Buffer.from(subsetBytes).toString('base64');

    if (base64.length > 12_000_000) {
      return NextResponse.json({ error: 'font_too_large' }, { status: 413 });
    }

    return NextResponse.json(
      {
        font: base64,
        missing: coverage.missing,
        omittedCount,
        measuredText: usableText,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.error('[font subset]', err);
    return NextResponse.json({ error: 'subset_failed' }, { status: 500 });
  }
}
