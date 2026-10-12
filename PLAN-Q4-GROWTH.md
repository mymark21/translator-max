# translatormax.com Q4 2026 增长方案（数据驱动修订版）

> 目标：Q4 月 PV 翻倍（100% 增长），仅做站内优化（技术 SEO + 内容 SEO），不做外链。
> 数据基础：`data-gsc/` 下真实 GSC 数据（1,174 页 + 1,312 查询词，3 个月对比 + 近 28 天）。
> 关键结论：**真实月 PV 基线 ≈ 15.1K（不是猜的 20K）**，Q4 末目标 ≈ 29K（集群扩页经审计下调，见 §4 P1-内3 修订）。

---

## 1. 真实 PV 基线（数据反推）

### 数据源
- `data-gsc/gsc_pages.json`：1,174 页，近 3 个月 vs 前 3 个月
- `data-gsc/gsc_queries_cmp.json`：1,312 查询词对比
- `data-gsc/gsc_queries_28d.json`：近 28 天查询词

### 核心数字

| 指标 | 近 3 个月 | 前 3 个月 | 变化 |
|---|---|---|---|
| 总点击 | 45,223 | 41,676 | **+8.5%** |
| 总展现 | 1,313,336 | — | — |
| 平均 CTR | 3.44% | — | — |
| **月 PV 基线** | **≈ 15,100** | ≈ 13,900 | +1,200/月 |

> PV/Click 比率：GSC 点击 ≈ 实际 PV（单页翻译工具站，无重复点击场景），保守取 1.0。

### 流量结构（近 3 个月点击分布）

| 版块 | 点击 | 占比 |
|---|---|---|
| `/translator/{id}`（英文页） | 28,952 | **64.0%** |
| `/translator/{locale}/{id}`（本地化页） | 16,036 | **35.5%** |
| `/blog`、`/lang`、其他 | 235 | 0.5% |

### 本地化页 vs 英文页（真实 CTR）

| 类型 | 页面数 | 点击 | 平均 CTR |
|---|---|---|---|
| 英文页 | 575 | 28,952 | **2.6%** |
| 本地化页 | 252 | 16,036 | **11.7%** |
| **差距** | — | — | **4.5 倍** |

**当前本地化覆盖：仅 49 个 translator 有本地化页（575 个英文页中有 49 个 ≈ 8.5%）**

### 分语言点击（近 3 个月 & 环比）

| 语言 | 点击 | 环比 | 占比 |
|---|---|---|---|
| pt（葡萄牙语） | 3,535 | -432 | 22.0% |
| es（西班牙语） | 3,324 | +283 | 20.7% |
| ja（日语） | 3,108 | **+691** | 19.4% |
| fr（法语） | 1,946 | -414 | 12.1% |
| ko（韩语） | 1,640 | +190 | 10.2% |
| it（意大利语） | 989 | +120 | 6.2% |
| zh-tw（繁中） | 904 | +68 | 5.6% |
| de（德语） | 590 | +27 | 3.7% |

**结论：现有 8 语言全部值得保留。日语增速最高（+691），葡萄牙语量最大但下滑（-432 需关注）。**

### 瓶颈诊断（数据驱动）

1. **兑现率漏洞（最大机会）**：
   - 22 个英文页月展现 >2,000 但 CTR <5%（多数 pos 8-12），合计月展现 5.9 万，按行业基准 8% CTR 计算，**月损失 ≈ 3,800 PV**。
   - 76 个英文页月展现 >500 且 CTR <5%，**总损失 ≈ 5,500 PV/月**（详见第 3 节机会 1）。

2. **本地化覆盖严重不足**：
   - 仅 49/575 translator（8.5%）有本地化页；
   - 本地化页 CTR 是英文页 4.5 倍（11.7% vs 2.6%）；
   - 若 TOP200 translator 全部本地化（× 8 语言 = 1,600 新 URL），按当前本地化页平均表现，**预期增量 ≈ 8,000–12,000 PV/月**。

