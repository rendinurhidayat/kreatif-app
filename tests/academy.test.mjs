import test from 'node:test';
import assert from 'node:assert/strict';
import { academyTrack, curriculum, learningProgress, moduleCode, modulesFor, validCompletedSlots } from '../src/lib/academy-curriculum.ts';

test('each edition path contains the 18 ordered slots and nine shared/nine specialist modules', () => {
  assert.equal(curriculum.version, '2027.1');
  assert.equal(curriculum.common.length, 9);
  assert.equal(curriculum.tracks.length, 4);
  assert.equal(curriculum.common.length + curriculum.tracks.reduce((n, t) => n + t.modules.length, 0), 45);
  for (const t of curriculum.tracks) {
    const modules = modulesFor(t.id);
    assert.equal(t.modules.length, 9);
    assert.deepEqual(modules.map((m) => m.slot), Array.from({ length: 18 }, (_, i) => i + 1));
    for (const m of modules) {
      for (const key of ['title', 'lesson', 'practice', 'evidence', 'criteria', 'check']) assert.ok(m[key]?.trim());
    }
  }
  assert.equal(curriculum.rubric.reduce((sum, r) => sum + r.weight, 0), 100);
});

test('specialization differs while core modules are equivalent', () => {
  const dkv = modulesFor('dkv');
  const video = modulesFor('videografi');
  assert.equal(dkv[0].title, video[0].title);
  assert.notEqual(dkv[2].title, video[2].title);
  assert.equal(dkv[17].title, video[17].title);
  assert.equal(academyTrack('unknown'), undefined);
  assert.equal(moduleCode(3), 'M03');
});

test('progress is deduplicated, rejects invalid slots, and identifies next module without grading', () => {
  assert.deepEqual(validCompletedSlots('fotografi', [1, 1, 2, 0, 19, 2.5]), [1, 2]);
  assert.deepEqual(learningProgress('fotografi', []), { completed: 0, total: 18, percent: 0, next: 1 });
  assert.deepEqual(learningProgress('fotografi', [1, 3]), { completed: 2, total: 18, percent: 11, next: 2 });
  assert.deepEqual(learningProgress('fotografi', Array.from({length:18}, (_,i)=>i+1)), { completed:18,total:18,percent:100,next:null });
});
