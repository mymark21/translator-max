const fs = require('fs');
const path = require('path');

console.log('🧪 测试站点地图生成系统...\n');

// 测试 1: 检查生成的静态文件是否存在
console.log('📁 检查生成的静态文件:');
const publicDir = path.join(process.cwd(), 'public');
const staticFiles = ['sitemap.txt'];

staticFiles.forEach(file => {
  const filePath = path.join(publicDir, file);
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    console.log(`   ✅ ${file} - ${(stats.size / 1024).toFixed(1)}KB`);
  } else {
    console.log(`   ❌ ${file} - 文件不存在`);
  }
});

console.log('\n📡 动态 API 路由:');
console.log('   ℹ️  /sitemap.xml - 通过 app/sitemap.xml/route.ts 提供');
console.log('   ℹ️  /robots.txt - 通过 app/robots.txt/route.ts 提供');

// 测试 2: 验证 TXT sitemap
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
console.log('   - 要重新生成 TXT sitemap，运行: npm run generate-sitemap');
console.log('   - 构建时会自动生成: npm run build');
console.log('   - 访问动态 API 路由: http://localhost:3000/sitemap.xml 和 http://localhost:3000/robots.txt');
console.log('   - XML sitemap 和 robots.txt 始终保持最新（动态生成）'); 