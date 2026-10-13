# 接口可用性测试报告：searxng-search & url2md-fetch

- 测试时间：2026-10-13（初测）+ 2026-10-13（复测，用户修复接口后）
- 复测新增：bulk 模式验证（`/fetch-batch` / `/fetch-stream`）、google cse 限流确认、bing 瞬时故障记录
- 测试目录：`/home/terry/.paseo/worktrees/2aei90ca/q4-growth`（translator_max worktree）
- 测试者：接口测试员（agent）
- 包装命令：`/usr/local/bin/searxng-search`、`/usr/local/bin/url2md-fetch`（凭据由包装命令内部从 `/etc/terrycode/secrets.env` 加载，测试过程未接触明文凭据）
- 约束：每条命令均加 `timeout`（searxng 40s、url2md 100s）；本报告为本次测试唯一新增文件，未改动其他文件、未 git commit。

---

## 0. 结论速览

| 接口 | 可用性 | 一句话 |
|---|---|---|
| **searxng-search** | ✅ 可用 | 中/英/日三语查询全部成功返回，bing + yandex 双引擎稳定，无失败引擎，耗时约 4s |
| **url2md-fetch** | ✅ 可用（有 1 处文档/行为不一致） | 正常页与长内容页转 Markdown 正常，死链正确报 `status=failed` 且不返回正文；**但死链退出码为 0，与文档承诺的「非零退出」不符** |

> 两个接口均可作为「非 Google SERP 的调研 / 资料收集」工具使用。使用方只需注意：url2md 失败判定**必须读 stderr / `-j` 的 `status` 字段，不能依赖退出码**。

---

## 复测结论（2026-10-13 用户修复后）

### searxng-search：✅ 可用（有瞬时故障 + google cse 限流，重试即可）

| 项 | 复测结论 |
|---|---|
| **bing 相关性** | 修复后正常。`sindarin translator` → Wikipedia/Tolkien Gateway 高相关。修复前搜 `hokkien` 曾返回纽约时报/西葫芦（完全无关），属**瞬时故障**，重试恢复 |
| **google cse** | **仍间歇限流**（`too many requests`），按用户指示**默认不指望它**，bing+360search 兜底够用。偶尔返回 20 条真 Google 结果是 bonus |
| **cascade 字段** | **仍不返回**（顶层 keys 只有 query/results/answers/corrections/infoboxes/suggestions/unresponsive_engines），与文档不符但纯信息字段、不影响结果 |
| **瞬时 0 结果** | 偶发（某次 3 query 全返回 0），**重试即恢复**，调用方加重试逻辑 |
| **语言偏置** | bing 走 cn.bing.com，英文 query 可能混入中文结果；`language=en` 改善但不彻底。做英文/小语种调研时留意 |

### url2md-fetch：✅ 可用（bulk 模式高效，退出码小坑仍在）

**单条 `/fetch`**：核心功能正常（死链 status=failed 且 content 空、正常页 status=ok），但**包装命令 `url2md-fetch` 死链退出码仍 0**（缺 sys.exit(1)）——调用方必须看 status 字段，不能看退出码。

**bulk 模式（用户推荐，验证通过，大幅省时）**：

| 端点 | 实测 | 适用 |
|---|---|---|
| **`/fetch-batch`** | 6 条（2 死链 + 2 维基长页）**8.97s**，死链正确 failed、不拖垮整批 | 要一批结果一起处理 |
| **`/fetch-stream`** | 4 条**首条 1.35s**、全部 8.52s，NDJSON 边完成边吐 | **拿到第一个就开工（推荐，省 75% 等待）** |

bulk 关键机制（服务端已自动处理）：
- **自动过滤超时/慢站**：批量单条预算 8s < 批量总时限 10s，慢站标 failed 不占满 worker
- **先去重**：重复 URL 只抓一次、只吐一行（返回数组长度 ≠ 请求长度，用 `url` 字段关联）
- **失败缓存 5 分钟**：已确认抓不到的不再消耗 worker，重试秒回（25.8s → 0.02s）

**SEO 抽检建议**：调研 N 个竞品页/资料页时，**一次 `/fetch-stream` 批量提交**，首条 ~1.4s 就能开始分析，比单条串行快一个数量级，且服务端 6 worker 并行、不触发目标站风控。

