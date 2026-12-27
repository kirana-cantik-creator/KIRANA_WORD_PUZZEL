/* Catatan Kirana, Sapaan Kirana (rekaman suara), sinkron GitHub Gist, pembaruan game. */
(function (G) {
'use strict';
const $=s=>document.querySelector(s);
const S=()=>G.Store.state,esc=s=>G.esc(s);
const {SCREENS,AFTER,ACTIONS,page,render,confirmBox}=G.UI.ext;
const toast=m=>G.UI.toast(m);
const newId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const live=list=>list.filter(x=>!S().deleted[x.id]);
function remove(id){S().deleted[id]=true;delete G.Store.voices[id];G.Store.saveVoices();G.Store.flush();}

/* ---------- Catatan Kirana ---------- */
SCREENS.notes=()=>page('Catatan Kirana',`<div class="card flat"><textarea id="newnote" rows="3" maxlength="1000" placeholder="Tulis catatan…"></textarea><button class="btn primary" data-a="noteAdd">Tambah catatan</button></div>`+
  (live(S().notes).sort((a,b)=>b.t-a.t).map(n=>`<div class="card flat"><textarea rows="3" maxlength="1000" data-note="${esc(n.id)}">${esc(n.text)}</textarea><div class="inline"><small>${new Date(n.t).toLocaleString('id-ID')}</small><button class="mini" data-a="noteDel" data-v="${esc(n.id)}">🗑️</button></div></div>`).join('')||'<p class="center">Belum ada catatan.</p>'));
AFTER.notes=()=>document.querySelectorAll('[data-note]').forEach(el=>el.oninput=()=>{const n=S().notes.find(x=>x.id===el.dataset.note);n.text=el.value;n.t=Date.now();G.Store.save();});
ACTIONS.noteAdd=()=>{const text=$('#newnote').value.trim();if(!text)return toast('Tulis catatannya dulu');S().notes.push({id:newId('n'),text,t:Date.now()});G.Store.flush();render('notes');};
ACTIONS.noteDel=v=>confirmBox('Hapus catatan ini?',()=>{remove(v);render('notes');});

/* ---------- Sapaan Kirana ---------- */
let rec=null,player=null,hideTimer=0;
function playVoice(id){
  const src=G.Store.voices[id];if(!src)return false;
  if(player)player.pause();
  player=new Audio(src);player.play().catch(()=>{});return true;
}
/* Pilih sapaan acak, putar rekamannya (bila ada), kembalikan teksnya. */
function cheer(silent){
  const list=live(S().greetings).filter(g=>g.text.trim());
  if(!S().settings.cheer||!list.length)return '';
  const g=list[Math.floor(Math.random()*list.length)];
  playVoice(g.id);
  if(!silent){
    let el=$('#cheer');if(!el){el=document.createElement('div');el.id='cheer';document.body.appendChild(el);}
    el.innerHTML=`<img src="assets/logo.webp" alt=""><span>${esc(g.text)}</span>`;el.classList.add('show');
    clearTimeout(hideTimer);hideTimer=setTimeout(()=>el.classList.remove('show'),1800);
  }
  return g.text;
}
G.Cheer=cheer;
SCREENS.greetings=()=>page('Sapaan Kirana',`<p class="center">Muncul saat kata ditemukan. Ubah teksnya, lalu rekam suaramu (maks. 5 detik).</p>
  <label class="row"><span><b>Tampilkan sapaan</b></span><input type="checkbox" id="cheerOn" ${S().settings.cheer?'checked':''}></label>`+
  live(S().greetings).map(g=>{const id=esc(g.id),has=!!G.Store.voices[g.id];return `<div class="card flat"><input type="text" maxlength="60" value="${esc(g.text)}" data-greet="${id}">
    <div class="inline"><button class="mini" data-a="record" data-v="${id}">${rec&&rec.id===g.id?'⏹️ Stop':'🎙️ Rekam'}</button>
    ${has?`<button class="mini" data-a="voicePlay" data-v="${id}">▶️ Putar</button><button class="mini" data-a="voiceDel" data-v="${id}">Hapus suara</button>`:'<small>belum ada suara</small>'}
    <button class="mini" data-a="greetDel" data-v="${id}">🗑️</button></div></div>`;}).join('')+
  '<button class="btn primary" data-a="greetAdd">Tambah sapaan</button>');
AFTER.greetings=()=>{
  $('#cheerOn').onchange=e=>{S().settings.cheer=e.target.checked;G.Store.flush();};
  document.querySelectorAll('[data-greet]').forEach(el=>el.oninput=()=>{const g=S().greetings.find(x=>x.id===el.dataset.greet);g.text=el.value;g.t=Date.now();G.Store.save();});
};
const redraw=()=>{if($('#cheerOn'))render('greetings');};
ACTIONS.greetAdd=()=>{if(live(S().greetings).length>=30)return toast('Maksimal 30 sapaan');S().greetings.push({id:newId('g'),text:'Kamu keren!',t:Date.now()});G.Store.flush();render('greetings');};
ACTIONS.greetDel=v=>confirmBox('Hapus sapaan ini?',()=>{remove(v);render('greetings');});
ACTIONS.voicePlay=v=>playVoice(v);
ACTIONS.voiceDel=v=>confirmBox('Hapus rekaman suara ini?',()=>{delete G.Store.voices[v];G.Store.saveVoices();render('greetings');});
ACTIONS.record=async id=>{
  if(rec){rec.mr&&rec.mr.state==='recording'&&rec.mr.stop();return;}
  if(!navigator.mediaDevices||!window.MediaRecorder)return toast('Perekaman tidak didukung di perangkat ini');
  rec={id};let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}
  catch(e){rec=null;return toast('Izin mikrofon ditolak atau mikrofon tidak ada');}
  const mr=new MediaRecorder(stream,{audioBitsPerSecond:32000}),chunks=[];
  rec.mr=mr;
  mr.ondataavailable=e=>chunks.push(e.data);
  mr.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop());rec=null;
    const fr=new FileReader();
    fr.onload=()=>{
      if(fr.result.length>200000)toast('Rekaman terlalu besar, coba lebih singkat');
      else{G.Store.voices[id]=fr.result;G.Store.saveVoices();G.Store.flush();toast('Suara tersimpan');}
      redraw();
    };
    fr.readAsDataURL(new Blob(chunks,{type:mr.mimeType||'audio/webm'}));
  };
  mr.start();render('greetings');toast('Merekam… bicara sekarang');
  setTimeout(()=>{if(mr.state==='recording')mr.stop();},5000);
};
/* keluar aplikasi: hentikan rekaman agar mikrofon tidak tertinggal aktif */
document.addEventListener('visibilitychange',()=>{if(document.hidden&&rec&&rec.mr&&rec.mr.state==='recording')rec.mr.stop();});

