// Public project configuration. No service key, SMTP credentials or Turnstile secret.
export const origin = 'https://rajibdigital.cyou';
export const callback = origin + '/login.html';
export const siteKey = '0x4AAAAAAG7r8uHW8U5gSs7O';
export const codeLength = 6, lifetime = 3600, cooldown = 60;
export const client = window.supabase.createClient('https://yuioefmxpijuavbyuuwq.supabase.co',
  'sb_publishable_i2HqXVjWD1B0puQCIwyQWw_iSQxbDaY', {
    auth: {flowType:'pkce', detectSessionInUrl:false, persistSession:true, autoRefreshToken:true,
      debug:false},
    global:{fetch:async(url,init={})=>{
      const to=new URL(url instanceof Request?url.url:url,location.href);
      if(location.origin!==origin || to.origin!=='https://yuioefmxpijuavbyuuwq.supabase.co' || !/^\/(auth|rest)\/v1\//.test(to.pathname))throw Error('Invalid API origin');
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
  if(/over_email_send_rate_limit/i.test(s))return 'The email sending limit was reached. Please try again later.';
  if(/email_provider_disabled|otp_disabled|signups?[_ ]not[_ ]allowed|signup_disabled/i.test(s))return 'Email sign-in is unavailable. Please contact the centre.';
  if(/invalid api key|unauthorized_client/i.test(s))return 'Sign-in configuration error. Contact the centre.';
  if(/email_address_invalid|invalid email/i.test(s))return 'Enter a valid email address and try again.';
  if(/error sending|mailer|smtp|email.*delivery/i.test(s))return 'The mail service could not send the code. Contact the centre if this continues.';
  if(e?.status===429 || /rate.limit|too many/i.test(s))return 'Too many attempts. Wait a few minutes before trying again.';
  if(/captcha/i.test(s))return 'Complete a fresh security check, then try again.';
  if(/otp.expired|invalid.*otp|token.*invalid/i.test(s))return 'Incorrect or expired code. Check the latest email or request another code.';
  if(e?.status>=500)return 'Email service unavailable. Please wait a moment and try again.';
  if(/not.allowed|user_banned/i.test(s))return 'We could not verify account access. Contact the centre.';
  if(/reauthentication|session.not.found|refresh.token|jwt.expired/i.test(s))return 'Sign in again before making this change.';
  if(/network|fetch|offline|timeout|aborted|load failed/i.test(s)||!navigator.onLine)return 'Connection interrupted. Reconnect and try again.';
  if(/PGRST|permission|unverified|42501/i.test(s))return 'Access not verified. Contact the centre if the problem continues.';
  return 'Could not complete this request. Check your details or try again later.';
}
