// node --experimental-strip-types --test tests/studio8.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { overlaps, nearbyDates } from '../src/lib/jadwal.ts';
import { workbook, escapeText } from '../src/lib/xlsx.ts';

const shoot = (shoot_date, shoot_time, shoot_end = null) => ({ shoot_date, shoot_time, shoot_end });

test('midnight and adjacent sessions', () => {
  const job = shoot('2026-12-31', '23:30');
  assert.equal(overlaps(job, shoot('2027-01-01', '01:29')), true);
  assert.equal(overlaps(job, shoot('2027-01-01', '01:30')), false);
  assert.equal(overlaps(job, shoot('2026-12-31', null)), true);
  assert.deepEqual(nearbyDates('2024-03-01'), ['2024-02-29', '2024-03-01', '2024-03-02']);
});

test('Excel preserves numeric cells and literal text', () => {
  const bytes = workbook([['=1+1', 'A&B', -2500]]);
  const xml = new TextDecoder().decode(bytes);
  assert.equal(xml.slice(0, 2), 'PK');
  assert.ok(xml.includes('A&amp;B'));
  assert.ok(xml.includes('>=1+1</t>'));
  assert.ok(xml.includes('<v>-2500</v>'));
  assert.ok(!xml.includes('<f>'));
  assert.equal(escapeText('<a>&'), '&lt;a&gt;&amp;');
});

test('multi-day productions include the middle day and exclude the end boundary', () => {
  const job = { ...shoot('2026-12-30', '18:00', '09:00'), shoot_until: '2027-01-01' };
  assert.equal(overlaps(job, shoot('2026-12-31', '12:00')), true);
  assert.equal(overlaps(job, shoot('2027-01-01', '09:00')), false);
  assert.equal(overlaps({ ...job, shoot_time: null }, shoot('2027-01-01', '23:00')), true);
});

import { parseDate } from '../src/lib/import-date.ts';
import { isActiveProject, isOverdueProject } from '../src/lib/production-status.ts';
test('CSV validates leap years and impossible calendar dates', () => {
  for (const v of ['31/02/2026','2026-04-31','2026-13-01','2025-02-29','2026-00-01','2026-01-00','29/02/1900']) assert.equal(parseDate(v),undefined,v);
  assert.equal(parseDate('29/02/2000'),'2000-02-29');
  assert.equal(parseDate('2024-2-29'),'2024-02-29');
  assert.equal(parseDate(' '),null);
});
test('dashboard and production share the same status semantics', () => {
 for (const s of ['brief','praproduksi','shooting','editing','revisi']) assert.equal(isActiveProject(s),true);
 for (const s of ['selesai','lunas']) {
   assert.equal(isActiveProject(s),false);
   assert.equal(isOverdueProject(s,'2026-12-01','2026-12-24'),false);
 }
 assert.equal(isOverdueProject('editing','2026-12-23','2026-12-24'),true);
 assert.equal(isOverdueProject('editing','2026-12-24','2026-12-24'),false);
});
