# Cloudflare D1 数据库集成

## 架构说明

```
用户浏览器 → Next.js 应用 → Cloudflare Worker API → D1 数据库
                ↓
         Turnstile 验证码
```

## 已部署资源

- **D1 数据库**: `translator-max-db`
  - Database ID: `24477546-5432-4092-a6a5-e02c7d456720`
  - 区域: WNAM (西北美)

- **Cloudflare Worker**: `translator-api`
  - URL: https://translator-api.tangchijin.workers.dev
  - 代码位置: `./cloudflare-worker/translator-api/`

- **Turnstile 验证码**:
  - Site Key: `0x4AAAAAACnm_95df6DsJTFP`
  - Secret Key: `0x4AAAAAACnm_y9558pnyl9BhpqAJnSQGSY` (保密)

## 防滥用机制

### ✅ 已启用

1. **Cloudflare Turnstile 验证码**
   - 每次提交需要通过人机验证
   - 免费、无侵入式用户体验
   - 服务端验证，无法绕过

2. **客户端 Rate Limiting**
   - 每小时最多 3 次提交
   - 基于 localStorage 存储

3. **输入验证**
   - 邮箱格式验证
   - 必填字段检查
   - 内容长度限制

### 🔒 安全特性

- IP 地址记录（通过 `CF-Connecting-IP` header）
- 数据库自动索引优化查询
- CORS 配置（当前为 `*`，可限制为特定域名）

## API 端点

### 1. 提交评论
```bash
POST https://translator-api.tangchijin.workers.dev/api/reply
Content-Type: application/json

{
  "email": "user@example.com",
  "reply_content": "评论内容",
  "from_url": "https://example.com/page",
  "turnstile_token": "验证码token"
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
  "useCase": "使用场景（可选）",
  "turnstile_token": "验证码token"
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

1. **✅ Turnstile 验证码**: 已启用，防止机器人滥用
2. **✅ Rate Limiting**: 已在客户端实现
3. **建议添加 Worker 端 Rate Limiting**: 使用 Cloudflare KV 存储 IP 限制
4. **CORS 限制**: 当前设置为 `*`，建议改为你的域名
5. **API Key**: 对于管理员接口，建议添加认证

### 如何限制 CORS 到特定域名

编辑 `src/index.ts`，修改 `corsHeaders`：
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://yourdomain.com',
  // ...
};
```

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