3. **高增长集群未充分承接**：
   - `gsc_queries_cmp.json`：「100 times」相关查询 +1,850 点击（如 "translate 100 times" +550、"google translate 100 times" +624）；
   - 「ガスター語」（Gaster 日语）+1,663 点击、「sindarin translator」+1,229、「cybertronian language translator」+978、「khuzdul translator」+543；
   - 但 roblox/hood/bypass 相关查询总点击仅 712（roblox 153 + hood 421 + bypass 138），**远低于诊断报告预期，需重新评估集群优先级**。

4. **INP 移动端**：779 URL 超标（诊断数据），压制排名上升空间。

---

## 2. Q4 PV 目标拆解（数据校准）

| 月份 | 目标 PV | 环比增量 | 主要驱动 | 数据来源 |
|---|---|---|---|---|
| **10 月（基建月）** | **17K** | +1.9K | 4 页保留英文页 CTR 改写 + INP 修复保排名 | `data-serp/serp-findings.md`、`gsc_pages.json` |
| **11 月（本地化月）** | **23K** | +6K | TOP100 translator 本地化（800 URL）+ 首批集群扩页 + GEO 结构化数据 | `gsc_pages.json` |
| **12 月（冲量月）** | **29K** | +6K | TOP200 translator 本地化（1,600 URL）+ 集群 8 动作 + GEO 见效 | `gsc_pages.json`、`data-serp/serp-findings.md` |

### 增量来源测算（12 月 vs 基线，+15K）

| 来源 | 预期月增量 PV | 计算依据（数据源） |
|---|---|---|
| ① 英文页 CTR 优化（4 页保留，SERP 实测校准） | +2,242 | `data-serp/serp-findings.md`：仅 google-100-times/sindarin/hokkien/bicol 值得改，其余 12 页被 AI Overview 压制放弃 |
| ② 其余 60 页英文页 CTR 优化 | +500 | 按 SERP 实测逻辑外推：多数被 AI Overview 压制，仅少数娱乐化翻译器有空间 |
| ③ TOP200 translator 本地化 | +8,000 | `gsc_pages.json`：当前本地化页 252 页贡献 16K 点击（63/页），TOP200 × 8 语言 = 1,600 新 URL，新 URL 平均 50% 成熟度（30 点击/页）× 1,600 ≈ 48K 点击/3 月 = 16K/月，保守打 5 折 ≈ 8K |
| ④ INP 修复排名上浮 | +1,500 | 779 URL 中 30% 上升 2 位（pos 8→6），CTR +25%，这些页面当前贡献 ≈ 6K/月 → +1.5K |
| ⑤ 高增长集群内容承接 | +1,500 | `data-cluster/cluster-audit.md` 审计去重后：真新建 5 + 现有页本地化 4 + 优化 2（8 个同义重复候选不建防 cannibalization） |
| ⑥ GEO 策略（AI Overview 引用） | +1,000 | `data-serp/serp-findings.md`：结构化数据 + 权威引用，争取被 AI Overview 引用（新增长来源） |
| **合计** | **≈ +14.2K** | 基线 15.1K → 目标 **29K**（约 92% 增长，集群审计后保守报 29K） |

---

## 3. 技术 SEO 行动清单（含文件路径）

### P0-技 1：修复移动端 INP（10 月第 1–2 周）

背景：`app/translator/[[...slug]]/page.tsx` → `renderTranslatorPage()` → `ClientTranslatorPage.tsx`，翻译交互是主 INP 来源。

