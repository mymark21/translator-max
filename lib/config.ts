// API配置 - 必须通过环境变量提供
export const API_CONFIG = {
  NOCODB_API_BASE: process.env.NOCODB_API_BASE || '',
  NOCODB_TOKEN: process.env.NOCODB_TOKEN || '',
  TRANSLATORS_TABLE_ID: process.env.TRANSLATORS_TABLE_ID || '',
  TRANSLATORS_VIEW_ID: process.env.TRANSLATORS_VIEW_ID || '',
} as const;

// 缓存配置
export const CACHE_CONFIG = {
  TRANSLATOR_CACHE_DURATION: parseInt(process.env.TRANSLATOR_CACHE_DURATION || '300000'), // 5分钟
  ENABLE_CACHE: process.env.ENABLE_TRANSLATOR_CACHE !== 'false', // 默认启用缓存
} as const;

// 应用配置
export const APP_CONFIG = {
  USE_DYNAMIC_DATA: process.env.USE_DYNAMIC_TRANSLATOR_DATA === 'true', // 默认使用静态数据，需要明确启用动态数据
  ENABLE_API_FALLBACK: process.env.ENABLE_API_FALLBACK !== 'false', // 默认启用API降级
  USE_TEMP_TRANSLATOR_DATA: process.env.USE_TEMP_TRANSLATOR_DATA === 'true', // 使用 migrate_temp/translator_data 作为文案真源
} as const; 
