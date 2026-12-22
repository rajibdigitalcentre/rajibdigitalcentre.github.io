import {client,identity,unwrap} from './client.js';
export const auth={currentUser:null};
const subscribers=new Set();
const callbackCode=new URLSearchParams(location.search).get('code');
let epoch=0, last, scheduled,refresh=()=>{};
export function observe(handler){
 subscribers.add(handler);
 if(last!==undefined)handler(auth.currentUser);
 return ()=>subscribers.delete(handler);
}
function signal(user){
 if(last && user && (last.uid!==user.uid || last.role!==user.role)){
   document.documentElement.style.visibility='hidden';location.reload();return;
 }
 if(last!==undefined && last?.uid===user?.uid && last?.role===user?.role)return;
 auth.currentUser=last=user;
 for(const fn of subscribers)fn(user);
}
async function validate(){
 if(callbackCode)return;
 const current=++epoch;
 try{
  const {session}=unwrap(await client.auth.getSession());
  if(!session){if(current===epoch)signal(null);return}
  const {user,role}=await identity();
  if(current!==epoch)return;
  signal({uid:user.id,role,email:user.email,emailVerified:!!user.email_confirmed_at,
    displayName:typeof user.user_metadata?.full_name==='string'?user.user_metadata.full_name:'',
    metadata:{creationTime:user.created_at,lastSignInTime:user.last_sign_in_at}});
 }catch(e){
  if(epoch!==current)return;
  if([401,403].includes(e.status)){signal(null);return}
  signal({role:null});
 }
}
function schedule(){clearTimeout(scheduled);scheduled=setTimeout(validate,0)}
client.auth.onAuthStateChange(event=>{
 if(event==='SIGNED_OUT'){++epoch;signal(null)}
 else schedule();
});
addEventListener('online',schedule);
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
addEventListener('pagehide',()=>{document.documentElement.style.visibility='hidden'});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
if(callbackCode){
 location.replace('login.html?code='+encodeURIComponent(callbackCode));
}else schedule();
export async function signOut(){
 unwrap(await client.auth.signOut({scope:'local'}));
 location.replace('login.html');
}
export async function readProfile(id){
 return unwrap(await client.from('profiles').select('name,phone,photo,address').eq('id',id).single());
}
export async function saveProfile(id,values){
 unwrap(await client.from('profiles').update(values).eq('id',id).select('id').single());
}
export async function statusUpdate(id,status){
 unwrap(await client.from('service_requests').update({status}).eq('id',id).select('id').single());refresh();
}
export async function material(id){return unwrap(await client.rpc('read_material',{p_id:id}))}
export function requestWriter(){
 const id=crypto.randomUUID(),owner=auth.currentUser;
 let write;
 return (data,processing,files=[])=>{
  if(!owner?.uid||owner!==auth.currentUser)return Promise.reject(Error('Session changed. Sign in again.'));
  return write ||= (async()=>{
   if(new TextEncoder().encode(processing).length>12000||files.length>10)throw Error('Application too long.');
   const docs=[];
   for(const file of files){
    if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)||!file.size||file.size>614400)throw Error('Invalid file.');
    const encoded=await new Promise((resolve,reject)=>{
     const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);
    });
    docs.push({name:(file.name||'Document').slice(0,120),type:file.type,data:encoded});
   }
   if(auth.currentUser!==owner)throw Error('Session changed.');
   unwrap(await client.rpc('submit_request',{p_id:id,p_service:data.service,p_name:data.name,p_mobile:data.mobile,
     p_details:data.details||'',p_processing:processing,p_files:docs}));
   refresh();
  })().catch(()=>{write=undefined;throw Error('Could not save. Check details and file sizes, then retry.')});
 };
}
// Only foreground summaries are polled. Never download application documents in the list.
export function watchRequests(owner,render,failed){
 let stopped=false,timer,loading=false,again=false,previous='';
 async function read(){
  clearTimeout(timer);
  if(stopped||document.hidden)return;
  if(loading){again=true;return}
  loading=true;
  try{
   const role=unwrap(await client.from('user_roles').select('role').eq('user_id',auth.currentUser.uid).single());
   if(role.role!==auth.currentUser.role){schedule();return}
   const rows=[];
   for(let offset=0;!stopped;offset+=100){
    let q=client.from('service_requests').select('id,uid,legacy_id,service,name,mobile,status,details,created_at,updated_at')
      .order('created_at',{ascending:false}).order('id').range(offset,offset+99);
    if(owner)q=q.eq('uid',owner);
    const batch=unwrap(await q);rows.push(...batch);
    if(batch.length<100)break;
   }
   if(stopped)return;
   const tag=rows.map(r=>r.id+':'+r.updated_at+':'+r.status).join('|')+'!';
   if(tag!==previous){
    render(rows.map(r=>({...r,ref:r.legacy_id||r.id,createdAt:new Date(r.created_at)})));previous=tag;
   }
  }catch(e){previous='';if(!stopped){failed();if([401,403,406].includes(e.status)||['PGRST116','42501','PGRST301','PGRST303'].includes(e.code))schedule()}}
  finally{loading=false;if(!stopped){timer=setTimeout(read,again?0:45000);again=false}}
 }
 refresh=read;read();document.addEventListener('visibilitychange',read);
 return ()=>{stopped=true;clearTimeout(timer);document.removeEventListener('visibilitychange',read);if(refresh===read)refresh=()=>{}};
}
