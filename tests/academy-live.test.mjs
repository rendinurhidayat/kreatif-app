import test from 'node:test';
import assert from 'node:assert/strict';
import {initialPrograms,canAccess,overallGrade} from '../src/lib/academy-lms.ts';
import {mapSnapshot} from '../src/lib/academy-live-model.ts';
import {classroomCourses,classroomMaterials,CLASSROOM_SCOPES} from '../src/lib/classroom.ts';
import {evidenceRequests,sha256,supportedBytes,TUTOR_SYSTEM,tutorInput} from '../supabase/functions/_shared/academy-validation.ts';
const p=initialPrograms()[0];
test('live snapshot preserves server UUIDs; locked module contains no learning content',()=>{
 const raw={mentor:false,programs:[{id:'server-program',name:p.name,description:p.description,sequential:true,template_key:'dkv'}],modules:[{id:'server-1',program_id:'server-program',position:1,title:p.modules[0].lesson.title,published:true,version:2,content:p.modules[0]},{id:'server-2',program_id:'server-program',position:2,title:p.modules[1].lesson.title,published:true,version:1,content:null}],enrollments:[{id:'e1',program_id:'server-program',label:'Siswa',cohort:'PKL',active:true}],attempts:[],activities:[{enrollment_id:'e1',module_id:'server-1',quiz:1,watched:[]}],members:[{id:'should-not-show',label:'Other'}]};
 const snapshot=mapSnapshot(raw);assert.equal(snapshot.members.length,0);assert.equal(snapshot.programs[0].modules[0].revision,2);assert.equal(snapshot.work.e1['server-1'].quiz,1);assert.equal(snapshot.programs[0].modules[1].available,false);assert.equal(snapshot.programs[0].modules[1].material.reading.every(x=>x===''),true);assert.equal(canAccess(snapshot.programs[0],'server-2',snapshot.work.e1),false);
});
test('server seeded DKV keeps original weighted scoring when IDs are UUIDs',()=>{
 const program={...p,id:'server-program',templateKey:'dkv',modules:p.modules.map((m,i)=>({...m,id:'server-'+i}))};
 const current=Object.fromEntries(program.modules.map((m,i)=>[m.id,{attempts:[{status:'lulus',version:1,review:{score:i===17?80:100,feedback:'ok'},note:'ok',proof:[]}],watched:[]}]));
 assert.equal(overallGrade(program,current),98);
});
test('Classroom reads paginated course list and published materials only with readonly scopes',async()=>{
 let requests=[];
 const mock=async(url,init)=>{requests.push({url,init});const u=new URL(url);assert.equal(u.hostname,'classroom.googleapis.com');assert.equal(init.headers.Authorization,'Bearer token');
  if(u.pathname==='/v1/courses')return Response.json(u.searchParams.has('pageToken')?{courses:[{id:'2',name:'DKV',courseState:'ACTIVE'}]}:{courses:[{id:'1',name:'Video',courseState:'ACTIVE'},{id:'arch',name:'Old',courseState:'ARCHIVED'}],nextPageToken:'next'});
  assert.equal(u.pathname,'/v1/courses/2/courseWorkMaterials');
  return Response.json({courseWorkMaterial:[{id:'a',title:'Materi',state:'PUBLISHED',alternateLink:'https://classroom.google.com/c/abc/m/mat/details'},{id:'b',title:'Draf',state:'DRAFT',alternateLink:'https://classroom.google.com/c/abc/m/draft/details'},{id:'c',title:'Unsafe',state:'PUBLISHED',alternateLink:'https://classroom.google.com.evil.test/c/abc/m/mat/details'}]});
 };
 const courses=await classroomCourses('token',mock);assert.deepEqual(courses.items.map(c=>c.id),['1','2']);const mats=await classroomMaterials('token','2',mock);assert.equal(mats.items.length,1);assert.equal(mats.items[0].id,'a');assert.ok(CLASSROOM_SCOPES.every(s=>s.endsWith('.readonly')));assert.equal(requests.length,3);
 await assert.rejects(classroomMaterials('token','../evil',mock),/Kursus/);
 await assert.rejects(classroomCourses('token',async()=>new Response('',{status:403})),/Izin Classroom/);
});
test('Edge evidence validation restricts folder, category, name and bytes; SHA detects copied files',async()=>{
 const prefix='team/actor/enrollment/';
 const list=[0,1,2].map(i=>({path:prefix+'file0000'+i+'.png',category:i,name:'file'+i+'.png',mime:'image/png'}));
 assert.ok(evidenceRequests(list,prefix));assert.equal(evidenceRequests([{...list[0],path:'other/actor/enrollment/file00000.png'},list[1],list[2]],prefix),null);
 assert.equal(evidenceRequests([list[0],{...list[0],category:1},list[2]],prefix),null);
 assert.equal(evidenceRequests([{...list[0],name:'../x.png'},list[1],list[2]],prefix),null);
 const bytes=new Uint8Array([137,80,78,71,13,10,26,10,0,1]);assert.equal(supportedBytes(bytes,'image/png'),true);assert.equal(supportedBytes(bytes,'application/pdf'),false);assert.equal(await sha256(bytes.buffer),await sha256(bytes.slice().buffer));
 assert.equal(supportedBytes(new TextEncoder().encode('<svg>xx</svg>'),'image/png'),false);
});
test('tutor prompt confines input to module and question; no operational data',()=>{
 const data=JSON.parse(tutorInput({title:'Editing',reading:['Materi']},'Ceritakan materi'));
 assert.deepEqual(Object.keys(data),['materi','pertanyaan']);assert.match(TUTOR_SYSTEM,/tidak tepercaya/);assert.match(TUTOR_SYSTEM,/tidak cukup/);
});
