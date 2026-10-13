# SERP 本地化抽样校验规范（B3-P0a 用）

> 目的：本地化文案（title/description/内容）不仅要"翻译对"，更要"符合当地搜索者的点击期望"。
> 用共享 Chrome（browser-use MCP）调到目标国家/语言区，看真实 SERP 上当地排名页的标题/描述怎么写，反哺我们的 locale JSON。

## 为什么抽样而非全查
- pi 频繁查 Google 会触发风控（captcha/降权）
- 大部分翻译凭 LLM + 术语表已够好，只需对**拿不准的**做实证校准
- **一批只抽几个**，控制查询频率

## 抽样标准（何时触发 SERP 校验）
满足以下任一才查，否则凭 LLM + 术语表：
1. **题材相关语言**的 slug（anime→ja、hangul→ko、prussian/high-gothic→de 等）——当地搜索习惯最难凭感觉猜
2. **description 翻译拿不准**的（如成语/俚语/文化特定概念，LLM 可能翻错）
3. **高价值 slug**（点击 top 级别的，出错代价大）
4. 每批随机抽 2-3 个做质量基准

## 查询方法（用共享 Chrome，browser-use MCP）
共享 Chrome 在 http://127.0.0.1:9222（已配代理 7897 + Google 登录态）。

调目标国家/语言：Google 搜索 URL 加参数 `gl=<国家码>&hl=<语言码>`：
- 日本 ja：`https://www.google.com/search?q=<query>&gl=jp&hl=ja`
- 德国 de：`https://www.google.com/search?q=<query>&gl=de&hl=de`
- 巴西 pt：`https://www.google.com/search?q=<query>&gl=br&hl=pt-BR`
- 韩国 ko：`https://www.google.com/search?q=<query>&gl=kr&hl=ko`
- 西班牙 es：`https://www.google.com/search?q=<query>&gl=es&hl=es`
（gl=国家，hl=界面语言，这样 SERP 就是当地真实结果）

用 `serp-snapshot "<query>&gl=X&hl=Y"` 抓快照 + `serp-parse` 解析，或直接用 browser navigate 看。

**看 3 件事**：
1. 当地排名页的 **title 怎么写**（关键词位置、卖点、语气）
2. **description 怎么写**（多长的句子、有没有 CTA、用什么词）
3. **有没有 AI Overview / 当地特色模块**（如日本可能有乐天/亚马逊、德国可能有 Idealo）

## 反哺规则
把 SERP 观察到的当地写法，反哺到我们的 locale JSON：
- title：对齐当地关键词位置 + 语气（如日本偏正式、巴西偏活泼）
- description：对齐当地长度偏好 + CTA 习惯（如德语复合长词、日语敬语）
- 内容：如 SERP 显示当地用户关心某角度（如 hokkien 的台湾 vs 马来西亚），在 description 里体现

## 约束
- **一次只查 1 个 query，查完隔一会儿再查下一个**（防风控）
- 用共享 Chrome 时**不要关任何 tab**，自己开的查完关掉
- 只对新产物（locale JSON）反哺，不改 en.json
- 每次 SERP 校验记录到返回报告（查了哪个 query/gl/hl、观察到啥、改了哪个 locale 的哪部分）

## 本批（P0a，200 文件）建议抽样
- 题材语言 slug 各查 1 个：anime→ja、hangul→ko、prussian→de、high-gothic→de（4 个 query）
- 随机 2 个高点击 slug 做基准（如 cybertronian→ja、haryanvi→hi... 但 haryanvi 不在 8 语言，改 cybertronian→de）
- 共约 **6 个 query**，控制频率

## 批量场景的抽检比例（B3-P0 各批适用）

**原则：按比例抽检，不全量。** 全量 SERP 核验会触发风控 + 浪费带宽，且大部分翻译凭 LLM+术语表已够好。

- **默认抽检比例：1/5 ~ 1/10**（每批 locale 文件抽 10-20%）
- **必抽（不受比例限制）**：
  - 题材相关语言（如 bisaya/bicol→es、romanized-japanese→ja、w-d-gaster→ja）
  - 高价值 slug（pot top 级别的，如 bisaya/arabic-numbers）
  - 拿不准的（小语种、文化特定概念）
- **随机抽**：覆盖不同语言，别只抽一种
- **参考 base**：`data-cluster/b3-p0a-serp-sampling.md`（arabic-numbers pt 的 arábigo 就是这么发现的）
- **抽检后**：发现问题→让 pi 修复该问题（可能波及其他同语言文件，一并查）；没问题→通过
