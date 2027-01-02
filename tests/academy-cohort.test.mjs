import test from 'node:test';
import assert from 'node:assert/strict';
import { editionPrograms, editionLearners } from '../src/lib/academy-edition.ts';
import { cohortSummary, DKV_2027_KEY, learningStatus, groupModules, preferredLearner, preferredProgram } from '../src/lib/academy-cohort.ts';
import { mapSnapshot } from '../src/lib/academy-live-model.ts';
const programs=editionPrograms();
const dkv=programs.find(p=>p.templateKey===DKV_2027_KEY);
const mm=programs.find(p=>p.templateKey==='pkl-2027-1-multimedia');
const participants=Array.from({length:4},(_,i)=>({id:'dkv'+i,programId:dkv.id,label:'Demo '+i,cohort:'2027',active:true,userId:'user'+i}));
const history=participants.slice(0,3).map((l,i)=>({...l,id:'history'+i,programId:mm.id,active:false}));
const learners=[...history,...participants];
test('default program resolves active DKV 2027; historical enrollment never appears to student',()=>{
 assert.equal(preferredProgram([mm,dkv],learners,'',true).id,dkv.id);
 assert.equal(preferredProgram([mm,dkv],learners,mm.id,false).id,dkv.id);
 assert.equal(preferredProgram([mm,dkv],learners,mm.id,true).id,mm.id);
 assert.equal(preferredLearner(mm,learners,history[0].id,false),undefined);
 assert.equal(preferredLearner(dkv,learners,'',true).id,participants[0].id);
 assert.equal(preferredLearner(mm,learners,history[0].id,true).id,history[0].id);
});
test('cohort dashboard counts only active participants and pending latest attempt',()=>{
 const [m1,m2]=dkv.modules;
 const work={dkv0:{[m1.id]:{attempts:[{status:'lulus',createdAt:'2027-01-02',version:1}],watched:[]},[m2.id]:{attempts:[{status:'revisi',createdAt:'2027-01-04',version:1},{status:'menunggu',createdAt:'2027-01-05',version:2}],watched:[]}},dkv1:{[m1.id]:{attempts:[{status:'revisi',createdAt:'2027-01-03',version:1}],watched:[]}},history0:{[mm.modules[0].id]:{attempts:[{status:'menunggu',createdAt:'2027-01-01',version:1}],watched:[]}}};
 const summary=cohortSummary(dkv,learners,work,'2027');
 assert.equal(summary.roster.length,4);assert.equal(summary.total,72);assert.equal(summary.completed,1);assert.equal(summary.percent,1);assert.equal(summary.queue.length,1);assert.equal(summary.queue[0].learner.id,'dkv0');assert.equal(summary.queue[0].attempt.version,2);assert.equal(summary.revision,1);
 assert.equal(cohortSummary(mm,learners,work).queue.length,0);
 assert.equal(learningStatus(dkv,m1,{}),'ready');assert.equal(learningStatus(dkv,m2,{}),'locked');assert.equal(learningStatus(dkv,m1,work.dkv1),'revision');assert.equal(learningStatus(dkv,m2,work.dkv0),'waiting');
});
test('DKV roadmap groups 18 modules by 4 phases',()=>{
 const groups=groupModules(dkv.modules);
 assert.deepEqual(groups.map(g=>g.title),['Fondasi','Produksi','Konten & review','Industri']);
 assert.deepEqual(groups.map(g=>g.modules.length),[4,4,5,5]);
});
test('snapshot exposes only schedule labels for locked annual modules; no locked curriculum material',()=>{
 const raw={mentor:false,programs:[{id:'uuid',name:dkv.name,description:dkv.description,sequential:true,template_key:DKV_2027_KEY}],modules:dkv.modules.map((m,i)=>({id:'m'+i,program_id:'uuid',position:i+1,title:m.lesson.title,published:true,version:1,content:i===0?m:null})),enrollments:[{id:'e1',program_id:'uuid',label:'Siswa',cohort:'2027',active:true,user_id:'user1'}],attempts:[],activities:[],members:[]};
 const snapshot=mapSnapshot(raw);
 assert.equal(snapshot.learners[0].userId,'user1');
 assert.equal(snapshot.learners[0].active,true);
 assert.equal(snapshot.programs[0].modules[1].available,false);
 assert.equal(snapshot.programs[0].modules[1].material.reading.every(p=>!p),true);
 assert.equal(snapshot.programs[0].modules[1].lesson.category,'Fondasi');
 assert.equal(groupModules(snapshot.programs[0].modules).length,4);
});

test('offline preview mirrors a four-person DKV 2027 cohort using synthetic participants',()=>{const demo=editionLearners().filter(l=>l.programId===dkv.id);assert.equal(demo.length,4);assert.equal(new Set(demo.map(l=>l.id)).size,4);assert.ok(demo.every(l=>l.cohort==='2027'&&l.label.startsWith('Demo DKV ')));});
