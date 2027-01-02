import test from 'node:test';
import assert from 'node:assert/strict';
import { initialPrograms, moduleTemplate } from '../src/lib/academy-lms.ts';
import { learningSummary } from '../src/lib/academy-learning-summary.ts';
const first = initialPrograms()[0];
const modules = first.modules.slice(0, 6);
const program = {...first, modules};
const work = status => ({watched:[],attempts:[{status,version:1,note:'Fixture',createdAt:'2027-01-02',proof:[]}]});
test('new PKL dashboard shows zero and only the first ordered module can open',()=>{
  const s=learningSummary(program,{},true);
  assert.equal(s.stats.percent,0);assert.equal(s.stats.done,0);
  assert.equal(s.ready,1);assert.equal(s.locked,modules.length-1);
  assert.equal(s.next.id,modules[0].id);
});
test('only mentor-approved work counts as competency; pending and revisions separate',()=>{
  const s=learningSummary({...program,sequential:false},{
    [modules[0].id]:work('lulus'),[modules[1].id]:work('menunggu'),[modules[2].id]:work('revisi')
  },true);
  assert.equal(s.stats.done,1);assert.equal(s.pending,1);assert.equal(s.revision,1);
  assert.equal(s.next.id,modules[2].id);
  assert.equal(s.groups.reduce((a,g)=>a+g.done,0),s.stats.done);
  assert.equal(s.groups.reduce((a,g)=>a+g.total,0),s.stats.total);
});
test('never open unavailable content even if program is flexible',()=>{
  const p={...program,sequential:false,modules:[{...modules[0],available:false},modules[1]]};
  const s=learningSummary(p,{},true);
  assert.equal(s.rows[0].accessible,false);assert.equal(s.rows[0].status,'locked');
  assert.equal(s.next.id,modules[1].id);
});
test('no enrollment: ignores passed work and blocks all actions',()=>{
  const s=learningSummary(program,{[modules[0].id]:work('lulus')},false);
  assert.equal(s.stats.done,0);assert.equal(s.locked,modules.length);assert.equal(s.next,undefined);
});
test('draft and other programs do not inflate totals or charts',()=>{
  const p={...program,modules:[...modules,moduleTemplate('draft',7)]};
  const s=learningSummary(p,{draft:work('lulus'),foreign:work('lulus')},true);
  assert.equal(s.stats.total,modules.length);assert.equal(s.stats.done,0);
  assert.equal(s.rows.some(r=>r.module.id==='draft'),false);
});
test('empty and completed programs are not shown with fabricated next lesson',()=>{
  const empty=learningSummary({...program,modules:[]},{},true);
  assert.equal(empty.stats.percent,0);assert.equal(empty.groups.length,0);assert.equal(empty.next,undefined);
  const completed=learningSummary(program,Object.fromEntries(modules.map(m=>[m.id,work('lulus')])),true);
  assert.equal(completed.stats.percent,100);assert.equal(completed.next,undefined);
});
