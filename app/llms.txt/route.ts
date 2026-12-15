import { NextResponse } from 'next/server';
import { SITE_URL } from '../../lib/siteConfig';

export const dynamic = 'force-static';

export async function GET() {
  const llmsTxt = `# Translator Max

> Free AI-powered translation workspace supporting 65+ languages, 5 AI tone & formality modes, context-aware disambiguation, voice input/playback, layout-preserving PDF/Markdown/TXT document translation, 500+ specialty & dialect translators, and a custom AI translator builder.

## Core Capabilities
- **65+ Global Languages**: Instant streaming AI translation with auto-detection, RTL script support (Arabic, Hebrew, Persian, Urdu), Web Speech audio playback & dictation, and local-first privacy history.
- **5 AI Tones + Context Hint**: Switch between Standard, Natural, Formal, Casual, and Concise tones, and add an optional context note to disambiguate domain terms or short UI labels.
- **Layout-Preserving Document Translation**: Translate PDF, Markdown (\`.md\`), and plain-text (\`.txt\`) files and export clean translated TXT, Markdown, or layout-preserving PDFs.
- **500+ Specialty & Dialect Translators**: Dedicated pages for regional dialects, classical & constructed languages, stylistic transformations, and localized UIs in 9 languages.
- **Custom Translator Builder**: Create, test, and share custom prompt-driven AI translators in seconds.

## Key URLs
- [AI Language Translator (Home)](${SITE_URL}/): Main streaming translator with tone control, context hints, voice, and file upload.
- [All 65+ Supported Languages](${SITE_URL}/all-languages): Complete language-pair directory.
- [500+ Specialty Translators](${SITE_URL}/translators): Browse dialect, creative, and niche AI translators.
- [AI PDF Translator](${SITE_URL}/file/ai-pdf-translator): Translate PDF files while keeping original layout, tables, and images.
- [AI Markdown Translator](${SITE_URL}/file/ai-markdown-translator): Translate Markdown documents while preserving syntax.
- [AI TXT Translator](${SITE_URL}/file/ai-txt-translator): Fast plain-text file translation and export.
- [Create Custom AI Translator](${SITE_URL}/create): Build your own specialized AI translator.
- [Pricing & Pro Plan](${SITE_URL}/pricing): Free tier (up to 3,000 chars) and Pro plan (up to 6,000 chars, ad-free, expanded file & monthly budget).
- [Translation & Language Blog](${SITE_URL}/blog): Guides on AI translation, localization, and language learning.

## Popular Language Pairs
- [English to Chinese Translator](${SITE_URL}/lang/english-to-chinese-translator)
- [Chinese to English Translator](${SITE_URL}/lang/chinese-to-english-translator)
- [English to Spanish Translator](${SITE_URL}/lang/english-to-spanish-translator)
- [Spanish to English Translator](${SITE_URL}/lang/spanish-to-english-translator)
- [English to Japanese Translator](${SITE_URL}/lang/english-to-japanese-translator)
- [Japanese to English Translator](${SITE_URL}/lang/japanese-to-english-translator)
- [English to French Translator](${SITE_URL}/lang/english-to-french-translator)
- [English to German Translator](${SITE_URL}/lang/english-to-german-translator)
- [English to Korean Translator](${SITE_URL}/lang/english-to-korean-translator)
- [English to Arabic Translator](${SITE_URL}/lang/english-to-arabic-translator)
`;

  return new NextResponse(llmsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
