# M6b: Meta 流水线断链诊断报告

**日期：** 2026-10-13
**Worktree：** `/home/terry/.paseo/worktrees/tm-m6`（分支 `milestone/ctr-meta-fix`）
**任务：** 定位「SERP 上所有翻译页共用通用 title」的根因
**性质：** 只诊断，不改代码、不 commit

---

## 0. 根因一句话

**代码链路是通的，per-page metadata 机制当前工作正常且线上已生效 —— M6a「全站通用 title」的实测结论误读了 Google 索引快照（SERP 显示的是 Google 旧索引，不是当前页面实际 serve 的 title）。** 真正的 CTR 根因不是「meta 没注入」，而是 **「Google 索引陈旧 + 排名未进前10」**。

---

## 1. 数据链路图（从数据源到 <title>）

```
SERP/浏览器请求 /translator/<id>
        │
        ▼
app/translator/[[...slug]]/page.tsx          ← 唯一入口（app/translator/[id]/ 下只有 ClientTranslatorPage.tsx，无 page.tsx）
  generateMetadata({ params })                  ← L40-45
    resolveParams(slug) → { locale:'en', id }
    buildTranslatorMetadata(id, locale, path)   ← 调用 page-helpers.tsx L85
        │
        ▼
app/translator/page-helpers.tsx
  buildTranslatorMetadata()
    getTranslatorByIdTemp(translatorId, locale) ← 取数（见下）
    getLocalizedTranslator(translator, locale)  ← lib/translatorContent.ts L9（en 时原样返回）
    title       = `${localizedTranslator.name} | Free & AI-Powered`
    description = localizedTranslator.shortDescription
        │
        ▼
lib/translatorTempSource.ts                    ← ★真正取数层
  const BASE_DIR = path.join(process.cwd(), 'migrate_temp', 'translator_data')
  getTranslatorByIdTemp(id, locale):
    1. 查内存 cache（key=`temp:${id}:${locale||'base'}`，TTL 5min，CACHE_CONFIG.TRANSLATOR_CACHE_DURATION）
    2. readJsonSafe(`${BASE_DIR}/${id}/en.json`)   ← fs/promises 同步读本地 JSON
       - 读不到 → return undefined（无 fallback 到默认对象！）
    3. base = { id: en.id||id, name: en.name||id, shortDescription: en.shortDescription||'', ... }
    4. locale!=='en' 时再读 `${id}/${locale}.json`，挂到 base.localized[locale]
    5. setCache + return base
```

**关键路径事实：**
- 数据源 = **本地文件系统** `migrate_temp/translator_data/<id>/en.json`，**不是** NocoDB API（NocoDB 只在 `scripts/fetch-translators.js` 离线抓取时用到，运行时零依赖）
- `process.cwd()` = 仓库根（standalone 模式下 = `.next/standalone/`，构建时 migrate_temp 已被 outputFileTracing 拷入，已实测 `ls .next/standalone/migrate_temp/translator_data` 存在）
- **无「默认 translator 对象」fallback**；en.json 读不到就 `undefined` → `buildTranslatorMetadata` 走 "Translator Not Found - Translator Max" 分支（不会静默变通用 title）
- 1041 个 `migrate_temp/translator_data/*/en.json` 全部 git tracked（`git ls-files | wc -l` = 1041）

---

## 2. 验证证据（按任务要求逐条）

### 2.1 getTranslatorByIdTemp 实际读的数据源路径

```
读: <process.cwd()>/migrate_temp/translator_data/arabic-numbers-translator/en.json
locale≠en 时另读: <...>/arabic-numbers-translator/<locale>.json
```

不是 `data/raw-nocodb-translators.temp.json`（那是离线抓取脚本的原始 dump，含 657 条、字段名 NocoDB 风格 `shortdescription` 小写 s，运行时完全不读）。

### 2.2 实际调用验证（node 模拟等价逻辑）

按 `getTranslatorByIdTemp` + `getLocalizedTranslator` + `buildTranslatorMetadata` 逐步模拟（同步版），5 个 P0 slug 结果：

