import {$,check,num,val,number,select,range,pair,details,section,toggle,btn,on} from './core.js';
import {pixels,toMM} from './output.js';
export function dimensions(pass){
  const units={px:'Pixels',mm:'Millimetres',cm:'Centimetres',in:'Inches'};
  $('fields').innerHTML=section(pass?'Photo size':'Output size','ruler',
    select('preset','Preset',pass?{india:'35 × 45 mm',small:'25 × 30 mm',stamp:'20 × 25 mm',square:'2 × 2 in',custom:'Custom'}:{custom:'Custom',sign:'Signature · 140 × 60 px',photo:'Photo · 200 × 230 px',id:'35 × 45 mm'})+
    pair(number('width','Width',pass?35:600,.01,14000),number('height','Height',pass?45:800,.01,14000))+
    pair(select('units','Unit',units,pass?'mm':'px'),select('dpi','Resolution',{...(!pass&&{72:'72 DPI',96:'96 DPI',150:'150 DPI'}),200:'200 DPI',300:'300 DPI',600:'600 DPI'},300))+
    (pass?'':toggle('lock','Lock aspect ratio',true))+'<small id="pixels"></small>');
}
export function dim(){
  const dpi=num('dpi'),unit=val('units'),w=toMM(num('width'),unit,dpi),h=toMM(num('height'),unit,dpi);
  const px=pixels(w,dpi),py=pixels(h,dpi);
  check(px&&py&&px*py<=36000000&&Math.max(px,py)<=14000,'Use a size between 1 pixel and 36 MP, up to 14,000 px per side.');
  $('pixels').textContent=px+' × '+py+' px  ·  '+(px*py/1e6).toFixed(2)+' MP';
  return {dpi,w,h,px,py};
}
export function sizing(){
  let ratio,unit;
  function sync(){
    ratio=+val('width')/+val('height');unit=val('units');dim();
  }
  function set(w,h,u){
    $('width').value=w;$('height').value=h;$('units').value=u;sync();
  }
  function change(id){
    if(id==='preset'){
      const preset={india:[35,45,'mm'],id:[35,45,'mm'],small:[25,30,'mm'],stamp:[20,25,'mm'],square:[2,2,'in'],sign:[140,60,'px'],photo:[200,230,'px']}[val(id)];
      if(preset)set(...preset);
    }else if(id==='units'){
      const k=toMM(1,unit,num('dpi'))/toMM(1,val('units'),num('dpi'));
      set(...['width','height'].map(key=>+(+val(key)*k).toFixed(val('units')==='px'?0:5)),val('units'));
    }else if(id==='lock')sync();
    else if(id==='width'||id==='height'){
      $('preset').value='custom';
      if($('lock')?.checked&&+val(id)){
        const w=id==='width';
        $(w?'height':'width').value=+(w?+val(id)/ratio:+val(id)*ratio).toFixed(unit==='px'?0:5);
      }
    }
    dim();
  }
  sync();return {set,sync,change};
}
export function cropUI(pass){
  return details('Crop & position',select('fitMode','Frame',{cover:'Auto crop · fill',contain:'Fit entire image'},pass?'cover':'contain')+
    range('zoom','Scale · %',10,500,100)+range('angle','Rotate · °',-180,180,0,.1)+
    pair(btn('turnLeft','−90°','rotate-ccw'),btn('turnRight','+90°','rotate-cw'))+
    range('panX','Horizontal · %',-200,200,0,.1)+range('panY','Vertical · %',-200,200,0,.1)+
    btn('centre','Centre crop','focus')+'<small>Drag the image to reposition it.</small>',!pass);
}
export function framing(){
  return {zoom:num('zoom'),angle:num('angle'),fit:val('fitMode'),x:num('panX')/100,y:num('panY')/100,light:0,contrast:0};
}
export function setRange(id,v){
  $(id).value=v;$(id+'Out').textContent=val(id);
}
export function bindCrop(change){
  for(const sign of [-1,1])on(sign>0?'turnRight':'turnLeft',()=>{
    const v=num('angle')+sign*90;
    setRange('angle',v>180?v-360:v< -180?v+360:v);change();
  });
  on('centre',()=>{setRange('panX',0);setRange('panY',0);setRange('zoom',100);change()});
}
export function snapshot(){
  return Object.fromEntries(Array.from($('fields').querySelectorAll('input,select'),el=>[el.id,el.type==='checkbox'?el.checked:el.value]));
}
export function restore(values){
  for(const [key,value] of Object.entries(values)){
    const el=$(key);
    if(el.type==='checkbox')el.checked=value;else if(el.type==='range')setRange(key,value);else el.value=value;
  }
}
export function pan(el,draw,commit){
  let start;
  el.style.cursor='grab';
  el.onpointerdown=e=>{
    start={x:e.clientX,y:e.clientY,u:num('panX'),v:num('panY')};
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{
    if(!start)return;
    setRange('panX',start.u+100*(e.clientX-start.x)/el.clientWidth);
    setRange('panY',start.v+100*(e.clientY-start.y)/el.clientHeight);draw();
  };
  el.onpointercancel=el.onpointerup=()=>{if(start){start=null;commit()}};
}
