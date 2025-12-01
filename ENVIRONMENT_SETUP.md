# 环境配置说明

## ✅ 硬编码移除完成

我们已经成功移除了所有硬编码配置，现在系统**完全依赖环境变量**。

## 🔧 必需的环境变量

在 `.env.local` 文件中必须配置以下变量：

```bash
# NocoDB API 配置（用于构建时获取translator数据）
NOCODB_API_BASE=https://app.nocodb.com/api/v2
NOCODB_TOKEN=7ZI_FivfNL_zfMlMnx5sPEizYmRTJerIqPaMSzfD
TRANSLATORS_TABLE_ID=mo841z6i98lde88
TRANSLATORS_VIEW_ID=vwbfe7q0umbgmr3c

# 构建配置
SKIP_TRANSLATOR_FETCH=false

# Google Analytics（客户端使用）
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX

# ads.txt（服务端使用）
ADS_TXT_CONTENT="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0"
```

## 🚨 如果缺少环境变量

系统会显示清晰的错误提示：

```bash
❌ Missing required environment variables: NOCODB_API_BASE, NOCODB_TOKEN, TRANSLATORS_TABLE_ID, TRANSLATORS_VIEW_ID. Please check your .env.local file.
```

## 📦 依赖添加

为了支持环境变量加载，我们添加了 `dotenv` 依赖：

```bash
npm install dotenv
```

## 🔄 环境变量加载顺序

1. **优先**: `.env.local` 文件（本地开发）
2. **备用**: `.env` 文件（通用配置）
3. **系统**: 系统环境变量（部署环境）

## 🚀 部署配置

### Vercel 部署

在 Vercel 项目设置中添加环境变量：

```
NOCODB_API_BASE=https://app.nocodb.com/api/v2
NOCODB_TOKEN=7ZI_FivfNL_zfMlMnx5sPEizYmRTJerIqPaMSzfD
TRANSLATORS_TABLE_ID=mo841z6i98lde88
TRANSLATORS_VIEW_ID=vwbfe7q0umbgmr3c
SKIP_TRANSLATOR_FETCH=false
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
ADS_TXT_CONTENT="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0"
```

### 其他平台

确保在部署平台的环境变量配置中添加相同的配置。

## 🧪 测试配置

### 验证环境变量加载

```bash
# 正常模式（会验证环境变量）
npm run update-translators

# 跳过模式（用于测试）
SKIP_TRANSLATOR_FETCH=true npm run update-translators
```

### 验证构建过程

```bash
# 跳过API调用的构建
SKIP_TRANSLATOR_FETCH=true npm run build

# 完整构建（包含API调用）
npm run build
```

## 🔒 安全性提升

1. **无硬编码**: 敏感信息不再存在于代码中
2. **灵活配置**: 不同环境可以使用不同配置
3. **版本控制安全**: `.env.local` 文件不会被提交到 Git

## 💡 开发建议

1. **本地开发**: 使用 `.env.local` 文件
2. **团队协作**: 提供 `env.example` 文件作为模板
3. **部署前测试**: 确保所有环境变量都已正确配置
4. **错误排查**: 查看详细的错误信息来定位配置问题

## 🎯 验证清单

- [ ] `.env.local` 文件存在并包含所有必需变量
- [ ] `dotenv` 包已安装
- [ ] 本地测试通过 `SKIP_TRANSLATOR_FETCH=true npm run build`
- [ ] Vercel 环境变量已配置
- [ ] 部署测试成功 
