# Cloudflare D1 数据库集成

## 架构说明

```
用户浏览器 → Next.js 应用 → Cloudflare Worker API → D1 数据库
```

## 已部署资源

- **D1 数据库**: `translator-max-db`
  - Database ID: `24477546-5432-4092-a6a5-e02c7d456720`
  - 区域: WNAM (西北美)

- **Cloudflare Worker**: `translator-api`
  - URL: https://translator-api.tangchijin.workers.dev
  - 代码位置: `./cloudflare-worker/translator-api/`

## API 端点

### 1. 提交评论
```bash
POST https://translator-api.tangchijin.workers.dev/api/reply
Content-Type: application/json

{
  "email": "user@example.com",
  "reply_content": "评论内容",
  "from_url": "https://example.com/page"
}
```

### 2. 提交功能请求
```bash
POST https://translator-api.tangchijin.workers.dev/api/feature-requests
Content-Type: application/json

{
  "name": "用户名",
  "email": "user@example.com",
  "featureRequest": "功能描述",
  "useCase": "使用场景（可选）"
}
```

### 3. 查询评论（管理员）
```bash
GET https://translator-api.tangchijin.workers.dev/api/comments
```

### 4. 查询功能请求（管理员）
```bash
GET https://translator-api.tangchijin.workers.dev/api/feature-requests
```

### 5. 健康检查
```bash
GET https://translator-api.tangchijin.workers.dev/health
```

## 数据库表结构

### comments 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| email | TEXT | 用户邮箱 |
| content | TEXT | 评论内容 |
| from_url | TEXT | 来源页面 |
| created_at | DATETIME | 创建时间 |
| status | TEXT | 状态（pending/approved/rejected） |

### feature_requests 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| name | TEXT | 用户名 |
| email | TEXT | 用户邮箱 |
| feature_request | TEXT | 功能请求内容 |
| use_case | TEXT | 使用场景 |
| created_at | DATETIME | 创建时间 |
| status | TEXT | 状态（pending） |

## 本地开发

### 启动 Worker 开发服务器
```bash
cd cloudflare-worker/translator-api
npm run dev
```

访问: http://localhost:8787

### 部署 Worker
```bash
cd cloudflare-worker/translator-api
npm run deploy
```

### 查询数据库
```bash
# 远程数据库
npx wrangler d1 execute translator-max-db --remote --command "SELECT * FROM comments"

# 本地数据库
npx wrangler d1 execute translator-max-db --command "SELECT * FROM comments"
```

## 安全建议

1. **添加 Rate Limiting**: 已在 Next.js 端实现，建议在 Worker 端也添加
2. **CORS 限制**: 当前设置为 `*`，建议改为你的域名
3. **API Key**: 对于管理员接口，建议添加认证
4. **数据验证**: 已实现基本验证，可根据需要增强

## 成本

Cloudflare D1 免费额度：
- 5GB 存储
- 每天 500 万次读取
- 每天 10 万次写入

Worker 免费额度：
- 每天 10 万次请求
- 10ms CPU 时间/请求

对于中小型项目完全免费。

## 故障排查

### Worker 部署失败
```bash
cd cloudflare-worker/translator-api
npm run deploy
```

### 数据库连接失败
检查 `wrangler.jsonc` 中的 `database_id` 是否正确。

### 查看 Worker 日志
```bash
cd cloudflare-worker/translator-api
npx wrangler tail
```
