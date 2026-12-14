import * as ort from '../libraries/ort.wasm.min.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths=new URL('../libraries/',import.meta.url).href;
const report=(title,f)=>postMessage({progress:[title,f]});
async function model(id){
  const config=await (await fetch(new URL('../models/config.json',import.meta.url))).json();
  const spec=config[id],key='rdc-v1-'+spec.sha256;
  async function valid(bytes){
    if(bytes?.length!==spec.bytes)return false;
    if(!self.crypto?.subtle)return true;
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')===spec.sha256;
  }
  let db;
  try{
    db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('RDC-Models',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('weights');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=reject;
    });
    const cached=await new Promise((resolve,reject)=>{
      const req=db.transaction('weights').objectStore('weights').get(key);
      req.onsuccess=()=>resolve(req.result);req.onerror=reject;
    });
    if(await valid(cached)){db.close();return cached}
  }catch{db=null}
  const response=await fetch(new URL('../models/'+spec.file,import.meta.url));
  if(!response.ok)throw new Error('Model unavailable. Reconnect or restore the models folder, then retry.');
  const reader=response.body.getReader(),length=spec.bytes;
  const bytes=new Uint8Array(length);
  let pos=0;
  while(true){
    const {done,value}=await reader.read();if(done)break;
    bytes.set(value,pos);pos+=value.length;report('Loading portrait model…',pos/length*.55);
  }
  if(pos!==length||!await valid(bytes))throw new Error('Incomplete or invalid portrait model. Clear site data, check the installation and retry.');
  if(db){
    try{
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('weights','readwrite');
        tx.objectStore('weights').put(bytes,key);tx.oncomplete=resolve;tx.onabort=reject;
      });
    }catch{}finally{db.close()}
  }
  return bytes;
}
function face(outputs,w,h){
  let best=null,score=.58;
  for(const stride of [8,16,32]){
    const cls=outputs['cls_'+stride].data,obj=outputs['obj_'+stride].data;
    const boxes=outputs['bbox_'+stride].data,landmarks=outputs['kps_'+stride].data;
    for(let i=0;i<cls.length;i++){
      const confidence=Math.sqrt(Math.max(0,cls[i]*obj[i]));
      if(confidence<score)continue;
      const col=i%(w/stride),row=Math.floor(i/(w/stride));
      const points=Array.from({length:2},(_,n)=>[(col+landmarks[10*i+2*n])*stride,(row+landmarks[10*i+2*n+1])*stride]);
      best={x:(col+boxes[i*4])*stride/w,y:(row+boxes[i*4+1])*stride/h,
        height:Math.exp(boxes[4*i+3])*stride/h,
        angle:-Math.atan2(points[1][1]-points[0][1],points[1][0]-points[0][0])*180/Math.PI};
      score=confidence;
    }
  }
  return best;
}
self.onmessage=async({data:{id,pixels,aspect}})=>{
  try{
    const bytes=await model(id);
    report('Starting local AI…',.6);
    const session=await ort.InferenceSession.create(bytes,{executionProviders:['wasm']});
    const {width:w,height:h,data}=pixels;
    const count=w*h,arr=new Float32Array(count*3);
    for(let i=0;i<count;i++)for(let ch=0;ch<3;ch++){
      arr[ch*count+i]=id==='face'?data[4*i+2-ch]:data[4*i+ch]/127.5-1;
    }
    report(id==='face'?'Finding eyes and face…':'Separating subject…',.78);
    const result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',arr,[1,3,h,w])});
    if(id==='face'){
      const f=face(result,w,h);
      if(f){
        const k=Math.min(w/aspect,h);
        f.x*=w/(k*aspect);f.y*=h/k;f.height*=h/k;
      }
      postMessage({result:f});
    }else{
      const output=result[session.outputNames[0]];
      const mask=new Uint8ClampedArray(count);
      for(let i=0;i<count;i++)mask[i]=255*output.data[count+i];
      postMessage({result:mask},[mask.buffer]);
    }
    await session.release();
  }catch(e){postMessage({error:'Local AI: '+(e.message||String(e)).slice(0,230)})}
};
