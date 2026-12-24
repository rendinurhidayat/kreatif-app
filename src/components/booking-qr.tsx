import { useMemo } from 'react';
import { Platform, View } from 'react-native';
import QRCode from 'qrcode-generator';
import Svg, { Path, Rect } from 'react-native-svg';
import { Button, T } from './ui';

export function BookingQr({url}:{url:string}) {
  const qr=useMemo(()=>{
    const code=QRCode(0,'M');
    code.addData(url);code.make();
    const modules=code.getModuleCount(),size=modules+8;
    let path='';
    for(let y=0;y<modules;y++)for(let x=0;x<modules;x++)if(code.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
    return {size,path};
  },[url]);
  function download(){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+qr.size+' '+qr.size+'" width="512" height="512"><rect width="100%" height="100%" fill="white"/><path fill="black" d="'+qr.path+'"/></svg>';
    const objectUrl=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    const link=document.createElement('a');link.href=objectUrl;link.download='studio8-booking-qr.svg';document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
  }
  return <View style={{alignItems:'center',gap:12,paddingVertical:8}}>
    <View accessible accessibilityLabel="QR Code formulir booking publik" style={{backgroundColor:'#fff',borderRadius:12,padding:8}}>
      <Svg width={220} height={220} viewBox={'0 0 '+qr.size+' '+qr.size}><Rect width={qr.size} height={qr.size} fill="white"/><Path d={qr.path} fill="black"/></Svg>
    </View>
    <T variant="small">Pindai untuk membuka form booking. QR tidak berisi data klien.</T>
    {Platform.OS==='web'&&<Button title="Unduh QR Code (SVG)" icon="download-outline" variant="secondary" onPress={download}/>}
  </View>;
}
