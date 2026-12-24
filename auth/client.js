// Public project configuration. No service key, SMTP credentials or Turnstile secret.
export const origin = 'https://rajibdigital.cyou';
export const callback = origin + '/login.html';
export const siteKey = '0x4AAAAAAG7r8uHW8U5gSs7O';
export const codeLength = 6, lifetime = 3600, cooldown = 60;
export const client = window.supabase.createClient(origin+'/rdc-api',
  'rdc-gateway', {
    auth: {storageKey:'rdc-gateway-v1',flowType:'pkce', detectSessionInUrl:false, persistSession:true, autoRefreshToken:true,
      debug:false},
    global:{fetch:async(url,init={})=>{
      const to=new URL(url instanceof Request?url.url:url,location.href);
      if(to.origin!==origin||!to.pathname.startsWith('/rdc-api/'))throw Error('Invalid API origin');
      const ctrl=new AbortController(), stop=()=>ctrl.abort();
      const timer=setTimeout(stop,/\/rest\/v1\/rpc/.test(String(url))?120000:30000);
      if(init.signal?.aborted)stop();
      init.signal?.addEventListener('abort',stop,{once:true});
      try{return await fetch(url,{...init,credentials:'omit',redirect:'error',signal:ctrl.signal,cache:'no-store',referrerPolicy:'no-referrer'})}
      finally{clearTimeout(timer);init.signal?.removeEventListener('abort',stop)}
    }}
  });
export function unwrap({data,error}) { if(error) throw error; return data }
export async function identity() {
  const {user} = unwrap(await client.auth.getUser());
  if(user?.is_anonymous || !user?.id || !user.email_confirmed_at || !user.email) throw Error('unverified');
  const row=unwrap(await client.from('user_roles').select('role').eq('user_id',user.id).single());
  if(!['admin','customer'].includes(row?.role)) throw Error('permission');
  return {user,role:row.role};
}
export function problem(e) {
  const s=[e?.name,e?.code,e?.message,e?.originalError?.name].join(' ');
  if(e?.status===429 || /rate.limit|too many/i.test(s))return 'Too many attempts. Wait a few minutes before trying again.';
  if(/captcha/i.test(s))return 'Complete a fresh security check, then try again.';
  if(/otp.expired|invalid.*otp|token.*invalid/i.test(s))return 'Incorrect or expired code. Check the latest email or request another code.';
  if(/notallowed|cancel|webauthn|passkey|securityerror/i.test(s))return 'Passkey cancelled or unavailable. Try again or use an email code.';
  if(/weak.password|same.password|password.*weak/i.test(s))return 'Choose a different, stronger password.';
  if(/reauthentication|session.not.found|refresh.token|jwt.expired/i.test(s))return 'Sign in again before making this change.';
  if(/network|fetch|offline|timeout|aborted/i.test(s)||!navigator.onLine)return 'Connection interrupted. Reconnect and try again.';
  if(/PGRST|permission|unverified|42501/i.test(s))return 'Access not verified. Contact the centre if the problem continues.';
  return 'Could not complete this request. Check your details or try again later.';
}
