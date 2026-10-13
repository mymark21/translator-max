# P1-内3 高增长集群扩页 —— 存量对照审计

> 数据源：`migrate_temp/translator_data/`（657 个 slug，全部含 `en.json`）、`data-gsc/gsc_queries_cmp.json`、`PLAN-Q4-GROWTH.md` P1-内3。
> 判定口径（supervisor 定）：**「已存在 + promptTemplate 完备 + description ≥ 2000 字符」才算真功能页**，不做 SEO 空壳。
> 实测基线：全库 657 个 slug **100% 含 promptTemplate**，仅 2 个（`male-translator`、`southern-cajun-translator`，均不在本任务清单内）description < 2000。中位 description 长度 5,903。
> sitemap 事实：`scripts/generate-sitemap.js` 自动扫描 `migrate_temp/translator_data/` 全部目录，**657 个 slug 已全部进入 `public/main-sitemap.xml`（含多语言共 5,285 条 URL）**。「入 sitemap」对已存在页不是待办，是既成事实。

---

## 主表

| 目标slug | 状态 | promptTemplate | description长度 | 相近存量slug | 建议 |
|---|---|---|---|---|---|
| **100 times 集群（+1,850）** | | | | | |
| translate-200-times | 需新建 | — | — | google-translate-1000-times-translator | 真新建（query 小：200 times 合计 ~46 点击） |
| translate-500-times | 需新建 | — | — | google-translate-1000-times-translator | 真新建（query 更小：~29 点击，低优先） |
| translate-1000-times-emoji | 需新建 | — | — | google-translate-1000-times-translator (9,730) | 真新建（差异化 emoji 角度） |
| google-translate-50-times | 需新建 | — | — | google-translated-100-times-translator (8,602) | 真新建（query 仅 ~21 点击，低优先） |
| translate-100-times-reverse | 需新建 | — | — | 100-times-translator (8,405) | 真新建（"reverse" query 几乎无量，慎重） |
| **Gaster/Undertale（+1,663 日语）** | | | | | |
| gaster-speak-translator | 需新建 | — | — | undertale-gaster-translator (PT 2,387 / desc 3,134) | 真新建（可复用现有 promptTemplate 改造） |
| wingdings-to-gaster | 需新建 | — | — | wingdings-translator (2,200/6,763) + w-d-gaster-alphabet-translator (2,371/7,930) | 真新建（两端存量都在，桥接页） |
| undertale-wd-gaster-alphabet | 需新建 | — | — | **w-d-gaster-alphabet-translator（近义同名）** | ⚠️ 疑重复：先确认是否同页改名，勿双建 |
| gaster-language-dictionary | 需新建 | — | — | undertale-gaster-translator | 真新建（词典型，内容工作量大） |
| **Sindarin/Elvish（+1,229）** | | | | | |
| quenya-translator | **已存在** | ✅ 3,253 | 7,438 | — | **直接入 sitemap（已收录）**，内容已完备 |
| tengwar-translator | 需新建 | — | — | english-tengwar-translator (3,246/3,450)、tengwar-transcriber-translator (3,309/3,269) | ⚠️ 疑重复：存量已覆盖 tengwar 词根，勿再建 |
| sindarin-dictionary | 需新建 | — | — | elvish-sindarin-translator (7,462)、sindarin-elvish-translator (7,908) | 真新建（词典型，差异化成立） |
| **Cybertronian（+978）** | | | | | |
| cybertronian-translator | **已存在** | ✅ 2,765 | 4,446 | — | **直接入 sitemap（已收录）**，内容已完备 |
| transformers-cybertronian-language | 需新建 | — | — | cybertronian-translator、cybertronian-glyphics-translator (3,191) | ⚠️ 疑重复：与 cybertronian-translator 高度同义，勿双建 |
| **Khuzdul（+543）** | | | | | |
| khuzdul-dictionary | 需新建 | — | — | khuzdul-translator (6,689) | 真新建（词典型，差异化成立） |
| dwarven-khuzdul-translator | 需新建 | — | — | **khuzdul-translator（同义）** + dwarvish-translator (6,280) | ⚠️ 疑重复：同义，勿双建 |
| **Flower language（+343）** | | | | | |
| flower-language-translator | 需新建 | — | — | **flower-translator（近义同名，4,250）** | ⚠️ 疑重复：先确认是否改名，勿双建 |
| hanakotoba-translator | 需新建 | — | — | flower-translator | 真新建（日语花言葉角度，与 +343 中的 hanakotoba query 对应） |
| **Roblox/hood（+150，降级 P2 测试）** | | | | | |
| roblox-bypass-2026 | 需新建 | — | — | roblox-chat-bypasser-translator (7,912)、roblox-chat-bypass-translator (7,412) | ⚠️ 疑重复 + 年份壳风险，P2 再议 |
| hood-slang-dictionary | 需新建 | — | — | **hood-slang-translator（近义同名，4,471）** | ⚠️ 疑重复：同义，勿双建 |
| tiktok-slang-translator | 需新建 | — | — | 全库无 tiktok slug | 真新建（query 数据里 tiktok 无命中，收益存疑） |

