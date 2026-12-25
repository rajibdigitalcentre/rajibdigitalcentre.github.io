import {$,icon,esc,on,ask,attempt,dialog,closeDialog,empty,fit,zoomBy,notify,busy,cancel,job,check} from './core.js';
const studios={
  passport:['Passport Photo','scan-face','Add a portrait','Drop a portrait here to start editing.','Photo Studio'],
  pvc:['PVC Card','id-card','Add a card image','Drop the front and back in that order.','Card Studio'],
  scanner:['Document Scanner','scan-line','Scan a document','Drop a photo of each page or use the camera.','Document Scanner'],
  pdf:['PDF Studio','files','Open PDFs or images','Drop files here to combine or organize their pages.','PDF Studio'],
  resize:['Photo & Signature','scaling','Resize your images','Drop one or more photos or signatures here.','Photo & Signature Resizer']
};
const narrow=matchMedia('(max-width:960px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const root=document.documentElement;
root.classList.toggle('lite',(navigator.hardwareConcurrency||2)<=4 || (navigator.deviceMemory||4)<=4);
function read(key){try{return localStorage.getItem('rdc-'+key)}catch{return null}}
function write(key,value){try{localStorage.setItem('rdc-'+key,value)}catch{}}
function glyphs(){document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))}
glyphs();
let current,studio,loading=false;
const nav=$('nav');
for(const [id,[name,glyph]] of Object.entries(studios)){
  const button=document.createElement('button');
  button.title=name;button.setAttribute('aria-label',name);button.dataset.studio=id;
  button.innerHTML=icon(glyph)+'<span>'+name+'</span>';
  button.onclick=()=>attempt(()=>openStudio(id));nav.append(button);
}
function drawer(open=false){
  root.classList.toggle('drawer',open && narrow.matches);
  $('collapse').setAttribute('aria-expanded',narrow.matches?String(open):String(!root.classList.contains('compact')));
}
on('collapse',()=>{
  if(narrow.matches){drawer(true);nav.querySelector('[aria-current]')?.focus()}
  else{root.classList.toggle('compact');drawer()}
});
narrow.addEventListener('change',()=>drawer());
document.addEventListener('click',event=>{
  if(root.classList.contains('drawer')&&event.target.closest('#content')&&!event.target.closest('#collapse')){event.stopPropagation();drawer()}
},true);
drawer();
async function openStudio(id,force=false){
  drawer();
  if(loading||(!force && current===id))return;
  if(busy())return notify('Cancel or finish the current task first.');
  if(!force&&studio?.hasData()&&!await ask('Clear this studio?','Opening another studio clears the current files and unsaved edits from memory.','Clear & open'))return;
  loading=true;
  $('content').setAttribute('aria-busy','true');
  try{
    const mod=await import('../tools/'+id+'.js');
    cancel();studio?.dispose();studio=null;
    empty();current=id;
    const [name,glyph,title,prompt,heading]=studios[id];
    for(const button of nav.children){
      if(button.dataset.studio===id)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    $('title').textContent=id==='passport'?'Passport Photo Studio':heading;
    $('dropTitle').textContent=title;$('prompt').textContent=prompt;
    $('artIcon').innerHTML=icon(glyph);
    $('formats').textContent=(id==='pdf'?'PDF, ':'')+'JPG, PNG or WebP · '+(id==='pdf'?60:25)+' MB per file';
    $('browse').innerHTML=icon('upload')+(id==='passport'?'Choose photo':id==='pvc'?'Choose card':'Choose files');
    $('camera').hidden=id==='pdf';$('hint').textContent='Ctrl + O to open files';
    $('files').accept='image/jpeg,image/png,image/webp'+(id==='pdf'?',application/pdf':'');
    $('files').multiple=id!=='passport';
    $('tools').replaceChildren();$('fields').replaceChildren();$('fields').oninput=$('fields').onchange=null;
    $('properties').scrollTop=0;
    studio=mod.mount();
    $('reset').hidden=!studio.reset;
    history.replaceState(null,'','#'+id);
  }finally{loading=false;$('content').removeAttribute('aria-busy')}
}
async function take(files){
  if(!files.length||!studio||loading)return;
  if(busy())return notify('Finish the current task first.');
  if($('dialog').open)return;
  check(files.length<=40,'Select up to 40 files at once.');
  check(files.every(f=>f.size>0&&f.size<=(current==='pdf'?60:25)*1048576),'An input is empty or exceeds the file limit.');
  check(files.reduce((s,f)=>s+f.size,0)<=120*1048576,'Choose a batch below 120 MB.');
  await studio.add(files);
}
for(const id of ['files','capture']){
  $(id).onchange=event=>{
    const list=Array.from(event.target.files);event.target.value='';
    attempt(()=>take(list));
  };
}
on('browse',()=>$('files').click());on('add',()=>$('files').click());
on('reset',()=>studio?.reset?.());on('export',()=>studio?.export());
on('clear',async()=>{
  if(await ask('Clear workspace?','Remove all files and edits in this studio?','Clear')){
    cancel();await openStudio(current,true);
  }
});
on('cancel',()=>{cancel();notify('Processing cancelled.')});
on('minus',()=>zoomBy(.8));on('plus',()=>zoomBy(1.25));on('fit',()=>fit());
new ResizeObserver(()=>{if(!$('viewport').hidden)fit()}).observe($('viewport'));
for(const event of ['dragover','drop'])document.addEventListener(event,e=>{
  e.preventDefault();
  if(!e.dataTransfer.types.includes('Files'))return;
  if(event==='dragover')$('stage').classList.add('drag');
  else{$('stage').classList.remove('drag');attempt(()=>take(Array.from(e.dataTransfer.files)))}
});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('stage').classList.remove('drag')});
$('fields').addEventListener('input',event=>{
  const out=$(event.target.id+'Out');if(out)out.textContent=event.target.value;
});
$('toast').onclick=()=>$('toast').hidden=true;
function dismiss(){
  if(reduced.matches)return closeDialog();
  const el=$('dialog');el.classList.add('closing');
  setTimeout(()=>{if(el.classList.contains('closing')){el.classList.remove('closing');closeDialog()}},125);
}
on('close',dismiss);
$('dialog').oncancel=e=>{e.preventDefault();dismiss()};
$('dialog').onclick=e=>{if(e.target===$('dialog')&&e.target.getBoundingClientRect().top>e.clientY)dismiss()};
on('camera',async()=>{
  if(busy())return notify('Please finish the current task first.');
  if(!navigator.mediaDevices?.getUserMedia){$('capture').click();return}
  dialog('Camera','<video autoplay playsinline muted></video><button id="snap" disabled class="primary">Capture</button><button id="pickCamera">Use device picker</button><p class="note">Allow camera access or choose a saved photo.</p>');
  const video=$('dialogBody').querySelector('video');
  let stream;
  $('dialog').addEventListener('close',()=>stream?.getTracks().forEach(t=>t.stop()),{once:true});
  on('pickCamera',()=>{closeDialog();$('capture').click()});
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:3000},height:{ideal:2200}}});
    if(!video.isConnected){stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream;
    video.onloadeddata=()=>{if(video.isConnected)$('snap').disabled=false};
    on('snap',async()=>{
      const c=document.createElement('canvas');c.width=video.videoWidth;c.height=video.videoHeight;
      c.getContext('2d').drawImage(video,0,0);
      const image=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.97));
      check(image,'Could not capture the photo.');
      closeDialog();await take([new File([image],'Camera.jpg',{type:image.type})]);
    });
  }catch{if(video.isConnected)throw new Error('Camera unavailable. Check permissions or use the device picker.')}
});
function theme(dark){
  root.dataset.theme=dark?'dark':'light';$('theme').innerHTML=icon(dark?'sun':'moon');
}
theme(read('theme')==='dark');
on('theme',()=>{
  const dark=root.dataset.theme!=='dark';
  theme(dark);write('theme',root.dataset.theme);
});
let sounds=read('sound')==='true',audio;
function syncSound(){$('sound').setAttribute('aria-pressed',sounds);$('sound').innerHTML=icon(sounds?'volume-2':'volume-x')}
syncSound();on('sound',()=>{sounds=!sounds;write('sound',sounds);syncSound()});
document.addEventListener('click',e=>{
  if(!sounds||!e.isTrusted||!e.target.closest('button')||!window.AudioContext)return;
  try{
    audio??=new AudioContext();
    const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime;
    osc.frequency.value=720;amp.gain.value=.026;amp.gain.exponentialRampToValueAtTime(.0001,t+.065);
    osc.connect(amp).connect(audio.destination);osc.start();osc.stop(t+.07);
  }catch{sounds=false;syncSound()}
});
document.addEventListener('pointerdown',e=>{
  const button=e.target.closest('button');
  if(!button||reduced.matches||button.disabled||!e.isPrimary)return;
  const r=button.getBoundingClientRect(),wave=document.createElement('i');
  wave.className='splash';
  wave.style.setProperty('--x',e.clientX-r.left+'px');wave.style.setProperty('--y',e.clientY-r.top+'px');
  button.append(wave);setTimeout(()=>wave.remove(),430);
},{passive:true});
$('empty').onpointermove=e=>{
  if(reduced.matches||e.pointerType!=='mouse'||root.classList.contains('lite'))return;
  const r=$('empty').getBoundingClientRect();
  $('empty').style.setProperty('--mx',Math.round(e.clientX-r.left)+'px');
  $('empty').style.setProperty('--my',Math.round(e.clientY-r.top)+'px');
  $('art').style.transform='perspective(550px) rotateY('+((e.clientX-r.left)/r.width-.5)*16+'deg) rotateX('+(.5-(e.clientY-r.top)/r.height)*12+'deg)';
};
$('empty').onpointerleave=()=>$('art').style.transform='';
on('full',async()=>{
  if(!document.fullscreenEnabled){
    root.classList.toggle('zen');root.classList.toggle('compact',root.classList.contains('zen'));
    notify('Browser fullscreen unavailable. Using focus mode.');return;
  }
  if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();
});
document.onfullscreenchange=()=>{
  $('full').innerHTML=icon(document.fullscreenElement?'minimize':'maximize');
  root.classList.toggle('zen',!!document.fullscreenElement);
};
on('guide',()=>{
  drawer();
  dialog('Workspace guide','<p>Choose a studio, then drop files on the canvas or use Add file. Changing studios clears unsaved work.</p><p><kbd>Ctrl O</kbd> Open · <kbd>Ctrl S</kbd> Export · <kbd>0</kbd> Fit · <kbd>F</kbd> Fullscreen · <kbd>Esc</kbd> Cancel</p><p>In Passport Photo use Ctrl Z and Ctrl Y for edit history. Drag the portrait to position it. In Scanner and PVC drag the four corners before exporting.</p><p>For physical prints export PDF and choose Actual size (100%). Verify with the 100 mm calibration line first.</p><a href="docs/user-guide.md" target="_blank" rel="noopener">Detailed user guide ↗</a>');
});
document.addEventListener('keydown',event=>{
  if($('dialog').open)return;
  if(event.key==='Escape'){drawer();if(busy())$('cancel').click();return}
  if(event.target.closest('input,textarea,select,[contenteditable]'))return;
  const key=event.key.toLowerCase(),ctrl=event.ctrlKey||event.metaKey;
  const id=ctrl?({o:'add',s:'export',z:event.shiftKey?'redo':'undo',y:'redo'})[key]:({f:'full',0:'fit'})[key];
  if(id&&$(id)&&!busy()){event.preventDefault();$(id).click()}
});
let registration;
if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'}).then(r=>registration=r).catch(()=>notify('Offline caching unavailable. Online tools can still run.'));
on('offline',async()=>{
  drawer();
  check(registration,'Offline setup needs HTTPS or a local server. Retry after the page loads.');
  await job('Saving app files…',async task=>{
    await navigator.serviceWorker.ready;
    const files=await (await fetch('./offline.json',{signal:task.signal})).json();
    const cache=await caches.open(files.version+'@'+registration.scope);
    for(const [i,file] of files.paths.entries()){
      task.check();
      if(!await cache.match(file)){
        const response=await fetch(file,{signal:task.signal});
        check(response.ok,'Offline download failed: '+file);
        await cache.put(file,response);
      }
      task.update('Saving '+(i+1)+' of '+files.paths.length,(i+1)/files.paths.length);
    }
    notify('Offline files ready. Reopen this same address in this browser.');
  });
});
await openStudio(Object.hasOwn(studios,location.hash.slice(1))?location.hash.slice(1):'passport');
