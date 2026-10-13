#!/usr/bin/env node
/**
 * One-off maintenance script: rebuild data/translator-locales.json from
 * the actual locale JSON files present under migrate_temp/translator_data/<id>/.
 *
 * Only locales supported by the app (SUPPORTED_TRANSLATOR_LOCALES, excluding the
 * default `en`) are recorded. Ids are sorted alphabetically; each locale array is
 * sorted alphabetically.
 *
 * Usage: node scripts/rebuild-translator-locales.js
 */
const fs = require('fs');
const path = require('path');

const SUPPORTED_TRANSLATOR_LOCALES = ['en', 'es', 'zh-tw', 'de', 'fr', 'it', 'pt', 'ja', 'ko'];
const DEFAULT_TRANSLATOR_LOCALE = 'en';

const baseDir = path.join(process.cwd(), 'migrate_temp', 'translator_data');
const outputFile = path.join(process.cwd(), 'data', 'translator-locales.json');

function main() {
  if (!fs.existsSync(baseDir)) {
    console.error(`❌ 未找到目录: ${baseDir}`);
    process.exit(1);
  }

  const ids = fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const result = {};

  for (const id of ids) {
    const dir = path.join(baseDir, id);
    const files = fs.readdirSync(dir);
    const locales = new Set();

    for (const file of files) {
      const match = file.match(/^(.*)\.json$/i);
      if (!match) continue;
      const locale = match[1].toLowerCase();
      if (!SUPPORTED_TRANSLATOR_LOCALES.includes(locale)) continue;
      if (locale === DEFAULT_TRANSLATOR_LOCALE) continue;
      locales.add(locale);
    }

    if (locales.size > 0) {
      result[id] = Array.from(locales).sort();
    }
  }

  fs.writeFileSync(outputFile, `${JSON.stringify(result, null, 2)}\n`);

  const idCount = Object.keys(result).length;
  const urlCount = Object.values(result).reduce((sum, arr) => sum + arr.length, 0);
  console.log(`✅ 已重建 ${path.relative(process.cwd(), outputFile)}`);
  console.log(`   有非 en 本地化的 id: ${idCount}`);
  console.log(`   本地化 URL 总数(不含默认 en): ${urlCount}`);
}

main();
