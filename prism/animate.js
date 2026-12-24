import {make} from './optics';
const get=id=>document.getElementById(id),doc=document.documentElement,reduce=matchMedia('(prefers-reduced-motion:reduce)');
const scene=get('piece'),crystal=get('crystal'),screen=get('model'),sw=get('motion'),canvas=get('waves');
let motion=!reduce.matches;
try{const pref=localStorage.getItem('rdc.motion.v1');motion=pref==='on'||(motion&&pref!=='off')}catch{}
let ready=false,model=null,visible=true,frame=0,drag=null,cancelClick=false;
let tiltX=0,tiltY=0,x=0,y=0,rotation=0,yaw=0,scroll=0,clock=0,start=0,last=0,lastField=-1000;
let width=0,height=0,scale=1,phone=false,login=document.body.classList.contains('account');
const ctx=canvas.getContext('2d',{alpha:true}),clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
const low=(navigator.deviceMemory||8)<=2||navigator.connection?.saveData;
const rng=i=>Math.abs(Math.sin(i*7257.27)*15431)%1;
const stars=Array.from({length:115},(_,i)=>[rng(i+1),rng(i+177),rng(i+334)]);
function waveField(t){
 if(!ctx||!width)return;
 const w=width,h=height;
 ctx.clearRect(0,0,w,h);
 ctx.save();
 if(login&&!phone){ctx.translate(w,0);ctx.scale(-1,1)}
 ctx.globalCompositeOperation='lighter';
 for(const [a,b,c] of stars){
  const sx=a*w+Math.cos(t*.28+c*14)*9+c*x*15,sy=b*h+Math.sin(t*.53+b*27)*12+c*y*15;
  ctx.fillStyle='rgba(140,199,255,'+(.09+.45*c*(.5+.5*Math.sin(t+c*20)))+')';
  ctx.beginPath();ctx.arc(sx,sy,.39+c*.97,0,6.29);ctx.fill();
 }
 // Each ribbon is swept through two cubic segments. A moving focus and phase
 // difference between strands expose the underlying colour through the glass.
 const u=phone?.51:.735, v=phone?(login?.26:.575):.412;
 const time=t*.5,crest=Math.sin(time)*.027-x*.013;
 const point=(a,b)=>[a*w,b*h];
 const layers=phone?17:26;
 function bundle(j,delta){
  const grad=ctx.createLinearGradient(0,0,w,0);
  const colors=j?['#385bff','#3165ff','#507bff','#3e9cff','#376dff']:['#303fff','#3545df','#136dff','#18adff','#56e6ff'];
  [0,.26,.5,.77,1].forEach((s,i)=>grad.addColorStop(s,colors[i]));
  ctx.strokeStyle=grad;
  for(let i=-4;i<=layers;i++){
   const a=i<0?.55:i/layers,f=a-.5;
   const roll=.014*Math.sin(time+.8*j+a*4.1)+delta;
   const rise=(j?.155:.045)+.024*Math.cos(time+a*3.);
   ctx.beginPath();
   if(phone){
    ctx.moveTo(...point(-.09,v+.02+f*.24+j*.08+roll));
    ctx.bezierCurveTo(...point(.17,v+.15+f*.04+rise*.2),...point(.58,v+.165-f*.18),...point(.7,v+.054+roll+f*.01+rise*.35));
    ctx.bezierCurveTo(...point(.82,v+.054+roll+f*.01+rise*.35+.75*(.054+roll+f*.01+rise*.35-.165+f*.18)),...point(.93,v-.128+f*.25),...point(1.1,v-.092+f*.29+j*.06))
   }else{
    ctx.moveTo(...point(-.07,.87+f*.23+roll-j*.12));
    ctx.bezierCurveTo(...point(.09,.62+rise+f*.12),...point(.28,.985-rise*.29-f*.24+roll),...point(.48,.716+roll+f*.05));
    ctx.bezierCurveTo(...point(.68,.716+roll+f*.05+(.716+roll+f*.05-(.985-rise*.29-f*.24+roll))*.74+crest*.12),...point(.765,.808+f*.15-j*.133),...point(1.09,.185+f*.36+roll+rise))
   }
   ctx.globalAlpha=i<0?[.023,.044,.105,.22][i+4]:(.042+.14*(.5+.5*Math.cos(a*12.+time+1.4*j))+.19*Math.pow(Math.max(0,Math.sin(a*8.+time*1.1)),6))*(j?.65:1.);
   ctx.lineWidth=i<0?[101,46,15,3][i+4]:(i===Math.floor(layers*.55)?1.9:.81);
   if(i<0||i%2===0||!low)ctx.stroke()
  }
 }
 bundle(1,0);bundle(0,0);
 // Light-skating orbit in front of the outer glow.
 const cx=w*u+x*11,cy=h*v+y*13,rad=Math.min(w*(phone?.58:.266),h*.453);
 ctx.translate(cx,cy);ctx.rotate(-.46+Math.sin(t*.37)*.067);
 for(let j=0;j<4;j++){
  const size=rad*(1+j*.035),minor=size*(.33+j*.038);
  const alpha=.5-j*.09;
  const grad=ctx.createLinearGradient(-size,0,size,0);
  grad.addColorStop(0,'#42baff');grad.addColorStop(.21,'#287fff6f');grad.addColorStop(.6,'#273be005');grad.addColorStop(1,'#559bff');
  ctx.globalAlpha=alpha;ctx.strokeStyle=grad;ctx.lineWidth=j===0?1.12:.56;ctx.beginPath();
  ctx.ellipse(0,0,size,minor,0,0,Math.PI*2);ctx.stroke();
  const angle=t*(j%2?.42:.55)+j*1.67;
  ctx.globalAlpha=.83;
  const ox=size*Math.cos(angle),oy=minor*Math.sin(angle);
  const gl=ctx.createRadialGradient(ox,oy,0,ox,oy,13);
  gl.addColorStop(0,'white');gl.addColorStop(.13,'#adf5ff');gl.addColorStop(.23,'#228effa0');gl.addColorStop(1,'#009dff00');
  ctx.fillStyle=gl;ctx.fillRect(ox-13,oy-13,26,26)
 }
 ctx.restore()
}
function fallback(){
 ready=false;model=null;scene.classList.remove('webgl');minStep=1000/25;warm()
}
function invalidate(){
 if(visible&&!document.hidden&&!frame)frame=requestAnimationFrame(render)
}
function resize(){
 const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);
 if(!w||!h)return;
 width=w;height=h;phone=window.innerWidth<=(login?860:740);
 scale=Math.min(devicePixelRatio,low?1:1.32,1800/w);
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx?.setTransform(scale,0,0,scale,0,0);
 const d=Math.round(clamp(screen.clientWidth*Math.min(1.56,devicePixelRatio),240,low?480:960));
 model?.size(d);lastField=-1000;invalidate()
}
function update(){
 doc.classList.toggle('frozen',!motion);doc.classList.toggle('forceMotion',motion&&reduce.matches);
 if(sw){sw.title=motion?'Pause motion':'Play motion';sw.setAttribute('aria-label',sw.title)}
 if(!motion){
  rotation=yaw=0;tiltX=x=tiltY=y=0;scroll=0;clock=1.4;lastField=-1000;
  for(const a of document.getAnimations?.()||[])if(a.playState==='running'&&a.effect?.getTiming().iterations===1)try{a.finish()}catch{}
 }
 invalidate()
}
let minStep=1000/(low?22:45),samples=0,stalls=0,slow=0,first=true;
function render(now){
 frame=0;if(!visible||document.hidden)return;
 if(motion&&now-last<minStep-1&&!first){invalidate();return}
 let ms=last?Math.min(90,now-last):16;
 if(ready&&motion&&samples>=22&&samples<60&&ms>=85&&++stalls>11){fallback()}
 if(first){start=now;first=false}
 if(ready&&motion&&samples<22&&ms>56)slow++;
 if(ready&&motion&&++samples===22&&slow>11){
  minStep=1000/24;model.size(Math.round(clamp(screen.clientWidth,256,470)))
 }
 last=now;
 if(motion)clock+=ms*.001;
 const follow=motion?1-Math.exp(-ms*.009):1;
 x+=(tiltX-x)*follow;y+=(tiltY-y)*follow;
 rotation+=(yaw-rotation)*(motion?1-Math.exp(-ms*(drag?.021:.006)):1);
 if(ready){
  const k=clamp((now-start)/1320,0,1),grow=motion?1-(1-k)**3:1;
  model.draw(clock,x,y,rotation,grow,scroll);
  if(!scene.classList.contains('webgl'))scene.classList.add('webgl')
 }
 if(now-lastField>1000/(low?15:27)||!motion){waveField(clock);lastField=now}
 if(motion)invalidate()
}
if(sw)sw.onclick=()=>{
 motion=!motion;
 try{localStorage.setItem('rdc.motion.v1',motion?'on':'off')}catch{}
 update()
};
reduce.addEventListener('change',e=>{motion=!e.matches;update()});
// Low-power turntable captured from the model at 15 degree intervals.
const poster=crystal.querySelector('img'),initial=poster.src;
const turnPaths=Array.from({length:24},(_,i)=>'prism/angle'+i+'.webp');
let timer,index=0,cache=[];
function warm(){
 if(!cache.length&&!navigator.connection?.saveData)cache=turnPaths.map(src=>{const im=new Image();im.src=src;return im})
}
function stop(){clearInterval(timer)}
function setAngle(a){index=(a%24+24)%24;poster.src=index===0?initial:turnPaths[index]}
function spin(dir=1){
 if(!ready){
  stop();warm();
  if(!motion)return setAngle(index+dir*2);
  let ticks=0;timer=setInterval(()=>{if(!motion||document.hidden||!visible){stop();return}setAngle(index+dir);if(++ticks===24)stop()},44);
  return;
 }

 if(!motion){yaw+=dir*Math.PI*.31;invalidate();return}
 yaw+=dir*Math.PI*2;invalidate();
}
crystal.onclick=e=>{if(e.detail&&cancelClick){cancelClick=false;return}spin()};
crystal.onkeydown=e=>{
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
 e.preventDefault();
 const dir=e.key==='ArrowRight'?1:-1;
 if(ready){yaw+=dir*.48;invalidate()}else spin(dir)
};
crystal.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 stop();if(!ready)warm();cancelClick=false;drag=[e.clientX,yaw,e.pointerId,index];crystal.setPointerCapture(e.pointerId)
};
crystal.onpointermove=e=>{
 if(!drag||drag[2]!==e.pointerId)return;
 const dx=e.clientX-drag[0];
 if(Math.abs(dx)>6)cancelClick=true;
 if(!cancelClick)return;
 if(ready){yaw=drag[1]+dx*.012;invalidate()}
 else setAngle(drag[3]+Math.round(dx/22))
};
crystal.onlostpointercapture=()=>{drag=null};
document.addEventListener('pointermove',e=>{
 if(!motion||!visible||e.pointerType!=='mouse')return;
 tiltX=clamp((e.clientX/innerWidth-.5)*2,-1,1);tiltY=clamp((e.clientY/innerHeight-.5)*2,-1,1)
},{passive:true});
document.addEventListener('pointerleave',()=>{tiltX=tiltY=0});
addEventListener('scroll',()=>{if(!login&&motion)scroll=clamp(scrollY/innerHeight,0,1)},{passive:true});
if(typeof IntersectionObserver!=='undefined')new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;invalidate()}).observe(canvas);
document.addEventListener('visibilitychange',invalidate);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
screen.addEventListener('webglcontextlost',fallback);
update();resize();
if(!low)try{model=make(screen);ready=!!model;if(ready)resize()}catch{fallback()}

if(!ready)minStep=1000/25;
