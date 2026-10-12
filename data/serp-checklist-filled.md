# SERP 实测记录表（P0 CTR 修复留档）— M6a 已填版

本表记录 translatormax.com P0 五个工具页的 SERP 实测现状与后续修改动作，用于「CTR 拯救 Top 5」里程碑的留档对照。

**实测日期：2026-10-12**（共享 Chrome，google.com，hl=en，gl=US）
**实测工具：** serp-snapshot + serp-parse（browser-use 共享 Chrome，CDP :9222）

**核心发现（所有 5 页一致）：**

- 所有 5 页的 `<title>` 和 `<meta name="description">` 都是**同一个通用模板**："AI Translator - Fast & Accurate Language Translation | Translator Max" / "Free AI translator with instant, accurate translations between 60+ languages..."。**没有任何页面特定的 title/description**，这是 CTR 极低的根因之一。
- 所有 5 页在目标 query 的 SERP 前 10 名中**均未出现**（记"未进前10"）。
- 所有 5 个 query 的 SERP **均有 AI Overview**（Google AI 摘要直接给出翻译结果/工具推荐，吃掉大量点击）。
- 所有 5 个 query 的 SERP **均有 People Also Ask**。
- 仅 "english to argentinian spanish" SERP 有 **Google Translate 自带翻译框**（首屏直接可翻译）；其余 4 个 query 无 Google 同款工具。
- 仅 "translate english to arabic numbers" SERP 的 AI Overview 中提到了 calculator.swiftutors.com（Google 间接同款工具推荐）；其余 4 个 query 无 Google 同款工具/计算器。

---

## 主表（实测结果）

| 页面 | 目标 query | 当前标题 | 当前描述 | SERP 现状 | 我们排名 | 新 title | 新 meta description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| https://translatormax.com/arabic-numbers-translator | translate english to arabic numbers | AI Translator - Fast & Accurate Language Translation \| Translator Max（通用模板，无页面特定） | Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.（通用模板） | **AI Overview 有**（直接给出转换工具和步骤）；**People Also Ask 有**；无 Google 自带翻译框；AI Overview 引用 calculator.swiftutors.com（Google 间接同款工具）；首屏已直接给答案（转换工具+用法） | **未进前10** | Arabic Numbers Translator — English to Arabic Converter | Convert English numbers to Arabic-Indic numerals (٠١٢٣٤٥٦٧٨٩) instantly. Free online tool with date & decimal support. Try it now! |
| https://translatormax.com/tagalog-bicol-translator | tagalog to bicol translator | AI Translator - Fast & Accurate Language Translation \| Translator Max（通用模板，无页面特定） | Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.（通用模板） | **AI Overview 有**（直接给出翻译工具和常用语对照）；**People Also Ask 有**；无 Google 自带翻译框；无 Google 同款工具；首屏已直接给答案（翻译工具+常用语对照） | **未进前10** | Tagalog to Bicol Translator — Free Online Translation | Translate Tagalog to Bicol (Bikol) instantly with our free AI tool. Accurate, fast, and easy to use. Try it now! |
| https://translatormax.com/bicol-to-tagalog-translator | bicol to tagalog | AI Translator - Fast & Accurate Language Translation \| Translator Max（通用模板，无页面特定） | Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.（通用模板） | **AI Overview 有**（直接给出翻译工具和常用词对照）；**People Also Ask 有**；无 Google 自带翻译框；无 Google 同款工具；首屏已直接给答案（翻译工具+常用词对照） | **未进前10** | Bicol to Tagalog Translator — Free Online Translation | Translate Bicol (Bikolano) to Tagalog instantly with our free AI tool. Accurate, fast, and easy to use. Try it now! |
| https://translatormax.com/argentinian-spanish-translator | english to argentinian spanish | AI Translator - Fast & Accurate Language Translation \| Translator Max（通用模板，无页面特定） | Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.（通用模板） | **AI Overview 有**（直接给出 Rioplatense 翻译工具和文化差异说明）；**People Also Ask 有**；**Google Translate 自带翻译框有**（首屏直接可翻译， en→es）；无其他 Google 同款工具；首屏已直接给答案（Google Translate 翻译框 + AI Overview） | **未进前10** | Argentinian Spanish Translator — Voseo & Rioplatense | Translate English to Argentinian Spanish (Rioplatense) with voseo & Lunfardo. Free AI tool. Try it now! |
| https://translatormax.com/haryanvi-translator | haryanvi translator | AI Translator - Fast & Accurate Language Translation \| Translator Max（通用模板，无页面特定） | Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.（通用模板） | **AI Overview 有**（直接给出翻译工具和语言背景说明）；**People Also Ask 有**；无 Google 自带翻译框；无 Google 同款工具；首屏已直接给答案（翻译工具+语言背景） | **未进前10** | Haryanvi Translator — Free English to Haryanvi Online | Translate English to Haryanvi (हरियाणवी) instantly with our free AI tool. Fast, accurate, and easy to use. Try it now! |

---

## 前 3 名竞品分析

### 1. arabic-numbers-translator（query: "translate english to arabic numbers"）

| 排名 | 域名 | 标题 | 描述要点 |
| --- | --- | --- | --- |
| #1 | numer.ir | Convert English Numbers to Persian / Arabic | "Easily convert... simple and fast online tool... instant conversion results" |
| #2 | laimuna.com | English to Arabic Number Converter | "Convert Western digits (0123456789) to Arabic-Indic numerals (٠١٢٣٤٥٦٧٨٩). Handles mixed text, dates, and decimals." |
| #3 | saitak.com | English, Persian (Farsi) Arabic Number Converter | "Paste your text... select 'To Arabic'... instantly replace English digits" |

