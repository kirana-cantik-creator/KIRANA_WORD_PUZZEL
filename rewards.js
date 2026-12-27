/* Koin, riwayat, achievement, toko. */
(function (G) {
'use strict';
const S=()=>G.Store.state;
const totalStars=()=>Object.values(S().stars).reduce((a,b)=>a+b,0);
const done=()=>Object.keys(S().stars).length;
function coins(n,why){
  const s=S();if(n<0&&s.coins+n<0)return false;
  s.coins+=n;s.history.unshift({t:Date.now(),n,why});s.history.length=Math.min(s.history.length,200);
  G.Store.save();return true;
}
const A=(id,icon,name,goal,value,reward)=>({id,icon,name,goal,value,reward});
const ACH=[
  A('w1','🌱','Kata pertama',1,()=>S().stats.words,10),
  A('w100','📚','100 kata ditemukan',100,()=>S().stats.words,50),
  A('w500','🧠','500 kata ditemukan',500,()=>S().stats.words,150),
  A('w2000','👑','2.000 kata ditemukan',2000,()=>S().stats.words,500),
  A('l1','🎯','Level pertama selesai',1,done,10),
  A('l20','🚀','20 level selesai',20,done,50),
  A('l100','🏅','100 level selesai',100,done,150),
  A('l500','🏆','500 level selesai',500,done,500),
  A('l2000','💎','Tamat 2.000 level',2000,done,2000),
  A('s50','⭐','Kumpulkan 50 bintang',50,totalStars,60),
  A('s600','🌟','Kumpulkan 600 bintang',600,totalStars,400),
  A('p25','✨','25 puzzle tanpa petunjuk',25,()=>S().stats.perfect,100),
  A('b10','🎁','10 kata bonus',10,()=>S().stats.bonus,40),
  A('b100','🔎','100 kata bonus',100,()=>S().stats.bonus,200),
  A('d3','🔥','Streak harian 3 hari',3,()=>S().daily.streak,60),
  A('d7','☀️','Streak harian 7 hari',7,()=>S().daily.streak,200),
  A('t5','⏱️','5 puzzle dalam Mode Waktu',5,()=>Math.max(0,...Object.values(S().modes.time).map(Number)),80),
  A('o10','♾️','10 puzzle Tanpa Batas',10,()=>S().modes.endless,80),
  A('o20','🧩','10 puzzle Asah Otak',10,()=>S().modes.brain,120)
];
function checkAchievements(){
  const got=[];
  for(const a of ACH)if(!S().achievements[a.id]&&a.value()>=a.goal){
    S().achievements[a.id]=Date.now();coins(a.reward,'Achievement: '+a.name);got.push(a);
  }
  return got;
}
const THEMES=[{id:'pink',name:'Permen Pink',price:0},{id:'langit',name:'Langit Biru',price:200},{id:'malam',name:'Malam Ungu',price:300},{id:'kuning',name:'Mentari',price:300}];
const SHOP=[
  {id:'letter5',icon:'💡',name:'5 Petunjuk Huruf',price:100,buy:s=>s.inventory.letter+=5},
  {id:'locate3',icon:'📍',name:'3 Petunjuk Lokasi',price:150,buy:s=>s.inventory.locate+=3},
  {id:'box',icon:'🎁',name:'Peti Misteri (isi petunjuk)',price:120,buy:s=>{const n=2+Math.floor(Math.random()*5),m=Math.floor(Math.random()*3);s.inventory.letter+=n;s.inventory.locate+=m;return 'Kamu dapat '+n+' petunjuk huruf dan '+m+' petunjuk lokasi';}}
];
G.Rewards={coins,ACH,checkAchievements,THEMES,SHOP,totalStars,done};
})(window);
