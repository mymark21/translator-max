const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const languagesData = require('../data/languages.json');

// 读取配置
// The apex domain 301-redirects to www, so every sitemap URL used to be a
// redirect. Canonicals use www as well — keep all three in sync.
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.translatormax.com';

// ============================================================================
// lang-sitemap 去重 + 低价值过滤
// ----------------------------------------------------------------------------
// 背景：/lang/ 下有大量长尾语言对，GSC 近 3 个月窗口内无数据或零点击低曝光，
// 继续提交只会稀释抓取预算。低价值 URL 支持两种来源（结果为并集）：
//   1) --gsc <file>   GSC 页面级导出（CSV 或 JSON）：点击=0 且 曝光<阈值，
//                     或 GSC 中完全没有该 URL 的数据，即判定低价值；
//   2) --prune <file> 手工维护的排除清单，每行一个 URL 或 path。
// 未显式传入时按默认路径自动发现（文件存在才生效）。
// ============================================================================

const DEFAULT_GSC_CANDIDATES = [
  process.env.SITEMAP_GSC_FILE,
  path.join(process.cwd(), 'data', 'gsc-pages-3m.csv'),
  path.join(process.cwd(), 'data', 'gsc-pages.json'),
].filter(Boolean);

const DEFAULT_PRUNE_FILE = process.env.SITEMAP_PRUNE_FILE
  || path.join(process.cwd(), 'data', 'lang-sitemap-prune.txt');

const MAX_LANG_URLS = 1000;
const DEFAULT_MIN_IMPRESSIONS = 100;

function parseCliArgs(argv) {
  const args = { gsc: null, prune: null, minImpressions: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--gsc') args.gsc = next();
    else if (a.startsWith('--gsc=')) args.gsc = a.slice('--gsc='.length);
    else if (a === '--prune') args.prune = next();
    else if (a.startsWith('--prune=')) args.prune = a.slice('--prune='.length);
    else if (a === '--min-impressions') args.minImpressions = Number(next());
    else if (a.startsWith('--min-impressions=')) args.minImpressions = Number(a.slice('--min-impressions='.length));
  }
  return args;
}

// 归一化成可比较的 path：去 host、去 query/hash、去尾斜杠、小写。
// 兼容 GSC UI 复制出来带 " Copy URL to clipboard..." 噪声的行。
function normalizeUrlPath(value) {
  if (value === null || value === undefined) return null;
  let s = String(value).trim();
  if (!s || s.startsWith('#')) return null;
  const m = s.match(/https?:\/\/\S+/i);
  if (m) {
    try {
      return new URL(m[0]).pathname.replace(/\/+$/, '').toLowerCase() || '/';
    } catch {
      /* 回落到按 path 处理 */
    }
  }
  s = s.split(/\s+/)[0];
  if (!s) return null;
  if (!s.startsWith('/')) s = '/' + s;
  return s.replace(/\/+$/, '').toLowerCase() || '/';
}

function toInt(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const n = parseInt(String(value == null ? '' : value).replace(/[^0-9-]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else { quoted = false; }
      } else { cur += ch; }
    } else if (ch === '"') { quoted = true; }
    else if (ch === ',') { out.push(cur); cur = ''; }
    else { cur += ch; }
  }
  out.push(cur);
  return out;
}

function parseCsv(text) {
  return text.split(/\r?\n/).filter(line => line.trim().length > 0).map(parseCsvLine);
}

