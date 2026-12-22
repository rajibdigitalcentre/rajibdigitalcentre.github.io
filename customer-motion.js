/* RDC customer view — enhance the existing portal, never its auth state. */
(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const body = document.body, top = id('top'), grid = id('serviceGrid'), tabs = id('customerTabs');
  if (!top || !grid || !tabs || id('folioHome')) return;
  const active = () => body.dataset.workspace === 'customer';
  const reduce = (window.rdcMotion||matchMedia('(prefers-reduced-motion:reduce)'));
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const motion = () => active() && !reduce.matches && !document.hidden;
  const ease = 'cubic-bezier(.18,.76,.2,1)';
  const animate = (el,frames,ms,delay=0) => {
    if (motion() && el && el.animate) el.animate(frames,{duration:ms,delay,easing:ease,fill:'backwards'});
  };
  let mounted=false, refresh=()=>{};
  function start() {
    document.documentElement.classList.toggle('rdcStoreReady',active());
    if(!active()){const cursor=id('folioPointer');if(cursor)cursor.style.opacity=0;return;}
    if(!mounted){ mounted=true; build(); }
    refresh();
  }
  function build(){
    const cards = Array.from(grid.querySelectorAll('button[data-s]'));
    const schemes=Array.from(id('schemeGrid').querySelectorAll('button[data-c]'));
    const allCards=cards.slice(0,12).concat(schemes,cards.slice(12));
    const titleOf=c=>c.querySelector('h3').textContent.trim();
    const art=i=>'<i class="rdcModel" aria-hidden="true" style="background-position:'+((i%5)*100/4)+'% '+(Math.floor(i/5)*100/4)+'%"></i>';
    const palette=['#1051e6','#004de6','#5634c7','#ad4600','#056b9f','#7433c5','#cb3e30','#006d67','#294bc0','#00528d','#006f86','#2254b7','#14704c','#087458','#bb351e','#1152b1','#16745a','#3345ba','#1239a8','#6826cb','#0060a8'];
    const tints=['156,199,255','91,184,255','166,144,255','255,193,70','95,219,255','204,151,255','255,134,110','90,228,189','151,168,255','120,203,255','108,227,228','120,168,255','108,221,149','171,234,110','255,125,100','117,162,255','103,224,169','134,168,255','99,178,255','169,121,255','87,194,255'];
    const order=[1,2,3,13,0,4,5,6,7,8,9,10,11,12,14,15,16,17,18,19,20].filter(i=>allCards[i]);
    const hero=document.createElement('div');
    hero.id='folioHome';hero.setAttribute('role','region');hero.setAttribute('aria-label','Featured services');
    hero.innerHTML=`<div class="deck">
      <div class="deckCopy"><h1></h1><p></p></div>
      <div class="deckActions"><button type="button" class="deckOpen">Start request <i></i></button><a href="#services">All services</a></div>
      <button class="stage" type="button">
        <span class="aura"></span><span class="orbit"></span><span class="base"></span>
        <span class="layerDeck"></span><span class="cast"></span><span class="axis"><span class="object"></span></span>
      </button>
      <div class="deckNav"><button class="prevDeck" aria-label="Previous service"></button><div class="miniList"></div><button class="nextDeck" aria-label="Next service"></button></div>
      <button class="folioPause" type="button"></button>
      </div>`;
    top.prepend(hero);
    id('quickFind').setAttribute('aria-label','Quick Find');
    const get=s=>hero.querySelector(s), deck=get('.deck'),stage=get('.stage'),obj=get('.object'),copy=get('.deckCopy'),pause=get('.folioPause');
    const cycle=i=>(i%order.length+order.length)%order.length;
    let pos=0,paused=reduce.matches,near=true,hold=false,last=0,drag=null,block=false;
    // Second, scroll-controlled scene. Each plinth reuses the original form button.
    const titleBar=document.createElement('div');
    titleBar.id='rdcTitle';
    titleBar.innerHTML='<h2><span>Rajib</span> <span>Digital</span> <span>Centre</span></h2><a href="#contact"><i></i>Sandelerbil, Hingalganj <b aria-hidden="true"></b></a>';
    hero.before(titleBar);
    const room=document.createElement('div');
    room.className='rdcRoom';room.setAttribute('aria-hidden','true');
    room.innerHTML='<strong aria-hidden="true"></strong><div class="rdcShelf"></div><div class="rdcChoice"><button type="button" aria-label="Previous service">‹</button><button type="button"></button><button type="button" aria-label="Next service">›</button></div><div class="rdcRoomLinks"><button type="button">Start request</button><a href="#services">All services</a></div>';
    deck.append(room);
    const shelf=get('.rdcShelf'),word=get('.rdcRoom strong'),choice=get('.rdcChoice').children;
    const firstScene=[get('.deckCopy'),get('.deckActions'),stage,get('.deckNav')];
    const cue=document.createElement('button');
    cue.type='button';cue.className='rdcExplore';cue.textContent='Scroll to explore';hero.append(cue);
    cue.onclick=()=>{
      const stop=scrollY+hero.getBoundingClientRect().bottom-deck.offsetHeight-76;
      window.scrollTo({top:stop,behavior:reduce.matches?'auto':'smooth'});
    };
    room.addEventListener("click",e=>{if(!scene&&e.target===room)cue.click()});
    const sceneControls=room.querySelectorAll('button,a');
    sceneControls.forEach(el=>el.tabIndex=-1);
    let scene=false,swipe=null,swiped=false;
    const plinths=[-2,-1,0,1,2].map(step=>{
      const el=document.createElement('button');el.type='button';
      el.onclick=e=>{if(!swiped||!e.detail)step?change(step):launch();swiped=false};
      shelf.append(el);return el;
    });
    choice[0].onclick=()=>change(-1);choice[1].onclick=launch;choice[2].onclick=()=>change(1);
    get('.rdcRoomLinks button').onclick=launch;
    shelf.onpointerdown=e=>{
      if(e.isPrimary&&e.button===0){swipe=[e.clientX,e.clientY,e.pointerId];swiped=false;last=Date.now()}
    };
    shelf.onpointercancel=()=>{swipe=null;shelf.style.transform=''};
    shelf.onpointermove=e=>{
      if(!swipe||swipe[2]!==e.pointerId)return;
      const dx=e.clientX-swipe[0];
      if(Math.abs(dx)>10)swiped=true;
      if(motion())shelf.style.transform='translateX('+clamp(dx*.35,-55,55)+'px)';
    };
    addEventListener('pointerup',e=>{
      if(!swipe||swipe[2]!==e.pointerId)return;
      const dx=e.clientX-swipe[0];
      if(Math.abs(dx)>Math.max(26,Math.abs(e.clientY-swipe[1]))){swiped=true;change(dx<0?1:-1)}
      swipe=null;shelf.style.transform='';
    },true);
    function displayRoom(name,dir,i){
      const label=['FORMS','MOBILE','DTH','ELECTRICITY','AADHAAR','PAN','VOTER','BANKING','SCHOLARSHIP','TICKETS','PRINT','SERVICES','ANNAPURNA','AGRISTACK','GAS','LIC','RATION','AEPS','PHOTOS','LAMINATE','SCAN'];
      const key=name.split(/[ &/()–-]+/).filter(x=>x.length>=3).sort((a,b)=>b.length-a.length)[0]||name;
      word.textContent=(label[i]||key).toUpperCase();
      word.style.fontSize='min('+Math.min(19,131/word.textContent.length)+'vw,'+Math.min(215,1410/word.textContent.length)+'px)';
      choice[1].textContent=name;
      room.style.setProperty('--color',palette[i]);
      if(scene)animate(word,[{opacity:0,transform:'translateX('+dir*18+'%)'},{opacity:1,transform:'none'}],550);
      plinths.forEach((el,j)=>{
        const index=order[cycle(pos+j-2)];
        el.innerHTML=art(index);
        el.setAttribute('aria-label',(j===2?'Start request: ':'Show ')+titleOf(allCards[index]));
        if(scene)animate(el,[{opacity:.3,transform:'translateX('+dir*64+'%) scale(.6) rotate('+dir*18+'deg)'},{opacity:1,transform:'none'}],570,Math.abs(j-2)*44);
      });
    }
    function setScene(next){
      if(next===scene)return;
      scene=next;
      sceneControls.forEach(el=>el.tabIndex=next?0:-1);
      const refocus=(next?firstScene.some(el=>el.contains(document.activeElement)):room.contains(document.activeElement));
      if(refocus||document.activeElement===cue)pause.focus({preventScroll:true});
      firstScene.forEach(el=>{el.style.visibility=next?'hidden':''});
      room.setAttribute('aria-hidden',String(!next));deck.classList.toggle('second',next);
      if(next){rest();last=Date.now()}
    }
    const thumbs=[-2,-1,0,1,2].map(step=>{
      const b=document.createElement('button');b.type='button';b.onclick=()=>step?change(step):launch();get('.miniList').append(b);return b;
    });
    function launch(){allCards[order[pos]].click()}
    function change(step,auto=false){
      if(!auto) last=Date.now();
      pos=cycle(pos+step);
      const i=order[pos],card=allCards[i],name=titleOf(card),dir=step<0?-1:1;
      const title=get('h1');
      title.textContent=name;displayRoom(name,dir,i);
      title.className=name.length>20?'long':'';
      get('.deckCopy p').textContent=i===12||i===13?'Government scheme · '+card.querySelector('.fee').textContent:card.querySelector('span:not(.skiper-arrow)').textContent;
      stage.setAttribute('aria-label','Start request: '+name);
      get('.deckOpen').setAttribute('aria-label','Start request: '+name);
      deck.style.backgroundColor=palette[i];hero.style.setProperty('--tint',tints[i]);
      obj.innerHTML=art(i);
      animate(obj,[{opacity:0,transform:'translate3d('+dir*68+'%,5%,0) rotateY('+dir*80+'deg) rotateZ(24deg) scale(.52)'},{opacity:1,transform:'translate3d(-3%,-3%,0) rotateY(-9deg) scale(1.04)',offset:.74},{opacity:1,transform:'none'}],790);
      animate(get('.layerDeck'),[{transform:'translateY(120%) scale(.6)',opacity:0},{transform:'translateY(-94%) scale(1)',opacity:1,offset:.52},{transform:'none',opacity:.55}],1080);
      animate(copy,[{opacity:0,transform:'translateY(30px)'},{opacity:1,transform:'none'}],510);
      animate(get('.aura'),[{opacity:.3,transform:'scale(.65)'},{opacity:1,transform:'none'}],680);
      thumbs.forEach((b,j)=>{
        const n=order[cycle(pos+j-2)];
        b.innerHTML=art(n);b.setAttribute('aria-label',(j===2?'Open ':'Show ')+titleOf(allCards[n]));
        b.setAttribute('aria-current',String(j===2));
        animate(b.firstChild,[{opacity:.1,transform:'translateX('+dir*48+'%) scale(.8)'},{opacity:1,transform:'none'}],460,j*28);
      });
    }
    change(0,true);
    get('.prevDeck').onclick=()=>change(-1);
    get('.nextDeck').onclick=()=>change(1);
    get('.deckOpen').onclick=launch;
    stage.onclick=e=>{if(!block||!e.detail)launch();block=false};
    hero.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowRight'?1:-1)}
    };
    hero.onpointerenter=e=>{if(e.pointerType==='mouse')hold=true};
    hero.onpointerleave=()=>{hold=false;if(!drag)rest()};
    let swayFrame=0,swayX=0,swayY=0,swayDelta=0;
    const axis=get('.axis');
    function rest(){cancelAnimationFrame(swayFrame);swayFrame=0;stage.classList.remove("reveal");axis.style.removeProperty('--sway')}
    stage.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      drag={x:e.clientX,y:e.clientY,id:e.pointerId};block=false;last=Date.now();
      if(motion())stage.classList.add("reveal");
      try{stage.setPointerCapture(e.pointerId)}catch(_){}
    };
    stage.onpointermove=e=>{
      swayDelta=drag&&drag.id===e.pointerId?e.clientX-drag.x:0;
      if(Math.abs(swayDelta)>8)block=true;
      if(!motion())return;
      swayX=e.clientX;swayY=e.clientY;
      if(!swayFrame)swayFrame=requestAnimationFrame(()=>{
        swayFrame=0;
        const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
        const fx=clamp((swayX-r.left)/r.width-.5,-.5,.5),fy=clamp((swayY-r.top)/r.height-.5,-.5,.5);
        stage.classList.add('reveal');
        axis.style.setProperty('--sway','translate3d('+clamp(swayDelta*.63+fx*32,-115,115)+'px,'+fy*22+'px,0) rotateX('+-fy*26+'deg) rotateY('+fx*48+'deg) rotateZ('+fx*12+'deg)');
      });
    };
    stage.onpointerleave=()=>{if(!drag)rest()};
    stage.onpointercancel=stage.onpointerup=stage.onlostpointercapture=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;
      if(e.type==='pointerup'&&Math.abs(dx)>28&&Math.abs(dx)>Math.abs(e.clientY-drag.y)){block=true;change(dx<0?1:-1)}
      drag=null;rest();
    };
    const pauseLabel=()=>{
      pause.setAttribute('aria-label',paused?'Play carousel':'Pause carousel');
      hero.classList.toggle('still',paused);
    };
    pauseLabel();pause.onclick=()=>{paused=!paused;pauseLabel();last=Date.now()};
    setInterval(()=>{
      if(!paused&&motion()&&near&&!hold&&!drag&&!swipe&&body.dataset.customerView==='overview'&&Date.now()-last>4800&&!id('modal').classList.contains('on')&&!document.querySelector('dialog[open]')&&(!hero.contains(document.activeElement)||document.activeElement===pause)) change(1,true);
    },5200);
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
    const recharge=document.createElement('button');
    recharge.type='button';recharge.textContent='Recharge';chips.insertBefore(recharge,navs[1]);
    recharge.onclick=()=>{search.value='Recharge';select.value='';search.dispatchEvent(new Event('input'))};
    navs.forEach(b=>b.addEventListener('click',()=>{
      if(search.value==='Recharge'){search.value='';search.dispatchEvent(new Event('input'))}
    }));
    function peek(el,ms){
      if(!motion())return;
      el.classList.add('peek');clearTimeout(el.peekTimer);
      el.peekTimer=setTimeout(()=>el.classList.remove('peek'),ms);
    }
    const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
      for(const e of entries){
        const el=e.target;
        if(el===hero){near=e.isIntersecting;hero.classList.toggle('away',!near);continue}
        el.classList.toggle('nearby',e.isIntersecting);
        if(!active()||!e.isIntersecting)continue;
        if(el.classList.contains('box')){
          if(el.closest('.compactList .miniGroup')){
            if(!el.classList.contains('rowSeen')){
              el.classList.add('rowSeen');
              animate(el.querySelector('.folioLine'),[{opacity:.2,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],410);
            }
            continue;
          }
          peek(el,1050);
          animate(el.querySelector('.modelPod'),[{opacity:.18,transform:'perspective(520px) translateY(24px) rotateX(-40deg) scale(.74)'},{transform:'none',opacity:1}],630,(Number(el.dataset.s)||0)%3*55);
        }else if(!el.classList.contains('folioSeen')){
          el.classList.add('folioSeen');
          animate(el,[{opacity:.1,transform:'translateY(26px)'},{opacity:1,transform:'none'}],540);
        }
      }
    },{threshold:.2}):null;
    if(observer)observer.observe(hero);
    allCards.forEach((card,i)=>{
      const orig=card.querySelector('.ico'),desc=card.querySelector('span'),title=card.querySelector('h3'),action=card.querySelector('b');
      const pod=document.createElement('div');pod.className='modelPod';
      pod.setAttribute('aria-hidden','true');
      pod.innerHTML='<i class="podRing"></i><i class="podStand"></i><i class="podObject">'+art(i)+'</i>';
      card.style.setProperty('--tint',tints[i]||tints[0]);card.style.setProperty('--tone',palette[i]);
      orig.replaceWith(pod);
      if(card.hasAttribute('data-s')){
        desc.classList.add('folioDesc');
        const line=document.createElement('div');line.className='folioLine';
        line.append(title,action);card.insertBefore(line,desc);
        action.setAttribute('aria-hidden','true');
        card.setAttribute('aria-label',title.textContent+' — '+desc.textContent);
      }
      if(observer)observer.observe(card);
    });
    const go=document.createElement('a');go.href='#schemes';go.className='goSchemes';go.textContent='Government schemes';
    services.querySelector('.head').append(go);
    if(observer)top.querySelectorAll('.head,#contact .cbox').forEach(el=>observer.observe(el));
    function results(){
      navs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===select.selectedIndex&&search.value!=='Recharge')));
      recharge.setAttribute('aria-pressed',String(search.value==='Recharge'));
      const needle=search.value.trim().toLowerCase();
      schemes.forEach(c=>c.hidden=!!select.value||!c.textContent.toLowerCase().includes(needle));
      id('schemes').hidden=schemes.every(c=>c.hidden);
      const shown=allCards.filter(c=>!c.hidden);
      id('serviceEmpty').hidden=shown.length!==0;
      if(!id('schemes').hidden)id('schemeGrid').style.setProperty('--visible',schemes.filter(c=>!c.hidden).length);
      
      count.textContent=shown.length+(shown.length===1?' service':' services');
      shown.slice(0,6).forEach((c,i)=>animate(c.querySelector('.modelPod'),[{opacity:.25,transform:'translateY(14px) scale(.94)'},{opacity:1,transform:'none'}],370,i*32));
    }
    search.addEventListener('input',results);select.addEventListener('change',results);results();
    go.addEventListener('click',resetSearch);
    function resetSearch(){search.value='';select.value='';search.dispatchEvent(new Event('input'))}
    addEventListener('hashchange',()=>{if(location.hash==='#schemes')resetSearch()});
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
    links.innerHTML='<a href="#schemes">Government schemes</a><a href="#contact">Contact the centre</a>';
    const chat=id('waHero');
    if(chat)links.append(chat);
    services.querySelector('.wrap').append(links);links.firstElementChild.addEventListener('click',resetSearch);
    body.classList.add('folioReady');
    const catalog=document.createElement('div');
    catalog.id='rdcCatalog';services.before(catalog);catalog.append(services,id('schemes'));
    // Opening scene and the service directory. Uses the same service buttons, not copies.
    titleBar.innerHTML=`
      <div class="rdcWelcome">
        <div class="rdcBrandBlock">
          <h2><span>Rajib</span> <span>Digital Centre</span></h2>
          <div class="rdcCalls">
            <a href="#services">Browse services <i></i></a>
            <a href="https://wa.me/919564185647" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </div>
        <div class="rdcSpace" aria-hidden="true"><div class="rdcFloat">
          <div class="rdcOrbit"></div><div class="rdcOrbit"></div><div class="rdcComputer"></div>
          ${[1,5,3,0].map((n,j)=>'<div class="rdcSat sat'+j+'">'+art(n)+'</div>').join('')}
        </div></div>
      </div>
      <div class="rdcContactStrip">
        <a href="tel:+919564185647"><small>Call us</small>+91 95641 85647</a>
        <a href="mailto:info@rajibdigital.cyou"><small>Email</small>info@rajibdigital.cyou</a>
        <a href="#contact"><small>Visit the centre</small>13 No. Sandelerbil Uttar Colony, Hingalganj <i></i></a>
      </div>`;
    const directory=document.createElement('nav');
    directory.className='rdcJump';directory.setAttribute('aria-label','Browse by service');
    titleBar.after(directory);
    const groups=[
      ['Recharge','Mobile & DTH recharge',[1,2],'#1657d9','64,141,255'],
      ['Utility bills','Bills & premiums',[3,14,15],'#9c4c00','255,163,40'],
      ['ID cards','Identity documents',[4,5,6],'#7040cc','161,112,255'],
      ['Applications','Forms & certificates',[0,8,16],'#097360','58,205,177'],
      ['Banking','Cash & transfers',[7,17],'#076056','77,215,191'],
      ['Travel & more','Travel & more',[9,11],'#2146b4','87,157,255'],
      ['Print studio','Print, photo & scan',[10,18,19,20],'#045ba3','63,184,253'],
      ['Govt. schemes','Government schemes',[12,13],'#0b7143','96,206,121']
    ];
    const shelves=groups.map(([short,title,indices,tone,hue],i)=>{
      const isScheme=i===groups.length-1;
      const row=isScheme?id('schemes'):document.createElement('div');
      row.classList.add('rdcGroup');if(i>0&&!isScheme)row.classList.add('miniGroup');
      row.style.setProperty('--groupTone',tone);row.style.setProperty('--hue',hue);
      if(!isScheme){
        row.id='rdcGroup'+i;row.setAttribute('role','region');row.setAttribute('aria-label',title);
        const heading=document.createElement('h2');heading.textContent=title;
        const list=document.createElement('div');list.className='rdcGroupList';
        row.append(heading,list);grid.append(row);
        indices.forEach(n=>list.append(allCards[n]));
      }
      const jump=document.createElement('button');
      jump.type='button';jump.innerHTML='<div>'+art(indices[0])+'</div>'+short;
      jump.style.setProperty('--hue',hue);jump.setAttribute('aria-controls',row.id);
      jump.onclick=()=>{
        {search.value='';select.value='';search.dispatchEvent(new Event('input'))}
        row.tabIndex=-1;row.focus({preventScroll:true});
        row.scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'start'});
      };
      directory.append(jump);
      return row;
    });
    function arrange(){
      shelves.slice(0,-1).forEach(row=>{
        const visible=row.querySelectorAll('button:not([hidden])').length;
        row.hidden=!visible;
        row.style.setProperty('--columns',String(Math.max(1,visible)));
      });
    }
    search.addEventListener('input',arrange);select.addEventListener('change',arrange);arrange();

    // Keep the original controls and artwork; the view switch only changes layout.
    const layout=document.createElement('div');layout.className='rdcLayout';
    layout.innerHTML='<button type="button" aria-pressed="true" aria-label="Compact service rows"><svg viewBox="0 0 20 20"><path d="M3 5h2m3 0h9M3 10h2m3 0h9M3 15h2m3 0h9"/></svg>List</button><button type="button" aria-pressed="false" aria-label="Large service cards"><svg viewBox="0 0 20 20"><path d="M3 3h5v5H3zm9 0h5v5h-5zM3 12h5v5H3zm9 0h5v5h-5z"/></svg>Cards</button>';
    filters.before(layout);
    grid.classList.add('compactList');
    Array.from(layout.children).forEach((b,i)=>b.onclick=()=>{
      if(b.getAttribute('aria-pressed')==='true')return;
      grid.classList.toggle('compactList',!i);
      Array.from(layout.children).forEach(t=>t.setAttribute('aria-pressed',String(b===t)));
      animate(grid,[{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'none'}],320);
      schedule();requestAnimationFrame(()=>window.ScrollTrigger?.refresh());
    });
    const extra=document.createElement('details');
    extra.id='rdcExtras';extra.innerHTML='<summary>Print gallery &amp; request guide</summary>';
    catalog.after(extra);extra.append(journey);
    extra.ontoggle=()=>requestAnimationFrame(()=>{window.ScrollTrigger?.refresh();window.dispatchEvent(new Event('scroll'))});
    const kit=document.createElement('details');kit.className='docKit';
    kit.innerHTML='<summary>Check your documents</summary><div class="kitBox"><select aria-label="Select a government scheme"></select><div class="kitRows"></div><output aria-live="polite"></output><button type="button">Start application ↗</button></div>';
    const pick=kit.querySelector('select'),checks=kit.querySelector('.kitRows'),counter=kit.querySelector('output');
    const packed=schemes.map(()=>new Set());
    schemes.forEach((el,j)=>pick.add(new Option(titleOf(el),String(j))));
    function checklist(){
      const n=pick.selectedIndex,required=schemes[n].querySelectorAll('li');
      function progress(){counter.textContent=packed[n].size+' of '+required.length+' items checked'}
      checks.replaceChildren();
      required.forEach((li,k)=>{
       const l=document.createElement('label'),c=document.createElement('input');
       c.type='checkbox';c.checked=packed[n].has(k);
       c.onchange=()=>{if(c.checked)packed[n].add(k);else packed[n].delete(k);progress()};
       l.append(c,li.textContent);checks.append(l);
      });progress();
    }
    pick.onchange=checklist;checklist();
    kit.querySelector('button').onclick=()=>{const c=schemes[pick.selectedIndex];if(c.hidden)resetSearch();c.click()};
    id('schemeGrid').after(kit);
    kit.ontoggle=()=>{if(kit.open)animate(kit.lastChild,[{opacity:.15,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],330)};
    // Read only the signed-in dashboard's own avatar, completeness and request counts.
    const person=id('profileBtn'),records=id('customerRequestList');
    const account=document.createElement('section');
    account.id='rdcAccount';
    account.innerHTML=`<div class="rdcMe"><div class="rdcPortrait" aria-hidden="true"></div>
      <div><h2>My profile</h2><strong></strong><p></p></div></div>
      <div class="rdcStats"><div><b>–</b>Requests</div><div><b>–</b>Open</div><div><b>–</b>Completed</div></div>
      <div class="rdcAccountBtns"><button type="button">Edit profile</button><a href="#myRequests">My requests <i></i></a></div>`;
    hero.after(account);
    const edit=account.querySelector('button');
    const portrait=account.querySelector('.rdcPortrait'),stats=account.querySelectorAll('.rdcStats b');
    const modalProfile=id('profileDialog');
    function paintAccount(){
      if(!active()||!person)return;
      const name=person.dataset.displayName||'Customer';
      const img=person.querySelector('img');
      portrait.textContent=Array.from(name.trim())[0].toUpperCase();
      if(img)portrait.replaceChildren(img.cloneNode(true));
      const pct=person.dataset.completion;
      portrait.style.setProperty('--pct',(pct||0)+'%');
      account.querySelector('strong').textContent=name;
      account.querySelector('p').textContent=pct?pct+'% complete':'Manage your details';
      const rows=records?Array.from(records.querySelectorAll('article.request')):[];
      const status=id('customerRequestStatus');
      const busy=status&&/loading|unavailable/i.test(status.textContent);
      const counts=[rows.length,rows.filter(c=>['New','Approved','In progress'].includes(c.dataset.status)).length,rows.filter(c=>c.dataset.status==='Completed').length];
      stats.forEach((el,i)=>el.textContent=busy?'–':String(counts[i]));
    }
    const accountObserver=new MutationObserver(paintAccount);
    [person,records,id('customerRequestStatus')].filter(Boolean).forEach(node=>accountObserver.observe(node,{childList:true,attributes:node===person}));
    paintAccount();
    edit.onclick=()=>person.click();
    if(modalProfile)new MutationObserver(()=>{
      if(modalProfile.open&&active())animate(modalProfile,[{opacity:.2,transform:'translateY(28px) scale(.95)'},{opacity:1,transform:'none'}],470);
    }).observe(modalProfile,{attributes:true,attributeFilter:['open']});

    const constellation=titleBar.querySelector('.rdcFloat');
    const satellites=titleBar.querySelectorAll('.rdcSat');
    const travel=[[-84,-80],[104,-68],[-102,58],[85,66]];
    const clock=(v)=>clamp(v,0,1);
    const gently=el=>animate(el,[{opacity:.1,transform:'perspective(950px) rotateX(13deg) translateY(64px) scale(.94)'},{opacity:1,transform:'none'}],760);
    if(window.IntersectionObserver){
      const rolls=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting||!motion())continue;
          const el=entry.target;
          if(el===directory){
            Array.from(el.children).forEach((b,i)=>animate(b,[{opacity:0,transform:'translateY(38px) rotate(-6deg)'},{opacity:1,transform:'none'}],560,52*i));
          }else if(el===hero){
            animate(deck,[{opacity:.3,transform:'perspective(1100px) rotateX(-8deg) scale(.91)'},{opacity:1,transform:'none'}],710);
          }else if(el.matches('.compactList .miniGroup')){
            if(!el.classList.contains('rowShown')){
              el.classList.add('rowShown');animate(el,[{opacity:.4,transform:'translateY(14px)'},{opacity:1,transform:'none'}],420);
            }
          }else{
            gently(el);
            const objects=el.querySelectorAll('.rdcStats div,.rdcPortrait,.cbox,.rdcGroupList .box,.scheme');
            objects.forEach((b,j)=>animate(b,[{opacity:.1,transform:'translate3d('+(j%2?30:-30)+'px,48px,0) rotate('+(j%2?4:-4)+'deg) scale(.93)'},{opacity:1,transform:'none'}],680,90+j*100));
          }
        }
      },{threshold:.085});
      [hero,directory,account,...shelves,id('contact'),journey].filter(Boolean).forEach(el=>rolls.observe(el));
    }
    // Compute positions once per frame, before any style writes.
    const timeline=window.CSS?.supports('animation-timeline: view()');
    const panels=shelves.map(row=>({row,stands:[...row.querySelectorAll('.podStand')],mini:row.classList.contains('miniGroup')}));
    let leanFrame=0,leanX=0,leanY=0;
    titleBar.onpointermove=titleBar.onpointerdown=e=>{
      if(!motion())return;
      leanX=e.clientX;leanY=e.clientY;
      if(!leanFrame)leanFrame=requestAnimationFrame(()=>{
        leanFrame=0;
        const r=titleBar.getBoundingClientRect();if(!r.width||!r.height)return;
        constellation.style.transform='perspective(900px) rotateY('+((leanX-r.left)/r.width-.5)*25+'deg) rotateX('+(.5-(leanY-r.top)/r.height)*19+'deg)';
      });
    };
    titleBar.onpointerleave=titleBar.onpointercancel=titleBar.onpointerup=()=>{
      cancelAnimationFrame(leanFrame);leanFrame=0;constellation.style.transform='';
    };
    const contact=id('contact');
    if(contact){
      const boxes=contact.querySelectorAll('.cbox');
      if(boxes.length===2){
        const call=document.createElement('a'),maps=document.createElement('a');
        call.href='tel:+919564185647';call.textContent='Call the centre';
        maps.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(boxes[1].querySelector('p').textContent);
        maps.target='_blank';maps.rel='noopener';maps.textContent='View address on map';
        call.className=maps.className='rdcContactAction';
        boxes[0].append(call);boxes[1].append(maps);
      }
    }
    const shop=document.createElement('div');
    shop.className='virtualStore';
    shop.innerHTML=`<h2>Virtual Store</h2><span class="storeCaption" aria-hidden="true"></span>
      <span class="storeScene" aria-hidden="true"><span class="modelStore"></span><span class="featureDisc"></span></span>
      <button class="shopToggle" type="button" aria-label="Pause store animation"></button>`;
    const caption=shop.querySelector('.storeCaption'),toggle=shop.querySelector('.shopToggle'),disc=shop.querySelector('.featureDisc');
    const sequence=[18,1,6,2,10,13,20,19].filter(n=>allCards[n]);
    let slideNo=0,visible=!window.IntersectionObserver,stopStore=false,typeTimer=0,storeOn=false;
    function writeSlide(){
      const n=sequence[slideNo],title=titleOf(allCards[n]);
      slideNo=(slideNo+1)%sequence.length;
      disc.innerHTML=art(n);
      const swatch=disc.firstElementChild;
      animate(swatch,[{opacity:0,transform:'translate(15%,22%) scale(.35) rotate(18deg)'},{opacity:1,transform:'scale(1.05) rotate(-4deg)',offset:.77},{transform:'none'}],690);
      let caret=0;
      function letter(){
        caption.textContent=title.slice(0,++caret);
        typeTimer=caret<title.length?setTimeout(letter,59):setTimeout(writeSlide,3300);
      }
      letter();
    }
    function runShop(){
      const run=visible&&!stopStore&&motion();
      shop.classList.toggle('storeHold',!run);
      toggle.hidden=reduce.matches;
      toggle.setAttribute('aria-label',stopStore?'Play store animation':'Pause store animation');
      toggle.classList.toggle('play',stopStore);
      if(run===storeOn)return;
      storeOn=run;clearTimeout(typeTimer);
      if(run)writeSlide();
      else if(slideNo||caption.textContent)caption.textContent=titleOf(allCards[sequence[(slideNo+sequence.length-1)%sequence.length]]);
    }
    caption.textContent=titleOf(allCards[sequence[0]]);disc.innerHTML=art(sequence[0]);
    toggle.onclick=()=>{stopStore=!stopStore;runShop()};
    if(window.IntersectionObserver)new IntersectionObserver(([e])=>{visible=e.isIntersecting;runShop()}).observe(shop);
    document.addEventListener('visibilitychange',runShop);
    reduce.addEventListener?.('change',runShop);
    runShop();
    const foot=document.createElement('div');foot.className='closingMark';
    const logo=document.querySelector('header .logo img').cloneNode(true);logo.alt='';
    foot.append(logo,document.createTextNode('Rajib Digital Centre'));
    const details=document.createElement('small');details.textContent='+91 95641 85647  ·  info@rajibdigital.cyou';
    foot.append(details);top.append(shop,foot);
    const artNodes=allCards.map(el=>el.querySelector('.podObject .rdcModel'));
    let previousP=-1;
    const largeCards=allCards.map((node,i)=>({node,art:artNodes[i],mini:!!node.closest('.miniGroup'),dir:i%2?1:-1}));
    const poster=shop.querySelector('.storeScene');
    let oldDrop=-1;
    function showroomPaint(h){
      const live=motion(),overview=body.dataset.customerView==='overview',compact=grid.classList.contains('compactList');
      const rect=overview?hero.getBoundingClientRect():null,dh=overview?deck.offsetHeight:0;
      const p=live&&dh&&rect.height>dh+8?clock(((h<=560?10:76)-rect.top)/(rect.height-dh)):0;
      const title=live&&overview?titleBar.getBoundingClientRect():null;
      const shopRect=live&&visible?shop.getBoundingClientRect():null;
      if(live){
        for(const panel of panels){
          panel.bounds=compact&&panel.mini&&timeline?null:panel.row.getBoundingClientRect();
        }
        for(const c of largeCards){
          c.bounds=(!compact||!c.mini)&&(c.node.classList.contains('nearby')||!window.IntersectionObserver)?c.node.getBoundingClientRect():null;
        }
      }
      if(p!==previousP){
        const split=Math.min(p/.47,1),rise=clock((p-.4)/.39);
        setScene(rise>=.997);
        cue.style.visibility=p>.04?'hidden':'';
        cue.style.opacity=String(clock(1-p*2));
        room.style.visibility=rise?'visible':'hidden';
        room.style.transform='translate3d(0,'+(100-rise*100)+'%,0)';
        if(previousP<.79||p<.79)shelf.style.setProperty('--zoom',String(.48+.52*rise));
        if(previousP<.47||p<.47)stage.style.setProperty('--split',String(split));
        previousP=p;
      }
      if(!live){
        if(oldDrop!==-1){
          titleBar.style.removeProperty('--fall');satellites.forEach(n=>n.style.transform='');
          artNodes.forEach(el=>el.style.transform='');oldDrop=-1;
        }
        return;
      }
      if(title?.height&&title.bottom>0){
        const drop=clock((145-title.top)/title.height);
        if(drop!==oldDrop){
          oldDrop=drop;
          titleBar.style.setProperty('--fall',String(drop));
          satellites.forEach((el,i)=>{el.style.transform='translate3d('+drop*travel[i][0]+'px,'+drop*travel[i][1]+'px,0) rotate('+drop*(i%2?78:-65)+'deg)'});
        }
      }
      for(const panel of panels){
        const b=panel.bounds;
        if(!b?.height||b.bottom<0||b.top>h)continue;
        const val=String(clock((h-b.top)/(h+b.height)));
        if(timeline)panel.stands.forEach(n=>n.style.setProperty('--pass',val));
        else panel.row.style.setProperty('--pass',val);
      }
      if(shopRect?.height&&shopRect.top<h&&shopRect.bottom>0){
        poster.style.setProperty('--roll',String(clock((h-shopRect.top)/(h+shopRect.height))-.5));
      }
      for(const c of largeCards){
        const b=c.bounds;
        if(!b?.width||b.bottom<-20||b.top>h+20)continue;
        const t=clamp((b.top+b.height*.5-h*.5)/h,-.62,.62);
        c.art.style.transform='translateY('+t*19+'%) rotate('+c.dir*t*25+'deg)';
      }
    }

    // Bend the actual brand artwork, then fly it into the original masthead.
    function openStore(){
      const logo=document.querySelector('header .logo img');
      if(!motion()||!logo||!logo.naturalWidth||!logo.animate||scrollY>8||body.dataset.customerView!=='overview')return;
      const splash=document.createElement('div'),canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');if(!ctx)return;
      const modest=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4||innerWidth<760;
      const strips=modest?42:72;
      canvas.width=canvas.height=modest?288:432;
      ctx.scale(canvas.width/576,canvas.height/576);splash.id='rdcCurtain';
      splash.setAttribute('aria-hidden','true');const type=document.createElement('strong');type.textContent='Rajib Digital Centre';
      splash.append(canvas,type);body.append(splash);
      const target=logo.getBoundingClientRect(),from=canvas.getBoundingClientRect();
      const dx=target.left+target.width/2-innerWidth/2,dy=target.top+target.height/2-innerHeight/2;
      const transition=canvas.animate([
        {transform:'scale(.72,1.07) translateY(-10%)',offset:0},
        {transform:'scale(1.1,.81) translateY(6%)',offset:.21},
        {transform:'scale(.97,1.04)',offset:.35},
        {transform:'scale(1)',offset:.49},
        {transform:'translate('+dx+'px,'+dy+'px) scale('+Math.max(.08,target.width/(from.width*.8))+')',offset:1}
      ],{duration:1190,easing:'cubic-bezier(.4,.08,.34,1)',fill:'forwards'});
      let frame,disposed=false;
      const interactions=['keydown','pointerdown','wheel','scroll','hashchange','pagehide'];
      function dismiss(){
        if(disposed)return;disposed=true;
        cancelAnimationFrame(frame);transition.cancel();splash.remove();
        interactions.forEach(k=>window.removeEventListener(k,dismiss));
      }
      interactions.forEach(k=>window.addEventListener(k,dismiss,{passive:true}));
      setTimeout(dismiss,1260);
      const slice=logo.naturalWidth/strips,delta=448/strips;
      function bend(){
        if(disposed)return;
        if(!motion()){dismiss();return}
        const time=transition.currentTime||0,phase=Math.min(1,time/740);
        const wave=Math.sin(phase*Math.PI)*42;
        ctx.clearRect(0,0,576,576);
        for(let j=0;j<strips;j++){
          const y=64+wave*Math.sin(j/strips*5.4-7.8*phase);
          ctx.drawImage(logo,slice*j,0,slice,logo.naturalHeight,64+delta*j,y,delta+.6,448);
        }
        if(phase<1)frame=requestAnimationFrame(bend);
      }
      bend();
      setTimeout(()=>{
        if(disposed||!motion())return;
        animate(constellation,[{opacity:0,transform:'translateY(80px) scale(.3) rotate(19deg)'},{opacity:1,transform:'none'}],870,140);
        animate(titleBar.querySelector('.rdcContactStrip'),[{opacity:0,transform:'translateY(50px)'},{opacity:1,transform:'none'}],640,240);
        const pop=[{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'none'}];
        titleBar.querySelectorAll('span').forEach((el,i)=>animate(el,pop,500,100+i*76));
        animate(get('.aura'),[{transform:'scale(.1)',opacity:.1},{transform:'scale(1.08)',opacity:1,offset:.7},{transform:'none',opacity:1}],740);
        animate(obj,[{opacity:0,transform:'translate3d(80%,55%,0) rotate(50deg) scale(.25)'},{opacity:1,transform:'translate3d(-4%,-4%,0) rotate(-6deg) scale(1.04)',offset:.76},{opacity:1,transform:'none'}],830,180);
        [copy,get('.deckActions'),get('.deckNav')].forEach((el,i)=>animate(el,pop,540,235+i*75));
      },670);
    }
    function readyStore(){
      const img=document.querySelector('header .logo img');
      if(img&&!img.complete)img.addEventListener('load',openStore,{once:true});
      else openStore();
    }
    if(id('sessionStart'))addEventListener('rdc:dashboard-ready',readyStore,{once:true});
    else readyStore();
    let frame=0;
    function scrollPaint(){
      frame=0;if(!active()||top.hidden||document.hidden||body.dataset.customerView==='requests')return;
      const h=innerHeight;
      const r=extra.open?journey.getBoundingClientRect():null;
      if(r?.height&&r.top<h&&r.bottom>0)fitCurve();
      showroomPaint(h);
      if(!r?.height||r.top>h||r.bottom<0||!length)return;
      const f=reduce.matches?1:clamp((h*.78-r.top)/(r.height*.87),0,1);
      route.style.strokeDashoffset=length*(1-f);
      const point=route.getPointAtLength(length*f);
      dot.style.left=point.x/W*100+'%';dot.style.top=point.y/H*100+'%';
      steps.forEach((el,i)=>el.classList.toggle('reached',f>[.12,.46,.78][i]));
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(scrollPaint)};
    addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
    // The same tilt and moving light are driven by a mouse, a finger or a pen.
    const follow=document.createElement('div');follow.id='folioPointer';follow.setAttribute('aria-hidden','true');body.append(follow);
    let newPosition=false,hot=null,rect,raf=0,x=0,y=0,px=0,py=0,cursor=false;
    function clear(){
      if(!hot&&!cursor&&!raf)return;
      if(hot){
        hot.classList.remove('pointed');
        ['--pitch','--yaw','--pullX','--pullY','--hx','--hy'].forEach(name=>hot.style.removeProperty(name));
      }
      hot=null;cursor=false;follow.style.opacity=0;cancelAnimationFrame(raf);raf=0;
    }
    function drift(){
      raf=0;
      x+=(px-x)*.28;y+=(py-y)*.28;
      if(cursor)follow.style.transform='translate3d('+x+'px,'+y+'px,0)';
      if(hot&&newPosition){
        newPosition=false;
        const fx=clamp((px-rect.left)/rect.width-.5,-.5,.5),fy=clamp((py-rect.top)/rect.height-.5,-.5,.5);
        const style=hot.style;
        style.setProperty('--pitch',-fy*15+'deg');style.setProperty('--yaw',fx*17+'deg');
        style.setProperty('--pullX',fx*28+'px');style.setProperty('--pullY',fy*16+'px');
        style.setProperty('--hx',(fx+.5)*100+'%');style.setProperty('--hy',(fy+.5)*100+'%');
      }
      if(cursor&&Math.abs(px-x)+Math.abs(py-y)>.35)raf=requestAnimationFrame(drift);
    }
    function point(e){
      if(!motion()||!e.target.closest('#folioHome,#serviceGrid,#schemeGrid,#customerTabs,#rdcJourney,#contact,#rdcTitle,.rdcJump,.album')||id('modal').classList.contains('on')){
        if(hot||cursor)clear();return;
      }
      const next=e.target.closest('.box,.cbox,.rdcCalls a,.deckOpen,.rdcJump button,.album button');
      if(hot!==next){clear();hot=next;if(hot){rect=hot.getBoundingClientRect();hot.classList.add('pointed')}}
      newPosition=true;px=e.clientX;py=e.clientY;
      if(!cursor&&e.pointerType==='mouse'){cursor=true;x=px;y=py;follow.style.opacity=1}
      follow.classList.toggle('onLink',!!e.target.closest('button,a'));
      if(!raf)raf=requestAnimationFrame(drift);
    }
    document.addEventListener('pointermove',point,{passive:true});
    document.addEventListener('pointerdown',e=>{

      if(!motion()||!e.target.closest('#top button,#top a,#customerTabs .btn,#frm button,#contact .cbox'))return;
      const wave=document.createElement('i');wave.className='folioTap';wave.setAttribute('aria-hidden','true');
      wave.style.left=e.clientX+'px';wave.style.top=e.clientY+'px';body.append(wave);setTimeout(()=>wave.remove(),580);
      point(e);if(hot)peek(hot,560);
    },{passive:true});
    document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')clear()});
    document.addEventListener('pointercancel',clear);
    addEventListener('scroll',clear,{passive:true});addEventListener('blur',clear);
    document.addEventListener('pointerout',e=>{if(!e.relatedTarget)clear()});
    document.addEventListener('click',e=>{if(e.target.closest('button,a'))clear()},true);
    // Keep the portal's actual inputs, validation, attachments and Firebase handlers.
    const modal=id('modal'),dlg=id('dlg');
    function prepareForm(){
      if(!active())return;
      const form=dlg.querySelector('#frm');
      dlg.classList.toggle('rdcForm',!!form);
      if(!form){dlg.scrollTop=0;return}
      if(form.dataset.enhanced)return;
      form.dataset.enhanced='1';
      const header=document.createElement('div');header.className='requestMeter';
      const title=dlg.querySelector('#mTitle');
      const idx=allCards.findIndex(c=>title.textContent.startsWith(titleOf(c)));
      header.innerHTML='<div class="requestIcon">'+art(Math.max(idx,0))+'</div><div class="requestBar"><small></small><div><i></i></div></div><button type="button" aria-label="Close form">×</button>';
      header.querySelector('button').onclick=()=>id('cancel').click();
      dlg.prepend(header);
      const meter=header.querySelector('.requestBar i'),meterText=header.querySelector('small');
      const controls=()=>Array.from(form.querySelectorAll('input,select,textarea'));
      function wrap(){
        controls().forEach((input,i)=>{
          if(input.closest('.entry'))return;
          const label=input.previousElementSibling;
          if(!label||label.tagName!=='LABEL')return;
          const entry=document.createElement('div');entry.className='entry';
          label.before(entry);entry.append(label,input);
          const pulse=document.createElement('i');pulse.className='entryPulse';pulse.setAttribute('aria-hidden','true');entry.append(pulse);
          if(input.type==='tel'||input.id==='aa'){
            entry.classList.add('numericEntry');
            const digits=document.createElement('small');digits.setAttribute('aria-hidden','true');digits.className='entryCount';entry.append(digits);
          }
          if(input.tagName==='INPUT'&&input.type!=='file')input.setAttribute('enterkeyhint','next');
          animate(entry,[{transform:'translateY(19px)',opacity:.1},{opacity:1,transform:'none'}],390,Math.min(6,i)*41);
        });
      }
      function update(e){
        let total=0,complete=0;
        controls().forEach(el=>{
          const box=el.closest('.entry');if(!box)return;
          const counter=box.querySelector('.entryCount');
          let filled=el.type==='file'?!!el.files.length:!!el.value.trim();
          if(counter){
            let d=el.value.replace(/\D/g,'');
            if(el.type==='tel')d=d.replace(/^(?:91|0)(?=\d{10}$)/,'');
            const limit=el.type==='tel'?10:12;
            counter.textContent=d.length+' / '+limit;
            box.style.setProperty('--digit',Math.min(1,d.length/limit));
            filled=d.length===limit&&(limit!==12||/^[2-9]/.test(d));
          }
          if(filled&&!box.classList.contains('entered'))animate(box.querySelector('label'),[{transform:'translateY(3px)'},{transform:'translateY(-2px)'},{transform:'none'}],350);
          box.classList.toggle('entered',filled);
          if(el.required){total++;if(filled)complete++}
          if(e&&el===e.target){
            const pulse=box.querySelector('.entryPulse');
            if(pulse.getAnimations)pulse.getAnimations().forEach(a=>a.cancel());
            animate(pulse,[{transform:'scaleX(.05)',opacity:1},{transform:'scaleX(1)',opacity:0}],470);
          }
        });
        meterText.textContent=complete+' of '+total+' required fields filled';
        meter.style.transform='scaleX('+(total?complete/total:0)+')';
      }
      const focused=document.activeElement;
      wrap();update();
      if(form.contains(focused)&&document.activeElement!==focused)focused.focus({preventScroll:true});
      form.addEventListener('input',update);
      form.addEventListener('change',e=>{wrap();update(e)});
      form.addEventListener('keydown',e=>{
        if(e.key!=='Enter'||e.target.tagName!=='INPUT'||e.target.type==='file')return;
        e.stopImmediatePropagation();
        if(e.isComposing||e.keyCode===229)return;
        e.preventDefault();
        const inputs=controls().filter(el=>!el.disabled&&el.type!=='file');
        const next=inputs[inputs.indexOf(e.target)+1]||id('sub');
        next.focus();
      },true);
      dlg.scrollTop=0;
    }
    new MutationObserver(prepareForm).observe(dlg,{childList:true});
    new MutationObserver(()=>{
      if(!active()||!modal.classList.contains('on'))return;
      prepareForm();clear();
      animate(dlg,[{opacity:.15,transform:'perspective(950px) translateY(54px) rotateX(8deg) scale(.93)'},{opacity:1,transform:'none'}],440);
    }).observe(modal,{attributes:true,attributeFilter:['class']});
    const enter=()=>{
      if(!active())return;
      if(body.dataset.customerView==='overview'&&!id('rdcCurtain')){
        animate(deck,[{opacity:.1,transform:'translateY(20px) scale(.97)'},{opacity:1,transform:'none'}],560);
        change(0,true);
      }else if(body.dataset.customerView==='services'){
        animate(filters,[{opacity:.2,transform:'translateY(12px)'},{opacity:1,transform:'none'}],390);
      }
      schedule();
    };
    let entryFrame=0;
    function queueEntry(){if(!entryFrame)entryFrame=requestAnimationFrame(()=>{entryFrame=0;enter()})}
    refresh=()=>{paintAccount();updateList();queueEntry()};
    addEventListener('hashchange',queueEntry);
    if(window.ResizeObserver)new ResizeObserver(schedule).observe(deck);
    const adapt=()=>{
      paused=reduce.matches;pauseLabel();clear();rest();schedule();
      if(!reduce.matches && active() && !document.querySelector('dialog[open],#modal.on,#rdcCurtain')){
        requestAnimationFrame(readyStore);
      }
    };
    if(reduce.addEventListener)reduce.addEventListener('change',adapt);else reduce.addListener(adapt);

  }
  new MutationObserver(start).observe(body,{attributes:true,attributeFilter:['data-workspace']});
  start();
})();
