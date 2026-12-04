import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSnapshot, saveSnapshot } from '../utils/offlineCache.js';

test('offlineCache: loadSnapshot returns null gracefully when indexedDB is unavailable', async () => {
  const res = await loadSnapshot('missing_key');
  assert.equal(res, null);
});

test('offlineCache: saveSnapshot resolves without throwing when indexedDB is unavailable', async () => {
  await assert.doesNotReject(() => saveSnapshot('test_key', { ok: true }));
});
