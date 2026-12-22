// RDC / personal drawer, print gallery and scroll choreography. No new network requests.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), body=document.body, profile=$('profileBtn'),
    reduced=(window.rdcMotion||matchMedia('(prefers-reduced-motion: reduce)')), fine=matchMedia('(pointer:fine)');
  if(!profile||$('accountKnob'))return;
  const compact=navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4;
  body.classList.toggle('lowPower',compact);
  const knob=document.createElement('button'), panel=document.createElement('dialog');
  knob.id='accountKnob';knob.type='button';knob.setAttribute('aria-controls','accountSheet');
  knob.setAttribute('aria-expanded','false');knob.setAttribute('aria-haspopup','dialog');
  knob.innerHTML='<span class="tinyRing"><span></span></span><i></i>';
  panel.id='accountSheet';panel.setAttribute('aria-labelledby','sheetName');
  panel.innerHTML=`<div class="sheetHead"><small></small><button type="button" aria-label="Close menu" autofocus>×</button></div>
    <div class="sheetIdentity"><div class="tinyRing"><span></span></div><div><h2 id="sheetName"></h2><p></p></div></div>
    <nav aria-label="Account navigation"></nav><button type="button" id="sheetOut">Sign out</button>`;
  const ring=knob.firstElementChild;
  profile.after(knob);body.append(panel);
  const nav=panel.querySelector('nav');
  function render(){
    const name=profile.dataset.displayName||(body.dataset.workspace==='admin'?'Administrator':'Customer'),pct=profile.dataset.completion;
    const photo=profile.querySelector('img');
    const completion=pct?pct+'% complete':'Manage your profile';
    knob.setAttribute('aria-label',name+' · '+completion+' · Open account menu');
    $('sheetName').textContent=name;panel.querySelector('p').textContent=completion;
    for(const item of [ring,panel.querySelector('.tinyRing')]){
      item.style.setProperty('--fill',(pct||0)+'%');
      item.firstChild.textContent=name.trim().slice(0,1).toUpperCase();
      if(photo)item.firstChild.replaceChildren(photo.cloneNode());
    }
  }
  new MutationObserver(render).observe(profile,{childList:true,attributes:true,attributeFilter:['data-display-name','data-completion']});
  let closing=false;
  async function dismiss(run){
    if(closing||!panel.open)return;
    closing=true;knob.setAttribute('aria-expanded','false');
    if(!reduced.matches&&panel.animate)await panel.animate([{transform:'translateX(0)'},{transform:'translateX(104%)'}],{duration:210,easing:'ease-in'}).finished.catch(()=>{});
    if(panel.open){panel.close();if(run)run()}
    closing=false;
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  panel.querySelector('.sheetHead button').onclick=()=>dismiss();
  panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)dismiss()};
  $('sheetOut').onclick=()=>dismiss(()=>$('logoutBtn').click());
  function menu(){
    const admin=body.dataset.workspace==='admin';
    if(!body.dataset.workspace||panel.open)return;
    panel.dataset.role=body.dataset.workspace;panel.querySelector('small').textContent=admin?'Admin dashboard':'Customer dashboard';
    const entries=admin?[['Dashboard','adminOverview'],['Requests','adminRequests'],['Analytics','adminAnalytics'],['Government portals','adminPortals'],['Mail','adminMail'],['Printing studio','studioPanel'],['Smart Digital Tools','rdcOpenTools']]:
      [['Overview','overviewTab'],['Services','servicesTab'],['Government schemes','#schemes'],['My requests','requestsTab'],['Contact the centre','#contact']];
    nav.replaceChildren();
    for(const [text,target] of [['Profile & security','profileBtn'],...entries]){
      const b=document.createElement('button');b.type='button';b.textContent=text;
      b.onclick=()=>dismiss(()=>{
        if(target.startsWith('#')){if(location.hash===target)$(target.slice(1)).scrollIntoView();else location.hash=target;return}
        const ctrl=$(target);
        if(admin&&document.querySelector('[data-admin-tab="'+target+'"]'))document.querySelector('[data-admin-tab="'+target+'"]').click();
        else ctrl?.click();
      });
      nav.append(b);
    }
    render();panel.showModal();knob.setAttribute('aria-expanded','true');
  }
  knob.onclick=menu;
  // Request history is sourced from the same signed-in listener, not a separate collection.
  const history=document.createElement('details');
  history.className='prefs';history.id='profileHistory';
  history.innerHTML='<summary>Recent requests</summary><div></div><button type="button" class="btn btn-o">Track all requests</button>';
  $('profileDialog').querySelector('.profile-save-row').before(history);
  history.querySelector('button').onclick=()=>{$('profileDialog').close();$('requestsTab').click()};
  function latest(){
    if(body.dataset.workspace!=='customer'){history.hidden=true;history.querySelector('div').replaceChildren();return}
    history.hidden=false;
    const list=history.querySelector('div');list.replaceChildren();
    const rows=Array.from($('customerRequestList').querySelectorAll('article.request')).slice(0,3);
    if(!rows.length)list.textContent=$('customerRequestStatus').textContent;
    for(const row of rows){
      const line=document.createElement('p');
      line.textContent=[row.querySelector('h3')?.textContent,row.dataset.status].filter(Boolean).join(' · ');
      list.append(line);
    }
  }
  const recent=new MutationObserver(latest);
  for(const id of ['customerRequestList','customerRequestStatus'])recent.observe($(id),{childList:true,subtree:true});
  // One scroll position drives the album. Buttons and swipes use that same coordinate.
  let album,track,slides=[],current=-1,active=false,frame=0,ctx,lenis,observed;
  function gallery(){
    album=document.createElement('div');album.className='album';album.setAttribute('role','region');album.setAttribute('aria-label','Print studio services');
    album.innerHTML=`<div class="albumStage"><div class="albumBar"><h2>Print studio</h2><div><button type="button" aria-label="Previous print service">←</button><button type="button" aria-label="Next print service">→</button></div></div><div class="reel"></div><div class="filmLine"><i></i></div></div>`;
    track=album.querySelector('.reel');
    const records=[[18,'PHOTO','#003db7'],[20,'SCAN','#026560'],[10,'PRINT','#521fbb'],[19,'SEAL','#ae3116']];
    for(const [index,title,bg] of records){
      const card=document.querySelector('#serviceGrid [data-s="'+(index>13?index-2:index)+'"]');
      const slide=document.createElement('button');slide.type='button';slide.className='exhibit';slide.style.setProperty('--deep',bg);
      slide.innerHTML='<strong aria-hidden="true"></strong><span></span><b></b>';
      slide.querySelector('strong').textContent=title;
      slide.querySelector('span').append(card.querySelector('.rdcModel').cloneNode());
      slide.querySelector('b').textContent=card.querySelector('h3').textContent+' ↗';
      slide.onclick=()=>{if(!swiped)card.click();swiped=false};
      track.append(slide);slides.push(slide);
    }
    if($('rdcExtras'))$('rdcExtras').querySelector('summary').after(album);else $('rdcCatalog').after(album);
    const bar=album.querySelector('.albumBar');
    const go=n=>{
      n=Math.min(3,Math.max(0,n));if(n===current)return;
      const top=album.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(album.firstChild).top)+(album.offsetHeight-album.firstChild.offsetHeight)*n/3;
      if(lenis)lenis.scrollTo(top,{duration:.56});else scrollTo({top,behavior:'smooth'});
    };
    bar.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>go(current+(i?1:-1)));
    let origin=null,swiped=false;
    track.onpointerdown=e=>{origin=[e.clientX,e.clientY];swiped=false};
    track.onpointercancel=()=>{origin=null};
    track.onpointerup=e=>{
      if(!origin||reduced.matches)return;
      const dx=e.clientX-origin[0],dy=e.clientY-origin[1];origin=null;
      if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){swiped=true;go(current+(dx<0?1:-1));setTimeout(()=>swiped=false,350)}
    };
    album.onkeydown=e=>{if(!reduced.matches&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(current+(e.key==='ArrowLeft'?-1:1))}};
  }
  function position(){
    frame=0;if(!active||!album||document.hidden||$('rdcExtras')?.open===false)return;
    if(reduced.matches||innerHeight<470){slides.forEach(s=>s.inert=false);current=-1;return}
    const r=album.getBoundingClientRect();if(!r.height||r.top>innerHeight*1.3||r.bottom<-160)return;
    const p=Math.max(0,Math.min(1,(parseFloat(getComputedStyle(album.firstChild).top)-r.top)/Math.max(1,r.height-album.firstChild.offsetHeight)));
    const u=p*3,n=Math.floor(u),t=Math.min(1,Math.max(0,(u-n-.23)/.54)),x=n+t*t*(3-2*t),idx=Math.round(x);
    if(idx!==current){
      current=idx;slides.forEach((s,i)=>s.inert=i!==idx);
      album.querySelectorAll('.albumBar button').forEach((b,i)=>b.disabled=idx===(i?3:0));
    }
    track.style.transform='translate3d('+(-100*x)+'%,0,0)';
    album.querySelector('.filmLine i').style.transform='translateX('+x*100+'%)';
    slides.forEach((s,i)=>{const d=Math.max(-1,Math.min(1,i-x));s.style.setProperty('--delta',d);s.style.setProperty('--distance',Math.abs(d))});
  }
  const schedule=()=>{if(active&&!frame&&$('rdcExtras')?.open!==false)frame=requestAnimationFrame(position)};
  function stop(){
    ctx?.revert();ctx=null;lenis?.destroy();lenis=null;observed?.disconnect();
    cancelAnimationFrame(frame);frame=0;active=false;
  }
  function enhance(){
    stop();
    const role=body.dataset.workspace;
    if(panel.open&&(!role||panel.dataset.role!==role)){panel.close();knob.setAttribute('aria-expanded','false')}
    knob.hidden=!role;latest();if(!role)return;
    render();body.classList.add('hasKnob');
    const brand=document.querySelector('header .brand');
    if(brand)brand.setAttribute('href',role==='customer'?'#overview':'#adminPortal');
    if(role==='customer'&&$('rdcCatalog')&&!album)gallery();
    if(album)album.hidden=role!=='customer'||body.dataset.customerView!=='overview';
    active=!!album&&!album.hidden;
    if(!active)return;
    schedule();
    if(window.IntersectionObserver){
      observed=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('sleep',!e.isIntersecting)),{rootMargin:'120px'});
      document.querySelectorAll('#rdcTitle,.virtualStore,.album,.rdcGroup').forEach(e=>observed.observe(e));
    }
    if(reduced.matches)return;
    if(window.Lenis&&fine.matches&&!compact){
      try{lenis=new Lenis({autoRaf:true,lerp:.16,syncTouch:false,prevent:n=>!!n.closest?.('dialog,#modal,.finder,input,textarea,select,[data-lenis-prevent]')||!!document.querySelector('dialog[open],#modal.on')})}catch{lenis=null}
    }
    if(!window.CSS?.supports('animation-timeline: view()')&&window.gsap&&window.ScrollTrigger)try{
      gsap.registerPlugin(ScrollTrigger);
      ctx=gsap.context(()=>{
        gsap.utils.toArray('.rdcGroup h2,#rdcJourney h2,.closingMark').forEach((el,i)=>{
          gsap.fromTo(el,{xPercent:i%2?4:-4,clipPath:'inset(0 0 32% 0)',opacity:.55},{xPercent:0,clipPath:'inset(0% 0% 0% 0%)',opacity:1,ease:'none',scrollTrigger:{trigger:el,start:'top 100%',end:'top 74%',scrub:.25}});
        });
        gsap.fromTo('.albumStage',{scale:.89,borderRadius:64},{scale:1,borderRadius:30,ease:'none',scrollTrigger:{trigger:album,start:'top 92%',end:'top 32%',scrub:true}});
      });
    }catch{ctx?.revert()}
  }
  let lastMode='';
  new MutationObserver(()=>{
    const key=body.dataset.workspace+':'+body.dataset.customerView;
    if(key!==lastMode){lastMode=key;enhance()}
  }).observe(body,{attributes:true,attributeFilter:['data-workspace','data-customer-view']});
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
  addEventListener('pagehide',stop);addEventListener('pageshow',e=>{if(e.persisted)enhance()});
  reduced.addEventListener?.('change',enhance);
  addEventListener('hashchange',()=>{
    if(reduced.matches||body.dataset.workspace!=='customer')return;
    const wipe=document.createElement('div');wipe.className='sweep';body.append(wipe);setTimeout(()=>wipe.remove(),480);
  });
  enhance();
})();
