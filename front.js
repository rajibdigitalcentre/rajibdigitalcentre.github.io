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
// Original cut-glass pictograms. Only the static paths below are inserted as SVG markup.
const cuts={
 id:['#67c6ff','#2555eb',-9,'M12 12H52Q59 12 59 19V46Q59 52 52 52H12Q5 52 5 46V19Q5 12 12 12Z','<circle cx="22" cy="27" r="5.8"/><path d="M12 42a10 9 0 0 1 20 0Z"/><path stroke="white" stroke-width="3.4" d="M37 25h13M37 32h10M37 39h7"/>'],
 bolt:['#fff38b','#ff8506',7,'M30 6Q31 4 34 4H47Q50 4 48 8L37 26H53Q56 26 54 30L26 60Q21 63 23 57L28 37H12Q9 37 11 33Z','<path d="M32 7H44L19 32H15Z" opacity=".39"/>'],
 paper:['#dbacff','#7244eb',9,'M16 6H40L53 19V51Q53 58 47 58H16Q10 58 10 51V13Q10 6 16 6Z','<path d="M38 6V17Q38 22 44 22H53Z" opacity=".83"/><path stroke="white" stroke-width="3.4" d="M20 28H42M20 36H39M20 44H33"/>'],
 phone:['#7bfbe7','#05a47d',11,'M21 4H44Q51 4 51 11V52Q51 59 44 59H21Q14 59 14 52V11Q14 4 21 4Z','<rect x="26" y="8" width="13" height="3" rx="1.5"/><path d="M33 16h7l-7 12h9L28 45l3-12h-8Z"/><circle cx="32" cy="52" r="2.6"/>'],
 print:['#8df7ff','#087ccf',-5,'M15 6H49V20H53Q59 20 59 27V42Q59 48 52 48H12Q5 48 5 42V27Q5 20 11 20H15Z','<path d="M17 7h30v13H17ZM15 36H49L51 57H13Z"/><circle cx="49" cy="28" r="2.5"/><path stroke="#248ec9" stroke-width="2.7" d="M21 44H43M21 50H39"/>'],
 train:['#ffb8c7','#ed395a',5,'M22 6H42Q53 6 53 16V42Q53 50 45 50H43L50 59H43L39 54H25L21 59H14L21 50H19Q11 50 11 42V16Q11 6 22 6Z','<path d="M18 17H30V32H17V19Q17 17 18 17ZM34 17H46V32H34Z"/><circle cx="21" cy="41" r="3"/><circle cx="43" cy="41" r="3"/><rect x="26" y="10" width="12" height="3" rx="1.5"/>'],
 photo:['#b7caff','#645fff',-7,'M12 16H19L23 9H41L46 16H52Q59 16 59 23V46Q59 54 51 54H13Q5 54 5 46V23Q5 16 12 16Z','<circle cx="32" cy="34" r="12" fill="none" stroke="white" stroke-width="4"/><circle cx="49" cy="23" r="2"/>'],
 all:['#c7e2ff','#657ab1',0,'M15 8H22Q29 8 29 15V22Q29 29 22 29H15Q8 29 8 22V15Q8 8 15 8ZM42 8H49Q56 8 56 15V22Q56 29 49 29H42Q35 29 35 22V15Q35 8 42 8ZM15 35H22Q29 35 29 42V49Q29 56 22 56H15Q8 56 8 49V42Q8 35 15 35ZM42 35H49Q56 35 56 42V49Q56 56 49 56H42Q35 56 35 49V42Q35 35 42 35Z',''],
 pay:['#a6eeff','#388eff',-7,'M12 12H52Q59 12 59 19V46Q59 52 52 52H12Q5 52 5 46V19Q5 12 12 12Z','<path d="M6 21H58V29H6ZM12 39H28V43H12Z"/>'],
 bank:['#a8faff','#1372c4',0,'M5 21L32 5L59 21V26H5ZM9 48H55V53H9ZM5 55H59V59H5ZM12 28H19V46H12ZM28 28H35V46H28ZM45 28H52V46H45Z','<circle cx="32" cy="17" r="4"/>']
};
const glyphs=['id','paper','bolt','pay','id','paper','photo','print','print','id','paper','train','phone','pay','bolt','pay','bank','bank','all'];
let serial=0;
function gem(i){
 const [light,base,turn,outline,ink]=cuts[glyphs[i]||'all'],icon=element('i'),id='cut'+(++serial);
 icon.className='gem';icon.style.setProperty('--h',light);icon.setAttribute('aria-hidden','true');
 icon.innerHTML=`<svg viewBox="0 0 64 64"><defs>
 <linearGradient id="${id}" x1="0" y1="0" x2=".72" y2="1"><stop stop-color="#fff"/><stop offset=".19" stop-color="${light}"/><stop offset=".73" stop-color="${base}"/><stop offset="1" stop-color="${light}"/></linearGradient>
 <linearGradient id="${id}e" x2=".88" y2="1"><stop stop-color="white"/><stop offset=".47" stop-color="${light}"/><stop offset=".8" stop-color="white"/><stop offset="1" stop-color="${base}"/></linearGradient>
 <path id="${id}s" d="${outline}"/></defs>
 <g transform="rotate(${turn} 32 32)"><use href="#${id}s" fill="${base}" stroke="${base}" stroke-width="2.4" x="1" y="2.6"/><use href="#${id}s" fill="url(#${id})" stroke="url(#${id}e)" stroke-width="1.65"/>
 <g fill="#f4fcff">${ink}</g></g></svg>`;
 return icon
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
const shortcuts=[[0,'Aadhaar'],[2,'Electricity'],[1,'Forms'],[12,'Recharge'],[7,'Printing'],[11,'Tickets'],[6,'Photos'],[-1,'All services']];
shortcuts.forEach(([i,label])=>{
 const el=element(i<0?'a':'button');el.className='shortcut'+(i===6?' extra':'');el.append(gem(i),element('span',label));
 if(i<0){el.href='#services';el.onclick=()=>reset()}else{el.onclick=()=>open(i,el);el.setAttribute('aria-haspopup','dialog')}
 dock.append(el)
});
let buttons=[];
groups.forEach((label,i)=>{
 const b=element('button',label);b.onclick=()=>{active=i;render()};buttons.push(b);get('filters').append(b)
});
const alias=['aadhar aadhaar আধার কার্ড','fillup job application ফর্ম ফিলাপ','current light power কারেন্ট বিদ্যুৎ বিল','প্যান কার্ড','ভোটার কার্ড','রেশন কার্ড','camera ফটো পাসপোর্ট','photocopy জেরক্স','scan স্ক্যান','laminate ল্যামিনেশন','student বৃত্তি','railway train bus ট্রেন বাস','mobile sim মোবাইল','dish tv টিভি','lpg গ্যাস','insurance এলআইসি','money ব্যাংক','আধার','help'];
function render(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
 const term=get('query').value.trim().toLowerCase().split(/\s+/);
 const cards=[];
 data.forEach(([group,name,subtitle,bn],i)=>{
  const text=[name,subtitle,bn,alias[i]].join(' ').toLowerCase();
  if((active&&active!==group)||!term.every(t=>text.includes(t)))return;
  const el=element('button');el.className='card';el.setAttribute('aria-haspopup','dialog');el.innerHTML=arrow;
  el.append(gem(i),element('strong',name),element('span',subtitle));el.onclick=()=>open(i,el);
  cards.push(el)
 });
 grid.replaceChildren(...cards);
 get('empty').hidden=cards.length>0;get('count').textContent=cards.length+' services';
 for(const [i,el] of cards.entries()){
  if(grid.getBoundingClientRect().top<innerHeight)animate(el,[{opacity:0,transform:'perspective(700px) rotateX(-19deg) translateY(27px)'},{opacity:1,transform:'none'}],450,Math.min(i,6)*37);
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
  animate(target,[{opacity:0,transform:'perspective(800px) rotateX(-14deg) translateY(45px)'},{opacity:1,transform:'none'}],630,Math.min(n++,5)*60)
 }
},{threshold:.05}):null;
document.querySelectorAll('.bar,.promise,.timeline li,footer .segment').forEach(el=>observer?.observe(el));
render();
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
 const y=scrollY;
 current=(y+innerHeight>=document.documentElement.scrollHeight-5)?links.at(-1):links.filter(a=>get(a.hash.slice(1)).getBoundingClientRect().top<innerHeight*.34).at(-1)||links[0];
 if(prev!==current){
  for(const a of links)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  prev=current;slide(current)
 }
 document.body.classList.toggle('scrolled',y>38);
 const list=one('.timeline'),box=list.getBoundingClientRect();
 const progress=Math.max(0,Math.min(1,(innerHeight*.82-box.top)/box.height));
 list.style.setProperty('--progress',moving()?progress:1)
}
addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(sync)},{passive:true});
addEventListener('resize',()=>{sync();slide(current)});sync();document.fonts.ready.then(()=>slide(current));
for(const a of links){a.onpointerenter=()=>slide(a);a.onfocus=()=>slide(a)}
get('links').onpointerleave=get('links').onfocusout=()=>slide(current);
function magnet(x){
 const b=dock.getBoundingClientRect();dock.style.setProperty('--lit',x<0?'0':'1');dock.style.setProperty('--dock-x',(x-b.left)+'px');
 for(const el of dock.children){
  const r=el.getBoundingClientRect(),delta=(x-r.left)/r.width-.5;
  if(!r.width)continue;
  const pull=x<0?0:Math.exp(-delta*delta*1.8);
  el.style.setProperty('--pull',pull);el.style.setProperty('--tilt',pull*delta)
 }
}
dock.onpointermove=e=>{if(moving()&&e.pointerType==='mouse')magnet(e.clientX)};dock.onpointerleave=()=>magnet(-1);
grid.onpointermove=e=>{
 const card=e.target.closest('.card');
 if(!card||!moving()||e.pointerType!=='mouse')return;
 const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 card.style.setProperty('--ry',x*10+'deg');card.style.setProperty('--rx',-y*10+'deg');
 card.style.setProperty('--px',(x+.5)*100+'%');card.style.setProperty('--py',(y+.5)*100+'%')
};
document.addEventListener('pointerdown',e=>{
 if(!moving()||e.button!==0)return;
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
