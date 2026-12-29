import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRateLimiter,
  createTtlCache,
  evaluateDeviceCapabilities,
  paginateItems,
  resolveLocalCampusQuery,
  validateUploadFile,
} from './perf';
import { INITIAL_CAMPUS_STATE } from '../data/demoCampus';

test('evaluateDeviceCapabilities flags low-end devices and data saver', () => {
  const low = evaluateDeviceCapabilities({
    hardwareConcurrency: 4,
    deviceMemory: 2,
    saveData: true,
    viewportWidth: 390,
  });
  assert.equal(low.isLowEnd, true);
  assert.equal(low.shouldDefaultLite, true);
  assert.equal(low.isMobile, true);
  assert.equal(low.recommendedDpr, 1);
  assert.equal(low.maxFps, 30);

  const high = evaluateDeviceCapabilities({
    hardwareConcurrency: 10,
    deviceMemory: 16,
    saveData: false,
    effectiveType: '4g',
    reducedMotion: false,
    viewportWidth: 1440,
  });
  assert.equal(high.isLowEnd, false);
  assert.equal(high.shouldDefaultLite, false);
  assert.equal(high.recommendedDpr, 1.75);
});

test('resolveLocalCampusQuery handles common DSATM questions locally', () => {
  const metro = resolveLocalCampusQuery('Which Namma Metro station is closest to DSATM?', INITIAL_CAMPUS_STATE);
  assert.ok(metro);
  assert.match(metro.reply, /Vajarahalli/i);
  assert.equal(metro.action?.target, 'transport');

  const blocks = resolveLocalCampusQuery('Where is Block A and the Central Library?', INITIAL_CAMPUS_STATE);
  assert.ok(blocks);
  assert.match(blocks.reply, /Block A|Library/i);
  assert.equal(blocks.action?.target, 'explorer');

  const complex = resolveLocalCampusQuery('Compare Block A vs Block B and write a strategy essay', INITIAL_CAMPUS_STATE);
  assert.equal(complex, null);
});

test('createTtlCache enforces bounded entries and expiration', async () => {
  const cache = createTtlCache<string>(50, 2);
  cache.set('a', '1');
  cache.set('b', '2');
  cache.set('c', '3');
  assert.equal(cache.size(), 2);
  assert.equal(cache.get('a'), undefined);
  assert.equal(cache.get('c'), '3');

  await new Promise((r) => setTimeout(r, 65));
  assert.equal(cache.get('c'), undefined);
});

test('createRateLimiter blocks requests beyond window limit', () => {
  const rl = createRateLimiter(2, 1000);
  assert.equal(rl.canProceed(0).allowed, true);
  assert.equal(rl.canProceed(200).allowed, true);
  const blocked = rl.canProceed(400);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
  assert.equal(rl.canProceed(1100).allowed, true);
});

test('paginateItems slices arrays accurately and clamps page', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  const p2 = paginateItems(items, 2, 3);
  assert.deepEqual(p2.items, [4, 5, 6]);
  assert.equal(p2.totalPages, 3);
  const clamped = paginateItems(items, 99, 3);
  assert.equal(clamped.page, 3);
  assert.deepEqual(clamped.items, [7]);
});

test('validateUploadFile rejects unsupported types and oversized files', () => {
  assert.equal(validateUploadFile({ name: 'notes.pdf', size: 1024 * 500, type: 'application/pdf' }).ok, true);
  assert.equal(validateUploadFile({ name: 'malware.exe', size: 500, type: 'application/octet-stream' }).ok, false);
  assert.equal(
    validateUploadFile({ name: 'huge.png', size: 8 * 1024 * 1024, type: 'image/png' }).ok,
    false
  );
  assert.equal(
    validateUploadFile({ name: 'empty.pdf', size: 0, type: 'application/pdf' }).ok,
    false
  );
});
