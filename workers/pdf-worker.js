import '../libraries/pdf-lib.min.js';
const {PDFDocument,PDFName,PDFHexString,PDFOperator,StandardFonts,degrees,rgb} = globalThis.PDFLib;
const pt=mm=>mm*72/25.4;
function searchable(page,lines,font){
  const {width,height}=page.getSize();
  for(const line of lines){
    const text=line.text.trim();
    if(!text)continue;
    const x=line.x*width,y=(1-line.y-line.h)*height;
    const size=Math.max(1,Math.min(line.h*height,line.w*width/(.56*text.length)));
    const properties=page.doc.context.obj({ActualText:PDFHexString.fromText(text)});
    page.pushOperators(PDFOperator.of('BDC',[PDFName.of('Span'),properties]));
    page.drawText(text.replace(/[^ -~]/g,'?'),{font,size,x,y,opacity:0});
    page.pushOperators(PDFOperator.of('EMC'));
  }
}
async function raster(doc,pages){
  const font=pages.some(p=>p.lines?.length)?await doc.embedFont(StandardFonts.Helvetica):null;
  for(const [i,spec] of pages.entries()){
    const page=doc.addPage([pt(spec.w),pt(spec.h)]);
    for(const entry of spec.images){
      const data=await entry.blob.arrayBuffer();
      const embedded=entry.blob.type==='image/png'?await doc.embedPng(data):await doc.embedJpg(data);
      for(const [left,top,w,h] of entry.boxes){
        const box={x:pt(left),y:pt(spec.h-top-h),width:pt(w),height:pt(h)};
        page.drawImage(embedded,box);
        if(spec.guides)page.drawRectangle({...box,x:box.x-.18,y:box.y-.18,width:box.width+.36,height:box.height+.36,borderWidth:.3,borderColor:rgb(.38,.44,.5)});
      }
    }
    if(spec.lines)searchable(page,spec.lines,font);
    postMessage({progress:['Writing page '+(i+1)+' of '+pages.length,(i+1)/pages.length]});
  }
}
async function assemble(out,data){
  const inputs=new Map();
  for(const [i,entry] of data.order.entries()){
    if(entry.page){await raster(out,[entry.page]);continue}
    if(!inputs.has(entry.source))inputs.set(entry.source,await PDFDocument.load(await data.files[entry.source].arrayBuffer()));
    const src=inputs.get(entry.source);
    if(entry.frame){
      const p=src.getPage(entry.index),box=p.getCropBox();
      const {x,y,width:w,height:h}=box;
      const angle=(p.getRotation().angle+entry.rotation+360)%360;
      const [pw,ph,margin]=entry.frame.map(pt);
      const page=out.addPage([pw,ph]);
      if(p.node.Contents()){
        const embedded=await out.embedPage(p,{left:x,bottom:y,right:x+w,top:y+h});
        const sw=angle%180?h:w,sh=angle%180?w:h;
        const factor=Math.min((pw-2*margin)/sw,(ph-2*margin)/sh);
        const left=(pw-sw*factor)/2,bottom=(ph-sh*factor)/2;
        const dx=angle===180||angle===270?sw*factor:0;
        const dy=angle===90||angle===180?sh*factor:0;
        page.drawPage(embedded,{x:left+dx,y:bottom+dy,xScale:factor,yScale:factor,rotate:degrees(-angle)});
      }
    }else{
      const [p]=await out.copyPages(src,[entry.index]);
      p.setRotation(degrees((p.getRotation().angle+entry.rotation)%360));
      out.addPage(p);
    }
    postMessage({progress:['Copying page '+(i+1)+' of '+data.order.length,(i+1)/data.order.length]});
  }
}
self.onmessage=async({data})=>{
  try{
    const doc=await PDFDocument.create();
    if(data.op==='raster')await raster(doc,data.pages);else await assemble(doc,data);
    if(!doc.getPageCount())throw new Error('Select a page first.');
    const bytes=await doc.save({useObjectStreams:true});
    postMessage({result:new Blob([bytes],{type:'application/pdf'})});
  }catch(e){postMessage({error:'PDF export failed. '+e.message})}
};
