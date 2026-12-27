/* Generator puzzle deterministik + validator + solver. 2000 level dibuat dari seed tetap. */
(function (G) {
'use strict';
const TOTAL = 2000;
const BANDS = [[1,20,3],[21,120,4],[121,400,5],[401,900,6],[901,1500,7],[1501,2000,8]];
const DIFF = [[100,'Pemula'],[300,'Mudah'],[700,'Menengah'],[1200,'Sulit'],[1700,'Ahli'],[Infinity,'Master']];
const FILLER = 'aaaaaaaaaaaaannnnnnnneeeeeeeiiiiiiuuuuuttttrrrrssskkkklllmmmdddgggpppbbbhhooojcywf';

function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

const NB = {};
function neighbors(n){
  if(NB[n]) return NB[n];
  return NB[n]=Array.from({length:n*n},(_,i)=>{
    const y=Math.floor(i/n),x=i%n,out=[];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy)continue;
      const X=x+dx,Y=y+dy;
      if(X>=0&&Y>=0&&X<n&&Y<n)out.push(Y*n+X);
    }
    return out;
  });
}

function config(level){
  const L=Math.max(1,level|0);
  const band=BANDS.find(b=>L<=b[1])||BANDS[BANDS.length-1];
  const t=Math.min(1,(L-band[0])/(band[1]-band[0]));
  const size=band[2];
  return {
    size, t,
    diff: DIFF.find(d=>L<=d[0])[1],
    fill: Math.min(0.94, size===3 ? 0.78+0.16*t : 0.70+0.18*t+(size-4)*0.015),
    minLen: size>=7 ? 4 : 3,
    maxLen: [0,0,0,5,6,7,8,9,10][size],
    twist: Math.min(1,(size-3)/5*0.8+t*0.3)
  };
}

/* Pilih kata agar jumlah huruf mendekati kapasitas papan. usage membuat kata bergiliran. */
function pickWords(r,pool,cfg,usage){
  let left=Math.max(cfg.minLen*2,Math.round(cfg.size*cfg.size*cfg.fill));
  const order=pool.filter(w=>w.length>=cfg.minLen&&w.length<=cfg.maxLen)
    .map(w=>[w,(usage?(usage.get(w)||0):0)+r()*1.5-(w.length/cfg.maxLen)*cfg.t*0.4])
    .sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
  const out=[];
  for(const w of order){
    if(left<cfg.minLen)break;
    if(w.length>left)continue;
    const rest=left-w.length;
    if(!out.length && cfg.size===3 && rest<3)continue;
    if(rest>0&&rest<cfg.minLen&&left>=cfg.minLen*2)continue;
    out.push(w);left-=w.length;
  }
  return out;
}

/* Tempatkan kata sebagai jalur bersebelahan (8 arah) tanpa tumpang tindih. */
function place(r,n,words,blocked,twist){
  const nb=neighbors(n);
  const order=words.map((w,i)=>i).sort((a,b)=>words[b].length-words[a].length);
  for(let attempt=0;attempt<300;attempt++){
    const used=new Uint8Array(n*n);
    if(blocked)blocked.forEach(i=>used[i]=1);
    const paths=new Array(words.length);let ok=true;
    const free=i=>nb[i].reduce((s,j)=>s+(used[j]?0:1),0);
    for(const wi of order){
      const len=words[wi].length;let budget=400,found=null;
      const path=[];
      const walk=i=>{
        used[i]=1;path.push(i);
        if(path.length===len){found=path.slice();return true;}
        const prev=path.length>1?i-path[path.length-2]:null;
        const next=nb[i].filter(j=>!used[j]).map(j=>[j, r()*(1+attempt%3) + free(j)*(attempt>2?0.45:0.1) - (prev!==null&&j-i===prev?(1-twist)*1.6:0)]).sort((a,b)=>a[1]-b[1]);
        for(const [j] of next){if(--budget<0)break;if(walk(j))return true;}
        used[i]=0;path.pop();return false;
      };
      const starts=[];for(let i=0;i<n*n;i++)if(!used[i])starts.push([i,r()*3+(attempt>2?free(i):0)]);
      starts.sort((a,b)=>a[1]-b[1]);
      for(const [s] of starts.slice(0,24)){path.length=0;budget=400;if(walk(s))break;}
      if(!found){ok=false;break;}
      paths[wi]=found;
    }
    if(ok)return paths;
  }
  return null;
}