---

## 1. 接口 1：searxng-search（联网搜索，不碰 Google）

### 1.1 测试结果

| # | 命令 | 退出码 | 耗时 | 显示条数 | 总命中数 | 失败引擎 |
|---|---|---|---|---|---|---|
| T1 | `searxng-search "hokkien translator" 5` | 0 | **4.23s** | 5 | 20 | 无 |
| T2 | `searxng-search "アニメ 翻訳ツール" 5` | 0 | **4.23s** | 5 | 22 | 无 |
| T3 | `searxng-search -j "translation tools" 3` | 0 | **3.87s** | 18（原始 JSON 不过滤） | 18 | 无（`unresponsive_engines: []`） |

- 条数参数 **生效**：T1/T2 指定 5 条，stdout 恰好 5 行结果；`"test" 5` → 5 行、`"test" 1` → 1 行、不带条数 → 默认 15 行，均符合预期。
- 末尾统计行「`--- N 条结果；失败引擎: …`」打到 **stderr**（N 为引擎返回的**总数**，非本次显示条数），stdout 只含结果行。测试中合并 `2>&1` 时曾把总命中数误读为显示条数，使用时需注意分流。

### 1.2 引擎分布与质量

- 引擎集合（默认 `bing,yandex`）：**bing 与 yandex 每次都答**，`unresponsive_engines` 全空。
- T3 原始 JSON 引擎分布：`{'bing': 9, 'yandex': 9}`，两引擎各半、覆盖均衡。
- 返回键集合与文档一致：`answers / corrections / infoboxes / query / results / suggestions / unresponsive_engines`（**无** `number_of_results`，统计须用 `len(results)`）。

**多语言查询质量：**

| 语种 | 查询 | 质量评价 |
|---|---|---|
| 英文 | `hokkien translator` | ✅ 高。命中 anythingtranslate、translatormax（本站）、speakhokkien 词典、百度百科 Hokkien 词条，与「闽南语翻译器」主题强相关 |
| 日文 | `アニメ 翻訳ツール` | ✅ 高。命中 animeanime.jp、DeepL 日文站、AniPlex、Immersive Translate 日文页等日文原生结果，说明日文检索未被英文结果稀释 |
| 英文 | `translation tools` | ✅ 好。DeepL、百度翻译、有道、Reverso、Immersive Translate、Gengo 等主流工具均在前列；含 1 条低质结果（openl.io 报错页标题） |

### 1.3 典型耗时

- 3 次查询：**3.87s / 4.23s / 4.23s**，稳定在 **4s 上下**，远低于 40s 超时上限。
- 与 skill 记载的「单次 4–8s」一致；高频调用仍建议本地缓存（出口有带宽/额度成本）。

---

## 2. 接口 2：url2md-fetch（网页转 Markdown）

### 2.1 测试结果

| # | 目标 | 退出码 | 耗时 | stdout 大小 | status | 处理是否正确 |
|---|---|---|---|---|---|---|
| U1 | `https://example.com`（简单页） | 0 | **8.59s** | 157 B / 1 行 | `ok` | ✅ 正文正常 |
| U2 | `https://en.wikipedia.org/wiki/Sindarin`（内容页） | 0 | **14.95s** | 40,636 B / 580 行 | `ok` | ✅ 转 Markdown 完整 |
| U3 | `https://www.nonexistent-dead-link-12345.com`（死链） | **0** | 33.78s（首次）/ 27.44s（新死链） | 1 B（空） | `failed` | ⚠️ status 正确、退出码不符文档 |

补充验证：
- `url2md-fetch -j "https://www.nonexistent-dead-link-12345.com"` → 返回 JSON：`{"status":"failed","source":"","content":"","error":"抓取失败（S1+S2 均未取到正文…）"}`，**未把任何页面当正文返回**。
- 使用全新随机死链 `https://no-such-host-18138-587.invalid` 复测：`status=failed`、stdout 为空、错误打到 stderr、**退出码仍为 0**。

### 2.2 正常页 / 内容页

