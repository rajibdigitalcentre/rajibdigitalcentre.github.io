import {$,ask,val,num,btn,section,select,number,toggle,range,pair,details,check,size,on,stem,notify,attempt,job,later,strip,release,decode,scaled,thumb,present,exportMenu,closeDialog,saveMany,empty} from '../js/core.js';
import {dimensions,sizing,dim,cropUI,framing,setRange,bindCrop,snapshot,restore,pan} from '../js/controls.js';
import {density,encode,photoCanvas} from '../js/output.js';
import {process} from '../js/vision.js';
export function mount(){
  let items=[],index=0,before=false,small,raf=0;
  dimensions(false);
  $('fields').insertAdjacentHTML('beforeend',
    section('File size','file-image',select('format','Format',{jpeg:'JPEG',png:'PNG · lossless',webp:'WebP'})+
      range('quality','Quality · %',45,100,92)+pair(number('minKB','Min KB',0,0,100000),number('maxKB','Max KB',0,0,100000))+
      '<p class="note">Use 0 for no limit. Targets search JPEG or WebP quality from 45% to 100%.</p><p id="estimate" role="status"></p>')+
    cropUI(false)+details('Signature cleanup',toggle('cleanup','Clear neutral white paper')+range('level','Paper threshold',180,255,235)+
      '<small>Use PNG for transparency. Inspect faint strokes before saving.</small>'));
  $('tools').innerHTML=btn('before','Original','eye')+btn('deleteItem','Remove','trash-2');
  const s=sizing(),defaults=snapshot();
  function bar(){
    strip(items,index,selectItem);$('before').disabled=$('deleteItem').disabled=!items.length;
  }
  function refresh(){
    $('quality').disabled=val('format')==='png'||+val('minKB')>0||+val('maxKB')>0;
    $('level').disabled=!$('cleanup').checked;
    $('before').classList.toggle('tint',before);
  }
  async function compress(c,task){
    const type=val('format'),min=num('minKB')*1024,max=num('maxKB')*1024||Infinity;
    check(min<=max,'Minimum KB exceeds the maximum.');
    const targeting=min||isFinite(max);
    const score=n=>Math.max(0,min-n,n-max);
    let best,low=45,high=100;
    for(let i=0;i<9&&low<=high;i++){
      task.check();
      const quality=targeting?(i===0?100:i===1?45:Math.floor((low+high)/2)):num('quality');
      const blob=await density(await encode(c,type,quality/100),num('dpi'));
      task.check();
      if(!best||score(blob.size)<score(best.size)||score(blob.size)===score(best.size)&&quality>best.quality)
        best={blob,size:blob.size,quality,miss:!!score(blob.size)};
      if(type==='png'||!targeting||i===0&&blob.size<=max)break;
      if(blob.size>max)high=quality-1;else low=quality+1;
    }
    return best;
  }
  function draw(image,w,h){
    return photoCanvas(image,{...framing(),bg:val('format')==='jpeg'?'#ffffff':'transparent'},w,h);
  }
  async function make(item,task,display){
    const {px,py}=dim(),img=await decode(item.file);
    let c,clean;
    try{
      task.check();
      if($('cleanup').checked){
        check(img.width*img.height<=14000000,'Signature cleanup supports up to 14 MP. Resize the source first.');
        clean=await process(img,{op:'cleanup',level:num('level')},task);
        task.check();
      }
      c=draw(clean||img,px,py);
      if(display){
        release(small);small=scaled(clean||img,1280);
        const view=scaled(c,1320);
        present(view,px+' × '+py+' px · '+size(item.file.size)+' original',bind);release(view);
      }
      const result=await compress(c,task);
      if(display){
        const label=size(item.file.size)+' → '+size(result.size);
        $('estimate').textContent=label+(result.miss?' · Outside target. Change the size or format.':'');
        $('estimate').classList.toggle('warn',result.miss);
        $('readout').textContent=px+' × '+py+' px · '+label;
        const rendered=await createImageBitmap(result.blob);
        if(!task.signal.aborted&&!before){
          const view=scaled(rendered,1320);
          present(view,$('readout').textContent,bind);release(view);
        }
        release(rendered);
      }
      return {blob:result.blob,miss:result.miss,name:stem(item.file.name)+'-resized.'+(val('format')==='jpeg'?'jpg':val('format'))};
    }finally{release(img);release(clean);release(c)}
  }
  function bind(el){
    pan(el,()=>{
      if(raf)return;
      raf=requestAnimationFrame(()=>{
        raf=0;
        if(!small)return;
        const c=$('preview'),ctx=c.getContext('2d'),out=draw(small,c.width,c.height);
        ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(out,0,0);release(out);
      });
    },schedule);
  }
  function schedule(){
    before=false;refresh();
    if(!items.length)return;
    $('estimate').textContent='Measuring…';later(render,245);
  }
  function render(){
    refresh();if(!items.length)return;
    return job('Rendering preview…',async task=>{
      const item=items[index];
      if(before){
        const img=await decode(item.file,1500);
        task.check();present(img,'Original · '+size(item.file.size));release(img);
      }else await make(item,task,true);
    },false);
  }
  function selectItem(i){index=i;before=false;bar();return render()}
  bindCrop(schedule);
  $('fields').oninput=e=>attempt(()=>{if(e.target.type==='number'&&!e.target.value)return;s.change(e.target.id);schedule()});
  on('before',()=>{before=!before;return render()});
  on('deleteItem',()=>{
    items.splice(index,1);
    if(items.length)return selectItem(Math.min(index,items.length-1));
    empty();release(small);small=null;$('estimate').textContent='';bar();
  });
  function save(){
    exportMenu('Export resized images',select('batch','Files',items.length===1?{one:'Current image'}:{all:'All '+items.length+' images · ZIP',one:'Current image'})+
      '<small>All images use the same frame and settings. Files outside the size target will be flagged before download.</small>',()=>{
      const chosen=val('batch')==='one'?[items[index]]:items;closeDialog();
      return job('Resizing…',async task=>{
        const files=[];let total=0;
        for(const [i,item] of chosen.entries()){
          task.update('Resizing '+(i+1)+' of '+chosen.length,i/chosen.length);
          const result=await make(item,task,false);files.push(result);total+=result.blob.size;
          check(total<135*1048576,'Export a smaller group under 135 MB.');
        }
        const missed=files.filter(f=>f.miss);
        if(missed.length){
          if(!await ask('Outside the target range',missed.length+' file(s) missed the target. '+missed.slice(0,4).map(f=>f.name+' · '+size(f.blob.size)).join(', ')+'. Save best available results?','Save anyway'))return;
        }
        await saveMany(files,'RDC-resized.zip',task);
      });
    });
  }
  bar();refresh();
  return {hasData:()=>items.length>0,dispose(){cancelAnimationFrame(raf);release(small);small=null;items=[]},
    reset(){restore(defaults);s.sync();schedule()},
    async add(files){
      check(files.length+items.length<=40&&[...items.map(i=>i.file),...files].reduce((s,f)=>s+f.size,0)<=120*1048576,'Keep this batch under 40 files and 120 MB.');
      const start=items.length;
      await job('Reading images…',async task=>{
        const group=[];
        for(const file of files){
          const img=await decode(file,128);task.check();
          group.push({name:file.name,thumb:await thumb(img),file});release(img);
        }
        task.check();items.push(...group);
      });
      if(items.length>start)return selectItem(start);
    },export:save};
}
