const fs = require('fs');
const path = require('path');

console.log('🧪 测试站点地图生成系统...\n');

// 测试 1: 检查生成的文件是否存在
console.log('📁 检查生成的文件:');
const publicDir = path.join(process.cwd(), 'public');
const files = ['sitemap.xml', 'sitemap.txt', 'robots.txt'];

files.forEach(file => {
  const filePath = path.join(publicDir, file);
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    console.log(`   ✅ ${file} - ${(stats.size / 1024).toFixed(1)}KB`);
  } else {
    console.log(`   ❌ ${file} - 文件不存在`);
  }
});

// 测试 2: 验证 XML sitemap 格式
console.log('\n🔍 验证 XML sitemap:');
try {
  const xmlContent = fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8');
  
  // 检查基本 XML 结构
  if (xmlContent.includes('<?xml version="1.0" encoding="UTF-8"?>')) {
    console.log('   ✅ XML 声明正确');
  }
  
  if (xmlContent.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
    console.log('   ✅ XML 命名空间正确');
  }
  
  // 统计 URL 数量
  const urlCount = (xmlContent.match(/<url>/g) || []).length;
  console.log(`   ✅ 包含 ${urlCount} 个 URL`);
  
  // 检查关键页面
  const keyPages = ['/', '/translators', '/create'];
  keyPages.forEach(page => {
    if (xmlContent.includes(`<loc>https://translatormax.com${page}</loc>`)) {
      console.log(`   ✅ 包含关键页面: ${page}`);
    } else {
      console.log(`   ⚠️  缺少关键页面: ${page}`);
    }
  });
  
} catch (error) {
  console.log(`   ❌ XML 解析错误: ${error.message}`);
}

// 测试 3: 验证 robots.txt
console.log('\n🤖 验证 robots.txt:');
try {
  const robotsContent = fs.readFileSync(path.join(publicDir, 'robots.txt'), 'utf8');
  
  if (robotsContent.includes('User-agent: *')) {
    console.log('   ✅ User-agent 声明正确');
  }
  
  if (robotsContent.includes('Sitemap: https://translatormax.com/sitemap.xml')) {
    console.log('   ✅ Sitemap 引用正确');
  }
  
  if (robotsContent.includes('Disallow: /api/')) {
    console.log('   ✅ API 路由禁用正确');
  }
  
} catch (error) {
  console.log(`   ❌ robots.txt 读取错误: ${error.message}`);
}

// 测试 4: 验证 TXT sitemap
console.log('\n📄 验证 TXT sitemap:');
try {
  const txtContent = fs.readFileSync(path.join(publicDir, 'sitemap.txt'), 'utf8');
  const lines = txtContent.trim().split('\n');
  
  console.log(`   ✅ TXT sitemap 包含 ${lines.length} 行`);
  
  // 检查格式
  const validUrls = lines.filter(line => line.startsWith('https://translatormax.com/'));
  console.log(`   ✅ 有效 URL: ${validUrls.length}/${lines.length}`);
  
} catch (error) {
  console.log(`   ❌ TXT sitemap 读取错误: ${error.message}`);
}

console.log('\n🎉 测试完成！');
console.log('\n💡 提示:');
console.log('   - 要重新生成站点地图，运行: npm run generate-sitemap');
console.log('   - 构建时会自动生成: npm run build');
console.log('   - 动态 API 路由: /sitemap.xml 和 /robots.txt'); 