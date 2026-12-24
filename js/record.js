// Bloom film & finale film: records the 3D canvas (composited with a vignette and a small
// title card onto a 9:16 2D canvas) plus a soft synthesized music bed, and returns a video Blob.
import {RECORD_TEXT} from './texts-keepsake.js';

let cssDone=false;
export function keepsakeCSS(){
  if(cssDone)return;cssDone=true;
  const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/keepsake.css',import.meta.url).href;document.head.appendChild(l);
}

const TYPES=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1','video/mp4',
  'video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
/** Best supported recording type ('' if MediaRecorder is missing). mp4 first (iOS), then webm. */
export function pickVideoType(){
  if(typeof MediaRecorder==='undefined')return'';
  for(const t of TYPES){try{if(MediaRecorder.isTypeSupported(t))return t;}catch{}}
  return'';
}
export function canRecord(){
  return typeof MediaRecorder!=='undefined'&&!!HTMLCanvasElement.prototype.captureStream&&!!pickVideoType();
}

// ── one persistent stage extension per stage (the stage has no removeExtension) ──
const hooks=new WeakMap();
function hookFor(stage){
  let h=hooks.get(stage);
  if(!h){h={drive:null};stage.addExtension({name:'ks-record',update(dt,t){h.drive&&h.drive(dt,t);}});hooks.set(stage,h);}
  return h;
}
let busy=false;

// ── recording pill UI ──
function pill({indeterminate=false,onCancel}){
  keepsakeCSS();
  const el=document.createElement('div');el.className='ks-rec'+(indeterminate?' indet':'');
  const C=2*Math.PI*10.5;
  el.innerHTML=`<span class="ks-dot">●</span><span>${RECORD_TEXT.recording}</span>
    <svg viewBox="0 0 26 26"><circle class="ks-ring-bg" cx="13" cy="13" r="10.5"/><circle class="ks-ring" cx="13" cy="13" r="10.5" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${indeterminate?(C*.7).toFixed(2):C.toFixed(2)}"/></svg>
    <button type="button" aria-label="${RECORD_TEXT.cancel}">✕</button>`;
  document.body.appendChild(el);void el.offsetWidth;el.classList.add('show');
  const ring=el.querySelector('.ks-ring');
  el.querySelector('button').addEventListener('click',e=>{e.stopPropagation();onCancel&&onCancel();});
  return{
    set(k){if(!indeterminate)ring.style.strokeDashoffset=(C*(1-Math.max(0,Math.min(1,k)))).toFixed(2);},
    close(){el.classList.remove('show');setTimeout(()=>el.remove(),450);},
  };
}

