import {workerTask,check,canvas,scaled,release,pointer} from './core.js';
export const fullQuad=()=>[[0,0],[1,0],[1,1],[0,1]];
export async function process(image,params,task){
  let result;
  if(typeof OffscreenCanvas!=='undefined'){
    const bitmap=await createImageBitmap(image);
    result=await workerTask('image-worker',{...params,bitmap},task,[bitmap]);
  }else{
    const c=scaled(image,14000);
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height);
    release(c);
    result=await workerTask('image-worker',{...params,pixels},task,[pixels.data.buffer]);
  }
  if(params.op==='detect')return result;
  const c=canvas(result.width,result.height);
  c.getContext('2d').putImageData(result,0,0);return c;
}
export async function detect(image,task){
  const small=scaled(image,680);
  try{return await process(small,{op:'detect'},task)}finally{release(small)}
}
export function validate(q){
  for(let i=0;i<4;i++){
    const [a,b]=q[i],[c,d]=q[(i+1)%4],[e,f]=q[(i+2)%4];
    check((c-a)*(f-b)-(d-b)*(e-a)>.002,'Corners must form a rectangle without crossed or overlapping edges.');
  }
}
export function corners(el,quad,done){
  const ctx=el.getContext('2d'),w=el.width,h=el.height;
  let selected=-1;
  function paint(){
    const k=w/Math.max(1,el.clientWidth);
    ctx.clearRect(0,0,w,h);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.moveTo(quad[0][0]*w,quad[0][1]*h);
    for(const [x,y] of quad)ctx.lineTo(x*w,y*h);
    ctx.closePath();ctx.fillStyle='#09244680';ctx.fill('evenodd');
    ctx.strokeStyle='#187aff';ctx.lineWidth=k*2;ctx.stroke();
    for(const [x,y] of quad){
      ctx.beginPath();ctx.arc(x*w,y*h,9*k,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.stroke();
    }
  }
  el.onpointerdown=e=>{
    const [x,y]=pointer(el,e);
    const distances=quad.map(([u,v])=>Math.hypot((u-x)*el.clientWidth,(v-y)*el.clientHeight));
    if(Math.min(...distances)>48)return;
    selected=distances.indexOf(Math.min(...distances));el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{if(selected>=0){quad[selected]=pointer(el,e);paint()}};
  el.onpointerup=el.onpointercancel=()=>{if(selected>=0){selected=-1;done()}};
  paint();
}
export function rotate(image,rotation){
  const odd=rotation%180!==0;
  const c=canvas(odd?image.height:image.width,odd?image.width:image.height);
  const ctx=c.getContext('2d');ctx.translate(c.width/2,c.height/2);ctx.rotate(rotation*Math.PI/180);
  ctx.drawImage(image,-image.width/2,-image.height/2);
  return c;
}
