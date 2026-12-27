/* Tanggal lokal, tantangan harian, login harian, minggu event. */
(function (G) {
'use strict';
const key=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const prev=k=>{const [y,m,d]=k.split('-').map(Number);return key(new Date(y,m-1,d-1));};
const REWARDS=[20,30,40,50,60,80,150];
function puzzle(k){
  k=k||key();
  const size=5+(G.LEVELS.hash(k)%3); /* 5×5 sampai 7×7 */
  return G.LEVELS.random('harian-'+k,500,null,size);
}
/* Status hadiah login hari ini. Jam yang dimundurkan tidak memberi hadiah ulang. */
function loginInfo(s){
  const t=key(),available=t>s.login.last;
  const streak=available?(s.login.last===prev(t)?s.login.streak+1:1):s.login.streak;
  return {available,streak,reward:REWARDS[(Math.max(1,streak)-1)%7],today:t};
}
function completeDaily(s){
  const t=key();if(s.daily.done[t])return null;
  s.daily.streak=s.daily.last===prev(t)?s.daily.streak+1:1;
  s.daily.last=t;s.daily.done[t]=true;
  return {reward:60+Math.min(s.daily.streak,7)*10,streak:s.daily.streak};
}
function week(){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return key(d);}
G.Daily={key,prev,puzzle,loginInfo,completeDaily,week,REWARDS};
})(typeof window !== 'undefined' ? window : globalThis);
