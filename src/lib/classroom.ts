// Google Identity Services token model: read-only course and published materials links.
// No student roster, grades, Google refresh tokens or persistent token storage.
import { createSource, type Source } from './academy-lms.ts';
export const CLASSROOM_SCOPES=['https://www.googleapis.com/auth/classroom.courses.readonly','https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly'] as const;
export type ClassroomCourse={id:string;name:string};
export type ClassroomMaterial={id:string;title:string;url:string};
type Fetcher=typeof fetch;
async function pageList(token:string,endpoint:string,field:string,params:Record<string,string>,fetcher:Fetcher=fetch){
 if(!token||token.length>4096)throw new Error('Hubungkan Classroom kembali.');
 let next='',rows:unknown[]=[];
 for(let i=0;i<5;i++){
  const url=new URL('https://classroom.googleapis.com/v1/'+endpoint);
  Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));url.searchParams.set('pageSize','100');
  if(next)url.searchParams.set('pageToken',next);
  const response=await fetcher(url.href,{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error'});
  if(!response.ok)throw new Error(response.status===401?'Sesi Google berakhir. Hubungkan ulang.':response.status===403?'Izin Classroom belum diberikan atau API belum aktif.':'Google Classroom belum dapat dimuat.');
  const data=await response.json();if(!data||typeof data!=='object')throw new Error('Respons Classroom tidak valid.');
  if(Array.isArray(data[field]))rows=rows.concat(data[field]);
  next=typeof data.nextPageToken==='string'?data.nextPageToken:'';
  if(!next)break;
 }
 return {rows,truncated:!!next};
}
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(x);
export async function classroomCourses(token:string,fetcher?:Fetcher){
 const {rows,truncated}=await pageList(token,'courses','courses',{courseStates:'ACTIVE',fields:'courses(id,name,courseState),nextPageToken'},fetcher);
 return {items:rows.flatMap(x=>{const c=x as Record<string,unknown>;return c&&validId(c.id)&&typeof c.name==='string'&&c.name.trim()&&c.courseState==='ACTIVE'?[{id:c.id,name:c.name.slice(0,160)}]:[];}),truncated};
}
export async function classroomMaterials(token:string,courseId:string,fetcher?:Fetcher){
 if(!validId(courseId))throw new Error('Kursus tidak valid.');
 const {rows,truncated}=await pageList(token,'courses/'+encodeURIComponent(courseId)+'/courseWorkMaterials','courseWorkMaterial',{courseWorkMaterialStates:'PUBLISHED',fields:'courseWorkMaterial(id,title,state,alternateLink),nextPageToken'},fetcher);
 return {items:rows.flatMap(x=>{const m=x as Record<string,unknown>;if(!m||!validId(m.id)||m.state!=='PUBLISHED'||typeof m.title!=='string'||typeof m.alternateLink!=='string')return [];const s=createSource('classroom',m.title.slice(0,120),m.alternateLink,'classroom-'+m.id);return s?[{id:m.id,title:s.title,url:s.url}]:[];}),truncated};
}
export function classroomSource(material:ClassroomMaterial,id:string):Source|null{return createSource('classroom',material.title,material.url,id);}
