# Q4 增长落地 — PI AGENT 执行简报

> 由 supervisor（Q4增长100%方案-supervisor）拍板，主 agent 拆解。分 4 个原子 commit，不合 main。
> 工作目录：/home/terry/.paseo/worktrees/2aei90ca/q4-growth（分支 milestone/q4-growth-plan）
> 数据源：`data-gsc/`（GSC 真实数据）、`data-serp/`（SERP 实测）

## Commit 1 — ✅ 已完成（commit 915cc5f）

sitemap 收录本地化 URL + hreflang，380 URL / 49 id，test-sitemap + build 通过，未碰 app/ 运行时。

---

## Commit 3 — INP 最小修复（supervisor 定的最小范围）

**supervisor 决策**：只做包裹性改动，**不动翻译调用逻辑、不抽 Worker**。
- 非关键组件懒加载（评论/Turnstile 用 `next/dynamic` + `ssr:false`）
- 结果区 memo 化
- `useDeferredValue`（如已用到搜索联想）

**文件**：`app/translator/[id]/ClientTranslatorPage.tsx`（或实际渲染 translator 交互的 client 组件）、评论区组件、`components/` 里 Turnstile 相关。

**约束**：
- 不碰 `app/api/translate/route.ts`（翻译 API）
- 不抽 Web Worker
- 只改 client 组件的渲染/加载逻辑，不改翻译功能本身
- 不 git commit

**验收自查**：
- build 通过
- 手动确认懒加载的组件（评论/Turnstile）仍能在交互后正常加载（不是永远空白）
- 翻译流程（输入→点按钮→出结果）逻辑不变

**返回**：改了哪些文件、懒加载了哪些组件、memo/useDeferredValue 加在哪、build 结果、翻译功能是否验证无损。

---

## Commit 4 — 方案+数据入库（纯文档，随时可做）

把 `PLAN-Q4-GROWTH.md`、`data-gsc/`、`data-serp/`、`TASKS-PI-AGENT.md` 提交（部分已在 5f686be 提交过，确认无遗漏）。

---

## 集群对照（✅ 完成 commit 67d823a，结论见 data-cluster/cluster-audit.md）

---

## 第二批：内容生产（pi 做 + supervisor 多轮审校，不合 main）

### B1 — 真新建 5 个集群页（本轮派）
目标 slug：translate-1000-times-emoji、translate-200-times、sindarin-dictionary、khuzdul-dictionary、hanakotoba-translator
每个需：promptTemplate（驱动翻译，参考现有同类页）+ description ≥2000字符 + name/shortDescription。
**红线**：不做 SEO 壳，promptTemplate 必须真驱动翻译（参考 app/api/translate/route.ts 的调用方式）。

### B2 — 现有页补 es/pt 本地化（gaster/khuzdul/sindarin）
给 migrate_temp 里现有 gaster/khuzdul/sindarin 页补 es/pt 的 {locale}.json（name/shortDescription/description）。

### B3 — TOP200 translator × 8 语言本地化（最大量，分期）
按 gsc_pages.json TOP200 展现/点击，给每个 id 产出 8 个非 en locale JSON。分多轮做，每轮 supervisor 抽检。
