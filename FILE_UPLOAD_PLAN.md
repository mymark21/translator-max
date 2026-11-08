# 文件上传功能迁移策划

分支：`plan/file-upload`
日期：2026-11-08
参照项目：`/Users/terry/Desktop/mycode/quizgpt`

---

## 1. 结论先行

**迁移难度：低（约 1~2 个工作日）**，因为 quizgpt 的"文件上传"**根本不是服务端上传**——没有上传接口、没有对象存储、没有 multipart 路由。它是**纯浏览器端解析**：

```
用户选文件 → File API 读取 → 文本提取（txt/md 直接读，PDF 用 pdfjs-dist）→ 拼进输入框 → 走原有翻译接口
```

这意味着 translator-max 不需要新增 API route、不需要改后端、不需要处理文件存储与清理，也**天然没有上传安全面**（文件字节从未离开浏览器）。UI 上也只需加一个按钮，不触动现有布局。

---

## 2. quizgpt 的实现拆解

| 文件 | 职责 | 关键约束 |
|---|---|---|
| `src/components/home/fileInput.ts`（约 60 行） | 纯文本文件识别与读取 | 允许 `.txt` / `.md` / 任意 `text/*` MIME / 无扩展名；空内容抛 `empty_file` |
| `src/components/home/pdfInput.ts`（约 120 行） | PDF 文本提取 | `MAX_PDF_BYTES = 10MB`、`MAX_PDF_PAGES = 100`；**无 OCR**，纯图片 PDF 报 `no_extractable_text`；加密报 `encrypted_pdf`；错误码交给 UI 映射 i18n |
| `GeneratorInputPanel.tsx` | UI 接线 | 文件选择、拖拽、剪贴板粘贴文件、多来源 chip 列表、来源编辑弹窗 |

技术要点：

- **PDF 引擎动态导入**：`await import('pdfjs-dist')`，主 bundle 不含 PDF 引擎。
- **worker 资源**：`public/pdf.worker.min.mjs`，`GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'`。
- **只保留提取出的文本**，原始 PDF 字节不保留、不上传。
- 无需新增依赖以外的基础设施。

---

## 3. translator-max 的接入点

| 关注点 | 现状 | 接入方式 |
|---|---|---|
| 输入 UI | `components/TranslationArea.tsx`（730 行），单个 `textarea#inputText` | 在输入区标题栏 `p-4 lg:py-2.5 border-b` 那行右侧加"上传文件"按钮；或用右下角清空按钮旁边的位置 |
| 字符上限 | `MAX_CHARS_BY_TIER`：guest/verified **3000**、pro **6000** | 提取后按上限截断，并在界面上明确提示"已截断"，复用现有计数条 |
| 翻译接口 | `POST /api/translate`，入参是纯文本 | **零改动** |
| 配额 | 按字符计费 + Turnstile + 小时/月度额度 | 剪贴/粘贴一样走现有校验，无需改逻辑 |
| 持久化 | `localStorage['translatorMax:input:'+id]` | 自动生效，无需改 |
| i18n | `data/ui-locales.json`（en/es/fr/de/zh-tw/it/pt/ja/ko），`t()` 取键 | 新增 `translationArea.upload.*` 键，先落 en，其余 8 语言可后补 |
| 样式 | Tailwind 3 | 按钮沿用现有 `rounded-lg border text-sm` 风格，不引入新组件库 |
| 构建 | Next 16 + webpack；`scripts/copy-standalone-assets.js` | 需确认 standalone 产物包含 `public/pdf.worker.min.mjs` |

---

## 4. 迁移要动的具体清单

### 直接复用（几乎零改动）

- `fileInput.ts` → `lib/fileInput.ts`（纯 TS，无框架依赖）
- `pdfInput.ts` → `lib/pdfInput.ts`（纯 TS，无框架依赖）

### 必须处理的新增项

1. **安装依赖**：`npm i pdfjs-dist`（quizgpt 用 `^4.10.38`，translator-max 是 Next 16 / React 19，需确认版本兼容；建议先装 `^4.x` 最新再验证）。
2. **worker 资源**：把 `pdf.worker.min.mjs` 放进 `public/`，并确认 `scripts/copy-standalone-assets.js` 覆盖它（standalone 部署只拷必要文件）。
3. **UI 按钮 + 隐藏 `<input type="file">`**：`accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"`。
4. **错误提示**：把 `oversized_pdf / encrypted_pdf / too_many_pages / empty_pdf / no_extractable_text / empty_file` 映射成 i18n 文案，显示在输入区下方（复用现有红色提示位）。
5. **截断策略**：文件文本 > `MAX_CHARS` 时截断并提示。现有 `lib/truncationNotice.ts` 是给**输出**截断用的，不要混用；上传侧需要单独文案。

### 建议的交互（保持 UI 变化最小）

- 上传 = **替换**当前输入（不是追加），符合翻译器的单一输入语义。
- 不做 quizgpt 那套多来源 chip 列表——那是闪卡生成器的多材料场景，翻译器不需要，硬搬反而增加复杂度。
- 支持拖拽到 textarea 作为加分项，可选。

---

## 5. 任务卡拆分

| ID | 目标 | 文件白名单 | 验收 |
|---|---|---|---|
| T-01 | 迁移两个提取模块，补类型与注释 | `lib/fileInput.ts`、`lib/pdfInput.ts` | `npx tsc --noEmit` 通过；导出签名与 quizgpt 一致 |
| T-02 | 装依赖 + worker 资源 + 构建脚本确认 | `package.json`、`package-lock.json`、`public/pdf.worker.min.mjs`、`scripts/copy-standalone-assets.js` | `npm run build` 通过；产物中存在 worker 文件 |
| T-03 | 输入区加"上传文件"按钮与隐藏 input，接入提取逻辑 | `components/TranslationArea.tsx` | 选 txt/md/pdf 后文本进入 textarea；超限截断有提示；加密/扫描件 PDF 报错不崩溃 |
| T-04 | 错误与提示 i18n | `data/ui-locales.json` | en 完整；其余语言缺键时回落 en 不报错 |
| T-05 | 端到端验证 | 无（只读） | 普通 txt、超长 txt、正常 PDF、100+ 页 PDF、扫描件 PDF、加密 PDF 六种用例 |

依赖顺序：T-01 → T-02 → T-03 → T-04 → T-05。

---

## 6. 风险与待定决策

| 项 | 风险 | 建议 |
|---|---|---|
| pdfjs-dist 与 Next 16 / React 19 | 中等：worker 加载方式在 webpack 下可能报错 | 先用最小 demo 验证，再动主 UI |
| standalone 部署 | 中：`public/` 资源可能没被拷全 | T-02 显式验证构建产物 |
| 3000 字符上限 | 高：一份 PDF 动辄上万字，截断体验差 | 明确提示"已截断至 N 字"；后续可考虑 Pro 分块翻译，但**不在本次范围** |
| 多语言 | 低：其他 8 语言缺键 | 回落 en，后补 |
| 扫描件 PDF | 低：无 OCR | 直接报错说明，不做 OCR |
| 图片文件 | 无 | 本期不支持（quizgpt 也不支持） |

---

## 7. 明确不做的范围

- 不做服务端上传/对象存储
- 不做 OCR
- 不做多来源 chip 列表与来源编辑弹窗
- 不改翻译 API、配额、计费逻辑
