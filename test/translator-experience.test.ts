import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PUBLIC_CATEGORY_IDS,
  TRANSLATOR_CATEGORIES,
  classifyTranslator,
  getCategoryBySlug,
  getTranslatorExperience,
  type TranslatorCategoryId,
} from '../lib/translatorExperience';

function loadAllMigrateTranslators(): Array<{ id: string; name: string; shortDescription: string }> {
  const baseDir = path.join(process.cwd(), 'migrate_temp', 'translator_data');
  const entries = fs.readdirSync(baseDir, { withFileTypes: true });
  const results: Array<{ id: string; name: string; shortDescription: string }> = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const enPath = path.join(baseDir, entry.name, 'en.json');
    if (!fs.existsSync(enPath)) continue;
    const parsed = JSON.parse(fs.readFileSync(enPath, 'utf8')) as {
      name?: string;
      shortDescription?: string;
    };
    results.push({
      id: entry.name,
      name: parsed.name ?? entry.name,
      shortDescription: parsed.shortDescription ?? '',
    });
  }

  return results;
}

test('TRANSLATOR_CATEGORIES enforces exact isEntertainment policy and public category list', () => {
  assert.deepEqual(PUBLIC_CATEGORY_IDS, [
    'historical',
    'fictional',
    'dialect',
    'slang',
    'converter',
    'creative',
  ]);

  const expectedEntertainment: Record<TranslatorCategoryId, boolean> = {
    historical: false,
    dialect: false,
    converter: false,
    general: false,
    fictional: true,
    slang: true,
    creative: true,
  };

  for (const [id, isEntertainment] of Object.entries(expectedEntertainment) as Array<
    [TranslatorCategoryId, boolean]
  >) {
    const meta = TRANSLATOR_CATEGORIES[id];
    assert.ok(meta, `Missing category meta for ${id}`);
    assert.equal(meta.id, id);
    assert.equal(meta.isEntertainment, isEntertainment, `Unexpected isEntertainment for ${id}`);
  }
});

test('getCategoryBySlug resolves known category slugs and returns undefined for unknown slugs', () => {
  for (const id of Object.keys(TRANSLATOR_CATEGORIES) as TranslatorCategoryId[]) {
    const meta = TRANSLATOR_CATEGORIES[id];
    assert.equal(getCategoryBySlug(meta.slug)?.id, id);
    assert.equal(getCategoryBySlug(`  ${meta.slug.toUpperCase()}  `)?.id, id);
  }
  assert.equal(getCategoryBySlug('non-existent-category'), undefined);
});

test('classifyTranslator handles ordering, edge cases, and token boundaries accurately', () => {
  const cases: Array<[string, string, TranslatorCategoryId]> = [
    ['arabic-numbers-translator', 'English to Arabic Numbers Converter (123 to ١٢٣)', 'converter'],
    ['pig-latin-translator', 'Pig Latin Translator', 'converter'],
    ['latin-american-spanish-translator', 'Latin American Spanish Translator', 'dialect'],
    ['old-english-translator', 'Old English Translator', 'historical'],
    ['old-english-to-modern-english-translator', 'Old English To Modern English Translator', 'historical'],
    ['modern-english-to-old-english-translator', 'Modern English To Old English Translator', 'historical'],
    ['shakespearean-translator', 'Shakespearean Translator', 'historical'],
    ['prussian-translator', 'Prussian Translator', 'historical'],
    ['1800s-english-translator', '1800S English Translator', 'historical'],
    ['cybertronian-translator', 'Cybertronian Translator', 'fictional'],
    ['sindarin-elvish-translator', 'Sindarin Elvish Translator', 'fictional'],
    ['khuzdul-translator', 'Khuzdul Translator', 'fictional'],
    ['undertale-gaster-translator', 'Undertale Gaster Translator', 'fictional'],
    ['kryptonian-translator', 'Kryptonian Translator', 'fictional'],
    ['high-gothic-warhammer-40k-translator', 'High Gothic Warhammer 40K Translator', 'fictional'],
    ['fremen-translator', 'Fremen Translator', 'fictional'],
    ['teochew-translator', 'Teochew Translator', 'dialect'],
    ['hokkien-translator', 'Hokkien Translator', 'dialect'],
    ['bicol-to-tagalog-translator', 'Bicol to Tagalog Translator', 'dialect'],
    ['tagalog-bicol-translator', 'Tagalog to Bicol Translator', 'dialect'],
    ['st-lucian-creole-translator', 'St Lucian Creole Translator', 'dialect'],
    ['argentinian-spanish-translator', 'English to Argentinian Translator', 'dialect'],
    ['akateko-translator', 'Akateko Translator', 'dialect'],
    ['hood-slang-translator', 'Hood Slang Translator', 'slang'],
    ['google-translated-100-times-translator', 'Google Translated 100 Times Translator', 'creative'],
    ['google-translate-1000-times-translator', 'Google Translate 1000 Times Translator', 'creative'],
    ['flower-translator', 'Flower Translator', 'creative'],
    ['anime-language-japanese-translator', 'Anime Language Japanese Translator', 'creative'],
    ['demonic-translator', 'Demonic Translator', 'fictional'],
  ];

  for (const [id, name, expected] of cases) {
    assert.equal(classifyTranslator(id, name), expected, `Expected ${id} to classify as ${expected}`);
  }
});

