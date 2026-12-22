import {client,unwrap,problem,canUseKey,identity} from './client.js';
const auth=client.auth,$=id=>document.getElementById(id);
const box=$('accountSafety'),report=$('resetResult'),keys=$('savedKeys');
let active=false,abort;
const date=s=>s?new Date(s).toLocaleString('en-IN'):'Unavailable';
async function task(fn){
 if(active)return;active=true;
 box.setAttribute('aria-busy','true');report.textContent='Please wait…';
 try{
  const {user}=await identity();
  if(!box.open||user.id!==$('accountKey').textContent)throw Error('permission');
  report.textContent=await fn()||'';
 }catch(e){report.textContent=problem(e)}
 finally{box.removeAttribute('aria-busy');active=false;abort=null}
}
function button(label,fn){
 const el=document.createElement('button');el.type='button';el.className='btn btn-o';el.textContent=label;
 el.onclick=()=>task(fn);return el;
}
async function list(){
 keys.replaceChildren();
 if(!auth.passkey){keys.textContent='Passkey management unavailable.';return}
 const entries=unwrap(await auth.passkey.list());
 if(!entries.length)keys.textContent='No registered passkeys.';
 for(const [i,key] of entries.entries()){
  const card=document.createElement('div'),text=document.createElement('p');
  text.textContent=(key.friendly_name||'Passkey '+(i+1))+' · Added '+date(key.created_at);
  card.append(text,button('Rename',async()=>{
   const name=prompt('Passkey name (up to 120 characters)',key.friendly_name||'')?.trim();
   if(!name)return;
   if(name.length>120)return 'Choose a shorter name.';
   unwrap(await auth.passkey.update({passkeyId:key.id,friendlyName:name}));await list();return 'Passkey renamed.';
  }),button('Remove',async()=>{
   if(!confirm('Remove this passkey from RDC? Keep access to your email for recovery.'))return;
   unwrap(await auth.passkey.delete({passkeyId:key.id}));await list();return 'Removed from RDC. Remove the device copy separately.';
  }));keys.append(card);
 }
}
box.addEventListener('toggle',()=>{
 if(!box.open){abort?.abort();$('changePassword').value='';return}
 keys.replaceChildren();$('enroll').hidden=!canUseKey();
 task(async()=>{
  const {session}=unwrap(await auth.getSession());
  $('currentSession').textContent='Current access token expires '+date(session.expires_at*1000)+'. Refresh is automatic.';
  await list();
 });
});
$('enroll').onclick=()=>task(async()=>{
 abort=new AbortController();
 report.textContent='Use the secure prompt on your device.';
 unwrap(await auth.registerPasskey({options:{signal:abort.signal}}));await list();return 'Passkey registered.';
});
$('refreshKeys').onclick=()=>task(list);
$('setPassword').onclick=()=>task(async()=>{
 const pw=$('changePassword');if(pw.value.length<12)return 'Use at least 12 characters.';
 try{unwrap(await auth.updateUser({password:pw.value}));return 'Password changed. Sign out other sessions if needed.'}
 finally{pw.value=''}
});
$('others').onclick=()=>task(async()=>{
 if(!confirm('End all other RDC sessions?'))return;
 unwrap(await auth.signOut({scope:'others'}));return 'Other refresh sessions revoked.';
});
$('exitHere').onclick=async()=>{try{unwrap(await auth.signOut({scope:'local'}));location.replace('login.html')}catch(e){report.textContent=problem(e)}};
$('mailReset').onclick=async()=>{
 if(!confirm('Sign out to recover your password with your email?'))return;
 try{
  document.documentElement.dataset.recover='1';
  unwrap(await auth.signOut({scope:'local'}));location.replace('login.html?recover=1');
 }catch(e){delete document.documentElement.dataset.recover;report.textContent=problem(e)}
};
$('profileDialog').addEventListener('close',()=>{abort?.abort();box.open=false;keys.replaceChildren();$('changePassword').value=''});
