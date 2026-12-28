import { supabase } from './supabase';
import type { Dashboard } from './kanae-core';

export async function loadKanae(team: string): Promise<Dashboard> {
  const { data, error } = await supabase.rpc('kanae_dashboard', {p_team:team});
  if (error) throw error;
  if (!data || !Array.isArray(data.runs) || !Array.isArray(data.approvals)) throw new Error('Respons Kanae tidak valid.');
  return data as Dashboard;
}
export async function runKanae(team: string) {
  const { error } = await supabase.rpc('kanae_run',{p_team:team});
  if(error) throw error;
}
export async function decideKanae(team:string,id:string,decision:'approved'|'rejected') {
  const {error} = await supabase.rpc('kanae_decide',{p_team:team,p_id:id,p_decision:decision});
  if(error) throw error;
}
export async function summarizeKanae(team:string,run:string):Promise<string> {
  const {data,error}=await supabase.functions.invoke('kanae-summary',{body:{team,run,consent:true}});
  if(error) throw error;
  if(typeof data?.summary!=='string'||!data.summary.trim()) throw new Error('Ringkasan AI belum tersedia.');
  return data.summary;
}
export function kanaeError(e:unknown) {
  const err=e as {code?:string;message?:string};
  if(err?.code==='PGRST202'||err?.code==='42883') return 'Kanae Core belum dipasang pada database ini. Hubungi administrator.';
  if(err?.code==='42501') return 'Akses ditolak. Hanya pemilik tim yang dapat menggunakan Kanae Core.';
  if(err?.code==='P0002') return 'Usulan sudah diputuskan atau kedaluwarsa. Muat ulang.';
  return err?.message?.startsWith('Batas ') ? err.message : 'Kanae tidak dapat memproses permintaan. Coba lagi.';
}
