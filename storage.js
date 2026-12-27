/* IndexedDB (utama) + localStorage (cadangan). Versi dengan rev tertinggi yang dipakai. */
(function (G) {
'use strict';
const KEY='kirana-state-v1', DB='kirana-wp';
const defaults=()=>({v:1,rev:0,updated:0,coins:100,unlocked:1,lastLevel:1,
  stars:{},history:[],achievements:{},claimed:{},inventory:{letter:0,locate:0},themes:['pink'],
  stats:{words:0,bonus:0,puzzles:0,hints:0,perfect:0,playMs:0},
  settings:{music:true,sfx:true,vibrate:true,theme:'pink',font:'normal',lang:'id',saver:false,cheer:true,name:'Pemain'},
  daily:{done:{},streak:0,last:''},login:{streak:0,last:''},
  modes:{time:{},category:{},brain:0,endless:0,zen:0},
  notes:[],deleted:{},greetings:['Semangat, kamu pasti bisa!','Kamu pintar!','Kamu hebat!','Wah, keren sekali!','Terus, sedikit lagi!'].map((text,i)=>({id:'g'+i,text,t:0})),bonusFound:{},resume:null,weekly:{week:'',score:0}});

const num=(v,d,max)=>Number.isFinite(v)&&v>=0?Math.min(v,max||1e12):d;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
/* Validasi data tersimpan / file backup: hanya bentuk yang dikenal yang diterima. */
function sanitize(raw){
  const d=defaults();if(!obj(raw))return d;
  for(const k in d){
    const a=d[k],b=raw[k];
    if(k==='resume'){d[k]=obj(b)&&Array.isArray(b.grid)&&Array.isArray(b.words)&&Array.isArray(b.paths)&&Array.isArray(b.found)&&G.LEVELS.validate(b.grid,b.size,b.words,b.paths)?b:null;continue;}
    if(typeof a==='number')d[k]=num(b,a);
    else if(Array.isArray(a)){if(Array.isArray(b))d[k]=b;}
    else if(obj(a)&&obj(b)){
      const m=Object.assign({},a,b);
      for(const s in a){
        if(typeof a[s]!==typeof m[s]||Array.isArray(a[s])!==Array.isArray(m[s])||m[s]===null)m[s]=a[s];
        else if(typeof a[s]==='number')m[s]=num(m[s],a[s]);
      }
      d[k]=m;
    }
  }
  d.coins=Math.floor(num(d.coins,100,1e9));
  d.unlocked=Math.min(2000,Math.max(1,Math.floor(d.unlocked)));
  d.lastLevel=Math.min(d.unlocked,Math.max(1,Math.floor(d.lastLevel)));
  for(const k in d.stars){const n=+k,s=d.stars[k];if(!(n>=1&&n<=2000&&[1,2,3].includes(s)))delete d.stars[k];}
  d.history=d.history.filter(h=>obj(h)&&Number.isFinite(h.t)&&Number.isFinite(h.n)&&typeof h.why==='string').slice(0,200);
  d.themes=d.themes.filter(t=>typeof t==='string');if(!d.themes.includes('pink'))d.themes.push('pink');
  d.settings.name=String(d.settings.name).replace(/[<>&"']/g,'').slice(0,20)||'Pemain';
  const item=(x,max)=>obj(x)&&typeof x.id==='string'&&/^[a-z0-9]{1,30}$/.test(x.id)&&typeof x.text==='string'&&x.text.length<=max&&Number.isFinite(x.t);
  d.notes=d.notes.filter(x=>item(x,1000));d.greetings=d.greetings.filter(x=>item(x,60));
  return d;
}
const voices={};
function takeVoices(v,keep){
  if(!obj(v))return;
  for(const id in v)if(/^[a-z0-9]{1,30}$/.test(id)&&typeof v[id]==='string'&&v[id].startsWith('data:audio/')&&v[id].length<=200000&&!(keep&&voices[id]))voices[id]=v[id];
}
function saveVoices(){if(!db)return;try{db.transaction('kv','readwrite').objectStore('kv').put(Object.assign({},voices),KEY+'-voices');}catch(e){console.warn(e);}}
let db=null,state=defaults(),timer=null;
function open(){return new Promise(res=>{
  if(!G.indexedDB)return res(null);
  try{
    const q=indexedDB.open(DB,1);
    q.onupgradeneeded=()=>q.result.createObjectStore('kv');
    q.onsuccess=()=>res(q.result);q.onerror=q.onblocked=()=>res(null);
  }catch(e){res(null);}
  setTimeout(()=>res(null),2500);
});}
function idbGet(k){return new Promise(res=>{if(!db)return res(null);try{const q=db.transaction('kv').objectStore('kv').get(k||KEY);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null);}catch(e){res(null);}});}
function idbPut(v){if(!db)return;try{db.transaction('kv','readwrite').objectStore('kv').put(v,KEY);}catch(e){console.warn(e);}}
function lsGet(){try{return JSON.parse(localStorage.getItem(KEY));}catch(e){return null;}}
async function load(){
  db=await open();
  const a=await idbGet(),b=lsGet();
  const best=[a,b].filter(Boolean).sort((x,y)=>(y.rev||0)-(x.rev||0))[0];
  state=sanitize(best);takeVoices(await idbGet(KEY+'-voices'));return state;
}
function flush(){
  clearTimeout(timer);timer=null;
  state.rev++;state.updated=Date.now();
  const json=JSON.stringify(state);
  try{localStorage.setItem(KEY,json);}catch(e){console.warn('localStorage penuh',e);}
  idbPut(JSON.parse(json));
}
function save(){if(!timer)timer=setTimeout(flush,120);}
function replace(raw){const r=state.rev;state=sanitize(raw);state.rev=Math.max(r,state.rev);flush();return state;}
function exportJSON(){return JSON.stringify({app:'kirana-word-puzzle',exported:new Date().toISOString(),data:state,voices},null,1);}
function importJSON(text){
  if(text.length>8e6)throw new Error('File terlalu besar');
  const j=JSON.parse(text);
  if(!j||j.app!=='kirana-word-puzzle'||!obj(j.data))throw new Error('Bukan file backup Kirana Word Puzzle');
  for(const k in voices)delete voices[k];takeVoices(j.voices);saveVoices();
  return replace(j.data);
}
/* Gabungkan progres lokal & cloud tanpa kehilangan level/bintang. Koin mengikuti data terbaru. */
function merge(cloud,cloudVoices){
  const c=sanitize(cloud),l=state,newer=(c.stats.puzzles>l.stats.puzzles||(c.stats.puzzles===l.stats.puzzles&&c.updated>l.updated))?c:l;
  const m=JSON.parse(JSON.stringify(newer));
  m.unlocked=Math.max(c.unlocked,l.unlocked);
  for(const s of [c.stars,l.stars])for(const k in s)m.stars[k]=Math.max(m.stars[k]||0,s[k]);
  Object.assign(m.achievements,c.achievements,l.achievements);
  Object.assign(m.claimed,c.claimed,l.claimed);
  Object.assign(m.daily.done,c.daily.done,l.daily.done);
  m.themes=[...new Set([...c.themes,...l.themes])];
  const byId=(a,b)=>{const map=new Map();for(const x of a.concat(b)){const o=map.get(x.id);if(!o||x.t>=o.t)map.set(x.id,x);}return [...map.values()];};
  m.notes=byId(c.notes,l.notes);m.greetings=byId(c.greetings,l.greetings);
  m.deleted=Object.assign({},c.deleted,l.deleted);
  takeVoices(cloudVoices,true);for(const id in m.deleted)delete voices[id];saveVoices();
  return replace(m);
}
G.Store={load,save,flush,replace,exportJSON,importJSON,merge,sanitize,voices,saveVoices,get state(){return state;},
  reset(){const {settings,notes,greetings,deleted,rev}=state;state=Object.assign(defaults(),{settings,notes,greetings,deleted});state.rev=rev;flush();}};
})(typeof window !== 'undefined' ? window : globalThis);
