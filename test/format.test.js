import test from 'node:test';
import assert from 'node:assert/strict';
import { buildThreadName, formatPriority, truncate } from '../src/lib/format.js';

test('buildThreadName joins id and title', () => {
  assert.equal(buildThreadName('SOC-1', 'Launch week tweets'), 'SOC-1 | Launch week tweets');
});

test('buildThreadName stays within Discord 100-char thread name limit', () => {
  const name = buildThreadName('DES-12', 'x'.repeat(300));
  assert.equal(name.length, 100);
  assert.ok(name.endsWith('…'));
  assert.ok(name.startsWith('DES-12 | '));
});

test('buildThreadName trims surrounding whitespace from title', () => {
  assert.equal(buildThreadName('VID-3', '  Promo video  '), 'VID-3 | Promo video');
});

test('formatPriority renders known priorities with emoji', () => {
  assert.equal(formatPriority('urgent'), '🔴 Urgent');
  assert.equal(formatPriority('low'), '🟢 Low');
});

test('formatPriority falls back to Normal for unknown or missing values', () => {
  assert.equal(formatPriority(null), '🔵 Normal');
  assert.equal(formatPriority('nonsense'), '🔵 Normal');
});

test('truncate leaves short strings alone and shortens long ones', () => {
  assert.equal(truncate('hello', 10), 'hello');
  const long = truncate('a'.repeat(50), 10);
  assert.equal(long.length, 10);
  assert.ok(long.endsWith('…'));
});