---

## 汇总

- **目标 slug 共 21 个**
- **已存在（真功能页，promptTemplate ✅ + desc ≥ 2000）：2 个**
  - `quenya-translator`（PT 3,253 / desc 7,438）
  - `cybertronian-translator`（PT 2,765 / desc 4,446）
- **需新建：19 个**，其中再细分：
  - **建议真新建（有差异化 + 有 query 支撑）：9 个**
    - 100 times：translate-200-times、translate-500-times、translate-1000-times-emoji、google-translate-50-times、translate-100-times-reverse（5 个，但后 3 个 query 量极小）
    - Gaster：gaster-speak-translator、wingdings-to-gaster、gaster-language-dictionary（3 个）
    - Sindarin：sindarin-dictionary（1 个）
    - Khuzdul：khuzdul-dictionary（1 个）
    - Flower：hanakotoba-translator（1 个）
    - Roblox：tiktok-slang-translator（1 个）
  - **⚠️ 疑重复 / 同义，建议先核实再决定，倾向不建：8 个**
    - `undertale-wd-gaster-alphabet` ≈ 存量 `w-d-gaster-alphabet-translator`
    - `tengwar-translator` ≈ 存量 `english-tengwar-translator` / `tengwar-transcriber-translator`
    - `transformers-cybertronian-language` ≈ 存量 `cybertronian-translator`
    - `dwarven-khuzdul-translator` ≈ 存量 `khuzdul-translator`
    - `flower-language-translator` ≈ 存量 `flower-translator`
    - `hood-slang-dictionary` ≈ 存量 `hood-slang-translator`
    - `roblox-bypass-2026` ≈ 存量 2 个 roblox-bypass 页（且带年份壳）
    - （另 `translate-100-times-reverse` 亦偏弱）

---

## 结论

### 1) 哪些集群「内容已完备」——只需随 sitemap 批量收录
- **Cybertronian 集群**：`cybertronian-translator` 已存在且 promptTemplate/description 完备，另有 `cybertronian-glyphics-translator` 存量。**该集群英文承接页其实已经有了**，PLAN 里「无承接页」的假设与现场不符——+978 点击的主力 query（`cybertronian language translator` 356、`cybertronian translator` 106）现有页面即可承接。建议：**不再新建 `transformers-cybertronian-language`**，改为优化现有页 title/description 与内链。
- **Sindarin/Elvish 集群**：`quenya-translator` 已存在完备，且存量已有 `elvish-sindarin-translator` / `sindarin-elvish-translator` / `tengwar-*` 共 6 个相关页。**tengwar 词根已被两个存量页覆盖**，`tengwar-translator` 属重复。建议：**只新建 `sindarin-dictionary`**（词典型差异化成立），其余靠现有页 + sitemap。
- 这两个「已存在」页**已在 sitemap 内**（5,285 条 URL 已含），无需任何动作即可被收录。

### 2) 哪些「真要新建」——需写 promptTemplate + 长 description
按性价比排序（结合 `gsc_queries_cmp.json` 实测点击）：
1. **Gaster 集群**（日语 +1,663，是本批最大且 SERP 弱 AI Overview）：`gaster-speak-translator`、`wingdings-to-gaster`、`gaster-language-dictionary`。存量 `undertale-gaster-translator` + `w-d-gaster-alphabet-translator` 可作 promptTemplate 复用底稿。
2. **100 times 集群**：`translate-1000-times-emoji` 最有价值（1000 times 系 query 合计约 1,100 点击，现有 4 页在承接）；`translate-200-times` 次之（~46）；`translate-500-times`/`google-translate-50-times`/`translate-100-times-reverse` 实测 query 均 <30 点击，**建议降级或合并**，避免为凑数写 5 个薄页。
3. **词典型 3 页**：`sindarin-dictionary`、`khuzdul-dictionary`、`hanakotoba-translator`——差异化明确（词典/日语花言葉），但内容工作量大，需真写长 description。
4. **`tiktok-slang-translator`**：query 数据中 tiktok 零命中，收益存疑，建议实测 SERP 后再定。

### 3) 给 supervisor 的关键提醒
- **「已存在」只有 2/21**，但**「需新建」的 19 个里有 8 个是与存量高度同义/同名的重复候选**。若不先做去重核实就开建，会直接产出 SEO 空壳与关键词自食（cannibalization），违背「不做 SEO 壳」的红线。
- PLAN P1-内3 表格中「无承接页」（Cybertronian / Flower）与「已有 4 页」（100 times）等表述**与现场存量不完全一致**：Cybertronian 与 Flower 都已有同义存量页，应先核对是否同一功能页的改名/别名，再决定新建与否。
- 存量 657 页**全部含 promptTemplate、98% description ≥ 4000 字符**，质量基线很高；任何新建页必须达到同等 promptTemplate 深度才算「真功能页」。
