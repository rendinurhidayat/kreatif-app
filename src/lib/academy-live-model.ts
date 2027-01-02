import { moduleTemplate, normalizeSource, type DemoWork, type Learner, type Module, type Program, type Proof } from './academy-lms.ts';
import type { Levels,Safety } from './academy.ts';
import { curriculum } from './academy-curriculum.ts';
export type AcademyMember={id:string;label:string};
export type LiveSnapshot={mentor:boolean;programs:Program[];learners:Learner[];work:DemoWork;members:AcademyMember[]};
export type RawSnapshot={
 mentor:boolean;programs:{id:string;name:string;description:string;sequential:boolean;template_key:string|null}[];
 modules:{id:string;program_id:string;position:number;title:string;published:boolean;version:number;content:Module|null}[];
 enrollments:{id:string;program_id:string;label:string;cohort:string;active:boolean;user_id?:string}[];
 attempts:{module_id:string;enrollment_id:string;version:number;note:string;evidence:(Omit<Proof,'uri'> & {path:string})[];created_at:string;decision:'lulus'|'revisi'|null;score:number|null;rubric:{levels:Levels;safety:Safety}|null;feedback:string|null}[];
 activities:{enrollment_id:string;module_id:string;quiz:number|null;watched:string[]}[];members:AcademyMember[];
};
export function mapSnapshot(raw:RawSnapshot):LiveSnapshot{
 if(!raw||typeof raw.mentor!=='boolean'||![raw.programs,raw.modules,raw.enrollments,raw.attempts,raw.activities,raw.members].every(Array.isArray))throw new Error('Respons Academy tidak valid.');
 const programs=raw.programs.map(p=>({id:p.id,name:p.name,description:p.description,sequential:p.sequential,templateKey:p.template_key??undefined,modules:raw.modules.filter(m=>m.program_id===p.id).sort((a,b)=>a.position-b.position).map(m=>{
  const content=m.content,base=content??moduleTemplate(m.id,m.position);
  const publicSchedule=!content&&p.template_key?.startsWith('pkl-'+curriculum.version.replaceAll('.','-')+'-')?curriculum.slots.find(s=>s.slot===m.position):undefined;
  const sources=content?.sources?.flatMap(s=>{const parsed=normalizeSource(s.kind,s.url);return parsed?[{...s,provider:parsed.provider,url:parsed.url}]:[];})??[];
  return {...base,id:m.id,lesson:{...base.lesson,title:m.title,week:m.position,...(publicSchedule?{category:publicSchedule.phase,dates:publicSchedule.date+' '+curriculum.edition}: {})},published:m.published,revision:m.version,available:!!content,sources};
 })}));
 const learners=raw.enrollments.filter(e=>e.active||raw.mentor).map(e=>({id:e.id,programId:e.program_id,label:e.label,cohort:e.cohort,active:e.active,userId:e.user_id}));
 const work:DemoWork={};
 for(const a of raw.activities){const w=work[a.enrollment_id]??(work[a.enrollment_id]={});w[a.module_id]={attempts:[],quiz:a.quiz??undefined,watched:a.watched};}
 for(const a of raw.attempts){const w=work[a.enrollment_id]??(work[a.enrollment_id]={});const m=w[a.module_id]??(w[a.module_id]={attempts:[],watched:[]});m.attempts.push({version:a.version,note:a.note,proof:a.evidence.map(f=>({...f,uri:''})),status:a.decision??'menunggu',createdAt:a.created_at,...(a.decision&&a.rubric&&a.score!==null?{review:{levels:a.rubric.levels,safety:a.rubric.safety,score:Number(a.score),feedback:a.feedback??''}}:{})});}
 for(const e of Object.values(work))for(const m of Object.values(e))m.attempts.sort((a,b)=>a.version-b.version);
 return {mentor:raw.mentor,programs,learners,work,members:raw.mentor?raw.members:[]};
}