// ── soft music bed: a warm pad + a gentle arpeggio, rendered live into a MediaStream ──
const CHORDS=[[53,57,60,64],[50,53,57,60],[46,50,53,57],[48,52,55,60]];   // Fmaj7 · Dm7 · B♭maj7 · C
const mtof=m=>440*Math.pow(2,(m-69)/12);
function musicBed(ac,dest,seconds){
  const t0=ac.currentTime+.08;
  const master=ac.createGain();master.gain.setValueAtTime(0,t0);master.gain.linearRampToValueAtTime(.55,t0+1.2);master.connect(dest);
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1500;lp.Q.value=.3;lp.connect(master);
  // Echo for the plucks.
  const dl=ac.createDelay(1);dl.delayTime.value=.36;const fb=ac.createGain();fb.gain.value=.32;const wet=ac.createGain();wet.gain.value=.35;
  dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(lp);
  const beat=60/80,bar=beat*4;const nodes=[];
  const end=t0+seconds;
  for(let b=0,t=t0;t<end;b++,t+=bar){
    const ch=CHORDS[b%CHORDS.length];
    // Pad: two detuned triangles per note, slow swell.
    ch.forEach((m,i)=>{for(const det of[-6,6]){
      const o=ac.createOscillator();o.type=i===0?'sine':'triangle';o.frequency.value=mtof(m+(i===0?-12:0));o.detune.value=det;
      const g=ac.createGain();const peak=i===0?.07:.035;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+bar*.45);g.gain.setValueAtTime(peak,t+bar*.8);g.gain.linearRampToValueAtTime(0,t+bar*1.12);
      o.connect(g);g.connect(lp);o.start(t);o.stop(t+bar*1.15);nodes.push(o);}});
    // Arpeggio: eighth notes up through the chord, an octave higher, soft bell-ish.
    const pat=[0,1,2,3,2,1,2,3];
    pat.forEach((p,k)=>{const nt=t+k*beat/2;if(nt>end-.3)return;
      const o=ac.createOscillator();o.type='sine';o.frequency.value=mtof(ch[p]+12+(k===4?12:0));
      const o2=ac.createOscillator();o2.type='sine';o2.frequency.value=o.frequency.value*2.01;
      const g=ac.createGain(),g2=ac.createGain();g2.gain.value=.18;
      g.gain.setValueAtTime(0,nt);g.gain.linearRampToValueAtTime(.06,nt+.012);g.gain.exponentialRampToValueAtTime(.0008,nt+1.1);
      o.connect(g);o2.connect(g2);g2.connect(g);g.connect(lp);g.connect(dl);
      o.start(nt);o2.start(nt);o.stop(nt+1.15);o2.stop(nt+1.15);nodes.push(o,o2);});
  }
  return{
    fadeOut(d=1){const n=ac.currentTime;master.gain.cancelScheduledValues(n);master.gain.setValueAtTime(master.gain.value,n);master.gain.linearRampToValueAtTime(0,n+d);},
    stop(){nodes.forEach(o=>{try{o.stop();}catch{}});},
  };
}

// ── the recorder core ──
function cssColor(name,fb){try{return getComputedStyle(document.body).getPropertyValue(name).trim()||fb;}catch{return fb;}}
function makeLayers(W,H,{title,sub}){
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};
  // Background (the WebGL canvas is transparent where there's no geometry).
  const bg=mk(),b=bg.getContext('2d');
  const g=b.createRadialGradient(W/2,H*.55,0,W/2,H*.55,H*.75);
  g.addColorStop(0,cssColor('--sky1','#2a1b2c'));g.addColorStop(.5,cssColor('--sky2','#17111d'));g.addColorStop(1,cssColor('--sky3','#070508'));
  b.fillStyle=g;b.fillRect(0,0,W,H);
  const glow=b.createRadialGradient(W/2,H*.6,0,W/2,H*.6,W*.7);glow.addColorStop(0,'rgba(242,167,195,.18)');glow.addColorStop(1,'rgba(242,167,195,0)');
  b.fillStyle=glow;b.fillRect(0,0,W,H);
  // Vignette + title card on top.
  const top=mk(),x=top.getContext('2d');
  const v=x.createRadialGradient(W/2,H*.5,H*.28,W/2,H*.5,H*.72);v.addColorStop(0,'rgba(10,6,12,0)');v.addColorStop(1,'rgba(10,6,12,.55)');
  x.fillStyle=v;x.fillRect(0,0,W,H);
  const strip=x.createLinearGradient(0,H*.8,0,H);strip.addColorStop(0,'rgba(12,8,14,0)');strip.addColorStop(1,'rgba(12,8,14,.55)');
  x.fillStyle=strip;x.fillRect(0,H*.8,W,H*.2);
  const s=W/1080;x.textAlign='center';
  x.direction='ltr';x.font=`600 ${Math.round(26*s)}px ui-sans-serif,Arial`;x.fillStyle='rgba(240,220,232,.7)';
  if('letterSpacing' in x)x.letterSpacing=`${Math.round(8*s)}px`;
  x.fillText(title.toUpperCase(),W/2,H-Math.round(150*s));
  if('letterSpacing' in x)x.letterSpacing='0px';
  x.direction='rtl';x.font=`400 ${Math.round(46*s)}px "Noto Nastaliq Urdu","Vazirmatn",serif`;x.fillStyle='rgba(255,240,248,.95)';
  x.shadowColor='rgba(241,198,216,.6)';x.shadowBlur=18*s;x.fillText(sub,W/2,H-Math.round(72*s));x.shadowBlur=0;
  // A thin line between them.
  x.strokeStyle='rgba(241,198,216,.45)';x.lineWidth=Math.max(1,1.5*s);x.beginPath();x.moveTo(W/2-60*s,H-128*s);x.lineTo(W/2+60*s,H-128*s);x.stroke();
  return{bg,top};
}

