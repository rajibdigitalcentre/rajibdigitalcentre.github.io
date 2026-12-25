'use strict';
(()=>{
const $=id=>document.getElementById(id),root=document.documentElement;
const film=$('film'),movie=$('movie'),art=$('art'),status=$('filmStatus');
const stage=film.querySelector('.cinema'),title=film.querySelector('.feature'),primary=title.querySelector('.explore');
const fields=[$('sceneName'),$('lineA'),$('lineB'),$('script')];
const rows=[title.querySelector('.locator'),...fields.slice(1),primary];
const quiet=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation:portrait)');
const chapters=[
 ['Document printing','From file','to print.','Order your prints online and collect them at our Sandelerbil counter.'],
 ['Your request','Send your','file.','Sign in with your email code, attach your file and choose how many copies you need.'],
 ['File review','We check','the details.','Our team confirms the page size, number of copies and price with you.'],
 ['Colour printing','Four inks.','Full colour.','Cyan, magenta, yellow and black combine to create the colours on your page.'],
 ['At the centre','Fresh off','the press.','We check the colours and page order before we pack your prints.'],
 ['Collection','Ready for','pickup.','Follow your order in My Requests. Bring your request number when you collect it.']
];
const key='rdc.studio.v2',duration=2+5*chapters.length,end=duration-.035;
const source=file=>typeof demoFiles!=='undefined'?demoFiles[file]:file;
const clamp=(x,a=0,b=end)=>Math.max(a,Math.min(x,b)),indexAt=t=>t<2?-1:clamp(Math.floor((t-2)/5),0,chapters.length-1);
const isOpen=()=>film.open&&!leaving;
let sessionAllowed=!location.hash;
try{sessionAllowed=sessionAllowed&&!sessionStorage.getItem(key)&&localStorage.getItem('rdc.motion.v1')!=='off'}catch{}
let chapter=-2,wasFading=false,paused=false,leaving=false,original=null,local=false,lastFrame=0;
let time=0,target=0,scrubbing=false,animateHandle=0,lastStamp=0,nextSeek=0;
let finger=null,resumeTimer=0,stallTimer=0,clock=0,frameId=0,run=0,loading=false,animations=[];
const active=()=>isOpen()&&!document.hidden&&!paused&&!scrubbing;
const getTime=()=>scrubbing?target:local||loading?time:movie.currentTime;
function stopTitles(){for(const a of animations)a.cancel();animations=[]}
function typeIn(reverse){
 stopTitles();
 if(!stage.animate||quiet.matches)return;
 const dir=reverse?-1:1;
 rows.forEach((el,i)=>{
  const y=(i===0?14:i===4?18:38)*dir;
  const effect=el.animate([
   {opacity:0,transform:'perspective(740px) translate3d('+(14*dir)+'px,'+y+'px,-24px) rotateX('+(-24*dir)+'deg)'},
   {opacity:1,transform:'perspective(740px) translate3d(0,0,0) rotateX(0deg)'}
  ],{duration:scrubbing?415:790,delay:i*(scrubbing?25:64),easing:'cubic-bezier(.17,.79,.2,1)',fill:'backwards'});
  animations.push(effect)
 });
}
function show(t){
 if(!isOpen())return;
 time=clamp(t);
 const id=indexAt(time);
 if(chapter!==id){
  const reverse=chapter>id;
  chapter=id;wasFading=false;
  stage.classList.toggle('emblem',id<0);
  stage.dataset.tone=id===2?'1':id===3?'2':id===4?'3':'0';
  if(local||loading)art.src=source('alloy/scene'+[5,0,1,2,6,3,4][id+1]+'.webp');
  title.hidden=id<0;
  if(id<0){stopTitles();return}
  const track=id===chapters.length-1;
  fields.forEach((el,i)=>el.textContent=chapters[id][i]);
  primary.querySelector('span').textContent=track?'Track my request':'Explore services';
  primary.classList.toggle('track',track);
  primary.href=track?(root.hasAttribute('data-tour')?'https://rajibdigital.cyou/login.html':'login.html'):'#services';
  typeIn(reverse)
 }
 const fade=id>=0&&id<chapters.length-1&&time>2+5*id+4.54&&!scrubbing&&!paused;
 if(fade!==wasFading&&title.animate){
  wasFading=fade;
  stopTitles();
  if(fade)animations=[title.animate([{opacity:1,transform:'none'},{opacity:0,transform:'perspective(770px) translate3d(-28px,-12px,24px) rotateY(-7deg)'}],
      {duration:420,fill:'forwards',easing:'cubic-bezier(.42,.02,.72,.65)'})];
 }
}
// Let the video decoder present the camera moves. Only scene changes update the DOM.
function cancelClock(){
 clearTimeout(clock);clearTimeout(stallTimer);
 if(frameId&&movie.cancelVideoFrameCallback)movie.cancelVideoFrameCallback(frameId);
 frameId=0
}
function trackFrame(){
 if(!active()||local||loading||frameId||!movie.requestVideoFrameCallback)return;
 frameId=movie.requestVideoFrameCallback((_,frame)=>{
  frameId=0;if(!active()||local||loading)return;
  show(frame.mediaTime);trackFrame()
 })
}
function fallbackClock(){
 if(!active()||!local)return;
 const now=performance.now(),next=time+(now-lastFrame)*.001;lastFrame=now;
 if(next>=end){leave('home');return}
 show(next);clock=setTimeout(fallbackClock,66)
}
function fallback(){
 if(!isOpen()||local)return;
 cancelClock();local=true;loading=false;movie.pause();
 stage.classList.remove('live');
 const t=scrubbing?target:time;
 chapter=-2;show(t);lastFrame=performance.now();fallbackClock();
 movie.removeAttribute('src');movie.load()
}
function watchBuffer(){
 clearTimeout(stallTimer);
 if(active()&&!local)stallTimer=setTimeout(()=>{if(active()&&(loading||movie.readyState<3))fallback()},3600)
}
function play(){
 if(!active())return;
 cancelClock();
 if(local){lastFrame=performance.now();fallbackClock();return}
 const job=run;
 movie.play().then(()=>{if(job===run&&active())trackFrame()}).catch(error=>{
  if(job===run&&active()&&['NotAllowedError','NotSupportedError'].includes(error.name))fallback()
 });
 watchBuffer()
}
function setSource(){
 cancelClock();run++;
 stage.classList.remove('live');loading=true;
 art.src=source('alloy/scene'+[5,0,1,2,6,3,4][indexAt(time)+1]+'.webp');
 if(navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType)||!movie.canPlayType('video/mp4')){fallback();return}
 movie.defaultMuted=movie.muted=true;
 movie.preload='auto';
 movie.src=source(portrait.matches?'alloy/lumen-s.mp4':'alloy/lumen.mp4');
 movie.load();play()
}
movie.addEventListener('loadedmetadata',()=>{
 if(!isOpen()||local)return;
 if(time>.05)movie.currentTime=clamp(time)
});
function decoded(){
 if(!isOpen()||local||movie.seeking||movie.readyState<2)return;
 clearTimeout(stallTimer);loading=false;stage.classList.add('live');
 show(movie.currentTime);trackFrame()
}
for(const event of ['loadeddata','playing','seeked'])movie.addEventListener(event,decoded);
movie.addEventListener('timeupdate',()=>{if(active()&&!local&&!movie.seeking&&!loading&&!movie.requestVideoFrameCallback)show(movie.currentTime)});
movie.addEventListener('waiting',watchBuffer);
movie.addEventListener('error',()=>{if(movie.hasAttribute('src'))fallback()});
movie.addEventListener('ended',()=>{if(isOpen()&&!local&&!scrubbing)leave('home')});
// Coalesce input while a frame is decoding. Never set scrollTop during playback.
function scrubFrame(now){
 animateHandle=0;
 if(!scrubbing||!isOpen()||document.hidden)return;
 const delta=clamp(now-lastStamp,8,64);lastStamp=now;
 if(local||loading){show(target);return}
 if(movie.seeking){animateHandle=requestAnimationFrame(scrubFrame);return}
 const gap=target-movie.currentTime;
 if(Math.abs(gap)<.022){show(movie.currentTime);return}
 if(now>=nextSeek){
  const stride=Math.abs(gap)<.125||Math.abs(gap)>2.35?gap:gap*(1-Math.exp(-Math.max(delta,42)/46));
  movie.currentTime=clamp(movie.currentTime+stride);
  nextSeek=now+34
 }
 animateHandle=requestAnimationFrame(scrubFrame)
}
function settle(){
 if(!isOpen()||!scrubbing||finger!==null)return;
 scrubbing=false;cancelAnimationFrame(animateHandle);animateHandle=0;
 if(target>=end-.01){leave('home');return}
 if(!local&&!loading&&Math.abs(movie.currentTime-target)>.024)movie.currentTime=target;
 if(local||loading)show(target);
 play()
}
function scheduleResume(delay=820){
 clearTimeout(resumeTimer);resumeTimer=setTimeout(settle,delay)
}
function moveTo(t){
 if(!isOpen())return;
 if(!scrubbing){movie.pause();cancelClock();scrubbing=true;nextSeek=0;lastStamp=performance.now();show(time)}
 target=clamp(t);
 if(!animateHandle)animateHandle=requestAnimationFrame(scrubFrame);
 scheduleResume()
}
function toggle(){
 if(!isOpen())return;
 paused=!paused;stage.classList.toggle('paused',paused);
 status.textContent=paused?'Paused · Tap to resume':'';
 if(paused){movie.pause();cancelClock();show(time)}
 else if(scrubbing)settle();else play()
}
function enter(trigger=null){
 if(film.open||!film.showModal)return;
 if(quiet.matches||root.classList.contains('frozen')){$('steps').scrollIntoView({behavior:'instant'});return}
 original=trigger;leaving=paused=scrubbing=local=false;loading=true;finger=null;
 chapter=-2;time=target=0;status.textContent='';stage.classList.remove('paused','live');
 film.showModal();stage.focus({preventScroll:true});root.classList.add('in-film');
 document.dispatchEvent(new Event('rdc-film'));show(0);setSource()
}
function leave(where){
 if(!isOpen())return;
 leaving=true;run++;movie.pause();cancelClock();clearTimeout(resumeTimer);
 cancelAnimationFrame(animateHandle);animateHandle=0;
 try{sessionStorage.setItem(key,'1')}catch{}
 const dest=where==='services'?$('services'):where==='return'&&original?original:$('home');
 root.classList.add('revealing');
 if(dest!==original)dest.scrollIntoView({behavior:'instant'});
 document.dispatchEvent(new CustomEvent('rdc-reveal',{detail:where}));
 const finish=()=>{
  stopTitles();film.close();root.classList.remove('revealing','in-film');
  movie.removeAttribute('src');movie.load();stage.classList.remove('live');
  if(dest!==original)dest.scrollIntoView({behavior:'instant'});
  if(where==='return'&&original)original.focus({preventScroll:true});
  if(where==='services')$('catalogTitle').focus({preventScroll:true});
  document.dispatchEvent(new Event('rdc-film'))
 };
 if(quiet.matches||!film.animate){finish();return}
 const effect=film.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.075) translateY(-1.7%)'}],{duration:630,easing:'cubic-bezier(.36,0,.18,1)'});
 effect.finished.then(finish,finish)
}
film.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||!isOpen()||Math.abs(e.deltaY)<.25)return;
 e.preventDefault();
 const pixels=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1);
 moveTo(getTime()+clamp(pixels,-590,590)*5/clamp(innerHeight*.72,370,810))
},{passive:false});
film.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){finger=null;return}
 finger={y:e.touches[0].clientY,from:getTime(),moved:false}
},{passive:true});
film.addEventListener('touchmove',e=>{
 if(!finger||e.touches.length!==1)return;
 const dy=finger.y-e.touches[0].clientY;
 if(Math.abs(dy)>6)finger.moved=true;
 if(finger.moved)moveTo(finger.from+dy*5/Math.max(220,innerHeight*.396))
},{passive:true});
let lastGesture=-Infinity;
function release(){
 if(finger?.moved)lastGesture=performance.now();
 finger=null;if(scrubbing)scheduleResume(720)
}
for(const name of ['touchend','touchcancel'])film.addEventListener(name,release,{passive:true});
film.addEventListener('cancel',e=>{e.preventDefault();leave(original?'return':'home')});
film.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat&&['p','P',' '].includes(e.key))return;
 if(['ArrowRight','ArrowDown','ArrowUp','ArrowLeft','PageDown','PageUp'].includes(e.key)){
  e.preventDefault();
  const direction=['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:-1;
  const n=indexAt(getTime())+direction;
  if(n>=chapters.length){leave('home');return}
  moveTo(n<0 ? .65 : 3.18+5*n)
 }else if(['p','P',' '].includes(e.key)){e.preventDefault();toggle()}
 else if(e.key==='Home'){e.preventDefault();moveTo(0)}
 else if(e.key==='End'){e.preventDefault();leave('home')}
});
film.addEventListener('click',e=>{
 if(performance.now()-lastGesture<280){e.preventDefault();return}
 const a=e.target.closest('a');
 if(!a){toggle();return}
 if((a.classList.contains('track')||a.classList.contains('film-login'))&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
  try{sessionStorage.setItem(key,'1')}catch{}
 }
 if(a.dataset.out&&!a.classList.contains('track')){e.preventDefault();leave(a.dataset.out)}
});
$('returnStory')?.addEventListener('click',e=>{e.preventDefault();enter(e.currentTarget)});
document.addEventListener('visibilitychange',()=>{
 if(!isOpen())return;
 if(document.hidden){cancelClock();movie.pause()}
 else if(scrubbing){finger=null;settle()}else play()
});
portrait.addEventListener('change',()=>{
 if(!isOpen()||local)return;
 time=getTime();finger=null;scrubbing=false;
 cancelAnimationFrame(animateHandle);animateHandle=0;setSource()
});
quiet.addEventListener('change',()=>{if(film.open&&quiet.matches)leave('home')});
if((sessionAllowed||location.hash==='#intro')&&!quiet.matches)enter()
})();
