import {useEffect,useRef,useState} from 'react';
import {Platform,View} from 'react-native';
import {Button,Card,ErrorText,T} from './ui';
import {CLASSROOM_SCOPES,classroomCourses,classroomMaterials,classroomSource,type ClassroomCourse,type ClassroomMaterial} from '../lib/classroom';
import type {Source} from '../lib/academy-lms';
type TokenResponse={access_token?:string;error?:string;expires_in?:number};
type OAuth={initTokenClient:(args:{client_id:string;scope:string;include_granted_scopes:boolean;callback:(r:TokenResponse)=>void;error_callback:()=>void})=>{requestAccessToken:(args:{prompt:string})=>void};hasGrantedAllScopes:(r:TokenResponse,...scopes:readonly string[])=>boolean};
const getOAuth=()=>Platform.OS==='web'?(window as unknown as {google?:{accounts?:{oauth2?:OAuth}}}).google?.accounts?.oauth2:undefined;
const clientId=process.env.EXPO_PUBLIC_CLASSROOM_CLIENT_ID;
export function ClassroomImport({onAdd}:{onAdd:(source:Source)=>void}){
 const token=useRef(''),active=useRef(true),generation=useRef(0);
 const [ready,setReady]=useState(false),[loading,setLoading]=useState(false),[connected,setConnected]=useState(false),[error,setError]=useState(''),[courses,setCourses]=useState<ClassroomCourse[]>([]),[materials,setMaterials]=useState<ClassroomMaterial[]>([]),[notice,setNotice]=useState('');
 useEffect(()=>{
  active.current=true;
  if(Platform.OS!=='web'||!clientId)return ()=>{active.current=false;token.current='';};
  if(getOAuth()){Promise.resolve().then(()=>active.current&&setReady(true));return ()=>{active.current=false;token.current='';};}
  let script=document.querySelector<HTMLScriptElement>('script[data-academy-gis]');
  const load=()=>{if(active.current)setReady(!!getOAuth());};
  const failed=()=>{if(active.current)setError('Pustaka Google tidak dapat dimuat.');};
  if(!script){script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;script.dataset.academyGis='true';document.head.appendChild(script);}
  script.addEventListener('load',load);script.addEventListener('error',failed);
  return ()=>{active.current=false;token.current='';script?.removeEventListener('load',load);script?.removeEventListener('error',failed);};
 },[]);
 const clear=()=>{generation.current++;token.current='';setConnected(false);setCourses([]);setMaterials([]);setNotice('');setError('');setLoading(false);};
 const connect=()=>{
  const oauth=getOAuth();if(!oauth||!clientId)return;
  const g=++generation.current;setLoading(true);setError('');
  try{
   oauth.initTokenClient({client_id:clientId,scope:CLASSROOM_SCOPES.join(' '),include_granted_scopes:false,callback:async r=>{
    if(!active.current||g!==generation.current)return;
    try{
     if(r.error||!r.access_token||!oauth.hasGrantedAllScopes(r,...CLASSROOM_SCOPES))throw new Error('Izin baca Classroom belum lengkap.');
     token.current=r.access_token;const result=await classroomCourses(token.current);if(!active.current||g!==generation.current)return;
     setCourses(result.items);setConnected(true);setMaterials([]);setNotice(result.truncated?'Hanya 500 kursus pertama yang ditampilkan.':'');
    }catch(e){if(active.current&&g===generation.current){token.current='';setError((e as Error).message);}}finally{if(active.current&&g===generation.current)setLoading(false);}
   },error_callback:()=>{if(active.current&&g===generation.current){setLoading(false);setError('Koneksi Google dibatalkan atau popup diblokir.');}}}).requestAccessToken({prompt:'consent'});
  }catch{setLoading(false);setError('Koneksi Google tidak dapat dimulai.');}
 };
 const select=async(id:string)=>{const g=++generation.current;setLoading(true);setError('');setMaterials([]);try{const result=await classroomMaterials(token.current,id);if(active.current&&g===generation.current){setMaterials(result.items);setNotice(result.truncated?'Hanya 500 materi pertama yang ditampilkan.':'');}}catch(e){if(active.current&&g===generation.current)setError((e as Error).message);}finally{if(active.current&&g===generation.current)setLoading(false);}};
 return <Card style={{gap:8}}><T variant="heading">Import Google Classroom</T><T variant="small">Impor tautan materi yang telah dipublikasikan. Akses Google tetap mengikuti izin kursus. Tidak membaca nilai, daftar siswa atau isi dokumen.</T>
 {Platform.OS!=='web'?<T variant="small">Hubungkan Classroom melalui versi web STUDIO 8.</T>:!clientId?<T variant="small">Client ID Google Classroom belum dikonfigurasi.</T>:!connected?<Button title="Hubungkan Google Classroom" disabled={!ready||loading} loading={loading} onPress={connect}/>:<>
 <Button title="Putuskan sesi Classroom" variant="secondary" onPress={clear}/>
 <T variant="label">Pilih kursus</T>{courses.map(c=><Button key={c.id} title={c.name} variant="secondary" disabled={loading} onPress={()=>{void select(c.id);}}/>)}{!courses.length&&<T variant="small">Tidak ada kursus aktif.</T>}
 {loading&&<T variant="small">Memuat materi...</T>}
 {materials.map(m=><View key={m.id} style={{gap:6}}><T>{m.title}</T><Button title={'Tambahkan '+m.title} variant="secondary" onPress={()=>{const s=classroomSource(m,'classroom-'+m.id.slice(0,80));if(s)onAdd(s);}}/></View>)}
 </>}
 {!!notice&&<T variant="small">{notice}</T>}{!!error&&<ErrorText>{error}</ErrorText>}</Card>;
}
