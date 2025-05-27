# 动态 Translator 数据配置指南

## 概述

这个项目现在支持从 NocoDB API 动态获取 translator 数据。在构建时，系统会从 API 拉取最新数据并生成静态 JSON 文件，这样既保持了性能优势，又实现了数据的动态更新。

## 工作原理

1. **构建时获取**: 在 `npm run build` 时，`prebuild` 脚本会自动运行 `scripts/fetch-translators.js`
2. **数据转换**: 脚本从 NocoDB API 获取数据，转换格式后保存到 `data/translators-setting.json`
3. **降级机制**: 如果 API 不可用，使用现有的静态数据继续构建
4. **缓存支持**: 构建过程中会创建备份，失败时自动恢复

## 环境变量配置

创建 `.env.local` 文件（或在 Vercel 等部署平台配置环境变量）：

```bash
# NocoDB API 配置
NOCODB_API_BASE=https://app.nocodb.com/api/v2
NOCODB_TOKEN=your_nocodb_token_here
TRANSLATORS_TABLE_ID=your_table_id_here  
TRANSLATORS_VIEW_ID=your_view_id_here

# 可选：跳过数据获取（用于本地开发）
SKIP_TRANSLATOR_FETCH=false
```

## 可用的 npm 脚本

```bash
# 正常构建（会自动获取最新数据）
npm run build

# 跳过数据获取的构建（使用现有数据）
npm run build-skip-fetch

# 手动更新 translator 数据
npm run update-translators

# 本地开发（不会触发数据获取）
npm run dev
```

## NocoDB 数据结构要求

API 返回的数据应包含以下字段：

```json
{
  "list": [
    {
      "pg_id": 180,
      "slug": "translator-id",
      "name": "Translator Name", 
      "shortdescription": "Short description",
      "description": "Detailed description",
      "prompttemplate": "The prompt template..."
    }
  ]
}
```

## 本地开发设置

1. **安装依赖**:
   ```bash
   npm install
   ```

2. **配置环境变量**:
   - 复制 `env.example` 到 `.env.local`
   - 填写你的 NocoDB API 配置

3. **测试数据获取**:
   ```bash
   npm run update-translators
   ```

4. **启动开发服务器**:
   ```bash
   npm run dev
   ```

## 部署配置 (Vercel)

1. 在 Vercel 项目设置中添加环境变量：
   - `NOCODB_API_BASE`
   - `NOCODB_TOKEN` 
   - `TRANSLATORS_TABLE_ID`
   - `TRANSLATORS_VIEW_ID`

2. 部署时会自动执行数据获取和构建

## 错误处理

- **API 不可用**: 自动使用现有静态数据，不会中断构建
- **数据格式错误**: 验证失败时恢复备份数据
- **网络问题**: 在 CI/CD 环境中忽略错误，继续构建

## 数据文件结构

更新后的 `data/translators-setting.json` 包含元数据：

```json
{
  "translators": [...],
  "metadata": {
    "lastUpdated": "2024-01-01T00:00:00.000Z",
    "source": "nocodb-api",
    "version": "1.0", 
    "totalCount": 25
  }
}
```

## 故障排除

### 构建时数据获取失败
检查环境变量配置和网络连接，系统会自动降级到静态数据。

### 本地开发时想跳过 API 调用
设置 `SKIP_TRANSLATOR_FETCH=true` 环境变量。

### 手动强制更新数据
运行 `npm run update-translators`。

## 优势

- ✅ **性能优化**: 构建时获取，运行时无 API 调用
- ✅ **可靠性**: 多层降级机制，确保构建成功
- ✅ **灵活性**: 支持动态数据源和静态备份
- ✅ **开发友好**: 本地开发可选择跳过 API 调用
- ✅ **资源节省**: 避免运行时重复 API 请求 