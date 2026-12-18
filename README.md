# Translator Max

**Free AI translator and AI document translation tool — 65+ languages, tone control, and layout-preserving file translation for PDF, Markdown and TXT.**

🔗 **[translatormax.com](https://translatormax.com)** · 🚀 [Open the translator](https://translatormax.com) · 📄 [All languages](https://translatormax.com/all-languages) · 🧩 [665+ specialty translators](https://translatormax.com/translators)

---

## What it is

Translator Max is a web-based AI translation workspace. It translates plain text and whole documents in one place, and keeps the formatting of the files you upload intact — including multi-page PDFs with CJK and multilingual font support on export.

Most translators optimise for word-for-word swapping. Translator Max optimises for **context**: choose a tone, drop in a short context hint, and the model resolves ambiguous terms the way a human translator would.

## Features

| Feature | Detail |
| --- | --- |
| **65+ languages** | Automatic source-language detection, instant streaming output |
| **Document translation** | Upload `.pdf`, `.md`, `.txt`; layout-preserving export back to PDF, Markdown or TXT |
| **5 AI tone modes** | Standard, Natural, Formal, Casual, Concise |
| **Context-aware disambiguation** | Optional hint (e.g. *"SaaS checkout button"*) steers domain terminology |
| **500+ specialty & dialect translators** | Pirate, Shakespeare, Sindarin Elvish, medieval English, IPA, dialects and more |
| **Custom translator builder** | Define your own rules, tone and terminology, then share a public link |
| **Local-first privacy** | History and favourites live in your browser's `localStorage`, clearable in one click |
| **Streaming** | Results render token-by-token instead of a spinner |
| **Voice playback** | Listen to the translated output |

## Common use cases

- **Researchers & students** — translate a multi-page PDF paper and keep its layout when exporting.
- **Localisation & product teams** — pin a Formal tone plus a context hint so UI strings and contracts read consistently.
- **Technical documentation** — Markdown in, Markdown out, so headings, tables and code blocks survive the round-trip.
- **Writers & creators** — use a specialty translator (or build your own) as a stylistic transformation, not just a language swap.
- **Everyday reading** — emails, support tickets, travel text, subtitles.

## How to use it

1. Open **[translatormax.com](https://translatormax.com)**.
2. Pick source and target language (auto-detect is on by default).
3. Paste text, or drop a `.pdf` / `.md` / `.txt` file onto the editor.
4. Optionally choose a tone and add a context hint.
5. Export as TXT, Markdown, or layout-preserving PDF.

Free tier supports up to 3,000 characters per request; Pro raises it to 6,000 with higher document budgets and an ad-free workspace. No account is required to translate.

## Comparison

| Capability | Translator Max | DeepL | Google Translate |
| --- | --- | --- | --- |
| Languages | 65+ | ~33 | 130+ |
| Free tone / formality control | 5 modes, free | Paid Pro only | — |
| Context disambiguation hint | Yes | — | — |
| Layout-preserving PDF / Markdown / TXT | Yes | Monthly file cap on free | Basic layout |
| Specialty & dialect translators | 500+ | — | — |
| Custom translator builder | Yes | — | — |
| Local-first history | Yes | Account glossary | Cloud-synced |

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · `pdf-lib` + `pdfjs-dist` for PDF parsing and layout-preserving PDF generation · `subset-font` for embedding only the glyphs a document needs · OpenAI for translation.

## Running this repository locally

This repository contains the Next.js application that powers the site.

```bash
# 1. Install dependencies (Node 20+)
npm install

# 2. Configure environment
cp env.example .env.local   # then fill in the values you need

# 3. Start the dev server
npm run dev                 # http://localhost:3000
```

Content and sitemap pipeline:

```bash
npm run content:sync     # fetch translator catalogue + regenerate sitemap
npm run content:fetch    # translator catalogue only
npm run build:full       # content:sync + production build
npm run lint             # eslint
```

## Links

- Website: <https://translatormax.com>
- Blog: <https://translatormax.com/blog>
- Feature requests: <https://translatormax.com/feature-requests>
- Contact: <hello@translatormax.com>

## License

The Translator Max name, logo and site copy are proprietary and are not covered by the code license.

The source code in this repository is released under the MIT License; see [LICENSE](LICENSE).