/* ---------- Sinkron GitHub Gist ---------- */
const TOKEN='kirana-gist-token',FILE='kirana-word-puzzle.json';
const token=()=>localStorage.getItem(TOKEN)||''; /* terpisah dari data game: tidak ikut backup/gist */
async function gh(path,opts={}){
  const r=await fetch('https://api.github.com'+path,{method:opts.method||'GET',cache:'no-store',
    headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token()},body:opts.body&&JSON.stringify(opts.body)});
  if(r.status===401)throw new Error('Token salah atau kedaluwarsa');
  if(!r.ok)throw new Error('GitHub menolak ('+r.status+'). Cek izin gist pada token');
  return r.json();
}
async function gistSync(){
  let found=null;
  for(let p=1;p<=5&&!found;p++){const list=await gh('/gists?per_page=100&page='+p);found=list.find(g=>g.files[FILE]);if(list.length<100)break;}
  if(found){
    const f=(await gh('/gists/'+found.id)).files[FILE];
    const text=f.truncated?await (await fetch(f.raw_url)).text():f.content;
    const j=JSON.parse(text);
    if(j.app!=='kirana-word-puzzle')throw new Error('Isi Gist bukan data game ini');
    G.Store.merge(j.data,j.voices);
  }
  const body={description:'Kirana Word Puzzle - data pemain',files:{[FILE]:{content:G.Store.exportJSON()}}};
  if(found)await gh('/gists/'+found.id,{method:'PATCH',body});
  else await gh('/gists',{method:'POST',body:Object.assign({public:false},body)});
}
SCREENS.gist=()=>page('Sinkron GitHub Gist',token()
  ?`<div class="card flat"><p>Token tersimpan di perangkat ini.</p><button class="btn primary" data-a="gistSync">🔄 Sinkronkan sekarang</button><button class="btn" data-a="gistForget">Hapus token</button></div>`
  :`<div class="card flat"><p>1. Buka github.com → Settings → Developer settings → Personal access tokens → <b>Tokens (classic)</b>.</p><p>2. Buat token, centang <b>gist</b> saja.</p><p>3. Tempel di sini.</p><input type="password" id="tok" placeholder="ghp_…" autocomplete="off"><button class="btn primary" data-a="gistSave">Simpan token</button></div>`)
  +'<p class="center">Yang disinkronkan: progres, koin, catatan, sapaan, dan rekaman suara. Gist dibuat <i>secret</i>, tetapi siapa pun yang punya tautannya bisa membacanya, jadi jangan tulis data rahasia.</p>';
