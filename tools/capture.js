import {$,select,range,number,toggle,btn,section,details,pair,val,num,on,check,notify,attempt,dialog,closeDialog,later,job,download,saveMany,release,decode,thumb,present,strip,empty,exportMenu} from '../js/core.js';
import {snapshot,restore} from '../js/controls.js';
import {pixels,encode,density,rasterPDF,blobPage} from '../js/output.js';
import {paperUI,layout,sheetCanvas,sheetPreview,sheetPage} from '../js/print-engine.js';
import {process,detect,validate,corners,fullQuad,rotate} from '../js/vision.js';
const settings=()=>({mode:val('mode'),light:num('light'),contrast:num('contrast'),clarity:num('clarity'),shadow:$('shadow').checked,threshold:num('threshold')});
function cardSize(){
  const w=num('cardW'),h=num('cardH');
  return val('direction')==='v'?[h,w]:[w,h];
}
function measure(c,q){
  const distance=(i,j)=>Math.hypot((q[i][0]-q[j][0])*(c.width-1),(q[i][1]-q[j][1])*(c.height-1))+1;
  return [Math.max(distance(0,1),distance(2,3)),Math.max(distance(1,2),distance(3,0))].map(Math.round);
}
function spec(c){
  const dpi=num('dpi'),w=c.width/dpi*25.4,h=c.height/dpi*25.4;
  if(val('pageSize')==='auto')return {w,h,box:[0,0,w,h]};
  const [pw,ph]=val('pageSize')==='a4'?[210,297]:[148,210],margin=num('edge');
  const scale=Math.min((pw-2*margin)/w,(ph-2*margin)/h);
  return {w:pw,h:ph,box:[(pw-w*scale)/2,(ph-h*scale)/2,w*scale,h*scale]};
}
export function capture(card){
  let items=[],index=0,view='edges';
  const edges=section('Perspective','scan-line',pair(btn('detect','Detect','focus','tint'),btn('whole','Full image','square-dashed'))+
    btn('turn','Rotate clockwise','rotate-cw')+'<small id="edgeHint">Drag the four corners to fit the '+(card?'card':'page')+'.</small>');
  const dpi=select('dpi','Resolution',{...(!card&&{200:'200 DPI'}),300:'300 DPI',600:'600 DPI'},300);
  const cardFields=section('Card dimensions','id-card',select('cardPreset','Size',{cr:'CR80 · 85.60 × 53.98 mm',custom:'Custom'})+
    pair(number('cardW','Width · mm',85.60,10,350),number('cardH','Height · mm',53.98,10,350))+
    pair(select('direction','Orientation',{h:'Horizontal',v:'Vertical'}),dpi)+
    select('arrange','Front and back',{across:'Side by side',down:'One below the other',duplex:'Two pages · long edge'})+
    '<small>First image is the front. Add the back with Add file. Check both sides at print size.</small>')+paperUI();
  const scanFields=section('Scan finish','sliders-horizontal',select('mode','Colour mode',{color:'Original colour',gray:'Grayscale',bw:'Adaptive black & white'})+
    toggle('shadow','Even out shadows')+range('light','Brightness',-85,85,0)+range('contrast','Contrast',-70,100,0)+range('clarity','Clarity',0,100,0)+range('threshold','B&W threshold',-15,40,9)+
    '<small>Settings apply to all pages. Check fine print after adjustments.</small>')+
    section('Text recognition','scan-text',select('language','OCR language',{'eng+ben':'English + বাংলা',ben:'বাংলা',eng:'English'})+
    btn('ocr','Read this page','scan-text','tint')+btn('orient','Auto-orient by text','rotate-cw'))+
    details('PDF page size',select('pageSize','Paper',{auto:'Original at selected DPI',a4:'A4',a5:'A5'})+dpi+number('edge','Margin · mm',8,0,60));
  $('fields').innerHTML=edges+(card?cardFields:scanFields);
  $('tools').innerHTML=btn('edges','Corners','crop')+btn('result','Preview','eye')+(card?btn('sheet','Sheet','grid-2x2'):'');
  $('fields').insertAdjacentHTML('beforeend',section(card?'Sides':'Pages','images',pair(btn('prev','Earlier','arrow-left'),btn('next','Later','arrow-right'))+btn('removePage',card?'Remove side':'Remove page','trash-2')));
  const defaults=snapshot();
  function refresh(){
    const has=!!items.length;
    for(const key of ['detect','whole','turn','edges','result','sheet','ocr','orient','removePage']){
      if($(key))$(key).disabled=!has;
    }
    $('prev').disabled=!has||!index;$('next').disabled=index+1>=items.length;
    for(const el of $('tools').children)el.classList.toggle('tint',view===el.id);
    if(card){
      $('cardW').readOnly=$('cardH').readOnly=val('cardPreset')==='cr';
      $('customPaper').hidden=val('paper')!=='custom';
    }else{
      $('edge').disabled=val('pageSize')==='auto';
      $('threshold').disabled=val('mode')!=='bw';$('shadow').disabled=val('mode')==='bw';
    }
  }
  function bar(){
    items.forEach((it,i)=>it.name=card?(i?'Back':'Front'):'Page '+(i+1));
    strip(items,index,choose,move);refresh();
  }
  async function original(item,limit){
    const img=await decode(item.file,limit);
    check(img.width>3&&img.height>3,'Image too small for corner adjustment.');
    if(!item.rotation)return img;
    try{return rotate(img,item.rotation)}finally{release(img)}
  }
  async function output(item,task,preview=false){
    validate(item.quad);
    const img=await original(item,preview?1600:4000);
    try{
      task.check();
      let [w,h]=card?cardSize().map(n=>pixels(n,num('dpi'))):measure(img,item.quad);
      if(preview){
        const k=Math.min(1,1200/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);
      }
      check(w*h<=16500000&&w>1&&h>1,'Output is outside the 16.5 MP perspective limit. Reduce size or DPI.');
      return await process(img,{op:'warp',quad:item.quad,w,h,settings:card?null:settings()},task);
    }finally{release(img)}
  }
  function plan(){
    const duplex=items.length===2&&val('arrange')==='duplex';
    const main=layout(...cardSize(),duplex?1:items.length);
    if(!duplex)return [main];
    const back=structuredClone(main);
    for(const box of back.boxes[0]){
      if(main.h>=main.w)box[0]=main.w-box[0]-box[2];
      else box[1]=main.h-box[1]-box[3];
    }
    return [main,back];
  }
  async function render(next=view){
    view=next;refresh();if(!items.length)return;
    return job('Preparing preview…',async task=>{
      const item=items[index];
      if(view==='edges'){
        const c=await original(item,1550);task.check();
        present(c,item.name+' · Drag a corner to adjust',el=>corners(el,item.quad,()=>attempt(()=>validate(item.quad))));
        release(c);
      }else if(view==='sheet'){
        const plans=plan(),p=plans.length===1?plans[0]:plans[index],images=[];
        try{
          for(const it of plans.length===1?items:[item])images.push(await output(it,task,true));
          const c=sheetPreview(images,p);task.check();
          present(c,(plans.length===2?item.name+' · ':'')+p.count+' copies · '+p.w+' × '+p.h+' mm');release(c);
        }finally{images.forEach(release)}
      }else{
        const c=await output(item,task,true);task.check();
        present(c,item.name+' · '+(card?cardSize().join(' × ')+' mm':$('mode').selectedOptions[0].textContent));release(c);
      }
    },false);
  }
  function choose(i){index=i;bar();return render()}
  function move(from,to){
    if(to<0||to>=items.length)return;
    items.splice(to,0,items.splice(from,1)[0]);return choose(to);
  }
  on('prev',()=>move(index,index-1));on('next',()=>move(index,index+1));
  on('removePage',()=>{
    items.splice(index,1);
    if(items.length)return choose(Math.min(index,items.length-1));
    index=0;empty();bar();
  });
  function turn(item,angle){
    item.rotation=(item.rotation+angle)%360;
    for(let n=0;n<angle;n+=90){
      const points=item.quad.map(([x,y])=>[1-y,x]);points.unshift(points.pop());item.quad=points;
    }
  }
  on('turn',()=>{turn(items[index],90);return render()});
  on('whole',()=>{items[index].quad=fullQuad();return render('edges')});
  on('detect',async()=>{
    await job('Finding edges…',async task=>{
      const item=items[index],img=await original(item,1100);
      try{
        const q=await detect(img,task);task.check();
        check(q,'No confident boundary. Use a contrasting surface or adjust the corners by hand.');
        validate(q);item.quad=q;
      }finally{release(img)}
    });
    return render('edges');
  });
  for(const key of ['edges','result','sheet'])if($(key))on(key,()=>render(key));
  $('fields').oninput=e=>attempt(()=>{
    const id=e.target.id;
    if(e.target.type==='number'&&!e.target.value)return;
    if(id==='cardPreset'&&val(id)==='cr'){$('cardW').value=85.6;$('cardH').value=53.98}
    refresh();
    if(card)later(()=>render(['cardPreset','cardW','cardH','direction','dpi'].includes(id)&&view!=='sheet'?'result':'sheet'));
    else if(!['language','edge','pageSize','dpi'].includes(id))later(()=>render('result'));
  });
  if(!card){
    for(const key of ['ocr','orient'])on(key,async()=>{
      await job('Loading OCR…',async task=>{
        const {withOCR,orient}=await import('../js/ocr.js'),item=items[index],c=await output(item,task);
        try{
          await withOCR(val('language'),task,async read=>{
            if(key==='orient'){
              const angle=await orient(c,read);task.check();turn(item,angle);
              notify(angle?'Rotated '+angle+'°. Check the orientation.':'Text appears upright.');
            }else{
              const data=await read(c);task.check();check(data.text.trim(),'No readable text. Check the language and scan quality.');
              dialog('Recognized text','<small>Review the text before use. OCR can make mistakes.</small><textarea id="recognized" rows="10" aria-label="Recognized text"></textarea>'+btn('saveText','Save text','download','primary'));
              $('recognized').value=data.text;
              on('saveText',()=>{download(new Blob([val('recognized')],{type:'text/plain;charset=utf-8'}),'RDC-scan.txt');closeDialog()});
            }
          });
        }finally{release(c)}
      });
      if(key==='orient')return render('result');
    });
  }
  async function cardExport(type,task){
    const plans=plan(),images=[],pages=[],files=[];
    try{
      for(const item of items)images.push(await output(item,task));
      for(const [i,p] of plans.entries()){
        const sides=plans.length===1?images:[images[i]];
        if(type==='pdf')pages.push(await sheetPage(sides,p));
        else{
          const c=sheetCanvas(sides,p,num('dpi'));
          try{files.push({blob:await density(await encode(c),num('dpi')),name:'RDC-cards-'+(i+1)+'.png'})}finally{release(c)}
        }
      }
      if(pages.length)files.push({blob:await rasterPDF(pages,task),name:'RDC-cards.pdf'});
      await saveMany(files,'RDC-card-sheets.zip',task);
    }finally{images.forEach(release)}
  }
  async function scanExport(type,all,task){
    const group=all?items:[items[index]],files=[],pages=[];
    let bytes=0;
    async function batch(read){
      for(const [i,item] of group.entries()){
        task.update('Processing '+item.name,i/group.length);
        const c=await output(item,task);
        try{
          if(type==='pdf'||read){
            const {w,h,box}=spec(c),page=await blobPage(c,w,h,'jpeg',.97);
            page.images[0].boxes=[box];bytes+=page.images[0].blob.size;
            if(read){
              const result=await read(c,item.name);
              check(result.lines.length,'No recognizable lines on '+item.name+'. Change OCR settings or export a standard PDF.');
              page.lines=result.lines.map(line=>({...line,x:(box[0]+line.x*box[2])/w,y:(box[1]+line.y*box[3])/h,w:line.w*box[2]/w,h:line.h*box[3]/h}));
            }
            pages.push(page);
          }else{
            const blob=await density(await encode(c,type),num('dpi'));bytes+=blob.size;
            files.push({blob,name:'scan-'+(i+1)+'.'+(type==='jpeg'?'jpg':'png')});
          }
          check(bytes<=105*1048576,'Split this export into smaller batches below 105 MB.');
        }finally{release(c)}
      }
    }
    if(type==='search'){
      const {withOCR}=await import('../js/ocr.js');await withOCR(val('language'),task,batch);
    }else await batch();
    if(pages.length)files.push({blob:await rasterPDF(pages,task),name:'RDC-scan.pdf'});
    await saveMany(files,'RDC-scans.zip',task);
  }
  refresh();
  return {hasData:()=>items.length>0,dispose(){items=[]},
    reset(){restore(defaults);if(items.length){items[index].quad=fullQuad();items[index].rotation=0}return render('edges')},
    async add(files){
      check(items.length+files.length<=(card?2:24),card?'Remove a side before adding another. Maximum two images.':'Open up to 24 pages at once.');
      check([...items.map(i=>i.file),...files].reduce((n,f)=>n+f.size,0)<=120*1048576,'Open up to 120 MB in this studio.');
      const start=items.length;
      await job('Finding page edges…',async task=>{
        const group=[];
        for(const [i,file] of files.entries()){
          task.update('Detecting '+(i+1)+' of '+files.length,i/files.length);
          const img=await decode(file,1100);
          try{
            check(img.width>=16&&img.height>=16,'Choose an image of at least 16 × 16 pixels.');
            const q=await detect(img,task);
            group.push({file,thumb:await thumb(img),rotation:0,quad:q||fullQuad(),auto:!!q});
          }finally{release(img)}
        }
        task.check();items.push(...group);
        notify(group.every(item=>item.auto)?'Corners estimated. Review each edge.':'No clear boundary on some images. Adjust the corners manually.');
      });
      if(items.length>start){view='edges';return choose(start)}
    },
    export(){
      exportMenu(card?'Export card layout':'Export scans',
        select('format','File type',card?{pdf:'PDF · actual size',png:'PNG sheet'}:{pdf:'PDF',search:'Searchable PDF · OCR',png:'PNG',jpeg:'JPEG'})+
        (card?'<small>Print at 100%. For two pages use long-edge flip. Check alignment on plain paper first.</small>':select('scope','Pages',{all:'All pages',current:'Current page'})+'<small>Search and text selection depend on viewer support. Always verify recognized text.</small>'),()=>{
        const type=val('format'),all=!card&&val('scope')==='all';closeDialog();
        return job('Preparing export…',task=>card?cardExport(type,task):scanExport(type,all,task));
      });
    }};
}