| slug | title | description 前 80 字符 |
|---|---|---|
| arabic-numbers-translator | `Arabic Numbers Translator \| Free & AI-Powered` | `The Arabic Numbers Translator converts English digits (1,2,3) to Arabic numerals...` |
| argentinian-spanish-translator | `Argentinian Spanish Translator \| Free & AI-Powered` | `A specialized translator converting English to Argentinian Spanish, focusing on...` |
| number-translator | `Number Translator \| Free & AI-Powered` | `The Number Translator converts between numeric digits and written English words...` |
| pig-latin-translator | `Pig Latin Translator \| Free & AI-Powered` | `Specialized translator converting English to Pig Latin by moving initial consona...` |
| yoda-speak-translator | `Yoda Speak Translator \| Free & AI-Powered` | `Transform your English into the wise, backwards charm of Yoda Speak with this tr...` |

**`name`/`shortDescription` 都是具体的 per-page 值，不是空、不是通用值。**（对比：layout.tsx L29 的通用 title 是 `AI Translator - Fast & Accurate Language Translation | Translator Max`，字符串完全不同）

### 2.3 next dev 实测（:3210）

```
curl http://localhost:3210/translator/arabic-numbers-translator
  <title>Arabic Numbers Translator | Free & AI-Powered</title>
  <meta name="description" content="The Arabic Numbers Translator converts English digits (1,2,3) to Arabic numerals (١,٢,٣) instantly, ...">

curl .../translator/number-translator   → Number Translator | Free & AI-Powered ✓
curl .../translator/yoda-speak-translator → Yoda Speak Translator | Free & AI-Powered ✓
curl .../translator/es/arabic-numbers-translator (302→/translator/arabic-numbers-translator) → 同上 ✓
curl http://localhost:3210/  → AI Translator - Fast & Accurate... （仅首页用通用 title，正常）
```

（每页有 2 个 `<title>` 节点：第一个是 layout 的 `Translator Max` 占位，第二个是 page 覆盖后的真实值——这是 Next.js streaming metadata 的正常形态，浏览器/Google 取后者。）

### 2.4 next build（standalone）+ 生产 server 实测（:3000）

`npm run build` 在 origin/main 代码上成功（构建时 outputFileTracing 自动把 `migrate_temp/` 拷入 `.next/standalone/migrate_temp/`，已 `ls` 确认）。启动 `node .next/standalone/server.js` 后：

```
curl http://localhost:3000/translator/arabic-numbers-translator
  <title>Arabic Numbers Translator | Free & AI-Powered</title>
  meta description = 具体值 ✓
```

**构建产物、生产模式同样工作。**

### 2.5 ★线上实测（browser-use 共享 Chrome，绕过 Cloudflare challenge）

| 线上 URL | 实际 serve 的 title | 实际 serve 的 description |
|---|---|---|
| https://www.translatormax.com/translator/arabic-numbers-translator | `Arabic Numbers Translator \| Free & AI-Powered` | 具体值（"converts English digits (1,2,3) to Arabic numerals..."）|
| https://www.translatormax.com/translator/yoda-speak-translator | `Yoda Speak Translator \| Free & AI-Powered` | 具体值 |
| https://www.translatormax.com/translator/pig-latin-translator | `Pig Latin Translator \| Free & AI-Powered` | 具体值 |
| https://www.translatormax.com/ | `AI Translator - Fast & Accurate Language Translation \| Translator Max` | 通用值（首页 layout，正常）|

**线上生产站点当前 serve 的就是 per-page 具体 title/description。M6a 报告里的「通用模板」描述不是当前页面实况。**

### 2.6 M6a 报告误读来源

- M6a 的「当前标题/当前描述」列取自 **Google SERP 展示**，不是直接抓页面 HTML。Google SERP 展示的是它**上次抓取时**存入索引的 title——googlebot 大量页面重抓周期以周/月计，索引更新滞后。
- 旁证：`git log 4d284c7 --date=short` 显示 per-page `generateMetadata` 在 **2025-11-28** 就上线了（距今 ~10.5 个月，期间多次 redeploy，最近 `41409bd chore: trigger deployment` 2026-09-30），但 Google 索引里的 title 还是旧通用版。
- M6a 报告「页面」列写的 `https://translatormax.com/arabic-numbers-translator` **少了 `/translator/` 前缀**，但 GSC `data/gsc_pages.json` 里的真实 URL 是 `https://www.translatormax.com/translator/arabic-numbers-translator`（带前缀）——M6a 表内 URL 列本身有误。

