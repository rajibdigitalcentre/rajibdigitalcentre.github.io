import {client,identity,unwrap,problem,origin,callback,siteKey,codeLength as defaultLength,lifetime,cooldown,canUseKey} from './client.js';
let codeLength=defaultLength;
const $=id=>document.getElementById(id), auth=client.auth, reduced=matchMedia('(prefers-reduced-motion:reduce)');
if(self!==top){document.body.replaceChildren('Open rajibdigital.cyou in a new tab.');throw Error('Embedded sign-in is unavailable')}
document.body.classList.toggle('lite',navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4);
const panel=document.querySelector('.panel'), digits=[], modes={
 login:['','','Sign in'], signup:['','','Create account'],
 recover:['Reset password','Enter your account email to receive a recovery code or link.','Send recovery email'],
 otp:['Email sign-in','Use the email you registered with.','Send email code'],
 code:['Check your inbox','','Verify code'], password:['New password','Use a unique password of at least 12 characters.','Save password'],
 resume:['Continue to RDC','Your session must be verified before your dashboard opens.','Verify session']
};
let mode='login',kind='',destination='',sent=0,busy=true,token='',widget,failures=0,checking=false,attempt=null,waitTimer;
const needsChallenge=()=>!['resume','password'].includes(mode);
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
 const old=mode,from=panel.offsetHeight;mode=next;say();
 if((old==='signup')!==(mode==='signup')){
  const joining=mode==='signup', dot=document.createElement('span');
  dot.textContent='.';
  $('welcome').replaceChildren(joining?'Get ':'Welcome ',document.createElement('br'),joining?'started':'back',dot);
  $('intro').replaceChildren(joining?'Create your account to request ':'Sign in to manage your services ',document.createElement('br'),joining?'services and follow progress.':'and track your requests.');
  animate($('welcome').parentElement,[{opacity:.3,transform:'translateY(10px)'},{opacity:1,transform:'none'}]);
 }
 if(push && old!==next) history.pushState({mode},'',location.pathname);
 const main=['login','signup'].includes(mode), password=main||mode==='password';
 hide('tabs',!main);hide('back',main||['password','resume'].includes(mode));
 $('back').querySelector('span').textContent=mode==='code'?'Change email':'Back to sign in';
 $('tabs').classList.toggle('join',mode==='signup');
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(mode===b.dataset.mode));
 hide('title',main);hide('hint',main);$('title').textContent=modes[mode][0];
 $('hint').textContent=mode==='code'?'If eligible, '+destination+' will receive a code. Use the latest email.':modes[mode][1];
 if(mode==='code' && kind!=='otp')$('hint').textContent+=' If the email contains a link instead, open it in this browser.';
 for(const [field,enabled] of [['name',mode==='signup'],['email',main||mode==='otp'||mode==='recover'],['pass',password]]){
  hide(field+'Box',!enabled);$(field).disabled=!enabled;
 }
 $('pass').value='';$('pass').minLength=mode==='login'?1:12;
 $('pass').autocomplete=mode==='login'?'current-password':'new-password';showPassword(false);strength();
 hide('strength',!password||mode==='login');hide('forgot',mode!=='login');hide('alternatives',mode!=='login');
 hide('codes',mode!=='code');digits.forEach(d=>{d.disabled=mode!=='code';d.value=''});
 hide('challenge',!needsChallenge());hide('leave',!['password','resume'].includes(mode));
 if(!needsChallenge() && widget!==undefined){window.turnstile.remove(widget);widget=undefined;token=''}
 if(!busy)pending(false);
 if(old!==mode){
  const to=panel.offsetHeight;
  if(from!==to)animate(panel,[{height:from+'px'},{height:to+'px'}]);
  animate($('body'),[{opacity:.1,transform:'translateX('+(next==='login'?-18:18)+'px)'},{opacity:1,transform:'none'}],410);
  if(mode==='code')digits[0].focus();else if(!main)$('title').focus({preventScroll:true});
 }
}
function showPassword(on){
 $('pass').type=on?'text':'password';$('reveal').setAttribute('aria-pressed',String(on));
 $('reveal').setAttribute('aria-label',on?'Hide password':'Show password');
}
$('reveal').onclick=()=>showPassword($('pass').type==='password');
function strength(){
 const p=$('pass').value,box=$('strength');
 const n=p.length<12?Number(!!p):Math.min(4,2+Number(p.length>=16)+Number(/[a-z]/i.test(p)&&/[^a-z]/i.test(p)&&new Set(p).size>7));
 box.style.setProperty('--score',25*n+'%');box.style.setProperty('--tone',n<=1?'#cc4362':n<4?'#405ae7':'#008b71');
 box.lastElementChild.textContent=['Use at least 12 characters','Too short · 12 characters minimum','Fair · try a longer phrase','Good length','Strong length and variety'][n];
}
$('pass').oninput=strength;
for(const button of document.querySelectorAll('[data-mode]'))button.onclick=()=>{if(!busy)display(button.dataset.mode,true)};
$('back').onclick=()=>display(mode==='code'?kind:'login',true);
window.onpopstate=e=>{
 if(busy||['password','resume'].includes(mode))return;
 const target=e.state?.mode;
 display(['login','signup','recover','otp'].includes(target)?target:'login');
};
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
function checkStatus(msg,error=false){
 $('checking').textContent=msg;hide('checking',!msg);hide('retry',!error);
}
function loadCaptcha(){
 if(!needsChallenge()||checking)return;
 if(location.origin!==origin){checkStatus('Security check requires rajibdigital.cyou.');return}
 if(!window.turnstile){
  checking=true;const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  const bad=()=>{checking=false;checkStatus('Security check unavailable. Check your connection.',true)};
  const t=setTimeout(bad,14000);s.onload=()=>{clearTimeout(t);checking=false;loadCaptcha()};s.onerror=()=>{clearTimeout(t);bad()};document.head.append(s);return;
 }
 token='';checkStatus('');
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
async function success(session){
 if(!session?.access_token)throw Error('session');
 try{
  const {user}=await identity();
   if(user.id!==session.user?.id)throw Error('permission');
 }catch(e){display('resume');throw e}
 $('pass').value='';digits.forEach(d=>d.value='');
 document.body.classList.add('accepted');document.querySelector('main').inert=true;$('finish').hidden=false;
 await new Promise(resolve=>setTimeout(resolve,reduced.matches?70:1650));
 location.replace('index.html');
}
async function send(captchaToken,resend=false){
 const email=destination;
 if(kind==='signup'){
  const options={captchaToken,emailRedirectTo:callback};
  if(resend)unwrap(await auth.resend({type:'signup',email,options}));
  else{
   const result=unwrap(await auth.signUp({email,password:$('pass').value,options:{...options,data:{full_name:$('name').value.trim()}}}));
   if(result.session)return success(result.session);
  }
 }else if(kind==='recover')unwrap(await auth.resetPasswordForEmail(email,{redirectTo:callback,captchaToken}));
 else unwrap(await auth.signInWithOtp({email,options:{captchaToken,shouldCreateUser:false,emailRedirectTo:callback}}));
 sent=Date.now();failures=0;display('code',!resend);clock();
}
async function run(action){
 if(busy)return;
 if(action==='passkey'&&!canUseKey()){say('Passkeys are unavailable here. Use an email code instead.');return}
 if(needsChallenge()&&!token){say('Complete the security check first.');return}
 const captchaToken=token;token='';say();
 pending(true,action==='passkey'?'Follow your device prompt…':'Please wait…');
 try{
  const email=$('email').value.trim(),password=$('pass').value;
  if(action==='passkey'){
   attempt=new AbortController();
   const data=unwrap(await auth.signInWithPasskey({options:{captchaToken,signal:attempt.signal}}));
   return await success(data.session);
  }
  if(action==='resend')return await send(captchaToken,true);
  if(mode==='resume')return await success(unwrap(await auth.getSession()).session);
  if(mode==='password'){
   unwrap(await auth.updateUser({password}));$('pass').value='';
   return await success(unwrap(await auth.getSession()).session);
  }
  if(mode==='login')return await success(unwrap(await auth.signInWithPassword({email,password,options:{captchaToken}})).session);
  if(mode==='code'){
   const data=unwrap(await auth.verifyOtp({email:destination,token:digits.map(d=>d.value).join(''),
    type:kind==='recover'?'recovery':kind==='signup'?'signup':'email',options:{captchaToken}}));
   if(!data.session)throw Error('session');
   if(kind==='recover'){display('password');return}
   return await success(data.session);
  }
  if(mode==='signup'&&!$('name').value.trim()){say('Please enter your name.');return}
  kind=mode;destination=email;await send(captchaToken);
 }catch(e){
  let msg=problem(e);
  if(mode==='code'&&action!=='resend'){
   digits.forEach(d=>d.value='');digits[0].focus();
   if(++failures>=3)msg+=' Request a new code if needed.';
  }
  if(e.code==='email_not_confirmed')msg='Verify your email first. Use Email code to continue.';
  if(action==='passkey'&&mode!=='resume'&&e.status!==429&&!/captcha/i.test(e.message))msg='Passkey sign-in did not finish. Retry or choose Email code.';
  say(msg);animate($('body'),[0,-6,6,-3,3,0].map(x=>({transform:'translateX('+x+'px)'})));
 }finally{
  attempt=null;if($('finish').hidden){pending(false);if(needsChallenge())loadCaptcha();if(mode==='code')digits[0].focus()}
 }
}
$('access').onsubmit=e=>{e.preventDefault();run('submit')};
$('passkey').onclick=()=>run('passkey');$('resend').onclick=()=>run('resend');
$('leave').onclick=async()=>{pending(true,'Signing out…');try{unwrap(await auth.signOut({scope:'local'}));location.replace('login.html')}catch(e){say(problem(e));pending(false)}};
addEventListener('pagehide',()=>{attempt?.abort();$('pass').value='';clearTimeout(waitTimer)});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
let frame=0;
addEventListener('pointermove',e=>{
 if(frame||reduced.matches||document.hidden)return;
 frame=requestAnimationFrame(()=>{
  frame=0;const st=document.body.style;
  st.setProperty('--x',32*(e.clientX/innerWidth-.5)+'px');st.setProperty('--y',25*(e.clientY/innerHeight-.5)+'px');
  st.setProperty('--lx',e.clientX+'px');st.setProperty('--ly',e.clientY+'px');
 });
},{passive:true});
$('submit').onpointermove=e=>{if(e.pointerType==='mouse'&&!reduced.matches){const b=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--pull',8*((e.clientX-b.left)/b.width-.5)+'px')}};
$('submit').onpointerleave=()=>$('submit').style.removeProperty('--pull');
async function init(){
 const q=new URLSearchParams(location.search);
 history.replaceState({mode:'login'},'',location.pathname);
 display('login');pending(true,'Checking session…');
 try{
  if(q.has('error'))throw Error('otp_expired');
  if(q.has('code')){
   const result=unwrap(await auth.exchangeCodeForSession(q.get('code')));
   if(result.redirectType==='recovery'){display('password');return}
   return await success(result.session);
  }
  const {session}=unwrap(await auth.getSession());
  if(session)return await success(session);
  if(q.get('recover')==='1')display('recover');
 }catch(e){say(q.has('code')?'Link expired or opened in a different browser. Request another email.':problem(e))}
 finally{if($('finish').hidden){pending(false);loadCaptcha()}}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'}).catch(()=>{});
init();
