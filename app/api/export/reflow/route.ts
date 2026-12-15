import { NextRequest, NextResponse } from 'next/server';
import { renderMarkdownPdf } from '@/lib/pdfMarkdownExport';

export const runtime = 'nodejs';

interface RequestBody {
  markdown?: unknown;
  title?: unknown;
  footer?: unknown;
}

const MAX_MARKDOWN_LENGTH = 200_000;

/**
 * POST { markdown } → application/pdf.
 *
 * Re-typesets Markdown (produced from a scanned page by a vision model) into a
 * clean A4 document. The response is always an attachment: nothing here is
 * meant to be displayed inline.
 */
export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const { markdown } = body ?? {};
  if (typeof markdown !== 'string' || markdown.trim().length === 0) {
    return NextResponse.json({ error: 'empty_markdown' }, { status: 400 });
  }

  if (markdown.length > MAX_MARKDOWN_LENGTH) {
    return NextResponse.json({ error: 'markdown_too_long' }, { status: 400 });
  }

  try {
    const { bytes, omittedChars } = await renderMarkdownPdf({
      markdown,
      title: typeof body.title === 'string' ? body.title : undefined,
      footer: typeof body.footer === 'string' ? body.footer : undefined,
    });

    const headers: Record<string, string> = {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="translated.pdf"',
      'Cache-Control': 'no-store',
    };
    if (omittedChars > 0) {
      headers['X-Omitted-Chars'] = String(omittedChars);
    }

    return new NextResponse(new Uint8Array(bytes), { status: 200, headers });
  } catch (err) {
    console.error('[export/reflow] Render failed:', err);
    return NextResponse.json({ error: 'render_failed' }, { status: 500 });
  }
}