// 读取 GSC 页面级导出，返回 Map<normPath, { clicks, impressions }>
function loadGscMetrics(file) {
  const metrics = new Map();
  if (!file || !fs.existsSync(file)) return metrics;

  let rows;
  const ext = path.extname(file).toLowerCase();
  if (ext === '.json') {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(raw)) rows = raw;
    else if (Array.isArray(raw.rows)) rows = raw.rows;
    else rows = [];
  } else {
    rows = parseCsv(fs.readFileSync(file, 'utf8'));
  }
  if (!rows.length) return metrics;

  // 判定表头：CSV/JSON 均可能带表头，也可能只有位置字段
  const first = rows[0];
  const header = Array.isArray(first) ? first.map(c => String(c).toLowerCase().trim()) : [];
  const hasHeader = header.includes('page') || header.includes('url') || header.includes('页面');
  const findIdx = (...names) => header.findIndex(h => names.some(n => h === n || h.includes(n)));

  let idxPage = 0;
  let idxClicks = 1;
  let idxImpressions = 4;
  if (hasHeader) {
    idxPage = findIdx('page', 'url', '页面');
    idxClicks = findIdx('clicks', '点击');
    idxImpressions = findIdx('impressions', '曝光', '展现');
    if (idxPage < 0) idxPage = 0;
    if (idxClicks < 0) idxClicks = 1;
    if (idxImpressions < 0) idxImpressions = 4;
  }

  const dataRows = hasHeader ? rows.slice(1) : rows;
  for (const row of dataRows) {
    if (!Array.isArray(row)) continue;
    const p = normalizeUrlPath(row[idxPage]);
    if (!p) continue;
    const clicks = toInt(row[idxClicks]);
    const impressions = toInt(row[idxImpressions]);
    const prev = metrics.get(p);
    if (prev) {
      prev.clicks += clicks;
      prev.impressions += impressions;
    } else {
      metrics.set(p, { clicks, impressions });
    }
  }
  return metrics;
}

// 读取手工排除清单，返回 Set<normPath>
function loadPruneSet(file) {
  const set = new Set();
  if (!file || !fs.existsSync(file)) return set;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const p = normalizeUrlPath(line);
    if (p) set.add(p);
  }
  return set;
}

// 按阈值从 GSC 数据计算低价值 path（无数据 或 点击=0 且 曝光<阈值）
function computeLowValuePaths(metrics, candidatePaths, minImpressions) {
  const low = new Set();
  for (const p of candidatePaths) {
    const m = metrics.get(p);
    if (!m) { low.add(p); continue; } // GSC 无数据
    if (m.clicks === 0 && m.impressions < minImpressions) low.add(p);
  }
  return low;
}

