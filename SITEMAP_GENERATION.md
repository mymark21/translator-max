# 站点地图生成系统

## 概述

该项目包含一个全自动的站点地图生成系统，能够扫描整个项目的所有模块、路径和页面，然后生成完整的站点地图文件。

## 功能特性

### ✅ 自动路由扫描
- **静态路由检测**：自动扫描 `app` 目录中的所有 `page.tsx` 文件
- **动态路由生成**：基于数据文件生成所有译者页面和过滤页面
- **智能过滤**：自动排除 API 路由和特殊目录

### ✅ 多格式输出
- **XML Sitemap**：符合搜索引擎标准的 XML 格式
- **TXT Sitemap**：简单的文本格式，每行一个URL
- **Robots.txt**：包含 sitemap 引用的机器人协议文件

### ✅ SEO 优化
- **优先级设置**：根据页面重要性自动设置优先级
- **更新频率**：为不同类型页面设置合适的更新频率
- **缓存控制**：API 路由包含适当的缓存头

## 生成的文件

### 静态文件
运行脚本后会在 `public/` 目录下生成：

```
public/
└── sitemap.txt      # 文本格式站点地图
```

### 动态 API 路由
XML sitemap 和 robots.txt 通过动态 API 路由提供，确保始终是最新的：

```
/sitemap.xml         # 动态生成的 XML 站点地图
/robots.txt          # 动态生成的 robots.txt
```

## 使用方法

### 1. 手动生成
```bash
npm run generate-sitemap
```

### 2. 构建时自动生成
每次执行 `npm run build` 时会自动生成站点地图：
```bash
npm run build
```

### 3. 动态 API 路由访问
主要的 SEO 文件通过动态 API 路由提供，确保始终是最新的：
- `https://yoursite.com/sitemap.xml` - 动态生成的 XML sitemap
- `https://yoursite.com/robots.txt` - 动态生成的 robots.txt

**优势**: 动态路由确保数据始终是最新的，无需重新部署即可反映数据变化。

## 路由类型与优先级

### 静态路由
自动扫描的静态页面包括：
- `/` (优先级: 1.0, 更新频率: daily)
- `/translators` (优先级: 0.8, 更新频率: daily)
- `/create` (优先级: 0.8, 更新频率: daily)
- `/search`, `/profile`, `/about` (优先级: 0.5, 更新频率: weekly)
- `/terms`, `/privacy-policy`, `/disclaimers` (优先级: 0.3, 更新频率: monthly)

### 动态路由
基于数据文件自动生成：
- `/translator/[id]` (657 个译者页面, 优先级: 0.7, 更新频率: weekly)
- `/translators/startwith/[letter]` (26 个字母 + 1 个特殊字符页面)

## 配置说明

### 环境变量
在 `.env` 文件中设置：
```env
NEXT_PUBLIC_BASE_URL=https://translatormax.com
```

### 自定义静态路由
在 `scripts/generate-sitemap.js` 中修改 `staticRoutes` 数组：
```javascript
const staticRoutes = [
  '/',
  '/translators',
  '/create',
  // 添加更多静态路由...
];
```

## 技术实现

### 脚本文件
- `scripts/generate-sitemap.js` - 主要的站点地图生成脚本

### API 路由
- `app/sitemap.xml/route.ts` - 动态 XML sitemap 端点
- `app/robots.txt/route.ts` - 动态 robots.txt 端点

### 构建集成
最佳实践是把 sitemap 生成从部署构建中拆出去，单独作为内容同步流程执行：
```json
{
  "scripts": {
    "content:sitemap": "node scripts/generate-sitemap.js",
    "content:sync": "npm run content:fetch && npm run content:sitemap",
    "build": "next build --webpack"
  }
}
```

## 统计信息

当前项目的路由统计：
- **静态路由**: 11 个
- **译者页面**: 657 个
- **字母过滤页面**: 27 个
- **总计**: 709 个唯一路由（main-sitemap.xml / sitemap.txt）
- **语言对页面**: lang-sitemap.xml 去重 + 过滤后 98 个（见下节）

## lang-sitemap.xml 去重与低价值过滤（M4b）

`public/lang-sitemap.xml` 由 `scripts/generate-sitemap.js` 中的 `generateLangSitemapXml()` 生成，候选 URL 来自
`data/languages.json`（`getLanguageSlug()` + `generateLanguagePairUrl()`），popular pairs 优先级 0.8，其余 0.6。
生成时现在会做两步修正：

