#!/usr/bin/env node
/**
 * 301 重定向审计脚本
 * ---------------------------------------------------------------------------
 * 校验 data/redirects.json：
 *   1. JSON 可解析、结构合法（必需审计字段 / 类型 / 路径格式 / 日期格式）
 *   2. source 唯一，无重复
 *   3. 无自指（A -> A）与死循环（A -> B -> A / 更长环）
 *   4. destination 目标页确实存在于数据源（migrate_temp/translator_data/<slug>/<locale>.json）
 *   5. 额外信息：source 是否真实存在、是否存在重定向链（destination 自身又是 source）
 *
 * 用法：node scripts/audit-redirects.js
 * 退出码：0 = 通过；1 = 存在错误（error）
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REDIRECTS_PATH = path.join(ROOT, 'data', 'redirects.json');
const DATA_DIR = path.join(ROOT, 'migrate_temp', 'translator_data');

// 与 lib/translatorLocalesCore.ts 的 SUPPORTED_TRANSLATOR_LOCALES 保持一致
const DEFAULT_LOCALE = 'en';
const NON_DEFAULT_LOCALES = ['es', 'zh-tw', 'de', 'fr', 'it', 'pt', 'ja', 'ko'];
const ALL_LOCALES = [DEFAULT_LOCALE, ...NON_DEFAULT_LOCALES];
const ALLOWED_TYPES = ['typo_fix', 'low_traffic', 'low_ctr', 'merge', 'content_migration', 'other'];

const errors = [];
const warnings = [];
const infos = [];

// source 无对应本地化文件（防御性重定向）的聚合统计，避免刷屏
let sourceLocaleMissingCount = 0;
const sourceLocaleMissingExamples = [];

function fail(msg) {
  errors.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}
function info(msg) {
  infos.push(msg);
}

function stripTrailingSlash(p) {
  return p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p;
}

/**
 * 解析 /translator/<slug> 或 /translator/<locale>/<slug>
 * 返回 { locale, slug } 或 null（非 translator 路径 / 格式非法）
 */
function parseTranslatorPath(p) {
  const clean = stripTrailingSlash(p);
  const parts = clean.split('/').filter(Boolean);
  if (parts[0] !== 'translator') return null;
  if (parts.length === 2) return { locale: DEFAULT_LOCALE, slug: parts[1] };
  if (parts.length === 3 && NON_DEFAULT_LOCALES.includes(parts[1])) {
    return { locale: parts[1], slug: parts[2] };
  }
  return null;
}

function pageExists(locale, slug) {
  const file = path.join(DATA_DIR, slug, `${locale}.json`);
  return fs.existsSync(file);
}

function loadRedirects() {
  if (!fs.existsSync(REDIRECTS_PATH)) {
    fail(`未找到数据文件：${path.relative(ROOT, REDIRECTS_PATH)}`);
    return null;
  }
  let raw;
  try {
    raw = fs.readFileSync(REDIRECTS_PATH, 'utf-8');
  } catch (e) {
    fail(`读取 ${path.relative(ROOT, REDIRECTS_PATH)} 失败：${e.message}`);
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    fail(`JSON 解析失败：${e.message}`);
    return null;
  }
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed && parsed.redirects) ? parsed.redirects : null;
  if (!list) {
    fail('顶层结构必须是数组，或包含 redirects 数组的对象。');
    return null;
  }
  return list;
}

function validateEntry(entry, idx) {
  const at = `#${idx}`;
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    fail(`${at} 条目不是对象。`);
    return;
  }
  // 必需审计字段
  for (const field of ['source', 'destination', 'permanent', 'type', 'reason', 'addedAt', 'enabled']) {
    if (!(field in entry)) fail(`${at} 缺少必需审计字段 "${field}"。`);
  }
  // source / destination
  if (typeof entry.source !== 'string' || !entry.source.startsWith('/')) {
    fail(`${at} source 必须是以 "/" 开头的字符串：${JSON.stringify(entry.source)}`);
  }
  if (typeof entry.destination !== 'string' || !entry.destination.startsWith('/')) {
    fail(`${at} destination 必须是以 "/" 开头的字符串：${JSON.stringify(entry.destination)}`);
  }
  // 类型
  if (typeof entry.permanent !== 'boolean') fail(`${at} permanent 必须是布尔值。`);
  if (typeof entry.enabled !== 'boolean') fail(`${at} enabled 必须是布尔值。`);
  if (typeof entry.reason !== 'string' || entry.reason.trim() === '') fail(`${at} reason 不能为空。`);
  if (typeof entry.addedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.addedAt)) {
    fail(`${at} addedAt 必须是 YYYY-MM-DD 格式：${JSON.stringify(entry.addedAt)}`);
  }
  if (entry.type !== undefined && !ALLOWED_TYPES.includes(entry.type)) {
    warn(`${at} type "${entry.type}" 不在已知枚举 ${ALLOWED_TYPES.join(' / ')} 内。`);
  }
  // 路径语义
  const src = typeof entry.source === 'string' ? parseTranslatorPath(entry.source) : null;
  if (typeof entry.source === 'string' && entry.source.startsWith('/') && !src) {
    warn(`${at} source "${entry.source}" 非标准 /translator/... 路径，跳过数据源存在性校验。`);
  }
  const dst = typeof entry.destination === 'string' ? parseTranslatorPath(entry.destination) : null;
  if (typeof entry.destination === 'string' && entry.destination.startsWith('/') && !dst) {
    warn(`${at} destination "${entry.destination}" 非标准 /translator/... 路径，跳过数据源存在性校验。`);
  }
  return { src, dst };
}

