import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTranslationCacheKey,
  clearTranslationCache,
  getCachedTranslation,
  setCachedTranslation,
} from '../lib/translationCache';

test('translationCache stores and retrieves exact translation by key', () => {
  clearTranslationCache();
  const key = buildTranslationCacheKey({
    sourceCode: 'en',
    targetCode: 'zh',
    tone: 'formal',
    context: 'SaaS UI button',
    text: 'Save changes',
  });
  assert.equal(getCachedTranslation(key), null);
  setCachedTranslation(key, '保存更改');
  assert.equal(getCachedTranslation(key), '保存更改');
});

test('buildTranslationCacheKey separates tone, context, target, and exact whitespace', () => {
  clearTranslationCache();
  const k1 = buildTranslationCacheKey({
    sourceCode: 'en',
    targetCode: 'es',
    tone: 'formal',
    context: '',
    text: 'Hello',
  });
  const k2 = buildTranslationCacheKey({
    sourceCode: 'en',
    targetCode: 'es',
    tone: 'casual',
    context: '',
    text: 'Hello',
  });
  const k3 = buildTranslationCacheKey({
    sourceCode: 'en',
    targetCode: 'es',
    tone: 'formal',
    context: 'greeting',
    text: 'Hello',
  });
  const k4 = buildTranslationCacheKey({
    sourceCode: 'en',
    targetCode: 'es',
    tone: 'formal',
    context: '',
    text: 'Hello ',
  });
  assert.notEqual(k1, k2);
  assert.notEqual(k1, k3);
  assert.notEqual(k1, k4);
});

test('translationCache evicts oldest entry using LRU policy', () => {
  clearTranslationCache();
  setCachedTranslation('k1', 'v1', 2);
  setCachedTranslation('k2', 'v2', 2);
  // Touch k1 so it becomes most recently used
  assert.equal(getCachedTranslation('k1'), 'v1');
  // Adding k3 with limit 2 must evict k2, keeping k1 and k3
  setCachedTranslation('k3', 'v3', 2);
  assert.equal(getCachedTranslation('k2'), null);
  assert.equal(getCachedTranslation('k1'), 'v1');
  assert.equal(getCachedTranslation('k3'), 'v3');
});
