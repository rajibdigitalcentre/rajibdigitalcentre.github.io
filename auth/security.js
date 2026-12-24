import {client,unwrap,problem,identity} from './client.js?v=secure1';
const auth=client.auth,$=id=>document.getElementById(id);
const box=$('accountSafety'),report=$('resetResult');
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
box.addEventListener('toggle',()=>{
 if(!box.open)return;
 task(async()=>{
  const {session}=unwrap(await auth.getSession());
  $('currentSession').textContent='Current access token expires '+date(session.expires_at*1000)+'. Refresh is automatic.';
 });
});
$('others').onclick=()=>task(async()=>{
 if(!confirm('End all other RDC sessions?'))return;
 unwrap(await auth.signOut({scope:'others'}));return 'Other refresh sessions revoked.';
});
$('exitHere').onclick=async()=>{try{unwrap(await auth.signOut({scope:'local'}));location.replace('login.html')}catch(e){report.textContent=problem(e)}};
