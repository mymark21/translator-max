# Translator Max 模块化本地化文件结构迁移计划 v1

## 项目概述

将当前的单体 `translators-setting.json` 文件（6.1MB，657个翻译器）迁移到模块化的文件结构，每个翻译器和语言都有独立文件，实现严格的404控制（不存在的本地化路径返回404，不回退到英文）。

## 核心需求

1. **模块化文件结构** - 每个翻译器和语言独立管理，避免文件无限增长
2. **严格访问控制** - 非存在的本地化路径返回404，不回退到英文
3. **向前兼容** - 未本地化的翻译器保持原有路径可访问
4. **性能优化** - 按需加载，细粒度缓存
5. **试点迁移** - 先迁移2个翻译器验证方案，其他保持原结构
6. **数据增强** - 添加元数据、优化结构、清理内容

## 当前问题

- **文件大小**：`translators-setting.json` 达到 6.1MB
- **翻译器数量**：657个翻译器，每个平均5种语言版本
- **维护困难**：每次编辑需要处理6.1MB的大文件
- **合并冲突**：多人开发时容易产生大文件冲突
- **加载性能**：需要加载整个文件才能获取单个翻译器

## 目标文件结构

```
data/
├── ui-locales/                # 通用UI文案（按钮，通用文案等）（小文件，集中管理）
│   ├── en.json               # 英文UI文案
│   ├── es.json               # 西班牙文UI文案
│   ├── zh-tw.json            # 繁体中文UI文案
│   ├── de.json               # 德文UI文案
│   └── fr.json               # 法文UI文案
├── translators/
│   ├── index.json            # 所有翻译器的索引
│   └── {translator-id}/      # 每个翻译器独立目录
│       ├── en.json          # 英文版（包含完整数据）
│       ├── es.json          # 西班牙文版（只包含覆盖的字段）
│       ├── zh-tw.json       # 繁体中文版
│       ├── de.json          # 德文版
│       └── fr.json          # 法文版
└── translator-registry.json   # 记录哪些翻译器支持哪些语言
```

## 文件内容示例

### en.json (完整数据)
```json
{
  "id": "khuzdul-translator",
  "name": "Khuzdul Translator",
  "shortDescription": "Translate text to Khuzdul...",
  "description": "# Khuzdul Translator\n\nLong markdown content...",
  "promptTemplate": "...",
  "category": "fictional-language",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-15T12:30:00Z"
}
```

### es.json (部分覆盖)
```json
{
  "name": "Traductor Khuzdul",
  "shortDescription": "Traduce texto a Khuzdul...",
  "description": "# Traductor Khuzdul\n\nContenido largo en markdown..."
}
```

## 数据加载策略

### 流式读取避免全文件加载
使用 Node.js 或 Python 流式解析 `translators-setting.json`：

```javascript
// 使用 stream-json 避免全文件加载
async function getTranslatorFromOldFile(id) {
  return new Promise((resolve, reject) => {
    let found = false;
    pipeline(
      fs.createReadStream('data/translators-setting.json'),
      parser(),
      streamValues(),
      async function(data) {
        if (data.key === 'translators' && Array.isArray(data.value)) {
          const translator = data.value.find(t => t.id === id);
          if (translator) {
            found = true;
            resolve(translator);
          }
        }
      },
      err => {
        if (err) reject(err);
        else if (!found) resolve(null);
      }
    );
  });
}
```

### 文件合并逻辑
- 加载 `{id}/en.json` 作为基础
- 如果请求其他语言，加载对应语言文件并合并
- 缺失字段回退到英文版本

## 实施步骤

### 第一阶段：试点数据迁移脚本开发（2天）

#### 1.1 创建试点迁移脚本 (`scripts/migrate-pilot-translators.js`)
- 只迁移指定的2个翻译器（`khuzdul-translator` 和 `google-translated-100-times-translator`）
- **流式读取策略**：
  - 使用 stream-json 库，只读取需要的翻译器
  - 避免加载6.1MB全文件到内存
- **分离两类数据**：
  1. 通用UI文案 → `data/ui-locales/*.json` (从现有 locales/translator/ 迁移)
  2. 翻译器数据 → `data/translators/{id}/{locale}.json`
- **数据增强**：
  - 添加创建时间、更新时间元数据
  - 推断并添加分类字段
  - 清理和优化内容格式

#### 1.2 创建验证脚本 (`scripts/validate-pilot-migration.js`)
- 验证试点迁移文件完整性
- 检查JSON格式正确性
- 对比原始数据确保无丢失

#### 1.3 创建混合缓存实现 (`lib/translator-cache.ts`)
- **内存缓存**：最近访问的数据，快速响应
- **文件系统缓存**：持久化存储，重启后恢复
- LRU策略管理内存缓存
- TTL过期机制（5分钟）

### 第二阶段：更新数据加载机制（1-2天）

#### 2.1 创建新的混合API层 (`lib/translators-api.ts`)
- **双层数据加载**：
  1. UI文案：从 `data/ui-locales/` 加载（全局缓存）
  2. 翻译器数据：
     - 试点翻译器：从 `data/translators/{id}/{locale}.json` 加载
     - 其他翻译器：使用流式读取从 `translators-setting.json` 加载
- **数据合并策略**：使用 `Object.assign` 进行浅合并
- 严格的本地化支持检查
- 返回null触发404（不回退）

#### 2.2 简化现有逻辑
- 更新 `lib/translatorContent.ts` - 支持双模式数据源
- 更新 `lib/translatorLocales.ts` - 合并新旧注册表数据

