import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, View, useWindowDimensions } from 'react-native';
import { BookingPhotoField } from '../components/booking-photo-field';
import { uploadReference, type ReferencePhoto } from '../lib/booking-photo';
import { Logo } from '../components/brand';
import { Button, Card, DateField, ErrorText, Field, FormSection, LoadingCards, Pill, Row, SafeTop, T, TimeField, Chips } from '../components/ui';
import { activeBooking, bookingError, bookingUrl, checkSlot, getContext, getReceipt, requestReschedule, scheduleLabel, statusLabel, statusTone, submitBooking, type BookingContext, type Receipt } from '../lib/booking';
import { contactError, dpAmount, isUuid, newSubmissionId, scheduleError } from '../lib/booking-validation';
import { formatDate, rupiah } from '../lib/keuangan';
import { portalUrl } from '../lib/portal';
import { jobTypes, kinds, type Kind } from '../lib/proyek';
import { fonts, useAppearance, useColors, useIsDark } from '../lib/theme';

export default function BookingPage() {
  const {studio,receipt,photoFailed}=useLocalSearchParams<{studio?:string;receipt?:string;photoFailed?:string}>();
  const token=typeof studio==='string'?studio:'';
  const receiptId=typeof receipt==='string'?receipt:'';
  // New link => new local form instance, never carry PII across studios.
  return <BookingForm key={token+':'+receiptId} token={token} receiptId={receiptId} photoFailed={photoFailed==='1'}/>;
}