function validate(grid,n,words,paths){
  if(!words.length||grid.length!==n*n||paths.length!==words.length)return false;
  const nb=neighbors(n),used=new Set();
  return words.every((w,k)=>{
    const p=paths[k];
    return p&&p.length===w.length&&p.every((c,i)=>{
      if(used.has(c)||grid[c]!==w[i]||(i&&!nb[p[i-1]].includes(c)))return false;
      used.add(c);return true;
    });
  });
}

/* Cari apakah semua kata tersisa masih bisa ditemukan pada sel yang belum terkunci. */
function solve(grid,n,words,locked,budget){
  const nb=neighbors(n),used=new Uint8Array(n*n);locked.forEach(i=>used[i]=1);
  const order=words.map((w,i)=>i).sort((a,b)=>words[b].length-words[a].length);
  const paths=new Array(words.length);let steps=budget||150000;
  const word=k=>{
    if(k===order.length)return true;
    const w=words[order[k]],path=[];
    const walk=(i,d)=>{
      if(--steps<0||used[i]||grid[i]!==w[d])return false;
      used[i]=1;path.push(i);
      if(d===w.length-1){paths[order[k]]=path.slice();if(word(k+1))return true;}
      else for(const j of nb[i])if(walk(j,d+1))return true;
      used[i]=0;path.pop();return false;
    };
    for(let s=0;s<n*n;s++)if(walk(s,0))return true;
    return false;
  };
  return word(0)?paths:null;
}

function build(seedText,cfg,words){
  words=words.slice();
  for(let k=0;k<40;k++){
    const r=rng(hash(seedText+':'+k));
    const paths=place(r,cfg.size,words,null,cfg.twist);
    if(paths){
      const grid=Array.from({length:cfg.size*cfg.size},()=>FILLER[Math.floor(r()*FILLER.length)]);
      paths.forEach((p,w)=>p.forEach((c,i)=>grid[c]=words[w][i]));
      if(validate(grid,cfg.size,words,paths))return {size:cfg.size,grid,words,paths,diff:cfg.diff};
    }
    if(k%4===3&&words.length>2)words.pop(); /* terlalu padat: kurangi satu kata */
  }
  throw new Error('Gagal membuat puzzle '+seedText);
}

/* Rencana 2000 level: dibangun berurutan agar kata bergiliran & kombinasi tidak berulang. */
const plan=[],usage=new Map(),seen=new Set();
function planTo(level){
  const cats=G.KAMUS.id.cats,keys=Object.keys(cats);
  while(plan.length<level){
    const L=plan.length+1,cfg=config(L);
    const mixed=L%5===0;
    const key=mixed?null:keys[(L-Math.floor(L/5)-1)%keys.length];
    const pool=mixed?[...new Set(keys.flatMap(k=>cats[k].words))]:cats[key].words;
    let words,sig;
    for(let k=0;k<30;k++){
      words=pickWords(rng(hash('L'+L+'#'+k)),pool,cfg,usage);
      sig=words.slice().sort().join();
      if(words.length>=2&&!seen.has(sig))break;
    }
    seen.add(sig);words.forEach(w=>usage.set(w,(usage.get(w)||0)+1));
    plan.push({cat:mixed?'Campuran':cats[key].name,words});
  }
}
function level(L){
  L=Math.min(TOTAL,Math.max(1,L|0));planTo(L);
  const p=build('kirana-'+L,config(L),plan[L-1].words);
  p.cat=plan[L-1].cat;return p;
}
/* Puzzle bebas: harian, kategori, waktu, santai, tanpa batas. */
function random(seed,level_,catKey,size){
  const cfg=config(level_);
  if(size){const ref=config(BANDS.find(b=>b[2]===size)[0]+5);Object.assign(cfg,ref);}
  const cats=G.KAMUS.id.cats,keys=Object.keys(cats),r=rng(hash(seed));
  const key=catKey||keys[Math.floor(r()*keys.length)];
  for(let k=0;k<20;k++){
    const words=pickWords(r,cats[key].words,cfg,null);
    if(words.length<2)continue;
    try{const p=build(seed+(k?'~'+k:''),cfg,words);p.cat=cats[key].name;return p;}catch(e){/* coba kombinasi lain */}
  }
  /* cadangan: kategori tidak cukup untuk papan sekecil ini, pakai kategori lain */
  return random(seed+'+',level_,keys[(keys.indexOf(key)+1)%keys.length],size);
}
G.LEVELS={TOTAL,BANDS,config,level,random,validate,solve,place,neighbors,rng,hash,shuffle,FILLER};
})(typeof window !== 'undefined' ? window : globalThis);
