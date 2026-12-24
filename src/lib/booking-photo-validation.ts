export const MAX_REFERENCE_BYTES=4*1024*1024;
export function imageReferenceMime(data:Uint8Array){
  if(!data.length||data.length>MAX_REFERENCE_BYTES)throw new Error('Ukuran foto maksimal 4 MB.');
  if(data[0]===0xff&&data[1]===0xd8&&data[2]===0xff)return 'image/jpeg';
  if([137,80,78,71,13,10,26,10].every((v,i)=>data[i]===v))return 'image/png';
  if([82,73,70,70].every((v,i)=>data[i]===v)&&[87,69,66,80].every((v,i)=>data[i+8]===v))return 'image/webp';
  throw new Error('Pilih foto JPG, PNG, atau WebP.');
}
