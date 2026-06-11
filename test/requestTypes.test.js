import test from 'node:test';
import assert from 'node:assert/strict';
import { REQUEST_TYPES, DEFAULT_MAPPING_KEY, typeChoices } from '../src/lib/requestTypes.js';

test('every request type has label, code, emoji, and color', () => {
  const entries = Object.entries(REQUEST_TYPES);
  assert.ok(entries.length >= 5, 'expected at least 5 request types');
  for (const [key, type] of entries) {
    assert.match(key, /^[a-z][a-z-]*$/, `key "${key}" must be kebab-case`);
    assert.equal(typeof type.label, 'string');
    assert.ok(type.label.length > 0);
    assert.match(type.code, /^[A-Z]{2,4}$/, `code for "${key}" must be 2-4 uppercase letters`);
    assert.equal(typeof type.emoji, 'string');
    assert.equal(typeof type.color, 'number');
  }
});

test('request type codes are unique', () => {
  const codes = Object.values(REQUEST_TYPES).map((t) => t.code);
  assert.equal(new Set(codes).size, codes.length);
});

test('default mapping key is not a request type', () => {
  assert.ok(!(DEFAULT_MAPPING_KEY in REQUEST_TYPES));
});

test('typeChoices produces slash-command choices for every type', () => {
  const choices = typeChoices();
  assert.equal(choices.length, Object.keys(REQUEST_TYPES).length);
  for (const choice of choices) {
    assert.ok(choice.value in REQUEST_TYPES);
    assert.equal(typeof choice.name, 'string');
    assert.ok(choice.name.length <= 100, 'choice names must fit Discord 100-char limit');
  }
});
