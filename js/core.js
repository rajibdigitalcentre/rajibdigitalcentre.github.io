export const $ = id => document.getElementById(id);
export const icon = name => '<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#i-'+name+'"/></svg>';
export const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const size = n => n>=1048576 ? (n/1048576).toFixed(2)+' MB' : (n/1024).toFixed(1)+' KB';
export const stem = name => name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_-]/gu,'_').slice(0,70)||'image';
export const clamp = (x,min,max) => Math.min(max,Math.max(min,x));
export const sleep = () => new Promise(resolve=>setTimeout(resolve,0));
export const check = (ok,msg) => { if(!ok) throw new Error(msg); };
export const range = (id,title,min,max,value,step=1) => '<label><span>'+title+'<output id="'+id+'Out">'+value+'</output></span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
export const number = (id,title,value,min=.01,max=12000,step='any') => '<label>'+title+'<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
export const select = (id,title,options,value) => '<label>'+title+'<select id="'+id+'">'+Object.entries(options).map(([key,name])=>'<option value="'+key+'" '+(String(value)===key?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
export const toggle = (id,title,checked=false) => '<label class="row"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+'>'+title+'</label>';
export const btn = (id,name,glyph,cls='') => '<button id="'+id+'" title="'+name+'" class="'+cls+'">'+(glyph?icon(glyph):'')+name+'</button>';
export const section = (name,glyph,html) => '<section><h3>'+icon(glyph)+name+'</h3>'+html+'</section>';
export const details = (name,html,open=false) => '<details '+(open?'open':'')+'><summary>'+name+'</summary><div>'+html+'</div></details>';
export const pair = (a,b) => '<div class="two">'+a+b+'</div>';
export const val = id => $(id).value;
export function num(id) {
  const el=$(id);
  check(el.value!=='' && el.validity.valid && Number.isFinite(+el.value),'Check '+el.closest('label').textContent.trim()+' ('+el.min+' to '+el.max+').');
  return +el.value;
}
export const on = (id,fn) => $(id).onclick=event=>attempt(()=>fn(event));
let toastTimer;
export function notify(message,error=false){
  const toast=$('toast');
  clearTimeout(toastTimer);
  toast.textContent=message;
  toast.hidden=false;
  toast.classList.toggle('error',error);
  toastTimer=setTimeout(()=>toast.hidden=true,error?9500:3900);
}
export async function attempt(fn) {
  try {return await fn()} catch(e) {
    if(e?.name==='AbortError')return;
    const msg=e?.message || 'Unable to finish. Check the file and retry.';
    if($('dialog').open){
      const error=document.createElement('p');
      error.setAttribute('role','alert');
      error.textContent=msg;
      $('dialogBody').querySelector('[role=alert]')?.remove();
      $('dialogBody').append(error);
    }else notify(msg,true);
  }
}
export function closeDialog() {
  $('dialog').close();
  $('dialogBody').replaceChildren();
}
export function dialog(title,html){
  $('dialogTitle').textContent=title;
  $('dialogBody').innerHTML=html;
  if(!$('dialog').open)$('dialog').showModal();
}
export function ask(title,message,yes='Continue'){
  return new Promise(resolve=>{
    dialog(title,'<p>'+esc(message)+'</p><div class="actions"><button id="no">Cancel</button><button id="yes" class="primary">'+yes+'</button></div>');
    let ok=false;
    $('dialog').addEventListener('close',()=>resolve(ok),{once:true});
    on('no',closeDialog);
    on('yes',()=>{ok=true;closeDialog()});
  });
}
let controller, serial=0, debounceId;
export function busy(){return !!controller}
function unlock(){
  controller=null;
  $('busy').hidden=true;
  $('properties').inert=$('toolbar').inert=$('strip').inert=$('viewport').inert=false;
  $('offline').disabled=false;
  $('export').disabled=$('viewport').hidden;
}
export function cancel() {
  clearTimeout(debounceId);
  ++serial;
  const previous=controller;
  // Return control immediately even when native image encoding is still finishing.
  // The obsolete job's finally block cannot unlock a newer job.
  if(previous){unlock();previous.abort()}
}
export function later(fn,delay=165){
  clearTimeout(debounceId);
  debounceId=setTimeout(()=>attempt(fn),delay);
}
export async function job(title,run,lock=true){
  clearTimeout(debounceId);
  const ticket=++serial;
  controller?.abort();
  const ctrl=new AbortController(), signal=ctrl.signal;
  controller=ctrl;
  const update=(message,fraction)=>{
    if(signal.aborted)return;
    $('task').textContent=message;
    if(fraction==null)$('progress').removeAttribute('value');
    else $('progress').value=clamp(fraction,0,1);
  };
  update(title);
  $('busy').hidden=!lock;
  $('properties').inert=lock;
  $('toolbar').inert=lock;
  $('strip').inert=lock;
  $('viewport').inert=lock;
  $('offline').disabled=true;
  $('export').disabled=true;
  try {
    await run({signal,update,check:()=>signal.throwIfAborted()});
  } catch(e){
    if(!signal.aborted)throw e;
  } finally {
    if(ticket===serial&&controller===ctrl)unlock();
  }
}
export function workerTask(name,message,task,transfer=[]){
  task.check();
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('../workers/'+name+'.js',import.meta.url),{type:'module'});
    function done(value,err){
      task.signal.removeEventListener('abort',abort);
      worker.terminate();
      if(err)reject(err);else resolve(value);
    }
    const abort=()=>done(null,task.signal.reason);
    task.signal.addEventListener('abort',abort,{once:true});
    worker.onerror=e=>done(null,new Error(e.message||'Worker failed to load. Check local files or offline installation.'));
    worker.onmessage=({data})=>{
      if(data.progress)task.update(...data.progress);
      else if(data.error)done(null,new Error(data.error));
      else done(data.result);
    };
    try{worker.postMessage(message,transfer)}catch(e){done(null,e)}
  });
}
export function download(blob,filename){
  check(blob?.size,'No data was produced. Please retry.');
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const scripts=new Map();
export function script(name){
  if(!scripts.has(name))scripts.set(name,new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.src=new URL('../libraries/'+name,import.meta.url);
    el.onload=resolve;
    el.onerror=()=>{scripts.delete(name);reject(new Error('Cannot load '+name+'. Check your installation.'))};
    document.head.append(el);
  }));
  return scripts.get(name);
}
export async function saveMany(files,zipName,task){
  task.check();
  if(files.length===1)return download(files[0].blob,files[0].name);
  check(files.length && files.reduce((n,f)=>n+f.blob.size,0)<135*1048576,'Batch is too large. Export smaller groups.');
  task.update('Packing files…');
  await script('fflate.js');
  const chunks=[];
  const archive=new fflate.Zip((err,chunk)=>{if(err)throw err;chunks.push(chunk)});
  for(const [index,f] of files.entries()){
    task.check();
    const item=new fflate.ZipPassThrough(String(index+1).padStart(2,'0')+'-'+f.name);
    archive.add(item);item.push(new Uint8Array(await f.blob.arrayBuffer()),true);
  }
  archive.end();task.check();download(new Blob(chunks,{type:'application/zip'}),zipName);
}
export function canvas(w,h){
  w=Math.round(w);h=Math.round(h);
  check(w>0&&h>0&&w*h<=36000000&&Math.max(w,h)<=14000,'Output exceeds the 36 MP or 14,000 px limit. Lower the DPI or dimensions.');
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
export function release(c){if(!c)return;if(c.close)c.close();else c.width=c.height=1}
export async function imageInfo(file){
  const b=new Uint8Array(await file.slice(0,1048576).arrayBuffer());
  const v=new DataView(b.buffer),tag=(a,n)=>String.fromCharCode(...b.slice(a,a+n));
  let w=0,h=0;
  if(b[0]===137 && tag(1,3)==='PNG'){w=v.getUint32(16);h=v.getUint32(20)}
  else if(tag(0,4)==='RIFF'&&tag(8,4)==='WEBP'){
    if(tag(12,4)==='VP8X'){
      check(!(b[20]&2),'Animated WebP is unsupported.');
      w=(v.getUint32(24,true)&0xffffff)+1;h=(v.getUint32(27,true)&0xffffff)+1;
    }else if(b[20]===47){const bits=v.getUint32(21,true);w=(bits&16383)+1;h=((bits>>>14)&16383)+1}
    else{w=v.getUint16(26,true)&16383;h=v.getUint16(28,true)&16383}
  }else if(b[0]===255&&b[1]===216){
    let i=2;
    while(i+9<b.length){
      if(b[i++]!==255)break;
      while(b[i]===255)i++;
      const type=b[i++],length=v.getUint16(i);
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(type)){
        h=v.getUint16(i+3);w=v.getUint16(i+5);break;
      }
      if(length<2)break;i+=length;
    }
  }
  check(w&&h,'Choose a readable JPG, PNG or static WebP image.');
  check(w*h<=32000000 && Math.max(w,h)<=14000,'Source exceeds 32 megapixels or 14,000 px per side.');
  return {w,h};
}
export async function decode(file,limit=14000){
  await imageInfo(file);
  let bitmap;
  try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{throw new Error('This image could not be decoded. Try a fresh JPG or PNG.')}
  const k=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
  if(k===1)return bitmap;
  try{return await createImageBitmap(bitmap,{resizeWidth:Math.max(1,Math.round(k*bitmap.width)),resizeHeight:Math.max(1,Math.round(k*bitmap.height)),resizeQuality:'high'})}
  finally{bitmap.close()}
}
export function scaled(image,limit=1450){
  const k=Math.min(1,limit/Math.max(image.width,image.height));
  const result=canvas(image.width*k,image.height*k);
  const ctx=result.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,result.width,result.height);return result;
}
export async function thumb(image){
  const c=scaled(image,96);
  const url=c.toDataURL('image/jpeg',.75);release(c);return url;
}
let zoom=1;
export function fit(value=1){
  zoom=clamp(value,.3,5);
  const c=$('preview'),holder=$('surface'),view=$('viewport');
  const scale=Math.min((view.clientWidth-42)/c.width,(view.clientHeight-42)/c.height)*zoom;
  holder.style.width=Math.max(1,c.width*scale)+'px';
  holder.style.height=Math.max(1,c.height*scale)+'px';
  $('fit').textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';
}
export function zoomBy(m){fit(zoom*m)}
export function present(source,description,draw){
  const c=$('preview'),h=$('handles');
  $('empty').hidden=true;$('viewport').hidden=false;
  $('clear').disabled=false;$('export').disabled=busy();
  c.width=h.width=source.width;c.height=h.height=source.height;
  c.getContext('2d').drawImage(source,0,0);
  $('readout').textContent=description;
  fit(zoom);
  h.style.cursor='crosshair';h.style.pointerEvents=draw?'auto':'none';
  h.onpointerdown=h.onpointermove=h.onpointerup=h.onpointercancel=null;
  if(draw)draw(h);
}
export function pointer(el,event){
  const r=el.getBoundingClientRect();
  return [clamp((event.clientX-r.left)/r.width,0,1),clamp((event.clientY-r.top)/r.height,0,1)];
}
export function strip(items,index,choose,move){
  const bar=$('strip');bar.replaceChildren();bar.hidden=!items.length;
  items.forEach((item,i)=>{
    const button=document.createElement('button');button.title=item.name;
    button.setAttribute('aria-current',String(i===index));
    if(item.thumb){const img=new Image();img.src=item.thumb;img.alt='';button.append(img)}
    const title=document.createElement('span');title.textContent=item.name;button.append(title);
    button.onclick=()=>attempt(()=>choose(i));
    if(move){
      button.draggable=true;
      button.ondragstart=e=>{e.dataTransfer.setData('text/rdc',String(i))};
      button.ondragover=e=>e.preventDefault();
      button.ondrop=e=>{
        const from=e.dataTransfer.getData('text/rdc');
        if(!from)return;e.preventDefault();attempt(()=>move(+from,i));
      };
    }
    bar.append(button);
  });
  if(bar.children[index])bar.children[index].scrollIntoView({block:'nearest',inline:'nearest'});
}
export function empty(){
  $('empty').hidden=false;$('viewport').hidden=true;$('strip').hidden=true;
  $('strip').replaceChildren();$('files').value='';$('clear').disabled=$('export').disabled=true;
  for (const id of ['preview','handles']) { release($(id));$(id).onpointerdown=$(id).onpointermove=$(id).onpointerup=$(id).onpointercancel=null; }
  $('readout').textContent='No file selected';zoom=1;fit();
}
export function exportMenu(title,fields,action,button='Download'){
  dialog(title,fields+'<button id="save" class="primary">'+icon('download')+button+'</button>');
  on('save',()=>action());
}
