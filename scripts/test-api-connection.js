// 测试 NocoDB API 连接
require('dotenv').config({ path: '.env.local' });
require('dotenv').config();

const CONFIG = {
  NOCODB_API_BASE: process.env.NOCODB_API_BASE,
  NOCODB_TOKEN: process.env.NOCODB_TOKEN,
  TRANSLATORS_TABLE_ID: process.env.TRANSLATORS_TABLE_ID,
  TRANSLATORS_VIEW_ID: process.env.TRANSLATORS_VIEW_ID,
};

console.log('🔍 Checking environment variables...');
console.log('NOCODB_API_BASE:', CONFIG.NOCODB_API_BASE ? '✅ Set' : '❌ Missing');
console.log('NOCODB_TOKEN:', CONFIG.NOCODB_TOKEN ? '✅ Set' : '❌ Missing');
console.log('TRANSLATORS_TABLE_ID:', CONFIG.TRANSLATORS_TABLE_ID ? '✅ Set' : '❌ Missing');
console.log('TRANSLATORS_VIEW_ID:', CONFIG.TRANSLATORS_VIEW_ID ? '✅ Set' : '❌ Missing');

async function testAPIConnection() {
  try {
    // 构建测试URL（获取第1页，限制1条记录）
    const testUrl = `${CONFIG.NOCODB_API_BASE}/tables/${CONFIG.TRANSLATORS_TABLE_ID}/records?offset=0&limit=1&viewId=${CONFIG.TRANSLATORS_VIEW_ID}`;
    console.log('\n🔗 Testing API URL:', testUrl);
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'xc-token': CONFIG.NOCODB_TOKEN,
        'Content-Type': 'application/json'
      }
    });

    console.log('\n📡 Response status:', response.status, response.statusText);
    console.log('📄 Response headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorBody = await response.text();
      console.log('❌ Error response body:', errorBody);
      return;
    }

    const data = await response.json();
    console.log('\n✅ Success! Sample response structure:');
    console.log('- Total records found:', data.pageInfo?.totalRows || 'Unknown');
    console.log('- Records in this page:', data.list?.length || 0);
    
    if (data.list && data.list.length > 0) {
      console.log('\n📋 First record fields:');
      const firstRecord = data.list[0];
      Object.keys(firstRecord).forEach(key => {
        const value = firstRecord[key];
        const preview = typeof value === 'string' && value.length > 50 
          ? value.substring(0, 50) + '...' 
          : value;
        console.log(`  - ${key}: ${preview}`);
      });
    }

  } catch (error) {
    console.error('\n💥 Connection test failed:', error.message);
  }
}

testAPIConnection(); 