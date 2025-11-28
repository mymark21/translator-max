#!/usr/bin/env node
/*
  Extracts `hyperTranslator` subtree from data/ui-locales.json into
  data/ui-locales-hyper.json and removes it from the main file.
*/
const fs = require('fs');
const path = require('path');

const mainPath = path.join(__dirname, '..', 'data', 'ui-locales.json');
const hyperPath = path.join(__dirname, '..', 'data', 'ui-locales-hyper.json');

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJSON(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

function run() {
  const main = readJSON(mainPath);
  const hyper = fs.existsSync(hyperPath) ? readJSON(hyperPath) : {};

  let movedCount = 0;

  for (const locale of Object.keys(main)) {
    const block = main[locale];
    if (!block || typeof block !== 'object') continue;
    if ('hyperTranslator' in block) {
      const ht = block['hyperTranslator'];
      if (ht && typeof ht === 'object') {
        if (!hyper[locale] || typeof hyper[locale] !== 'object') hyper[locale] = {};
        hyper[locale]['hyperTranslator'] = ht;
        delete block['hyperTranslator'];
        movedCount++;
      } else {
        // Remove falsy/invalid subtree just in case
        delete block['hyperTranslator'];
      }
    }
  }

  writeJSON(mainPath, main);
  writeJSON(hyperPath, hyper);

  console.log(`✅ Migrated hyperTranslator blocks for ${movedCount} locales.`);
}

run();

