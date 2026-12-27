/* Backend OPSIONAL (Supabase REST, tanpa SDK). Isi URL & anon key untuk mengaktifkan.
   Jangan pernah menaruh service_role key di sini. */
(function (G) {
'use strict';
const CONFIG={url:'',anonKey:''};
const KEY='kirana-session';
const ready=()=>/^https:\/\/.+/.test(CONFIG.url)&&CONFIG.anonKey.length>20;
const session=()=>{try{return JSON.parse(localStorage.getItem(KEY));}catch(e){return null;}};
const setSession=s=>{if(s)localStorage.setItem(KEY,JSON.stringify({access_token:s.access_token,refresh_token:s.refresh_token,expires:Date.now()+(s.expires_in||3600)*1000,user:s.user}));else localStorage.removeItem(KEY);};
async function req(path,opts={}){
  if(!ready())throw new Error('Mode online belum dikonfigurasi');
  if(navigator.onLine===false)throw new Error('Tidak ada koneksi internet');
  const s=opts.anon?null:session();
  const res=await fetch(CONFIG.url.replace(/\/$/,'')+path,{method:opts.method||'GET',
    headers:Object.assign({apikey:CONFIG.anonKey,Authorization:'Bearer '+(opts.token||(s&&s.access_token)||CONFIG.anonKey),'Content-Type':'application/json'},opts.headers),
    body:opts.body?JSON.stringify(opts.body):undefined});
  const text=await res.text();let j=null;try{j=text?JSON.parse(text):null;}catch(e){}
  if(!res.ok)throw new Error((j&&(j.msg||j.message||j.error_description))||('Server menolak ('+res.status+')'));
  return j;
}
async function fresh(){
  let s=session();if(!s)throw new Error('Silakan masuk dulu');
  if(Date.now()>s.expires-60000){
    const n=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',anon:true,body:{refresh_token:s.refresh_token}});
    setSession(n);s=session();
  }
  return s;
}
async function signIn(email,password,isNew){
  const r=await req(isNew?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{method:'POST',anon:true,body:{email,password}});
  if(!r.access_token)return 'Akun dibuat. Cek email untuk konfirmasi, lalu masuk.';
  setSession(r);return 'Berhasil masuk';
}
function google(){
  if(!ready())return;
  location.href=CONFIG.url.replace(/\/$/,'')+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(location.origin+location.pathname);
}
async function handleRedirect(){
  const h=new URLSearchParams(location.hash.slice(1));
  if(!ready()||!h.get('access_token'))return false;
  const token=h.get('access_token');
  history.replaceState(null,'',location.pathname);
  const user=await req('/auth/v1/user',{token});
  setSession({access_token:token,refresh_token:h.get('refresh_token'),expires_in:+h.get('expires_in'),user});
  return true;
}
async function sync(){
  const s=await fresh(),id=s.user.id;
  const rows=await req('/rest/v1/saves?select=data&user_id=eq.'+id);
  if(rows.length)G.Store.merge(rows[0].data);
  const st=G.Store.state,up={method:'POST',headers:{Prefer:'resolution=merge-duplicates'}};
  await req('/rest/v1/saves',Object.assign({body:{user_id:id,data:st,updated_at:new Date().toISOString()}},up));
  const stars=Object.values(st.stars).reduce((a,b)=>a+b,0);
  await req('/rest/v1/scores',Object.assign({body:{user_id:id,name:st.settings.name,stars,level:st.unlocked}},up));
  if(st.weekly.week===G.Daily.week())await req('/rest/v1/weekly_scores',Object.assign({body:{week:st.weekly.week,user_id:id,name:st.settings.name,score:st.weekly.score}},up));
  return 'Progres tersinkron';
}
const leaderboard=weekly=>req(weekly?'/rest/v1/weekly_scores?select=name,score&week=eq.'+G.Daily.week()+'&order=score.desc&limit=30':'/rest/v1/scores?select=name,stars,level&order=stars.desc&limit=30');
G.Online={ready,session,signIn,google,handleRedirect,sync,leaderboard,signOut:()=>setSession(null)};
})(window);
