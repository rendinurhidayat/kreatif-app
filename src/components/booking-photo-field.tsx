import { useState } from 'react';
import { Image, View } from 'react-native';
import { Button, ErrorText, T } from './ui';
import { selectReferencePhoto, type ReferencePhoto } from '../lib/booking-photo';
import { bookingError } from '../lib/booking';

export function BookingPhotoField({photo,onChange,disabled=false}:{photo:ReferencePhoto|null;onChange:(v:ReferencePhoto|null)=>void;disabled?:boolean}) {
  const [issue,setIssue]=useState(''),[busy,setBusy]=useState(false);
  async function pick(){
    setBusy(true);setIssue('');
    try{const selected=await selectReferencePhoto();if(selected)onChange(selected);}catch(e){setIssue(bookingError(e));}finally{setBusy(false);}
  }
  return <View style={{gap:8}}>
    <T variant="label">Foto referensi (opsional)</T>
    <T variant="small">1 foto JPG, PNG atau WebP, maksimal 4 MB. Hanya pemilik studio yang dapat melihatnya.</T>
    {photo&&<Image accessibilityLabel="Pratinjau foto referensi" source={{uri:photo.uri}} resizeMode="contain" style={{width:'100%',height:160,borderRadius:12}}/>}
    <Button title={photo?'Ganti foto referensi':'Pilih foto referensi'} icon="image-outline" variant="secondary" loading={busy} disabled={disabled} onPress={pick}/>
    {photo&&<Button title="Hapus foto pilihan" variant="secondary" disabled={disabled||busy} onPress={()=>{onChange(null);setIssue('');}}/>}
    <ErrorText>{issue}</ErrorText>
  </View>;
}