function resolveGscFile(explicit) {
  if (explicit) return explicit;
  for (const candidate of DEFAULT_GSC_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function resolvePruneFile(explicit) {
  if (explicit) return explicit;
  return fs.existsSync(DEFAULT_PRUNE_FILE) ? DEFAULT_PRUNE_FILE : null;
}

// 支持的译者本地化 locale（与 lib/translatorLocalesCore.ts 保持一致）
const DEFAULT_TRANSLATOR_LOCALE = 'en';
const SUPPORTED_TRANSLATOR_LOCALES = ['en', 'es', 'zh-tw', 'de', 'fr', 'it', 'pt', 'ja', 'ko'];

const FILE_TRANSLATOR_ID_TO_SLUG = {
  'ai-pdf-translator': 'ai-pdf-translator',
  'ai-markdown-translator': 'ai-markdown-translator',
  'ai-txt-translator': 'ai-txt-translator',
};

const FILE_TRANSLATOR_SLUG_TO_ID = {
  'ai-pdf-translator': 'ai-pdf-translator',
  'ai-markdown-translator': 'ai-markdown-translator',
  'ai-txt-translator': 'ai-txt-translator',
};

// locale -> hreflang 值（zh-tw 需用 BCP-47 的 zh-TW）
function toHreflang(locale) {
  return locale === 'zh-tw' ? 'zh-TW' : locale;
}

// 译者 URL 构造（与 lib/translatorLocalesCore.ts 的 buildTranslatorUrl 保持一致）
function buildTranslatorRoute(translatorId, locale) {
  const fileSlug = FILE_TRANSLATOR_ID_TO_SLUG[translatorId];
  if (fileSlug) {
    return locale === DEFAULT_TRANSLATOR_LOCALE
      ? `/file/${fileSlug}`
      : `/file/${locale}/${fileSlug}`;
  }
  return locale === DEFAULT_TRANSLATOR_LOCALE
    ? `/translator/${translatorId}`
    : `/translator/${locale}/${translatorId}`;
}

// 扫描单个译者目录下实际存在的非 en locale JSON 文件
function scanTranslatorLocales(dir) {
  const locales = [];
  try {
    const files = fs.readdirSync(dir);
    files.forEach((file) => {
      const match = file.match(/^(.*)\.json$/i);
      if (!match) return;
      const locale = match[1].toLowerCase();
      if (!SUPPORTED_TRANSLATOR_LOCALES.includes(locale)) return;
      if (locale === DEFAULT_TRANSLATOR_LOCALE) return;
      if (!locales.includes(locale)) locales.push(locale);
    });
  } catch {}
  return locales.sort();
}

// 静态路由定义
const staticRoutes = [
  '/',
  '/translators',
  '/create',
  '/search',
  '/profile',
  '/about',
  '/terms',
  '/privacy-policy',
  '/disclaimers',
  '/feature-requests',
  '/sitemap',
  '/blog'
];

function resolveTranslatorSource() {
  const tempDir = path.join(process.cwd(), 'migrate_temp', 'translator_data');
  const legacyFile = path.join(process.cwd(), 'data', 'translators-setting.json');
  const envPreference = process.env.USE_TEMP_TRANSLATOR_DATA;

  if (envPreference === 'true') {
    return { type: 'temp', tempDir, legacyFile };
  }

  if (envPreference === 'false') {
    return { type: 'legacy', tempDir, legacyFile };
  }

  if (fs.existsSync(tempDir)) {
    return { type: 'temp', tempDir, legacyFile };
  }

  if (fs.existsSync(legacyFile)) {
    return { type: 'legacy', tempDir, legacyFile };
  }

  return { type: 'missing', tempDir, legacyFile };
}

// 扫描博客文章路由
function scanBlogRoutes() {
  const routes = [];
  const blogDir = path.join(process.cwd(), 'content/blog');
  
  try {
    if (!fs.existsSync(blogDir)) {
      console.log('ℹ️  博客目录不存在，跳过博客路由扫描');
      return routes;
    }
    
    const blogFiles = fs.readdirSync(blogDir);
    const categories = new Set();
    
    blogFiles.forEach(file => {
      if (path.extname(file) === '.md') {
        const slug = path.basename(file, '.md');
        const filePath = path.join(blogDir, file);
        const fileContent = fs.readFileSync(filePath, 'utf8');
        const { data } = matter(fileContent);
        
        // 添加博客文章路由
        routes.push(`/blog/${slug}`);
        
        // 收集分类信息
        if (data.category) {
          categories.add(data.category.toLowerCase());
        }
      }
    });
    
    // 添加分类页面路由
    categories.forEach(category => {
      routes.push(`/blog/category/${category}`);
    });
    
    console.log(`✅ 扫描到 ${blogFiles.filter(f => f.endsWith('.md')).length} 个博客文章`);
    console.log(`✅ 扫描到 ${categories.size} 个博客分类页面`);
    
  } catch (error) {
    console.error('❌ 扫描博客路由时出错:', error.message);
  }
  
  return routes;
}

// 动态路由扫描函数
function scanDynamicRoutes() {
  const routes = [];
  const translatorIndex = [];
  // 本地化 URL 分组：每个译者 id -> { en: '/translator/{id}', <locale>: '/translator/{locale}/{id}' }
  const translatorAlternateGroups = [];
  let localizedCount = 0;
  
  try {
    const translatorSource = resolveTranslatorSource();

    if (translatorSource.type === 'temp') {
      const baseDir = translatorSource.tempDir;
      let count = 0;
      if (fs.existsSync(baseDir)) {
        const ids = fs.readdirSync(baseDir, { withFileTypes: true })
          .filter(d => d.isDirectory())
          .map(d => d.name);
        ids.forEach(id => {
          routes.push(buildTranslatorRoute(id, DEFAULT_TRANSLATOR_LOCALE));

          // 该 id 实际存在的非 en locale JSON
          const locales = scanTranslatorLocales(path.join(baseDir, id));
          if (locales.length > 0) {
            const group = {
              default: buildTranslatorRoute(id, DEFAULT_TRANSLATOR_LOCALE),
              locales: {},
            };
            locales.forEach(locale => {
              const route = buildTranslatorRoute(id, locale);
              routes.push(route);
              group.locales[locale] = route;
              localizedCount++;
            });
            translatorAlternateGroups.push(group);
          }

          // Build search index entry from en.json
          try {
            const enPath = path.join(baseDir, id, 'en.json');
            if (fs.existsSync(enPath)) {
              const raw = JSON.parse(fs.readFileSync(enPath, 'utf8')) || {};
              translatorIndex.push({
                id: raw.id || id,
                name: raw.name || id,
                shortDescription: (raw.shortDescription || '').slice(0, 160),
              });
            }
          } catch {}
          count++;
        });
        console.log(`✅ 扫描到 ${count} 个译者页面`);
        console.log(`✅ 扫描到 ${localizedCount} 个译者本地化 URL（${translatorAlternateGroups.length} 个 id 有非 en 本地化）`);
      } else {
        console.log('ℹ️  temp 目录不存在，跳过译者页面扫描');
      }
    } else if (translatorSource.type === 'legacy') {
      const translatorsData = JSON.parse(fs.readFileSync(translatorSource.legacyFile, 'utf8'));
      const translators = translatorsData.translators || [];
      translators.forEach(translator => {
        routes.push(buildTranslatorRoute(translator.id, DEFAULT_TRANSLATOR_LOCALE));
      });
      console.log(`✅ 扫描到 ${translators.length} 个译者页面`);
    } else {
      console.log('ℹ️  未找到 translator 数据源，跳过译者页面扫描');
    }
    
    // 生成字母过滤页面路由 (a-z 和 special)
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
    letters.forEach(letter => {
      routes.push(`/translators/startwith/${letter}`);
    });
    routes.push('/translators/startwith/special');
    
    console.log(`✅ 扫描到 ${letters.length + 1} 个字母过滤页面`);

    // 生成特色翻译器专题分类聚合页路由
    const translatorCategories = ['historical', 'fictional', 'dialect', 'slang', 'converter', 'creative'];
    translatorCategories.forEach(category => {
      routes.push(`/translators/category/${category}`);
    });
    console.log(`✅ 扫描到 ${translatorCategories.length} 个翻译器专题聚合页面`);
    
  } catch (error) {
    console.error('❌ 扫描动态路由时出错:', error.message);
  }
  
  return { routes, translatorIndex, translatorAlternateGroups };
}

// 扫描 app 目录中的页面文件
function scanAppDirectory() {
  const routes = [];
  const appDir = path.join(process.cwd(), 'app');
  
  function scanDirectory(dir, basePath = '') {
    try {
      const items = fs.readdirSync(dir);
      
      items.forEach(item => {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
          // 跳过特殊目录及内部 noindex 巡检页
          if (
            item.startsWith('[') ||
            item === 'api' ||
            item === 'globals.css' ||
            (basePath === '/test' && item === 'ui-kit')
          ) {
            return;
          }
          
          // 递归扫描子目录
          const newBasePath = basePath + '/' + item;
          scanDirectory(itemPath, newBasePath);
        } else if (item === 'page.tsx' || item === 'page.js') {
          // 找到页面文件，添加路由
          if (basePath) {
            routes.push(basePath);
          }
        }
      });
    } catch (error) {
      console.error(`❌ 扫描目录 ${dir} 时出错:`, error.message);
    }
  }
  
  scanDirectory(appDir);
  return routes;
}

// ----------------------------------------------------------------------------
// lastmod
// ----------------------------------------------------------------------------
// Every URL used to be stamped with `now` (the build time). A sitemap where all
// 1,500 URLs claim they changed at the same second is a signal Google learns to
// ignore, so lastmod now comes from the content itself:
//   * translator pages -> `updatedAt` in migrate_temp/translator_data/<id>/<locale>.json
//   * every other page -> the last git commit that touched its page file
// Fallbacks keep the build working outside a git checkout.
const translatorUpdatedAtCache = new Map();

function translatorLastmod(route) {
  const parts = route.split('/').filter(Boolean); // ['translator', 'ja', 'id'] or ['file', 'pdf'] or ['file', 'ja', 'pdf']
  if ((parts[0] !== 'translator' && parts[0] !== 'file') || parts.length < 2) return null;
  const isFile = parts[0] === 'file';
  const hasLocale = parts.length >= 3;
  const locale = hasLocale ? parts[1] : 'en';
  let id = hasLocale ? parts[2] : parts[1];
  if (isFile) {
    id = FILE_TRANSLATOR_SLUG_TO_ID[id] || id;
  }
  const cacheKey = `${id}:${locale}`;
  if (translatorUpdatedAtCache.has(cacheKey)) return translatorUpdatedAtCache.get(cacheKey);

  const dir = path.join(process.cwd(), 'migrate_temp', 'translator_data', id);
  const candidates = locale === 'en' ? ['en.json'] : [`${locale}.json`, 'en.json'];
  let lastmod = null;
  for (const file of candidates) {
    try {
      const json = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
      const stamp = json.updatedAt || json.createdAt;
      if (stamp) {
        const parsed = new Date(stamp);
        if (!Number.isNaN(parsed.getTime())) lastmod = parsed.toISOString();
        break;
      }
    } catch {
      // missing locale file -> try the next candidate
    }
  }
  translatorUpdatedAtCache.set(cacheKey, lastmod);
  return lastmod;
}

function fileLastmod(filePath) {
  try {
    const out = require('child_process')
      .execFileSync('git', ['log', '-1', '--format=%cI', '--', filePath], {
        cwd: process.cwd(),
        encoding: 'utf-8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
      .trim();
    if (!out) return null;
    const parsed = new Date(out);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  } catch {
    return null;
  }
}

/** Latest lastmod across a route list, so the index does not churn on every build. */
function latestLastmodForRoutes(routes) {
  let latest = null;
  for (const route of routes) {
    const lastmod = lastmodForRoute(route);
    if (lastmod && (!latest || lastmod > latest)) latest = lastmod;
  }
  return latest;
}

function lastmodForRoute(route) {
  if (route.startsWith('/translator/') || route.startsWith('/file/')) {
    return translatorLastmod(route);
  }
  // Dynamic segments (/blog/[slug], /blog/category/[slug]) have no page file at
  // the literal path. Returning null makes the caller omit <lastmod>; a
  // build-timestamp placeholder would teach Google to ignore the field.
  const pageFile = path.join(process.cwd(), 'app', route === '/' ? '' : route, 'page.tsx');
  return fileLastmod(pageFile);
}

// 生成 XML sitemap
// alternateGroups: [{ default: '/translator/{id}', locales: { es: '/translator/es/{id}', ... } }]
// 同一个 URL 组的每个成员都互相声明 hreflang 互链（en 为 x-default）
function generateXMLSitemap(routes, alternateGroups = []) {
  const hasAlternates = alternateGroups.length > 0;

  // route -> 该 route 所属 URL 组的 hreflang 链接列表
  const alternateMap = new Map();
  alternateGroups.forEach(group => {
    const links = [];
    links.push({ hreflang: 'x-default', href: `${baseUrl}${group.default}` });
    links.push({ hreflang: toHreflang(DEFAULT_TRANSLATOR_LOCALE), href: `${baseUrl}${group.default}` });
    Object.keys(group.locales).sort().forEach(locale => {
      links.push({ hreflang: toHreflang(locale), href: `${baseUrl}${group.locales[locale]}` });
    });
    const members = [group.default, ...Object.values(group.locales)];
    members.forEach(route => alternateMap.set(route, links));
  });

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${hasAlternates ? '\n        xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ''}>`;

  routes.forEach(route => {
    // 确定优先级和更新频率
    let priority = '0.5';
    let changefreq = 'weekly';
    
    if (route === '/') {
      priority = '1.0';
      changefreq = 'daily';
    } else if (route === '/translators' || route === '/create' || route === '/blog') {
      priority = '0.8';
      changefreq = 'daily';
    } else if (route.startsWith('/translator/') || route.startsWith('/file/')) {
      priority = '0.7';
      changefreq = 'weekly';
    } else if (route.startsWith('/blog/')) {
      priority = '0.6';
      changefreq = 'weekly';
    } else if (route.includes('/terms') || route.includes('/privacy') || route.includes('/disclaimers')) {
      priority = '0.3';
      changefreq = 'monthly';
    }
    
    const lastmod = lastmodForRoute(route);
    xml += `
  <url>
    <loc>${baseUrl}${route}</loc>${lastmod ? `
    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>`;

    const links = alternateMap.get(route);
    if (links) {
      links.forEach(link => {
        xml += `
    <xhtml:link rel="alternate" hreflang="${link.hreflang}" href="${link.href}"/>`;
      });
    }

    xml += `
  </url>`;
  });

  xml += `
</urlset>`;

  return xml;
}

// 生成 TXT sitemap
function generateTXTSitemap(routes) {
  return routes.map(route => `${baseUrl}${route}`).join('\n');
}

// 主函数
function generateSitemap(options = {}) {
  console.log('🚀 开始生成站点地图...');
  
  // 收集所有路由
  const allRoutes = new Set();
  
  // 添加静态路由
  staticRoutes.forEach(route => allRoutes.add(route));
  console.log(`✅ 添加了 ${staticRoutes.length} 个静态路由`);
  
  // 添加动态路由
  const { routes: dynamicRoutes, translatorIndex, translatorAlternateGroups } = scanDynamicRoutes();
  dynamicRoutes.forEach(route => allRoutes.add(route));
  console.log(`✅ 添加了 ${dynamicRoutes.length} 个动态路由`);
  
  // 添加博客路由
  const blogRoutes = scanBlogRoutes();
  blogRoutes.forEach(route => allRoutes.add(route));
  console.log(`✅ 添加了 ${blogRoutes.length} 个博客路由`);
  
  // 扫描 app 目录（作为备份验证）
  const appRoutes = scanAppDirectory();
  appRoutes.forEach(route => allRoutes.add(route));
  console.log(`✅ 从 app 目录扫描了 ${appRoutes.length} 个额外路由`);
  
  // 转换为数组并排序
  const sortedRoutes = Array.from(allRoutes).sort();
  
  console.log(`📊 总共收集到 ${sortedRoutes.length} 个唯一路由`);
  
  // 确保 public 目录存在
  const publicDir = path.join(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  
  try {
    // 生成 TXT sitemap (静态文件)
    const txtSitemap = generateTXTSitemap(sortedRoutes);
    fs.writeFileSync(path.join(publicDir, 'sitemap.txt'), txtSitemap);
    console.log('✅ 成功生成 /public/sitemap.txt');

    // 生成 main-sitemap.xml (静态 URL 列表 + 译者本地化 hreflang 互链)
    const mainXml = generateXMLSitemap(sortedRoutes, translatorAlternateGroups);
    fs.writeFileSync(path.join(publicDir, 'main-sitemap.xml'), mainXml);
    console.log('✅ 成功生成 /public/main-sitemap.xml');

    // 生成 sitemap.xml (Sitemap Index，引用 main 与 lang-sitemap)
    // lastmod 取子 sitemap 里最新的一个，避免每次构建都刷新（那会让 Google 忽略它）。
    const indexLastmod = latestLastmodForRoutes(sortedRoutes);
    const indexLastmodTag = indexLastmod ? `\n    <lastmod>${indexLastmod}</lastmod>` : '';
    const indexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${baseUrl}/main-sitemap.xml</loc>${indexLastmodTag}
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/lang-sitemap.xml</loc>${indexLastmodTag}
  </sitemap>
</sitemapindex>`;
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), indexXml);
    console.log('✅ 成功生成 /public/sitemap.xml (sitemap index)');

    // 生成 lang-sitemap.xml（静态，去重 + 低价值过滤）
    const langXml = generateLangSitemapXml(options);
    fs.writeFileSync(path.join(publicDir, 'lang-sitemap.xml'), langXml);
    console.log('✅ 成功生成 /public/lang-sitemap.xml');

    // 生成轻量搜索索引（懒加载使用）
    if (translatorIndex.length > 0) {
      const indexPath = path.join(publicDir, 'translators.index.json');
      fs.writeFileSync(indexPath, JSON.stringify({ translators: translatorIndex }));
      console.log(`✅ 成功生成 ${indexPath} （${translatorIndex.length} 条）`);
    }

    console.log(`🎉 站点地图生成完成！包含 ${sortedRoutes.length} 个页面`);
    
    // 显示一些示例路由
    console.log('\n📝 示例路由:');
    sortedRoutes.slice(0, 10).forEach(route => {
      console.log(`   ${baseUrl}${route}`);
    });
    if (sortedRoutes.length > 10) {
      console.log(`   ... 还有 ${sortedRoutes.length - 10} 个路由`);
    }
    
  } catch (error) {
    console.error('❌ 生成站点地图时出错:', error.message);
    process.exit(1);
  }
}

// 运行脚本
// 语言对相关工具
function getLanguageSlug(languageName) {
  return languageName
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

function generateLanguagePairUrl(sourceLang, targetLang) {
  const sourceSlug = getLanguageSlug(sourceLang);
  const targetSlug = getLanguageSlug(targetLang);
  return `/lang/${sourceSlug}-to-${targetSlug}-translator`;
}

const popularLanguagePairs = [
  { source: 'English', target: 'Chinese' },
  { source: 'Chinese', target: 'English' },
  { source: 'English', target: 'Spanish' },
  { source: 'Spanish', target: 'English' },
  { source: 'English', target: 'French' },
  { source: 'French', target: 'English' },
  { source: 'English', target: 'German' },
  { source: 'German', target: 'English' },
  { source: 'English', target: 'Japanese' },
  { source: 'Japanese', target: 'English' },
  { source: 'English', target: 'Korean' },
  { source: 'Korean', target: 'English' },
  { source: 'Chinese', target: 'Japanese' },
  { source: 'Japanese', target: 'Chinese' },
  { source: 'Spanish', target: 'French' },
  { source: 'French', target: 'German' },
];

// 构建 /lang/ 候选 URL 列表，按 path 去重（保留首次出现，即 popular 优先）
function buildLangUrlEntries() {
  const entries = [];
  const seen = new Set();

  const add = (route, priority, changefreq) => {
    const norm = route.replace(/\/+$/, '').toLowerCase();
    if (seen.has(norm)) return false;
    seen.add(norm);
    entries.push({ route, priority, changefreq });
    return true;
  };

  // Popular pairs (higher priority)
  for (const pair of popularLanguagePairs) {
    add(generateLanguagePairUrl(pair.source, pair.target), '0.8', 'weekly');
  }

  // Other pairs without duplicates or reverse duplicates
  const processed = new Set();
  const langs = languagesData.languages || [];
  for (const src of langs) {
    for (const dst of langs) {
      if (src.code === dst.code) continue;
      const key = `${src.name}-${dst.name}`;
      const rev = `${dst.name}-${src.name}`;
      // Skip if popular
      const isPopular = popularLanguagePairs.some(p =>
        (p.source === src.name && p.target === dst.name) ||
        (p.source === dst.name && p.target === src.name)
      );
      if (isPopular) continue;
      if (processed.has(key) || processed.has(rev)) continue;
      processed.add(key);
      add(generateLanguagePairUrl(src.name, dst.name), '0.6', 'monthly');
    }
  }

  return entries;
}

function generateLangSitemapXml(options = {}) {
  const today = new Date().toISOString().split('T')[0];
  let gscFile = resolveGscFile(options.gsc || null);
  const pruneFile = resolvePruneFile(options.prune || null);
  const minImpressions = Number.isFinite(options.minImpressions)
    ? options.minImpressions
    : DEFAULT_MIN_IMPRESSIONS;

  // 安全阀：显式指定的 GSC 文件不存在/为空时不做「无数据即删除」，
  // 否则一个拼错的路径会把所有 URL 都判为低价值。
  if (gscFile && !fs.existsSync(gscFile)) {
    console.warn(`⚠️  GSC 文件不存在，已跳过 GSC 过滤: ${gscFile}`);
    gscFile = null;
  }

  const entries = buildLangUrlEntries();
  const candidatePaths = new Set(entries.map(e => e.route.toLowerCase()));

  // 低价值 URL = 手工排除清单 ∪ GSC 判定结果
  const lowValue = new Set(loadPruneSet(pruneFile));
  const pruneCount = lowValue.size;

  let gscCount = 0;
  if (gscFile) {
    const metrics = loadGscMetrics(gscFile);
    if (metrics.size === 0) {
      console.warn(`⚠️  GSC 文件无有效数据，已跳过 GSC 过滤: ${gscFile}`);
    } else {
      const fromGsc = computeLowValuePaths(metrics, candidatePaths, minImpressions);
      for (const p of fromGsc) {
        if (!lowValue.has(p)) gscCount++;
        lowValue.add(p);
      }
    }
  }

  const kept = entries.filter(e => !lowValue.has(e.route.toLowerCase()));
  const removed = entries.length - kept.length;

  console.log(`🌐 lang-sitemap: 候选 ${entries.length} 条唯一 URL（已按 path 去重），`
    + `过滤 ${removed} 条低价值（GSC ${gscCount}${pruneCount ? ` + prune ${pruneCount}` : ''}），`
    + `保留 ${kept.length} 条`);
  if (gscFile) {
    console.log(`   数据源 GSC: ${path.relative(process.cwd(), gscFile)}（点击=0 且 曝光<${minImpressions}，或 GSC 无数据）`);
  }
  if (pruneFile) {
    console.log(`   数据源 prune: ${path.relative(process.cwd(), pruneFile)}`);
  }

  const limited = kept.slice(0, MAX_LANG_URLS).map(e => `  <url>
    <loc>${baseUrl}${e.route}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${limited}
</urlset>`;
}

if (require.main === module) {
  generateSitemap(parseCliArgs(process.argv.slice(2)));
}

module.exports = {
  generateSitemap,
  generateLangSitemapXml,
  buildLangUrlEntries,
  parseCliArgs,
  normalizeUrlPath,
  loadGscMetrics,
  loadPruneSet,
  computeLowValuePaths,
};