test('curated top-traffic translators expose authentic pairs, reverse links, TTS flags, and SEO overrides', () => {
  const curatedIds = [
    'old-english-translator',
    'old-english-to-modern-english-translator',
    'modern-english-to-old-english-translator',
    'shakespearean-translator',
    'cybertronian-translator',
    'arabic-numbers-translator',
    'teochew-translator',
    'hood-slang-translator',
    'sindarin-elvish-translator',
    'hokkien-translator',
    'prussian-translator',
    'khuzdul-translator',
    'bicol-to-tagalog-translator',
    'tagalog-bicol-translator',
    'anime-language-japanese-translator',
    'flower-translator',
    'st-lucian-creole-translator',
    'undertale-gaster-translator',
    'google-translated-100-times-translator',
    'google-translate-1000-times-translator',
    '100-times-translator',
    'argentinian-spanish-translator',
    '1800s-english-translator',
  ];

  for (const id of curatedIds) {
    const profile = getTranslatorExperience(id, id);
    assert.ok(profile.sourceLabel.length > 0, `Missing sourceLabel for ${id}`);
    assert.ok(profile.targetLabel.length > 0, `Missing targetLabel for ${id}`);
    assert.equal(profile.tryPills.length, 3, `Expected 3 tryPills for ${id}`);
    assert.equal(profile.samplePairs.length, 4, `Expected 4 curated samplePairs for ${id}`);
    assert.ok(profile.styleModes.length >= 3, `Expected styleModes for ${id}`);
    assert.equal(profile.isEntertainment, profile.category.isEntertainment);
  }

  // Verified reverse links
  assert.equal(
    getTranslatorExperience('old-english-translator', 'Old English Translator').reverseSlug,
    'old-english-to-modern-english-translator',
  );
  assert.equal(
    getTranslatorExperience(
      'old-english-to-modern-english-translator',
      'Old English To Modern English Translator',
    ).reverseSlug,
    'modern-english-to-old-english-translator',
  );
  assert.equal(
    getTranslatorExperience(
      'modern-english-to-old-english-translator',
      'Modern English To Old English Translator',
    ).reverseSlug,
    'old-english-to-modern-english-translator',
  );
  assert.equal(
    getTranslatorExperience('bicol-to-tagalog-translator', 'Bicol to Tagalog Translator').reverseSlug,
    'tagalog-bicol-translator',
  );
  assert.equal(
    getTranslatorExperience('tagalog-bicol-translator', 'Tagalog to Bicol Translator').reverseSlug,
    'bicol-to-tagalog-translator',
  );

  // Authentic TTS gating
  assert.equal(getTranslatorExperience('old-english-translator', 'Old English Translator').ttsBcp47, null);
  assert.equal(getTranslatorExperience('sindarin-elvish-translator', 'Sindarin Elvish Translator').ttsBcp47, null);
  assert.equal(getTranslatorExperience('arabic-numbers-translator', 'Arabic Numbers').ttsBcp47, null);
  assert.equal(getTranslatorExperience('teochew-translator', 'Teochew Translator').ttsBcp47, null);
  assert.equal(getTranslatorExperience('hokkien-translator', 'Hokkien Translator').ttsBcp47, null);
  assert.equal(
    getTranslatorExperience('old-english-to-modern-english-translator', 'Old English To Modern English').ttsBcp47,
    'en-US',
  );
  assert.equal(
    getTranslatorExperience('anime-language-japanese-translator', 'Anime Language Japanese').ttsBcp47,
    'ja-JP',
  );
  assert.equal(
    getTranslatorExperience('bicol-to-tagalog-translator', 'Bicol to Tagalog Translator').ttsBcp47,
    'fil-PH',
  );
  assert.equal(
    getTranslatorExperience('argentinian-spanish-translator', 'English to Argentinian').ttsBcp47,
    'es-AR',
  );

  // SEO overrides for high-impression/low-CTR targets
  for (const highImpId of [
    'arabic-numbers-translator',
    'bicol-to-tagalog-translator',
    'hokkien-translator',
    'old-english-translator',
    'cybertronian-translator',
    'sindarin-elvish-translator',
    'hood-slang-translator',
    'teochew-translator',
    'shakespearean-translator',
    'prussian-translator',
    'khuzdul-translator',
  ]) {
    const seo = getTranslatorExperience(highImpId, highImpId).seoOverride;
    assert.ok(seo?.title && seo.title.length > 15, `Expected seoOverride.title for ${highImpId}`);
    assert.ok(
      seo?.description && seo.description.length > 40,
      `Expected seoOverride.description for ${highImpId}`,
    );
  }
});

