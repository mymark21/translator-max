#!/usr/bin/env node
/**
 * Zero-dependency UI lint for Translator Max.
 *
 * Checks app/ and components/ (.ts, .tsx, .css), excluding components/_archived/
 * and *.backup.* files:
 *   a) Tailwind v4-only invalid utilities: shadow-2xs, shadow-xs, backdrop-blur-xs
 *   b) Legacy mismatched brand blue utilities (bg/text/border/ring/from/via/to/decoration-blue-NNN,
 *      including hover:/focus:/focus-visible:/active:/group-hover: variants)
 *   c) Legacy raw gray utilities (bg/text/border/divide/ring/from/via/to/placeholder-gray-NNN)
 *   d) Unprotected dual-pane flex row layouts in translator components
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SCAN_DIRS = ['app', 'components'];
const EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

const V4_UTILITY_RE = /\b(?:shadow-2xs|shadow-xs|backdrop-blur-xs)\b/g;
const LEGACY_BLUE_RE = /\b(?:(?:hover|focus|focus-visible|active|group-hover):)*(?:bg|text|border|ring|from|via|to|decoration)-blue-[0-9]{2,3}\b/g;
const LEGACY_GRAY_RE = /\b(?:(?:hover|focus|focus-visible|active|group-hover):)*(?:bg|text|border|divide|ring|from|via|to|placeholder)-gray-[0-9]{2,3}\b/g;

// Third-party brand button allowlist: Facebook social buttons are allowed to use
// Facebook's brand blue. Only lines that are clearly the Facebook share button.
function isAllowedLegacyBlue(relPath, line) {
  const normalized = relPath.split(path.sep).join('/');
  if (!/(^|\/)components\/share\/(SharePrompt|ShareSheet)\.tsx$/.test(normalized)) {
    return false;
  }
  // Facebook brand button in SharePrompt networks array.
  return /bg-blue-600\b/.test(line) && /hover:bg-blue-700\b/.test(line);
}

function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_archived' || entry.name === 'node_modules') continue;
      walk(full, out);
    } else if (entry.isFile()) {
      if (entry.name.includes('.backup.')) continue;
      if (!EXTENSIONS.has(path.extname(entry.name))) continue;
      out.push(full);
    }
  }
}

function isTranslatorComponent(relPath) {
  const normalized = relPath.split(path.sep).join('/');
  return /(^|\/)(components|app)\/.*(Translator|Translation|Workspace|Pdf)/i.test(normalized);
}

function lintFile(fullPath, violations) {
  const relPath = path.relative(ROOT, fullPath);
  const content = fs.readFileSync(fullPath, 'utf8');
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNo = i + 1;

    // Rule a: Tailwind v4-only utilities.
    V4_UTILITY_RE.lastIndex = 0;
    let m;
    while ((m = V4_UTILITY_RE.exec(line)) !== null) {
      violations.push({
        rule: 'tailwind-v4-utility',
        file: relPath,
        line: lineNo,
        message: `invalid Tailwind v4 utility "${m[0]}" (use shadow-sm / shadow-card / backdrop-blur-sm)`,
      });
    }

    // Rule b: legacy blue-* utilities (except allowlisted Facebook button).
    LEGACY_BLUE_RE.lastIndex = 0;
    while ((m = LEGACY_BLUE_RE.exec(line)) !== null) {
      if (isAllowedLegacyBlue(relPath, line)) continue;
      violations.push({
        rule: 'legacy-blue',
        file: relPath,
        line: lineNo,
        message: `legacy brand blue utility "${m[0]}" (use indigo-* / slate-*)`,
      });
    }

    // Rule c: legacy raw gray-* utilities.
    LEGACY_GRAY_RE.lastIndex = 0;
    while ((m = LEGACY_GRAY_RE.exec(line)) !== null) {
      violations.push({
        rule: 'legacy-gray',
        file: relPath,
        line: lineNo,
        message: `legacy raw gray utility "${m[0]}" (use slate-*)`,
      });
    }

    // Rule d: unprotected dual-pane flex row.
    if (/\blg:flex-row\b/.test(line)) {
      const isDualPaneWrapper =
        /\bmin-h-0\b/.test(line) && /\bflex\b/.test(line) && /\bflex-col\b/.test(line);

      let unprotectedPane = false;
      if (isTranslatorComponent(relPath)) {
        // Look ahead for flex-1 panes missing min-w-0.
        const windowEnd = Math.min(lines.length, i + 8);
        for (let j = i + 1; j < windowEnd; j++) {
          const candidate = lines[j];
          if (/\bflex-1\b/.test(candidate) && !/\bmin-w-0\b/.test(candidate)) {
            unprotectedPane = true;
            break;
          }
          // Stop at the closing/opening of an unrelated block.
          if (/^\s*<\/(div|section|main)>/.test(candidate) && j > i + 1) break;
        }
      }

      if (isDualPaneWrapper || unprotectedPane) {
        violations.push({
          rule: 'dual-pane-flex-row',
          file: relPath,
          line: lineNo,
          message:
            'unprotected dual-pane flex row (use grid grid-cols-1 lg:grid-cols-2 with min-w-0 on both panes)',
        });
      }
    }
  }
}

function main() {
  const files = [];
  for (const dir of SCAN_DIRS) {
    walk(path.join(ROOT, dir), files);
  }
  files.sort();

  const violations = [];
  for (const file of files) {
    lintFile(file, violations);
  }

  const counts = {
    'tailwind-v4-utility': 0,
    'legacy-blue': 0,
    'legacy-gray': 0,
    'dual-pane-flex-row': 0,
  };
  for (const v of violations) {
    counts[v.rule] = (counts[v.rule] || 0) + 1;
  }

  for (const v of violations) {
    console.log(`${v.file}:${v.line}: [${v.rule}] ${v.message}`);
  }

  console.log('');
  console.log(`UI lint scanned ${files.length} files in app/ and components/.`);
  console.log(`  tailwind-v4-utility  : ${counts['tailwind-v4-utility']}`);
  console.log(`  legacy-blue          : ${counts['legacy-blue']}`);
  console.log(`  legacy-gray          : ${counts['legacy-gray']}`);
  console.log(`  dual-pane-flex-row   : ${counts['dual-pane-flex-row']}`);
  console.log(`  TOTAL               : ${violations.length}`);

  process.exit(violations.length > 0 ? 1 : 0);
}

main();