### 1. 去重（按 path）

`buildLangUrlEntries()` 用 `Set` 按归一化 path 去重，同一 path 只保留首次出现的记录（popular pair 优先）。

> 旧 bug 根因：`Chinese (Simplified)` 与 `Chinese (Traditional)` 经 `getLanguageSlug()` 都会得到 `chinese`，
> 而 popular pair 的 `isPopular` 是按语言全名精确匹配的，匹配不到带括号的名字，于是同一个 `/lang/english-to-chinese-translator`
> 被输出 3 次，共产生 65 个重复 path。

### 2. 低价值过滤

低价值 /lang/ URL 会从 sitemap 中排除，判定规则：

| 判定 | 条件 |
| --- | --- |
| GSC 无数据 | 近 3 个月 GSC 页面级导出中完全没有该 URL |
| 零点击低曝光 | 点击 = 0 且 曝光 < 阈值（默认 100） |

数据源支持两种，结果为并集，均按 path 归一化匹配（忽略 host / www、大小写、尾斜杠、query）：

1. **GSC 页面级导出**（首选）：默认自动发现 `data/gsc-pages-3m.csv`（也支持 `data/gsc-pages.json`）。
   CSV 需包含 `page`、`clicks`、`impressions` 列（列名可含 `_3m` 等后缀）；JSON 支持带表头的二维数组，
   或 GSC 原始「无表头」数组（位置：page=0, clicks=1, impressions=4）。GSC UI 复制出来的
   `... Copy URL to clipboard ...` 噪声会被自动清理。
2. **手工排除清单**：`--prune <file>`，每行一个 URL 或 path（`#` 开头为注释）。

刷新 GSC 数据：重新从 Search Console 导出页面级数据，覆盖 `data/gsc-pages-3m.csv` 即可（保持三列格式）。

### 命令行参数

```bash
node scripts/generate-sitemap.js                       # 自动发现 GSC/prune 文件并过滤
node scripts/generate-sitemap.js --gsc data/gsc-pages-3m.csv
node scripts/generate-sitemap.js --prune data/lang-sitemap-prune.txt
node scripts/generate-sitemap.js --min-impressions 100 # 调整「低曝光」阈值
```

对应环境变量：`SITEMAP_GSC_FILE`、`SITEMAP_PRUNE_FILE`、`SITEMAP_MIN_IMPRESSIONS`。
若两类数据源都不存在，则只去重、不过滤（保持向后兼容）。

### 当前结果（基于仓库内 GSC 3 个月导出 `data/gsc-pages-3m.csv`）

- 去重后候选：2024 个唯一 `/lang/` URL
- 过滤低价值：1926 个（GSC 判定）
- 最终保留：98 个（其中 keep 28 个、review 70 个）
- 重复 path：0

## 维护说明

### 添加新的静态页面
1. 在 `app/` 目录下创建新的 `page.tsx` 文件
2. 脚本会自动检测并添加到站点地图中

### 添加新的动态路由类型
1. 在 `scripts/generate-sitemap.js` 中的 `scanDynamicRoutes()` 函数添加逻辑
2. 同时更新 `app/sitemap.xml/route.ts` 中的对应逻辑

### 调整 SEO 设置
在生成函数中修改优先级和更新频率：
```javascript
if (route === '/') {
  priority = '1.0';
  changefreq = 'daily';
} else if (route.startsWith('/translator/')) {
  priority = '0.7';
  changefreq = 'weekly';
}
```

## 搜索引擎优化

### SEO 优势
1. **动态更新**: XML sitemap 和 robots.txt 动态生成，始终反映最新内容
2. **标准兼容**: 完全符合 [sitemaps.org](https://www.sitemaps.org/) 标准
3. **智能优先级**: 根据页面类型自动设置搜索引擎优先级
4. **缓存优化**: API 路由包含适当的缓存头，提高性能
5. **避免冲突**: 使用动态路由避免了静态文件与 Next.js 路由的冲突

### 搜索引擎发现
- `robots.txt` 自动引用 `sitemap.xml`
- 搜索引擎可以直接访问 `/sitemap.xml` 获取最新站点地图
- 支持大型网站的完整索引（当前 695+ 页面） 
