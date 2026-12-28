import { useState } from 'react';
import { View } from 'react-native';
import { academyAskTutor } from '../lib/academy-live-api';
import type { Module } from '../lib/academy-lms';
import { Button, Card, Chips, ErrorText, Field, T } from './ui';
export function AcademyTutor({team,enrollment,modules}:{team:string;enrollment:string|null;modules:Module[]}){
 const [id,setId]=useState(modules[0]?.id??''),[question,setQuestion]=useState(''),[reply,setReply]=useState(''),[error,setError]=useState(''),[asking,setAsking]=useState(false);
 const chosen=modules.find(m=>m.id===id)??modules[0];
 const ask=async()=>{if(!chosen||!question.trim()||asking)return;setAsking(true);setError('');setReply('');try{setReply(await academyAskTutor(team,enrollment,chosen.id,question));}catch(e){setError((e as Error).message);}finally{setAsking(false);}};
 return <Card style={{gap:12}}><T variant="heading">AI Tutor</T><T variant="small">Tanya materi modul yang dapat Anda akses. Pertanyaan dan materi modul dikirim ke provider AI studio untuk menghasilkan jawaban. Jangan masukkan data pribadi, klien, atau rahasia. AI dapat keliru; konfirmasi dengan mentor.</T>
 {!chosen?<T>Belum ada materi yang dapat diakses.</T>:<View style={{gap:8}}><T variant="label">Pilih modul</T><Chips value={chosen.id} options={modules.map(m=>({value:m.id,label:m.lesson.title}))} onChange={v=>{if(!asking){setId(v);setReply('');setError('');}}}/><Field label="Pertanyaan untuk AI Tutor" value={question} onChangeText={setQuestion} multiline maxLength={1200} editable={!asking}/><Button title="Tanya AI Tutor" loading={asking} disabled={!question.trim()||asking} onPress={()=>{void ask();}}/>{!!reply&&<Card style={{gap:6}}><T variant="label">Jawaban AI Tutor</T><T>{reply}</T></Card>}</View>}{!!error&&<ErrorText>{error}</ErrorText>}</Card>;
}
