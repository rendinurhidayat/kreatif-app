import test from 'node:test';
import assert from 'node:assert/strict';
import { workNavGroups, isWorkDestinationActive } from '../src/lib/work-navigation.ts';
const items = (pkl, owner) => workNavGroups(pkl, owner).flatMap(x => x.items);
test('work navigation preserves owner/member/PKL route visibility', () => {
  assert.deepEqual(items(true, false).map(x => x.path), ['/academy-live', '/absensi-pkl', '/akun']);
  assert.ok(items(false, true).some(x => x.path === '/booking-admin'));
  assert.ok(items(false, true).some(x => x.path === '/academy-mentor'));
  assert.ok(!items(false, false).some(x => ['/booking-admin', '/academy-mentor'].includes(x.path)));
  assert.ok(items(false, false).some(x => x.path === '/keuangan'));
});
test('nested and related routes highlight a single correct destination', () => {
  const owner = items(false, true);
  const active = path => owner.filter(x => isWorkDestinationActive(path, x)).map(x => x.path);
  for (const [path, expected] of [
    ['/', '/'], ['/proyek/form?team=qa', '/proyek'], ['/invoice/form', '/invoice'],
    ['/laporan', '/keuangan'], ['/hutang/form', '/keuangan'], ['/transaksi/form', '/keuangan'],
    ['/profil', '/akun'], ['/paket/', '/akun'], ['/akun/absensi', '/akun'], ['/asisten', '/'],
  ]) assert.deepEqual(active(path), [expected], path);
  assert.deepEqual(active('/booking'), []);
  assert.deepEqual(active('/portal/example'), []);
  assert.deepEqual(active('/proyek-lain'), []);
});
