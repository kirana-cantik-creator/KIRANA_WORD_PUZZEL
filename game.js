/* Inti permainan: papan, geser/sentuh/keyboard, petunjuk, penyelesaian. */
(function (G) {
'use strict';
const $=(s,r)=>(r||document).querySelector(s);
const t=s=>(G.TEKS[G.Store.state.settings.lang]||{})[s]||s;
const S=()=>G.Store.state;
const COLORS=['#ff5fa8','#8b5cf6','#2f9bf4','#f59e0b','#10b981','#ef4444','#6366f1','#d946ef','#0891b2','#ea580c'];
const COST={letter:25,locate:60,solve:150,shuffle:10};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let P=null,sel=[],typed='',pointer=null,moved=false,tick=null,els=null,ro=null,paused=false,lastT=0,locked=false;

function make(mode,puz,meta){
  return Object.assign({mode,size:puz.size,grid:puz.grid,words:puz.words,paths:puz.paths,cat:puz.cat,diff:puz.diff,
    found:[],hinted:{},marked:[],hints:0,elapsed:0,bonus:0},meta);
}
const lockedCells=()=>new Set(P.found.flatMap(f=>f.path));
const remaining=()=>P.words.map((w,i)=>i).filter(i=>!P.found.some(f=>f.i===i));
function persist(){if(P&&P.mode!=='time'&&remaining().length){S().resume=JSON.parse(JSON.stringify(P));G.Store.save();}}

function start(puzzle){
  stop();P=puzzle;sel=[];typed='';paused=false;locked=false;pointer=null;
  G.UI.enter('game');
  const hidden=P.mode==='brain';
  G.UI.app.innerHTML=`<section class="screen game">
    <header class="bar"><button class="icon" data-g="back" aria-label="Kembali">‹</button>
      <div class="title"><b>${esc(P.title)}</b><small>${esc(P.diff)} · ${P.size}×${P.size} · ${esc(P.cat)}</small></div>
      <span class="chip coins"></span><button class="icon" data-g="pause" aria-label="Jeda">⏸</button></header>
    <div class="status"><span class="clock"></span><span class="progress"></span></div>
    <ul class="words${hidden?' hidden-words':''}"></ul>
    <div class="current"><span></span><button class="mini" data-g="clear" hidden aria-label="Hapus pilihan">✕</button><button class="mini ok" data-g="send" hidden>Kirim</button></div>
    <div class="boardwrap"><div class="board" tabindex="0" aria-label="Papan huruf"></div></div>
    <nav class="tools">
      <button data-g="letter">💡<small>Huruf</small><em></em></button>
      <button data-g="locate">📍<small>Lokasi</small><em></em></button>
      <button data-g="solve">🪄<small>Buka kata</small><em>${COST.solve}🪙</em></button>
      <button data-g="shuffle">🔀<small>Acak</small><em>${COST.shuffle}🪙</em></button>
      <button data-g="reset">↺<small>Reset</small><em>gratis</em></button>
    </nav></section>`;
  els={board:$('.board'),words:$('.words'),cur:$('.current span'),clock:$('.clock'),prog:$('.progress'),wrap:$('.boardwrap'),coins:$('.game .coins')};
  buildBoard();draw();
  els.board.addEventListener('pointerdown',down);
  els.board.addEventListener('pointermove',move);
  els.board.addEventListener('pointerup',up);
  els.board.addEventListener('pointercancel',cancel);
  if(G.ResizeObserver){ro=new ResizeObserver(fit);ro.observe(els.wrap);}
  fit();lastT=Date.now();tick=setInterval(clock,250);clock();persist();
}
function stop(){clearInterval(tick);tick=null;if(ro)ro.disconnect();ro=null;}
function leave(){persist();stop();P=null;}
function fit(){
  if(!els||!P)return;
  const s=Math.max(180,Math.min(els.wrap.clientWidth,els.wrap.clientHeight,520));
  els.board.style.width=els.board.style.height=s+'px';
  els.board.style.setProperty('--cell',(s/P.size)+'px');
}
function buildBoard(){
  els.board.style.gridTemplateColumns=`repeat(${P.size},1fr)`;
  els.board.style.gridTemplateRows=`repeat(${P.size},1fr)`;
  els.board.innerHTML=`<svg viewBox="0 0 ${P.size} ${P.size}" preserveAspectRatio="none"></svg>`+
    P.grid.map((c,i)=>`<div class="cell" data-i="${i}"><span>${esc(c.toUpperCase())}</span></div>`).join('');
}
const xy=i=>[(i%P.size)+.5,Math.floor(i/P.size)+.5];
const line=(path,color,cls,tail)=>{const pts=path.map(xy);if(tail)pts.push(tail);return `<polyline class="${cls}" stroke="${color}" points="${pts.map(p=>p.join(',')).join(' ')}"/>`;};
function drawLines(tail){
  const svg=$('svg',els.board);
  svg.innerHTML=P.found.map(f=>line(f.path,COLORS[f.i%COLORS.length],'done')).join('')+(sel.length?line(sel,'#ff2f92','live',tail):'');
}
function drawSelection(tail){
  els.board.querySelectorAll('.cell').forEach((c,i)=>c.classList.toggle('sel',sel.includes(i)));
  els.cur.textContent=sel.map(i=>P.grid[i]).join('').toUpperCase();
  const tap=sel.length>0&&pointer===null;
  $('[data-g=clear]').hidden=$('[data-g=send]').hidden=!tap;
  drawLines(tail);
}
function draw(){
  const lk=new Map();P.found.forEach(f=>f.path.forEach(c=>lk.set(c,COLORS[f.i%COLORS.length])));
  els.board.querySelectorAll('.cell').forEach((c,i)=>{
    c.classList.toggle('used',lk.has(i));c.classList.toggle('mark',P.marked.includes(i)&&!lk.has(i));
    c.style.setProperty('--c',lk.get(i)||'');
    c.firstChild.textContent=P.grid[i].toUpperCase();
  });
  els.words.innerHTML=P.words.map((w,i)=>{
    const f=P.found.some(x=>x.i===i),h=P.hinted[i]||0;
    let text=w.toUpperCase();
    if(!f&&P.mode==='brain')text=[...text].map((ch,k)=>k<h?ch:'_').join(' ');
    else if(!f&&h)text=`<u>${text.slice(0,h)}</u>${text.slice(h)}`;
    return `<li class="${f?'found':''}" style="--c:${COLORS[i%COLORS.length]}">${text}</li>`;
  }).join('');
  els.prog.textContent=`${P.found.length}/${P.words.length} kata · ${P.bonus} bonus`;
  els.coins.textContent='🪙 '+S().coins;
  const inv=S().inventory;
  $('[data-g=letter] em').textContent=inv.letter?'×'+inv.letter:COST.letter+'🪙';
  $('[data-g=locate] em').textContent=inv.locate?'×'+inv.locate:COST.locate+'🪙';
  drawSelection();
}
function clock(){
  if(!P)return;
  const now=Date.now(),d=Math.min(1000,now-lastT);lastT=now;
  if(paused||document.hidden||locked)return;
  P.elapsed+=d;S().stats.playMs+=d;
  const fmt=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  if(P.mode==='time'){
    P.left-=d;els.clock.textContent='⏱ '+fmt(Math.max(0,P.left))+' · skor '+P.score;
    els.clock.classList.toggle('warn',P.left<15000);
    if(P.left<=0)timeUp();
  }else els.clock.textContent=(P.mode==='zen'?'🌸 Santai':'⏱ '+fmt(P.elapsed));
}
/* ---------- input ---------- */
function local(e){const r=els.board.getBoundingClientRect();return [(e.clientX-r.left)/r.width*P.size,(e.clientY-r.top)/r.height*P.size];}
function hit(pt,radius){
  const x=Math.floor(pt[0]),y=Math.floor(pt[1]);
  if(x<0||y<0||x>=P.size||y>=P.size||Math.hypot(pt[0]-x-.5,pt[1]-y-.5)>radius)return -1;
  return y*P.size+x;
}
const adjacent=(a,b)=>G.LEVELS.neighbors(P.size)[a].includes(b);
function add(i){
  if(i<0||lockedCells().has(i))return false;
  if(sel.length>1&&i===sel[sel.length-2]){sel.pop();return true;} /* geser balik = batal */
  if(sel.includes(i)||(sel.length&&!adjacent(sel[sel.length-1],i)))return false;
  sel.push(i);G.Sound.play('letter',sel.length);G.Sound.vibrate(8);return true;
}
function down(e){
  if(pointer!==null||paused||locked||e.button>0)return;
  e.preventDefault();pointer=e.pointerId;moved=false;typed='';
  try{els.board.setPointerCapture(e.pointerId);}catch(x){}
  const i=hit(local(e),.62);
  if(i<0)return;
  if(sel.length){ /* mode ketuk: lanjutkan, atau ketuk huruf terakhir untuk kirim */
    if(i===sel[sel.length-1]){moved='send';return;}
    if(!adjacent(sel[sel.length-1],i)&&!sel.includes(i))sel=[];
  }
  if(add(i))drawSelection();
}
function move(e){
  if(e.pointerId!==pointer)return;
  e.preventDefault();
  const pt=local(e),i=hit(pt,.42);
  if(i>=0&&sel.length&&i!==sel[sel.length-1]&&add(i))moved=true;
  drawSelection(moved===true?pt:null);
}
function up(e){
  if(e.pointerId!==pointer)return;
  pointer=null;
  if(moved){submit();return;}
  drawSelection();
}
function cancel(e){if(e.pointerId!==pointer)return;pointer=null;clearSel();}
function clearSel(){sel=[];typed='';if(els&&P)drawSelection();}
/* Keyboard: ketik huruf, Enter kirim, Backspace hapus, Esc batal. */
function findTyped(word){
  const lk=lockedCells(),nb=G.LEVELS.neighbors(P.size);
  for(const i of remaining())if(P.words[i]===word&&P.paths[i].every(c=>!lk.has(c)))return P.paths[i].slice();
  const path=[];
  const walk=(c,d)=>{
    if(lk.has(c)||path.includes(c)||P.grid[c]!==word[d])return false;
    path.push(c);if(d===word.length-1)return true;
    for(const j of nb[c])if(walk(j,d+1))return true;
    path.pop();return false;
  };
  for(let c=0;c<P.grid.length;c++)if(walk(c,0))return path;
  return null;
}
function key(e){
  if(!P||paused||locked||!G.UI.modalHidden()||e.ctrlKey||e.metaKey||e.altKey)return;
  if(/^[a-z]$/i.test(e.key)){
    const w=typed+e.key.toLowerCase(),p=findTyped(w);
    if(p){typed=w;sel=p;G.Sound.play('letter',p.length);drawSelection();}
  }else if(e.key==='Backspace'){typed=typed.slice(0,-1);sel=typed?findTyped(typed):[];drawSelection();e.preventDefault();}
  else if(e.key==='Enter'&&sel.length){e.preventDefault();submit();}
  else if(e.key==='Escape')clearSel();
}
/* ---------- aturan jawaban ---------- */
function reject(msg){
  G.Sound.play('bad');G.Sound.vibrate(60);
  const b=els.board;b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');
  if(msg)G.UI.toast(msg);
  clearSel();
}
function submit(){
  const path=sel.slice(),word=path.map(i=>P.grid[i]).join('');
  if(path.length<3){clearSel();return;}
  const wi=remaining().find(i=>P.words[i]===word);
  if(wi!==undefined)return accept(wi,path);
  if(G.KAMUS.id.all.has(word)&&!P.words.includes(word))return bonus(word);
  reject();
}
/* Jalur lain diterima hanya jika sisa kata masih bisa diselesaikan, agar puzzle tidak buntu. */
function accept(wi,path){
  const rest=remaining().filter(i=>i!==wi),lk=lockedCells();path.forEach(c=>lk.add(c));
  if(!rest.every(i=>P.paths[i].every(c=>!lk.has(c)))){
    const sol=G.LEVELS.solve(P.grid,P.size,rest.map(i=>P.words[i]),lk);
    if(!sol)return reject('Kata benar, tapi jalur ini menutup kata lain. Coba jalur berbeda!');
    rest.forEach((i,k)=>P.paths[i]=sol[k]);
  }
  P.paths[wi]=path;P.found.push({i:wi,path});P.marked=[];sel=[];typed='';
  S().stats.words++;
  G.Sound.play('good');G.Sound.vibrate([20,30,20]);
  draw();burst(path);if(remaining().length)G.Cheer();
  if(!remaining().length)finish();else{persist();awards();}
}
function bonus(word){
  const id=P.key,list=S().bonusFound[id]||(S().bonusFound[id]=[]);
  if(list.includes(word))return reject('Kata bonus ini sudah diklaim');
  list.push(word);
  const keys=Object.keys(S().bonusFound);if(keys.length>400)delete S().bonusFound[keys[0]];
  P.bonus++;S().stats.bonus++;G.Rewards.coins(5,'Kata bonus: '+word.toUpperCase());
  G.Sound.play('coin');G.UI.toast('Kata bonus '+word.toUpperCase()+' +5 🪙');
  clearSel();draw();persist();awards();
}
function awards(){G.Rewards.checkAchievements().forEach(a=>{G.Sound.play('award');G.UI.toast(a.icon+' '+a.name+' +'+a.reward+' 🪙');});if(els&&P)els.coins.textContent='🪙 '+S().coins;}
function burst(path){
  if(S().settings.saver)return;
  const cells=els.board.querySelectorAll('.cell');
  G.UI.particles(path.map(i=>{const r=cells[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}),7);
}
/* ---------- petunjuk ---------- */
function pay(kind){
  const inv=S().inventory;
  if(inv[kind]>0){inv[kind]--;G.Store.save();return true;}
  if(G.Rewards.coins(-COST[kind],'Bantuan: '+{letter:'huruf',locate:'lokasi',solve:'buka kata',shuffle:'acak'}[kind]))return true;
  G.UI.toast('Koin belum cukup');return false;
}
/* Pastikan jalur solusi tersimpan masih bebas; bila tidak, hitung ulang. */
function solutionFor(){
  const rem=remaining(),lk=lockedCells();
  if(!rem.every(i=>P.paths[i].every(c=>!lk.has(c)))){
    const sol=G.LEVELS.solve(P.grid,P.size,rem.map(i=>P.words[i]),lk);
    if(!sol)return null;
    rem.forEach((i,k)=>P.paths[i]=sol[k]);
  }
  return rem;
}
function hint(kind){
  if(locked)return;
  clearSel();
  const rem=solutionFor();if(!rem||!rem.length)return;
  let i=rem.find(k=>(P.hinted[k]||0)>0&&P.hinted[k]<P.words[k].length);
  if(kind!=='letter'||i===undefined)i=rem.find(k=>(P.hinted[k]||0)<P.words[k].length);
  if(i===undefined){if(kind==='letter')return G.UI.toast('Semua huruf sudah terbuka, coba Lokasi');i=rem[0];}
  if(kind==='locate'&&P.paths[i].every(c=>P.marked.includes(c))){const n=rem.find(k=>!P.paths[k].every(c=>P.marked.includes(c)));if(n===undefined)return G.UI.toast('Semua lokasi sudah ditunjukkan');i=n;}
  if(!pay(kind))return;
  P.hints++;S().stats.hints++;G.Sound.play('coin');
  if(kind==='letter'){const h=(P.hinted[i]||0)+1;P.hinted[i]=h;P.marked.push(P.paths[i][h-1]);}
  if(kind==='locate')P.marked.push(...P.paths[i]);
  if(kind==='solve'){draw();return accept(i,P.paths[i].slice());}
  draw();persist();
}
function shuffle(){
  if(locked)return;clearSel();
  const rem=remaining(),lk=lockedCells();
  const r=G.LEVELS.rng(Date.now()>>>0);
  const paths=G.LEVELS.place(r,P.size,rem.map(i=>P.words[i]),lk,G.LEVELS.config(P.level||300).twist);
  if(!paths)return G.UI.toast('Ruang terlalu sempit untuk diacak');
  if(!pay('shuffle'))return;
  P.grid=P.grid.map((c,i)=>lk.has(i)?c:G.LEVELS.FILLER[Math.floor(r()*G.LEVELS.FILLER.length)]);
  rem.forEach((i,k)=>{P.paths[i]=paths[k];paths[k].forEach((c,j)=>P.grid[c]=P.words[i][j]);});
  P.marked=[]; /* tanda lokasi lama tidak berlaku lagi */
  draw();persist();
}
function reset(){if(locked)return;clearSel();P.found=[];draw();persist();G.UI.toast('Puzzle diulang');}
/* ---------- selesai ---------- */
function finish(){
  locked=true;
  const s=S(),done=P,stars=done.hints===0?3:done.hints<=2?2:1;
  s.stats.puzzles++;if(!done.hints)s.stats.perfect++;
  s.resume=null;let coins=0,extra='';
  const give=(n,why)=>{coins+=n;G.Rewards.coins(n,why);};
  const weekly=n=>{const w=G.Daily.week();if(s.weekly.week!==w)s.weekly={week:w,score:0};s.weekly.score+=n;};
  if(done.mode==='time'){
    done.score+=done.words.length*10+done.size*5;done.solved++;done.left+=done.size*3000;
    G.Sound.play('good');G.UI.toast('Mantap! +'+done.size*3+' detik');
    setTimeout(()=>{if(P===done)timeNext(done);},700);G.Store.save();return;
  }
  if(done.mode==='classic'){
    const first=!s.stars[done.level];
    s.stars[done.level]=Math.max(stars,s.stars[done.level]||0);
    if(first){give(10+done.size*3+stars*5,'Selesai level '+done.level);weekly(stars*10);}
    s.unlocked=Math.max(s.unlocked,Math.min(G.LEVELS.TOTAL,done.level+1));
    s.lastLevel=Math.min(G.LEVELS.TOTAL,done.level+1);
  }else if(done.mode==='daily'){
    if(done.date===G.Daily.key()){const d=G.Daily.completeDaily(s);if(d){give(d.reward,'Tantangan harian');weekly(50);extra='Streak harian: '+d.streak+' hari 🔥';}}
  }else{
    const m=s.modes;
    if(done.mode==='category')m.category[done.catKey]=(m.category[done.catKey]||0)+1;
    else m[done.mode]++;
    give(done.mode==='zen'?5:10+done.size*2+(done.mode==='brain'?15:0),'Puzzle '+done.title);
  }
  G.Store.flush();
  setTimeout(()=>{
    if(P!==done)return; /* pemain sudah keluar */
    G.Sound.play('win');G.Sound.vibrate([40,60,40,60,90]);
    if(!S().settings.saver)G.UI.particles([[innerWidth*.25,innerHeight*.3],[innerWidth*.75,innerHeight*.3],[innerWidth*.5,innerHeight*.2]],40);
    const next=done.mode==='classic'&&done.level>=G.LEVELS.TOTAL?'':done.mode==='daily'?'':'<button class="btn primary" data-g="next">Lanjut ▶</button>';
    G.UI.modal(`<div class="win"><div class="trophy">🏆</div><h2>${esc(G.Cheer(true)||'Hebat!')}</h2>
      <div class="stars">${[1,2,3].map(n=>`<span class="${n<=stars?'on':''}" style="animation-delay:${n*.18}s">★</span>`).join('')}</div>
      <p>${coins?'+'+coins+' 🪙':'Level ini sudah pernah diselesaikan'}</p><p>${esc(extra)}</p>
      ${next}${done.mode==='classic'?'<button class="btn" data-g="replay">Ulangi</button>':''}<button class="btn" data-g="exit">${done.mode==='classic'?'Peta level':'Menu'}</button></div>`,true);
    awards();
  },600);
}
function timeNext(prevP){
  const n=prevP.solved,lv=20+n*90;
  const puz=G.LEVELS.random('waktu-'+Date.now()+'-'+n,lv,null,Math.min(6,3+Math.floor((n+1)/2)));
  start(make('time',puz,{title:'Mode Waktu',key:'w'+Date.now(),level:lv,left:prevP.left,score:prevP.score,solved:n,duration:prevP.duration}));
}
function timeUp(){
  locked=true;
  const s=S(),p=P,best=+s.modes.time['best'+p.duration]||0,score=p.score;
  s.modes.time['best'+p.duration]=Math.max(best,score);
  s.modes.time.most=Math.max(+s.modes.time.most||0,p.solved);
  const coins=Math.min(200,p.solved*12);if(coins)G.Rewards.coins(coins,'Mode Waktu');
  G.Store.flush();G.Sound.play('win');
  G.UI.modal(`<div class="win"><div class="trophy">⏰</div><h2>Waktu habis!</h2><p>Skor ${score} · ${p.solved} puzzle</p>
    <p>${score>best?'Rekor baru!':'Rekor: '+best}</p><p>+${coins} 🪙</p>
    <button class="btn primary" data-g="again">Main lagi</button><button class="btn" data-g="exit">Menu</button></div>`,true);
  awards();
}
/* ---------- tombol ---------- */
function action(a){
  if(!P)return;
  const p=P;
  if(a==='back'){G.UI.close();return G.UI.back();}
  if(a==='pause'){if(locked)return;paused=true;clearSel();return G.UI.modal(`<h2>Jeda</h2><button class="btn primary" data-g="resume">Lanjutkan</button><button class="btn" data-g="exit">${P.mode==='time'?'Akhiri':'Simpan & keluar'}</button>`,true);}
  if(a==='resume'){paused=false;lastT=Date.now();return G.UI.close();}
  if(a==='send')return submit();
  if(a==='clear')return clearSel();
  if(['letter','locate','solve'].includes(a))return hint(a);
  if(a==='shuffle')return shuffle();
  if(a==='reset')return reset();
  if(a==='exit'){G.UI.close();return G.UI.back();}
  if(a==='again'){G.UI.close();return Game.time(p.duration);}
  if(a==='replay'){G.UI.close();p.found=[];p.marked=[];p.hinted={};p.hints=0;p.elapsed=0;return start(p);}
  if(a==='next'){
    G.UI.close();
    if(p.mode==='classic')return Game.classic(p.level+1);
    if(p.mode==='category')return Game.category(p.catKey);
    if(p.mode==='zen')return Game.zen(p.size);
    if(p.mode==='brain')return Game.brain();
    if(p.mode==='endless')return Game.endless();
  }
}
const Game={
  classic(n){
    n=Math.min(G.LEVELS.TOTAL,Math.max(1,Math.min(n,S().unlocked)));
    S().lastLevel=n;
    const r=S().resume;
    if(r&&r.mode==='classic'&&r.level===n)return start(r);
    start(make('classic',G.LEVELS.level(n),{title:'Level '+n,level:n,key:'L'+n}));
  },
  daily(){
    const d=G.Daily.key(),r=S().resume;
    if(r&&r.mode==='daily'&&r.date===d)return start(r);
    start(make('daily',G.Daily.puzzle(d),{title:'Tantangan '+d,date:d,key:'H'+d}));
  },
  category(k){
    const r=S().resume;
    if(r&&r.mode==='category'&&r.catKey===k)return start(r);
    const n=(S().modes.category[k]||0),lv=20+n*60;
    start(make('category',G.LEVELS.random('kat-'+k+'-'+n,lv,k,Math.min(8,4+Math.floor(n/3))),{title:G.KAMUS.id.cats[k].name+' #'+(n+1),catKey:k,level:lv,key:'K'+k+n}));
  },
  zen(size){
    const id=S().modes.zen+'-'+size+'-'+Date.now();
    start(make('zen',G.LEVELS.random('santai-'+id,300,null,size),{title:'Santai',level:300,key:'S'+id}));
  },
  brain(){
    const r=S().resume;if(r&&r.mode==='brain')return start(r);
    const n=S().modes.brain,lv=300+n*40;
    start(make('brain',G.LEVELS.random('otak-'+n,lv,null,Math.min(7,4+Math.floor(n/5))),{title:'Asah Otak #'+(n+1),level:lv,key:'O'+n}));
  },
  endless(){
    const r=S().resume;if(r&&r.mode==='endless')return start(r);
    const n=S().modes.endless,lv=400+n*25;
    start(make('endless',G.LEVELS.random('tanpabatas-'+n,lv,null,Math.min(8,5+Math.floor(n/10))),{title:'Tanpa Batas #'+(n+1),level:lv,key:'E'+n}));
  },
  time(sec){
    start(make('time',G.LEVELS.random('waktu-'+Date.now(),20,null,3),{title:'Mode Waktu',key:'w'+Date.now(),level:20,left:sec*1000,score:0,solved:0,duration:sec}));
  },
  resume(){const r=S().resume;if(r)start(r);else Game.classic(S().lastLevel);},
  action,key,leave,stop,
  pause(){if(P&&!locked&&!paused&&G.UI.modalHidden())action('pause');},
  get puzzle(){return P;}
};
G.Game=Game;G.T=t;G.esc=esc;
})(window);
