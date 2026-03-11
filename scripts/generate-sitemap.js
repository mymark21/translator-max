const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const languagesData = require('../data/languages.json');

// 读取配置
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://translatormax.com';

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
          routes.push(`/translator/${id}`);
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
      } else {
        console.log('ℹ️  temp 目录不存在，跳过译者页面扫描');
      }
    } else if (translatorSource.type === 'legacy') {
      const translatorsData = JSON.parse(fs.readFileSync(translatorSource.legacyFile, 'utf8'));
      const translators = translatorsData.translators || [];
      translators.forEach(translator => {
        routes.push(`/translator/${translator.id}`);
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
    
  } catch (error) {
    console.error('❌ 扫描动态路由时出错:', error.message);
  }
  
  return { routes, translatorIndex };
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
          // 跳过特殊目录
          if (item.startsWith('[') || item === 'api' || item === 'globals.css') {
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

// 生成 XML sitemap
function generateXMLSitemap(routes) {
  const now = new Date().toISOString();
  
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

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
    } else if (route.startsWith('/translator/')) {
      priority = '0.7';
      changefreq = 'weekly';
    } else if (route.startsWith('/blog/')) {
      priority = '0.6';
      changefreq = 'weekly';
    } else if (route.includes('/terms') || route.includes('/privacy') || route.includes('/disclaimers')) {
      priority = '0.3';
      changefreq = 'monthly';
    }
    
    xml += `
  <url>
    <loc>${baseUrl}${route}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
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
function generateSitemap() {
  console.log('🚀 开始生成站点地图...');
  
  // 收集所有路由
  const allRoutes = new Set();
  
  // 添加静态路由
  staticRoutes.forEach(route => allRoutes.add(route));
  console.log(`✅ 添加了 ${staticRoutes.length} 个静态路由`);
  
  // 添加动态路由
  const { routes: dynamicRoutes, translatorIndex } = scanDynamicRoutes();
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

    // 生成 main-sitemap.xml (静态 URL 列表)
    const mainXml = generateXMLSitemap(sortedRoutes);
    fs.writeFileSync(path.join(publicDir, 'main-sitemap.xml'), mainXml);
    console.log('✅ 成功生成 /public/main-sitemap.xml');

    // 生成 sitemap.xml (Sitemap Index，引用 main 与 lang-sitemap)
    const now = new Date().toISOString();
    const indexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${baseUrl}/main-sitemap.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/lang-sitemap.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
</sitemapindex>`;
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), indexXml);
    console.log('✅ 成功生成 /public/sitemap.xml (sitemap index)');

    // 生成 lang-sitemap.xml（静态）
    const langXml = generateLangSitemapXml();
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

function generateLangSitemapXml() {
  const today = new Date().toISOString().split('T')[0];
  const urls = [];

  // Popular pairs (higher priority)
  for (const pair of popularLanguagePairs) {
    const url = generateLanguagePairUrl(pair.source, pair.target);
    urls.push(`  <url>
    <loc>${baseUrl}${url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`);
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
      const url = generateLanguagePairUrl(src.name, dst.name);
      urls.push(`  <url>
    <loc>${baseUrl}${url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`);
    }
  }

  // Cap to 1000 like the original route
  const limited = urls.slice(0, 1000).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${limited}
</urlset>`;
}
if (require.main === module) {
  generateSitemap();
}

module.exports = { generateSitemap }; 
