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

## 集群对照（Q4 产出物，非 commit）

对照方案 P1-内3 清单 × migrate_temp 现有 slug，输出「已存在/需新建」markdown 表，supervisor 确认后再定新建哪些。
