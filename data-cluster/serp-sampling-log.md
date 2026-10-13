# SERP 抽样反哺记录（B3-P0a）

> 方法：共享 Chrome + `serp-snapshot "<query>&gl=X&hl=Y"` → `serp-parse`。
> ⚠️ 风控提示：共享 Chrome 的 Google 查询已接近阈值（出现过 sorry/captcha 页）。
> **pi 做本地化时默认凭 LLM+术语表，只对拿不准的、且每次间隔查询、查完记录，勿批量刷。**

## 抽样 1：anime-language-japanese → ja（日本/日语）
- query: `アニメ言語翻訳ツール` gl=jp hl=ja
- HTML: /tmp/opencode/serp/アニメ言語翻訳ツール_gl_jp_hl_ja.html

### SERP 实况
- **AI Overview：有**，占主导——推荐 DeepL / ChatGPT / Claude / オタク用語専門辞書，明确说「一般翻訳機は直訳、アニメ特有のニュアンスは生成AIが最も自然に翻訳」
- **top5 全是沉浸式视频字幕翻译**：immersivetranslate(Anix)、heygen(175言語動画翻訳)、jotme(アニメ英語翻訳6ツール)、DeepL×2
- **无一是文本 anime 风格翻译器**——`anime-language-japanese-translator` 的差异化空档

### 当地写法期望（反哺 anime ja 的 name/description）
1. **语气**：日语偏正式（です/ます调），不像英语那么口语化/挑衅
2. **关键词**：オタク用語、ポップカルチャー、キャラクター風、自然に翻訳・解説
3. **卖点**：强调「一般翻訳機が直訳しがちなアニメ特有のニュアンス」を自然に翻訳する、AI 驱动
4. **CTA 长度**：title ~25-35 字符（日文），description 2-3 句、敬语
5. **避坑**：别用英语那种「Google doesn't support X — we do」的挑衅式（日本 SERP 不吃这套）；强调「ニュアンスを汲み取る」「キャラ風に」

### 反哺动作
- anime 的 ja.json：title/description 用日语敬语 + 强调「アニメ特有ニュアンス」「オタク用語/キャラ風」，避免直译英语的挑衅句式
- 体现「テキストベースでアニメ風に翻訳」 vs 竞品的「動画字幕」差异

## 后续抽样待做（控制频率，别刷）
- hangul→ko、prussian/high-gothic→de、cybertronian→de 各 1 个（题材语言）
- 每查一个，等几分钟再查下一个；查完记录到本文件
