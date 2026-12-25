// All coordinates passed across the worker boundary are normalized to the image.
function detect({data,width:w,height:h}){
  const background=[];
  for(const y of [1,h-2])for(const x of [1,w-2]){
    const i=(w*y+x)*4;
    background.push([data[i],data[i+1],data[i+2]]);
  }
  const mask=new Uint8Array(w*h);
  for(let i=0;i<mask.length;i++){
    const j=4*i;
    let distance=0;
    for(const pixel of background)distance+=Math.min(90,Math.abs(data[j]-pixel[0])+Math.abs(data[j+1]-pixel[1])+Math.abs(data[j+2]-pixel[2]));
    mask[i]=distance>210?1:0;
  }
  // Close small gaps, then follow the largest connected foreground region.
  const closed=new Uint8Array(mask.length);
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const i=y*w+x;
    closed[i]=mask[i]|mask[i-1]|mask[i+1]|mask[i-w]|mask[i+w];
  }
  const queue=new Int32Array(w*h);
  let largest=0,points=[];
  for(let i=0;i<closed.length;i++){
    if(!closed[i])continue;
    let end=1;queue[0]=i;closed[i]=0;
    for(let k=0;k<end;k++){
      const j=queue[k];
      for(const n of [j-1,j+1,j-w,j+w])if(closed[n]){queue[end++]=n;closed[n]=0}
    }
    if(end<=largest)continue;
    largest=end;
    const lo=new Int32Array(h).fill(w),hi=new Int32Array(h).fill(-1);
    for(let k=0;k<end;k++){
      const x=queue[k]%w,y=Math.floor(queue[k]/w);
      lo[y]=Math.min(lo[y],x);hi[y]=Math.max(hi[y],x);
    }
    points=[];
    for(let y=0;y<h;y++)if(hi[y]>=0)points.push([lo[y],y],[hi[y],y]);
  }
  if(largest<w*h*.12||largest>w*h*.955)return null;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function chain(points){
    const result=[];
    for(const p of points){
      while(result.length>1&&cross(result.at(-2),result.at(-1),p)<=0)result.pop();
      result.push(p);
    }
    result.pop();return result;
  }
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const hull=chain(points).concat(chain(points.reverse()));
  while(hull.length>4){
    const areas=hull.map((p,i)=>Math.abs(cross(hull.at(i-1),p,hull[(i+1)%hull.length])));
    hull.splice(areas.indexOf(Math.min(...areas)),1);
  }
  if(hull.length!==4)return null;
  const sum=hull.map(([x,y])=>x/w+y/h);
  const start=sum.indexOf(Math.min(...sum));
  const quad=hull.map((_,i)=>hull[(i+start)%4]);
  const area=(cross(quad[0],quad[1],quad[2])+cross(quad[0],quad[2],quad[3]))/2;
  if(area<w*h*.16||area>w*h*.975||largest/area<.48)return null;
  return quad.map(([x,y])=>[x/(w-1),y/(h-1)]);
}
function warp(source,quad,w,h){
  const sw=source.width,sh=source.height,raw=source.data;
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad.map(([x,y])=>[x*(sw-1),y*(sh-1)]);
  const a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3;
  const det=a*e-b*d;
  if(Math.abs(det)<.01)throw new Error('Separate the four corners.');
  const g=(c*e-b*f)/det,k=(a*f-c*d)/det;
  const result=new ImageData(w,h);
  for(let y=0;y<h;y++){
    const v=y/(h-1);
    for(let x=0;x<w;x++){
      const u=x/(w-1),den=1+g*u+k*v;
      const sx=Math.min(sw-1,Math.max(0,(x0+(x1-x0+g*x1)*u+(x3-x0+k*x3)*v)/den));
      const sy=Math.min(sh-1,Math.max(0,(y0+(y1-y0+g*y1)*u+(y3-y0+k*y3)*v)/den));
      const ix=Math.min(sw-2,Math.floor(sx)),iy=Math.min(sh-2,Math.floor(sy)),tx=sx-ix,ty=sy-iy;
      const i=4*(iy*sw+ix),o=4*(y*w+x),j=i+sw*4;
      for(let ch=0;ch<4;ch++)result.data[o+ch]=(1-ty)*((1-tx)*raw[i+ch]+tx*raw[i+4+ch])+ty*((1-tx)*raw[j+ch]+tx*raw[j+4+ch]);
    }
    if(y%128===0)postMessage({progress:['Straightening edges…',y/h]});
  }
  return result;
}
function enhance(image,settings){
  const {mode,light,contrast,clarity,shadow,threshold}=settings;
  const {data,width:w,height:h}=image;
  const gray=new Uint8Array(w*h);
  for(let i=0;i<gray.length;i++)gray[i]=Math.round(.299*data[4*i]+.587*data[4*i+1]+.114*data[4*i+2]);
  const radius=Math.max(6,Math.round(Math.min(w,h)/35));
  const sums=new Int32Array(w);
  const add=(y,sign)=>{if(y>=0&&y<h)for(let x=0;x<w;x++)sums[x]+=sign*gray[y*w+x]};
  for(let y=0;y<radius;y++)add(y,1);
  for(let y=0;y<h;y++){
    add(y+radius,1);add(y-radius-1,-1);
    const ny=Math.min(h,y+radius+1)-Math.max(0,y-radius);
    let sum=0;
    for(let i=0;i<radius&&i<w;i++)sum+=sums[i];
    for(let x=0;x<w;x++){
      if(x+radius<w)sum+=sums[x+radius];
      if(x>radius)sum-=sums[x-radius-1];
      const mean=sum/(ny*(Math.min(w,x+radius+1)-Math.max(0,x-radius)));
      const i=y*w+x,l=gray[i];
      const detail=(x&&x<w-1&&y&&y<h-1)?l-(gray[i-1]+gray[i+1]+gray[i-w]+gray[i+w])/4:0;
      for(let ch=0;ch<3;ch++){
        let t=mode==='color'?data[i*4+ch]:l;
        if(shadow&&mode!=='bw')t=t*245/Math.max(50,mean);
        t=(t-128)*(1+contrast/100)+128+light+detail*clarity/40;
        data[i*4+ch]=mode==='bw'?(t<mean-threshold?0:255):t;
      }
    }
  }
  return image;
}
// Local linear guided filter. Refine a low-resolution matte against actual
// luminance discontinuities without synthesizing or repainting the portrait.
function refine(src,mask){
  const w=src.width,h=src.height,n=w*h;
  const radius=Math.max(2,Math.round(Math.max(w,h)/110));
  const y=new Float32Array(n),a=new Float32Array(n),b=new Float32Array(n);
  const alpha=new Float32Array(n),scratch=new Float32Array(n),sums=new Float64Array(w);
  for(let i=0;i<n;i++){
    y[i]=(src.data[4*i]*.299+src.data[4*i+1]*.587+src.data[4*i+2]*.114)/255;
    alpha[i]=mask.data[i*4+3]/255;
    a[i]=y[i]*alpha[i];b[i]=y[i]*y[i];
  }
  function mean(arr){
    sums.fill(0);
    for(let j=0;j<h;j++){
      let total=0;
      for(let x=0;x<w;x++){
        if(x===0)for(let k=0;k<Math.min(radius,w);k++)total+=arr[j*w+k];
        if(x+radius<w)total+=arr[j*w+x+radius];
        if(x>radius)total-=arr[j*w+x-radius-1];
        scratch[j*w+x]=total/(Math.min(w,x+radius+1)-Math.max(0,x-radius));
      }
    }
    for(let j=0;j<Math.min(radius,h);j++)for(let x=0;x<w;x++)sums[x]+=scratch[j*w+x];
    for(let j=0;j<h;j++){
      const count=Math.min(h,j+radius+1)-Math.max(0,j-radius);
      for(let x=0;x<w;x++){
        if(j+radius<h)sums[x]+=scratch[(j+radius)*w+x];
        if(j>radius)sums[x]-=scratch[(j-radius-1)*w+x];
        arr[j*w+x]=sums[x]/count;
      }
    }
  }
  mean(y);mean(alpha);mean(a);mean(b);
  for(let i=0;i<n;i++){
    a[i]=(a[i]-y[i]*alpha[i])/(b[i]-y[i]*y[i]+.003);
    b[i]=alpha[i]-a[i]*y[i];
  }
  mean(a);mean(b);
  for(let i=0;i<n;i++){
    const lum=(src.data[4*i]*.299+src.data[4*i+1]*.587+src.data[4*i+2]*.114)/255;
    mask.data[4*i+3]=255*(1.16*(lum*a[i]+b[i])-.08);
  }
  return mask;
}
async function work(data){
  let src=data.pixels;
  if(data.bitmap){
    const image=data.bitmap;
    const ctx=new OffscreenCanvas(image.width,image.height).getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='white';ctx.fillRect(0,0,image.width,image.height);ctx.drawImage(image,0,0);
    src=ctx.getImageData(0,0,image.width,image.height);image.close();
  }
  if(data.op==='detect')return detect(src);
  if(data.op==='refine')return refine(src,data.mask);
  if(data.op==='cleanup'){
    // Remove only near-white, neutral paper. Dark and coloured ink is retained.
    const pixels=src.data;
    for(let i=0;i<pixels.length;i+=4){
      const low=Math.min(pixels[i],pixels[i+1],pixels[i+2]);
      if(low>=data.level && Math.max(pixels[i],pixels[i+1],pixels[i+2])-low<24)pixels[i+3]=0;
    }
    return src;
  }
  const out=warp(src,data.quad,data.w,data.h);
  return data.settings?enhance(out,data.settings):out;
}
self.onmessage=async event=>{
  try{
    const result=await work(event.data);
    postMessage({result},result?.data?[result.data.buffer]:[]);
  }catch(e){postMessage({error:e.message})}
};
