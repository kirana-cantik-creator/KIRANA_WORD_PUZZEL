/* Semua suara disintesis dengan Web Audio API (tanpa file, tanpa internet). */
(function (G) {
'use strict';
let ctx=null,music=null,step=0;
const cfg=()=>G.Store.state.settings;
function ac(){
  if(!ctx){const C=G.AudioContext||G.webkitAudioContext;if(!C)return null;ctx=new C();}
  if(ctx.state==='suspended')ctx.resume();
  return ctx;
}
function tone(f,d,type,vol,delay){
  const c=ac();if(!c)return;
  const t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();
  o.type=type||'sine';o.frequency.value=f;
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||0.12,t+0.015);
  g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+0.02);
}
const seq=(notes,gap,d,type,vol)=>notes.forEach((f,i)=>tone(f,d,type,vol,i*gap));
const fx={
  click:()=>tone(520,.07,'triangle',.09),
  letter:i=>tone(380*Math.pow(2,Math.min(i,14)/12),.09,'sine',.12),
  good:()=>seq([523,659,784],.08,.18,'triangle',.14),
  bad:()=>seq([220,175],.1,.16,'sawtooth',.05),
  win:()=>seq([523,659,784,1047,784,1047],.11,.28,'triangle',.14),
  coin:()=>seq([988,1319],.07,.14,'square',.05),
  award:()=>seq([659,831,988,1319],.1,.35,'sine',.14)
};
function play(name,arg){if(cfg().sfx)try{fx[name](arg);}catch(e){}}
const MELODY=[523,0,659,0,784,659,587,0,494,0,587,0,698,587,523,0];
function syncMusic(){
  const on=cfg().music&&!document.hidden&&ctx;
  if(on&&!music)music=setInterval(()=>{const f=MELODY[step++%MELODY.length];if(f)tone(f,.5,'sine',.025);if(step%8===1)tone(f?f/4:131,1.4,'sine',.035);},330);
  if(!on&&music){clearInterval(music);music=null;}
}
function vibrate(p){if(cfg().vibrate&&navigator.vibrate&&navigator.userActivation?.hasBeenActive!==false)try{navigator.vibrate(p);}catch(e){}}
G.Sound={play,vibrate,syncMusic,unlock(){ac();syncMusic();}};
})(window);
