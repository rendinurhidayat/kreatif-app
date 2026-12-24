import { Platform } from 'react-native';
import { supabase } from './supabase';
import type { Package } from './paket';
import { isUuid } from './booking-validation';
export type BookingStatus = 'pending'|'awaiting_dp'|'confirmed'|'rejected'|'cancelled';
export type Settings = {team_id:string;token:string;enabled:boolean;display_name:string;package_ids:string[];dp_percent:number;blocked_dates:string[];terms:string;question:string};
export type BookingContext = {display_name:string;dp_percent:number;terms:string;question:string;version:string;packages:Package[]};
export type Booking = {id:string;team_id:string;receipt:string;client_name:string;phone:string;email:string;job_type:string;kind:string;package_name:string|null;package_price:number|null;dp_amount:number;shoot_date:string;shoot_until:string;shoot_time:string;shoot_end:string;location:string;notes:string;answer:string;reference_url:string;question_snapshot:string;status:BookingStatus;project_id:string|null;invoice_id:string|null;created_at:string};
export type Receipt = {status:BookingStatus;dp_amount:number;portal_token:string|null};
export const statusLabel:Record<BookingStatus,string> = {pending:'Menunggu review',awaiting_dp:'Menunggu DP',confirmed:'Terkonfirmasi',rejected:'Ditolak',cancelled:'Dibatalkan'};
export const statusTone = (status:BookingStatus) => status==='confirmed'?'good':status==='rejected'||status==='cancelled'?'bad':'warn';
export function bookingUrl(token:string, receipt?:string) {
  const base=process.env.EXPO_PUBLIC_WEB_URL || (Platform.OS==='web' && typeof window!=='undefined'?window.location.origin:'');
  return base.replace(/\/$/,'')+'/booking?studio='+encodeURIComponent(token)+(receipt?'&receipt='+encodeURIComponent(receipt):'');
}
export async function getContext(token:string) {
  if (!isUuid(token)) return null;
  const {data,error}=await supabase.rpc('booking_context',{p_token:token});
  if(error) throw error;
  return data as BookingContext|null;
}
export async function checkSlot(token:string,day:string,last:string,start:string,end:string) {
  const {data,error}=await supabase.rpc('booking_check',{p_token:token,p_day:day,p_last:last,p_start:start,p_end:end});
  if(error) throw error;
  return data===true;
}
export async function submitBooking(token:string,submission:string,details:Record<string,unknown>) {
  const {data,error}=await supabase.rpc('booking_submit',{p_token:token,p_submission:submission,p_details:details});
  if(error) throw error;
  if(!isUuid(data?.receipt)) throw new Error('Booking belum berhasil. Coba lagi.');
  return data.receipt as string;
}
export async function getReceipt(token:string,receipt:string) {
  if(!isUuid(token)||!isUuid(receipt)) return null;
  const {data,error}=await supabase.rpc('booking_status',{p_token:token,p_receipt:receipt});
  if(error) throw error;
  return data as Receipt|null;
}
export async function getSettings(team:string) {
  const {data,error}=await supabase.from('booking_settings').select('*').eq('team_id',team).maybeSingle();
  if(error) throw error;
  return data as Settings|null;
}
export async function saveSettings(s:Settings) {
  const {data,error}=await supabase.rpc('save_booking_settings',{p_team:s.team_id,p_enabled:s.enabled,p_name:s.display_name,p_packages:s.package_ids,p_dp:s.dp_percent,p_blocked:s.blocked_dates,p_terms:s.terms,p_question:s.question});
  if(error) throw error;
  return (Array.isArray(data)?data[0]:data) as Settings;
}
export async function getBookings(team:string,filter:'all'|BookingStatus,offset=0) {
  let q=supabase.from('booking_requests').select('id,team_id,receipt,client_name,phone,email,job_type,kind,package_name,package_price,dp_amount,shoot_date,shoot_until,shoot_time,shoot_end,location,notes,answer,reference_url,question_snapshot,status,project_id,invoice_id,created_at').eq('team_id',team);
  if(filter!=='all') q=q.eq('status',filter);
  const {data,error,count}=await q.order('created_at',{ascending:false}).range(offset,offset+49);
  if(error) throw error;
  return {rows:(data??[]) as Booking[],count};
}
export async function pendingBookings(team:string) {
  const {count,error}=await supabase.from('booking_requests').select('id',{count:'exact',head:true}).eq('team_id',team).eq('status','pending');
  if(error) throw error;
  return count??0;
}
export async function reviewBooking(id:string,action:'approve'|'reject'|'confirm_dp'|'cancel') {
  const {data,error}=await supabase.rpc('review_booking',{p_id:id,p_action:action});
  if(error) throw error;
  return (Array.isArray(data)?data[0]:data) as Booking;
}
export function bookingError(e:unknown) {
  return typeof e==='object'&&e&&'message' in e&&typeof e.message==='string'?e.message:'Terjadi kesalahan. Coba lagi.';
}