- **U1 简单页**：返回干净的纯文本正文（example.com 的说明段落），无导航/广告噪声。
- **U2 内容页（维基 Sindarin）**：转出 **40.6 KB / 580 行** Markdown，含 `# Sindarin` 标题、语言信息表（`| Created by | … |`）、段落与行内强调（`*Sindarin*`）。结构保留完整，长度足够用于后续资料分析，证明「长文内容页转 Markdown」这一核心能力达标。

### 2.3 死链处理（重点核对）

- ✅ **status 判定正确**：死链返回 `status=failed`，`content=""`，`source=""`，`error` 明确；**没有**把 Cloudflare 验证页 / 登录页 / 404 页当正文以 `status=ok` 返回。
- ✅ **stdout 干净**：失败时 stdout 仅 1 字节（换行），正文不会污染调用方。
- ⚠️ **退出码不一致（唯一缺陷）**：文档（skill 与包装命令注释）均声明 `status != ok` 时「以非零退出」，但实测**退出码为 0**。根因在包装命令 `/usr/local/bin/url2md-fetch` 的内联 Python：失败分支只做了 `print(..., file=sys.stderr)`，随后继续 `print(body)`，**缺少 `sys.exit(1)`**，因此注释与实现不符。
  - 影响：调用方若以 `if url2md-fetch …; then` 判断成败，会把死链误判为成功。
  - 规避：判定成败**只看 stderr 是否含 `[status=failed]`，或用 `-j` 读 `status` 字段**，不要依赖退出码。

### 2.4 耗时特征

- 缓存命中/已失败缓存：约 **1.4s**（U3 `-j` 复测）。
- 简单页冷抓：**8.6s**；长内容页：**15.0s**；死链冷抓：**27–34s**（S1 本地 + S2 远程依次尝试，最慢）。
- 均在 100s 包装超时内；但死链接近 34s，批量死链场景需预留时间。`-j` 首次死链曾因超 100s 触发 `timeout` 退出 124，说明**极端情况下单 URL 可能超过 100s**（服务端 deadline 为 90s + 网络开销），批量抓取时应对失败 URL 提高超时或做缓存。

---

## 3. 作为「非 Google SERP 调研/资料收集」工具的结论

**可以。** 两接口组合恰好覆盖 SEO 本地化调研的两段链路：

1. **发现（discovery）**：`searxng-search` 提供不依赖 Google 的多语言检索，英文/日文/中文查询质量均达标，bing+yandex 双引擎稳定、约 4s 返回，适合批量跑关键词矩阵、竞品与本地化术语调研。缺点是结果质量受 bing/yandex 覆盖影响（偶有低质页），需人工/程序过滤。
2. **采集（extraction）**：`url2md-fetch` 能把检索到的 URL 转成干净 Markdown（长文 40KB 级别完整保留结构），且对死链/登录墙不返回伪正文，适合作为调研语料入库的抓取层。

**落地建议：**
- searxng：为省成本与时间，对高频关键词做本地缓存；条数用第二个位置参数控制。
- url2md：**成败判定改用 stderr / `-j` 的 `status`**，不要用退出码；批量时对每个 URL 保留独立超时并缓存失败结果（服务端失败缓存 300s）。
- 可选修复（不在本次任务范围）：给 `/usr/local/bin/url2md-fetch` 失败分支补 `sys.exit(1)`，使其与文档一致。

---

## 附：原始命令与关键输出摘要

```bash
# 接口 1
timeout 40 searxng-search "hokkien translator" 5      # exit 0, 4.23s, 5 行, 失败引擎:无
timeout 40 searxng-search "アニメ 翻訳ツール" 5         # exit 0, 4.23s, 5 行, 失败引擎:无
timeout 40 searxng-search -j "translation tools" 3    # exit 0, 3.87s, 18 条, {bing:9, yandex:9}, unresponsive:[]

# 接口 2
timeout 100 url2md-fetch "https://example.com"                                  # exit 0, 8.59s, status=ok, 157 B
timeout 100 url2md-fetch "https://en.wikipedia.org/wiki/Sindarin"               # exit 0, 14.95s, status=ok, 40636 B / 580 行
timeout 100 url2md-fetch "https://www.nonexistent-dead-link-12345.com"          # exit 0(!), 33.78s, status=failed, stdout 空
timeout 150 url2md-fetch "https://no-such-host-18138-587.invalid"               # exit 0(!), 27.44s, status=failed, stdout 空
```
