/* RDC customer view — enhance the existing Firebase portal, never its auth state. */
(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const body = document.body, top = id('top'), grid = id('serviceGrid'), tabs = id('customerTabs');
  if (!top || !grid || !tabs || id('folioHome')) return;
  const active = () => body.dataset.workspace === 'customer';
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const motion = () => active() && !reduce.matches && !document.hidden;
  const ease = 'cubic-bezier(.18,.76,.2,1)';
  const animate = (el,frames,ms,delay=0) => {
    if (motion() && el && el.animate) el.animate(frames,{duration:ms,delay,easing:ease,fill:'backwards'});
  };
  let mounted=false, refresh=()=>{};
  function start() {
    if(!active()){const cursor=id('folioPointer');if(cursor)cursor.style.opacity=0;return;}
    if(!mounted){ mounted=true; build(); }
    refresh();
  }
  function build(){
    const cards = Array.from(grid.querySelectorAll('button[data-s]'));
    const imageIDs = [0,1,2,3,4,5,10,8,7,9,6,11];

    const tints = ['166,197,255','202,239,152','190,200,255','255,219,133','152,216,255','216,187,255','255,195,169','175,229,201','158,209,252','162,217,233','143,225,211','153,192,255'];
    const art = (n, cls='') => '<i aria-hidden="true" class="folioArt pic'+n+' '+cls+'"></i>';
    const titleOf = card => card.querySelector('h3').textContent.trim();
    const hero = document.createElement('div');
    hero.id='folioHome';
    hero.innerHTML='<h1>One place for<br><span class="folioRotator"><span id="folioWord">your services.</span></span></h1>'+
      '<div class="folioRail" role="region" aria-label="Service shortcuts"><div class="folioTrack"></div></div>'+
      '<div class="folioCaption"><button type="button" aria-label="Previous service" id="folioBack">←</button><button type="button" id="folioChoice"></button><button type="button" aria-label="Next service" id="folioNext">→</button></div>'+
      '<div class="folioActions"><a class="folioApply" href="#services">All services <b aria-hidden="true"></b></a><a href="#myRequests">My requests <b>→</b></a></div>';
    id('quickFind').setAttribute('aria-label','Quick Find');
    const oldHero=top.querySelector('.hero');
    top.insertBefore(hero,top.firstChild);
    if(oldHero)oldHero.hidden=true;
    const rail=hero.querySelector('.folioRail'), track=hero.querySelector('.folioTrack');
    const order=[7,2,6,8,3,1,0,4,10,5,9,11].filter(i=>cards[i]);
    const tiles=order.map((i,j)=>{
      const tile=document.createElement('button');
      tile.type='button';tile.className='folioSlide';
      tile.setAttribute('aria-label',titleOf(cards[i]));
      tile.innerHTML=art(imageIDs[i]);tile.style.setProperty('--n',j);
      tile.onclick=()=>{if(Math.abs(delta(j-center))>.4)move(center+delta(j-center));else cards[i].click()};
      tile.onfocus=()=>{if(rail.matches(':focus-within') && !dragging && j!==cycle(Math.round(target)) && pointer===null)move(target+delta(j-target))};
      track.append(tile);return tile;
    });
    const cycle=n=>((n%tiles.length)+tiles.length)%tiles.length;
    const delta=n=>cycle(n+tiles.length/2)-tiles.length/2;
    let center=Math.floor(tiles.length/2), target=center, spacing=0, railFrame=0, dragging=false, near=true, hold=false;
    let lastInteraction=0, startX=0, origin=0, pointer=null, moved=false;
    function draw(){
      railFrame=0;
      const nearest=cycle(Math.round(center));
      tiles.forEach((tile,j)=>{
        const d=delta(j-center),k=Math.abs(d),angle=clamp(d,-3.6,3.6);
        tile.style.transform='translate3d('+d*spacing+'px,'+(Math.min(k,4)*5)+'px,0) rotateY('+(-angle*8)+'deg) rotateZ('+angle*1.6+'deg) scale('+(1-Math.min(k,4)*.066)+')';
        tile.style.zIndex=String(100-Math.round(k*10));
        tile.setAttribute('aria-pressed',j===nearest?'true':'false');
        tile.tabIndex=j===nearest?0:-1;
      });
      if(tiles[nearest]){
        const label=titleOf(cards[order[nearest]]);
        if(id('folioChoice').textContent!==label)id('folioChoice').textContent=label;
      }
      id('folioBack').disabled=tiles.length<2;
      id('folioNext').disabled=tiles.length<2;
    }
    let previousTime=0;
    function step(time){
      const dt=clamp(time-previousTime,5,50);previousTime=time;
      center+= (target-center)*(1-Math.exp(-dt/90));
      if(!motion()||Math.abs(target-center)<.002)center=target;
      draw();if(center!==target)railFrame=requestAnimationFrame(step);
    }
    function move(index,user=true){
      if(user)lastInteraction=Date.now();
      target=Math.round(index);
      if(!railFrame){previousTime=performance.now();railFrame=requestAnimationFrame(step)}
    }
    function sizeRail(){
      if(!tiles[0]||!hero.offsetWidth)return;
      spacing=tiles[0].offsetWidth*.925;
      cancelAnimationFrame(railFrame);center=target=Math.round(target);draw();
    }
    id('folioBack').onclick=()=>move(target-1);
    id('folioNext').onclick=()=>move(target+1);
    id('folioChoice').onclick=()=>cards[order[cycle(Math.round(center))]].click();
    rail.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();move(target+(e.key==='ArrowLeft'?-1:1));
      tiles[cycle(target)].focus({preventScroll:true});
    };
    rail.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      startX=e.clientX;origin=center;pointer=e.pointerId;dragging=true;moved=false;
      lastInteraction=Date.now();cancelAnimationFrame(railFrame);railFrame=0;
    };
    rail.onpointermove=e=>{
      if(!dragging||pointer!==e.pointerId)return;
      const dx=e.clientX-startX;
      if(!moved && Math.abs(dx)<7)return;
      if(!moved){moved=true;if(rail.hasPointerCapture && !rail.hasPointerCapture(e.pointerId)){try{rail.setPointerCapture(e.pointerId)}catch{}}}
      center=origin-dx/Math.max(spacing,1);
      if(!railFrame)railFrame=requestAnimationFrame(draw);
    };
    function end(e){
      if(!dragging||pointer!==e.pointerId)return;
      dragging=false;pointer=null;cancelAnimationFrame(railFrame);railFrame=0;
      move(Math.round(moved?center:target));
    }
    rail.onpointerup=rail.onpointercancel=rail.onlostpointercapture=end;
    rail.addEventListener('click',e=>{if(moved&&e.detail){e.preventDefault();e.stopPropagation();moved=false}},true);
    rail.addEventListener('pointerleave',e=>{if(dragging&&!moved)end(e)});
    rail.onpointerenter=e=>{if(e.pointerType==='mouse')hold=true};
    rail.addEventListener('pointerleave',()=>{hold=false});
    let paused=reduce.matches;
    const pause=document.createElement('button');
    pause.type='button';pause.className='folioPause';
    const pauseLabel=()=>{pause.textContent='';pause.setAttribute('aria-label',paused?'Play service carousel':'Pause service carousel')};
    pauseLabel();pause.onclick=()=>{paused=!paused;pauseLabel()};
    hero.querySelector('.folioCaption').append(pause);
    const words=['your services.','documents.','recharges.','printing.'];
    let word=0;
    setInterval(()=>{
      if(paused||!motion()||!near||hold||dragging||hero.contains(document.activeElement)||body.dataset.customerView!=='overview'||Date.now()-lastInteraction<5500||id('modal').classList.contains('on')||document.querySelector('dialog[open]'))return;

      move(target+1,false);
      const el=id('folioWord');word=(word+1)%words.length;
      animate(el,[{transform:'translateY(0)',opacity:1},{transform:'translateY(-90%)',opacity:0}],205);
      setTimeout(()=>{el.textContent=words[word];animate(el,[{transform:'translateY(90%)',opacity:0},{transform:'translateY(0)',opacity:1}],440)},191);
    },4200);
    if(window.ResizeObserver)new ResizeObserver(sizeRail).observe(rail);
    else addEventListener('resize',sizeRail);
    const services=id('services'), search=id('serviceSearch'),select=id('serviceCategory');
    const filters=services.querySelector('.rdc-filters');
    search.placeholder='Search services';search.setAttribute('aria-label','Find a service');
    const chips=document.createElement('div');
    chips.className='folioChips';chips.setAttribute('role','group');chips.setAttribute('aria-label','Service category');
    const count=document.createElement('span');count.className='folioCount';count.setAttribute('role','status');
    const navs=Array.from(select.options).map(option=>{
      const b=document.createElement('button');b.type='button';b.textContent=option.value||'All';
      b.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}))};
      chips.append(b);return b;
    });
    filters.append(chips,count);
    select.closest('label').hidden=true;
    const reset=document.createElement('button');
    reset.type='button';reset.textContent='Clear filters';reset.className='folioReset';
    reset.onclick=()=>{search.value='';select.value='';search.dispatchEvent(new Event('input'));search.focus()};
    id('serviceEmpty').append(' ',reset);
    const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
      for(const e of entries){
        if(e.target===hero){near=e.isIntersecting;continue}
        if(!e.isIntersecting||!active())continue;
        const el=e.target;
        if(!el.classList.contains('folioSeen')){
          el.classList.add('folioSeen');
          animate(el,[{opacity:.12,transform:'translateY(32px) scale(.96)'},{opacity:1,transform:'none'}],600,(Number(el.dataset.s)||0)%3*65);
        }
        if(el.hasAttribute('data-s')&&!fine.matches&&motion()){
          el.classList.add('peek');clearTimeout(el.peekTimer);
          el.peekTimer=setTimeout(()=>el.classList.remove('peek'),1250);
        }
      }
    },{threshold:.22}):null;
    if(observer)observer.observe(hero);
    cards.forEach((card,i)=>{
      const orig=card.querySelector('.ico'), desc=card.querySelector('span'), title=card.querySelector('h3'), action=card.querySelector('b');
      const image=imageIDs[i]===undefined?0:imageIDs[i];
      const folder=document.createElement('div');folder.className='folioFolder';
      folder.setAttribute('aria-hidden','true');
      folder.innerHTML='<div class="folioBack"></div><div class="folioLeaf leftLeaf"></div><div class="folioLeaf rightLeaf"></div>'+art(image,'folioMain')+'<div class="folioCover"></div>';
      card.style.setProperty('--tint',tints[i]||tints[0]);
      card.insertBefore(folder,orig);orig.hidden=true;
      desc.classList.add('folioDesc');
      const line=document.createElement('div');line.className='folioLine';
      line.append(title,action);card.insertBefore(line,desc);
      action.setAttribute('aria-hidden','true');
      card.setAttribute('aria-label',title.textContent+' — '+desc.textContent);

      if(observer)observer.observe(card);
    });
    function results(){
      navs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===select.selectedIndex)));
      const shown=cards.filter(c=>!c.hidden);
      count.textContent=shown.length+(shown.length===1?' service':' services');
      shown.slice(0,6).forEach((c,i)=>animate(c.querySelector('.folioFolder'),[{opacity:.25,transform:'translateY(14px) scale(.94)'},{opacity:1,transform:'none'}],370,i*32));
    }
    search.addEventListener('input',results);select.addEventListener('change',results);results();
    const recent=id('recentRequests'), list=id('recentList');
    const all=document.createElement('a');all.href='#myRequests';all.textContent='View all →';
    recent.insertBefore(all,list);
    const updateList=()=>{
      if(!active())return;
      recent.hidden=!list.children.length;
      Array.from(list.children).forEach((li,i)=>animate(li,[{opacity:0,transform:'translateX(16px)'},{opacity:1,transform:'none'}],420,50*i));
    };
    new MutationObserver(updateList).observe(list,{childList:true});
    updateList();
    let journey=id('rdcJourney');
    if(!journey){journey=document.createElement('section');journey.id='rdcJourney';top.insertBefore(journey,id('schemes'))}
    journey.innerHTML='<div class="folioPath"><h2>How it works</h2><svg viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"><path id="folioRoute" d="M50 0 C50 32 14 15 14 50 S86 92 86 150 S14 192 14 250 Q14 282 50 300" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><i class="folioDot" aria-hidden="true"></i><a href="#services">Choose a service<small>Find it by name or category.</small></a><button type="button" id="folioFind">Send your request<small>Open a form and enter your details.</small></button><a href="#myRequests">Track progress<small>Check updates in My Requests.</small></a></div>';
    id('folioFind').onclick=()=>id('quickFind').click();
    const route=id('folioRoute'),dot=journey.querySelector('.folioDot');
    const pathBox=route.ownerSVGElement;
    const curve=route.getAttribute('d');
    let W=0,H=0,length=0;
    function fitCurve(){
      const r=pathBox.getBoundingClientRect();
      if(!r.width||!r.height||W===r.width&&H===r.height)return;
      W=r.width;H=r.height;
      pathBox.setAttribute('viewBox','0 0 '+W+' '+H);
      let n=0;
      route.setAttribute('d',curve.replace(/[0-9]+/g,v=>String(Number(v)*(n++%2?H/300:W/100))));
      length=route.getTotalLength();
      route.style.strokeDasharray=length+' '+length;
    }
    const steps=journey.querySelectorAll('a,button');
    const links=document.createElement('div');links.className='folioLinks';
    links.innerHTML='<a href="#schemes">Government schemes ↗</a><a href="#contact">Contact the centre ↗</a>';
    const chat=id('waHero');
    if(chat)links.append(chat);
    services.querySelector('.wrap').append(links);
    const schemeCards=Array.from(id('schemeGrid').children);
    schemeCards.forEach((c,i)=>{
      const ico=c.querySelector('.ico');
      if(ico)ico.outerHTML=art(12,'folioCrop crop'+i);
    });
    const sections=top.querySelectorAll('.head, #schemeGrid .box, #contact .cbox');
    if(observer)sections.forEach(el=>observer.observe(el));
    let frame=0;
    function scrollPaint(){
      frame=0;if(!active()||top.hidden)return;
      const h=innerHeight;
      if(hero.offsetHeight){
        const r=hero.getBoundingClientRect();
        if(r.bottom>=-5)track.style.setProperty('--shift',motion()?Math.min(32,Math.max(0,-r.top*.11))+'px':'0px');
      }
      fitCurve();if(!length)return;
      const r=journey.getBoundingClientRect();
      const f=reduce.matches?1:clamp((h*.78-r.top)/(r.height*.87),0,1);
      route.style.strokeDashoffset=length*(1-f);
      const point=route.getPointAtLength(length*f);
      dot.style.left=point.x/W*100+'%';dot.style.top=point.y/H*100+'%';
      steps.forEach((el,i)=>el.classList.toggle('reached',f>[.12,.46,.78][i]));
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(scrollPaint)};
    addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
    const follow=document.createElement('div');follow.id='folioPointer';follow.setAttribute('aria-hidden','true');body.append(follow);
    let hot=null,px=0,py=0,x=0,y=0,raf=0,rect,shown=false;
    function clear(){
      if(hot){hot.classList.remove('pointed');['--pitch','--yaw','--pullX','--pullY'].forEach(v=>hot.style.removeProperty(v))}
      hot=null;shown=false;follow.style.opacity=0;cancelAnimationFrame(raf);raf=0;
    }
    function drift(){
      raf=0;
      x+=(px-x)*.27;y+=(py-y)*.27;
      follow.style.transform='translate3d('+x+'px,'+y+'px,0)';
      if(hot && rect){
        const fx=clamp((px-rect.left)/rect.width-.5,-.5,.5),fy=clamp((py-rect.top)/rect.height-.5,-.5,.5);
        hot.style.setProperty('--pitch',-fy*9+'deg');hot.style.setProperty('--yaw',fx*10+'deg');
        hot.style.setProperty('--pullX',fx*15+'px');hot.style.setProperty('--pullY',fy*10+'px');
      }
      if(Math.abs(px-x)+Math.abs(py-y)>.35)raf=requestAnimationFrame(drift);
    }
    document.addEventListener('pointermove',e=>{
      if(!motion()||e.pointerType!=='mouse'||!e.target.closest('#folioHome,#serviceGrid,#customerTabs,#rdcJourney')||e.target.closest('input,select')){
        if(shown)clear();return;
      }
      const next=e.target.closest('#serviceGrid button.box');
      if(next!==hot){clear();hot=next;if(hot){rect=hot.getBoundingClientRect();hot.classList.add('pointed')}}
      px=e.clientX;py=e.clientY;
      if(!shown){shown=true;x=px;y=py;follow.style.opacity='1'}
      follow.classList.toggle('onLink',!!e.target.closest('button,a'));
      if(!raf)raf=requestAnimationFrame(drift);
    },{passive:true});
    addEventListener('scroll',clear,{passive:true});document.addEventListener('pointerout',e=>{if(!e.relatedTarget)clear()});addEventListener('blur',clear);
    document.addEventListener('pointerdown',e=>{
      const tile=e.target.closest('#serviceGrid .box,#folioHome button,#customerTabs .btn,#rdcJourney a,#rdcJourney button');
      if(!tile||!motion())return;
      const wave=document.createElement('i');wave.className='folioTap';wave.setAttribute('aria-hidden','true');
      wave.style.left=e.clientX+'px';wave.style.top=e.clientY+'px';body.append(wave);setTimeout(()=>wave.remove(),590);
      if(e.pointerType!=='mouse'&&tile.hasAttribute('data-s')){tile.classList.add('peek');setTimeout(()=>tile.classList.remove('peek'),500)}
    },{passive:true});
    document.addEventListener('click',e=>{if(e.target.closest('button,a'))clear()},true);
    const dlg=id('modal');
    new MutationObserver(()=>{if(dlg.classList.contains('on'))animate(id('dlg'),[{opacity:.25,transform:'translateY(30px) scale(.94)'},{opacity:1,transform:'none'}],355)}).observe(dlg,{attributes:true,attributeFilter:['class']});
    const enter=()=>{
      if(!active())return;
      if(body.dataset.customerView==='overview'){
        sizeRail();
        tiles.forEach((tile,j)=>animate(tile.firstElementChild,[{transform:'translateX('+(delta(center-j)*spacing)+'px) scale(.55)',opacity:0},{transform:'none',opacity:1}],820,Math.abs(delta(center-j))*55));
        animate(hero.querySelector('h1'),[{opacity:0,transform:'translateY(30px)'},{opacity:1,transform:'none'}],610);
      }else if(body.dataset.customerView==='services'){
        animate(filters,[{opacity:.2,transform:'translateY(12px)'},{opacity:1,transform:'none'}],390);
      }
      schedule();
    };
    refresh=()=>{updateList();requestAnimationFrame(enter)};
    addEventListener('hashchange',()=>requestAnimationFrame(enter));
    reduce.addEventListener('change',()=>{paused=reduce.matches;pauseLabel();clear();schedule()});
    body.classList.add('folioReady');
  }
  new MutationObserver(start).observe(body,{attributes:true,attributeFilter:['data-workspace']});
  start();
})();
