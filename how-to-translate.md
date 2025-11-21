# How to Localize a Translator Page

This doc captures the workflow we just used to ship the Spanish/Traditional Chinese versions of the Khuzdul translator. Follow it whenever someone asks for a new locale for any `/translator/...` page.

## Inputs You Need

- **Target locale code**: must be one of the translator locales (`en`, `es`, `zh-tw`, `de`, `fr`) unless you plan to extend the system.
- **Translator identifier**: either the slug in the URL (e.g. `/translator/khuzdul-translator`) or its `id` from `data/translators-setting.json`.
- **Localized copy**: natural translations for the title, short description, and full Markdown body (plus any translator-specific text the user wants localized).
- **Translator prompt**: reuse the guidance below for any human/AI translators contributing copy:

  > 你现在是一名地道且有文化敏感度的专业译者。在翻译时，不要逐字直译，而是要优先保证意思准确、表达自然、符合目标语言母语者的说话习惯。请充分理解原文的语境、语气、场景和潜台词，再用地道、流畅、简洁的目标语言重新表达。遇到成语、俚语、梗或文化相关内容时，请用对方文化中功能等价的表达，而不是死板照搬字面含义。翻译输出时请只给出译文本身，不要解释；除非原文有明显歧义或多种理解方式，这种情况下你可以先在心中判断最自然的一种表达，然后用最顺畅的方式写出来。如果直译和意译都可行，请优先选择读起来像母语者写的版本，而不是字字对照的“机器味”翻译。

## Step 1 – Enable the Locale for the Translator

1. Open `data/translator-locales.json`.
2. Add the locale to the translator’s entry, e.g.
   ```json
   {
     "khuzdul-translator": ["es", "zh-tw"]
   }
   ```
   The array determines which localized routes (`/translator/<locale>/<id>`) Next.js pre-builds and exposes in the UI.

## Step 2 – Provide Translator-Specific Copy

1. Edit `data/translators-setting.json`.
2. Locate the translator object (`"id": "khuzdul-translator"`, etc.).
3. Inside that object, add or update the `localized` block:
   ```json
   "localized": {
     "es": {
       "name": "Traductor de Khuzdul",
       "shortDescription": "…",
       "description": "# … Markdown …"
     }
   }
   ```
   - `name`, `shortDescription`, and `description` are optional; any missing field falls back to English.
   - Keep Markdown structure consistent with the original so styling stays intact.

Thanks to `lib/translatorContent.ts` and the wiring in `app/translator/page-helpers.tsx`, these overrides automatically flow into the page UI and its SEO metadata.

## Step 3 – Update Shared UI Strings (If Needed)

If the locale is brand-new or you need to tweak button/tooltips:

1. Edit `locales/translator/<locale>.json`.
2. Add natural translations for any keys referenced in the translator UI (`translationArea`, `hyperTranslator`, etc.).
3. Keep placeholders (`{{count}}`, `{{language}}`, etc.) untouched.

The translator pages pull these dictionaries through `TranslatorI18nProvider`, so any changes appear immediately for the locale.

## Step 4 – Smoke Test Locally

1. Start the app (`npm run dev`).
2. Visit the localized URL, e.g. `http://localhost:3000/translator/es/khuzdul-translator`.
3. Verify:
   - Page title / meta description reflect the localized copy.
   - Body content (hero, Markdown, cards) shows the translation.
   - Locale switcher lists the new locale only if you added it in `translator-locales.json`.

Optional: `npm run lint` (expect the existing warning about missing ESLint config unless that’s been addressed separately).

## Common Pitfalls

- **Forgetting `translator-locales.json`**: the locale won’t show up in URLs or the switcher even if the copy exists.
- **Malformed JSON**: large Markdown blobs make it easy to miss commas/quotes; run `npm run lint` or `node -e "JSON.parse(...)"` to catch issues early.
- **Literal translations**: the product copy needs to sound natural; rewrite headings/sentences instead of word-for-word translation.
- **Missing dictionary loader**: whenever you add a locale file under `locales/translator/`, also register it inside `lib/translatorI18n.ts`. Otherwise `getTranslatorMessages` will crash with `dictionaries[locale] is not a function`.
- **Escaped newlines**: some editors or scripts double-escape `\n` when injecting Markdown into JSON. Make sure the stored string contains real line breaks; otherwise the rendered article becomes one huge paragraph in that locale.

Stick to this checklist and you’ll be able to add new translator locales without touching the React components again.
