import {client,identity,unwrap,problem,origin,callback,siteKey,codeLength as defaultLength,lifetime,cooldown} from './client.js?v=secure1';
let codeLength=defaultLength;
const $=id=>document.getElementById(id), auth=client.auth, reduced={get matches(){return document.documentElement.classList.contains('frozen')||matchMedia('(prefers-reduced-motion:reduce)').matches}};
if(self!==top){document.body.replaceChildren('Open rajibdigital.cyou in a new tab.');throw Error('Embedded sign-in is unavailable')}
document.body.dataset.ready='true';$('loadIssue').hidden=true;
setTimeout(()=>$('splash')?.remove(),1400);
document.body.classList.toggle('lite',navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4);
const panel=document.querySelector('.panel'),digits=[];
const modes={email:['Email sign-in','We’ll email you a one-time code. New here? Your first sign-in creates an account.','Send OTP'],code:['Check your inbox','','Verify OTP'],resume:['Continue to RDC','Reconnect to verify your session or sign out to switch accounts.','Verify session']};
let mode='email',destination='',sent=0,busy=true,token='',widget,failures=0,checking=false,waitTimer;
const needsChallenge=()=>mode!=='resume';
function say(msg=''){$('notice').hidden=!msg;$('notice').textContent=msg}
function animate(el,keyframes,duration=350){
 if(!reduced.matches && el.animate) el.animate(keyframes,{duration,easing:'cubic-bezier(.18,.8,.2,1)'});
}
function pending(on,msg){
 busy=on;$('lengthChoice').disabled=on;panel.setAttribute('aria-busy',String(on));
 for(const el of panel.querySelectorAll('button'))el.disabled=on;
 $('submit').querySelector('span').textContent=on?msg:modes[mode][2];
 $('access').querySelectorAll('input:not([type=hidden])').forEach(el=>el.readOnly=on);
 clock();
}
function hide(id,flag){$(id).hidden=flag}
function display(next,push=false){
 const old=mode;mode=next;say();
 if(push)history.pushState({mode},'',location.pathname);
 const typing=mode==='email',code=mode==='code';
 panel.dataset.step=mode;
 $('title').textContent=modes[mode][0];
 $('hint').textContent=code?'Enter the latest code sent to '+destination+'.':modes[mode][1];
 hide('back',!code);hide('codes',!code);hide('emailBox',!typing);$('email').disabled=!typing;
 hide('leave',mode!=='resume');hide('challenge',!needsChallenge());
 digits.forEach(d=>{d.value='';d.disabled=!code});
 if(!busy)pending(false);
 if(code&&innerWidth<=860)requestAnimationFrame(()=>panel.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'}));
 if(old!==next){
  animate($('body'),[{opacity:.25,transform:'translateX('+(typing?-14:14)+'px)'},{opacity:1,transform:'none'}],370);
  if(code) digits.forEach((d,i)=>animate(d,[{opacity:.1,transform:'translateY(10px)'},{opacity:1,transform:'none'}],310+i*40));
 }
}
$('back').onclick=()=>{if(!busy){display('email');history.replaceState({mode},'',location.pathname);$('email').focus()}};
window.onpopstate=()=>{if(!busy&&mode==='code')display('email')};
function fill(index,text){
 const values=text.replace(/\D/g,'');
 if(values.length>10){say('Paste only the code from your email.');return}
 if(values.length>=6&&values.length!==codeLength)buildDigits(values.length);
 if(values.length===codeLength)index=0;
 for(const digit of values){if(index>=digits.length)break;digits[index++].value=digit}
 digits[Math.min(index,codeLength-1)].focus();
}
function buildDigits(size){
 codeLength=size;
 $('lengthChoice').value=String(size);
 digits.length=0;$('digits').replaceChildren();
 for(let i=0;i<codeLength;i++){
 const d=document.createElement('input');d.inputMode='numeric';d.pattern='[0-9]';d.required=true;
 d.autocomplete=i===0?'one-time-code':'off';d.setAttribute('aria-label','Digit '+(i+1)+' of '+codeLength);
 d.onfocus=()=>d.select();d.oninput=()=>{const text=d.value;d.value='';if(text)fill(i,text)};
 d.onpaste=e=>{e.preventDefault();if(!busy)fill(i,e.clipboardData.getData('text'))};
 d.onkeydown=e=>{
  if(e.key==='Backspace'&&!d.value&&i&&!busy){e.preventDefault();digits[i-1].value='';digits[i-1].focus()}
  if(e.key==='ArrowLeft')digits[i-1]?.focus();if(e.key==='ArrowRight')digits[i+1]?.focus()
 };
 digits.push(d);$('digits').append(d);
}
}
buildDigits(defaultLength);
$('lengthChoice').onchange=e=>{buildDigits(Number(e.target.value));digits[0].focus()};
function clock(){
 clearTimeout(waitTimer);if(mode!=='code')return;
 const elapsed=Math.floor((Date.now()-sent)/1000),left=Math.max(0,lifetime-elapsed);
 $('expiry').textContent=left?'Expires in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Code may have expired';
 $('resend').disabled=busy||elapsed<cooldown;
 $('resend').textContent=elapsed<cooldown?'Resend in '+(cooldown-elapsed)+'s':'Resend code';
 if(left)waitTimer=setTimeout(clock,1000);
}
let captchaWatch;
function checkStatus(msg,error=false){
 clearTimeout(captchaWatch);
 $('checking').textContent=msg;hide('checking',!msg);hide('retry',!error);
}
function loadCaptcha(){
 if(!needsChallenge()||checking)return;
 if(location.origin!==origin){checkStatus('Security check requires rajibdigital.cyou.');return}
 if(!window.turnstile){
  checkStatus('Loading security check…');
  checking=true;const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  const bad=()=>{checking=false;checkStatus('Security check unavailable. Check your connection.',true)};
  const t=setTimeout(bad,14000);s.onload=()=>{clearTimeout(t);checking=false;if(window.turnstile)loadCaptcha();else bad()};s.onerror=()=>{clearTimeout(t);bad()};document.head.append(s);return;
 }
 token='';checkStatus('');
 captchaWatch=setTimeout(()=>{if(!token&&!busy)checkStatus('Security check taking longer than expected.',true)},22000);
 try{
  if(widget!==undefined){window.turnstile.reset(widget);return}
  widget=window.turnstile.render('#widget',{sitekey:siteKey,theme:'light',size:$('challenge').clientWidth<310?'compact':'flexible',
   callback:t=>{token=t;checkStatus('')},
   'expired-callback':()=>{token='';checkStatus('Security check expired.',true)},
   'timeout-callback':()=>{token='';checkStatus('Security check timed out.',true)},
   'error-callback':()=>{token='';checkStatus('Please retry the security check.',true);return true},
   'refresh-expired':'auto',retry:'never'});
 }catch{checkStatus('Security check unavailable.',true)}
}
$('retry').onclick=loadCaptcha;
// Decorative email processing only. No camera or biometric prompt.
function scan(on){
 const overlay=$('finish');
 overlay.hidden=!on;
 if(on){
   $('scanText').textContent='Verifying email…';
   document.querySelector('main').inert=true;
 }else{
   document.querySelector('main').inert=false;
   document.body.classList.remove('accepted');
 }
}
async function success(session,restoring=false){
 if(!session?.access_token)throw Error('session');
 try{
  const {user}=await identity();
   if(user.id!==session.user?.id)throw Error('permission');
 }catch(e){display('resume');throw e}
 digits.forEach(d=>d.value='');
 if(restoring){location.replace('index.html');return}
 $('scanText').textContent='Email verified';
 document.body.classList.add('accepted');
 await new Promise(resolve=>setTimeout(resolve,reduced.matches?120:2500));
 location.replace('index.html');
}
async function run(resend=false){
 if(busy)return;
 if(needsChallenge()&&!token){say('Complete the security check first.');return}
 const captchaToken=token;token='';say();
 const send=mode==='email'||resend;
 pending(true,send?'Sending OTP…':'Verifying…');
 try{
  if(mode==='resume')return await success(unwrap(await auth.getSession()).session,true);
  if(send){
   if(!resend)destination=$('email').value.trim();
   if(destination.length>254||!$('email').checkValidity())throw Error('Invalid email');
   unwrap(await auth.signInWithOtp({email:destination,options:{captchaToken,shouldCreateUser:true,emailRedirectTo:callback}}));
   sent=Date.now();failures=0;display('code',!resend);
  }else{
   if(!digits.every(d=>/^[0-9]$/.test(d.value))){say('Enter the complete email code.');return}
   scan(true);
   const data=unwrap(await auth.verifyOtp({email:destination,token:digits.map(d=>d.value).join(''),type:'email',options:{captchaToken}}));
   await success(data.session);
  }
 }catch(e){
  scan(false);
  let msg=problem(e);
  if(!send&&mode==='code'&&/otp|expired|invalid token/i.test(e.code+' '+e.message)){
   digits.forEach(d=>d.value='');
   if(++failures>=3)msg+=' Request a new code if needed.';
  }
  say(msg);animate($('body'),[0,-6,6,-3,3,0].map(x=>({transform:'translateX('+x+'px)'})));
 }finally{
  if($('finish').hidden){pending(false);if(needsChallenge())loadCaptcha();if(mode==='code')digits[0].focus()}
 }
}
$('access').onsubmit=e=>{e.preventDefault();run()};
$('resend').onclick=()=>run(true);
$('leave').onclick=async()=>{pending(true,'Signing out…');try{unwrap(await auth.signOut({scope:'local'}));location.replace('login.html')}catch(e){say(problem(e));pending(false)}};
addEventListener('pagehide',()=>{clearTimeout(waitTimer);clearTimeout(captchaWatch)});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const flow=document.querySelector('.flow'),light=document.querySelector('.light'),submit=$('submit');
let frame=0,pointerX=0,pointerY=0,overSubmit=false;
function moveLight(){
 frame=0;
 if(reduced.matches||document.hidden||!$('finish').hidden)return;
 const w=innerWidth,h=innerHeight,rect=overSubmit?submit.getBoundingClientRect():null;
 flow.style.translate=32*(pointerX/w-.5)+'px '+25*(pointerY/h-.5)+'px';
 if(w>860)light.style.transform='translate3d('+pointerX+'px,'+pointerY+'px,0)';
 if(rect?.width)submit.style.setProperty('--pull',8*((pointerX-rect.left)/rect.width-.5)+'px');
}
addEventListener('pointermove',e=>{
 if(reduced.matches||document.hidden||!$('finish').hidden)return;
 pointerX=e.clientX;pointerY=e.clientY;
 overSubmit=e.pointerType==='mouse'&&submit.contains(e.target);
 if(!frame)frame=requestAnimationFrame(moveLight);
},{passive:true});
submit.onpointerleave=()=>{overSubmit=false;submit.style.removeProperty('--pull')};
async function init(){
 const q=new URLSearchParams(location.search);
 history.replaceState({mode:'login'},'',location.pathname);
 display('email');pending(true,'Checking session…');
 try{
  const {session}=unwrap(await auth.getSession());
  if(session)return await success(session,true);
  if(q.has('error')||q.has('code'))say('Request a new email code below to sign in.');
 }catch(e){say(problem(e))}
 finally{if($('finish').hidden){pending(false);loadCaptcha()}}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'}).catch(()=>{});
init();