async function record(stage,{seconds=null,maxSeconds=60,title,sub,caption=null,music=true,onDrive=null,fadeEnd=true,run}){
  if(busy)throw new Error('already recording');
  const type=pickVideoType();if(!type)throw new Error('MediaRecorder unsupported');
  busy=true;
  await (document.fonts&&document.fonts.ready);
  try{await document.fonts.load('46px "Noto Nastaliq Urdu"');}catch{}
  const low=!!stage.lowPower,W=low?540:1080,H=low?960:1920,s=W/1080;
  const out=document.createElement('canvas');out.width=W;out.height=H;const ctx=out.getContext('2d');
  const {bg,top}=makeLayers(W,H,{title,sub});
  ctx.drawImage(bg,0,0);
  const R=stage.renderer,src=R.domElement,orig=R.render;
  let t0=0,lastDraw=0,elapsed=0,fadeOutAt=Infinity;
  const capFont=`500 ${Math.round(40*s)}px "Vazirmatn",sans-serif`;
  function composite(){
    const now=performance.now();if(now-lastDraw<28)return;lastDraw=now;    // ~30 fps is all the stream needs
    elapsed=t0?(now-t0)/1000:0;
    const sw=src.width,sh=src.height;if(!sw||!sh)return;
    const k=Math.max(W/sw,H/sh),dw=sw*k,dh=sh*k;
    ctx.globalAlpha=1;ctx.drawImage(bg,0,0);
    ctx.drawImage(src,(W-dw)/2,(H-dh)/2,dw,dh);
    const ti=Math.min(1,elapsed/.9);ctx.globalAlpha=ti;ctx.drawImage(top,0,0);
    if(caption){const c=caption()||'';if(c){ctx.globalAlpha=ti*.92;ctx.font=capFont;ctx.textAlign='center';ctx.direction='rtl';ctx.fillStyle='#fff3f8';
      ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=14*s;ctx.fillText(c,W/2,H*.16);ctx.shadowBlur=0;}}
    // Soft fade in from dark and out at the end.
    const fin=Math.max(0,1-elapsed/.6),fout=fadeEnd?Math.max(0,Math.min(1,(elapsed-fadeOutAt)/.6)):0,f=Math.max(fin,fout);
    if(f>0){ctx.globalAlpha=f;ctx.fillStyle='#0b0709';ctx.fillRect(0,0,W,H);}
    ctx.globalAlpha=1;
  }
  R.render=function(sc,cam){orig.call(this,sc,cam);if(this.getRenderTarget()===null)composite();};

  const stream=out.captureStream(30);
  let ac=null,bed=null;
  if(music){
    try{const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();if(ac.state==='suspended')await ac.resume();
      const dest=ac.createMediaStreamDestination();bed=musicBed(ac,dest,(seconds||maxSeconds)+1);
      dest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr));}catch(e){console.warn('music bed off',e);}
  }
  const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:low?3_000_000:7_000_000,audioBitsPerSecond:128_000});
  const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
  const stopped=new Promise(r=>rec.onstop=r);

  let cancelled=false,finish;const done=new Promise(r=>finish=r);
  const ui=pill({indeterminate:!seconds,onCancel:()=>{cancelled=true;finish();}});
  const hook=hookFor(stage);
  // Per-frame driving runs as a stage extension (not called while another scene overrides the canvas);
  // progress and the time limits run on a timer so they also work during the finale.
  hook.drive=(dt)=>{if(!t0||!onDrive)return;const e=(performance.now()-t0)/1000;onDrive(seconds?Math.min(1,e/seconds):0,dt,e);};
  rec.start(500);t0=performance.now();
  const tick=setInterval(()=>{const e=(performance.now()-t0)/1000;ui.set(seconds?e/seconds:e/(maxSeconds||60));
    if((seconds&&e>=seconds)||e>=maxSeconds)finish();},100);
  run&&run().then(()=>finish(),e=>{console.error(e);finish();});
  await done;
  // A short tail with the music fading out and a fade to dark.
  clearInterval(tick);elapsed=(performance.now()-t0)/1000;
  if(!cancelled){fadeOutAt=elapsed;bed&&bed.fadeOut(.9);await new Promise(r=>setTimeout(r,800));}
  hook.drive=null;
  rec.stop();await stopped;
  R.render=orig;
  stream.getTracks().forEach(t=>t.stop());bed&&bed.stop();ac&&ac.close().catch(()=>{});
  ui.close();busy=false;
  if(cancelled)return null;
  return new Blob(chunks,{type:type.split(';')[0]});
}

