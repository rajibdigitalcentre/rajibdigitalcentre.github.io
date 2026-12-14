import {process} from './vision.js';
import {canvas,workerTask,check,release,scaled} from './core.js';
export async function infer(image,id,task){
  const side=id==='human'?192:640;
  const c=canvas(side,side),ctx=c.getContext('2d');
  const aspect=image.width/image.height;
  const w=id==='human'?side:Math.min(side,side*aspect);
  const h=id==='human'?side:Math.min(side,side/aspect);
  ctx.drawImage(image,0,0,w,h);
  const pixels=ctx.getImageData(0,0,side,side);
  release(c);
  const result=await workerTask('portrait-worker',{pixels,id,aspect},task,[pixels.data.buffer]);
  check(result,'No clear face detected. Use a well-lit, front-facing portrait or position it manually.');
  if(id==='face')return result;
  check(result.some(p=>p>145),'No confident subject. Try a clearer photo or paint the mask manually.');
  const mask=canvas(side,side),m=mask.getContext('2d'),d=m.createImageData(side,side);
  for(let i=0;i<result.length;i++)d.data[i*4+3]=(result[i]-20)*1.18;
  m.putImageData(d,0,0);
  const small=scaled(image,1024),guide=canvas(small.width,small.height),ctx2=guide.getContext('2d');
  ctx2.imageSmoothingQuality='high';
  ctx2.drawImage(mask,0,0,guide.width,guide.height);
  const enlarged=ctx2.getImageData(0,0,guide.width,guide.height);
  release(guide);release(mask);task.update('Refining edges…',.93);
  try{return await process(small,{op:'refine',mask:enlarged},task)}
  finally{release(small)}
}
