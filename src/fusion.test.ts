import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fuse } from './fusion.ts';

test('cloned voice + extortion -> LOCKDOWN (the demo)', () => {
  const r = fuse({ qwenIntent: 0.96, screener: 0.9, synthetic: 0.94 });
  assert.equal(r.decision, 'LOCKDOWN');
  assert.ok(r.risk >= 90);
});

test('real human voice + extortion -> WARNING, not lockdown', () => {
  assert.equal(fuse({ qwenIntent: 0.9, screener: 0.85, synthetic: 0.07 }).decision, 'WARNING');
});

test('human voice + extortion + confirmed phishing link -> LOCKDOWN', () => {
  assert.equal(fuse({ qwenIntent: 0.9, synthetic: 0.1, link: 'phishing' }).decision, 'LOCKDOWN');
});

test('AAC safeguard: synthetic voice + harmless intent -> SAFE, never locked out', () => {
  const r = fuse({ qwenIntent: 0.05, screener: 0.1, synthetic: 0.91 });
  assert.equal(r.decision, 'SAFE');
  assert.equal(r.aacSafeguard, true);
});

test('missing signals degrade gracefully', () => {
  assert.equal(fuse({}).decision, 'SAFE');
  assert.equal(fuse({ screener: 0.95, synthetic: 0.95 }).decision, 'LOCKDOWN');
});