function main() {
  console.log('=== 301 Redirect Audit ===');
  console.log(`数据文件: ${path.relative(ROOT, REDIRECTS_PATH)}\n`);

  const list = loadRedirects();
  if (!list) return finish();

  console.log(`共加载 ${list.length} 条重定向规则。\n`);

  const seenSources = new Map();
  const parsedEntries = [];

  list.forEach((entry, idx) => {
    const parsed = validateEntry(entry, idx);
    parsedEntries.push({ entry, parsed, idx });

    if (typeof entry.source === 'string') {
      const key = stripTrailingSlash(entry.source);
      if (seenSources.has(key)) {
        fail(`source 重复：${entry.source}（#${seenSources.get(key)} 与 #${idx}）`);
      } else {
        seenSources.set(key, idx);
      }
    }
  });

  // 自指 / 数据源存在性
  for (const { entry, parsed, idx } of parsedEntries) {
    if (typeof entry.source === 'string' && entry.source === entry.destination) {
      fail(`#${idx} 自指重定向：${entry.source} -> ${entry.destination}`);
    }
    // destination 目标页必须存在于数据源
    if (parsed && parsed.dst) {
      if (!pageExists(parsed.dst.locale, parsed.dst.slug)) {
        fail(`#${idx} destination 目标页不存在于数据源：${entry.destination}（缺少 ${parsed.dst.slug}/${parsed.dst.locale}.json）`);
      }
    }
    // source 真实存在性（信息级，不阻断）
    if (parsed && parsed.src) {
      if (!pageExists(parsed.src.locale, parsed.src.slug)) {
        sourceLocaleMissingCount += 1;
        if (sourceLocaleMissingExamples.length < 3) sourceLocaleMissingExamples.push(entry.source);
      }
    }
  }

  // 死循环 / 重定向链
  const graph = new Map();
  for (const { entry } of parsedEntries) {
    if (typeof entry.source === 'string' && typeof entry.destination === 'string') {
      graph.set(stripTrailingSlash(entry.source), stripTrailingSlash(entry.destination));
    }
  }
  for (const start of graph.keys()) {
    const seen = new Set();
    let cur = start;
    const chain = [cur];
    while (graph.has(cur)) {
      if (seen.has(cur)) {
        fail(`检测到死循环重定向：${[...chain, cur].join(' -> ')}`);
        break;
      }
      seen.add(cur);
      cur = graph.get(cur);
      chain.push(cur);
    }
    // 链：destination 自身又是另一个 source（非环）
    if (chain.length > 2) {
      warn(`重定向链（多跳，建议压平）：${chain.join(' -> ')}`);
    }
  }

  return finish();
}

function finish() {
  console.log('--- 结果 ---');
  if (sourceLocaleMissingCount) {
    console.log(
      `\n[INFO] ${sourceLocaleMissingCount} 条 source 无对应本地化文件（防御性重定向，预期）：` +
        `如 ${sourceLocaleMissingExamples.join('、')}${sourceLocaleMissingCount > sourceLocaleMissingExamples.length ? ' …' : ''}`,
    );
  }
  if (infos.length) {
    console.log(`\n[INFO] ${infos.length} 条：`);
    infos.forEach((m) => console.log(`  - ${m}`));
  }
  if (warnings.length) {
    console.log(`\n[WARN] ${warnings.length} 条：`);
    warnings.forEach((m) => console.log(`  - ${m}`));
  }
  if (errors.length) {
    console.log(`\n[ERROR] ${errors.length} 条：`);
    errors.forEach((m) => console.log(`  - ${m}`));
    console.log('\n审计未通过 ❌');
    process.exit(1);
  }
  console.log('\n审计通过 ✅');
  process.exit(0);
}

main();
