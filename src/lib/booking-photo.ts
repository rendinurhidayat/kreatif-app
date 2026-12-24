import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { supabase } from './supabase';
import { isUuid } from './booking-validation';
import { MAX_REFERENCE_BYTES, imageReferenceMime } from './booking-photo-validation';

export type ReferencePhoto={uri:string;bytes:ArrayBuffer;mime:string};
export async function selectReferencePhoto():Promise<ReferencePhoto|null>{
  const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsMultipleSelection:false,quality:0.85,exif:false});
  if(result.canceled||!result.assets.length)return null;
  const asset=result.assets[0];
  if((asset.fileSize??asset.file?.size??0)>MAX_REFERENCE_BYTES)throw new Error('Ukuran foto maksimal 4 MB.');
  const bytes=asset.file?await asset.file.arrayBuffer():await new File(asset.uri).arrayBuffer();
  return {uri:asset.uri,bytes,mime:imageReferenceMime(new Uint8Array(bytes))};
}
function path(receipt:string){if(!isUuid(receipt))throw new Error('Tautan booking tidak valid.');return receipt+'/reference';}
export async function uploadReference(receipt:string,photo:ReferencePhoto){
  const {error}=await supabase.storage.from('booking-references').upload(path(receipt),photo.bytes,{contentType:photo.mime,upsert:false,cacheControl:'0'});
  if(error)throw error;
}
export async function referenceUrl(receipt:string){
  const {data,error}=await supabase.storage.from('booking-references').createSignedUrl(path(receipt),300);
  if(error||!data?.signedUrl)throw new Error('Foto belum tersedia atau tidak dapat diakses.');
  return data.signedUrl;
}
