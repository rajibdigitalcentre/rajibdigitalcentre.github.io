'use strict';
(()=>{
 const $=id=>document.getElementById(id),root=document.documentElement,body=document.body;
 const el=$('piece'),metal=$('crystal'),poster=$('poster'),canvas=$('model'),toggle=$('motion');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)'),lite=!!navigator.connection?.saveData||(navigator.deviceMemory||8)<=3;
 const {min,max,abs,sin,PI}=Math,clamp=(x,l,h)=>min(max(x,l),h),ease=x=>x*x*(3-2*x);
 const names=['Knot','Infinity','Wave'],profile='rdc.motion.v1',curve='cubic-bezier(.16,.79,.19,1)';
 let motion=!reduce.matches,index=0,time=0,last=0,frame=0,ready=null,visible=true,pending=false;
 let aimX=0,aimY=0,x=0,y=0,anchor=0,start=0,rot=0,target=0,depth=0,goal=0,dragged=false,pid=null;
 let leap=0,direction=1,changed=false,travel=640,shown=-1,touched=0,speed=0,oldX=0;
 let resolution=1,slow=0,stable=0,started=false;
 try{if(localStorage.getItem(profile)==='off')motion=false}catch{}
 const blocked=()=>root.classList.contains('in-film');
 const schedule=()=>{if(!blocked()&&!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)};
 function setMotion(save){
   root.classList.toggle('frozen',!motion);
   toggle.title=motion?'Pause motion':'Enable motion';toggle.setAttribute('aria-label',toggle.title);
   if(save)try{localStorage.setItem(profile,motion?'on':'off')}catch{}
   if(!motion){
     aimX=aimY=x=y=goal=depth=leap=speed=0;rot=target;el.parentElement.style.removeProperty('--depth');
     metal.style.rotate='';metal.style.translate='';
     for(const a of document.getAnimations())if(a.effect?.target?.closest('main,footer')&&a.playState==='running'&&Number.isFinite(a.effect.getComputedTiming().endTime))a.finish()
   }
   last=0;scroll();schedule();document.dispatchEvent(new Event('rdc-motion'));
 }
 function show(i){
   index=(i+3)%3;poster.src='alloy/form'+index+'.webp';
   $('sculptName').textContent=names[index]+', '+(index+1)+' of 3';
   shown=-1
 }
 function change(n){
   if(!motion){show(index+n);rot=target=0;schedule();return}
   if(leap>0)return;
   direction=n;leap=1;changed=false;speed=0;schedule()
 }
 function measure(){
   travel=el.parentElement.offsetTop+el.offsetTop+el.offsetHeight;
   if(!ready)return;
   const cap=lite?560:innerWidth<760?836:1060;
   ready.resize(Math.ceil(min(cap,(metal.offsetWidth||380)*min(1.75,devicePixelRatio+.34))*resolution));
   schedule()
 }
 const still=()=>{ready=null;metal.classList.remove('gl');poster.src='alloy/form'+index+'.webp';shown=-1;schedule()};
 function boot(){
   if(blocked()||ready||pending||!window.Alloy||!visible||document.hidden||!motion)return;
   pending=true;
   try{
     if(!window.WebGL2RenderingContext||!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}))return;
     ready=window.Alloy.make(canvas);measure();
   }catch{still()}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();still()});
 canvas.addEventListener('webglcontextrestored',()=>{pending=false;boot()});
 const loaded=new Map();
 function fallback(angle){
   if(!motion){if(shown!==-1)show(index);return}
   const stage=((Math.round(angle*24/(2*PI))%24)+24)%24;
   if(shown===stage)return;
   const file='alloy/form'+index+'-'+stage+'.webp';
   shown=stage;
   if(!stage){poster.src='alloy/form'+index+'.webp';return}
   if(!loaded.has(file)){
     const img=new Image();loaded.set(file,img);
     img.onload=()=>{if(!ready&&shown===stage&&file.includes('form'+index+'-'))poster.src=file};
     img.src=file
   }
   if(loaded.get(file).complete&&loaded.get(file).naturalWidth)poster.src=file;
 }
 function draw(now){
   frame=0;
   if(blocked()||!visible||document.hidden)return;
   const delta=last?now-last:16;
   if(last&&delta<9&&motion&&pid===null){schedule();return}
   const dt=clamp(delta,0,64);last=now;
   if(ready&&motion&&delta<140&&pid===null&&last){
     // Adapt the backing texture, preserving native pointer and display timing.
     const missed=delta>25;
     slow=missed?slow+1:max(0,slow-1);
     stable=delta<20?stable+1:0;
     if(slow>=9&&resolution>.52){
       resolution=max(.52,resolution*.79);slow=stable=0;measure()
     }else if(stable>=290&&resolution<1&&visible){
       resolution=min(1,resolution+.08);slow=stable=0;measure()
     }
   }
   if(motion&&pid===null)time+=dt*.001;
   const a=1-Math.exp(-dt*.009),s=1-Math.exp(-dt*.012);
   x+=(aimX-x)*a;y+=(aimY-y)*a;
   if(pid===null&&abs(speed)>.00004){target+=dt*speed;speed*=Math.exp(-dt*.0065)}
   rot+=(target-rot)*(pid===null?a:.48);
   if(depth!==goal){
     depth+=(goal-depth)*s;
     if(abs(depth-goal)<.0002)depth=goal;
     el.parentElement.style.setProperty('--depth',depth.toFixed(4));
   }
   let turn=0,size=1,sweep=-10;
   if(leap>0){
     leap=max(0,leap-dt/1020);
     const p=1-leap,q=ease(p);
     if(p>=.5&&!changed){show(index+direction);changed=true;target=rot=0}
     turn=direction*PI*(q-(changed?1:0));
     size=1-.98*Math.pow(sin(PI*p),10);
     sweep=16*q-8;
   }
   const t=time,rx=y*.26+sin(t*.66)*.105+depth*.86,ry=rot+x*.33+sin(t*.52)*.285+depth*3.65+turn,
     rz=sin(t*.76)*.088-depth*.56+turn*.14,orbit=depth*1.85+x*.12+sin(t*.42)*.105;
   if(ready){
     try{
       ready.render({shape:index,t,rx,ry,rz,scale:size,orbit,sweep,wave:.045+.083*sin(depth*PI)+min(.035,abs(speed)*2)});
       if(!metal.classList.contains('gl')){metal.classList.add('gl');metal.style.rotate='';metal.style.translate='';metal.style.scale=''}
     }catch{still()}
   }
   if(!ready){
     if(motion){
       metal.style.translate=(x*2.2)+'% '+(sin(t*.95)*1.5+y*1.5)+'%';
       metal.style.rotate=(sin(t*.67)*4+x*5-depth*15+turn*17)+'deg';
       metal.style.scale=size;
     }else{metal.style.scale=''}
     fallback(rot+depth*3.65)
   }
   if(motion||pid!==null||abs(target-rot)>.002)schedule()
 }
 function scroll(){
   if(!motion||body.classList.contains('account'))return;
   goal=clamp(scrollY/max(travel,360),0,1);schedule()
 }
 toggle.onclick=()=>{motion=!motion;if(!motion)el.parentElement.style.removeProperty('--depth');setMotion(true);if(motion)boot()};
 metal.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   pid=e.pointerId;anchor=oldX=e.clientX;start=target;dragged=false;speed=0;touched=e.timeStamp;
   metal.setPointerCapture(pid)
 });
 metal.addEventListener('pointermove',e=>{
   if(e.pointerId!==pid)return;
   const distance=e.clientX-anchor;
   if(abs(distance)>5||dragged){
     const factor=5.65/metal.clientWidth;
     dragged=true;target=start+distance*factor;
     speed=.64*speed+.36*clamp((e.clientX-oldX)*factor/max(8,e.timeStamp-touched),-.012,.012);
     oldX=e.clientX;touched=e.timeStamp;
     if(!motion){rot=target;speed=0}schedule()
   }
 });
 function up(e){if(e.timeStamp-touched>90||e.type==='pointercancel')speed=0;pid=null;last=0;schedule()}
 metal.onpointerup=up;metal.onpointercancel=up;
 metal.onclick=e=>{if(!e.detail||!dragged)change(1)};
 metal.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowRight'?1:-1)}};
 addEventListener('pointermove',e=>{
   if(motion&&visible&&e.pointerType==='mouse'&&!blocked()){aimX=clamp(e.clientX/innerWidth*2-1,-1,1);aimY=clamp(e.clientY/innerHeight*2-1,-1,1)}
 },{passive:true});
 addEventListener('scroll',scroll,{passive:true});
 addEventListener('resize',()=>{measure();scroll()},{passive:true});
 document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden){boot();schedule()}});
 reduce.addEventListener('change',()=>{motion=!reduce.matches;if(!motion)el.parentElement.style.removeProperty('--depth');setMotion(false);boot()});
 if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{
   visible=e.isIntersecting;last=0;el.classList.toggle('orbit-active',visible);
   if(visible){boot();schedule()}else{cancelAnimationFrame(frame);frame=0}
 },{rootMargin:'72px'}).observe(el);
 function arrive(delay=0){
   if(started||!motion||!el.animate)return;
   started=true;
   const items=document.querySelectorAll('.location,#headline>span,.lead p,.lead .actions,.gateway .panel,.greeting');
   items.forEach((node,i)=>node.animate([{opacity:0,transform:'perspective(800px) translate3d(0,30px,-18px) rotateX(-15deg)'},{opacity:1,transform:'none'}],
     {duration:860,delay:delay+i*73,easing:curve,fill:'backwards'}));
   el.animate([{opacity:0,transform:'translateY(30px) rotate(-15deg) scale(.76)'},{opacity:1,transform:'none'}],{duration:1210,delay,easing:curve,fill:'backwards'})
 }
 measure();setMotion(false);
 if(!blocked())arrive();
 document.addEventListener('rdc-reveal',e=>{if(e.detail==='home')arrive(295)});
 document.addEventListener('rdc-film',()=>{if(blocked()){cancelAnimationFrame(frame);frame=0}else{last=0;measure();scroll();schedule();setTimeout(boot,220)}});
 document.addEventListener('DOMContentLoaded',()=>{if('requestIdleCallback'in window)requestIdleCallback(boot,{timeout:1300});else setTimeout(boot,400)})
})();
