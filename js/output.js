import {check,canvas,release,workerTask} from './core.js';
export function toMM(n,unit,dpi){
  return n*({mm:1,cm:10,in:25.4,px:25.4/dpi})[unit];
}
export const pixels=(mm,dpi)=>Math.round(mm/25.4*dpi);
export function encode(c,type='png',quality=.96){
  return new Promise((resolve,reject)=>c.toBlob(b=>{
    if(!b||b.type!=='image/'+type)reject(new Error('This browser cannot encode '+type+'. Try JPG or PNG.'));
    else resolve(b);
  },'image/'+type,quality));
}
// Write physical density without another lossy pass through the encoder.
export async function density(blob,dpi){
  const raw=new Uint8Array(await blob.slice(0,40).arrayBuffer());
  const view=new DataView(raw.buffer);
  if(blob.type==='image/jpeg'&&String.fromCharCode(...raw.slice(6,10))==='JFIF'){
    raw[13]=1;view.setUint16(14,dpi);view.setUint16(16,dpi);
    return new Blob([raw,blob.slice(40)],{type:blob.type});
  }
  if(blob.type==='image/png'){
    const chunk=new Uint8Array(21),v=new DataView(chunk.buffer);
    v.setUint32(0,9);chunk.set([112,72,89,115],4);
    const ppm=Math.round(dpi/.0254);
    v.setUint32(8,ppm);v.setUint32(12,ppm);chunk[16]=1;
    let crc=-1;
    for(const byte of chunk.slice(4,17)){
      crc^=byte;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    v.setUint32(17,~crc);
    const head=new DataView(await blob.slice(33,41).arrayBuffer());
    const old=head.getUint32(4)===0x70485973?21:0;
    return new Blob([blob.slice(0,33),chunk,blob.slice(33+old)],{type:blob.type});
  }
  return blob;
}
export function photoCanvas(source,settings,w,h){
  const c=canvas(w,h),ctx=c.getContext('2d');
  ctx.fillStyle=settings.bg||'#fff';
  if(settings.bg!=='transparent')ctx.fillRect(0,0,w,h);
  const radians=settings.angle*Math.PI/180;
  const rotated=Math.abs(Math.round(settings.angle/90))%2;
  const sw=rotated?source.height:source.width,sh=rotated?source.width:source.height;
  const zoom=settings.zoom/100;
  const scale=(settings.fit==='contain'?Math.min:Math.max)(w/sw,h/sh)*zoom;
  ctx.translate(w*(.5+settings.x),h*(.5+settings.y));ctx.rotate(radians);
  ctx.imageSmoothingQuality='high';
  ctx.filter='brightness('+((100+settings.light)/100*Math.pow(2,settings.exposure||0))+') contrast('+(100+settings.contrast)+'%)';
  ctx.drawImage(source,-source.width*scale/2,-source.height*scale/2,source.width*scale,source.height*scale);
  return c;
}
export async function rasterPDF(pages,task){
  return workerTask('pdf-worker',{op:'raster',pages},task);
}
export async function blobPage(c,w,h,type='jpeg',quality=.96){
  check(w>0&&h>0&&w<=1500&&h<=1500,'Page size must be between 0 and 1500 mm.');
  return {w,h,images:[{blob:await encode(c,type,quality),boxes:[[0,0,w,h]]}]};
}