### 第三阶段：实现严格的访问控制（1-2天）

#### 3.1 更新页面渲染逻辑
- 修改 `app/translator/page-helpers.tsx` 中的 `renderTranslatorPage`
- 当翻译器或本地化不存在时直接调用 `notFound()`

#### 3.2 更新静态路径生成
- 修改 `getLocalizedStaticParams` 从新注册表读取
- 只生成已存在的本地化路径

#### 3.3 更新语言切换器
- 修改 `TranslatorLocaleSwitcher` 只显示可用语言
- 基于实际文件存在性而非配置

### 第四阶段：缓存优化（1天）

#### 4.1 完善缓存层
- 实现细粒度缓存策略
- 缓存失效和更新机制

#### 4.2 构建优化
- 更新 `next.config.js` 优化静态生成
- 并行处理多个文件

### 第五阶段：构建部署更新（0.5天）

#### 5.1 更新构建流程
- 修改 `package.json` 添加试点迁移脚本
- 集成到预构建步骤（可选执行）

#### 5.2 环境变量配置
```bash
# 新增环境变量
PILOT_TRANSLATORS=khuzdul-translator,google-translated-100-times-translator
ENABLE_PILOT_MODE=true
CACHE_TTL=300000
ENABLE_FILE_CACHE=true
```

## 关键文件修改清单

### 需要修改的现有文件：
1. `/lib/translatorContent.ts` - 简化本地化逻辑
2. `/lib/translatorLocales.ts` - 更新配置加载
3. `/app/translator/page-helpers.tsx` - 实现严格404
4. `/app/translator/[[...slug]]/page.tsx` - 更新数据加载
5. `/components/translator/TranslatorLocaleSwitcher.tsx` - 动态显示可用语言
6. `/scripts/generate-sitemap.js` - 适配新文件结构
7. `/package.json` - 添加新脚本
8. `/next.config.js` - 更新构建配置

### 需要创建的新文件：
1. `/scripts/migrate-pilot-translators.js` - 试点迁移脚本（支持流式读取）
2. `/scripts/validate-pilot-migration.js` - 试点验证脚本
3. `/lib/translators-api.ts` - 双层数据加载API
4. `/lib/translator-cache.ts` - 混合缓存实现
5. `/lib/uiI18n.ts` - UI文案加载器
6. `/data/ui-locales/` - 通用UI文案目录
   - `en.json`, `es.json`, `zh-tw.json`, `de.json`, `fr.json`
7. `/data/translators/index.json` - 试点翻译器索引
8. `/data/translator-registry.json` - 合并注册表
9. `/data/translators/{khuzdul-translator}/` - 试点翻译器目录
10. `/data/translators/{google-translated-100-times-translator}/` - 试点翻译器目录

## 迁移策略

### 数据备份
```bash
# 执行前备份
cp data/translators-setting.json data/translators-setting.json.backup
```

### 分阶段实施
1. **试点阶段**：先实现2个翻译器的迁移和验证
2. **验证阶段**：充分测试试点功能，确保稳定
3. **扩展阶段**：根据试点结果，逐步迁移更多翻译器（每批10个）
4. **完成阶段**：最终迁移所有翻译器，移除旧系统

### 回滚方案
- 保留原始 `translators-setting.json` 作为备份
- 实现功能开关 `ENABLE_PILOT_MODE` 快速切换
- 双模式API确保非试点翻译器不受影响

## 试点验证清单

- [ ] 试点翻译器的新路径可访问
- [ ] 试点翻译器的本地化版本正确显示
- [ ] 非试点翻译器路径保持不变
- [ ] 404行为正确（非存在本地化返回404）
- [ ] 缓存机制正常工作
- [ ] 性能测试通过

## 时间估算

### 试点阶段（前2个翻译器）
- 第一阶段（试点脚本开发）：2天
- 第二阶段（混合API更新）：1-2天
- 第三阶段（访问控制）：1-2天
- 第四阶段（缓存优化）：1天
- 第五阶段（构建部署）：0.5天
- 测试和验证：1-2天

**试点总计：约6.5-8.5天**

### 后续扩展阶段
每个批次迁移10个翻译器预计需要：
- 数据迁移：0.5天
- 验证测试：0.5天
- **每批次：约1天**

### 完整迁移（657个翻译器）
- 试点阶段：6.5-8.5天
- 扩展阶段：约66天（66个批次）
- 总计：**约72.5-74.5天（约14-15周）**

## 预期效果

1. **文件大小优化**：
   - 从单个6.1MB文件降至平均几KB的小文件
   - 只加载需要的数据，大幅减少内存占用

2. **开发体验提升**：
   - 文件更小，编辑更便捷
   - 避免大文件合并冲突
   - 支持并行开发不同翻译器

3. **性能优化**：
   - 按需加载，响应更快
   - 缓存机制减少重复读取
   - 流式读取避免全文件加载

4. **可维护性增强**：
   - 模块化结构便于管理
   - 支持增量更新
   - 更容易添加新翻译器和语言

## 技术亮点

- **流式JSON解析**：避免加载6.1MB到内存
- **双模式API**：新旧系统平滑过渡
- **混合缓存策略**：内存+文件系统，兼顾性能和持久性
- **严格访问控制**：404而非回退，确保路径准确性
- **试点迁移模式**：风险可控，逐步验证

这个计划解决了当前单体文件带来的所有问题，通过渐进式迁移策略确保系统稳定性和可扩展性。