function BookingForm({token,receiptId,photoFailed}:{token:string;receiptId:string;photoFailed:boolean}) {
  const c=useColors(), dark=useIsDark(), {setMode}=useAppearance();
  const wide=useWindowDimensions().width>=900;
  const [context,setContext]=useState<BookingContext|null>(null);
  const [status,setStatus]=useState<Receipt|null>(null);
  const [loading,setLoading]=useState(true), [error,setError]=useState(''), [notice,setNotice]=useState('');
  const [name,setName]=useState(''), [phone,setPhone]=useState(''), [email,setEmail]=useState('');
  const [service,setService]=useState(''), [other,setOther]=useState(''), [kind,setKind]=useState<Kind>('foto'), [packageId,setPackageId]=useState('');
  const [day,setDay]=useState(''), [last,setLast]=useState(''), [start,setStart]=useState(''), [end,setEnd]=useState('');
  const [location,setLocation]=useState(''), [notes,setNotes]=useState(''), [answer,setAnswer]=useState(''), [reference,setReference]=useState('');
  const [photo,setPhoto]=useState<ReferencePhoto|null>(null);
  const [rescheduling,setRescheduling]=useState(false);
  const [consent,setConsent]=useState(false), [website,setWebsite]=useState('');
  const [busy,setBusy]=useState(false), [checking,setChecking]=useState(false), [slot,setSlot]=useState<{key:string;free:boolean}|null>(null);
  const [checkIssue,setCheckIssue]=useState<{key:string;text:string}|null>(null);
  const submission=useRef(''), locked=useRef(false);
  const load=useCallback(async()=>{
    setLoading(true);setError('');setNotice('');
    try {
      if(receiptId) setStatus(await getReceipt(token,receiptId));
      else { setContext(await getContext(token)); setConsent(false); setSlot(null); setPackageId(''); }
    } catch(e){setError(bookingError(e));} finally{setLoading(false);}
  },[token,receiptId]);
  useEffect(()=>{let active=true;void Promise.resolve().then(()=>{if(active)void load();});return ()=>{active=false;};},[load]);
  const selected=context?.packages.find(p=>p.id===packageId);
  const serviceName=service==='Lainnya'?other.trim():service;
  const serviceOptions=[...new Set([...jobTypes.map(j=>j.label),...(context?.packages.map(p=>p.job_type?.trim()).filter((v):v is string=>!!v)??[])])].filter(v=>v!=='Lainnya');
  const visiblePackages=context?.packages.filter(p=>!p.job_type?.trim()||p.job_type.trim().toLowerCase()===serviceName.toLowerCase())??[];
  const dateEnd=last||day;
  const slotKey=[day,dateEnd,start,end].join('|');
  const estimate=selected&&context?dpAmount(selected.price,context.dp_percent):0;
  function changeService(value:string){setService(value);setPackageId('');}
  async function check(){
    const problem=scheduleError(day,dateEnd,start,end);setCheckIssue(problem?{key:slotKey,text:problem}:null);if(problem)return;
    setChecking(true);setSlot(null);
    try{setSlot({key:slotKey,free:await checkSlot(token,day,dateEnd,start,end)});}catch(e){setCheckIssue({key:slotKey,text:bookingError(e)});}finally{setChecking(false);}
  }
  async function submit(){
    if(locked.current||!context)return;
    const problem=contactError(name,phone,email,location)||(!serviceName?'Pilih jenis layanan.':'')||scheduleError(day,dateEnd,start,end)||(context.question&&!answer.trim()?'Jawab pertanyaan dari studio.':'')||(reference.trim()&&!/^https:\/\/[^\s]+$/.test(reference.trim())?'Gunakan tautan referensi HTTPS.':'')||(!consent?'Setujui pengiriman data booking terlebih dahulu.':'');
    setError(problem);
    if(problem)return;
    locked.current=true;setBusy(true);
    try{
      if(!submission.current)submission.current=newSubmissionId();
      const id=await submitBooking(token,submission.current,{name,phone,email,job_type:serviceName,kind,package_id:selected?.id??'',package_price:selected?.price,package_name:selected?.name,shoot_date:day,shoot_until:dateEnd,shoot_time:start,shoot_end:end,location,notes,answer,reference_url:reference,consent,website,version:context.version});
      let failed=false;
      if(photo){try{await uploadReference(id,photo);}catch{failed=true;}}
      router.replace({pathname:'/booking',params:{studio:token,receipt:id,...(failed?{photoFailed:'1'}:{})}});
    }catch(e){setError(bookingError(e));}finally{locked.current=false;setBusy(false);}
  }
  async function sendReschedule(){
    if(locked.current||!status)return;
    const problem=scheduleError(day,dateEnd,start,end);setError(problem);if(problem)return;
    locked.current=true;setBusy(true);setNotice('');
    try{await requestReschedule(token,receiptId,day,dateEnd,start,end);setStatus(await getReceipt(token,receiptId));setRescheduling(false);setNotice('Permintaan perubahan jadwal dikirim. Jadwal lama tetap berlaku sampai disetujui.');}
    catch(e){setError(bookingError(e));}finally{locked.current=false;setBusy(false);}
  }
  async function retryPhoto(){
    if(!photo||locked.current||!status)return;
    locked.current=true;setBusy(true);setError('');
    try{await uploadReference(receiptId,photo);setPhoto(null);setStatus(await getReceipt(token,receiptId));setNotice('Foto referensi berhasil dikirim.');}
    catch(e){setError(bookingError(e));try{setStatus(await getReceipt(token,receiptId));}catch{/* keep current receipt */}}
    finally{locked.current=false;setBusy(false);}
  }
  async function shareReceipt(){
    try{
      const url=bookingUrl(token,receiptId);
      if(Platform.OS==='web'&&navigator.clipboard){await navigator.clipboard.writeText(url);setNotice('Tautan status disalin. Simpan untuk memantau booking.');}
      else await Share.share({message:url});
    }catch{setNotice('Salin alamat halaman ini dari browser.');}
  }
  const header=<Row style={{justifyContent:'space-between',gap:12}}><Row style={{gap:10,flex:1}}><View style={{backgroundColor:'#101614',borderRadius:12,padding:4}}><Logo size={36}/></View><T style={{fontFamily:fonts.numHeavy,fontSize:19,letterSpacing:-0.5}}>STUDIO 8</T></Row><Pressable accessibilityRole="button" accessibilityLabel={dark?'Aktifkan mode terang':'Aktifkan mode gelap'} onPress={()=>setMode(dark?'light':'dark')} style={{width:44,height:44,borderRadius:15,alignItems:'center',justifyContent:'center',backgroundColor:c.surface}}><Ionicons name={dark?'sunny-outline':'moon-outline'} size={22} color={c.text}/></Pressable></Row>;
  return <View style={{flex:1,backgroundColor:c.bg}}><SafeTop/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{width:'100%',maxWidth:1100,alignSelf:'center',paddingHorizontal:wide?32:16,paddingTop:16,paddingBottom:60,gap:20}}>
    {header}
    {loading?<LoadingCards label="Memuat booking…"/>:receiptId?<Card style={{maxWidth:560,width:'100%',alignSelf:'center',gap:16,padding:24}}>
      <Ionicons name={status?'checkmark-circle-outline':'alert-circle-outline'} color={status?c.accent:c.muted} size={48}/>
      <T variant="display">{status?'Status booking':'Tautan status tidak tersedia'}</T>
      {status&&<><Row><Pill label={statusLabel[status.status]} tone={statusTone(status.status)}/></Row>
        <T variant="muted">{status.status==='pending'?'Permintaan diterima. Studio akan menghubungi Anda untuk konfirmasi jadwal.':status.status==='awaiting_dp'?'Studio telah menyetujui permintaan. Tunggu instruksi pembayaran DP dari studio.':status.status==='confirmed'?'Booking Anda telah dikonfirmasi.':'Booking tidak dilanjutkan. Hubungi studio untuk informasi lebih lanjut.'}</T>
        {status.status==='awaiting_dp'&&<><T variant="small">Target DP</T><T variant="title">{rupiah(status.dp_amount)}</T></>}
        {status.status==='confirmed'&&isUuid(status.portal_token)&&<Button title="Buka portal klien" icon="arrow-forward" onPress={()=>{void Linking.openURL(portalUrl(status.portal_token!));}}/>}
        {!!status.shoot_date&&<><T variant="label">Jadwal booking (WIB)</T><T>{scheduleLabel(status.shoot_date,status.shoot_until,status.shoot_time,status.shoot_end)}</T></>}
        {photoFailed&&!status.reference_uploaded&&!status.reference_allowed&&<T color={c.expense}>Booking diterima, tetapi foto belum berhasil dikirim. Hubungi studio untuk mengirim referensi.</T>}
        {status.reference_uploaded?<Row><Ionicons name="checkmark-circle" size={19} color={c.income}/><T color={c.income}>Foto referensi diterima</T></Row>:status.reference_allowed&&<View style={{gap:8,borderTopWidth:1,borderTopColor:c.border,paddingTop:12}}>
          {photoFailed&&<T color={c.expense}>Booking diterima, tetapi unggahan foto belum berhasil. Silakan coba kembali.</T>}
          <BookingPhotoField photo={photo} onChange={setPhoto} disabled={busy}/>
          {photo&&<Button title="Kirim foto referensi" icon="cloud-upload-outline" loading={busy} onPress={retryPhoto}/>}
        </View>}
        {status.shoot_date&&activeBooking(status.status)&&<View style={{gap:10,borderTopWidth:1,borderTopColor:c.border,paddingTop:12}}>
          {status.reschedule_result==='pending'?<><Pill label="Reschedule menunggu review" tone="warn"/><T>{scheduleLabel(status.reschedule_day,status.reschedule_until,status.reschedule_start,status.reschedule_end)}</T><T variant="small">Jadwal lama tetap berlaku sampai studio menyetujui.</T></>:<>
            {status.reschedule_result==='approved'&&<T color={c.income}>Reschedule disetujui.</T>}
            {status.reschedule_result==='rejected'&&<T color={c.expense}>Reschedule ditolak. Jadwal sebelumnya tetap berlaku.</T>}
            {rescheduling?<><DateField label="Tanggal baru" value={day} onChange={v=>{setDay(v);if(last&&last<v)setLast('');}}/>
              <DateField label="Tanggal akhir baru (opsional)" value={last} onChange={setLast} optional/>
              <Row style={{alignItems:'flex-start'}}><View style={{flex:1,minWidth:0}}><TimeField label="Jam mulai baru" value={start} onChange={setStart}/></View><View style={{flex:1,minWidth:0}}><TimeField label="Jam selesai baru" value={end} onChange={setEnd}/></View></Row>
              <T variant="small">Studio akan mengecek jadwal baru. Booking tidak otomatis dipindahkan.</T>
              <Button title="Kirim permintaan reschedule" loading={busy} onPress={sendReschedule}/>
              <Button title="Batal mengajukan" variant="secondary" disabled={busy} onPress={()=>{setRescheduling(false);setError('');}}/>
            </>:<Button title="Ajukan reschedule" icon="calendar-outline" variant="secondary" disabled={busy} onPress={()=>{setDay(status.shoot_date);setLast(status.shoot_until!==status.shoot_date?status.shoot_until:'');setStart(status.shoot_time.slice(0,5));setEnd(status.shoot_end.slice(0,5));setRescheduling(true);setError('');}}/>}
          </>}
        </View>}
        <Button title="Simpan tautan status" variant="secondary" icon="link-outline" onPress={shareReceipt}/>
        <T variant="small">Jaga tautan status ini tetap privat. Tidak perlu membuat akun.</T>
      </>}
      <T color={c.income}>{notice}</T><ErrorText>{error}</ErrorText><Button title="Perbarui status" variant="secondary" icon="refresh" disabled={busy} onPress={load}/>
    </Card>:!context?<Card style={{gap:14,maxWidth:560,width:'100%',alignSelf:'center',padding:24}}><Ionicons name="calendar-outline" color={c.muted} size={44}/><T variant="title">Form booking tidak tersedia</T><T variant="muted">Minta tautan booking yang aktif dari studio.</T><ErrorText>{error}</ErrorText>{isUuid(token)&&<Button title="Coba lagi" onPress={load}/>}</Card>:<>
      <View style={{gap:7,paddingVertical:8}}><Row><Pill label="Booking klien" tone="info"/></Row><T variant="display">Rencanakan momen Anda.</T><T variant="heading">{context.display_name}</T><T variant="muted">Pilih layanan dan jadwal, lalu kirim permintaan. Kami akan meninjau sebelum mengonfirmasi booking.</T></View>
      <View style={{flexDirection:wide?'row':'column',alignItems:'flex-start',gap:16}}>
        <View style={{flex:wide?1:undefined,width:wide?undefined:'100%',minWidth:0,gap:14}}>
          <FormSection icon="pricetags-outline" title="Layanan & paket">
            <T variant="label">Jenis acara / layanan</T><Chips options={[...serviceOptions,'Lainnya'].map(value=>({value,label:value}))} value={service||null} onChange={changeService}/>
            {service==='Lainnya'&&<Field label="Jenis layanan lainnya" accessibilityLabel="Jenis layanan lainnya" value={other} maxLength={80} onChangeText={v=>{setOther(v);setPackageId('');}}/>}
            <T variant="label">Jenis produksi</T><Chips options={kinds.map(k=>({value:k.value,label:k.label}))} value={kind} onChange={setKind}/>
            {!!serviceName&&<><T variant="label">Pilih paket</T>{visiblePackages.map(p=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={'Pilih paket '+p.name} accessibilityState={{selected:packageId===p.id}} onPress={()=>setPackageId(p.id)} style={{borderWidth:1,borderColor:packageId===p.id?c.accent:c.border,backgroundColor:packageId===p.id?c.pastelBlue:c.field,borderRadius:13,padding:13,gap:5}}><Row><View style={{flex:1,minWidth:0}}><T variant="heading">{p.name}</T><T color={c.accent}>{rupiah(p.price)}</T></View><Ionicons name={packageId===p.id?'radio-button-on':'radio-button-off'} size={22} color={packageId===p.id?c.accent:c.muted}/></Row>{!!p.description&&<T variant="small">{p.description}</T>}</Pressable>)}
              <Pressable accessibilityRole="button" accessibilityState={{selected:!packageId}} onPress={()=>setPackageId('')} style={{borderWidth:1,borderColor:!packageId?c.accent:c.border,borderRadius:13,padding:13}}><Row><View style={{flex:1}}><T>Diskusikan paket / penawaran</T><T variant="small">Harga akan dibicarakan dengan studio.</T></View><Ionicons name={!packageId?'radio-button-on':'radio-button-off'} size={22} color={!packageId?c.accent:c.muted}/></Row></Pressable></>}
          </FormSection>
          <FormSection icon="calendar-outline" title="Jadwal & lokasi" hint="Seluruh jam mengikuti WIB">
            <DateField label="Tanggal acara" value={day} onChange={v=>{setDay(v);if(last&&last<v)setLast('');}}/>
            <DateField label="Tanggal akhir (opsional, jika lebih dari satu hari)" value={last} onChange={setLast} optional/>
            <Row style={{alignItems:'flex-start'}}><View style={{flex:1,minWidth:0}}><TimeField label="Jam mulai" value={start} onChange={setStart}/></View><View style={{flex:1,minWidth:0}}><TimeField label="Jam selesai" value={end} onChange={setEnd}/></View></Row>
            <Button title="Cek ketersediaan jadwal" icon="calendar-outline" variant="secondary" loading={checking} onPress={check}/>
            {checkIssue?.key===slotKey&&<ErrorText>{checkIssue.text}</ErrorText>}
            {slot?.key===slotKey&&<T color={slot.free?c.income:c.expense}>{slot.free?'Jadwal tersedia untuk diajukan. Belum merupakan reservasi.':'Jadwal tidak tersedia. Pilih waktu lain.'}</T>}
            <Field label="Lokasi acara" accessibilityLabel="Lokasi acara" placeholder="Nama venue, kota, alamat" value={location} onChangeText={setLocation} maxLength={250}/>
          </FormSection>
          <FormSection icon="person-outline" title="Data klien">
            <Field label="Nama lengkap" accessibilityLabel="Nama lengkap" value={name} onChangeText={setName} maxLength={100} autoComplete="name"/>
            <Field label="Nomor WhatsApp" accessibilityLabel="Nomor WhatsApp" placeholder="08xxxxxxxxxx" value={phone} onChangeText={setPhone} maxLength={24} keyboardType="phone-pad" autoComplete="tel"/>
            <Field label="Email (opsional)" accessibilityLabel="Email (opsional)" value={email} onChangeText={setEmail} maxLength={160} keyboardType="email-address" autoCapitalize="none" autoComplete="email"/>
            {!!context.question&&<Field label={context.question} accessibilityLabel={context.question} value={answer} onChangeText={setAnswer} maxLength={500} multiline/>}
            <Field label="Catatan tambahan (opsional)" accessibilityLabel="Catatan tambahan (opsional)" value={notes} onChangeText={setNotes} maxLength={1500} multiline/>
            <Field label="Tautan referensi foto (opsional)" accessibilityLabel="Tautan referensi foto (opsional)" placeholder="https://…" value={reference} onChangeText={setReference} maxLength={500} autoCapitalize="none" keyboardType="url"/>
            <BookingPhotoField photo={photo} onChange={setPhoto} disabled={busy}/>
            {Platform.OS==='web'&&createElement('input',{name:'website',value:website,onChange:(e:{target:{value:string}})=>setWebsite(e.target.value),tabIndex:-1,autoComplete:'off','aria-hidden':true,style:{position:'absolute',left:-9999,width:1,height:1,opacity:0}})}
          </FormSection>
        </View>
        <View style={{width:wide?320:'100%',gap:14,minWidth:0}}>
          <Card style={{gap:13,padding:18}}><T variant="heading">Ringkasan booking</T>
            <T variant="small">Layanan</T><T>{serviceName||'Belum dipilih'}</T>
            <T variant="small">Paket</T><T>{selected?.name??'Penawaran khusus'}</T>
            <T variant="small">Jadwal</T><T>{day?formatDate(day)+(last&&last!==day?' – '+formatDate(last):''):'Belum dipilih'}{start&&end?' · '+start+'–'+end+' WIB':''}</T>
            <View style={{borderTopWidth:1,borderTopColor:c.border,paddingTop:13,gap:7}}><T variant="small">Estimasi harga</T><T variant="title">{selected?rupiah(selected.price):'Diskusi dengan studio'}</T>{selected&&<><T variant="small">Target DP ({context.dp_percent}%)</T><T color={c.accent}>{rupiah(estimate)}</T></>}</View>
            <T variant="small">Tidak ada pembayaran online di form ini. Tunggu persetujuan dan instruksi studio.</T>
          </Card>
          <Card style={{gap:13,padding:18}}><T variant="heading">Persetujuan</T>{!!context.terms&&<T variant="small">{context.terms}</T>}
            <Pressable accessibilityRole="checkbox" accessibilityState={{checked:consent}} onPress={()=>{setConsent(v=>!v);if(error==='Setujui pengiriman data booking terlebih dahulu.')setError('');}} style={{flexDirection:'row',alignItems:'flex-start',gap:10,minHeight:44}}><Ionicons name={consent?'checkbox':'square-outline'} size={24} color={consent?c.accent:c.muted}/><View style={{flex:1}}><T variant="small">Saya setuju data di atas digunakan oleh studio untuk memproses booking dan menghubungi saya.</T></View></Pressable>
            <ErrorText>{error}</ErrorText><Button title="Kirim permintaan booking" icon="send-outline" loading={busy} onPress={submit}/>
            {error.includes('Muat ulang')&&<Button title="Muat ulang form" variant="secondary" onPress={load}/>}
          </Card>
        </View>
      </View>
    </>}
  </ScrollView></View>;
}
