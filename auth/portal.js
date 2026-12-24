import {client,identity,unwrap} from './client.js?v=secure1';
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
 if(last?.uid && (!user || last.uid!==user.uid || last.role!==user.role)){
   if(!user){document.documentElement.style.visibility='hidden';location.replace('login.html');return}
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
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
const clean=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v);
const own=id=>{if(!uuid(id)||auth.currentUser?.uid!==id)throw Error('permission')};
const admin=id=>{if(auth.currentUser?.role!=='admin'||!uuid(id))throw Error('permission')};
export async function reportPayment(id,reference){
 if(!auth.currentUser?.uid||!uuid(id)||typeof reference!=='string'||(reference!==''&&!/^[A-Z0-9]{8,24}$/.test(reference)))throw Error('Invalid report');
 const result=unwrap(await client.rpc('report_payment',{p_id:id,p_reference:reference}));
 if(result!==id)throw Error('Report not recorded');
}
export async function readProfile(id){
 own(id);
 return unwrap(await client.from('profiles').select('name,phone,photo,address').eq('id',id).single());
}
export async function saveProfile(id,{name,phone,photo,address}){
 own(id);
 if(!clean(name,100)||!name.trim()||!clean(phone,24)||!clean(address,260)||!clean(photo,180000)||
   (phone&&!/^[+0-9 ()-]+$/.test(phone))||(photo&&!/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(photo)))throw Error('Invalid profile');
 const values={name,phone,photo,address};
 unwrap(await client.from('profiles').update(values).eq('id',id).select('id').single());
}
export async function statusUpdate(id,status){
 admin(id);
 if(!['New','Approved','In progress','Completed','Rejected'].includes(status))throw Error('Invalid status');
 unwrap(await client.from('service_requests').update({status}).eq('id',id).select('id').single());refresh();
}
export async function material(id){admin(id);return unwrap(await client.rpc('read_material',{p_id:id}))}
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
    const h=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const magic=Array.from(h,x=>x.toString(16).padStart(2,'0')).join('');
    const sig={'image/jpeg':/^ffd8ff/,'application/pdf':/^255044462d/,'image/png':/^89504e470d0a1a0a/,'image/webp':/^52494646.{8}57454250/};
    if(!sig[file.type].test(magic))throw Error('Invalid file.');
    const encoded=await new Promise((resolve,reject)=>{
     const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);
    });
    docs.push({name:'Document-'+(docs.length+1),type:file.type,data:encoded});
   }
   if(auth.currentUser!==owner)throw Error('Session changed.');
   const result=unwrap(await client.rpc('submit_request',{p_id:id,p_service:data.service,p_name:data.name,p_mobile:data.mobile,
     p_details:data.details||'',p_processing:processing,p_files:docs}));
   if(result!==id||owner!==auth.currentUser)throw Error('Session changed.');
   refresh();return id;
  })().catch(e=>{write=undefined;
    if(e.status===429||/request limit|rate limit/i.test(e.message))throw Error('Request limit reached. Please wait before trying again.');
    throw Error('Could not save. Check details and file sizes, then retry.')});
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
   const current=auth.currentUser;
   if(!current?.uid||(!owner&&current.role!=='admin')){schedule();return}
   const role=unwrap(await client.from('user_roles').select('role').eq('user_id',auth.currentUser.uid).single());
   if(stopped||current!==auth.currentUser)return;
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
