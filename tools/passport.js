import {$,select,range,btn,section,details,pair,val,num,on,notify,attempt,closeDialog,later,job,download,canvas,release,decode,scaled,present,pointer,exportMenu,check} from '../js/core.js';
import {dimensions,sizing,dim,cropUI,framing,setRange,bindCrop,snapshot,restore,pan} from '../js/controls.js';
import {encode,density,photoCanvas,rasterPDF,blobPage} from '../js/output.js';
import {paperUI,layout,sheetCanvas,sheetPreview,sheetPage} from '../js/print-engine.js';
import {infer} from '../js/portrait.js';
export function mount(){
  let source,small,mask,manual=[],before=false,sheet=false,history=[],index=-1,raf=0;
  dimensions(true);
  const colors={'#2985e8':'Blue','#ffffff':'White','#db293e':'Red'};
  $('fields').insertAdjacentHTML('beforeend',
    section('Portrait tools','sparkles',btn('align','Auto-align face','scan-face','tint')+btn('removeBG','Remove background','wand-sparkles','tint')+
    '<label>Background colour</label><div class="swatches">'+Object.entries(colors).map(([code,name])=>'<button data-color="'+code+'" title="'+name+'" aria-label="'+name+'" style="background:'+code+'"></button>').join('')+'<input id="bg" type="color" aria-label="Custom background" title="Custom background" value="#2985e8"></div>'+
    '<small id="bgHint"></small>')+
    details('Mask correction',select('brush','Canvas tool',{pan:'Move photo',erase:'Erase background',restore:'Restore original'})+range('radius','Brush diameter · %',1,25,5)+btn('originalMask','Remove mask','eraser')+'<small>Paint over the preview. Undo a stroke with Ctrl Z.</small>')+
    cropUI(true)+details('Light & contrast',range('light','Brightness',-65,65,0)+range('contrast','Contrast',-70,90,0)+range('exposure','Exposure · EV',-2,2,0,.05))+paperUI());
  $('tools').innerHTML=btn('undo','Undo','undo-2')+btn('redo','Redo','redo-2')+btn('before','Before','eye')+btn('sheet','Sheet','grid-2x2');
  const sizingUI=sizing(),defaults=snapshot();
  function refresh(){
    $('undo').disabled=index<1;$('redo').disabled=index>=history.length-1;
    for(const id of ['align','removeBG','before','sheet','originalMask'])$(id).disabled=!source;
    $('customPaper').hidden=val('paper')!=='custom';
    $('sheet').classList.toggle('tint',sheet);$('before').classList.toggle('tint',before);
    for(const swatch of document.querySelectorAll('[data-color]'))swatch.classList.toggle('chosen',val('bg')===swatch.dataset.color);
    $('bgHint').textContent=mask||manual.length?'Mask active. Check fine edges before printing.':'Remove the background to apply this colour.';
  }
  function remember(){
    history.splice(index+1);
    history.push({values:snapshot(),mask,manual});
    if(history.length>28)history.shift();
    index=history.length-1;refresh();
  }
  function step(amount){
    index+=amount;const item=history[index];restore(item.values);sizingUI.sync();
    mask=item.mask;manual=item.manual;before=false;refresh();render();
  }
  function change(){before=false;dim();remember();render()}
  on('undo',()=>step(-1));on('redo',()=>step(1));bindCrop(change);
  on('before',()=>{before=!before;sheet=false;render()});
  on('sheet',()=>{sheet=!sheet;before=false;render()});
  on('originalMask',()=>{mask=null;manual=[];change()});
  for(const swatch of document.querySelectorAll('[data-color]'))swatch.onclick=()=>attempt(()=>{$('bg').value=swatch.dataset.color;change()});
  $('fields').oninput=e=>attempt(()=>{
    if(e.target.type==='number'&&!e.target.value)return;
    before=false;sizingUI.change(e.target.id);refresh();
    if(e.target.id==='brush')sheet=false;
    if(source&&['paper','paperW','paperH','copies','landscape','margin','gap','guides','calibrate'].includes(e.target.id))sheet=true;
    later(render,50);
  });
  $('fields').onchange=()=>attempt(change);
  function cutout(img){
    if(!mask&&!manual.length)return img;
    const c=canvas(img.width,img.height),ctx=c.getContext('2d');
    if(mask){ctx.imageSmoothingQuality='high';ctx.drawImage(mask,0,0,c.width,c.height)}
    else ctx.fillRect(0,0,c.width,c.height);
    for(const stroke of manual){
      ctx.globalCompositeOperation=stroke.erase?'destination-out':'source-over';
      ctx.lineWidth=stroke.r*c.width;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();
      for(const [x,y] of stroke.path)ctx.lineTo(x*c.width,y*c.height);
      const [x,y]=stroke.path.at(-1);ctx.lineTo(x*c.width+.01,y*c.height);ctx.stroke();
    }
    ctx.globalCompositeOperation='source-in';ctx.drawImage(img,0,0);return c;
  }
  function photo(img,w,h){
    const f=cutout(img);
    try{return photoCanvas(f,{...framing(),bg:mask||manual.length?val('bg'):'#fff',light:num('light'),contrast:num('contrast'),exposure:num('exposure')},w,h)}
    finally{if(f!==img)release(f)}
  }
  function geometry(w,h){
    const {zoom,fit,x,y,angle}=framing(),r=angle*Math.PI/180;
    const odd=Math.abs(Math.round(angle/90))%2;
    const scale=(fit==='contain'?Math.min:Math.max)(w/(odd?source.height:source.width),h/(odd?source.width:source.height))*zoom/100;
    return {cos:Math.cos(r),sin:Math.sin(r),scale,x,y};
  }
  function redraw(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;attempt(()=>render(true))})}
  function edit(el){
    if(val('brush')==='pan'){pan(el,redraw,remember);return}
    el.style.cursor='crosshair';
    let stroke;
    function paint(e){
      if(!stroke)return;
      const [u,v]=pointer(el,e),{cos,sin,scale,x,y}=geometry(el.width,el.height);
      const dx=(u-.5-x)*el.width,dy=(v-.5-y)*el.height;
      stroke.path.push([.5+(dx*cos+dy*sin)/scale/source.width,.5+(-dx*sin+dy*cos)/scale/source.height]);
      redraw();
    }
    el.onpointerdown=e=>{
      el.setPointerCapture(e.pointerId);
      stroke={erase:val('brush')==='erase',r:num('radius')/100*el.width/geometry(el.width,el.height).scale/source.width,path:[]};
      manual=[...manual,stroke];paint(e);
    };
    el.onpointermove=paint;
    el.onpointerup=el.onpointercancel=()=>{if(stroke){stroke=null;remember()}};
  }
  function render(drag=false){
    refresh();if(!source)return;
    if(before){present(small,'Original · '+source.width+' × '+source.height+' px');return}
    const {px,py,w,h,dpi}=dim(),k=1000/Math.max(px,py);
    const out=photo(small,Math.max(1,Math.round(k*px)),Math.max(1,Math.round(k*py)));
    try{
      if(sheet){
        const plan=layout(w,h),view=sheetPreview([out],plan);
        present(view,plan.count+' copies · '+plan.w+' × '+plan.h+' mm');release(view);
      }else if(drag){const c=$("preview");c.getContext("2d").drawImage(out,0,0,c.width,c.height)}else present(out,px+' × '+py+' px · '+dpi+' DPI · '+(val('brush')==='pan'?'Drag to position':'Paint mask'),edit);
    }finally{release(out)}
  }
  on('removeBG',()=>job('Separating subject…',async task=>{
    const result=await infer(source,'human',task);task.check();mask=result;manual=[];change();
  }));
  on('align',()=>job('Finding face…',async task=>{
    const f=await infer(source,'face',task);task.check();
    const {px,py}=dim();
    setRange('angle',f.angle);setRange('zoom',100);
    setRange('zoom',100*.465*py/(source.height*f.height*geometry(px,py).scale));
    const {cos,sin,scale}=geometry(px,py);
    const dx=(f.x-.5)*source.width,dy=(f.y-.5)*source.height;
    setRange('panX',-100*(dx*cos-dy*sin)*scale/px);
    setRange('panY',-3-100*(dy*cos+dx*sin)*scale/py);
    change();notify('Face aligned. Check the headroom and crop.');
  }));
  function save(){
    exportMenu('Export portrait',select('output','Layout',{single:'Single photo',print:'Print sheet'},sheet?'print':'single')+
      select('format','File type',{pdf:'PDF · actual size',jpeg:'JPEG',png:'PNG'})+
      '<small>For paper output select Actual size or 100% in the PDF print dialog.</small>',()=>{
      const print=val('output')==='print',type=val('format'),{px,py,w,h,dpi}=dim();
      const plan=print?layout(w,h):null;closeDialog();
      return job('Preparing portrait…',async task=>{
        const out=photo(source,px,py);
        let raster=out,blob;
        try{
          if(type==='pdf')blob=await rasterPDF([print?await sheetPage([out],plan):await blobPage(out,w,h,'png')],task);
          else{
            if(print)raster=sheetCanvas([out],plan,dpi);
            blob=await density(await encode(raster,type),dpi);
          }
          task.check();download(blob,'RDC-portrait'+(print?'-sheet':'')+'.'+(type==='jpeg'?'jpg':type));
        }finally{release(out);if(raster!==out)release(raster)}
      });
    });
  }
  function reset(){
    restore(defaults);sizingUI.sync();manual=[];mask=null;sheet=false;change();
  }
  refresh();
  return {hasData:()=>!!source,dispose(){cancelAnimationFrame(raf);release(source);release(small);history=[];source=small=mask=null;manual=[]},
    add(files){
      check(files.length===1,'Open one portrait at a time.');
      return job('Opening portrait…',async task=>{
        const image=await decode(files[0],4096);task.check();
        release(source);release(small);source=image;small=scaled(source,1450);
        mask=null;manual=[];history=[];index=-1;before=sheet=false;
        for(const id of ['angle','panX','panY'])setRange(id,0);
        setRange('zoom',100);$('brush').value='pan';change();
      });
    },reset,export:save};
}
