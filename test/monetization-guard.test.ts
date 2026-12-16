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

test('post-tool and in-content slots lock exact standard sizes instead of format="auto"', () => {
  const files = [
    'app/page.tsx',
    'app/lang/[slug]/ClientLanguagePairPage.tsx',
    'app/translator/page-helpers.tsx',
    'app/translator/[id]/ClientTranslatorPage.tsx',
  ];
  for (const rel of files) {
    const source = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    assert.ok(
      source.includes('sizes={AD_SIZES.BANNER}'),
      `${rel} must lock post-tool slot to AD_SIZES.BANNER (300x250 -> 728x90)`
    );
    assert.equal(
      source.includes('format="auto"'),
      false,
      `${rel} must not use format="auto" (it lets Google expand the slot unpredictably)`
    );
    assert.equal(
      source.includes('min-h-[250px] sm:min-h-[100px]'),
      false,
      `${rel} must not rely on fluid min-height classes for post-tool slot`
    );
  }

  const inContent = [
    ['app/translator/page-helpers.tsx', 'TRANSLATOR_IN_CONTENT'],
    ['app/lang/[slug]/ClientLanguagePairPage.tsx', 'LANG_IN_CONTENT'],
    ['app/page.tsx', 'HOME_MID_CONTENT'],
  ] as const;
  for (const [rel, slot] of inContent) {
    const source = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    const idx = source.indexOf(slot);
    assert.ok(idx > -1, `${rel} must keep ${slot}`);
    assert.ok(
      source.slice(idx, idx + 220).includes('sizes={AD_SIZES.BANNER}'),
      `${rel} ${slot} must be locked to exact banner sizes`
    );
  }
});

test('AdSlot renders official exact-size CSS per breakpoint with single-frame fit-content wrapper', () => {
  const adSlotSrc = fs.readFileSync(path.join(repoRoot, 'components/ads/AdSlot.tsx'), 'utf8');
  assert.ok(adSlotSrc.includes('buildExactSizeCss'), 'AdSlot must build inline exact-size CSS');
  assert.ok(adSlotSrc.includes('adsbygoogle_exact_'), 'AdSlot must use a unique exact-size class');
  assert.ok(adSlotSrc.includes('@media (min-width:1024px)'), 'AdSlot must support the lg breakpoint override');
  assert.ok(
    adSlotSrc.includes('data-ad-format={exactClass ? undefined : format}'),
    'exact-size units must omit data-ad-format'
  );
  assert.ok(
    adSlotSrc.includes('data-full-width-responsive={exactClass ? undefined : responsive ? "true" : "false"}'),
    'exact-size units must omit data-full-width-responsive'
  );
  assert.ok(adSlotSrc.includes('rootMargin: "80px"'));
  assert.ok(adSlotSrc.includes('fit-content'), 'exact-size AdSlot must tightly hug its creative without oversized outer box');
});

test('desktop enforces single sticky 300x250 right sidebar with no left rail and no 600px vertical rail', () => {
  assert.equal(
    fs.existsSync(path.join(repoRoot, 'components/ads/DesktopLeftAdRail.tsx')),
    false,
    'Left 300x600 ad rail must be retired to enforce single-sticky-ad UX'
  );

  const desktopPages = [
    'app/page.tsx',
    'app/translator/page-helpers.tsx',
    'app/lang/[slug]/ClientLanguagePairPage.tsx',
    'app/translator/[id]/ClientTranslatorPage.tsx',
  ];
  for (const rel of desktopPages) {
    const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    assert.equal(src.includes('DesktopLeftAdRail'), false, `${rel} must not mount DesktopLeftAdRail`);
    assert.equal(src.includes('2xl:max-w-[1760px]'), false, `${rel} must stay aligned on max-w-7xl grid`);
    assert.ok(src.includes('sizes={AD_SIZES.RECTANGLE}'), `${rel} right sidebar must use 300x250 rectangle`);
    assert.equal(src.includes('minHeight={600}'), false, `${rel} must not request a 600px sidebar`);
    assert.ok(src.includes('xl:w-[314px]'), `${rel} right sidebar must fit the 300px creative inside the frame`);
  }

  const blogPostSrc = fs.readFileSync(path.join(repoRoot, 'components/blog/BlogPost.tsx'), 'utf8');
  assert.equal(blogPostSrc.includes('minHeight={600}'), false, 'BlogPost sidebar must not request a 600px rail');
  assert.ok(blogPostSrc.includes('sizes={AD_SIZES.RECTANGLE}'), 'BlogPost sidebar must use 300x250 rectangle');

  const homeSrc = fs.readFileSync(path.join(repoRoot, 'app/page.tsx'), 'utf8');
  assert.equal(homeSrc.includes('HOME_LOWER_CONTENT'), false, 'Low-viewability HOME_LOWER_CONTENT should be pruned');
});

test('floating ShareFab is retired while 3-layer share entry points remain', () => {
  const layoutSrc = fs.readFileSync(path.join(repoRoot, 'app/layout.tsx'), 'utf8');
  assert.equal(layoutSrc.includes('ShareFab'), false, 'Layout must not mount the floating ShareFab rail');
  assert.equal(
    fs.existsSync(path.join(repoRoot, 'components/share/ShareFab.tsx')),
    false,
    'Retired ShareFab component should be removed'
  );

  const promptSrc = fs.readFileSync(path.join(repoRoot, 'components/share/SharePrompt.tsx'), 'utf8');
  assert.equal(promptSrc.includes('react-share'), false, 'SharePrompt must not pull react-share into initial bundle');
  assert.ok(promptSrc.includes('twitter.com/intent/tweet'));
  assert.ok(promptSrc.includes('Copy Link'));

  const navbarSrc = fs.readFileSync(path.join(repoRoot, 'components/Navbar.tsx'), 'utf8');
  assert.ok(navbarSrc.includes('openShare'));
});
