import test from 'node:test';
import assert from 'node:assert/strict';
import { jakartaDate, absenWindow, validateGps, STUDIO_LOCATION, withDeadline } from '../src/lib/attendance-proof.ts';

test('attendance window and calendar use WIB regardless of device timezone', () => {
  assert.equal(jakartaDate(new Date('2026-12-23T17:01:00Z')), '2026-12-24');
  assert.equal(absenWindow(new Date('2026-12-24T01:59:59Z')).state, 'belum-buka');
  assert.equal(absenWindow(new Date('2026-12-24T02:00:00Z')).state, 'buka');
  assert.equal(absenWindow(new Date('2026-12-24T03:30:01Z')).state, 'tutup');
  assert.equal(absenWindow(new Date('2026-12-24T03:30:00.001Z')).state, 'tutup');
});
test('GPS rejects distant, uncertain and invalid points', () => {
  const { latitude, longitude } = STUDIO_LOCATION;
  assert.equal(validateGps(latitude, longitude, 20).point.distance, 0);
  assert.equal(validateGps(latitude + 0.002, longitude, 20).point, null);
  for (const acc of [null, NaN, -1, 101, Infinity]) assert.equal(validateGps(latitude, longitude, acc).point, null);
  assert.equal(validateGps(NaN, longitude, 20).point, null);
  assert.equal(validateGps(91, longitude, 20).point, null);
});
test('GPS timeout rejects rather than hanging', async () => {
  await assert.rejects(withDeadline(new Promise(() => {}), 5), /Waktu tunggu/);
  assert.equal(await withDeadline(Promise.resolve('ok'), 100), 'ok');
});
