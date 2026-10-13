# B3-P0a 首批 小语种 SERP 抽检报告

> 方法：searxng（不碰 Google 风控）调研当地 SERP + url2md bulk 抓竞品页写法，重点 arabic-numbers es/pt、hokkien zh-tw。
> 接口：searxng-search / url2md-fetch（bulk `/fetch-batch` 8.97s/6条）。

## 抽检 1：arabic-numbers es — ✅ 基本对齐，有 1 个加强点

**西语用户真实搜法**（searxng `convertir números a árabes`）：
- top 结果大量是 **罗马数字转换器**（`números romanos`、`ARABE & ROMANO` 并列的 Excel 函数教程、calcuworld/porcentaje.net 双向转换器）
- **关键发现**：西语里「阿拉伯数字」常和罗马数字混淆，用户用 **`arábigos`**（如 calcuworld 的 "números arábigos"）来精确指代，而非 `árabes`

**我们的文案**：
- es 用了 `Números Árabes Orientales`（加 orientales 区分方向）✅ 且 **已含 `arábigo` 变体**（grep 命中）
- ✅ 命中当地长尾 + 区分了罗马数字混淆

**加强点（可选）**：竞品 calcuworld 是「罗马↔阿拉伯**双向**转换器」，用户有双向需求。我们 description 若强调「也支持反向（阿拉伯数字→西方数字）」可接更多长尾。

## 抽检 2：arabic-numbers pt — ⚠️ 1 个遗漏

**葡语用户搜法**：`Números árabes para números cantoneses`、`Roman Numeral Vs Arab Numerals`，同样混淆罗马/粤语数字。

**我们的文案**：`Números Árabes Orientais` ✅ 地道
- **⚠️ 遗漏**：pt 版 **没有 `arábigo` 变体**（es 有、pt 无）。巴西用户若搜 `converter número arábigo` 我们接不住。
- **建议**：pt 的 name/description 补 `arábigo` 关键词（如 description 首段加 "também conhecido como algarismos arábigos"）。

## 抽检 3：hokkien zh-tw — ✅ 关键词定位精准命中

**台湾用户搜法**（searxng `閩南語 翻譯`）：
- textpixie「台灣閩南語翻譯到粵語」、TikTok「閩南語翻譯搞笑」、hokkienese.com——全强相关
- 用户搜「閩南語」为主，「台語」次之

**我们的文案**：
- name `台語（閩南語）翻譯器` **双关键词都覆盖** ✅
- shortDescription 打「Google 翻譯和 DeepL 都不支援台語/閩南語，我們支援」——精准对标 supervisor 的差异化判断（Google 不支持 = 机会）
- 台罗拼音 + 台湾场景（士林夜市/菜市场）✅ 地道

**竞品确认**：textpixie 是专门做台灣閩南語翻譯的强竞品，说明该需求真实存在、我们的差异化（声调/亲属称谓/小吃用语）有空间。

## 综合结论

| 语种 | 对齐度 | 行动 |
|---|---|---|
| arabic-numbers es | ✅ 好 | 可选：强调双向转换 |
| arabic-numbers pt | ⚠️ 缺 arábigo | **补 arábigo 关键词** |
| hokkien zh-tw | ✅ 精准 | 无需改 |

**小语种本地化的价值验证**：当地 SERP 显示用户对 hokkien/arabic-numbers 的需求真实且用词特殊（台語/閩南語、arábigos），我们的精翻文案接得住这些长尾。SERP 抽检确实能发现纯翻译发现不了的关键词错位（pt 的 arábigo）。
