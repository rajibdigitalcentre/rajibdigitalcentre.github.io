// One local Tesseract 6 worker per OCR batch. Use its message protocol so that
// even model loading can be interrupted immediately and retried cleanly.
import {encode} from './output.js';
import {scaled,release} from './core.js';
import {rotate} from './vision.js';
export async function withOCR(lang,task,run){
  const worker=new Worker(new URL('../libraries/worker.min.js',import.meta.url));
  let counter=0;
  function call(action,payload,prefix='OCR'){
    task.check();
    return new Promise((resolve,reject)=>{
      const jobId=String(++counter),signal=task.signal;
      const timer=setTimeout(()=>finish(null,new Error('OCR timed out. Use a smaller, sharper scan.')),180000);
      const abort=()=>finish(null,signal.reason);
      function finish(value,error){
        clearTimeout(timer);signal.removeEventListener('abort',abort);
        worker.onmessage=worker.onerror=null;
        if(error)reject(error);else resolve(value);
      }
      signal.addEventListener('abort',abort,{once:true});
      worker.onerror=()=>finish(null,new Error('OCR could not load. Check the libraries and model files, then retry.'));
      worker.onmessage=({data:msg})=>{
        if(msg.jobId!==jobId)return;
        if(msg.status==='progress')task.update(prefix+' · '+msg.data.status,msg.data.progress);
        else if(msg.status==='resolve')finish(msg.data);
        else finish(null,new Error('OCR failed. '+String(msg.data).slice(0,170)));
      };
      worker.postMessage({workerId:'rdc',jobId,action,payload});
    });
  }
  try{
    await call('load',{options:{lstmOnly:true,corePath:new URL('../libraries/',import.meta.url).href}});
    await call('loadLanguage',{langs:lang.split('+'),options:{langPath:new URL('../models',import.meta.url).href,gzip:true,cachePath:'rdc-v1',cacheMethod:'write',lstmOnly:true}});
    await call('initialize',{langs:lang,oem:1,config:{}});
    async function recognize(c,prefix){
      const image=new Uint8Array(await (await encode(c)).arrayBuffer());
      const result=await call('recognize',{image,options:{},output:{text:true,blocks:true}},prefix);
      const lines=[];
      for(const block of result.blocks||[])for(const p of block.paragraphs||[])for(const l of p.lines||[]){
        const {x0,x1,y0,y1}=l.bbox;
        lines.push({text:l.text,x:x0/c.width,y:y0/c.height,w:(x1-x0)/c.width,h:(y1-y0)/c.height});
      }
      return {text:result.text||'',confidence:result.confidence,lines};
    }
    return await run(recognize);
  }finally{worker.terminate()}
}
export async function orient(image,recognize){
  const small=scaled(image,1300);
  let best=0,winner=null;
  try{
    for(const angle of [0,90,180,270]){
      const c=rotate(small,angle);
      try{
        const result=await recognize(c,'Testing '+angle+'°');
        const letters=result.text.match(/[\p{L}\p{N}]/gu)?.length||0;
        const score=result.confidence*Math.min(1,letters/12);
        if(score>best){winner=angle;best=score}
      }finally{release(c)}
    }
  }finally{release(small)}
  if(best<38)throw new Error('Not enough clear text to choose an orientation. Rotate the page manually.');
  return winner;
}