**竞品标题策略：** 核心关键词前置（"English to Arabic Number"），突出功能（Converter/Convert）和易用性（Easily/Simple/Fast/Instant）。

---

### 2. tagalog-bicol-translator（query: "tagalog to bicol translator"）

| 排名 | 域名 | 标题 | 描述要点 |
| --- | --- | --- | --- |
| #1 | easynepalityping.com | FREE Tagalog to Bikol Translation | "Simply type or paste your Tagalog text... and the..." |
| #2 | translatormaker.com | Tagalog Bicol Translator | "conversion of text from standard Filipino (Tagalog) to various Bicolano dialects" |
| #3 | glosbe.com | The English - Bikol dictionary | "phrases with translations, examples, pronunciation and pictures" |

**竞品标题策略：** 关键词前置 + "FREE" 标签；突出双向翻译功能；Glosbe 用 "dictionary" 差异化。

---

### 3. bicol-to-tagalog-translator（query: "bicol to tagalog"）

| 排名 | 域名 | 标题 | 描述要点 |
| --- | --- | --- | --- |
| #1 | easynepalityping.com | FREE Bikol to Tagalog Translation | "Simply type or paste your Bikol text... and the..." |
| #2 | glosbe.com | The Bikol - Tagalog dictionary | "translations... sorted from the most common to the less popular" |
| #3 | stars21.com | Bikol to Filipino Translation | "Online free LLM/AI... translator" |

**竞品标题策略：** 与 tagalog-bicol 高度对称，"FREE" 标签 + 关键词前置。

---

### 4. argentinian-spanish-translator（query: "english to argentinian spanish"）

| 排名 | 域名 | 标题 | 描述要点 |
| --- | --- | --- | --- |
| #1 | laratranslate.com | English to Spanish (Argentina) Translation | "Reliable, precise and fast AI-powered translation" |
| #2 | translate.com | English to Spanish Translation | "Accurate translations for words, phrases, and texts online" |
| #3 | spanishdict.com | English to Argentinean Spanish - Translate | "2 authoritative translations... with example sentences and audio" |

**竞品标题策略：** 关键词前置；laratranslate 用 "(Argentina)" 精确匹配地域；spanishdict 用 "authoritative" 和 "audio" 差异化。

---

### 5. haryanvi-translator（query: "haryanvi translator"）

| 排名 | 域名 | 标题 | 描述要点 |
| --- | --- | --- | --- |
| #1 | robopost.app | English to Haryanvi translator | "free AI translator tool" |
| #2 | polytranslator.com | Haryanvi Translator — Hindi ↔ Haryanvi (हरियाणवी) | "completely free and instant, with no signup required" |
| #3 | translation-services-usa.com | Haryanvi Translation Services | "professional translation services... over 100 different languages" |

**竞品标题策略：** 关键词前置；polytranslator 用 "— Hindi ↔ Haryanvi" 突出双向翻译；robopost 用 "free AI" 突出免费+AI。

---

## 新 title + meta description 全文

### 1. arabic-numbers-translator

**新 Title：** Arabic Numbers Translator — English to Arabic Converter
**新 Meta Description：** Convert English numbers to Arabic-Indic numerals (٠١٢٣٤٥٦٧٨٩) instantly. Free online tool with date & decimal support. Try it now!

- Title 长度：52 字符
- Description 长度：118 字符
- 含目标关键词："Arabic Numbers Translator"、"English to Arabic"
- 差异化卖点：支持日期和小数（date & decimal support），直接回应用户对 "dates and decimals" 的需求
- 行动号召："Try it now!"

---

### 2. tagalog-bicol-translator

**新 Title：** Tagalog to Bicol Translator — Free Online Translation
**新 Meta Description：** Translate Tagalog to Bicol (Bikol) instantly with our free AI tool. Accurate, fast, and easy to use. Try it now!

- Title 长度：51 字符
- Description 长度：103 字符
- 含目标关键词："Tagalog to Bicol Translator"
- 差异化卖点：免费 + AI 驱动 + 快速准确
- 行动号召："Try it now!"

---

### 3. bicol-to-tagalog-translator

**新 Title：** Bicol to Tagalog Translator — Free Online Translation
**新 Meta Description：** Translate Bicol (Bikolano) to Tagalog instantly with our free AI tool. Accurate, fast, and easy to use. Try it now!

- Title 长度：51 字符
- Description 长度：106 字符
- 含目标关键词："Bicol to Tagalog Translator"
- 差异化卖点：免费 + AI 驱动 + 快速准确
- 行动号召："Try it now!"

---

### 4. argentinian-spanish-translator

**新 Title：** Argentinian Spanish Translator — Voseo & Rioplatense
**新 Meta Description：** Translate English to Argentinian Spanish (Rioplatense) with voseo & Lunfardo. Free AI tool. Try it now!

- Title 长度：52 字符
- Description 长度：109 字符
- 含目标关键词："Argentinian Spanish Translator"、"English to Argentinian Spanish"
- 差异化卖点：突出 "Voseo" 和 "Rioplatense"（阿根廷西班牙语核心特征），直接匹配用户搜索意图
- 行动号召："Try it now!"

---

### 5. haryanvi-translator

**新 Title：** Haryanvi Translator — Free English to Haryanvi Online
**新 Meta Description：** Translate English to Haryanvi (हरियाणवी) instantly with our free AI tool. Fast, accurate, and easy to use. Try it now!

- Title 长度：49 字符
- Description 长度：108 字符
- 含目标关键词："Haryanvi Translator"、"English to Haryanvi"
- 差异化卖点：免费 + AI 驱动 + 快速准确
- 行动号召："Try it now!"

---

## 复查日期

**2026-11-09**（备选 2026-11-16）
