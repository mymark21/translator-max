# 防滥用测试指南

## 测试环境

- **Worker API**: https://translator-api.tangchijin.workers.dev
- **Turnstile Site Key**: 0x4AAAAAACnm_95df6DsJTFP
- **本地开发**: `npm run dev`

## 测试场景

### ✅ 场景 1：正常提交（应该成功）

1. 访问评论或功能请求页面
2. 填写表单内容
3. 完成 Turnstile 验证（勾选框或自动验证）
4. 点击提交
5. **预期结果**: 提交成功，显示成功消息

### ❌ 场景 2：绕过验证码（应该失败）

使用 curl 直接提交，不带 token：
```bash
curl -X POST https://translator-api.tangchijin.workers.dev/api/reply \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","reply_content":"Test"}'
```

**预期结果**:
```json
{"error":"Email, content, and verification token are required"}
```

### ❌ 场景 3：使用无效 token（应该失败）

```bash
curl -X POST https://translator-api.tangchijin.workers.dev/api/reply \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","reply_content":"Test","turnstile_token":"fake-token"}'
```

**预期结果**:
```json
{"error":"Verification failed. Please try again."}
```

### ⏱️ 场景 4：Rate Limiting（应该失败）

1. 在同一浏览器中提交 3 次评论
2. 尝试第 4 次提交
3. **预期结果**: 显示 "Your account has been rate limited"

### 🔄 场景 5：重置 Rate Limit

打开浏览器控制台：
```javascript
localStorage.removeItem('comment_submissions');
```

刷新页面，应该可以再次提交。

## 验证数据库

查看所有提交：
```bash
# 评论
curl https://translator-api.tangchijin.workers.dev/api/comments

# 功能请求
curl https://translator-api.tangchijin.workers.dev/api/feature-requests
```

或使用 Wrangler CLI：
```bash
npx wrangler d1 execute translator-max-db --remote \
  --command "SELECT * FROM comments ORDER BY created_at DESC LIMIT 10"
```

## 监控滥用

### 查看最近提交
```bash
npx wrangler d1 execute translator-max-db --remote \
  --command "SELECT email, COUNT(*) as count FROM comments GROUP BY email ORDER BY count DESC LIMIT 10"
```

### 查看可疑 IP（需要添加 IP 字段）
```sql
SELECT from_url, COUNT(*) as count
FROM comments
WHERE created_at > datetime('now', '-1 hour')
GROUP BY from_url
HAVING count > 5;
```

## 如果发现滥用

### 1. 临时封禁邮箱
在 Worker 中添加黑名单：
```typescript
const BLOCKED_EMAILS = ['spam@example.com'];

if (BLOCKED_EMAILS.includes(data.email)) {
  return new Response(
    JSON.stringify({ error: 'Access denied' }),
    { status: 403, headers: corsHeaders }
  );
}
```

### 2. 删除垃圾数据
```bash
npx wrangler d1 execute translator-max-db --remote \
  --command "DELETE FROM comments WHERE email = 'spam@example.com'"
```

### 3. 增强 Turnstile 难度
访问 Cloudflare Dashboard → Turnstile → Settings
- 将 Widget Mode 从 "Managed" 改为 "Non-Interactive" 或 "Invisible"

### 4. 添加内容过滤
在 Worker 中添加敏感词检测：
```typescript
const SPAM_KEYWORDS = ['viagra', 'casino', 'crypto'];

if (SPAM_KEYWORDS.some(word => data.reply_content.toLowerCase().includes(word))) {
  return new Response(
    JSON.stringify({ error: 'Content not allowed' }),
    { status: 400, headers: corsHeaders }
  );
}
```

## 性能监控

查看 Worker 日志：
```bash
cd cloudflare-worker/translator-api
npx wrangler tail
```

实时查看：
- 请求数量
- 验证失败次数
- 错误信息
- 响应时间

## 成本监控

访问 Cloudflare Dashboard：
- D1 Database → translator-max-db → Metrics
- Workers & Pages → translator-api → Metrics

免费额度：
- D1: 5M 读/天, 100K 写/天
- Worker: 100K 请求/天
- Turnstile: 无限制（免费）

## 紧急响应

如果遭受大规模攻击：

1. **临时禁用提交**：
   ```typescript
   // 在 Worker 开头添加
   return new Response(
     JSON.stringify({ error: 'Service temporarily unavailable' }),
     { status: 503, headers: corsHeaders }
   );
   ```

2. **启用 Cloudflare Rate Limiting**（付费功能）：
   - Dashboard → Security → WAF → Rate limiting rules

3. **联系 Cloudflare Support**（如果是 DDoS）

## 定期维护

每周检查：
```bash
# 查看提交统计
npx wrangler d1 execute translator-max-db --remote \
  --command "SELECT DATE(created_at) as date, COUNT(*) as count FROM comments GROUP BY date ORDER BY date DESC LIMIT 7"

# 查看数据库大小
npx wrangler d1 execute translator-max-db --remote \
  --command "SELECT COUNT(*) as total_comments FROM comments"
```