行动：
1. 用 Chrome DevTools/CLI 对 `/translator/100-times-translator`、`/translator/google-translated-100-times-translator`、`/translator/sindarin-elvish-translator` 做真机 trace（这 3 页贡献 6,152 点击/3 月，占总点击 13.6%，数据源 `gsc_pages.json`）。
2. 常见修复点（按优先级）：
   - 翻译按钮 onClick 内的同步映射循环/正则 → 移入 `Web Worker`（新增 `lib/translator-worker.ts`）；
   - 输入框 `onChange` 全量重渲染 → `useDeferredValue` + memo 化结果区；
   - 首次交互前加载的非关键 JS（评论组件 Firebase SDK、Turnstile）改 `next/dynamic` + `ssr:false` 懒加载（`components/` 评论区、Turnstile 相关组件）。
3. 验收：Search Console CrUX 中 INP「差」URL 从 779 → <200，Lighthouse TBT < 200ms。
4. 预期增量：拆解④，+1,500 PV/月。

### P0-技 2：本地化路由进 sitemap + hreflang（10 月第 2–3 周）

现状：`scripts/generate-sitemap.js` 的 `scanDynamicRoutes()` 只输出 `/translator/${id}`；`lib/translatorLocalesCore.ts` 定义了 9 个 locale 与 `buildTranslatorUrl()`，但 sitemap 没用。

行动：
1. 修改 `scripts/generate-sitemap.js`：对每个 translator id，除默认路由外，遍历 `data/translator-locales.json` 中该 id 已登记的 locale（及默认全量 8 语言，取决于内容完成度），输出 `/translator/{locale}/{id}`，并为每个 URL 组生成 `xhtml:link rel="alternate" hreflang` 互链（en 为 x-default）。
2. 生成后跑 `npm run test-sitemap`（已有脚本）验证。
3. 注意 `data/translator-locales.json` 目前只有 2 个 id——它是「哪些 translator 有本地化内容」的真源，扩语言时要同步扩这个文件（见内容行动 P0-内 1）。
4. 验收：sitemap 输出 `/translator/{locale}/{id}` 且通过 `npm run test-sitemap`；GSC 已提交新 sitemap。
5. 预期增量：拆解③的前置。

### P0-技 3：博客/分类页 metadata 与结构化数据补齐（10 月第 3–4 周）

文件：`app/blog/[slug]/page.tsx`、`app/blog/page.tsx`、`app/blog/category/[category]/page.tsx`、`content/blog/*.md` frontmatter。

行动：
1. 每篇 blog 的 frontmatter 补 `description`、`dateModified`、FAQ（如适用）；
2. `generateMetadata` 输出唯一 title/description（当前如有模板化重复需改）；
3. 对含问答的博文输出 `FAQPage` JSON-LD（`components/` 或 page 内 `<script type="application/ld+json">`）；
4. translator 页输出 `WebApplication` + `FAQPage` JSON-LD（`app/translator/page-helpers.tsx` 的 `buildTranslatorMetadata` 处扩展）。

### P1-技 4：站内搜索页与「startwith」索引收口（11 月）

文件：`app/translators/startwith`、`app/search`、`app/sitemap/page.tsx`。

行动：
1. `/translators/startwith/{letter}` 字母索引页确认已入 sitemap 且有唯一 H1/description（575 页英文 translator 承接 "translator that starts with X" 长尾）；
2. `/search` 页加 `noindex,follow`（避免 thin page 稀释）；
3. 404 监控：GSC 覆盖报告中抓取 404 的 translator slug 建 redirect 表（`next.config.js` redirects）。

### P2-技 5：图片/字体（11 月–12 月）

- `public/` 下 translator 图标确认有 width/height、懒加载非首屏；
- `FONT_OPTIMIZATION.md` 已存在，按文档确认字体子集化已生效，未生效则落地。

---

## 4. 内容 SEO 行动清单（含页面/slug）

### P0-内 1：TOP200 translator 本地化放量（11 月主力，12 月全量）

文件：`migrate_temp/translator_data/{id}/{locale}.json`（内容源）、`data/translator-locales.json`（真源登记）、`locales/translator/{locale}.json`（UI 串）。

