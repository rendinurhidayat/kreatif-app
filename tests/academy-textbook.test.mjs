import test from 'node:test';
import assert from 'node:assert/strict';
import { dkvTextbook, lessonCompanion, companionSources } from '../src/lib/academy-dkv-textbook.ts';
import { editionPrograms } from '../src/lib/academy-edition.ts';
import { canAccess, normalizeSource } from '../src/lib/academy-lms.ts';
const programs=editionPrograms(),dkv=programs.find(p=>p.templateKey==='pkl-2027-1-dkv');
test('18 exact annual DKV modules have original readings, visuals, worked example, practice and checks',()=>{
 assert.equal(dkvTextbook.modules.length,18);
 for(const m of dkv.modules){
  const book=lessonCompanion(dkv,m);
  assert.ok(book,m.lesson.title);
  assert.equal(book.sections.length,2);
  assert.ok(book.sections.every(s=>s.body.length>100));
  assert.ok(book.visual.items.length>=3);
  assert.ok(book.example&&book.check.answer&&book.steps.length===3);
 }
 assert.equal(new Set(dkvTextbook.modules.map(m=>m.visual.kind)).size,9);
});
test('All 23 curated references resolve to valid privacy-enhanced YouTube embeds',()=>{
 const refs=dkv.modules.flatMap(m=>companionSources(dkv,m));
 assert.equal(refs.length,23);
 assert.equal(new Set(refs.map(v=>v.video.id)).size,22);
 for(const v of refs){
  assert.ok(v.video.channel&&v.video.focus);
  assert.equal(normalizeSource('youtube',v.source.url).embed,'https://www.youtube-nocookie.com/embed/'+v.video.id);
  assert.equal(v.persisted,false);
 }
});
test('No companion for renamed, draft, unavailable, or other-program lessons; sequential access unchanged',()=>{
 const m=dkv.modules[0];
 const other=programs.find(p=>p!==dkv);
 assert.equal(lessonCompanion(other,other.modules[0]),undefined);
 for(const edited of [{...m,published:false},{...m,available:false},{...m,lesson:{...m.lesson,title:'Modul khusus'}}]) assert.equal(lessonCompanion(dkv,edited),undefined);
 assert.equal(canAccess(dkv,m.id,{}),true);
 assert.equal(canAccess(dkv,dkv.modules[1].id,{}),false);
});
test('Existing saved video retains authoritative ID, without any duplicated source or fake activity',()=>{
 const m=dkv.modules[0],v=companionSources(dkv,m)[0];
 const saved={...v.source,id:'source-from-database'};
 const result=companionSources(dkv,{...m,sources:[...m.sources,saved]});
 assert.equal(result.length,1);assert.equal(result[0].persisted,true);assert.equal(result[0].source.id,saved.id);
});
