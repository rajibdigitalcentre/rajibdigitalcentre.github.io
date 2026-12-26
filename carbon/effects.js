/* Enhancement only. Site scripts retain control of navigation, media, smooth scroll and authentication. */
(()=>{
 'use strict';
 const root=document.documentElement,zone=root.dataset.carbon;
 if(!zone||root.hasAttribute('data-carbon-active')||!Element.prototype.animate)return;
 root.setAttribute('data-carbon-active','');
 const $=s=>document.querySelector(s),quiet=window.rdcMotion||matchMedia('(prefers-reduced-motion:reduce)');
 const permitted=()=>!quiet.matches&&!root.classList.contains('frozen')&&root.dataset.rdcMotion!=='off'&&!document.hidden;
 const store=zone==='store',desk=zone==='portal',gate=zone==='access';
 const modest=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4||navigator.connection?.saveData;
 const clean=new Set(),ease='cubic-bezier(.18,.77,.19,1)';
 const run=(el,k,ms=390,extra={})=>{
  if(!permitted()||!el?.isConnected)return;
  const a=el.animate(k,{duration:ms,easing:ease,...extra});
  clean.add(a);const stop=()=>clean.delete(a);a.onfinish=a.oncancel=stop;return a
 };
 function ornament(host,name){
  const node=document.createElement('i');node.className='cc-'+name;node.setAttribute('aria-hidden','true');host.appendChild(node);return node
 }
 // Particles remain separate from both the movie and the lower-power poster path.
 const mist=$('.mist'),stage=$('.cinema'),light=mist&&ornament(mist,'flare');
 // Sample decoder headroom during the reveal and first scene. Leave the original player and its clock alone.
 let io=null,budget=0;
 function checkBudget(recheck){
  budget=0;
  const movie=$('#movie');
  if(!permitted()||!movie||!movie.getVideoPlaybackQuality)return;
  if(recheck)budget=setTimeout(checkBudget,2550);
  if(movie.paused||movie.seeking)return;
  const q=movie.getVideoPlaybackQuality();
  if(q.totalVideoFrames>36&&q.droppedVideoFrames>q.totalVideoFrames*.024){clearTimeout(budget);stage.setAttribute('data-carbon-lean','')}
 }
 if(stage&&modest)stage.setAttribute('data-carbon-lean','');
 if('IntersectionObserver' in window){
  io=new IntersectionObserver(entries=>entries.forEach(e=>{
   e.target.toggleAttribute('data-carbon-rest',!e.isIntersecting);
   if(e.target!==stage)return;
   clearTimeout(budget);
   if(e.isIntersecting&&!stage.hasAttribute('data-carbon-lean'))budget=setTimeout(checkBudget,1650,true)
  }),{rootMargin:'48px'});
 }
 if(store||gate){
  for(const host of [mist,stage].filter(Boolean)){
   const n=host===stage?(modest?2:4):(modest?4:8);
   for(let i=0;i<n;i++){
    const d=ornament(host,'ember');
    d.style.cssText='--cx:'+(i%2?93-i*1.13:3+i*1.41)+'%;--cy:'+(13+i*31%77)+'%;--cs:'+(1+i%3)+'px;--ct:'+(3.4+i*.48)+'s;--cd:-'+(i*.9)+'s';
   }
   io?.observe(host)
  }
  for(const el of document.querySelectorAll('.account .panel,.lead .how,.cinema .explore')){ornament(el,'glint');io?.observe(el)}
 }
 // The grid already tilts. Only action buttons receive a small independent magnetic offset.
 const sculpture=(store||gate)&&$('#piece');
 const optics=sculpture&&ornament(sculpture,'optics');
 if(optics)for(let i=0;i<(modest?1:3);i++)optics.appendChild(document.createElement('span'));
 function refract(x,y){
  if(!optics)return;
  optics.style.setProperty('--driftX',x.toFixed(1)+'px');
  optics.style.setProperty('--driftY',y.toFixed(1)+'px')
 }
 let point=null,frame=0,magnet=null,touchTimeout=0,fly=null;
 const unpin=()=>{if(!magnet)return;magnet.classList.remove('cc-magnetic');magnet.style.removeProperty('--cc-x');magnet.style.removeProperty('--cc-y');magnet=null};
 function draw(){
  frame=0;
  if(!point||!permitted())return;
  const {x,y,el,mouse}=point;
  const target=mouse&&el.closest('.action:not([disabled]),.explore,.film-login,.tools .round');
  const rect=target&&target.getBoundingClientRect();
  const field=light&&!root.classList.contains('in-film')&&!mist.hasAttribute('data-carbon-rest')&&el.closest('.hero,.gateway,.login-top');
  const b=field&&mist.getBoundingClientRect();
  if(optics&&sculpture.classList.contains('orbit-active')&&!root.classList.contains('in-film')){
   const reach=modest?9:22;
   refract((.5-x/innerWidth)*reach,(.5-y/innerHeight)*reach)
  }
  if(target!==magnet)unpin();
  if(rect&&rect.width>0){
   magnet=target;target.classList.add('cc-magnetic');
   target.style.setProperty('--cc-x',((x-rect.left)/rect.width*8-4).toFixed(1)+'px');
   target.style.setProperty('--cc-y',((y-rect.top)/rect.height*7-3.5).toFixed(1)+'px')
  }
  if(light){
   if(b)light.style.transform='translate3d('+(x-b.left)+'px,'+(y-b.top)+'px,0)';
   light.classList.toggle('cc-on',!!b)
  }
 }
 function queue(e){
  if(!permitted()||!(e.target instanceof Element))return;
  point={x:e.clientX,y:e.clientY,mouse:e.pointerType==='mouse',el:e.target};
  if(!frame)frame=requestAnimationFrame(draw)
 }
 function reset(){
  if(frame)cancelAnimationFrame(frame);frame=0;point=null;refract(0,0);unpin();light?.classList.remove('cc-on');clearTimeout(touchTimeout)
 }
 if(store||gate){
  document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')queue(e)},{passive:true});
  root.addEventListener('pointerleave',reset,{passive:true})
 }
 // Reuse the original site tap ripple on pages that have one. Never intercept a pointer or a swipe.
 document.addEventListener('pointerdown',e=>{
  if(!permitted()||!e.isPrimary||e.button!==0||!(e.target instanceof Element))return;
  const el=e.target.closest('button:enabled,a[href],summary');
  if(light&&e.pointerType!=='mouse'){queue(e);clearTimeout(touchTimeout);touchTimeout=setTimeout(reset,530)}
  if(!el||el.id==='crystal')return;
  if(!store&&!desk){
   const drop=ornament(document.body,'drop');drop.style.left=e.clientX+'px';drop.style.top=e.clientY+'px';
   const a=run(drop,[{transform:'scale(.4)',opacity:.96},{transform:'scale(4.2)',opacity:0}],470);
   if(a)a.finished.then(()=>drop.remove(),()=>drop.remove());else drop.remove()
  }
  if(el.matches('.folioChips button,.rdcGroupList .box,.film-login,.explore,#filters button,.rdcJump button,#nav button,.photo-upload,.gov-link,.desk-tools button,#catalog button'))run(el,[{scale:'1'},{scale:'.968',offset:.23},{scale:'1.009',offset:.68},{scale:'1'}],381)
 },{passive:true});
 // First/last positions come from the current, visible service grid. The directory owns filtering.
 if(store){
  const grid=$('#grid');
  $('#filters')?.addEventListener('click',e=>{
   if(!permitted()||!e.target.closest('button')||!grid)return;
   const cache=new Map();
   for(const el of grid.children){
    const b=el.getBoundingClientRect();
    if(b.bottom>0&&b.top<innerHeight)cache.set(el.querySelector('strong')?.textContent,b)
   }
   requestAnimationFrame(()=>{
    const moves=[];
    for(const el of grid.children){
     const old=cache.get(el.querySelector('strong')?.textContent);if(!old)continue;
     const now=el.getBoundingClientRect();if(!now.width||now.top>innerHeight)continue;
     moves.push([el,(old.left-now.left)*.73,(old.top-now.top)*.65])
    }
    for(const [el,x,y] of moves)if(Math.abs(x)+Math.abs(y)>40)run(el,[{translate:x+'px '+y+'px'},{translate:'0px 0px'}],442)
   })
  },true)
 }
 // Active tab motion is isolated from the original roll text, GSAP tracks and Lenis.
 if(desk){
  for(const nav of document.querySelectorAll('#adminNavigation,#customerTabs')){
   nav.addEventListener('click',e=>{
    const next=e.target.closest('[data-admin-tab],a[href^="#"]'),old=nav.querySelector('[aria-pressed=true],[aria-current=page]');
    if(!old||!next||old===next||!permitted())return;
    const a=old.getBoundingClientRect(),b=next.getBoundingClientRect();
    if(!a.width||!b.width)return;
    fly?.cancel();document.querySelector('.cc-marker')?.remove();
    const m=ornament(document.body,'marker');
    m.style.cssText='left:'+b.left+'px;top:'+b.top+'px;width:'+b.width+'px;height:'+b.height+'px';
    fly=run(m,[{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px) scaleX('+(a.width/b.width)+')',opacity:.55},{transform:'none',opacity:0}],410);
    if(fly)fly.finished.then(()=>m.remove(),()=>m.remove());else m.remove()
   },{passive:true})
  }
  // Use the installed GSAP where it is already loaded. No second ticker or scroll controller.
  const trend=$('#trend');
  let timeline=null;
  if(trend&&window.MutationObserver){
   const accent=()=>{
    if(!permitted()||!trend.getClientRects().length)return;
    const targets=trend.querySelectorAll('.trace');
    if(!targets.length)return;
    if(window.gsap){
     timeline?.kill();timeline=window.gsap.timeline().fromTo(targets,{opacity:.4},{opacity:1,stagger:.08,duration:.47,ease:'power2.out',clearProps:'opacity'})
    }else targets.forEach(el=>run(el,[{opacity:.4},{opacity:1}],410))
   };
   new MutationObserver(accent).observe(trend,{childList:true});
   document.addEventListener('visibilitychange',()=>{if(document.hidden)timeline?.progress(1)});
   quiet.addEventListener?.('change',()=>{if(!permitted())timeline?.progress(1)})
  }
 }
 if(gate){
  const digits=$('#digits');
  if(digits)digits.addEventListener('input',()=>{
   for(const d of digits.querySelectorAll('input')){
    const filled=d.classList.contains('cc-filled');d.classList.toggle('cc-filled',!!d.value);
    if(!filled&&d.value)run(d,[{scale:'.95'},{scale:'1.036',offset:.58},{scale:'1'}],236)
   }
  });
  const panel=$('.panel');
  if(panel&&digits)new MutationObserver(()=>digits.querySelectorAll('.cc-filled').forEach(d=>d.classList.remove('cc-filled'))).observe(panel,{attributes:true,attributeFilter:['data-step']})
 }
 function suspend(){clearTimeout(budget);reset();for(const a of clean)a.cancel();clean.clear()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
 window.addEventListener('pagehide',suspend);
 quiet.addEventListener?.('change',()=>{if(!permitted())suspend()});
 document.addEventListener('rdc-motion',()=>{if(!permitted())suspend()})
})();
