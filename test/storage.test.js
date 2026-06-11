import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/storage.js';
import { DEFAULT_MAPPING_KEY } from '../src/lib/requestTypes.js';

const GUILD = '111222333';

function tempStore(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ceus-store-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'store.json');
  return { store: new Store(file), file };
}

test('addRole and rolesFor round-trip', (t) => {
  const { store } = tempStore(t);
  assert.equal(store.addRole(GUILD, 'social-media', 'role-a'), true);
  assert.equal(store.addRole(GUILD, 'social-media', 'role-b'), true);
  assert.deepEqual(store.rolesFor(GUILD, 'social-media'), ['role-a', 'role-b']);
});

test('addRole is idempotent per role', (t) => {
  const { store } = tempStore(t);
  store.addRole(GUILD, 'video', 'role-a');
  assert.equal(store.addRole(GUILD, 'video', 'role-a'), false);
  assert.deepEqual(store.rolesFor(GUILD, 'video'), ['role-a']);
});

test('removeRole removes only the given role', (t) => {
  const { store } = tempStore(t);
  store.addRole(GUILD, 'video', 'role-a');
  store.addRole(GUILD, 'video', 'role-b');
  assert.equal(store.removeRole(GUILD, 'video', 'role-a'), true);
  assert.equal(store.removeRole(GUILD, 'video', 'role-a'), false);
  assert.deepEqual(store.rolesFor(GUILD, 'video'), ['role-b']);
});

test('rolesFor unions type roles with default roles, deduplicated', (t) => {
  const { store } = tempStore(t);
  store.addRole(GUILD, 'social-media', 'role-a');
  store.addRole(GUILD, DEFAULT_MAPPING_KEY, 'role-b');
  store.addRole(GUILD, DEFAULT_MAPPING_KEY, 'role-a');
  assert.deepEqual(store.rolesFor(GUILD, 'social-media'), ['role-a', 'role-b']);
});

test('rolesFor is empty when nothing configured', (t) => {
  const { store } = tempStore(t);
  assert.deepEqual(store.rolesFor(GUILD, 'other'), []);
});

test('nextRequestId counts per type using the type code', (t) => {
  const { store } = tempStore(t);
  assert.equal(store.nextRequestId(GUILD, 'social-media'), 'SOC-1');
  assert.equal(store.nextRequestId(GUILD, 'social-media'), 'SOC-2');
  assert.equal(store.nextRequestId(GUILD, 'graphic-design'), 'DES-1');
});

test('nextRequestId counters are independent per guild', (t) => {
  const { store } = tempStore(t);
  assert.equal(store.nextRequestId(GUILD, 'video'), 'VID-1');
  assert.equal(store.nextRequestId('999', 'video'), 'VID-1');
});

test('createRequest, getRequest, and findByThread', (t) => {
  const { store } = tempStore(t);
  const request = {
    id: 'SOC-1',
    type: 'social-media',
    title: 'Launch tweets',
    status: 'open',
    threadId: 'thread-1',
    requesterId: 'user-1',
    createdAt: 1718000000000,
  };
  store.createRequest(GUILD, request);
  assert.deepEqual(store.getRequest(GUILD, 'SOC-1'), request);
  assert.deepEqual(store.getRequest(GUILD, 'soc-1'), request, 'lookup is case-insensitive');
  assert.deepEqual(store.findByThread(GUILD, 'thread-1'), request);
  assert.equal(store.findByThread(GUILD, 'missing'), null);
  assert.equal(store.getRequest(GUILD, 'SOC-99'), null);
});

test('updateRequest patches fields', (t) => {
  const { store } = tempStore(t);
  store.createRequest(GUILD, { id: 'PR-1', status: 'open', threadId: 't', createdAt: 1 });
  const updated = store.updateRequest(GUILD, 'PR-1', { status: 'closed', closedBy: 'user-2' });
  assert.equal(updated.status, 'closed');
  assert.equal(store.getRequest(GUILD, 'PR-1').closedBy, 'user-2');
});

test('openRequests returns only open ones, newest first', (t) => {
  const { store } = tempStore(t);
  store.createRequest(GUILD, { id: 'SOC-1', status: 'open', createdAt: 100 });
  store.createRequest(GUILD, { id: 'SOC-2', status: 'closed', createdAt: 200 });
  store.createRequest(GUILD, { id: 'DES-1', status: 'open', createdAt: 300 });
  assert.deepEqual(
    store.openRequests(GUILD).map((r) => r.id),
    ['DES-1', 'SOC-1'],
  );
});

test('request channel setting round-trips and clears', (t) => {
  const { store } = tempStore(t);
  assert.equal(store.getRequestChannel(GUILD), null);
  store.setRequestChannel(GUILD, 'chan-1');
  assert.equal(store.getRequestChannel(GUILD), 'chan-1');
  store.setRequestChannel(GUILD, null);
  assert.equal(store.getRequestChannel(GUILD), null);
});

test('state persists across Store instances', (t) => {
  const { store, file } = tempStore(t);
  store.addRole(GUILD, 'video', 'role-a');
  store.nextRequestId(GUILD, 'video');
  store.createRequest(GUILD, { id: 'VID-1', status: 'open', createdAt: 1 });

  const reloaded = new Store(file);
  assert.ok(existsSync(file));
  assert.deepEqual(reloaded.rolesFor(GUILD, 'video'), ['role-a']);
  assert.equal(reloaded.nextRequestId(GUILD, 'video'), 'VID-2');
  assert.equal(reloaded.getRequest(GUILD, 'VID-1').status, 'open');
});

test('mappings returns a copy of all configured role mappings', (t) => {
  const { store } = tempStore(t);
  store.addRole(GUILD, 'video', 'role-a');
  const mappings = store.mappings(GUILD);
  assert.deepEqual(mappings, { video: ['role-a'] });
  mappings.video.push('mutated');
  assert.deepEqual(store.rolesFor(GUILD, 'video'), ['role-a'], 'mutating the copy must not affect the store');
});
