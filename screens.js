/* Menu, peta level, toko, achievement, peringkat, pengaturan, tentang. */
(function (G) {
'use strict';
const $=(s,r)=>(r||document).querySelector(s);
const S=()=>G.Store.state,t=s=>G.T(s),esc=s=>G.esc(s);
const app=$('#app'),modalEl=$('#modal'),toastEl=$('#toast'),canvas=$('#fx');
let current='menu',mapPage=0,toastQ=[],toastBusy=false,parts=[],raf=0,modalLocked=false;

/* ---------- utilitas UI ---------- */
function toast(m){if(toastQ.includes(m))return;toastQ.push(m);if(toastQ.length>3)toastQ.shift();if(!toastBusy)nextToast();}
function nextToast(){
  const m=toastQ.shift();if(!m){toastBusy=false;return;}
  toastBusy=true;toastEl.textContent=m;toastEl.classList.add('show');
  setTimeout(()=>{toastEl.classList.remove('show');setTimeout(nextToast,200);},1800);
}
function modal(html,lock){modalLocked=!!lock;modalEl.innerHTML=`<div class="card">${html}</div>`;modalEl.hidden=false;}
function close(){modalEl.hidden=true;modalEl.innerHTML='';}
function confirmBox(text,yes){
  modal(`<h2>Yakin?</h2><p>${esc(text)}</p><button class="btn danger" id="yes">Ya</button><button class="btn" data-a="close">Batal</button>`);
  $('#yes').onclick=()=>{close();yes();};
}
function particles(points,n){
  const c=['#ff5fa8','#ffd23f','#8b5cf6','#2f9bf4','#fff'];
  points.forEach(([x,y])=>{for(let i=0;i<n&&parts.length<250;i++){const a=Math.random()*6.28,v=1+Math.random()*4;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,l:40+Math.random()*25,c:c[i%5],r:2+Math.random()*4});}});
  if(!raf)raf=requestAnimationFrame(frame);
}
function frame(){
  const g=canvas.getContext('2d');
  if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight;}
  g.clearRect(0,0,canvas.width,canvas.height);
  parts=parts.filter(p=>--p.l>0);
  parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.15;g.globalAlpha=Math.min(1,p.l/30);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,6.28);g.fill();});
  raf=parts.length?requestAnimationFrame(frame):0;
}
function applySettings(){
  const s=S().settings,b=document.body;
  b.dataset.theme=s.theme;b.dataset.font=s.font;b.classList.toggle('saver',s.saver);
  G.Sound.syncMusic();
}
/* ---------- navigasi (tombol Back Android mengikuti history) ---------- */
function go(name,replace){
  if(name!==current||replace){
    if(replace||name==='menu')history.replaceState({s:name},'');
    else if(current==='menu')history.pushState({s:name},'');
    else history.replaceState({s:name},'');
  }
  render(name);
}
function enter(name){ /* dipakai layar permainan */
  close();
  if(current==='menu')history.pushState({s:name},'');else history.replaceState({s:name},'');
  current=name;
}
function back(){
  close();
  const p=G.Game.puzzle;
  if(current==='game'&&p){
    const to={classic:'map',category:'categories',time:'time',zen:'zen'}[p.mode]||'menu';
    G.Game.leave();return to==='menu'?home():render(to);
  }
  home();
}
function home(){if(history.state&&history.state.s!=='menu')history.back();else render('menu');}
function render(name){
  if(current==='game'&&name!=='game')G.Game.leave();
  current=name;close();
  app.innerHTML=SCREENS[name]();
  if(AFTER[name])AFTER[name]();
  window.scrollTo(0,0);const sc=$('.scroll');if(sc&&name!=='map')sc.scrollTop=0;
}
const page=(title,body)=>`<section class="screen"><header class="bar"><button class="icon" data-a="back" aria-label="Kembali">‹</button><div class="title"><b>${t(title)}</b></div><span class="chip">🪙 ${S().coins}</span></header><div class="scroll">${body}</div></section>`;
const btn=(a,icon,label,sub,cls,v)=>`<button class="item ${cls||''}" data-a="${a}"${v!==undefined?` data-v="${v}"`:''}><i>${icon}</i><span><b>${t(label)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;

const SCREENS={
menu(){
  const s=S(),r=s.resume,li=G.Daily.loginInfo(s);
  return `<section class="screen"><div class="scroll menu">
    <div class="top"><span class="chip">🪙 ${s.coins}</span><span class="chip">⭐ ${G.Rewards.totalStars()}</span>${li.available?'<button class="chip gift" data-a="login">🎁 Hadiah</button>':''}</div>
    <img class="logo" src="assets/logo.webp" alt="Kirana Word Puzzle">
    ${btn('play','▶️','Mulai Bermain','Level '+s.unlocked,'primary')}
    ${btn('resume','⏯️','Lanjutkan Permainan',r?r.title+' · '+r.found.length+'/'+r.words.length+' kata':'Level '+s.lastLevel,'')}
    <div class="grid2">
      ${btn('nav','🗺️','Pilih Level','2.000 level','', 'map')}
      ${btn('daily','📅','Tantangan Harian',s.daily.done[G.Daily.key()]?'Selesai ✓':'Baru!')}
      ${btn('nav','🗂️','Mode Kategori','16 kategori','','categories')}
      ${btn('nav','⏱️','Mode Waktu','Kejar skor','','time')}
      ${btn('nav','🌸','Mode Santai','Tanpa waktu','','zen')}
      ${btn('brain','🧠','Asah Otak','Kata tersembunyi')}
      ${btn('endless','♾️','Tanpa Batas','Puzzle #'+(s.modes.endless+1))}
      ${btn('nav','🏅','Achievement',Object.keys(s.achievements).length+'/'+G.Rewards.ACH.length,'','achievements')}
      ${btn('nav','🛒','Toko Koin','Petunjuk & tema','','shop')}
      ${btn('nav','🌐','Peringkat Online',G.Online.ready()?'Papan skor':'Opsional','','ranking')}
      ${btn('nav','📝','Catatan Kirana','','','notes')}
      ${btn('nav','💬','Sapaan Kirana','Rekam suaramu','','greetings')}
      ${btn('nav','☁️','Sinkron Gist','GitHub','','gist')}
      ${btn('nav','🔄','Pembaruan','Versi '+G.APP.version,'','update')}
      ${btn('nav','⚙️','Pengaturan','','','settings')}
      ${btn('nav','ℹ️','Tentang Aplikasi','','','about')}
    </div><p class="credit">KIRANA CANTIK</p></div></section>`;
},
map(){
  const s=S(),per=50,start=mapPage*per+1,end=Math.min(2000,start+per-1),cfg=G.LEVELS.config(start);
  let nodes='';
  for(let n=end;n>=start;n--){
    const st=s.stars[n],lock=n>s.unlocked,cur=n===s.unlocked&&!st;
    nodes+=`<div class="node-row" style="--x:${Math.round(Math.sin(n*.85)*34)}%"><button class="node ${lock?'lock':st?'done':''} ${cur?'cur':''}" data-a="level" data-v="${n}" aria-label="Level ${n}${lock?' terkunci':''}">${lock?'🔒':n}<small>${st?'★'.repeat(st)+'☆'.repeat(3-st):lock?n:cur?'Main':''}</small></button>`;
    if(n%25===0){const c=s.claimed['m'+n],ok=!!s.stars[n]&&!c;nodes+=`<button class="chest ${ok?'ready':''}" data-a="chest" data-v="${n}">${c?'📭':'🎁'}</button>`;}
    nodes+='</div>';
  }
  return page('Peta Level',`<div class="mapnav"><button data-a="page" data-v="-10">«</button><button data-a="page" data-v="-1">‹</button>
    <div><b>${start}–${end}</b><small>${cfg.diff} · ${cfg.size}×${cfg.size}</small></div>
    <button data-a="page" data-v="1">›</button><button data-a="page" data-v="10">»</button></div>
    <div class="meter"><i style="width:${G.Rewards.done()/20}%"></i></div><p class="center">${G.Rewards.done()}/2000 selesai · <button class="link" data-a="here">ke level saya</button></p>
    <div class="path">${nodes}</div>`);
},
categories(){
  const c=G.KAMUS.id.cats;
  return page('Mode Kategori',`<div class="grid2">${Object.keys(c).map(k=>btn('category',c[k].icon,c[k].name,c[k].words.length+' kata · selesai '+(S().modes.category[k]||0),'',k)).join('')}</div>`);
},
time(){
  const m=S().modes.time;
  return page('Mode Waktu',`<p class="center">Selesaikan puzzle sebanyak mungkin. Tiap puzzle selesai menambah waktu.</p>${[60,120,180].map(v=>btn('timeStart','⏱️',v/60+' menit','Rekor: '+(m['best'+v]||0),'',v)).join('')}`);
},
zen(){return page('Mode Santai',`<p class="center">Tanpa waktu. Pilih ukuran papan.</p><div class="grid2">${[3,4,5,6,7,8].map(n=>btn('zenStart','🌸',n+' × '+n,'','',n)).join('')}</div>`);},
achievements(){
  const s=S(),st=s.stats;
  return page('Koleksi Achievement',`<div class="card flat">Kata: <b>${st.words}</b> · Bonus: <b>${st.bonus}</b> · Puzzle: <b>${st.puzzles}</b><br>Petunjuk: <b>${st.hints}</b> · Waktu main: <b>${Math.round(st.playMs/60000)} menit</b></div>`+
  G.Rewards.ACH.map(a=>{const got=s.achievements[a.id],v=Math.min(a.goal,got?a.goal:a.value());return `<div class="row ${got?'got':''}"><i>${a.icon}</i><span><b>${a.name}</b><div class="meter"><i style="width:${v/a.goal*100}%"></i></div><small>${v}/${a.goal} · hadiah ${a.reward}🪙</small></span><em>${got?'✓':''}</em></div>`;}).join(''));
},
shop(){
  const s=S();
  return page('Toko Koin',`<p class="center">Koin didapat dari bermain. Tidak ada pembelian uang asli.</p>
  <p class="center">Milikmu: 💡 ${s.inventory.letter} · 📍 ${s.inventory.locate}</p>
  ${G.Rewards.SHOP.map(i=>btn('buy',i.icon,i.name,i.price+' koin','',i.id)).join('')}
  <h3>Tema</h3>${G.Rewards.THEMES.map(th=>btn('theme','🎨',th.name,s.settings.theme===th.id?'Dipakai ✓':s.themes.includes(th.id)?'Pakai':th.price+' koin','',th.id)).join('')}
  <h3>Riwayat koin</h3><div class="card flat history">${s.history.slice(0,60).map(h=>`<div><span>${esc(h.why)}<small>${new Date(h.t).toLocaleString('id-ID')}</small></span><b class="${h.n<0?'neg':'pos'}">${h.n>0?'+':''}${h.n}</b></div>`).join('')||'Belum ada transaksi.'}</div>`);
},
ranking(){
  const s=S(),m=s.modes.time,ready=G.Online.ready(),ses=G.Online.session();
  const local=`<div class="card flat"><h3>Rekor di perangkat ini</h3>⭐ ${G.Rewards.totalStars()} bintang · level ${s.unlocked}<br>Skor waktu: ${m.best60||0} / ${m.best120||0} / ${m.best180||0}<br>Poin event minggu ini: ${s.weekly.week===G.Daily.week()?s.weekly.score:0}</div>`;
  if(!ready)return page('Peringkat Online',local+`<div class="card flat"><b>Mode online belum diaktifkan.</b><p>Pemilik aplikasi perlu mengisi URL dan anon key Supabase di <code>online.js</code> (lihat README). Permainan tetap berjalan penuh tanpa internet.</p></div>`);
  return page('Peringkat Online',local+(ses?`<div class="card flat">Masuk sebagai <b>${esc(ses.user.email||'pemain')}</b><button class="btn primary" data-a="sync">Sinkronkan progres</button><button class="btn" data-a="logout">Keluar akun</button></div>`
    :`<form class="card flat" id="auth"><input name="email" type="email" required placeholder="Email" autocomplete="email"><input name="pw" type="password" required minlength="6" placeholder="Kata sandi (min. 6)" autocomplete="current-password"><button class="btn primary" name="in">Masuk</button><button class="btn" name="up">Daftar</button><button type="button" class="btn" data-a="google">Masuk dengan Google</button></form>`)+
    `<div class="grid2"><button class="btn" data-a="board" data-v="0">Bintang</button><button class="btn" data-a="board" data-v="1">Event minggu ini</button></div><div class="card flat" id="board">Pilih papan peringkat.</div>`);
},
settings(){
  const s=S().settings;
  const sw=(k,l)=>`<label class="row"><span><b>${t(l)}</b></span><input type="checkbox" data-s="${k}" ${s[k]?'checked':''}></label>`;
  const sel=(k,l,o)=>`<label class="row"><span><b>${t(l)}</b></span><select data-s="${k}">${o.map(([v,n])=>`<option value="${v}" ${s[k]===v?'selected':''}>${n}</option>`).join('')}</select></label>`;
  return page('Pengaturan',sw('music','Musik')+sw('sfx','Efek suara')+sw('vibrate','Getaran')+sw('saver','Mode hemat baterai')+
    sel('theme','Tema',G.Rewards.THEMES.filter(x=>S().themes.includes(x.id)).map(x=>[x.id,x.name]))+
    sel('font','Ukuran huruf',[['kecil','Kecil'],['normal','Normal'],['besar','Besar']])+
    sel('lang','Bahasa',[['id','Bahasa Indonesia']])+
    `<label class="row"><span><b>Nama pemain</b></span><input type="text" maxlength="20" data-s="name" value="${esc(s.name)}"></label>
    <button class="btn" data-a="backup">⬇️ Backup data (JSON)</button><button class="btn" data-a="restore">⬆️ Pulihkan dari file</button>
    <input type="file" id="file" accept=".json,application/json" hidden><button class="btn danger" data-a="reset">Reset progres</button>`);
},
about(){
  return page('Tentang Aplikasi',`<div class="card flat center"><img class="logo" src="assets/logo.webp" alt=""><h2>KIRANA WORD PUZZLE</h2><p>Dibuat oleh <b>KIRANA CANTIK</b>.</p><p>Game puzzle kata untuk hiburan dan mengasah kemampuan berpikir.</p><p>Kritik dan saran:<br><b>085604987866</b></p><a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/6285604987866">💬 Chat WhatsApp</a><br><small>Versi ${esc(G.APP.version)} · ${G.KAMUS.id.targetCount} kata target · 2.000 level</small></div>
  <div class="card flat"><h3>Cara bermain</h3><p>Geser jari melewati huruf yang bersebelahan (mendatar, tegak, atau miring). Geser balik untuk membatalkan. Bisa juga diketuk satu per satu lalu tekan Kirim, atau diketik dengan keyboard.</p></div>`);
}};
const AFTER={
  map(){const c=$('.node.cur');if(c)c.scrollIntoView({block:'center'});},
  settings(){
    app.querySelectorAll('[data-s]').forEach(el=>el.onchange=()=>{
      const k=el.dataset.s;S().settings[k]=el.type==='checkbox'?el.checked:k==='name'?(el.value.replace(/[<>&"']/g,'').trim().slice(0,20)||'Pemain'):el.value;
      G.Store.flush();applySettings();G.Sound.play('click');
    });
    $('#file').onchange=async e=>{
      const f=e.target.files[0];if(!f)return;
      try{if(f.size>8e6)throw new Error('File terlalu besar');G.Store.importJSON(await f.text());applySettings();render('settings');toast('Data dipulihkan');}
      catch(err){toast('Gagal: '+(err instanceof SyntaxError?'file JSON rusak':err.message));}
    };
  },
  ranking(){
    const f=$('#auth');
    if(f)f.onsubmit=async e=>{
      e.preventDefault();
      try{toast(await G.Online.signIn(f.email.value,f.pw.value,e.submitter&&e.submitter.name==='up'));render('ranking');}catch(err){toast(err.message);}
    };
  }
};
async function backup(){
  const data=G.Store.exportJSON(),name='kirana-backup-'+G.Daily.key()+'.json';
  /* Di APK (WebView) unduhan blob sering diabaikan: coba menu Bagikan, lalu salin teks. */
  if(window.Capacitor){
    try{const file=new File([data],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return;}}catch(e){}
    modal(`<h2>Backup data</h2><p>Salin teks ini dan simpan sebagai file .json</p><textarea readonly rows="6">${esc(data)}</textarea><button class="btn primary" data-a="copy">Salin</button><button class="btn" data-a="close">Tutup</button>`);return;
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('File backup diunduh');
}
const ACTIONS={
  back, close,
  play:()=>G.Game.classic(S().unlocked),
  resume:()=>G.Game.resume(),
  nav:v=>{if(v==='map')mapPage=Math.floor((S().unlocked-1)/50);go(v);},
  daily:()=>{if(S().daily.done[G.Daily.key()])return toast('Tantangan hari ini sudah selesai. Kembali besok!');G.Game.daily();},
  brain:()=>G.Game.brain(), endless:()=>G.Game.endless(),
  level:v=>{if(+v>S().unlocked)return toast('Selesaikan level '+S().unlocked+' dulu');G.Game.classic(+v);},
  page:v=>{mapPage=Math.max(0,Math.min(39,mapPage+ +v));render('map');},
  here:()=>{mapPage=Math.floor((S().unlocked-1)/50);render('map');},
  chest:v=>{
    const s=S(),k='m'+v;
    if(s.claimed[k])return toast('Peti sudah dibuka');
    if(!s.stars[v])return toast('Selesaikan level '+v+' untuk membuka peti');
    s.claimed[k]=true;const n=100+(+v%100===0?100:0);G.Rewards.coins(n,'Peti level '+v);s.inventory.letter++;G.Store.flush();
    G.Sound.play('award');particles([[innerWidth/2,innerHeight/2]],60);toast('Peti: +'+n+' 🪙 dan 1 petunjuk huruf');render('map');
  },
  category:v=>G.Game.category(v), timeStart:v=>G.Game.time(+v), zenStart:v=>G.Game.zen(+v),
  login:()=>{
    const s=S(),i=G.Daily.loginInfo(s);if(!i.available)return;
    s.login={streak:i.streak,last:i.today};G.Rewards.coins(i.reward,'Login harian hari ke-'+i.streak);G.Store.flush();
    G.Sound.play('coin');render('menu');
    modal(`<div class="win"><div class="trophy">🎁</div><h2>Hadiah harian</h2><p>Streak ${i.streak} hari · +${i.reward} 🪙</p><button class="btn primary" data-a="close">Asyik!</button></div>`);
  },
  buy:v=>{
    const s=S(),item=G.Rewards.SHOP.find(x=>x.id===v);
    confirmBox('Beli '+item.name+' seharga '+item.price+' koin?',()=>{
      if(!G.Rewards.coins(-item.price,'Toko: '+item.name))return toast('Koin belum cukup');
      const msg=item.buy(s);G.Store.flush();G.Sound.play('coin');render('shop');toast(typeof msg==='string'?msg:'Pembelian berhasil');
    });
  },
  theme:v=>{
    const s=S(),th=G.Rewards.THEMES.find(x=>x.id===v);
    const use=()=>{s.settings.theme=v;G.Store.flush();applySettings();render('shop');};
    if(s.themes.includes(v))return use();
    confirmBox('Beli tema '+th.name+' seharga '+th.price+' koin?',()=>{if(!G.Rewards.coins(-th.price,'Tema '+th.name))return toast('Koin belum cukup');s.themes.push(v);use();});
  },
  sync:async()=>{try{toast(await G.Online.sync());applySettings();render('ranking');}catch(e){toast(e.message);}},
  logout:()=>{G.Online.signOut();render('ranking');},
  google:()=>G.Online.google(),
  board:async v=>{
    const el=$('#board');el.textContent='Memuat…';
    try{const rows=await G.Online.leaderboard(v==='1');el.innerHTML=rows.map((r,i)=>`<div class="rank"><b>${i+1}</b><span>${esc(r.name)}</span><em>${v==='1'?+r.score+' poin':'⭐ '+(+r.stars)}</em></div>`).join('')||'Belum ada data.';}
    catch(e){el.textContent=e.message;}
  },
  backup, restore:()=>$('#file').click(),
  copy:()=>{const x=$('textarea');x.select();(navigator.clipboard?navigator.clipboard.writeText(x.value):Promise.reject()).catch(()=>document.execCommand('copy'));toast('Disalin');},
  reset:()=>confirmBox('Semua level, koin, bintang, dan achievement akan dihapus permanen.',()=>{G.Store.reset();applySettings();toast('Progres direset');render('settings');})
};
G.UI={ext:{SCREENS,AFTER,ACTIONS,page,render,confirmBox,applySettings},app,toast,modal,close,particles,enter,back,modalHidden:()=>modalEl.hidden};

/* Satu pendengar global: tidak ada duplikasi saat layar digambar ulang. */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a],[data-g]');if(!b)return;
  G.Sound.unlock();
  if(b.dataset.g)return G.Game.action(b.dataset.g);
  G.Sound.play('click');ACTIONS[b.dataset.a](b.dataset.v);
});
document.addEventListener('pointerdown',()=>G.Sound.unlock(),{once:true});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modalEl.hidden&&!modalLocked)return close();
  G.Game.key(e);
});
window.addEventListener('popstate',()=>{
  if(current==='menu')return close();
  close();render('menu');
});
document.addEventListener('visibilitychange',()=>{
  G.Sound.syncMusic();
  if(document.hidden){G.Game.pause();G.Store.flush();}
});
window.addEventListener('pagehide',()=>G.Store.flush());

(async function boot(){
  await G.Store.load();
  applySettings();
  history.replaceState({s:'menu'},'',location.pathname+location.search+location.hash);
  try{if(await G.Online.handleRedirect())toast('Berhasil masuk');}catch(e){toast(e.message);}
  render('menu');
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&!window.Capacitor)navigator.serviceWorker.register('service-worker.js',{updateViaCache:'none'}).catch(e=>console.warn(e));
})();
})(window);
