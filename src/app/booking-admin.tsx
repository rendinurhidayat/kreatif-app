import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Image, Linking, Platform, Pressable, Share, Switch, View, useWindowDimensions } from 'react-native';
import { BookingQr } from '../components/booking-qr';
import { referenceUrl } from '../lib/booking-photo';
import { BrandSplash } from '../components/brand';
import { SubPage } from '../components/subpage';
import { Button, Card, Chips, DateField, Empty, ErrorText, Field, FormSection, LoadingCards, Pill, Row, Segmented, T } from '../components/ui';
import { useAuth } from '../lib/auth';
import { activeBooking, bookingError, bookingUrl, getBookings, getSettings, reviewBooking, reviewReschedule, saveSettings, scheduleLabel, statusLabel, statusTone, type Booking, type BookingFilter, type Settings } from '../lib/booking';
import { validDate } from '../lib/booking-validation';
import { showAlert } from '../lib/dialog';
import { rupiah } from '../lib/keuangan';
import { loadPackages, type Package } from '../lib/paket';
import { useRole } from '../lib/peran';
import { useColors } from '../lib/theme';

type Action='approve'|'reject'|'confirm_dp'|'cancel';
const filters=[{value:'reschedule',label:'Reschedule'},{value:'pending',label:'Review'},{value:'awaiting_dp',label:'DP'},{value:'confirmed',label:'Terkonfirmasi'},{value:'rejected',label:'Ditolak'},{value:'cancelled',label:'Batal'},{value:'all',label:'Semua'}] as const;

export default function BookingAdmin() {
  const {session,loading}=useAuth();
  const {ready,isOwner,team,failure,retry}=useRole();
  if(loading)return <BrandSplash/>;
  if(!session)return <Redirect href="/login"/>;
  if(!ready)return failure?<SubPage title="Booking klien"><ErrorText>Hak akses belum dimuat.</ErrorText><Button title="Coba lagi" onPress={retry}/></SubPage>:<BrandSplash/>;
  if(!isOwner)return <SubPage title="Booking klien"><Empty icon="lock-closed-outline" text="Hanya pemilik studio yang dapat mengelola booking."/></SubPage>;
  if(!team)return <SubPage title="Booking klien"><Empty icon="people-outline" text="Buat tim studio terlebih dahulu."/><Button title="Buka Tim" onPress={()=>router.push('/tim')}/></SubPage>;
  return <BookingWorkspace key={session.user.id+team.id} team={team.id} name={team.name}/>;
}

