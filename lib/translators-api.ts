import { Translator } from '../types';
import { API_CONFIG, CACHE_CONFIG, APP_CONFIG } from './config';

// 验证API配置
function validateAPIConfig() {
  const required: (keyof typeof API_CONFIG)[] = ['NOCODB_API_BASE', 'NOCODB_TOKEN', 'TRANSLATORS_TABLE_ID', 'TRANSLATORS_VIEW_ID'];
  const missing = required.filter(key => !API_CONFIG[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required API configuration: ${missing.join(', ')}. Please check your environment variables.`);
  }
}

// 缓存相关
let cachedTranslators: Translator[] | null = null;
let cacheTimestamp: number = 0;

interface NocoDBRecord {
  pg_id: number;
  slug: string;
  name: string;
  shortdescription: string;
  description: string;
  prompttemplate: string;
  [key: string]: any;
}

interface NocoDBResponse {
  list: NocoDBRecord[];
  pageInfo: {
    totalRows: number;
    page: number;
    pageSize: number;
    isFirstPage: boolean;
    isLastPage: boolean;
  };
}

// 将NocoDBRecord转换为Translator
function mapNocoDBRecordToTranslator(record: NocoDBRecord): Translator {
  return {
    id: record.slug,
    name: record.name,
    description: record.description,
    shortDescription: record.shortdescription,
    // 不需要 imageSrc，因为使用 geopattern 动态生成
    promptTemplate: record.prompttemplate
  };
}

// 从API获取单页数据
async function fetchTranslatorsPage(offset: number, limit: number): Promise<NocoDBResponse> {
  const url = `${API_CONFIG.NOCODB_API_BASE}/tables/${API_CONFIG.TRANSLATORS_TABLE_ID}/records?offset=${offset}&limit=${limit}&where=&viewId=${API_CONFIG.TRANSLATORS_VIEW_ID}`;
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'xc-token': API_CONFIG.NOCODB_TOKEN,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }

  return await response.json();
}

// 从NocoDE API获取全量translators数据
async function fetchTranslatorsFromAPI(): Promise<Translator[]> {
  try {
    // 验证API配置
    validateAPIConfig();
    
    const pageSize = 100;
    let offset = 0;
    let allTranslators: Translator[] = [];
    let totalFetched = 0;

    console.log('🔄 Starting full data fetch from NocoDB API...');

    while (true) {
      const data = await fetchTranslatorsPage(offset, pageSize);
      
      if (!data.list || data.list.length === 0) {
        console.log('📭 No more data available, stopping fetch');
        break;
      }

      const translators = data.list.map(mapNocoDBRecordToTranslator);
      allTranslators = allTranslators.concat(translators);
      totalFetched += data.list.length;

      console.log(`✅ Fetched ${data.list.length} records (total: ${totalFetched})`);

      // 检查是否还有更多数据
      if (data.pageInfo?.isLastPage || data.list.length < pageSize) {
        console.log('🏁 Reached last page, stopping fetch');
        break;
      }

      offset += pageSize;
      
      // 添加小延迟避免过于频繁的API调用
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`🎉 Successfully fetched ${totalFetched} translators from API`);
    return allTranslators;
  } catch (error) {
    console.error('Failed to fetch translators from API:', error);
    throw error;
  }
}

// 获取后备静态数据
async function getFallbackTranslators(): Promise<Translator[]> {
  // 使用本地 temp 目录作为后备
  try {
    const fs = await import('fs');
    const path = await import('path');
    const baseDir = path.join(process.cwd(), 'migrate_temp', 'translator_data');
    if (!fs.existsSync(baseDir)) return [];
    const ids = fs.readdirSync(baseDir, { withFileTypes: true })
      .filter((d: any) => d.isDirectory())
      .map((d: any) => d.name);
    const list: Translator[] = [];
    ids.forEach((id: string) => {
      try {
        const enPath = path.join(baseDir, id, 'en.json');
        if (!fs.existsSync(enPath)) return;
        const en = JSON.parse(fs.readFileSync(enPath, 'utf-8')) as any;
        list.push({
          id: en.id || id,
          name: en.name || id,
          shortDescription: en.shortDescription || '',
          description: en.description || '',
        } as Translator);
      } catch {}
    });
    return list;
  } catch (error) {
    console.error('Failed to load fallback data:', error);
    return [];
  }
}

// 主要的获取函数 - 带缓存和降级机制
export async function getTranslators(forceRefresh: boolean = false): Promise<Translator[]> {
  const now = Date.now();
  
  // 检查缓存是否有效
  if (!forceRefresh && cachedTranslators && (now - cacheTimestamp) < CACHE_CONFIG.TRANSLATOR_CACHE_DURATION) {
    return cachedTranslators;
  }

  try {
    // 尝试从API获取数据
    const translators = await fetchTranslatorsFromAPI();
    
    // 更新缓存
    cachedTranslators = translators;
    cacheTimestamp = now;
    
    return translators;
  } catch (error) {
    console.warn('API fetch failed, falling back to static data:', error);
    
    // 如果有缓存数据，返回缓存数据
    if (cachedTranslators) {
      return cachedTranslators;
    }
    
    // 最后的降级方案：返回静态数据
    return getFallbackTranslators();
  }
}

// 根据ID获取单个translator
export async function getTranslatorById(id: string): Promise<Translator | undefined> {
  const translators = await getTranslators();
  return translators.find(translator => translator.id === id);
}

// 获取所有translators（别名，保持兼容性）
export async function getAllTranslators(): Promise<Translator[]> {
  return getTranslators();
}

// 获取prompt template
export async function getPromptTemplate(id: string): Promise<string | undefined> {
  const translator = await getTranslatorById(id);
  return translator?.promptTemplate;
}

// 手动刷新缓存
export function clearTranslatorsCache(): void {
  cachedTranslators = null;
  cacheTimestamp = 0;
}

// 检查API连接状态
export async function checkAPIStatus(): Promise<boolean> {
  try {
    const url = `${API_CONFIG.NOCODB_API_BASE}/tables/${API_CONFIG.TRANSLATORS_TABLE_ID}/records?offset=0&limit=1&where=&viewId=${API_CONFIG.TRANSLATORS_VIEW_ID}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'xc-token': API_CONFIG.NOCODB_TOKEN,
      }
    });
    return response.ok;
  } catch {
    return false;
  }
} 
