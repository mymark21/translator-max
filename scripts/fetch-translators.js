// 加载环境变量
require('dotenv').config({ path: '.env.local' });
require('dotenv').config(); // 也加载 .env 文件作为备用

const fs = require('fs');
const path = require('path');

// 配置 - 必须通过环境变量提供
const CONFIG = {
  NOCODB_API_BASE: process.env.NOCODB_API_BASE,
  NOCODB_TOKEN: process.env.NOCODB_TOKEN,
  TRANSLATORS_TABLE_ID: process.env.TRANSLATORS_TABLE_ID,
  TRANSLATORS_VIEW_ID: process.env.TRANSLATORS_VIEW_ID,
};

// 验证必需的环境变量
function validateEnvironmentVariables() {
  const required = [
    { key: 'NOCODB_API_BASE', value: CONFIG.NOCODB_API_BASE },
    { key: 'NOCODB_TOKEN', value: CONFIG.NOCODB_TOKEN },
    { key: 'TRANSLATORS_TABLE_ID', value: CONFIG.TRANSLATORS_TABLE_ID },
    { key: 'TRANSLATORS_VIEW_ID', value: CONFIG.TRANSLATORS_VIEW_ID }
  ];
  
  const missing = required.filter(item => !item.value).map(item => item.key);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Please check your .env.local file.`);
  }
}

const OUTPUT_FILE = path.join(__dirname, '../data/translators-setting.json');
const BACKUP_FILE = path.join(__dirname, '../data/translators-setting.backup.json');
const RAW_DATA_DUMP_FILE = path.join(__dirname, '../data/raw-nocodb-translators.temp.json'); // 新增：临时原始数据文件路径

// 将NocoDBRecord转换为Translator格式
function mapNocoDBRecordToTranslator(record) {
  // 跳过关键字段为null的记录
  if (!record.slug || !record.name || !record.description) {
    console.log(`⚠️  Skipping record with missing fields: slug=${record.slug}, name=${record.name}, description=${record.description ? 'present' : 'null'}`);
    return null;
  }

  return {
    id: record.slug,
    name: record.name,
    description: record.description,
    shortDescription: record.shortdescription || '',
    // 不需要 imageSrc，因为使用 geopattern 动态生成
    promptTemplate: record.prompttemplate || ''
  };
}

// 验证数据格式
function validateTranslatorData(translators) {
  if (!Array.isArray(translators)) {
    throw new Error('Translators data must be an array');
  }

  for (const translator of translators) {
    if (!translator.id || !translator.name || !translator.description) {
      throw new Error(`Invalid translator data: missing required fields for ${translator.id || 'unknown'}`);
    }
  }

  return true;
}

// 从API获取单页数据
async function fetchTranslatorsPage(offset, limit) {
  const url = `${CONFIG.NOCODB_API_BASE}/tables/${CONFIG.TRANSLATORS_TABLE_ID}/records?offset=${offset}&limit=${limit}&where=&viewId=${CONFIG.TRANSLATORS_VIEW_ID}`;
  
  const fetch = (await import('node-fetch')).default;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'xc-token': CONFIG.NOCODB_TOKEN,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error('Error Body:', errorBody);
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }

  return await response.json();
}

// 从API获取全量数据
async function fetchTranslatorsFromAPI() {
  console.log('🔄 Starting full data fetch from NocoDB API...');
  
  const pageSize = 50; // 每页获取数量，从100改为50
  let offset = 0;
  let allRawNocoDBRecords = []; // 收集原始NocoDB记录
  let totalFetched = 0;
  let pageCount = 0;

  try {
    while (true) {
      pageCount++;
      console.log(`📄 Fetching page ${pageCount} (offset: ${offset}, limit: ${pageSize})...`);
      
      const data = await fetchTranslatorsPage(offset, pageSize);
      
      if (!data.list || data.list.length === 0) {
        console.log('📭 No more data available, stopping fetch');
        break;
      }

      // 直接将获取到的原始记录添加到数组
      allRawNocoDBRecords = allRawNocoDBRecords.concat(data.list);
      totalFetched += data.list.length;

      console.log(`✅ Page ${pageCount}: fetched ${data.list.length} records (total: ${totalFetched})`);

      // 检查是否还有更多数据
      if (data.pageInfo) {
        console.log(`📊 Page info: total rows: ${data.pageInfo.totalRows}, current page: ${data.pageInfo.page}, isLastPage: ${data.pageInfo.isLastPage}`);
        
        // 如果是最后一页，停止获取
        if (data.pageInfo.isLastPage || data.list.length < pageSize) {
          console.log('🏁 Reached last page, stopping fetch');
          break;
        }
      } else {
        // 如果没有pageInfo，通过返回的数据量判断
        if (data.list.length < pageSize) {
          console.log('🏁 Returned less than page size, assuming last page');
          break;
        }
      }

      // 更新offset用于下一页
      offset += pageSize;

      // 添加小延迟避免过于频繁的API调用
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`🎉 Successfully fetched ${totalFetched} raw records from ${pageCount} pages`);

    // 新增：保存原始数据到临时文件
    try {
      console.log(`💾 Saving ${allRawNocoDBRecords.length} raw NocoDB records to ${RAW_DATA_DUMP_FILE}...`);
      fs.writeFileSync(RAW_DATA_DUMP_FILE, JSON.stringify(allRawNocoDBRecords, null, 2), 'utf8');
      console.log(`✅ Successfully saved raw data to ${RAW_DATA_DUMP_FILE}`);
    } catch (writeError) {
      console.error(`❌ Failed to write raw data to ${RAW_DATA_DUMP_FILE}:`, writeError.message);
      // 即使写入失败，也尝试继续处理，但告知用户
    }

    // 现在进行映射
    const allTranslators = allRawNocoDBRecords.map(mapNocoDBRecordToTranslator).filter(translator => translator !== null);
    
    console.log(`🔍 Filtering results: ${allRawNocoDBRecords.length} raw records → ${allTranslators.length} valid translators`);
    console.log(`⚠️  Skipped ${allRawNocoDBRecords.length - allTranslators.length} records with missing required fields`);
    
    return allTranslators;
    
  } catch (error) {
    console.error('❌ Failed to fetch from API:', error.message);
    
    // 如果API获取失败，尝试保存已获取的部分原始数据
    if (allRawNocoDBRecords.length > 0) {
      try {
        console.log(`💾 Saving ${allRawNocoDBRecords.length} partially fetched raw NocoDB records to ${RAW_DATA_DUMP_FILE} due to earlier API error...`);
        fs.writeFileSync(RAW_DATA_DUMP_FILE, JSON.stringify(allRawNocoDBRecords, null, 2), 'utf8');
        console.log(`✅ Successfully saved partial raw data to ${RAW_DATA_DUMP_FILE}`);
      } catch (writeError) {
        console.error(`❌ Failed to write partial raw data to ${RAW_DATA_DUMP_FILE}:`, writeError.message);
      }
    }
    throw error;
  }
}

// 创建备份
function createBackup() {
  if (fs.existsSync(OUTPUT_FILE)) {
    console.log('📦 Creating backup of existing data...');
    fs.copyFileSync(OUTPUT_FILE, BACKUP_FILE);
  }
}

// 恢复备份
function restoreBackup() {
  if (fs.existsSync(BACKUP_FILE)) {
    console.log('🔄 Restoring from backup...');
    fs.copyFileSync(BACKUP_FILE, OUTPUT_FILE);
    fs.unlinkSync(BACKUP_FILE);
  }
}

// 保存数据到文件
function saveTranslatorsData(translators) {
  const data = {
    translators: translators,
    metadata: {
      lastUpdated: new Date().toISOString(),
      source: 'nocodb-api',
      version: '1.0',
      totalCount: translators.length
    }
  };

  console.log('💾 Saving translators data to file...');
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(data, null, 2), 'utf8');
  console.log(`✅ Successfully saved ${translators.length} translators to ${OUTPUT_FILE}`);
}

// 主函数
async function main() {
  console.log('🚀 Starting translator data fetch process...');
  
  // 检查是否跳过API调用（用于本地开发）
  if (process.env.SKIP_TRANSLATOR_FETCH === 'true') {
    console.log('⏭️  Skipping translator fetch (SKIP_TRANSLATOR_FETCH=true)');
    return;
  }
  // 当启用临时数据源时，跳过生成大型 JSON
  if (process.env.USE_TEMP_TRANSLATOR_DATA === 'true') {
    console.log('⏭️  Skipping translator fetch (USE_TEMP_TRANSLATOR_DATA=true)');
    return;
  }

  try {
    // 验证环境变量
    validateEnvironmentVariables();
    // 创建备份
    createBackup();

    // 从API获取数据
    const translators = await fetchTranslatorsFromAPI();

    // 验证数据
    validateTranslatorData(translators);

    // 保存数据
    saveTranslatorsData(translators);

    // 清理备份
    if (fs.existsSync(BACKUP_FILE)) {
      fs.unlinkSync(BACKUP_FILE);
    }

    console.log('🎉 Translator data fetch completed successfully!');
    
  } catch (error) {
    console.error('💥 Error during translator fetch:', error.message);
    
    // 恢复备份
    restoreBackup();
    
    // 提示用户检查原始数据转储文件
    console.log(`ℹ️  Please check the raw data dump file for debugging: ${RAW_DATA_DUMP_FILE}`);
    
    // 检查是否是构建过程
    if (process.env.CI || process.env.VERCEL) {
      console.log('⚠️  In CI/deployment environment, continuing with existing data...');
      // 在CI环境中不要失败，使用现有数据继续构建
      process.exit(0);
    } else {
      // 在本地开发环境中可以失败
      process.exit(1);
    }
  }
}

// 如果是直接运行此脚本
if (require.main === module) {
  main();
}

module.exports = { main, fetchTranslatorsFromAPI, validateTranslatorData }; 
