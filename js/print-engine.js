import {$,num,val,select,number,toggle,details,pair,check,canvas,release} from './core.js';
import {pixels,encode} from './output.js';
export const paperSizes={a4:[210,297],a5:[148,210],photo:[101.6,152.4],letter:[215.9,279.4]};
export function paperUI(extra=''){
  return details('Paper & layout',
    select('paper','Paper size',{a4:'A4 · 210 × 297 mm',a5:'A5 · 148 × 210 mm',photo:'4 × 6 in',letter:'US Letter',custom:'Custom'})+
    '<div id="customPaper" hidden>'+pair(number('paperW','Width · mm',210,20,600),number('paperH','Height · mm',297,20,900))+'</div>'+
    toggle('landscape','Landscape paper')+
    pair(number('margin','Margin · mm',8,0,200),number('gap','Gap · mm',3,0,100))+
    number('copies','Copies · 0 fills the sheet',0,0,150,1)+extra+toggle('guides','Cutting guides',true)+
    number('calibrate','Printer scale · %',100,90,110)+'<p class="note">Measure the calibration sheet. Set scale to 10,000 ÷ measured mm for its 100 mm line.</p>');
}
export function paper(){
  const custom=val('paper')==='custom';
  $('customPaper').hidden=!custom;
  const [w,h]=custom?[num('paperW'),num('paperH')]:paperSizes[val('paper')];
  return $('landscape').checked?[h,w]:[w,h];
}
export function layout(width,height,sides=1){
  const [w,h]=paper(),margin=num('margin'),gap=num('gap'),factor=num('calibrate')/100;
  const cw=width*factor,ch=height*factor;
  const horizontal=sides===2 && val('arrange')==='across';
  const pw=horizontal?2*cw+gap:cw,ph=(!horizontal&&sides===2)?2*ch+gap:ch;
  const cols=Math.floor((w-2*margin+gap+1e-7)/(pw+gap)),rows=Math.floor((h-2*margin+gap+1e-7)/(ph+gap));
  check(cols>0&&rows>0,'Nothing fits. Adjust the paper, orientation, margins or photo size.');
  const count=num('copies')||cols*rows;
  check(count<=cols*rows && count<=150,'This layout allows '+Math.min(cols*rows,150)+' copies per page. Set a smaller count.');
  const boxes=Array.from({length:sides},()=>[]);
  const left=(w-Math.min(count,cols)*(pw+gap)+gap)/2;
  for(let i=0;i<count;i++){
    const x=left+(i%cols)*(pw+gap),y=margin+Math.floor(i/cols)*(ph+gap);
    boxes[0].push([x,y,cw,ch]);
    if(sides===2)boxes[1].push([horizontal?x+cw+gap:x,horizontal?y:y+ch+gap,cw,ch]);
  }
  return {w,h,boxes,count,guides:$('guides').checked};
}
export function sheetCanvas(images,layout,dpi){
  const {w,h,boxes,guides}=layout;
  const c=canvas(pixels(w,dpi),pixels(h,dpi)),ctx=c.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
  ctx.scale(c.width/w,c.height/h);ctx.imageSmoothingQuality='high';
  ctx.strokeStyle='#627083';ctx.lineWidth=.12;
  boxes.forEach((group,i)=>group.forEach(([x,y,a,b])=>{
    ctx.drawImage(images[i],x,y,a,b);
    if(guides)ctx.strokeRect(x-.065,y-.065,a+.13,b+.13);
  }));
  return c;
}
export async function sheetPage(images,layout){
  const page={w:layout.w,h:layout.h,guides:layout.guides,images:[]};
  for(const [i,c] of images.entries())page.images.push({blob:await encode(c,'png'),boxes:layout.boxes[i]});
  return page;
}
export function sheetPreview(images,plan){
  return sheetCanvas(images,plan,Math.min(130,25.4*1400/Math.max(plan.w,plan.h)));
}