function BookingWorkspace({team,name}:{team:string;name:string}){
  const c=useColors(), wide=useWindowDimensions().width>=1200;
  const [tab,setTab]=useState<'inbox'|'settings'>('inbox');
  const [settings,setSettings]=useState<Settings|null>(null),[draft,setDraft]=useState<Settings|null>(null);
  const [packages,setPackages]=useState<Package[]>([]),[blocked,setBlocked]=useState(''),[dp,setDp]=useState('30');
  const [rows,setRows]=useState<Booking[]>([]),[filter,setFilter]=useState<BookingFilter>('pending'),[more,setMore]=useState(false);
  const [loading,setLoading]=useState(true),[listLoading,setListLoading]=useState(true),[error,setError]=useState(''),[listError,setListError]=useState(''),[notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false),[expanded,setExpanded]=useState<string|null>(null);
  const lock=useRef(false);
  const [showQr,setShowQr]=useState(false);
  const [reference,setReference]=useState<{id:string;url:string}|null>(null),[photoError,setPhotoError]=useState(''),[photoBusy,setPhotoBusy]=useState(false);
  const photoId=useRef('');
  const load=useCallback(async()=>{
    setLoading(true);setError('');
    try{
      const [existing,p]=await Promise.all([getSettings(team),loadPackages()]);
      const s=existing??{team_id:team,token:'',enabled:false,display_name:name||'STUDIO 8',package_ids:[],dp_percent:30,blocked_dates:[],terms:'',question:''};
      setSettings(existing);setDraft({...s,package_ids:s.package_ids.filter(id=>p.some(k=>k.id===id))});setDp(String(s.dp_percent));setPackages(p);
    }catch(e){setError(bookingError(e));}finally{setLoading(false);}
  },[team,name]);
  useFocusEffect(useCallback(()=>{void load();},[load]));
  const list=useCallback(async()=>{
    setListLoading(true);setListError('');setRows([]);setExpanded(null);setReference(null);photoId.current='';
    try{const r=await getBookings(team,filter);setRows(r.rows);setMore(r.rows.length===50);}
    catch(e){setListError(bookingError(e));}finally{setListLoading(false);}
  },[team,filter]);
  useFocusEffect(useCallback(()=>{void list();},[list]));
  const update=(change:Partial<Settings>)=>setDraft(prev=>prev?{...prev,...change}:prev);
  async function loadMore(){
    if(listLoading)return;setListLoading(true);setListError('');
    try{const r=await getBookings(team,filter,rows.length);setRows(prev=>[...prev,...r.rows.filter(x=>!prev.some(y=>y.id===x.id))]);setMore(r.rows.length===50);}
    catch(e){setListError(bookingError(e));}finally{setListLoading(false);}
  }
  async function save(){
    if(!draft||lock.current)return;setError('');setNotice('');
    if(!draft.display_name.trim()||!/^\d{1,3}$/.test(dp)||Number(dp)>100){setError('Isi nama studio dan DP 0–100%.');return;}
    lock.current=true;setBusy(true);
    try{const result=await saveSettings({...draft,dp_percent:Number(dp)});setSettings(result);setDraft(result);setNotice(result.enabled?'Form aktif. Tautan publik siap dibagikan.':'Pengaturan tersimpan. Form belum aktif.');}
    catch(e){setError(bookingError(e));}finally{lock.current=false;setBusy(false);}
  }
  async function share(url:string){
    setNotice('');
    try{if(Platform.OS==='web'&&navigator.clipboard){await navigator.clipboard.writeText(url);setNotice('Tautan disalin.');}else await Share.share({message:url});}
    catch{setNotice('Buka tautan lalu salin alamat dari browser.');}
  }
  async function act(b:Booking,action:Action){
    if(lock.current)return;
    lock.current=true;setBusy(true);setListError('');setNotice('');
    try{const changed=await reviewBooking(b.id,action);setRows(prev=>filter==='all'||filter===changed.status||(filter==='reschedule'&&activeBooking(changed.status)&&changed.reschedule_result==='pending')?prev.map(x=>x.id===changed.id?{...x,...changed}:x):prev.filter(x=>x.id!==changed.id));setNotice('Status: '+statusLabel[changed.status]);}
    catch(e){setListError(bookingError(e));}finally{lock.current=false;setBusy(false);}
  }
  async function viewReference(b:Booking){
    photoId.current=b.id;setPhotoBusy(true);setPhotoError('');setReference(null);
    try{const url=await referenceUrl(b.receipt);if(photoId.current===b.id)setReference({id:b.id,url});}
    catch(e){if(photoId.current===b.id)setPhotoError(bookingError(e));}
    finally{if(photoId.current===b.id)setPhotoBusy(false);}
  }
  async function reschedule(b:Booking,action:'approve'|'reject'){
    if(lock.current)return;lock.current=true;setBusy(true);setListError('');setNotice('');
    try{const changed=await reviewReschedule(b.id,action,b.reschedule_requested_at);setRows(prev=>filter==='reschedule'?prev.filter(x=>x.id!==changed.id):prev.map(x=>x.id===changed.id?{...x,...changed}:x));setNotice(action==='approve'?'Jadwal booking dan job diperbarui. Invoice tidak berubah.':'Reschedule ditolak. Jadwal sebelumnya tetap berlaku.');}
    catch(e){setListError(bookingError(e));}finally{lock.current=false;setBusy(false);}
  }
  function confirmReschedule(b:Booking,action:'approve'|'reject'){
    showAlert(action==='approve'?'Setujui reschedule?':'Tolak reschedule?',action==='approve'?'Jadwal diperiksa ulang dan job terkait dipindahkan tanpa mengubah invoice atau pembayaran.':'Klien melihat keputusan pada halaman status. Jadwal lama tidak berubah.',[{text:'Kembali',style:'cancel'},{text:'Lanjutkan',onPress:()=>void reschedule(b,action)}]);
  }
  function confirm(b:Booking,action:Action){
    const prompts:Record<Action,[string,string]>={approve:['Setujui booking?','Jadwal diperiksa ulang. Job dan draft invoice (jika ada paket) akan dibuat; tidak ada transaksi otomatis.'],reject:['Tolak permintaan?','Klien akan melihat status Ditolak pada tautan status.'],confirm_dp:['Konfirmasi DP?','Pastikan pembayaran DP benar-benar diterima dan sudah dicatat pada invoice. Konfirmasi ini mengaktifkan portal klien, bukan mencatat transaksi baru.'],cancel:['Batalkan booking?','Akses portal klien dicabut. Job, invoice, dan transaksi tetap ada; tinjau dan rekonsiliasi secara manual.']};
    showAlert(prompts[action][0],prompts[action][1],[{text:'Kembali',style:'cancel'},{text:'Lanjutkan',style:action==='reject'||action==='cancel'?'destructive':'default',onPress:()=>void act(b,action)}]);
  }
  const linked=settings?.enabled&&settings.token;
  const badge=settings?.enabled?{label:'Form aktif',tone:'good' as const}:{label:'Form nonaktif',tone:'neutral' as const};
  return <SubPage title="Booking klien" subtitle="Permintaan klien, persetujuan jadwal, dan pengaturan form." fallback="/">
    <Card style={{gap:12,padding:16}}>
      <Row style={{justifyContent:'space-between'}}><Row><Ionicons name="calendar-outline" size={23} color={c.accent}/><T variant="heading">Form booking publik</T></Row><Pill {...badge}/></Row>
      <T variant="small">{linked?'Bagikan link ke klien; mereka tidak perlu login.':'Aktifkan form di Pengaturan agar klien dapat mengirim permintaan.'}</T>
      {linked?<><Field label="Tautan booking" accessibilityLabel="Tautan booking" value={bookingUrl(settings!.token)} editable={false} selectTextOnFocus/><View style={{flexDirection:wide?'row':'column',gap:8}}><View style={{flex:wide?1:undefined}}><Button title="Salin / bagikan tautan" icon="share-social-outline" onPress={()=>void share(bookingUrl(settings!.token))}/></View><View style={{flex:wide?1:undefined}}><Button title="Lihat form klien" variant="secondary" icon="open-outline" onPress={()=>void Linking.openURL(bookingUrl(settings!.token))}/></View></View><Button title={showQr?'Sembunyikan QR Code':'Lihat QR Code booking'} icon="qr-code-outline" variant="secondary" onPress={()=>setShowQr(v=>!v)}/>{showQr&&<BookingQr url={bookingUrl(settings!.token)}/>}</>:<Button title="Atur form booking"  icon="settings-outline" onPress={()=>setTab('settings')}/>}
    </Card>
    <Segmented options={[{value:'inbox',label:'Permintaan'},{value:'settings',label:'Pengaturan'}]} value={tab} onChange={setTab}/>
    {!!notice&&<T color={c.income}>{notice}</T>}<ErrorText>{error}</ErrorText>
    {tab==='inbox'?<>
      <Row style={{justifyContent:'space-between'}}><T variant="heading">Antrean booking</T><Pressable accessibilityRole="button" onPress={list} style={{minHeight:44,justifyContent:'center'}}><T color={c.accent}>Muat ulang</T></Pressable></Row>
      <Chips options={filters.map(x=>({...x}))} value={filter} onChange={setFilter} scroll/>
      <ErrorText>{listError}</ErrorText>
      {listLoading&&!rows.length?<LoadingCards/>:!rows.length?<Empty icon="calendar-clear-outline" text="Belum ada booking pada status ini."/>:rows.map(b=><Card key={b.id} style={{gap:12,padding:16}}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Detail booking '+b.client_name} accessibilityState={{expanded:expanded===b.id}} onPress={()=>{setExpanded(expanded===b.id?null:b.id);setReference(null);setPhotoError('');setPhotoBusy(false);photoId.current='';}}>
          <Row style={{alignItems:'flex-start'}}><View style={{flex:1,minWidth:0,gap:6}}><T variant="heading">{b.client_name}</T><T>{b.job_type} · {b.package_name??'Penawaran khusus'}</T><T variant="small">{b.shoot_date}{b.shoot_until!==b.shoot_date?' – '+b.shoot_until:''} · {b.shoot_time.slice(0,5)}–{b.shoot_end.slice(0,5)} WIB</T><T variant="small" numberOfLines={2}>{b.location}</T></View><View style={{alignItems:'flex-end',gap:7}}><Pill label={statusLabel[b.status]} tone={statusTone(b.status)}/>{activeBooking(b.status)&&b.reschedule_result==='pending'&&<Pill label="Reschedule" tone="warn"/>}<Ionicons name={expanded===b.id?'chevron-up':'chevron-down'} size={18} color={c.muted}/></View></Row>
        </Pressable>
        {expanded===b.id&&<View style={{borderTopWidth:1,borderTopColor:c.border,paddingTop:12,gap:11}}>
          <T variant="label">Kontak klien</T><T>{b.phone}{b.email?' · '+b.email:''}</T>
          <Button title="Hubungi via WhatsApp" variant="secondary" icon="logo-whatsapp" onPress={()=>void Linking.openURL('https://wa.me/'+b.phone)}/>
          <T variant="label">Ringkasan harga</T><T>{b.package_price===null?'Negosiasi':rupiah(b.package_price)}{b.dp_amount?' · Target DP '+rupiah(b.dp_amount):''}</T>
          {!!b.notes&&<><T variant="label">Catatan</T><T>{b.notes}</T></>}
          {!!b.question_snapshot&&<><T variant="label">{b.question_snapshot}</T><T>{b.answer}</T></>}
          {!!b.reference_url&&<><T variant="label">Tautan referensi (dikirim klien)</T><T>{b.reference_url}</T></>}
          <T variant="label">Foto referensi privat</T>
          {reference?.id===b.id?<Image accessibilityLabel="Foto referensi klien" source={{uri:reference.url}} resizeMode="contain" style={{width:'100%',height:230,borderRadius:12}} onError={()=>setPhotoError('Foto tidak dapat dimuat. Muat ulang foto.')}/>:null}
          <Button title={reference?.id===b.id?'Muat ulang foto referensi':'Lihat foto referensi'} icon="image-outline" variant="secondary" loading={photoBusy} onPress={()=>void viewReference(b)}/><ErrorText>{photoError}</ErrorText>
          {activeBooking(b.status)&&b.reschedule_result==='pending'&&<View style={{gap:10,padding:12,borderWidth:1,borderColor:c.accent,borderRadius:12}}>
            <T variant="heading">Permintaan reschedule</T><T variant="small">Jadwal yang diusulkan (WIB)</T><T>{scheduleLabel(b.reschedule_day,b.reschedule_until,b.reschedule_start,b.reschedule_end)}</T>
            <Button title="Setujui reschedule" icon="checkmark" loading={busy} onPress={()=>confirmReschedule(b,'approve')}/>
            <Button title="Tolak reschedule" variant="danger" disabled={busy} onPress={()=>confirmReschedule(b,'reject')}/>
          </View>}
          {b.project_id&&<Button title="Buka job" variant="secondary" icon="briefcase-outline" onPress={()=>router.push({pathname:'/proyek/[id]',params:{id:b.project_id!}})}/>}
          {b.invoice_id&&<Button title="Buka invoice" variant="secondary" icon="receipt-outline" onPress={()=>router.push({pathname:'/invoice/form',params:{id:b.invoice_id!}})}/>}
          {!!settings?.token&&<Button title="Salin tautan status klien" variant="secondary" icon="link-outline" onPress={()=>void share(bookingUrl(settings.token,b.receipt))}/>}
          {b.status==='pending'&&<><Button title={b.package_price===null?'Setujui & buat job':'Setujui & buat job + invoice'} loading={busy} onPress={()=>confirm(b,'approve')}/><Button title="Tolak booking" variant="danger" disabled={busy} onPress={()=>confirm(b,'reject')}/></>}
          {b.status==='awaiting_dp'&&<><T variant="small">Catat penerimaan DP melalui invoice dan buku Bisnis seperti biasa sebelum konfirmasi.</T><Button title="Konfirmasi DP" loading={busy} onPress={()=>confirm(b,'confirm_dp')}/></>}
          {(b.status==='awaiting_dp'||b.status==='confirmed')&&<Button title="Batalkan booking" variant="danger" disabled={busy} onPress={()=>confirm(b,'cancel')}/>}
        </View>}
      </Card>)}
      {more&&<Button title="Muat booking berikutnya" variant="secondary" loading={listLoading} onPress={loadMore}/>}
    </>:loading?<LoadingCards/>:draft?<>
      <FormSection icon="globe-outline" title="Publikasi form">
        <Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><T>Aktifkan booking publik</T><T variant="small">Pengaturan baru berlaku setelah disimpan.</T></View><Switch accessibilityLabel="Aktifkan booking publik" value={draft.enabled} onValueChange={enabled=>update({enabled})} trackColor={{true:c.accent,false:c.border}}/></Row>
        <Field label="Nama studio di form" accessibilityLabel="Nama studio di form" value={draft.display_name} onChangeText={display_name=>update({display_name})} maxLength={100}/>
        <Field label="DP (%)" accessibilityLabel="DP (%)" value={dp} onChangeText={setDp} maxLength={3} keyboardType="number-pad"/>
      </FormSection>
      <FormSection icon="pricetags-outline" title="Paket untuk klien" hint="Centang hanya paket yang boleh dilihat publik (nama, jenis, deskripsi, harga).">
        {packages.length?packages.map(p=><Pressable key={p.id} accessibilityRole="checkbox" accessibilityLabel={'Publikasikan '+p.name} accessibilityState={{checked:draft.package_ids.includes(p.id)}} onPress={()=>update({package_ids:draft.package_ids.includes(p.id)?draft.package_ids.filter(x=>x!==p.id):[...draft.package_ids,p.id]})} style={{padding:12,borderWidth:1,borderColor:c.border,borderRadius:12}}><Row><Ionicons name={draft.package_ids.includes(p.id)?'checkbox':'square-outline'} size={23} color={draft.package_ids.includes(p.id)?c.accent:c.muted}/><View style={{flex:1}}><T>{p.name}</T><T variant="small">{p.job_type??'Semua layanan'} · {rupiah(p.price)}</T></View></Row></Pressable>):<T variant="small">Belum ada paket harga. Klien tetap bisa meminta penawaran khusus.</T>}
        <Button title="Kelola paket harga" variant="secondary" onPress={()=>router.push('/paket')}/>
      </FormSection>
      <FormSection icon="calendar-outline" title="Tanggal tidak dapat dipesan">
        <DateField label="Pilih tanggal" value={blocked} onChange={setBlocked} optional/>
        <Button title="Blokir tanggal" icon="add" variant="secondary" disabled={!validDate(blocked)||draft.blocked_dates.includes(blocked)||draft.blocked_dates.length>=366} onPress={()=>{update({blocked_dates:[...draft.blocked_dates,blocked].sort()});setBlocked('');}}/>
        {draft.blocked_dates.map(d=><Row key={d} style={{justifyContent:'space-between'}}><T>{d}</T><Pressable accessibilityRole="button" accessibilityLabel={'Buka blokir '+d} onPress={()=>update({blocked_dates:draft.blocked_dates.filter(x=>x!==d)})} style={{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center'}}><Ionicons name="close-circle-outline" size={23} color={c.expense}/></Pressable></Row>)}
      </FormSection>
      <FormSection icon="document-text-outline" title="Form & ketentuan">
        <Field label="Pertanyaan tambahan (opsional, wajib dijawab jika diisi)" accessibilityLabel="Pertanyaan tambahan" value={draft.question} onChangeText={question=>update({question})} maxLength={200}/>
        <Field label="Syarat dan ketentuan publik (opsional)" accessibilityLabel="Syarat dan ketentuan publik" value={draft.terms} onChangeText={terms=>update({terms})} multiline maxLength={2000}/>
      </FormSection>
      <ErrorText>{error}</ErrorText><Button title="Simpan pengaturan" icon="checkmark" loading={busy} onPress={save}/>
    </>:<Button title="Coba lagi" onPress={load}/>}
  </SubPage>;
}
