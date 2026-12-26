'use strict';
(()=>{
const $=id=>document.getElementById(id),film=$('film'),movie=$('movie'),art=$('art'),root=document.documentElement;
const q=sel=>film.querySelector(sel),product=q('.product'),camera=q('.camera'),stage=q('.cinema');
const label=$('sceneName'),firstLine=$('lineA'),secondLine=$('lineB'),copy=$('script'),primary=q('.explore');
const lines=[q('.locator'),firstLine,secondLine,copy,primary],top=q('.film-top');
const teal=q('.tide-light'),ruby=q('.ruby'),flare=q('.light-pass'),haze=q('.smoke canvas');
const foil=$('foil'),ctx=foil.getContext('2d',{alpha:true});
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width:740px) and (orientation:portrait), (min-height:900px) and (max-aspect-ratio:4/5)');
const chapters=[
 ['Document printing','From file','to print.','Choose document printing online and collect your order at our Sandelerbil counter.'],
 ['Your request','Send your','file.','Sign in with your email code, add the print details and attach your document.'],
 ['The review','We check','the details.','Our team checks your file and confirms the size, number of copies and price with you.'],
 ['At the centre','We print','your order.','We print each page and check the finished copies before you collect them.'],
 ['Collection','Ready for','pickup.','Check My Requests for updates. Bring your request number to our Sandelerbil counter.']
];
const key='rdc.studio.v1',duration=27;
const source=file=>typeof demoFiles!=='undefined'?demoFiles[file]:file;
const min=Math.min,max=Math.max,abs=Math.abs,pi=Math.PI,sin=Math.sin,cos=Math.cos;
const clamp=(t,a=0,b=1)=>min(b,max(a,t)),ease=t=>t*t*(3-2*t),segment=(v,a,b)=>ease(clamp((v-a)/(b-a)));
const out=t=>1-Math.pow(1-clamp(t),3);
let t=0,target=0,previous=0,raf=0,chapter=-2,mark=-1,travel=1,entryY=0,manual=0,hold=false;
let lastSeek=0,presented=-1,touching=false,lastDraw=-1,paused=false,leaving=false,done=false;
let width=1,height=1,cameraSize=1,small=false,px=0,py=0,mx=0,my=0,original=null;
let realMovie=false,failed=false,prepared=false,posters=[],canRender=false,sessionAllowed=!location.hash;
try{sessionAllowed=sessionAllowed&&!sessionStorage.getItem(key)&&localStorage.getItem('rdc.motion.v1')!=='off'}catch{}
let seed=1609;
function random(){seed=seed*16807%2147483647;return(seed-1)/2147483646}
const flecks=Array.from({length:125},(_,i)=>({a:random()*pi*2,x:random(),y:random(),z:random(),f:random()*1.7+.54,s:random()+.2}));
const slips=[[.5,.18,25,1.4],[.9,.29,14,.54],[.48,.76,20,.35],[.625,.91,14,1.2],[.95,.71,31,.6],[.76,.1,12,1.7],[.25,.92,17,.22],[.04,.23,10,.6],[.56,.48,11,-1.4],[.84,.83,8,1.3],[.43,.28,12,.28],[.986,.45,18,.9]];
function texture(){
 if(prepared)return;prepared=true;
 const g=haze.getContext('2d');if(!g)return;
 // Soft, anisotropic smoke built once. Only the finished layer drifts.
 const w=156,h=100,c=document.createElement('canvas');c.width=w;c.height=h;
 const brush=c.getContext('2d'),img=brush.createImageData(w,h),n=new Float32Array(256*256);
 for(let i=0;i<n.length;i++)n[i]=random();
 function noise(x,y){
   const u=Math.floor(x),v=Math.floor(y),f=ease(x-u),k=ease(y-v),o=(u&255)+(v&255)*256;
   return (1-k)*(n[o]*(1-f)+n[o+1]*f)+k*(n[o+256]*(1-f)+n[o+257]*f)
 }
 for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j+=4){
   const a=x/25+15,b=y/30+29,c=noise(a,b),d=noise(a+8,b-9);
   let p=a+c*2.16,q=b+d*1.54;
   let v=noise(p,q)*.53+noise(p*2,q*2)*.28+noise(p*4,q*4)*.13+noise(a*8,b*5)*.06;
   img.data[j]=img.data[j+1]=img.data[j+2]=v*370-57;img.data[j+3]=255
 }
 brush.putImageData(img,0,0);g.imageSmoothingQuality='high';g.drawImage(c,0,0,haze.width,haze.height)
}
function resize(){
 if(!film.open)return;
 width=stage.clientWidth;height=stage.clientHeight;small=mobile.matches;cameraSize=max(1,camera.offsetWidth);
 const scale=min(1.42,devicePixelRatio||1,1600/max(width,height));
 foil.width=Math.round(width*scale);foil.height=Math.round(height*scale);
 if(ctx)ctx.setTransform(scale,0,0,scale,0,0);
 travel=max(1,film.scrollHeight-film.clientHeight);
 entryY=t/duration*travel;film.scrollTop=entryY;
 lastDraw=-1
}
function particles(time,pulse,blue,red){
 if(!ctx)return;
 const w=width,h=height,unit=min(w,h)/760;
 const light=blue>.4?'153,246,255':red>.45?'255,176,144':'255,214,135';
 ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='lighter';
 const mid=small?.52:.72,fy=small?.29:.52;
 const scale=small?min(w*1.25,h*.64):min(h,w*.69);
 for(let i=0;i<flecks.length;i++){
  const b=flecks[i],phase=b.a+time*b.s*.28;
  let x=((b.x+time*(b.z+.1)*.009+1)%1)*w+sin(phase)*16;
  let y=((b.y+2-time*(b.z+.5)*.017)%1)*h+cos(phase*1.8)*20;
  x+=(x-w*mid)*pulse*.46*b.z+px*12*b.z;y+=(y-h*fy)*pulse*.46*b.z+py*9*b.z;
  const r=(.54+b.z*1.56)*unit*b.f;
  const strength=.37+.34*(.5+.5*sin(phase*4.1));
  ctx.globalAlpha=strength*((small?y>h*.52:x<w*.46)?.29:1);
  if(i%8===3){
   const s=r*(i%3===0?7:4);const a=ctx.createRadialGradient(x,y,0,x,y,s);
   a.addColorStop(0,'rgba('+light+',.33)');a.addColorStop(.25,'rgba('+light+',.16)');a.addColorStop(1,'rgba('+light+',0)');
   ctx.fillStyle=a;ctx.fillRect(x-s,y-s,s*2,s*2)
  }else{
   ctx.fillStyle='rgba('+light+',.85)';ctx.beginPath();
   ctx.ellipse(x,y,max(.52,r*(.82+pulse*2.55)),max(.42,r*.46),Math.atan2(y-h*fy,x-w*mid)+.24,0,pi*2);ctx.fill()
  }
 }
 ctx.restore();
 // Each accent is a folded strip with separate highlights on its two faces.
 for(let i=0;i<slips.length;i++){
   const [u,v,size,offset]=slips[i],f=offset+time*(.38+.06*i),drift=.045*cos(f*1.3);
   const x0=small?.51+(u-.72)*1.78:u,y0=small?.295+(v-.5)*.445:v;
   const x=w*x0+sin(f)*scale*.046+(x0-mid)*pulse*scale*.33+px*12;
   const y=h*y0+drift*scale+(y0-fy)*pulse*scale*.22+py*12;
   let amount=clamp((Math.hypot(x-w*mid,y-h*fy)/scale-.233)*10);
   if(small&&y>h*.53||!small&&x<w*.44&&y>.2*h&&y<h*.82)amount*=.12;
   if(amount<.08)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(time*.33+offset*3+sin(f*2.1)*.7);
   const sz=size*unit*(.68+.35*abs(cos(f*.61)))*(1+pulse*.52);
   ctx.scale(sz,sz*(.16+.84*abs(sin(f*1.4))));
   ctx.globalAlpha=amount*.86;
   const g=ctx.createLinearGradient(-.82,-.6,1,.63);
   const dye=blue>.45?'#1e8ba7':red>.4?'#ac1830':'#c8661c';
   g.addColorStop(0,'#221720');g.addColorStop(.34,dye);g.addColorStop(.49,'rgb('+light+')');
   g.addColorStop(.53,'#fff9e8');g.addColorStop(.57,dye);g.addColorStop(1,'#321324');
   ctx.beginPath();ctx.moveTo(-.88,-.46);ctx.bezierCurveTo(-.18,.01,.46,-.63,.98,-.32);ctx.lineTo(.84,.41);ctx.quadraticCurveTo(.16,.65,-.75,.21);ctx.closePath();
   ctx.fillStyle=g;ctx.fill();ctx.restore()
 }
}
function paint(time,dt=17){
 if(time===lastDraw&&abs(mx-px)<.001&&abs(my-py)<.001)return;
 lastDraw=time;
 px+=(mx-px)*(1-Math.exp(-dt*.006));py+=(my-py)*(1-Math.exp(-dt*.006));
 const k=time<2?-1:min(4,Math.floor((time-2)/5)),idx=k<0?5:k;
 const phase=k<0?time:time-2-5*k;
 const arrival=k<0?0:1-segment(phase,0,.79),departure=k===4?0:segment(phase,k<0?1.34:4.28,k<0?2:5);
 const pulse=arrival+departure;
 if(mark!==idx){
   mark=idx;art.src=posters[idx].src;
 }
 if(chapter!==k){
   chapter=k;
   const row=chapters[max(0,k)];
   [label,firstLine,secondLine,copy].forEach((node,i)=>node.textContent=row[i]);
   primary.querySelector('span').textContent=k===4?'Track my request':'Explore services';
   primary.href=k===4?(root.hasAttribute('data-tour')?'https://rajibdigital.cyou/login.html':'login.html'):'#services';
   primary.classList.toggle('track',k===4)
 }
 const blue=segment(time,11.03,12.56)*(1-segment(time,16.34,17.57));
 const red=segment(time,16.14,17.68)*(1-segment(time,21.27,22.79));
 teal.style.opacity=blue;ruby.style.opacity=red;
 haze.style.transform='translate3d('+(sin(time*.21)*6+px*1.95)+'%,'+(cos(time*.15)*5+py*1.25)+'%,0) scale('+(1.05+.022*sin(time)+pulse*.085)+')';
 const entrance=k<0?out(time/.69):1;
 let dx=px*1.28+sin(time*.94)*.66,dy=py*1.1+cos(time*1.13)*.85;
 if(k<0){dx+=(small?-.025:-.22)*width*100/cameraSize;dy+=(small?.20:-.02)*height*100/cameraSize}
 const zoom=k<0?1.05+.75*(1-entrance)+.58*departure:1+.025*sin(phase*.8)+departure*.58-arrival*.23;
 product.style.opacity=k<0?(.38+.62*entrance)*(1-departure):1-pulse;
 product.style.transform='translate3d('+(dx+(arrival-departure)*14)+'%,'+dy+'%,0) rotate('+(sin(time*.68)*.86+(arrival-departure)*9)+'deg) scale('+zoom+')';
 flare.style.opacity=pulse*.43;
 flare.style.setProperty('--light',blue>.5?'#6edce8':red>.5?'#ff7985':'#ff9d3c');
 for(let j=0;j<lines.length;j++){
   const begin=k<0?0:out((phase-j*.081)/.91);
   const end=k===4?0:segment(phase,4.25+j*.04,4.88);
   const d=1-begin;
   lines[j].style.opacity=begin*(1-end);
   lines[j].style.transform='translate3d('+(d*13-end*24)+'px,'+(d*(j===4?10:30)-end*19)+'px,0) rotateX('+(-d*19+end*9)+'deg)';
 }
 primary.style.pointerEvents=k<0||phase<.39?'none':'auto';
 primary.tabIndex=k<0?-1:0;
 particles(time,pulse,blue,red)
}
function request(){if(!raf&&film.open&&!leaving&&!document.hidden)raf=requestAnimationFrame(animate)}
function seek(){
 if(failed||movie.readyState<1||movie.seeking)return;
 try{movie.currentTime=clamp(t,0,26.96)}catch{}
}
function resume(){
 if(!film.open||leaving||failed||paused||hold||document.hidden)return;
 if(movie.readyState>0&&abs(movie.currentTime-t)>.18)seek();
 movie.play().catch(e=>{if(e.name==='NotAllowedError'){failed=true;product.classList.remove('live')}})
}
function animate(now){
 raf=0;if(!film.open||leaving||document.hidden)return;
 const dt=previous?clamp(now-previous,1,85):16;previous=now;
 if(hold){
   t+=(target-t)*(1-Math.exp(-dt/91));
   if(abs(t-target)<.009)t=target;
   if(now-lastSeek>52&&abs(movie.currentTime-t)>.061){seek();lastSeek=now}
   if(!touching&&now-manual>1150&&abs(t-target)<.03){
      hold=false;manual=0;if(!paused)resume()
   }
 }else if(!paused){
   if(realMovie&&!movie.paused&&movie.readyState>=3&&!movie.seeking&&abs(t-movie.currentTime)<.5){
     t=movie.currentTime;
   }else{
     t+=dt*.001;
     if(!failed&&movie.readyState>=2&&!movie.seeking&&abs(movie.currentTime-t)>.4&&now-lastSeek>580){lastSeek=now;seek()}
   }
   target=t;
   if(abs(film.scrollTop-t/duration*travel)>1){
     film.scrollTop=t/duration*travel;entryY=film.scrollTop
   }
 }
 if(t>=26.96||(movie.ended&&realMovie&&!hold&&t>26.5)){leave('home');return}
 // A seek changes currentTime before its frame is visible. Keep the current
 // artwork until the replacement frame is decoded, especially on rapid swipes.
 if(!movie.seeking&&movie.readyState>=2)presented=movie.currentTime;
 const frameChapter=presented<2?-1:Math.min(4,Math.floor((presented-2)/5));
 const live=!failed&&realMovie&&abs(presented-t)<1.15&&frameChapter===(t<2?-1:Math.floor((t-2)/5));
 if(live!==canRender){product.classList.toggle('live',live);canRender=live}
 paint(t,dt);
 if(!paused||hold||abs(px-mx)>.002||abs(py-my)>.002)request()
}
function moveTo(next,updatePosition=true){
 if(leaving||!film.open)return;
 if(!hold)movie.pause();
 hold=true;manual=performance.now();target=clamp(next,0,duration);
 if(updatePosition){film.scrollTop=travel*target/duration;entryY=film.scrollTop}
 request()
}
function enter(trigger=null){
 if(film.open||!film.showModal)return;
 if(quiet.matches||root.classList.contains('frozen')){$('steps').scrollIntoView({behavior:'instant'});return}
 original=trigger;leaving=false;done=false;t=target=previous=0;presented=-1;lastDraw=-1;chapter=-2;mark=-1;
 paused=hold=failed=canRender=realMovie=touching=false;product.classList.remove('live');
 film.showModal();root.classList.add('in-film');document.dispatchEvent(new Event('rdc-film'));
 resize();texture();
 if(!posters.length)posters=Array.from({length:6},(_,i)=>{const im=new Image();im.src=source('alloy/scene'+i+'.webp');return im});
 paint(0);
 const lite=small||['2g','3g','slow-2g'].includes(navigator.connection?.effectiveType);
 if(!navigator.connection?.saveData&&movie.canPlayType('video/mp4')){
    movie.muted=true;movie.src=source(lite?'alloy/lumen-s.mp4':'alloy/lumen.mp4');resume();
 }else failed=true;
 request()
}
function leave(where){
 if(!film.open||leaving)return;
 leaving=true;paused=true;movie.pause();cancelAnimationFrame(raf);raf=0;
 try{sessionStorage.setItem(key,'1')}catch{}
 const dest=where==='services'?$('services'):where==='return'&&original?original:$('home');
 root.classList.add('revealing');
 if(dest!==original)dest.scrollIntoView({behavior:'instant'});
 document.dispatchEvent(new CustomEvent('rdc-reveal',{detail:where}));
 const finish=()=>{
   if(done)return;done=true;
   film.close();root.classList.remove('revealing','in-film');
   movie.removeAttribute('src');movie.load();film.style.opacity='';
   if(dest!==original)dest.scrollIntoView({behavior:'instant'});
   if(where==='return'&&original)original.focus({preventScroll:true});
   document.dispatchEvent(new Event('rdc-film'))
 };
 if(quiet.matches||!film.animate){finish();return}
 const effect=film.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.055) translateY(-2%)'}],{duration:715,easing:'cubic-bezier(.36,0,.18,1)'});
 effect.finished.then(finish,finish)
}
movie.addEventListener('playing',()=>{realMovie=true;request()});
movie.addEventListener('loadeddata',()=>{realMovie=true;if(abs(t-movie.currentTime)>.16)seek();request()});
movie.addEventListener('error',()=>{if(!film.open||leaving)return;failed=true;canRender=false;product.classList.remove('live')});
movie.addEventListener('seeked',()=>{presented=movie.currentTime;request()});
film.addEventListener('scroll',()=>{
 if(!film.open||leaving||abs(entryY-film.scrollTop)<1.6)return;
 entryY=film.scrollTop;moveTo(film.scrollTop/travel*duration,false)
},{passive:true});
film.addEventListener('touchstart',()=>{touching=true;moveTo(t,false)},{passive:true});
function release(){touching=false;manual=performance.now();request()}
film.addEventListener('touchend',release,{passive:true});film.addEventListener('touchcancel',release,{passive:true});
film.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!film.open)return;
 mx=clamp(e.clientX/width*2-1,-1,1);my=clamp(e.clientY/height*2-1,-1,1);request()
},{passive:true});
film.addEventListener('cancel',e=>{e.preventDefault();leave(original?'return':'home')});
film.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();const n=clamp(chapter+(e.key==='ArrowRight'?1:-1),0,4);moveTo(3.13+5*n)
 }
 if(e.key==='p'||e.key==='P'){
   e.preventDefault();paused=!paused;if(paused)movie.pause();else{resume();request()}
 }
 if(e.key==='End'){e.preventDefault();leave('home')}
});
film.addEventListener('click',e=>{
 const link=e.target.closest('[data-out]');
 if(link&&!link.classList.contains('track')){
    e.preventDefault();leave(link===primary?'services':original&&link.id==='skipFilm'?'return':link.dataset.out)
 }
});
$('returnStory')?.addEventListener('click',e=>{e.preventDefault();enter(e.currentTarget)});
document.addEventListener('visibilitychange',()=>{
 if(!film.open||leaving)return;
 if(document.hidden){movie.pause();cancelAnimationFrame(raf);raf=0}
 else{previous=0;resume();request()}
});
addEventListener('resize',()=>{if(film.open&&!leaving){resize();request()}});
quiet.addEventListener('change',()=>{if(film.open&&quiet.matches)leave('home')});
if((sessionAllowed||location.hash==='#intro')&&!quiet.matches)enter()
})();
