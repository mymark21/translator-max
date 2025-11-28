# I18N Split: UI vs. Page Copy (Temp Source)

This repo now separates i18n into two layers:

1) UI i18n (single file)
- File: `data/ui-locales.json`
- Contains interface copy (buttons, labels, notices) keyed by language.
- Languages: en (baseline), es, fr, de, zh-tw, it, pt, ja, ko.
- The i18n loader merges the selected language over `en` as a fallback.
- During migration, if a language block is empty in `data/ui-locales.json`, the loader will try legacy files under `locales/translator/<lang>.json` to preserve coverage.

2) Page copy/config i18n (per-translator, small files)
- Directory: `migrate_temp/translator_data/{translatorId}/{locale}.json`
- Example: `migrate_temp/translator_data/algonquian-language-translator/en.json`
- The loader (`lib/translatorTempSource.ts`) reads `{locale}.json` and merges over `en.json` for the requested translator. Results are cached in-memory using `CACHE_CONFIG.TRANSLATOR_CACHE_DURATION`.

## How to enable temp-based page copy

- Set environment variable:
  - `USE_TEMP_TRANSLATOR_DATA=true`
- Code path:
  - `app/translator/page-helpers.tsx` will call `getTranslatorByIdTemp(id, locale)` when the flag is enabled; otherwise it uses `data/translators.ts`.

## Routing behavior (unchanged)

- English (default) does not include a language code: `/translator/[id]`.
- Localized pages include the language code: `/translator/[locale]/[id]`.
- Available locales per translator remain controlled by `data/translator-locales.json`.
- If a requested locale is not enabled for a translator, a redirect to the English route occurs.

## Adding a new UI language

1. Add a top-level block in `data/ui-locales.json` (e.g., `"it": { ... }`).
2. Only keys that differ from `en` need to be present — missing keys fall back to `en`.

## Adding/Editing page copy for a translator

1. Create or edit `migrate_temp/translator_data/{translatorId}/en.json` as the baseline.
2. Add `{locale}.json` files for localized overrides (e.g., `es.json`, `fr.json`).
3. Ensure the locale is enabled for the translator in `data/translator-locales.json` if you want the localized route to generate.

## HyperTranslator split and archival

- Dedicated hyper UI i18n
  - File: `data/ui-locales-hyper.json`
  - Contains only the `hyperTranslator` subtree per-locale.
  - Loader: `lib/hyperTranslatorI18n.ts`
    - `getHyperTranslatorMessages(locale)` returns hyper-only messages with `en` fallback.
    - `mergeHyperInto(core, hyper)` to overlay onto regular UI messages when rendering HyperTranslator.
- Main UI messages exclude Hyper
  - `lib/translatorI18n.ts` merges `data/ui-locales.json` and explicitly strips `hyperTranslator` so it isn’t shipped with the base UI.
- Component archival
  - Archived source: `components/_archived/HyperTranslator.tsx`
  - Excluded from build via `tsconfig.json` → `exclude: ["components/_archived"]`.

### Re-enable HyperTranslator later

1) Move/restore component
   - Move `components/_archived/HyperTranslator.tsx` back to `components/HyperTranslator.tsx`.
   - Ensure `tsconfig.json` no longer excludes its path if moved elsewhere.

2) Load i18n lazily where it mounts
   - Get core UI messages: `getTranslatorMessages(locale)`.
   - Get hyper messages: `getHyperTranslatorMessages(locale)`.
   - Merge: `const messages = mergeHyperInto(core, hyper)` and provide to the i18n provider.

3) Wire back into pages
   - Re-introduce rendering at the placeholder in `app/translator/[id]/ClientTranslatorPage.tsx`.
   - Remove the `hyper-translator` exclusion in `data/translators.ts` if you want it listed again.
   - Optionally re-add `/translator/hyper-translator` to `public/sitemap.txt` (or let the sitemap script include it if applicable).
