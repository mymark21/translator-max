const fs = require('fs');
const path = require('path');

const targetFile = path.join(
  process.cwd(),
  'node_modules',
  'next',
  'dist',
  'compiled',
  'browserslist',
  'index.js'
);

const warningText =
  'console.warn("[baseline-browser-mapping] The data in this module is over two months old.  To ensure accurate Baseline data, please update: `npm i baseline-browser-mapping@latest -D`");';

const patchMarker = 'if(!process.env.BASELINE_BROWSER_MAPPING_IGNORE_OLD_DATA&&!process.env.BROWSERSLIST_IGNORE_OLD_DATA&&';

if (!fs.existsSync(targetFile)) {
  console.log('ℹ️  Next browserslist bundle not found, skipping patch');
  process.exit(0);
}

let source = fs.readFileSync(targetFile, 'utf8');

const originalPattern =
  /(\d+<\(new Date\)\.setMonth\(\(new Date\)\.getMonth\(\)-2\))&&console\.warn\("\[baseline-browser-mapping\] The data in this module is over two months old\.  To ensure accurate Baseline data, please update: `npm i baseline-browser-mapping@latest -D`"\);/;

const malformedPattern =
  /\(!process\.env\.BASELINE_BROWSER_MAPPING_IGNORE_OLD_DATA&&!process\.env\.BROWSERSLIST_IGNORE_OLD_DATA&&(\d+<\(new Date\)\.setMonth\(\(new Date\)\.getMonth\(\)-2\))&&\)console\.warn\("\[baseline-browser-mapping\] The data in this module is over two months old\.  To ensure accurate Baseline data, please update: `npm i baseline-browser-mapping@latest -D`"\);/;

const replacement =
  `if(!process.env.BASELINE_BROWSER_MAPPING_IGNORE_OLD_DATA&&!process.env.BROWSERSLIST_IGNORE_OLD_DATA&&$1)${warningText}`;

if (source.includes(patchMarker)) {
  console.log('✅ Next browserslist warning patch already applied');
  process.exit(0);
}

if (malformedPattern.test(source)) {
  source = source.replace(malformedPattern, replacement);
  fs.writeFileSync(targetFile, source);
  console.log('✅ Repaired malformed Next browserslist warning patch');
  process.exit(0);
}

if (originalPattern.test(source)) {
  source = source.replace(originalPattern, replacement);
  fs.writeFileSync(targetFile, source);
  console.log('✅ Patched Next browserslist baseline warning guard');
  process.exit(0);
}

console.log('ℹ️  Next browserslist warning pattern not found, skipping patch');