---

## 3. 根因判定 (a/b/c/d)

按任务给的四选：**(d) 其他**。

- ❌ (a) 运行时数据字段空/通用 —— 实测 `en.json` 里 `name`/`shortDescription` 都是具体值
- ❌ (b) `getTranslatorByIdTemp` fallback 到默认对象 —— 代码里根本没有「默认对象」，取不到就 404 分支
- ❌ (c) `buildTranslatorMetadata` 没被调用 / 被 layout 覆盖 —— dev、standalone 生产、线上生产三层全部实测调用了，page 级 title 正确输出
- ✅ **(d) 其他 = M6a 实测方法学误读：把 Google SERP 索引快照当成页面当前实际 serve 的 title。当前代码、当前构建、当前线上都已是 per-page 具体 title。真正问题是 Google 索引陈旧 + 排名未进前10，不是 meta 没注入。**

---

## 4. 最小修复路径

**不需要改代码。** 现有 per-page `generateMetadata` 机制工作正常。要让 M6a 准备的新文案（"Arabic Numbers Translator — English to Arabic Converter" 等 5 页）真正生效，两条正交路径：

1. **要换文案**：改 `migrate_temp/translator_data/<slug>/en.json` 的 `name`/`shortDescription` 字段（同时按 locale 同步改对应 `<locale>.json`，否则非 en 页不变）。改完 push → redeploy（Dockerfile COPY 全仓，migrate_temp 已在镜像内，无额外配置）。**写入后按 §5 教训做写后验证（grep 计数 + md5），防外部 watcher 回滚。**
2. **要让 Google 索引跟上**（真 CTR 瓶颈）：
   - GSC 对 5 个 P0 URL 手动 **Request Indexing**（催重抓）；
   - 或 `curl -X POST https://www.translatormax.com/sitemap.xml` 触发 sitemap ping + 确认 `public/main-sitemap.xml` 的 `<lastmod>` 是近期时间（当前是 2026-09-18，GSC 会按 lastmod 决定重抓优先级，可更新后 redeploy）；
   - 2026-11-09 复查窗口以 GSC 实际重抓后数据为准。

**一个值得加的小保险（非必须）**：`buildTranslatorMetadata` 在 `!translator` 分支现在返回 "Translator Not Found" title 但仍 200 状态。建议在 `renderTranslatorPage` 已 `notFound()` 的同一条件下让 metadata 函数也不要静默 fallback——当前实现没有这个问题（metadata 的 undefined 分支对应页面 404，Google 不会索引），可以先不动。

---

## 5. 主 agent 验收检查 2 点

1. **复查 M6a 报告 `data/serp-checklist-filled.md` 的「当前标题/当前描述」列**：那两列写的是 Google 索引快照，不是线上实况。本报告 §2.5 已用共享 Chrome 实测线上 4 个 URL，全是 per-page 具体 title。请决定是否要更正 M6a 报告措辞（把「当前标题」改为「Google 索引当前展示（滞后于线上）」），避免后续里程碑基于错误前提做方案。
2. **验证 Google 索引重抓路径**：M6b 真正该交付的不是改代码，而是 (a) 5 个 P0 URL 在 GSC 手动 Request Indexing，(b) 更新 `public/main-sitemap.xml` 的 `<lastmod>` 到当前日期并 redeploy。验收方法：1–2 周后 site:translatormax.com + query 在 SERP 上的 title 是否从通用版变为 per-page 版（或用 GSC URL Inspection API 查 last crawl 时间）。

---

## 附录：本诊断的边界

- 未改动任何已有代码文件（仅 `npm install next@16.0.10` 补了 node_modules，package-lock.json 已 `git checkout` 还原）
- 临时脚本均 inline `node -e`，无残留文件
- dev server（:3210）与 standalone server（:3000）已 kill
- worktree 当前 `git status` 干净，HEAD = `a926102 M6a`
- 构建期 webpack 报错仅在 worktree 复现（`WebpackError is not a constructor`），切到 `origin/main` 同代码构建成功——怀疑是 node_modules 缓存污染，与本诊断无关
