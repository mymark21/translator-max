# Translator Localizer Cheat Sheet

## Quick Reference

### File Locations
- `how-to-translate.md` - Translation guidelines
- `data/translators-setting.json` - Main translator data
- `data/translator-locales.json` - Locale configuration
- `locales/translator/[locale].json` - UI strings

### Supported Locales
- `en` - English (default)
- `es` - Spanish
- `zh-tw` - Traditional Chinese
- `de` - German
- `fr` - French

### Translation Prompt Template
```
你现在是一名地道且有文化敏感度的专业译者。在翻译时，不要逐字直译，而是要优先保证意思准确、表达自然、符合目标语言母语者的说话习惯...
```

### Required Fields
1. **name** - Short, catchy translator name
2. **shortDescription** - 150-200 character summary
3. **description** - Full markdown content

### JSON Structure
```json
{
  "id": "translator-id",
  "localized": {
    "locale-code": {
      "name": "Translated Name",
      "shortDescription": "Brief description...",
      "description": "# Markdown Title\n\nContent..."
    }
  }
}
```

### Translation Best Practices
- ✅ Natural, native-sounding language
- ✅ Cultural adaptation of references
- ✅ Preserve markdown structure
- ✅ Maintain tone and intent
- ❌ Literal word-for-word translation
- ❌ Machine translation artifacts
- ❌ Cultural idioms that don't translate

### Quality Checklist
- [ ] JSON is valid
- [ ] All required fields translated
- [ ] Markdown formatting preserved
- [ ] Cultural references adapted
- [ ] Locale added to translator-locales.json
- [ ] UI strings updated if needed