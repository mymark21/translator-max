# How to Localize a Translator Page

## Quick Start Workflow

### Input
- Translator ID (e.g., `google-translated-100-times-translator`)
- Target locales: `es`, `zh-tw`, `de`, `fr` (already configured)

### Translation Prompt (MUST use)
> 你现在是一名地道且有文化敏感度的专业译者。在翻译时，不要逐字直译，而是要优先保证意思准确、表达自然、符合目标语言母语者的说话习惯。请充分理解原文的语境、语气、场景和潜台词，再用地道、流畅、简洁的目标语言重新表达。遇到成语、俚语、梗或文化相关内容时，请用对方文化中功能等价的表达，而不是死板照搬字面含义。翻译输出时请只给出译文本身，不要解释；除非原文有明显歧义或多种理解方式，这种情况下你可以先在心中判断最自然的一种表达，然后用最顺畅的方式写出来。如果直译和意译都可行，请优先选择读起来像母语者写的版本，而不是字字对照的"机器味"翻译。

### Steps

1. **Extract translator data**
   ```bash
   python3 -c "
import json
with open('data/translators-setting.json', 'r') as f:
    data = json.load(f)
for t in data['translators']:
    if t['id'] == 'TRANSLATOR_ID':
        print('NAME:', t['name'])
        print('SHORT:', t['shortDescription'])
        print('DESC:', t['description'])
        break"
   ```

2. **Update locales**
   ```json
   // data/translator-locales.json
   {
     "translator-id": ["es", "zh-tw", "de", "fr"]
   }
   ```

3. **Add translations to `data/translators-setting.json`**
   ```json
   {
     "id": "translator-id",
     "name": "English Name",
     "localized": {
       "fr": {
         "name": "Nom Français",
         "shortDescription": "Brief description...",
         "description": "# Markdown\n\nContent..."
       },
       "es": { ... },
       "zh-tw": { ... },
       "de": { ... }
     }
   }
   ```

4. **Verify UI strings exist**
   Check `locales/translator/[locale].json` - all locales already exist for the project.

### Key Requirements
- Preserve Markdown structure
- Keep tone and intent
- Adapt cultural references
- Focus on natural, native-sounding translations

### Files to Update
- `data/translator-locales.json` - enables locales
- `data/translators-setting.json` - adds translated content

### Common Pitfalls
- JSON syntax errors - validate after editing
- Missing locales in `translator-locales.json` - won't appear in URLs
- Literal translations - avoid word-for-word, focus on meaning
