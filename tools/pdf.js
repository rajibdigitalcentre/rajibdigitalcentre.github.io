import {$,section,btn,pair,range,number,select,details,check,num,val,on,job,attempt,ask,notify,decode,thumb,release,canvas,strip,present,empty,saveMany,size,workerTask,exportMenu,closeDialog,download,scaled,later} from '../js/core.js';
import {encode,blobPage,density,rasterPDF} from '../js/output.js';
import {rotate} from '../js/vision.js';
import {paperSizes} from '../js/print-engine.js';
import {restore,snapshot} from '../js/controls.js';
let pdfjs;
async function openPDF(file,task){
  pdfjs??=await import('../libraries/pdf.min.mjs');
  const root=new URL('../libraries/',import.meta.url).href;
  pdfjs.GlobalWorkerOptions.workerSrc=root+'pdf.worker.min.mjs';
  const loader=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,
    cMapUrl:root+'cmaps/',cMapPacked:true,standardFontDataUrl:root+'standard_fonts/',
    maxImageSize:32000000,enableXfa:false,stopAtErrors:true});
  const stop=()=>loader.destroy().catch(()=>{});
  task.signal.addEventListener('abort',stop,{once:true});
  try{
    task.check();return await loader.promise;
  }catch(e){
    stop();throw new Error(e.name==='PasswordException'?'Password-protected PDFs are unsupported.':'This PDF could not be read. Check for damage or try another copy.');
  }finally{task.signal.removeEventListener('abort',stop)}
}
function selectedPages(value,pages){
  if(!value.trim())return pages.slice();
  const selected=[];
  for(const token of value.split(',')){
    const part=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    check(part,'Use page numbers such as 1, 3-5.');
    const from=+part[1],to=+(part[2]||part[1]);
    check(from>0&&to>=from&&to<=pages.length,'Page range must be between 1 and '+pages.length+'.');
    for(let n=from;n<=to;n++)if(!selected.includes(pages[n-1]))selected.push(pages[n-1]);
  }
  return selected;
}
function frame(){
  const preset=val('paper');
  if(preset==='original')return null;
  const [w,h]=preset==='custom'?[num('pw'),num('ph')]:paperSizes[preset],m=num('margin');
  check(2*m<Math.min(w,h),'The margin leaves no room on this paper.');
  return [w,h,m];
}
function placement(source,paper){
  if(!paper)return [source[0],source[1],[0,0,...source]];
  const [w,h,gap]=paper,k=Math.min((w-2*gap)/source[0],(h-2*gap)/source[1]);
  const a=source[0]*k,b=source[1]*k;
  return [w,h,[(w-a)/2,(h-b)/2,a,b]];
}
async function renderPage(item,task,limit,dpi=144){
  if(!item.doc){
    const raw=await decode(item.file,limit||14000);
    if(!item.rotation&&limit)return raw;
    try{return rotate(raw,item.rotation)}finally{release(raw)}
  }
  const p=await item.doc.getPage(item.index+1);
  const rotation=(p.rotate+item.rotation)%360;
  const unit=p.getViewport({scale:1,rotation});
  const scale=limit?limit/Math.max(unit.width,unit.height):dpi/72;
  const viewport=p.getViewport({scale,rotation});
  check(viewport.width*viewport.height<=24000000,'Page raster exceeds 24 MP. Choose a lower resolution.');
  const c=canvas(viewport.width,viewport.height);
  const draw=p.render({canvasContext:c.getContext('2d'),viewport,background:'white',annotationMode:pdfjs.AnnotationMode.DISABLE});
  const stop=()=>draw.cancel();
  task.signal.addEventListener('abort',stop,{once:true});
  try{task.check();await draw.promise;return c}
  catch(e){release(c);throw e}
  finally{task.signal.removeEventListener('abort',stop);p.cleanup()}
}
async function asPage(item,task,compress=false){
  const dpi=num('dpi'),c=await renderPage(item,task,null,dpi);
  try{
    let source=[c.width/dpi*25.4,c.height/dpi*25.4];
    if(item.doc){
      const p=await item.doc.getPage(item.index+1);
      const v=p.getViewport({scale:1,rotation:(p.rotate+item.rotation)%360});
      source=[v.width*25.4/72,v.height*25.4/72];
    }
    const [w,h,box]=placement(source,frame());
    const page=await blobPage(c,w,h,compress?'jpeg':item.file.type==='image/png'?'png':'jpeg',compress?num('quality')/100:.975);
    page.images[0].boxes=[box];return page;
  }finally{release(c)}
}
function closeDocs(list){
  for(const doc of new Set(list.map(i=>i.doc).filter(Boolean)))doc.destroy().catch(()=>{});
}
export function mount(){
  let pages=[],index=0;
  $('tools').innerHTML=btn('prev','Earlier','arrow-left')+btn('next','Later','arrow-right')+btn('turn','Rotate','rotate-cw')+btn('removePage','Delete','trash-2');
  $('fields').innerHTML=section('Page organizer','files','<p id="pageInfo" class="note"></p><label>Page selection<input id="selection" type="text" maxlength="400" placeholder="All pages · e.g. 1, 3–5"></label>'+
    pair(btn('rotateRange','Rotate','rotate-cw'),btn('deleteRange','Delete','trash-2'))+btn('only','Keep selected pages','list-filter')+
    '<small>Numbers follow the strip below the canvas. Drag thumbnails to reorder. Add files to merge them.</small>')+
    section('PDF layout','ruler',select('paper','Paper',{original:'Original size',a4:'A4',a5:'A5',photo:'4 × 6 in',letter:'US Letter',custom:'Custom'})+
      '<div id="customPaper" hidden>'+pair(number('pw','Width · mm',210,20,900),number('ph','Height · mm',297,20,900))+'</div>'+number('margin','Margin · mm',8,0,200)+
      '<small>Original size preserves PDF dimensions. Image pages use the DPI below.</small>')+
    details('Conversion & compression',select('dpi','Raster resolution',{96:'96 DPI',144:'144 DPI',200:'200 DPI',300:'300 DPI',600:'600 DPI'},200)+
      range('quality','JPEG quality · %',35,100,78)+
      '<small>Compression renders pages as JPEG. Use regular PDF export to retain text and vector graphics.</small>',true);
  const defaults=snapshot();
  function refresh(){
    $('prev').disabled=index===0;$('next').disabled=index+1>=pages.length;
    for(const id of ['turn','removePage','rotateRange','deleteRange','only'])$(id).disabled=!pages.length;
    $('margin').disabled=val('paper')==='original';$('customPaper').hidden=val('paper')!=='custom';
    const bytes=Array.from(new Set(pages.map(p=>p.file))).reduce((n,f)=>n+f.size,0);
    $('pageInfo').textContent=pages.length?pages.length+' page(s) · '+size(bytes)+' input':'Open PDFs, JPGs, PNGs or WebP files.';
  }
  function bar(){
    pages.forEach((p,i)=>p.name=(i+1)+' · '+p.file.name);
    strip(pages,index,choose,move);refresh();
  }
  function show(){
    if(!pages.length)return;
    return job('Rendering page…',async task=>{
      const p=pages[index],c=await renderPage(p,task,1750);
      try{
        task.check();
        const info='Page '+(index+1)+' / '+pages.length+' · '+p.rotation+'°';
        if(!frame())present(c,info);
        else{
          const [w,h,box]=placement([c.width,c.height],frame()),scale=1450/Math.max(w,h);
          const view=canvas(w*scale,h*scale),ctx=view.getContext('2d');
          ctx.fillStyle='#fff';ctx.fillRect(0,0,view.width,view.height);
          ctx.drawImage(c,...box.map(v=>v*scale));present(view,info+' · '+w+' × '+h+' mm');release(view);
        }
      }finally{release(c)}
    },false);
  }
  function choose(n){index=n;bar();return show()}
  function move(from,to){
    if(to<0||to>=pages.length)return;
    pages.splice(to,0,pages.splice(from,1)[0]);$('selection').value='';return choose(to);
  }
  function selection(){return selectedPages(val('selection').replaceAll('–','-'),pages)}
  async function remove(group){
    check(group.length<pages.length,'This removes every page. Use Clear studio instead.');
    if(!await ask('Remove pages?',group.length+' page(s) will be removed from this workspace.','Remove'))return;
    const unused=pages.filter(p=>group.includes(p));
    pages=pages.filter(p=>!group.includes(p));
    closeDocs(unused.filter(p=>!pages.some(q=>q.doc===p.doc)));
    $('selection').value='';return choose(Math.min(index,pages.length-1));
  }
  async function turn(group){
    await job('Rotating pages…',async task=>{
      const changes=[];
      for(const [i,item] of group.entries()){
        task.update('Rotating '+(i+1)+' of '+group.length,i/group.length);
        const rotation=(item.rotation+90)%360;
        const c=await renderPage({...item,rotation},task,105);
        changes.push({rotation,thumb:await thumb(c)});release(c);
      }
      task.check();group.forEach((item,i)=>Object.assign(item,changes[i]));
    });
    bar();return show();
  }
  on('prev',()=>move(index,index-1));on('next',()=>move(index,index+1));
  on('turn',()=>turn([pages[index]]));on('rotateRange',()=>turn(selection()));
  on('removePage',()=>remove([pages[index]]));on('deleteRange',()=>remove(selection()));
  on('only',async()=>{
    const chosen=selection(),discard=pages.filter(p=>!chosen.includes(p));
    if(discard.length&&!await ask('Keep selected pages?',discard.length+' page(s) will be removed.','Continue'))return;
    pages=chosen;closeDocs(discard.filter(p=>!pages.some(q=>q.doc===p.doc)));
    $('selection').value='';return choose(0);
  });
  $('fields').oninput=e=>{refresh();if(['paper','pw','ph','margin'].includes(e.target.id))later(show)};
  async function add(files){
    const current=pages.length;
    check([...new Set([...pages.map(p=>p.file),...files])].reduce((n,f)=>n+f.size,0)<=120*1048576,'Keep the combined input below 120 MB.');
    await job('Reading documents…',async task=>{
      const group=[],opened=[];
      try{
        for(const file of files){
          const isPDF=new TextDecoder().decode(await file.slice(0,8).arrayBuffer()).startsWith('%PDF-');
          if(!isPDF)check(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf','Invalid PDF header. Try a fresh copy.');
          const doc=isPDF?await openPDF(file,task):null;
          if(doc)opened.push({doc});
          const count=doc?doc.numPages:1;
          check(count>0&&count+group.length+current<=120,'Open up to 120 pages in this studio.');
          for(let i=0;i<count;i++){
            task.check();task.update('Reading page '+(i+1)+' of '+count,i/count);
            const entry={file,doc,index:i,rotation:0};
            const c=await renderPage(entry,task,105);entry.thumb=await thumb(c);release(c);
            group.push(entry);
          }
        }
        task.check();pages.push(...group);
      }catch(e){closeDocs(opened);throw e}
    });
    if(pages.length>current){$('selection').value='';return choose(current)}
  }
  async function assemble(group,task){
    const order=[],files=[...new Set(group.map(p=>p.file))];let bytes=0;
    for(const entry of group){
      task.check();
      if(entry.doc)order.push({source:files.indexOf(entry.file),index:entry.index,rotation:entry.rotation,frame:frame()});
      else{
        task.update('Placing image '+(order.length+1),order.length/group.length);
        const page=await asPage(entry,task);bytes+=page.images[0].blob.size;
        check(bytes<=100*1048576,'Reduce the image batch below 100 MB.');
        order.push({page});
      }
    }
    return workerTask('pdf-worker',{op:'assemble',order,files},task);
  }
  async function output(type,group,task){
    if(type==='pdf'){
      const result=await assemble(group,task);task.check();return download(result,'RDC-document.pdf');
    }
    if(type==='compress'){
      const images=[];let bytes=0;
      for(const [i,p] of group.entries()){
        task.check();task.update('Compressing page '+(i+1)+' of '+group.length,i/group.length);
        const page=await asPage(p,task,true);
        bytes+=page.images[0].blob.size;check(bytes<100*1048576,'Compress fewer pages per batch.');
        images.push(page);
      }
      const total=await rasterPDF(images,task);task.check();
      const before=Array.from(new Set(group.map(p=>p.file))).reduce((s,f)=>s+f.size,0);
      const message='Source files '+size(before)+' · Output '+size(total.size)+' ('+group.length+' pages). '+
        (total.size>=before?'Output did not shrink. Try lower DPI or quality. ':'')+'Searchable text becomes pixels.';
      if(await ask('Compression result',message,'Download'))download(total,'RDC-compressed.pdf');
      return;
    }
    const files=[];let total=0;
    for(const [i,item] of group.entries()){
      task.check();task.update('Exporting '+(i+1)+' of '+group.length,i/group.length);
      let blob;
      if(type==='split')blob=await assemble([item],task);
      else{
        const c=await renderPage(item,task,null,num('dpi'));
        try{
          const raster=c.getContext?c:scaled(c,14000);
          blob=await density(await encode(raster,type,num('quality')/100),num('dpi'));
          if(raster!==c)release(raster);
        }finally{release(c)}
      }
      total+=blob.size;check(total<135*1048576,'Export a smaller page selection below 135 MB.');
      files.push({name:'page-'+(pages.indexOf(item)+1)+'.'+({split:'pdf',jpeg:'jpg',png:'png'})[type],blob});
    }
    await saveMany(files,'RDC-pages.zip',task);
  }
  refresh();
  return {hasData:()=>!!pages.length,dispose(){closeDocs(pages);pages=[]},add,
    reset(){restore(defaults);refresh();return show()},
    export(){
      const chosen=selection();
      exportMenu('Export document',select('format','Operation',{pdf:'Merge / extract PDF',split:'Split into individual PDFs',jpeg:'Save pages as JPEG',png:'Save pages as PNG',compress:'Compress PDF · rasterize'})+
        select('scope','Pages',{selection:'Selection · '+chosen.length+' pages',all:'All pages',one:'Current page'})+
        '<p class="note">PDF layout applies to PDF exports. Image export uses the page itself. Compression flattens visible page content. Annotations and interactive forms may be lost.</p>',()=>{
          const type=val('format'),group=val('scope')==='one'?[pages[index]]:val('scope')==='all'?pages:chosen;
          closeDialog();return job('Exporting document…',task=>output(type,group,task));
        },'Continue');
    }};
}
