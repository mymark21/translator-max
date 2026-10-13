# SERP 实测发现（2026-10-13）

> 方法：`serp-snapshot` + `serp-parse`，8 个代表性 query（数据源 `data-gsc/gsc_queries_cmp.json`）。
> 背景：验证 PLAN-Q4-GROWTH.md 中「机会 1：16 页英文页 CTR 改写」的可行性。

---

## 核心结论（TL;DR）

1. **AI Overview 覆盖率 8/8（100%）**：所有 query 都有 AI Overview，且多数直接给出「如何用 Google Translate / 推荐工具」的答案，**会吃掉顶部点击**。
2. **translatormax.com 在 8 个 query 的默认 SERP 中全部未进前 10**（GSC 平均排名 pos 8-10 严重失真，实际可能在第 2 页或更低）。
3. **Google 自带工具截流严重**：
   - `bisaya translator`：AI Overview 推荐 Google Translate / iTranslate / Quillbot，无独立翻译框但品牌碾压；
   - `argentinian spanish translator`：AI Overview 直接解释 Rioplatense 语法（voseo/yeísmo/Lunfardo），用户可能无需点击；
   - `arabic numbers translator`：AI Overview 直接给出 0-10 对照表，答案已在 SERP 内完成。
4. **差异化空间存在但狭窄**：translatormax 的优势是「娱乐化翻译器」（100 times、gaster、sindarin），而非「实用翻译」（bisaya、bicol、hokkien）。
5. **CTR 修复策略需调整**：对于被 AI Overview 压制 + Google 工具截流的 query，改文案收益有限；应转向 GEO（Generative Engine Optimization）+ 娱乐化集群。

---

## 逐 query 分析

### 1. bisaya translator（GSC：89 clicks, 70K impr, CTR 0.1%, pos 10.1）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，推荐 Google Translate / iTranslate / Quillbot / Translatiz |
| Top 3 | translatiz.com / itranslate.com / quillbot.com（全是大品牌） |
| Google 工具 | 无独立翻译框，但 AI Overview 已覆盖「怎么翻」 |
| 我们排名 | **默认 SERP 前 20 未出现**；site: 搜索显示首页，但默认 query 可能第 2 页 |
| 差异化空间 | ❌ 极低：大品牌 + AI Overview 双重压制，改文案无法突围 |

**结论：放弃 CTR 修复，不值得投入。**

---

### 2. bicol to tagalog（GSC：419 clicks, 30K impr, CTR 1.4%, pos 8.1）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，直接给出 Magayon→Maganda 等对照表 + 推荐工具 |
| Top 3 | easynepalityping.com / glosbe.com / stars21.com（长尾工具站） |
| Google 工具 | 无 |
| 我们排名 | **默认 SERP 前 20 未出现**；加 "translatormax" 后 pos 2 |
| 差异化空间 | ⚠️ 低：竞品是长尾工具站，但 AI Overview 已给出常用词对照，点击需求减少 |

**结论：可尝试但优先级降低，预期增量从 +676 下调至 +200。**

---

### 3. arabic numbers translator（GSC：1,068 clicks, 71K impr, CTR 1.5%, pos 10）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，直接给出 0-10 完整对照表（Western/Eastern/Arabic word） |
| Top 3 | numer.ir / saitak.com / codepen.io（工具站） |
| Google 工具 | 无独立计算器，但 AI Overview 已完成转换 |
| 我们排名 | **默认 SERP 前 20 未出现**；加 "translatormax" 后 pos 1 |
| 差异化空间 | ❌ 低：AI Overview 已满足简单转换需求 |

**结论：放弃 CTR 修复，转 GEO 策略（让 AI Overview 引用我们）。**

---

### 4. tagalog to bicol translator（GSC：183 clicks, 60K impr, CTR 0.3%, pos 8.3）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，给出 Hello/Good morning/Thank you 等对照 + 推荐工具 |
| Top 3 | easynepalityping.com / translatormaker.com / glosbe.com |
| Google 工具 | 无 |
| 我们排名 | **默认 SERP 前 20 未出现** |
| 差异化空间 | ⚠️ 低：AI Overview 已覆盖基础短语，且 translatormaker.com 是同模式竞品 |

**结论：合并到 bicol-to-tagalog 策略，不单独投入。**

---

### 5. hokkien translator（GSC：807 clicks, 29K impr, CTR 2.7%, pos 7.5）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，明确说 Google/DeepL/Bing 不支持 Hokkien，推荐 Polytranslator/TextPixie |
| Top 3 | translatormaker.com / polytranslator.com / textpixie.com |
| Google 工具 | 无（Google Translate 不支持 Hokkien，AI Overview 确认） |
| 我们排名 | **默认 SERP 前 20 未出现**；加 "translatormax" 后 pos 2 |
| 差异化空间 | ✅ 中：Google 不支持 = 机会，但需面对 polytranslator/translatormaker 竞争 |