**语言优先级（基于 `gsc_pages.json` 真实点击数据）：**
1. **ja（日语）**：3,108 点击，增速 +691（最高），优先保障产能；
2. **pt（葡萄牙语）**：3,535 点击（量最大），但环比 -432，需质量提升；
3. **es（西班牙语）**：3,324 点击，+283，稳步增长；
4. **fr（法语）**：1,946 点击，-414，需关注；
5. **ko（韩语）**：1,640 点击，+190；
6. **it（意大利语）**：989 点击，+120；
7. **zh-tw（繁中）**：904 点击，+68；
8. **de（德语）**：590 点击，+27。

**不做 pl/nl/ru**（数据源 `gsc_queries_cmp.json`）：
- pl：仅 1 个查询（"tłumacz 100 razy"，23 点击，145 展现）；
- nl：0 查询；
- ru：8 个查询（135 点击，1,446 展现），量太小，不值得投入。

行动：
1. 从 `gsc_pages.json` 导出 TOP200 展现/点击的 translator id；每条产出 8 个非 en locale（es/zh-tw/de/fr/it/pt/ja/ko）的 JSON：name、shortDescription、description（≥300 词，含 3–5 个示例对、用法、FAQ）。
2. 每完成一批，更新 `data/translator-locales.json`（追加 id 的 locale 数组），重跑 `npm run content:sitemap && npm run build`。
3. 注意 AGENTS.md 约束：push origin/main 前必须先跑 `npm run content:sync` 并把生成物一并提交。
4. 产能假设：8 语言 × 200 id × ~300 词，用 LLM 批量产出 + 人工抽检 5%；10 月完成 50 个，11 月累计 120 个，12 月累计 200 个。
5. 预期增量：拆解③的核心，TOP120 本地化贡献约 +5K，TOP200 全部完成贡献 +8K。

### P0-内 2：英文页 CTR 改写（SERP 实测校准后）

**⚠️ 重要修订（2026-10-13）：基于 `data-serp/serp-findings.md` 的 SERP 实测，原「机会 1：16 页」策略大幅调整。**

**核心发现：**
1. **AI Overview 覆盖率 8/8**：所有 query 都有 AI Overview，且多数直接给出答案（bisaya 推荐 Google Translate、arabic numbers 给出对照表、argentinian 解释 voseo），**会吃掉顶部点击**；
2. **translatormax.com 在默认 SERP 中未进前 10**（GSC pos 8-10 严重失真，实际可能在第 2 页）；
3. **差异化空间狭窄**：实用翻译（bisaya/bicol/hokkien/argentinian）被 AI Overview + Google 工具双重压制，改文案无法突围。

**修订后策略：**

| 页面 | 原预期增量 | 修订后 | 策略 | 理由（SERP 实测） |
|---|---|---|---|---|
| `/translator/google-translated-100-times-translator` | +1,552 | **+1,552** | ✅ 维持 | 已 pos 2，CTR 8.5%，description 已优化 |
| `/translator/sindarin-elvish-translator` | +190 | **+190** | ✅ 强化 Tengwar | 加品牌词后 pos 1，强调 Tengwar/Cirth script 差异化 |
| `/translator/hokkien-translator` | +524 | **+300** | ⚠️ 下调 | polytranslator/translatormaker 竞争，Google 不支持 = 机会但有限 |
| `/translator/bicol-to-tagalog-translator` | +676 | **+200** | ⚠️ 下调 | AI Overview 已给出常用词对照，点击需求减少 |
| `/translator/arabic-numbers-translator` | +1,552 | **0** | ❌ 放弃 | AI Overview 直接给 0-10 对照表，答案已在 SERP 完成 |
| `/translator/argentinian-spanish-translator` | +577 | **0** | ❌ 放弃 | AI Overview 覆盖 voseo/yeísmo/Lunfardo 解释 |
| `/translator/bisaya-translator` | +1,864 | **0** | ❌ 放弃 | translatiz/itranslate/quillbot 大品牌 + AI Overview 压制 |
| `/translator/tagalog-bicol-translator` | +1,561 | **0** | ❌ 放弃 | AI Overview 覆盖基础短语 |
| **合计** | **+9,471** | **+2,242** | — | **理论损失 76% 不可修复** |