ACTIONS.gistSave=()=>{const v=$('#tok').value.trim();if(!/^[A-Za-z0-9_]{20,}$/.test(v))return toast('Format token tidak benar');localStorage.setItem(TOKEN,v);render('gist');};
ACTIONS.gistForget=()=>{localStorage.removeItem(TOKEN);render('gist');};
let busy=false;
ACTIONS.gistSync=async()=>{
  if(busy)return;busy=true;toast('Menyinkronkan…');
  try{await gistSync();G.UI.ext.applySettings();toast('Sinkron Gist berhasil');}
  catch(e){toast(e instanceof TypeError?'Tidak bisa terhubung ke GitHub':e.message);}
  busy=false;
};

/* ---------- Pembaruan game ---------- */
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);return false;};
const status=h=>{const el=$('#upd');if(el)el.innerHTML=h;};
SCREENS.update=()=>page('Pembaruan Game',`<div class="card flat center"><p>Versi terpasang</p><h2>${esc(G.APP.version)}</h2><button class="btn primary" data-a="checkUpdate">Cek pembaruan</button><div id="upd"></div></div><p class="center">Progres tersimpan tidak dihapus saat memperbarui. Jangan uninstall aplikasi; cukup pasang APK baru di atasnya.</p>`);
ACTIONS.checkUpdate=async()=>{
  status('<p>Memeriksa…</p>');
  try{
    if(window.Capacitor){
      if(!/^[\w.-]+\/[\w.-]+$/.test(G.APP.repo))return status('<p>APK ini tidak dibuat lewat GitHub Actions, jadi alamat pembaruan belum diketahui.</p>');
      const r=await fetch('https://api.github.com/repos/'+G.APP.repo+'/releases/latest',{cache:'no-store'});
      if(r.status===404)return status('<p>Belum ada rilis (atau repository bersifat private).</p>');
      if(!r.ok)throw new Error();
      const rel=await r.json(),v=String(rel.tag_name).replace(/^v/,''),apk=rel.assets.find(a=>a.name.endsWith('.apk'));
      if(!apk||!newer(v,G.APP.version))return status('<p>Sudah versi terbaru ✓</p>');
      if(!apk.browser_download_url.startsWith('https://github.com/'+G.APP.repo+'/'))throw new Error();
      status(`<p>Versi baru ${esc(v)} tersedia</p><a class="btn primary" target="_blank" rel="noopener" href="${esc(apk.browser_download_url)}">⬇️ Unduh APK</a>`);
    }else{
      const text=await (await fetch('version.js?check='+Date.now(),{cache:'no-store'})).text();
      const v=JSON.parse(text.match(/\{.*\}/)[0]).version;
      if(!newer(v,G.APP.version))return status('<p>Sudah versi terbaru ✓</p>');
      status(`<p>Versi baru ${esc(v)} tersedia</p><button class="btn primary" data-a="applyUpdate">Perbarui sekarang</button>`);
    }
  }catch(e){status('<p>Gagal memeriksa. Pastikan internet aktif.</p>');}
};
ACTIONS.applyUpdate=async()=>{
  G.Store.flush();status('<p>Memperbarui…</p>');
  try{
    const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
    if(reg){
      await reg.update();const w=reg.installing||reg.waiting;
      if(w)await new Promise((ok,no)=>{const f=()=>{if(w.state==='activated')ok();if(w.state==='redundant')no(new Error());};w.addEventListener('statechange',f);f();});
    }
    location.reload();
  }catch(e){status('<p>Pembaruan gagal, coba lagi.</p>');}
};
})(window);