test('uncurated translators parse source/target cleanly and never fabricate samplePairs', () => {
  const pairProfile = getTranslatorExperience(
    'akkadian-to-english-translator',
    'Akkadian To English Translator',
  );
  assert.equal(pairProfile.category.id, 'historical');
  assert.equal(pairProfile.sourceLabel, 'Akkadian');
  assert.equal(pairProfile.targetLabel, 'English');
  assert.equal(pairProfile.reverseSlug, 'akkadian-translator');
  assert.equal(pairProfile.ttsBcp47, 'en-US');
  assert.deepEqual(pairProfile.samplePairs, []);
  assert.equal(pairProfile.tryPills.length, 3);

  const singleProfile = getTranslatorExperience(
    'yoda-speak-translator',
    'Yoda Speak Translator',
  );
  assert.equal(singleProfile.category.id, 'fictional');
  assert.equal(singleProfile.sourceLabel, 'English');
  assert.equal(singleProfile.targetLabel, 'Yoda Speak');
  assert.equal(singleProfile.ttsBcp47, null);
  assert.deepEqual(singleProfile.samplePairs, []);
  assert.equal(singleProfile.tryPills.length, 3);
  assert.equal(singleProfile.isEntertainment, true);
});

test('all 665 translators in migrate_temp/translator_data classify cleanly with valid profiles and existing reverseSlugs', () => {
  const all = loadAllMigrateTranslators();
  assert.ok(all.length >= 660, `Expected >= 660 translators, got ${all.length}`);

  const allIds = new Set(all.map((item) => item.id));
  const categoryCounts: Record<TranslatorCategoryId, number> = {
    historical: 0,
    fictional: 0,
    dialect: 0,
    slang: 0,
    converter: 0,
    creative: 0,
    general: 0,
  };

  for (const item of all) {
    const profile = getTranslatorExperience(item.id, item.name, item.shortDescription);
    categoryCounts[profile.category.id] += 1;

    assert.ok(profile.sourceLabel.length > 0, `Empty sourceLabel for ${item.id}`);
    assert.ok(profile.targetLabel.length > 0, `Empty targetLabel for ${item.id}`);
    assert.equal(profile.tryPills.length, 3, `Expected 3 tryPills for ${item.id}`);
    assert.ok(profile.styleModes.length >= 3, `Expected >= 3 styleModes for ${item.id}`);
    assert.equal(profile.isEntertainment, profile.category.isEntertainment);

    if (profile.reverseSlug) {
      assert.ok(
        allIds.has(profile.reverseSlug),
        `reverseSlug "${profile.reverseSlug}" on "${item.id}" does not exist in translator_data`,
      );
      assert.notEqual(profile.reverseSlug, item.id, `Self reverseSlug on ${item.id}`);
    }
  }

  for (const catId of PUBLIC_CATEGORY_IDS) {
    assert.ok(categoryCounts[catId] >= 30, `Expected healthy count for ${catId}, got ${categoryCounts[catId]}`);
  }
  assert.ok(categoryCounts.general < 25, `Expected minimal general fallbacks, got ${categoryCounts.general}`);
});
