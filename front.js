'use strict';
(()=>{
const preview=document.documentElement.hasAttribute('data-tour');
if(!preview && self!==top){document.body.replaceChildren();return}
const get=id=>document.getElementById(id),one=s=>document.querySelector(s);
const moving=()=>!document.documentElement.classList.contains('frozen');
const ease='cubic-bezier(.18,.8,.24,1)';
function animate(el,frames,duration=500,delay=0){
 if(moving()&&el.animate)return el.animate(frames,{duration,easing:ease,delay,fill:'backwards'})
}
const groups=['All','Documents','Payments','Applications','Printing','Travel'];
const data=[
[1,'Aadhaar Services','Updates, downloads and printing.','আধার'],
[3,'Online Form Fill-up','Jobs, exams and admission forms.','ফর্ম'],
[2,'Electricity Bill','WBSEDCL electricity bill payments.','বিদ্যুৎ'],
[1,'PAN Card','New applications, corrections and reprints.','প্যান'],
[1,'Voter Card','New cards, downloads and corrections.','ভোটার'],
[1,'Ration Card','Applications, updates and copies.','রেশন'],
[4,'Passport Photos','Digital files and printed photographs.','ছবি'],
[4,'Print, Xerox & Lamination','Document printing and photocopies.','প্রিন্ট'],
[4,'Document Scan','PDF files and high-quality scans.','স্ক্যান'],
[4,'Lamination','Protect cards and certificates.','ল্যামিনেশন'],
[3,'Scholarship Forms','Student applications and renewals.','স্কলারশিপ'],
[5,'Ticket Booking','Train and bus reservations.','টিকিট'],
[2,'Mobile Recharge','Prepaid mobile plans and top-ups.','রিচার্জ'],
[2,'DTH Recharge','Recharge your TV subscription.','রিচার্জ'],
[2,'Gas Bill Payment','LPG and piped gas bill assistance.','গ্যাস'],
[2,'LIC Premium','Premium enquiries and payments.','বিমা'],
[2,'Banking & Money Transfer','In-person assistance at the counter.','ব্যাংক'],
[2,'AEPS Services','Arrange an in-person visit.','ব্যাংক'],
[3,'Other Service','Ask about another online service.','অন্যান্য']];
let active=0;
function element(tag,label){const el=document.createElement(tag);if(label)el.textContent=label;return el}
const glyphs=['id','paper','bolt','pay','id','paper','photo','print','paper','id','paper','train','phone','pay','bolt','pay','pay','pay','paper'];
function gem(i){
 const icon=element('i'),im=element('img');
 im.src='alloy/'+glyphs[i]+'.webp';im.alt='';im.width=126;im.height=126;
 icon.className='gem';icon.setAttribute('aria-hidden','true');icon.append(im);return icon
}
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true" class="arrow"><path d="M5 19 19 5M6 5h13v13"/></svg>';
const modal=get('detail'),dock=get('dock'),grid=get('grid');
const tips=[
 'Visit the centre to confirm which changes require an authorised Aadhaar enrolment centre.',
 'Keep the application notice, deadline and scanned documents handy.',
 'Have the consumer ID from your latest bill ready. Never send a PIN or OTP.',
 'Check the name and date of birth on your supporting documents.',
 'Tell us whether you need a new registration, correction or download.',
 'Keep your existing ration card details handy if requesting an update.',
 'Confirm the photo dimensions, background colour and number of copies.',
 'Confirm paper size, colour or black and white, and the number of copies.',
 'Check the required file type and upload size limit before your visit.',
 'Bring the original document and confirm that it can be laminated.',
 'Check your scholarship deadline and the current document list.',
 'Keep your route, date and preferred travel class handy. Seats depend on availability.',
 'Confirm the operator, prepaid number and plan before paying.',
 'Use your subscriber ID to confirm the pack and recharge amount.',
 'Check the provider and consumer number on your latest bill.',
 'Keep your premium notice handy. Confirm the amount at the counter.',
 'Visit the counter in person. Never send PINs, passwords, or one-time codes.',
 'This service requires an in-person visit. Never share your PIN or one-time code.',
 'Describe what you need without including any passwords, PINs or one-time codes.'
];
let chosen=-1;
function open(i,from){
 chosen=i;
 const [g,title,desc]=data[i];
 get('name').textContent=title;get('category').textContent=groups[g];get('desc').textContent=desc;get('tip').textContent=tips[i];
 get('serviceArt').replaceChildren(gem(i));
 const b=from.getBoundingClientRect();
 modal.showModal();
 const a=modal.getBoundingClientRect(),x=(b.x+b.width/2)-(a.x+a.width/2),y=(b.y+b.height/2)-(a.y+a.height/2);
 animate(modal,[{opacity:0,transform:`translate(${x}px,${y}px) perspective(800px) rotateX(-35deg) scale(.19)`,borderRadius:'100%'},{opacity:1,transform:'none',borderRadius:'32px'}],530);
 animate(get('serviceArt'),[{transform:'translateY(-10px) rotateY(-84deg)'},{transform:'none'}],490,110)
}
get('close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
const shortcuts=[[0,'Aadhaar'],[1,'Online forms'],[12,'Recharge'],[2,'Electricity bill'],[7,'Printing'],[11,'Tickets']];
shortcuts.forEach(([i,label])=>{
 const el=element('button');el.className='shortcut lens';el.innerHTML=arrow;
 el.append(gem(i),element('span',label));el.onclick=()=>open(i,el);
 el.setAttribute('aria-haspopup','dialog');dock.append(el)
});
let buttons=[];
groups.forEach((label,i)=>{
 const b=element('button',label);b.onclick=()=>{active=i;render()};buttons.push(b);get('filters').append(b)
});
const alias=['aadhar aadhaar আধার কার্ড','fillup job application ফর্ম ফিলাপ','current light power কারেন্ট বিদ্যুৎ বিল','প্যান কার্ড','ভোটার কার্ড','রেশন কার্ড','camera ফটো পাসপোর্ট','photocopy জেরক্স','scan স্ক্যান','laminate ল্যামিনেশন','student বৃত্তি','railway train bus ট্রেন বাস','mobile sim মোবাইল','dish tv টিভি','lpg গ্যাস','insurance এলআইসি','money ব্যাংক','আধার','help'];
function render(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
 const term=get('query').value.trim().toLowerCase().split(/\s+/);
 const cards=[];if(observer)for(const old of grid.children)observer.unobserve(old);
 data.forEach(([group,name,subtitle,bn],i)=>{
  const text=[name,subtitle,bn,alias[i]].join(' ').toLowerCase();
  if((active&&active!==group)||!term.every(t=>text.includes(t)))return;
  const el=element('button');el.className='card';el.setAttribute('aria-haspopup','dialog');el.innerHTML=arrow;
  el.append(gem(i),element('strong',name),element('span',subtitle));el.onclick=()=>open(i,el);
  cards.push(el)
 });
 grid.replaceChildren(...cards);
 get('empty').hidden=cards.length>0;get('count').textContent=cards.length+(cards.length===1?' service':' services');
 invalidate();
 for(const [i,el] of cards.entries()){
  if(el.getBoundingClientRect().top<innerHeight)animate(el,[{opacity:0,transform:'perspective(840px) rotateX(-14deg) translateY(20px)'},{opacity:1,transform:'none'}],425,Math.min(i,6)*32);
  else observer?.observe(el)
 }
}
function reset(){get('query').value='';active=0;render()}
get('query').oninput=render;get('clear').onclick=()=>{reset();get('query').focus()};
const observer='IntersectionObserver' in window?new IntersectionObserver(items=>{
 let n=0;
 for(const {isIntersecting,target} of items){
  if(!isIntersecting)continue;
  observer.unobserve(target);
  if(target.closest('.landing'))continue;
  const stagger=Math.min(n++,5)*48;
  if(target.classList.contains('card')||target.classList.contains('shortcut')){
    const amount=target.classList.contains('card')?36:20;
    animate(target,[{opacity:0,transform:'perspective(920px) translate3d(0,'+amount+'px,-46px) rotateX(-14deg)'},{opacity:1,transform:'none'}],690,stagger);
    animate(target.querySelector('.gem img'),[{transform:'rotate(-12deg) scale(.72)'},{transform:'none'}],820,stagger+70)
  }else if(target.id==='filters'){
    [...target.children].forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(14px) scale(.94)'},{opacity:1,transform:'none'}],570,i*52))
  }else if(target===get('contact')){
    [...target.querySelectorAll('.kicker,h2 span,.contact-body,.last')].forEach((el,i)=>animate(el,
      [{opacity:0,transform:'perspective(780px) translateY(30px) rotateX(-32deg)'},{opacity:1,transform:'none'}],830,Math.min(5,i)*73))
  }else{
    animate(target,[{opacity:0,transform:'perspective(900px) rotateX(-8deg) translateY(36px)'},{opacity:1,transform:'none'}],830,stagger)
  }
 }
},{threshold:.025}):null;
function revealSections(){
 document.querySelectorAll('.bar,.promise,.sectionrow,.shortcut,#filters,footer').forEach(el=>observer?.observe(el));
}
if(document.documentElement.classList.contains('in-film'))document.addEventListener('rdc-reveal',()=>setTimeout(revealSections,340),{once:true});
else revealSections();
function menu(open){get('menu').setAttribute('aria-expanded',String(open));get('links').classList.toggle('open',open)}
get('menu').onclick=()=>menu(!get('links').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&get('links').classList.contains('open')){menu(false);get('menu').focus()}
 if(e.key==='/'&&!one('dialog[open]')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.tagName!=='INPUT'){
  e.preventDefault();get('query').focus({preventScroll:true});get('services').scrollIntoView()
 }
});
const links=[...document.querySelectorAll('#links a')],slider=get('slider');
let current=links[0],prev=null,frame=0;
function slide(a){
 if(!a||!slider.offsetHeight)return;
 slider.style.width=a.offsetWidth+'px';slider.style.transform='translateX('+a.offsetLeft+'px)'
}
function sync(){
 frame=0;
 const y=scrollY,h=innerHeight;
 current=(y+h>=document.documentElement.scrollHeight-5)?links.at(-1):links.filter(a=>get(a.hash.slice(1)).getBoundingClientRect().top<h*.34).at(-1)||links[0];
 if(prev!==current){
  for(const a of links)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  prev=current;slide(current)
 }
 document.body.classList.toggle('scrolled',y>38);
 requestMotion()
}
addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(sync)},{passive:true});
addEventListener('resize',()=>{invalidate();sync();slide(current)});
for(const a of links){a.onpointerenter=()=>slide(a);a.onfocus=()=>slide(a)}
get('links').onpointerleave=get('links').onfocusout=()=>slide(current);
// Use layout coordinates, never our own transformed bounding boxes, to avoid feedback.
// Only transforms and opacity are smoothed. Links, touch and scrollbars stay native.
const reflection=one('.reflection'),list=one('.timeline'),stage=one('.stage'),photos=[...document.querySelectorAll('.photos img')];
const rings=[...document.querySelectorAll('.planet .ring')],steps=[...list.children],orb=one('.planet');
const mist=one('.mist'),foot=get('contact'),process=get('steps'),within=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
const eased=n=>n*n*(3-2*n);
let target=scrollY,position=target,motionFrame=0,previous=0,dirty=true,geometry;
const topOf=node=>{let result=0;while(node){result+=node.offsetTop;node=node.offsetParent}return result};
function calculate(){
 const h=innerHeight,w=innerWidth;
 const centers=steps.map(li=>topOf(li)+li.offsetHeight*.5);
 const marks=[...grid.children,...dock.children].map(el=>({icon:el.querySelector('.gem'),top:topOf(el),height:el.offsetHeight,old:null}));
 const compact=w<=740&&h>550;
 geometry={h,w,compact,marks,centers,
   focus:compact?Math.min(h*.79,68+stage.offsetHeight+(h-68-stage.offsetHeight)*.4):h*.535,
   start:topOf(process),end:topOf(foot),height:foot.offsetHeight,home:get('home').offsetHeight};
 dirty=false;
}
function requestMotion(){
 target=scrollY;
 if(!motionFrame&&!document.hidden&&!document.documentElement.classList.contains('in-film'))motionFrame=requestAnimationFrame(travel)
}
function invalidate(){dirty=true;requestMotion()}
function travel(now){
 motionFrame=0;
 if(document.hidden||document.documentElement.classList.contains('in-film'))return;
 if(dirty)calculate();
 const {h,compact,marks,centers,focus,start,end,height,home}=geometry;
 const on=moving(),dt=previous?within(now-previous,1,80):17;previous=now;
 const d=target-position;
 position=!on||Math.abs(d)>h*.56||Math.abs(d)<.3?target:position+d*(1-Math.exp(-dt*.016));
 if(!on||position<home+h*.22)mist.style.setProperty('--drift',on?within(position/home).toFixed(3):0);
 for(const mark of marks){
   const space=mark.top-position;
   if(on&&(space>h+80||space < -mark.height-80))continue;
   const value=on?within((space-h*.44)/(h*.66),-1,1).toFixed(3):'0';
   if(value!==mark.old){mark.old=value;mark.icon.style.setProperty('--angle',value)}
 }
 if(!on||position+h>=start-100&&position<=end+100){
   const center=position+focus;
   let i=0;
   while(i<steps.length-2&&center>=centers[i+1])i++;
   const t=on?i+within((center-centers[i])/(centers[i+1]-centers[i])):0;
   // Leave room to read each step before the next illustration crosses it.
   const phase=Math.floor(t)+eased(within((t%1-.23)/.54));
   for(let j=0;j<photos.length;j++){
     const distance=j-phase,n=within(distance,-1,1),amount=1-Math.abs(n);
     const im=photos[j];
     if(amount>0){
       im.style.opacity=amount.toFixed(3);
       im.style.transform='translate3d('+(n*16)+'%,'+(-n*2)+'%,0) rotateY('+(n*-28)+'deg) rotateZ('+(n*7)+'deg) scale('+(1.01-.12*Math.abs(n))+')'
     }else if(im.style.opacity!=='0')im.style.opacity='0';
     const delta=on?within(j-t,-1,1):0,dist=Math.abs(delta);
     const block=steps[j].firstElementChild;
     block.style.opacity=(1-dist*.26).toFixed(3);
     block.style.transform='translate3d('+(compact?0:15*dist)+'px,0,0) rotateX('+(delta*9)+'deg) scale('+(1-.055*dist)+')'
   }
   const crossing=phase%1;
   reflection.style.opacity=on?(.94*Math.sin(Math.PI*crossing)).toFixed(3):'0';
   reflection.style.transform='translate3d('+(-92+crossing*184).toFixed(2)+'%,0,0)';
   const glide=on?within((position+h-start)/(end+h-start)):0;
   rings[0].style.transform='rotate('+(-36+glide*112)+'deg)';
   rings[1].style.transform='rotate('+(18-glide*137)+'deg)';
   orb.style.transform='translateY('+(-Math.sin(t*Math.PI*.86)*6)+'px) scale('+(on?.91+.09*eased(within(glide*4)):1)+')';
 }
 if(!on||position+h>end-100)foot.style.setProperty('--tide',on?(1-within((position+h-end)/height)).toFixed(3):0);
 if(position!==target)motionFrame=requestAnimationFrame(travel);else previous=0
}
if('ResizeObserver'in window){
 const sizes=new ResizeObserver(invalidate);
 for(const node of [grid,list,foot,get('home'),get('services'),stage])sizes.observe(node)
}
document.addEventListener('rdc-motion',()=>{if(!moving())magnet(-1);invalidate()});
document.addEventListener('rdc-film',()=>{position=scrollY;invalidate();sync()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)invalidate()});
document.fonts.ready.then(()=>{slide(current);invalidate()});
render();sync();
function magnet(x){
 const b=dock.getBoundingClientRect(),bounds=[...dock.children].map(el=>[el,el.getBoundingClientRect()]);
 dock.style.setProperty('--lit',x<0?'0':'1');dock.style.setProperty('--dock-x',(x-b.left)+'px');
 for(const [el,r] of bounds){
  const delta=(x-r.left)/r.width-.5;
  if(!r.width)continue;
  const pull=x<0?0:Math.exp(-delta*delta*1.8);
  el.style.setProperty('--pull',pull);el.style.setProperty('--tilt',pull*delta)
 }
}
let magnetFrame=0,magnetX=-1;
function pullDock(x){magnetX=x;if(!magnetFrame)magnetFrame=requestAnimationFrame(()=>{magnetFrame=0;magnet(moving()?magnetX:-1)})}
dock.onpointermove=e=>{if(moving()&&e.pointerType==='mouse')pullDock(e.clientX)};dock.onpointerleave=()=>pullDock(-1);
let tiltFrame=0,tracking=null;
grid.onpointermove=e=>{
 const card=e.target.closest('.card');
 if(!card||!moving()||e.pointerType!=='mouse')return;
 tracking={card,clientX:e.clientX,clientY:e.clientY};
 if(tiltFrame)return;
 tiltFrame=requestAnimationFrame(()=>{
 tiltFrame=0;
 const {card,clientX,clientY}=tracking;
 if(!moving()||!card.isConnected)return;
 const r=card.getBoundingClientRect(),x=(clientX-r.left)/r.width-.5,y=(clientY-r.top)/r.height-.5;
 card.style.setProperty('--ry',x*10+'deg');card.style.setProperty('--rx',-y*10+'deg');
 card.style.setProperty('--px',(x+.5)*100+'%');card.style.setProperty('--py',(y+.5)*100+'%')
 })
};
document.addEventListener('pointerdown',e=>{
 if(!moving()||e.button!==0||document.documentElement.classList.contains('in-film'))return;
 const el=element('i');el.className='tap';el.style.left=e.clientX-6+'px';el.style.top=e.clientY-6+'px';
 document.body.append(el);setTimeout(()=>el.remove(),740)
},{passive:true});
if(!preview)try{sessionStorage.removeItem('rdc.destination')}catch{}
document.addEventListener('click',e=>{
 const link=e.target.closest('.authlink,.track,#detail a');
 if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const target=link.closest('#detail')?data[chosen]?.[1]:link.classList.contains('track')?'#myRequests':'';
 if(!preview)try{sessionStorage.setItem('rdc.destination',JSON.stringify({view:target,until:Date.now()+1200000}))}catch{}
 e.preventDefault();if(modal.open)modal.close();
 const box=link.getBoundingClientRect(),wipe=one('.jump');
 wipe.style.setProperty('--u',(e.clientX||box.x+box.width/2)+'px');wipe.style.setProperty('--v',(e.clientY||box.y+box.height/2)+'px');
 if(moving())document.body.classList.add('depart');
 setTimeout(()=>{
 if(preview){document.body.classList.remove('depart');document.dispatchEvent(new CustomEvent('tour',{detail:target}))}
 else location.assign(link.href)
 },moving()?575:0)
});
addEventListener('pageshow',()=>document.body.classList.remove('depart'))
})();