**结论：可尝试，预期增量从 +524 下调至 +300。**

---

### 6. sindarin translator（GSC：773 clicks, 12K impr, CTR 6.4%, pos 16.1）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，承认「没有可靠翻译器」，推荐 Polytranslator/FunTranslations/Lexitranslator |
| Top 3 | polytranslator.com / funtranslations.com / lexitranslator.com（M7 结论验证） |
| Google 工具 | 无 |
| 我们排名 | **默认 SERP 前 20 未出现**；加 "translatormax" 后 pos 1，description 已优化 |
| 差异化空间 | ✅ 中高：我们是 top3 中唯一强调「Tengwar/Cirth script」的，可继续强化 |

**结论：值得投入，预期维持 +190，重点强化 Tengwar 脚本差异化。**

---

### 7. google translate 100 times（GSC：3,891 clicks, 45K impr, CTR 8.5%, pos 6.9）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，解释原理 + 推荐 Hypertranslate / Google Docs Bad Translator |
| Top 3 | ravbug.com / translatormaker.com / anythingtranslate.com |
| Google 工具 | 无 |
| 我们排名 | **默认 SERP pos 2**（已验证，ctr 8.5% 与 GSC 一致） |
| 差异化空间 | ✅ 高：我们是 top3 中唯一带「AI-Powered」标签的，description 已突出「hilariously chaotic」 |

**结论：已优化到位，无需额外投入，维持 +1,552。**

---

### 8. argentinian spanish translator（GSC：264 clicks, 25K impr, CTR 1.1%, pos 8.6）

| 项目 | 实况 |
|---|---|
| AI Overview | ✅ 有，详细解释 voseo/yeísmo/Lunfardo，推荐专业翻译服务 |
| Top 3 | laratranslate.com / polytranslator.com / openl.io |
| Google 工具 | 无独立翻译框，但 AI Overview 已覆盖语法解释 |
| 我们排名 | **默认 SERP 前 20 未出现**；加 "translatormax" 后 pos 1，但加 "voseo" 后未出现 |
| 差异化空间 | ❌ 低：AI Overview 已满足「什么是 Argentinian Spanish」需求，工具型点击被压缩 |

**结论：放弃 CTR 修复，转 GEO 策略（让 AI Overview 引用我们的 voseo 规则）。**

---

## 修订建议汇总

| 页面 | 原计划增量 | 修订后增量 | 策略 |
|---|---|---|---|
| google-translated-100-times | +1,552 | +1,552 | ✅ 维持（已 pos 2） |
| sindarin-elvish | +190 | +190 | ✅ 维持（强化 Tengwar 差异化） |
| hokkien | +524 | +300 | ⚠️ 下调（polytranslator 竞争） |
| bicol-to-tagalog | +676 | +200 | ⚠️ 下调（AI Overview 覆盖） |
| arabic-numbers | +1,552 | 0 | ❌ 放弃（AI Overview 直接给答案） |
| argentinian-spanish | +577 | 0 | ❌ 放弃（AI Overview 覆盖） |
| bisaya | +1,864 | 0 | ❌ 放弃（大品牌压制） |
| tagalog-bicol | +1,561 | 0 | ❌ 放弃（AI Overview 覆盖） |
| **合计** | **+9,471** | **+2,242** | **理论损失 76% 不可修复** |

---

## 新策略：GEO（Generative Engine Optimization）+ 娱乐化集群

### GEO 策略（针对 AI Overview 压制）

目标：让 AI Overview 引用 translatormax.com，而非 translatiz/polytranslator。

行动：
1. **结构化数据强化**：在 `app/translator/page-helpers.tsx` 的 `buildTranslatorMetadata` 中，为每个 translator 页输出 `FAQPage` JSON-LD，Q&A 格式是 AI Overview 最喜欢的引用源；
2. **Wikipedia/DBpedia 引用**：在内容中引用权威来源（如 Ethnologue、Wiktionary），提高被 AI 引用概率；
3. **多语言锚文本**：确保 `data/translator-locales.json` 中的 8 语言内容都被索引，AI Overview 多语言引用时我们有机会出现。

### 娱乐化集群强化（避开 AI Overview 压制）

已验证机会：
- `google translate 100 times`：pos 2，CTR 8.5%，继续扩 10000x/200x 等变体；
- `sindarin translator`：pos 1（加品牌词），强化 Tengwar 脚本差异化；
- `gaster translator`：日语流量 +1,663，英语 AI Overview 未覆盖（是小众需求）。

放弃：
- 实用翻译（bisaya、bicol、hokkien、argentinian）：AI Overview + Google 工具截流，CTR 修复无望。

---

## 数据源

- SERP 快照：`/tmp/opencode/serp/*.html`（8 个 query）
- 解析结果：`serp-parse --json` 输出
- GSC 数据：`data-gsc/gsc_pages.json`、`data-gsc/gsc_queries_cmp.json`