**行动（仅针对保留的 4 页）：**
1. `google-translated-100-times-translator`：维持现状，扩 10000x/200x/500x 变体页；
2. `sindarin-elvish-translator`：强化 title/description 中「Tengwar/Cirth script」关键词，突出「唯一支持 Tengwar 转写」；
3. `hokkien-translator`：title 强调「Google/DeepL 不支持 Hokkien，我们用 AI 填补空白」；
4. `bicol-to-tagalog-translator`：合并到 tagalog-bicol 集群，内链互挂，不单独优化。

**新增 GEO 策略（针对被 AI Overview 压制的页面）：**
目标：让 AI Overview 引用 translatormax.com，而非 translatiz/polytranslator。

行动：
1. **结构化数据强化**：在 `app/translator/page-helpers.tsx` 的 `buildTranslatorMetadata` 中，为每个 translator 页输出 `FAQPage` JSON-LD（Q&A 格式是 AI Overview 最喜欢的引用源）；
2. **权威引用**：在内容中引用 Ethnologue、Wiktionary 等来源，提高被 AI 引用概率；
3. **多语言锚文本**：确保 `data/translator-locales.json` 中的 8 语言内容都被索引，AI Overview 多语言引用时我们有机会出现。

**预期 PV 增量（修订后）：+2,242/月（原 +9,471，下调 76%）**

### P1-内 3：高增长集群扩页（11 月–12 月）

> ⚠️ **2026-10-13 修订（经 `data-cluster/cluster-audit.md` 对照 migrate_temp 现状 + supervisor 复核）**：原「扩 22 页 +3,000」高估。审计发现 8 个目标 slug 是同义重复候选（会 cannibalization）、cybertronian/sindarin 等集群已有存量页承接、gaster 日语增量已被 ja/undertale-gaster（全站第 2 高流量页 2,653 点击）100% 承接。修订为 **8 个动作、+1,500**。

| 子项 | 页数 | 预期 PV/月 | 依据 |
|---|---|---|---|
| 新建 `translate-1000-times-emoji` | 1 | +200 | 集群基数 1,123 点击/3月，emoji 角度分流 |
| 新建 `translate-200-times` | 1 | +80 | 46 点击/3月，新页承接 50% |
| 现有 gaster 页补 es/pt 本地化 | 2 页×2 语言 | +300 | 多语言 CTR 4.5× 效应，gaster 集群已证明 |
| 现有 khuzdul/sindarin 补本地化 | 2 页×2-3 语言 | +250 | `khuzdul traductor` 21 点击无 es 本地化页 |
| 新建 `sindarin-dictionary` / `khuzdul-dictionary` | 2 | +250 | 词典型差异化，长尾 30-50 PV/页 |
| 新建 `hanakotoba-translator` | 1 | +100 | +343 flower 集群中的日语子需求 |
| 现有 cybertronian/quenya 页优化 title/内链 | 0 | +150 | 已存在页 CTR 提升 |
| **合计** | **8 动作** | **≈ +1,500** | — |

**明确不建（审计判定同义重复，防 cannibalization + SEO 壳）**：
`flower-language-translator`(≈flower-translator)、`dwarven-khuzdul-translator`(≈khuzdul-translator)、`undertale-wd-gaster-alphabet`(≈w-d-gaster-alphabet-translator)、`hood-slang-dictionary`(≈hood-slang-translator)、`transformers-cybertronian-language`(≈cybertronian-translator)、`tengwar-translator`(≈2个存量tengwar页)、`roblox-bypass-2026`(年份壳)、`tiktok-slang-translator`(query零命中)。
**降级不建（query <30 点击）**：`translate-500-times`、`google-translate-50-times`、`translate-100-times-reverse`。

