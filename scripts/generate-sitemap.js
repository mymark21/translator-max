const fs = require('fs');
const path = require('path');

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
  '/sitemap'
];

// 动态路由扫描函数
function scanDynamicRoutes() {
  const routes = [];
  
  try {
    // 读取译者数据
    const translatorsData = JSON.parse(fs.readFileSync('data/translators-setting.json', 'utf8'));
    const translators = translatorsData.translators || [];
    
    // 为每个译者生成路由
    translators.forEach(translator => {
      routes.push(`/translator/${translator.id}`);
    });
    
    // 生成字母过滤页面路由 (a-z 和 special)
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
    letters.forEach(letter => {
      routes.push(`/translators/startwith/${letter}`);
    });
    routes.push('/translators/startwith/special');
    
    console.log(`✅ 扫描到 ${translators.length} 个译者页面`);
    console.log(`✅ 扫描到 ${letters.length + 1} 个字母过滤页面`);
    
  } catch (error) {
    console.error('❌ 扫描动态路由时出错:', error.message);
  }
  
  return routes;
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
    } else if (route === '/translators' || route === '/create') {
      priority = '0.8';
      changefreq = 'daily';
    } else if (route.startsWith('/translator/')) {
      priority = '0.7';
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
  const dynamicRoutes = scanDynamicRoutes();
  dynamicRoutes.forEach(route => allRoutes.add(route));
  console.log(`✅ 添加了 ${dynamicRoutes.length} 个动态路由`);
  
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
    // 生成 XML sitemap
    const xmlSitemap = generateXMLSitemap(sortedRoutes);
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xmlSitemap);
    console.log('✅ 成功生成 /public/sitemap.xml');
    
    // 生成 TXT sitemap
    const txtSitemap = generateTXTSitemap(sortedRoutes);
    fs.writeFileSync(path.join(publicDir, 'sitemap.txt'), txtSitemap);
    console.log('✅ 成功生成 /public/sitemap.txt');
    
    // 生成 robots.txt 并包含 sitemap 引用
    const robotsTxt = `User-agent: *
Allow: /

# Sitemaps
Sitemap: ${baseUrl}/sitemap.xml

# 禁止访问 API 路由
Disallow: /api/
Disallow: /_next/
Disallow: /admin/
`;
    
    fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt);
    console.log('✅ 成功生成 /public/robots.txt');
    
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
if (require.main === module) {
  generateSitemap();
}

module.exports = { generateSitemap }; 