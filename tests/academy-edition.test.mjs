import test from 'node:test';
import assert from 'node:assert/strict';
import { curriculum, modulesFor } from '../src/lib/academy-curriculum.ts';
import { annualKeys, editionPrograms } from '../src/lib/academy-edition.ts';
import { initialPrograms, moduleReady, overallGrade, canAccess, programProgress } from '../src/lib/academy-lms.ts';
test('2027 PDF curriculum maps to all 4 tracks and 72 complete LMS slots, preserving legacy programs',()=>{
 const programs=editionPrograms();
 assert.deepEqual(programs.map(p=>p.id),annualKeys);
 assert.deepEqual(initialPrograms().map(p=>p.modules.length),[18,1,1,1]);
 assert.equal(new Set(programs.flatMap(p=>p.modules.map(m=>m.id))).size,72);
 assert.equal(curriculum.common.length+curriculum.tracks.reduce((n,t)=>n+t.modules.length,0),45);
 for(const [i,p] of programs.entries()){
  assert.equal(p.modules.length,18);assert.equal(p.templateKey,p.id);
  assert.equal(p.sequential,true);
  const src=modulesFor(curriculum.tracks[i].id);
  assert.deepEqual(p.modules.map(m=>m.lesson.week),Array.from({length:18},(_,j)=>j+1));
  for(const [j,m] of p.modules.entries()){
   assert.ok(moduleReady(m));assert.equal(m.lesson.title,src[j].title);assert.equal(m.lesson.assignment,src[j].practice);
   assert.equal(m.material.reading[0],src[j].lesson);assert.equal(m.material.quiz.choices[m.material.quiz.correct],src[j].evidence);
   assert.ok(m.material.reading[2].includes(src[j].check));assert.ok(m.material.evidence[0].includes(src[j].evidence));
   assert.equal(canAccess(p,m.id,{}),j===0);
  }
  assert.equal(programProgress(p,{}).total,18);assert.equal(overallGrade(p,{}),null);
 }
});
test('annual grade equals mean of 18 mentor scores, not the old weighted DKV formula',()=>{
 const p=editionPrograms()[0];const work=Object.fromEntries(p.modules.map((m,i)=>[m.id,{watched:[],attempts:[{version:1,status:'lulus',review:{score:i===15?100:76}}]}]));
 assert.equal(overallGrade(p,work),77.33);
});
