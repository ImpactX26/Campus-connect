import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMagneticOffset, shouldEmitTrailPearl } from './cursorPhysics';

const BOX = { left: 100, top: 100, width: 120, height: 40 };

test('computeMagneticOffset returns inactive outside reach radius', () => {
  const res = computeMagneticOffset(400, 400, BOX, { reach: 60 });
  assert.equal(res.active, false);
  assert.equal(res.inside, false);
  assert.equal(res.proximity, 0);
  assert.equal(res.tx, 0);
  assert.equal(res.ty, 0);
});

test('computeMagneticOffset detects approach inside reach and leans toward arrow', () => {
  const res = computeMagneticOffset(240, 120, BOX, { reach: 60, maxPull: 5 });
  assert.equal(res.active, true);
  assert.equal(res.inside, false);
  assert.ok(res.proximity > 0 && res.proximity < 1);
  assert.ok(res.tx > 0, 'should lean right toward approaching arrow');
  assert.equal(res.ty, 0);
  assert.equal(res.relX, 120);
});

test('computeMagneticOffset gives full proximity inside rect and clamps pull', () => {
  const res = computeMagneticOffset(110, 102, BOX, { reach: 60, maxPull: 4 });
  assert.equal(res.active, true);
  assert.equal(res.inside, true);
  assert.equal(res.proximity, 1);
  assert.ok(Math.abs(res.tx) <= 4);
  assert.ok(Math.abs(res.ty) <= 4);
  assert.ok(res.tx < 0, 'should lean left toward arrow near left edge');
});

test('computeMagneticOffset dampens pull on oversized cards', () => {
  const bigCard = { left: 0, top: 0, width: 900, height: 300 };
  const smallBtn = { left: 0, top: 0, width: 120, height: 40 };
  const bigRes = computeMagneticOffset(880, 150, bigCard, { reach: 60, maxPull: 5, largeThreshold: 280 });
  const smallRes = computeMagneticOffset(115, 20, smallBtn, { reach: 60, maxPull: 5, largeThreshold: 280 });
  assert.ok(Math.abs(bigRes.tx) < Math.abs(smallRes.tx), 'big card should translate less than compact button');
});

test('shouldEmitTrailPearl enforces distance and time thresholds', () => {
  assert.equal(shouldEmitTrailPearl(0, 0, 5, 5, 100), false);
  assert.equal(shouldEmitTrailPearl(0, 0, 40, 0, 10), false);
  assert.equal(shouldEmitTrailPearl(0, 0, 30, 10, 60), true);
});