### P1-内 4：PAA / Featured Snippet 问答块（11 月–12 月）

对每个 TOP200 translator 的 en.json 增加 `faq` 字段（3–5 条，来自 GSC「People Also Ask」实际查询，如 "how to use X translator"、"is X translator accurate"），页面渲染为 FAQ 模块 + FAQPage JSON-LD。

### P2-内 5：博客内容扩容（12 月）

`content/blog/` 新增 8–12 篇集群向文章（如 "How to Use the 100 Times Translator"、"Sindarin Elvish Translator Guide"），内链指向对应 translator 页与 `/all-languages`。每篇 1,200+ 词。

---

## 5. 优先级汇总

| 优先级 | 事项 | 预期 PV 贡献（数据源） |
|---|---|---|
| **P0** | 技1 INP 修复 | +1,500（`gsc_pages.json`） |
| **P0** | 技2 本地化 sitemap + hreflang | 前置（无直接增量） |
| **P0** | 内2 英文页 CTR 改写（4 页保留，SERP 实测） | +2,242（`data-serp/serp-findings.md` 理论 9,471 中 24% 可修复） |
| **P0** | 内1 TOP200 translator 本地化（8 语言） | +8,000（`gsc_pages.json`） |
| **P1** | 内2 其余英文页 CTR 改写（机会 2） | +500（按 SERP 实测逻辑外推） |
| **P1** | 内3 高增长集群扩 22 页 | +3,000（`gsc_queries_cmp.json`，SERP 验证娱乐化 query AI 覆盖弱） |
| **P1** | 技3 JSON-LD / blog metadata / GEO FAQPage 结构化 | +1,000（拆解⑥） |
| **P1** | 内4 FAQ/PAA 问答块（TOP200） | 辅助 CTR + 长尾 |
| **P2** | 技4 字母索引/搜索页/redirect 收口 | 长尾承接 |
| **P2** | 技5 图片字体、内5 博客扩容、Roblox/hood 测试页 | 锦上添花 |

---

## 6. 每月验收 checklist

### 10 月底（基建月，目标 17K PV）
- [ ] GSC CrUX：INP>200ms 的 URL 数 779 → < 200；抽样 10 个热页（`gsc_pages.json` top10）TBT < 200ms
- [ ] sitemap 输出 `/translator/{locale}/{id}` 且通过 `npm run test-sitemap`；GSC 已提交新 sitemap
- [ ] 首批 50 个 TOP translator 的 8 语言内容上线，GSC 覆盖率「已索引」新增 ≥ 300 URL
- [ ] 4 页保留英文页 title/description 改写上线（google-100-times、sindarin、hokkien、bicol），GSC 显示该批 CTR 提升 ≥ 1pp
- [ ] FAQPage JSON-LD 在 TOP50 translator 页上线
- [ ] 当月 PV ≥ 17K（数据源：GSC 点击数 × 1.0）

### 11 月底（本地化月，目标 23K PV）
- [ ] 累计 120 个 translator × 8 语言 = 960 本地化 URL 被索引 ≥ 70%
- [ ] 本地化页整体 CTR ≥ 8%（对标现有 11.7% 的成熟水平打 7 折）
- [ ] 100 times、Gaster、Sindarin、Cybertronian、Khuzdul 集群 15 个新页上线且进入索引
- [ ] TOP200 translator FAQ/JSON-LD 上线 50%
- [ ] GEO 策略见效：AI Overview 中出现 translatormax.com 引用（抽样 10 个 query 验证）
- [ ] 当月 PV ≥ 23K

### 12 月底（冲量月，目标 30K PV）
- [ ] TOP200 translator 本地化 100% 完成（1,600 URL），索引率 ≥ 80%
- [ ] 高增长集群累计 22 个新页，其中 ≥ 10 个进入 Google 前 20 名
- [ ] 英文页整体 CTR ≥ 3.0%（从 2.6% 提升）；本地化页 CTR ≥ 10%
- [ ] GEO 策略规模化：AI Overview 引用 translatormax.com 的 query 数 ≥ 20
- [ ] INP 超标 URL < 100
- [ ] 当月 PV ≥ 30K（验收硬指标，100% 增长达成）

