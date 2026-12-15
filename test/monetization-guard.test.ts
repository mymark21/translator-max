import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import AD_CONFIG from '../lib/adConfig';
import {
  PRO_HINT_KEY,
  AUTH_HINT_KEY,
  shouldHideAdContainer,
  shouldLoadAdSense,
  shouldMountAdUnit,
} from '../lib/adGuard';

test('shouldLoadAdSense strictly enforces fail-closed Pro & resolution gates', () => {
  assert.equal(shouldLoadAdSense({ isPro: true, resolved: true, statusError: false }), false);
  assert.equal(shouldLoadAdSense({ isPro: true, resolved: false, statusError: false }), false);
  assert.equal(shouldLoadAdSense({ isPro: false, resolved: false, statusError: false }), false);
  assert.equal(shouldLoadAdSense({ isPro: false, resolved: true, statusError: true }), false);
  assert.equal(shouldLoadAdSense({ isPro: false, resolved: true, statusError: false }), true);
});

test('shouldMountAdUnit refuses Pro, unresolved, errored, suppressed, and placeholder states', () => {
  assert.equal(
    shouldMountAdUnit({
      isPro: true,
      resolved: true,
      statusError: false,
      suppressed: false,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: false,
      statusError: false,
      suppressed: false,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: true,
      suppressed: false,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: false,
      suppressed: true,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: false,
      suppressed: false,
      isPlaceholder: true,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: false,
      suppressed: false,
      isPlaceholder: false,
    }),
    true
  );
});

test('shouldHideAdContainer hides DOM for Pro members, status errors, and creator-suppressed slots', () => {
  assert.equal(shouldHideAdContainer({ isPro: true, statusError: false, suppressed: false }), true);
  assert.equal(shouldHideAdContainer({ isPro: false, statusError: true, suppressed: false }), true);
  assert.equal(shouldHideAdContainer({ isPro: false, statusError: false, suppressed: true }), true);
  assert.equal(shouldHideAdContainer({ isPro: false, statusError: false, suppressed: false }), false);
  assert.equal(PRO_HINT_KEY, 'tm:pro_hint');
  assert.equal(AUTH_HINT_KEY, 'tm:auth_hint');
});

test('AD_CONFIG exposes valid publisher client ID and non-empty numeric slot IDs', () => {
  assert.match(AD_CONFIG.CLIENT_ID, /^ca-pub-\d+$/);
  const slotEntries = Object.entries(AD_CONFIG.SLOTS);
  assert.ok(slotEntries.length >= 13, `Expected >= 13 slots, got ${slotEntries.length}`);
  for (const [name, id] of slotEntries) {
    assert.match(id, /^\d+$/, `Slot ${name} must have a non-empty numeric AdSense unit ID`);
  }
});

const repoRoot = process.cwd();

test('translator page renders unified TRANSLATOR_AFTER_TOOL before LazyCommentSection without xl:hidden', () => {
  const source = fs.readFileSync(path.join(repoRoot, 'app/translator/page-helpers.tsx'), 'utf8');
  const adIdx = source.indexOf('slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL}');
  const commentsIdx = source.indexOf('<LazyCommentSection');
  assert.ok(adIdx > -1, 'TRANSLATOR_AFTER_TOOL must be present');
  assert.ok(commentsIdx > -1, 'LazyCommentSection must be present');
  assert.ok(adIdx < commentsIdx, 'TRANSLATOR_AFTER_TOOL must render BEFORE LazyCommentSection');
  assert.equal(source.includes('xl:hidden'), false, 'Post-tool ad slot must not be xl:hidden');
});

test('TranslationArea avoids bloated min-h-[300px] on mobile empty output', () => {
  const source = fs.readFileSync(path.join(repoRoot, 'components/TranslationArea.tsx'), 'utf8');
  assert.equal(source.includes('min-h-[300px]'), false);
});

test('post-tool slots enable auto format and mobile 250px -> sm 100px responsive height', () => {
  const files = [
    'app/page.tsx',
    'app/lang/[slug]/ClientLanguagePairPage.tsx',
    'app/translator/page-helpers.tsx',
    'app/translator/[id]/ClientTranslatorPage.tsx',
  ];
  for (const rel of files) {
    const source = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    assert.ok(
      source.includes('minHeightClassName="min-h-[250px] sm:min-h-[100px]"'),
      `${rel} must configure mobile 250px -> sm 100px post-tool slot height`
    );
    assert.ok(
      source.includes('format="auto"'),
      `${rel} must use format="auto" for post-tool slot`
    );
  }
});

test('wide-desktop dual 300x600 companion rails and tightened Active View rootMargin are configured', () => {
  const leftRail = fs.readFileSync(path.join(repoRoot, 'components/ads/DesktopLeftAdRail.tsx'), 'utf8');
  assert.ok(leftRail.includes('TRANSLATOR_DESKTOP_SIDEBAR_LEFT'));
  assert.ok(leftRail.includes('shouldHideAdContainer'));

  const adSlotSrc = fs.readFileSync(path.join(repoRoot, 'components/ads/AdSlot.tsx'), 'utf8');
  assert.ok(adSlotSrc.includes('rootMargin: "80px"'));

  const desktopPages = [
    'app/page.tsx',
    'app/translator/page-helpers.tsx',
    'app/lang/[slug]/ClientLanguagePairPage.tsx',
  ];
  for (const rel of desktopPages) {
    const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    assert.ok(src.includes('<DesktopLeftAdRail'), `${rel} must mount DesktopLeftAdRail`);
    assert.ok(src.includes('2xl:max-w-[1760px]'), `${rel} must widen container at 2xl for dual rails`);
    assert.ok(src.includes('minHeight={600}'), `${rel} must use 300x600 desktop right sidebar`);
  }

  const homeSrc = fs.readFileSync(path.join(repoRoot, 'app/page.tsx'), 'utf8');
  assert.equal(homeSrc.includes('HOME_LOWER_CONTENT'), false, 'Low-viewability HOME_LOWER_CONTENT should be pruned');
});

test('3-layer viral share compensation avoids right ad rail overlap and zero-bloat direct intents', () => {
  const fabSrc = fs.readFileSync(path.join(repoRoot, 'components/share/ShareFab.tsx'), 'utf8');
  assert.ok(fabSrc.includes('min-[1920px]:flex'), 'ShareFab must wait for >=1920px so it never overlaps 2xl right 300x600 rail');

  const promptSrc = fs.readFileSync(path.join(repoRoot, 'components/share/SharePrompt.tsx'), 'utf8');
  assert.equal(promptSrc.includes('react-share'), false, 'SharePrompt must not pull react-share into initial bundle');
  assert.ok(promptSrc.includes('twitter.com/intent/tweet'));
  assert.ok(promptSrc.includes('Copy Link'));

  const navbarSrc = fs.readFileSync(path.join(repoRoot, 'components/Navbar.tsx'), 'utf8');
  assert.ok(navbarSrc.includes('openShare'));
});
