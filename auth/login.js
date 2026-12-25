import {client,identity,unwrap,problem,origin,callback,siteKey,codeLength as defaultLength,lifetime,cooldown} from './client.js?v=alloy3';
let codeLength=defaultLength;
const $=id=>document.getElementById(id), auth=client.auth, reduced={get matches(){return document.documentElement.classList.contains('frozen')||matchMedia('(prefers-reduced-motion:reduce)').matches}};
if(self!==top){document.body.replaceChildren('Open rajibdigital.cyou in a new tab.');throw Error('Embedded sign-in is unavailable')}
document.body.dataset.ready='true';$('loadIssue').hidden=true;
setTimeout(()=>$('splash')?.remove(),1400);
document.body.classList.toggle('lite',navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4);
const panel=document.querySelector('.panel'),digits=[];
const modes={email:['Email sign-in','Enter your email to get a one-time code. Your first sign-in creates your account.','Send OTP'],code:['Check your inbox','','Verify OTP'],resume:['Continue to RDC','Reconnect to verify your session or sign out to switch accounts.','Verify session']};
let mode='email',destination='',sent=0,busy=true,token='',widget,failures=0,waitTimer;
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
 availability();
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
$('back').onclick=()=>{if(!busy){display('email');say();history.replaceState({mode},'',location.pathname);$('email').focus()}};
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
 $('resend').disabled=busy||!token||elapsed<cooldown;
 $('resend').textContent=elapsed<cooldown?'Resend in '+(cooldown-elapsed)+'s':'Resend code';
 if(left||elapsed<cooldown)waitTimer=setTimeout(clock,1000);
}
// Follow Turnstile's callback lifecycle. A tick is never set by a timer.
// Tokens are single-use. On every send, resend and verification, consume it once.
let captchaWatch,attempt=0,script,loading,issued=0;
function availability(){
 $('submit').disabled=busy||(needsChallenge()&&!token);
 if(mode==='code')$('resend').disabled=busy||!token||Date.now()-sent<cooldown*1000;
}
function status(label,state='checking'){
 $('checking').textContent=label;
 $('challenge').dataset.state=state;
 $('retry').hidden=state!=='retry';
 availability();
}
function resetToken(){token='';issued=0;clearTimeout(captchaWatch);availability()}
function scriptReady(){
 if(window.turnstile?.render)return Promise.resolve();
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  script=document.createElement('script');
  const current=script;
  const timer=setTimeout(bad,16000);
  function bad(){clearTimeout(timer);current.remove();loading=null;reject(Error('Could not load verification'))}
  current.async=true;current.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  current.onload=()=>{clearTimeout(timer);if(window.turnstile?.render)resolve();else bad()};
  current.onerror=bad;document.head.append(current);
 });
 return loading;
}
async function loadCaptcha(){
 if(!needsChallenge()||busy)return;
 const own=++attempt;
 resetToken();
 if(location.origin!==origin){
  status('Open rajibdigital.cyou to sign in.','local');
  $('visitLogin').hidden=false;
  return
 }
 status('Checking your connection…');
 try{
  await scriptReady();if(own!==attempt||busy)return;
  if(widget!==undefined){window.turnstile.remove(widget);widget=undefined}
  const failed=label=>{
   if(own!==attempt||busy)return;
   resetToken();status(label,'retry')
  };
  captchaWatch=setTimeout(()=>{if(!token)failed('Check taking too long. Try again.')},35000);
  widget=window.turnstile.render('#widget',{
   sitekey:siteKey,theme:'light',size:$('widget').clientWidth<303?'compact':'flexible',
   callback:value=>{
    if(own!==attempt||busy||typeof value!=='string'||!value)return;
    clearTimeout(captchaWatch);token=value;issued=Date.now();status('Security check complete','verified');
   },
   'expired-callback':()=>failed('Security check expired. Run it again.'),
   'timeout-callback':()=>failed('Verification timed out. Try again.'),
   'error-callback':code=>{failed(/^110[12]/.test(String(code))?'Security check unavailable for this domain. Contact the centre.':'Security check failed. Please retry.');return true},
   'refresh-expired':'manual','refresh-timeout':'manual',retry:'never'
  });
 }catch{if(own===attempt)status('Could not load Cloudflare. Check your connection.','retry')}
}
$('retry').onclick=()=>{if(!busy)loadCaptcha()};
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!busy&&token&&Date.now()-issued>=285000)loadCaptcha();
});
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
 await new Promise(resolve=>setTimeout(resolve,reduced.matches?100:1350));
 location.replace('index.html');
}
async function run(resend=false){
 if(busy)return;
 if(needsChallenge()&&(!token||Date.now()-issued>=285000)){say('Complete the security check first.');if(token)loadCaptcha();return}
 if(resend&&(mode!=='code'||Date.now()-sent<cooldown*1000))return;
 const captchaToken=token;++attempt;resetToken();say();
 if(needsChallenge())status('Security check submitted','submitted');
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
  if(send&&msg.startsWith('Could not complete'))msg='Could not send the code. Check your email address, then try again.';
  if(mode==='resume')msg='Could not load your account. Retry or sign out to use another email.';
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
