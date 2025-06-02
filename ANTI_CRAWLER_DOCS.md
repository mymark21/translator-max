# 反爬虫机制文档

本文档详细说明了项目中实现的反爬虫机制，包括其工作原理、配置方法和注意事项。

## 目录

1. [总体架构](#总体架构)
2. [核心组件](#核心组件)
3. [配置选项](#配置选项)
4. [谷歌爬虫优化](#谷歌爬虫优化)
5. [数据保护措施](#数据保护措施)
6. [维护与扩展](#维护与扩展)

## 总体架构

反爬虫机制采用多层防护策略，在尽可能不影响正常用户体验的前提下，有效防止大规模数据抓取。整个机制遵循以下原则：

- **最小影响策略**：不干扰正常用户访问和现有业务逻辑
- **注释优先原则**：所有反爬相关代码都有详细注释
- **有效性原则**：实现简单有效的反爬，不过度增加代码复杂度
- **谷歌爬虫友好**：确保谷歌爬虫可以顺畅访问并优化其爬取体验

## 核心组件

### 1. 服务器端限流 (`lib/serverRateLimit.ts`)

基于IP地址的请求限流机制，防止单一来源发送过多请求。

```typescript
// 示例用法
import { serverRateLimit } from '../lib/serverRateLimit';

// 检查请求是否超出限制
const { limited, retryAfter } = serverRateLimit(request);
if (limited) {
  // 请求被限制，建议等待retryAfter秒后重试
}
```

**主要特点：**
- 基于内存的请求计数器（服务重启后重置）
- 默认限制：30次请求/分钟/IP
- 自动识别并允许谷歌爬虫无限制访问

### 2. 爬虫检测工具 (`utils/crawlerDetection.ts`)

通过分析请求特征识别可能的爬虫行为。

```typescript
// 示例用法
import { isCrawler } from '../utils/crawlerDetection';

// 检查请求是否来自爬虫
const { isCrawler, isGoogleCrawler, reason } = isCrawler(request);
if (isCrawler && !isGoogleCrawler) {
  // 非谷歌爬虫请求，可以采取措施
  console.log(`检测到爬虫: ${reason}`);
}
```

**检测方法：**
- 分析User-Agent字符串
- 检查HTTP请求头特征
- 识别异常请求模式

### 3. 全局中间件 (`middleware.ts`)

整合上述组件，为所有API路由和页面提供自动保护。

**处理流程：**
1. 检测请求是否来自爬虫
2. 对谷歌爬虫提供优化响应头
3. 拒绝可疑爬虫对API的访问
4. 对API请求应用限流策略
5. 允许正常请求通过

## 配置选项

### 限流参数调整

在 `lib/serverRateLimit.ts` 中可以调整以下参数：

```typescript
// 时间窗口大小（毫秒）
const WINDOW_SIZE_MS = 60 * 1000;  // 默认1分钟

// 每个窗口允许的最大请求数
const MAX_REQUESTS_PER_WINDOW = 30;  // 默认30次/分钟
```

### 爬虫检测规则调整

在 `utils/crawlerDetection.ts` 中可以调整爬虫关键词列表：

```typescript
// 已知爬虫的User-Agent关键词
const CRAWLER_KEYWORDS = [
  'bot', 'spider', 'crawler', 'scraper', 'http', 'request', 'python',
  // 可以根据需要添加或移除关键词
];

// 谷歌爬虫关键词（这些将被允许）
const GOOGLE_CRAWLER_KEYWORDS = [
  'googlebot', 'google-site-verification', 'google web preview',
  // 可以根据需要添加其他谷歌爬虫关键词
];
```

## 谷歌爬虫优化

为了确保谷歌爬虫能够顺畅访问并优化其爬取体验，我们实现了以下措施：

1. **自动识别谷歌爬虫**：通过User-Agent字符串识别各种谷歌爬虫
2. **绕过限流**：谷歌爬虫不受请求频率限制
3. **优化响应头**：
   - `X-Robots-Tag: all` - 明确告诉爬虫可以索引所有内容
   - `Cache-Control: public, max-age=3600` - 允许缓存，减少重复爬取

## 数据保护措施

为了保护核心数据（特别是`translators-setting.json`文件）不被直接访问或批量抓取，我们实施了以下保护措施：

### 1. 直接访问阻止

中间件会拦截并阻止任何对`data`目录下JSON文件的直接访问尝试：

```typescript
// 阻止任何对data目录下JSON文件的直接访问
if (url.includes('/data/') && url.endsWith('.json')) {
  return new NextResponse('Not Found', { status: 404 });
}
```

### 2. 分页API

我们创建了分页API，限制了一次性获取的数据量：

- `/api/translators` - 支持分页，每页最多返回20条记录
- 返回的数据不包含完整的promptTemplate，只有摘要

### 3. 敏感数据保护

核心的promptTemplate数据受到特殊保护：

- 普通API只返回promptTemplate的摘要
- 完整的promptTemplate通过单独的API提供：`/api/translators/[id]/prompt`
- 此API有严格的来源验证和限流措施

### 4. 数据获取验证

获取完整promptTemplate需要满足以下条件：

- 请求必须来自同一域名（Referer检查）
- 符合限流规则
- API响应设置不允许缓存，防止长期存储

这些措施共同确保了translator数据不会被一次性批量抓取，同时不影响正常用户使用。

## 维护与扩展

### 日志记录

目前反爬机制不包含日志记录功能。如需监控爬虫活动，可以在中间件中添加日志记录：

```typescript
// 在middleware.ts中添加
if (crawlerCheck.isCrawler && !crawlerCheck.isGoogleCrawler) {
  console.log(`[CRAWLER] ${request.ip} - ${request.url} - ${crawlerCheck.reason}`);
  // 或者将日志写入数据库/文件
}
```

### 持久化存储

当前限流使用内存存储，服务重启后会重置。对于生产环境，建议使用Redis等持久化存储：

1. 安装Redis客户端：`npm install ioredis`
2. 修改`serverRateLimit.ts`，使用Redis存储请求计数

### 添加验证码

对于频繁访问的IP，可以考虑添加验证码挑战：

1. 集成reCAPTCHA或hCaptcha
2. 在检测到可疑行为时要求验证
3. 验证通过后允许继续访问

### 蜜罐技术

可以在页面中添加对用户不可见但爬虫可见的链接，用于识别和标记爬虫：

1. 创建CSS隐藏的链接或表单字段
2. 监控这些元素的访问
3. 将访问这些元素的IP加入黑名单 