---

## 7. 风险与依赖

| 风险 | 影响 | 缓解 |
|---|---|---|
| 本地化内容机器产出质量差，被 Google 判 thin/duplicate | 拆解③失效 | 每语言人工抽检 5%；描述 ≥300 词且含示例对；en 内容先人工定稿再翻译 |
| 8 语言 × 200 页产能不足（约 1,600 篇 × 300 词） | 11/12 月目标落空 | 严格按 TOP200 排序做，做不到 200 就保 TOP120（对应 +5K 而非 +8K，届时 12 月目标下调到 27K 并提前同步） |
| INP 修复涉及翻译引擎 Worker 化，回归风险 | 功能 bug 损失流量（TOP3 页贡献 13.6% 点击） | 先在 5 个热页灰度；保留 `next.config.js` 级别回滚；上线后 48h 监控错误率 |
| Google 索引新 URL 延迟（通常 2–4 周） | 11 月增量后置 | 10 月中旬就提交首批 sitemap；GSC 手动请求抓取重点页 |
| sitemap/生成物与内容源不一致（AGENTS.md 已要求） | 部署冲突 | 任何 push 前必跑 `npm run content:sync`，生成物随 commit 提交 |
| `data/translator-locales.json` 作为本地化真源，扩语言时漏更新 | 页面 404 / sitemap 漏 URL | 写入流程固化为：产内容 → 更新该文件 → `content:sync` → `test-sitemap` 四步脚本化 |
| 高增长集群查询增长与页面展现不匹配 | 集群扩页收益低于预期 | 每月用 `gsc_queries_cmp.json` 校准，若 "100 times" 类查询展现未同步增长，则下调集群扩页优先级 |
| Roblox/hood 集群实际搜索量极低（诊断报告 vs 真实数据冲突） | 资源错配 | 已降级为 P2 测试（仅 3 页），12 月根据数据决定是否追加 |
| **AI Overview 压制 CTR 修复空间**（SERP 实测新增） | 原 16 页机会中 12 页理论损失 7,229 PV 不可修复 | 已修订策略：放弃 12 页，保 4 页 + 转 GEO（AI Overview 引用）+ 娱乐化集群 |
| GSC 平均排名失真（实测 pos 10 → 实际未进前 10） | 排名冲刺目标错位 | 以 SERP 实测为准，不以 GSC 平均排名做决策 |

---

## 8. 附录：数据源说明

| 文件 | 内容 | 用途 |
|---|---|---|
| `data-gsc/gsc_pages.json` | 1,174 页点击/展现/CTR/排名（3 个月 vs 前 3 个月） | PV 基线、机会页筛选、本地化语言选择、月度目标校准 |
| `data-gsc/gsc_queries_cmp.json` | 1,312 查询词对比 | 集群增长验证、PAA 问题来源 |
| `data-gsc/gsc_queries_28d.json` | 近 28 天查询词 | 实时监控趋势 |
| `data-gsc/gsc_pages_3m.csv` | CSV 版页面数据 | 便于 Excel/Sheets 分析 |
| `data-gsc/gsc_queries_3m.csv` | CSV 版查询词数据 | 便于 Excel/Sheets 分析 |
| `data-serp/serp-findings.md` | 8 个 query SERP 实测（AI Overview/竞品/我们排名/截流） | CTR 修复策略修订依据 |

---

*方案基于真实 GSC 数据与代码库现状（575 英文 translator 页、49 个已本地化、8 语言、migrate_temp 内容源、generate-sitemap 流程）。所有 PV 增量为保守估算，每月按 GSC 实测校准下月计划。*
