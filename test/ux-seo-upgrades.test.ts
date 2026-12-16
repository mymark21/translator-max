import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import languagesData from '../data/languages.json';
import { SITE_URL, canonicalUrl } from '../lib/siteConfig';
import {
  getAllLanguageMeta,
  getLanguageMeta,
  isRtlLanguage,
  searchLanguages,
  getPairLinguisticTips,
  getRelatedLanguagePairs,
} from '../lib/languageMeta';
import { GET as getRobotsTxt } from '../app/robots.txt/route';
import { GET as getLlmsTxt } from '../app/llms.txt/route';

test('siteConfig normalizes canonical URLs to www host', () => {
  assert.equal(SITE_URL, 'https://www.translatormax.com');
  assert.equal(canonicalUrl('/'), 'https://www.translatormax.com/');
  assert.equal(canonicalUrl('pricing'), 'https://www.translatormax.com/pricing');
  assert.equal(
    canonicalUrl('/lang/english-to-chinese-translator'),
    'https://www.translatormax.com/lang/english-to-chinese-translator'
  );
});

test('languageMeta covers all 65 languages in data/languages.json with complete metadata', () => {
  const allMeta = getAllLanguageMeta();
  assert.equal(languagesData.languages.length, 65);
  assert.equal(allMeta.length, 65);

  for (const lang of languagesData.languages) {
    const meta = getLanguageMeta(lang.code);
    assert.equal(meta.code, lang.code, `Missing exact code match for ${lang.code}`);
    assert.ok(meta.nativeName.length > 0, `Missing nativeName for ${lang.code}`);
    assert.ok(meta.bcp47.includes('-'), `Invalid bcp47 for ${lang.code}: ${meta.bcp47}`);
    assert.ok(meta.speakers.length > 0, `Missing speakers for ${lang.code}`);
    assert.ok(meta.family.length > 0, `Missing family for ${lang.code}`);
    assert.ok(meta.script.length > 0, `Missing script for ${lang.code}`);
    assert.ok(meta.samplePhrase.length > 5, `Missing samplePhrase for ${lang.code}`);
    assert.equal(meta.features.length, 3, `Expected 3 features for ${lang.code}`);
  }
});

test('searchLanguages matches native names and aliases', () => {
  const zhResults = searchLanguages('中文');
  assert.ok(zhResults.some((l) => l.code === 'zh'));

  const jaResults = searchLanguages('日本語');
  assert.equal(jaResults[0]?.code, 'ja');

  const esResults = searchLanguages('español');
  assert.equal(esResults[0]?.code, 'es');

  const tagalogResults = searchLanguages('tagalog');
  assert.equal(tagalogResults[0]?.code, 'tl');

  const farsiResults = searchLanguages('farsi');
  assert.equal(farsiResults[0]?.code, 'fa');
});

test('isRtlLanguage identifies RTL scripts accurately', () => {
  for (const rtlCode of ['ar', 'he', 'fa', 'ur']) {
    assert.equal(isRtlLanguage(rtlCode), true, `${rtlCode} should be RTL`);
  }
  for (const ltrCode of ['en', 'zh', 'ja', 'es', 'auto']) {
    assert.equal(isRtlLanguage(ltrCode), false, `${ltrCode} should be LTR`);
  }
});

test('getRelatedLanguagePairs returns deduplicated reverse and hub links without self-links', () => {
  const source = { code: 'en', name: 'English' };
  const target = { code: 'ja', name: 'Japanese' };
  const related = getRelatedLanguagePairs(source, target);

  assert.equal(related.reverse.href, '/lang/japanese-to-english-translator');
  assert.equal(related.fromSource.length, 5);
  assert.equal(related.toTarget.length, 5);

  const allHrefs = [
    related.reverse.href,
    ...related.fromSource.map((l) => l.href),
    ...related.toTarget.map((l) => l.href),
  ];
  assert.equal(new Set(allHrefs).size, allHrefs.length, 'Related links must be deduplicated');
  assert.ok(
    !allHrefs.includes('/lang/english-to-japanese-translator'),
    'Related links must never link to current page'
  );
});

test('getPairLinguisticTips produces 3 pair-specific tips', () => {
  const tips = getPairLinguisticTips(
    { code: 'en', name: 'English' },
    { code: 'ar', name: 'Arabic' }
  );
  assert.equal(tips.length, 3);
  assert.ok(tips[0].title.includes('Bidirectional'));
});

test('robots.txt route follows RFC 9309 scoping and canonical sitemap', async () => {
  const res = await getRobotsTxt();
  assert.equal(res.status, 200);
  const body = await res.text();
  assert.match(body, /User-agent: \*\nAllow: \/\nDisallow: \/api\//);
  assert.match(body, /Disallow: \/test\//);
  assert.ok(!body.includes('Crawl-delay'), 'Crawl-delay should be removed');
  assert.match(body, /Sitemap: https:\/\/www\.translatormax\.com\/sitemap\.xml/);
});

test('llms.txt route exposes structured GEO discovery index', async () => {
  const res = await getLlmsTxt();
  assert.equal(res.status, 200);
  const body = await res.text();
  assert.match(body, /^# Translator Max/);
  assert.match(body, /https:\/\/www\.translatormax\.com\/file\/ai-pdf-translator/);
  assert.match(body, /https:\/\/www\.translatormax\.com\/lang\/english-to-chinese-translator/);
});

test('site uses unified Navbar and Footer across /file routes without duplicate header/modal/main landmarks', () => {
  const repoRoot = process.cwd();
  const navbarSrc = fs.readFileSync(path.join(repoRoot, 'components/Navbar.tsx'), 'utf8');
  assert.equal(
    /if\s*\(\s*pathname\?\.startsWith\(['"]\/file['"]\)\s*\)/.test(navbarSrc),
    false,
    'Navbar must not hide itself on /file routes'
  );

  const fileWsSrc = fs.readFileSync(path.join(repoRoot, 'components/file/FileWorkspace.tsx'), 'utf8');
  assert.equal(fileWsSrc.includes('<header'), false, 'FileWorkspace must not render a duplicate header');
  assert.equal(fileWsSrc.includes('<footer'), false, 'FileWorkspace must not render a nested footer');
  assert.equal(fileWsSrc.includes('<main'), false, 'FileWorkspace must not render a nested main landmark');
  assert.equal(fileWsSrc.includes('<PricingModal'), false, 'FileWorkspace must rely on global LazyPricingModal');
});