/**
 * Time-lapse of today's bouquet opening from bud to full bloom with a slow orbit.
 * Returns Promise<Blob|null> (null when cancelled).
 * `restoreBloom`: the bloom level to leave the bouquet at afterwards (today's real bloom).
 */
export async function recordBloom(stage,{seconds=8,fromBloom=.42,toBloom=1,day=1,restoreBloom=toBloom,orbit=1.1,music=true}={}){
  if(stage.inMacro)stage.exitMacro();
  const C=stage.controls,cam=stage.camera,T=C.target.clone();
  const o=cam.position.clone().sub(T),r0=Math.hypot(o.x,o.z),a0=Math.atan2(o.x,o.z),y0=o.y;
  const prev={enabled:C.enabled,auto:C.autoRotate};C.enabled=false;C.autoRotate=false;
  stage.bouquet.setBloom(fromBloom);
  const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  try{
    return await record(stage,{seconds,title:RECORD_TEXT.brand,sub:RECORD_TEXT.day(day),music,
      onDrive:(k)=>{
        const e=ease(k),b=fromBloom+(toBloom-fromBloom)*Math.min(1,e*1.08);
        stage.bouquet.setBloom(b);
        const a=a0-orbit*.5+orbit*e,r=r0*(1.02-.08*e);
        cam.position.set(T.x+Math.sin(a)*r,T.y+y0*(1-.12*e),T.z+Math.cos(a)*r);cam.lookAt(T);
      }});
  }finally{
    C.enabled=prev.enabled;C.autoRotate=prev.auto;
    stage.bouquet.setBloom(restoreBloom);stage.setBloom(restoreBloom);
  }
}

/**
 * Records the finale film. `playFn` must start the finale and resolve when it ends.
 * `caption`: optional () => string drawn near the top (e.g. the current flower's name).
 */
export function recordFinale(stage,playFn,{maxSeconds=45,caption=null,music=true,title=RECORD_TEXT.brand,sub=RECORD_TEXT.finaleTitle}={}){
  return record(stage,{seconds:null,maxSeconds,title,sub,caption,music,run:playFn});
}

/** Shares the video through the share sheet (iOS: "Save Video"), or downloads it. */
export async function shareVideo(blob,name='daily-nesa'){
  const ext=/mp4/.test(blob.type)?'mp4':'webm';const fname=/\.\w+$/.test(name)?name:`${name}.${ext}`;
  const file=new File([blob],fname,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:'Daily Nesa'});return'shared';}
    catch(e){if(e&&e.name==='AbortError')return'cancelled';}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),8000);return'downloaded';
}
