/* Naikkan VERSION setiap kali file diubah agar pengguna menerima versi baru. */
importScripts('version.js');
const VERSION='kirana-'+self.APP.version;
const FILES=['./','version.js','features.js','index.html','style.css','dictionary.js','levels.js','storage.js','audio.js','daily.js','online.js','rewards.js','game.js','screens.js','manifest.json','assets/logo.webp','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kirana-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.searchParams.has('check'))return; /* Supabase tidak di-cache */
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('index.html'):Response.error())));
});
