// Colour from the real world: aim the rear camera at something (or pick a photo), sample its colour
// in a ring, preview today's flower in that colour, and keep it as today's look. Frames never leave the device.
import * as THREE from 'three';
import {FlowerSystem} from './flowers.js';
import {seeded} from './geometry.js';
import {buildSingle} from './bouquet.js';
import {miniViewer,graftCss} from './nesaflower.js';

// ───────────── Editable texts (the giver talking to Nesa) ─────────────
const TEXT={
  title:'رنگ از دنیای واقعی',
  hint:'دوربین رو بگیر سمت یه چیز رنگی؛ گلت همون رنگی می‌شه.',
  photoHint:'روی هر جای عکس بزنی، رنگ همونجا رو برمی‌دارم.',
  pick:'همین رنگ',
  live:'دوباره زنده',
  photo:'از عکس',
  save:'رنگ امروزم باشه',
  restore:'رنگ اصلی',
  noCam:'دوربین در دسترس نیست؛ یه عکس انتخاب کن.',
  saved:'رنگ امروزت عوض شد',
  restored:'رنگ اصلی برگشت',
  close:'بستن',
};
const KEY='daily-nesa-tint';

// ───────────── colour helpers ─────────────
/** Turns any sampled colour into a believable petal palette: {petal, light, deep} hex strings. */
export function tintColors(hex){
  const c=new THREE.Color(hex),hsl={};c.getHSL(hsl,THREE.SRGBColorSpace);
  const s=Math.min(.78,hsl.s<.06?hsl.s:Math.max(.22,hsl.s)),l=Math.max(.42,Math.min(.8,hsl.l));
  const o=new THREE.Color();
  const petal='#'+o.setHSL(hsl.h,s,l,THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace);
  const light='#'+o.setHSL(hsl.h,s*.8,Math.min(.93,l+.17),THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace);
  const deep='#'+o.setHSL((hsl.h+.985)%1,Math.min(1,s*1.08),l*.68,THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace);
  return{petal,light,deep};
}
/** A copy of a flower cfg in the new colour (centre kept). For a fresh build of the bouquet. */
export function tintCfg(cfg,hex){if(!hex)return cfg;const t=tintColors(hex);return{...cfg,...t,tintOf:cfg.id};}
/**
 * Recolours the live bouquet (no rebuild): petals keep their shading and veins but take the new colour.
 * hex null → back to the original colours. Works on stage.bouquet or anything with system.glow.
 */
export function recolorBouquet(bouquet,cfg,hex,k=1){
  if(bouquet.setTint){bouquet.setTint(hex?tintColors(hex).petal:null,{from:cfg.petal,k});return;}
  const G=(bouquet.system||bouquet.userData?.system).glow;if(!hex){G.uTintK.value=0;return;}
  G.uTint.value.set(tintColors(hex).petal);G.uTintFrom.value.set(cfg.petal);G.uTintK.value=k;
}
const todayStr=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
/** Saved look for a date ('YYYY-MM-DD', default today): {date, flowerId, color} or null. */
export function loadTint(date=todayStr()){try{const t=JSON.parse(localStorage.getItem(KEY)||'null');return t&&t.date===date?t:null;}catch{return null;}}
export function saveTint(flowerId,color,date=todayStr()){try{localStorage.setItem(KEY,JSON.stringify({date,flowerId,color}));}catch{}}
export function clearTint(){try{localStorage.removeItem(KEY);}catch{}}

function singleOf(cfg){
  if(cfg.species){const sp=cfg.species,rng=seeded(5),sys=new FlowerSystem();const h=sys.addHead(new THREE.Vector3(),new THREE.Vector3(0,1,0),sp.vis/sp.diameter,0);
    sys.markFlower(h,sp.vis*.5,rng,sp);sp.build(sys,cfg,h,rng);const g=new THREE.Group();sys.build(g);sys.setOpen(1);sys.tick(0);return{group:g,system:sys};}
  return buildSingle(cfg,{open:1});
}

// ───────────── the camera sheet ─────────────
/**
 * cfg: today's flower. onPick(color|null): color hex (already a pleasant petal colour) when she saves,
 * null when she restores the original. onPreview(hex|null): live, to tint the stage bouquet behind (optional).
 * Returns {close}.
 */
export function openColorCam({cfg,onPick,onPreview,onClose}={}){
  graftCss();
  const back=document.createElement('div');back.className='cc-back';
  back.innerHTML=`<div class="cc-wrap" dir="rtl" role="dialog" aria-label="${TEXT.title}">
    <video class="cc-video" playsinline muted autoplay></video><canvas class="cc-photo"></canvas>
    <div class="cc-ring"><b></b></div>
    <div class="cc-top"><button class="cc-x" aria-label="${TEXT.close}">✕</button><div class="cc-prev"><canvas></canvas></div></div>
    <p class="cc-hint">${TEXT.hint}</p>
    <div class="cc-bar">
      <div class="cc-row"><button class="cc-pick">${TEXT.pick}</button><label class="cc-file">${TEXT.photo}<input type="file" accept="image/*" hidden></label></div>
      <div class="cc-row"><button class="cc-save">${TEXT.save}</button><button class="cc-restore">${TEXT.restore}</button></div>
    </div><div class="cc-toast" aria-live="polite"></div></div>`;
  document.body.appendChild(back);requestAnimationFrame(()=>back.classList.add('cc-in'));
  const $=s=>back.querySelector(s);
  const video=$('.cc-video'),photo=$('.cc-photo'),ring=$('.cc-ring'),sw=$('.cc-ring b');
  const sample=document.createElement('canvas');sample.width=sample.height=16;const sctx=sample.getContext('2d',{willReadFrequently:true});
  let stream=null,mode='none',frozen=false,current=null,closed=false;

  // Live 3D preview of today's flower in the sampled colour.
  const v=miniViewer($('.cc-prev canvas'),{camPos:[0,1.55,1.15],look:[0,.02,0],spin:.6});
  const fl=singleOf(cfg);v.holder.add(fl.group);
  function preview(hex){recolorBouquet(fl,cfg,hex);onPreview&&onPreview(hex);}

  function setColor(hex){current=hex;sw.style.background=hex;ring.style.borderColor=hex;preview(hex);}
  const avg=(data)=>{let r=0,g=0,b=0,n=0;for(let i=0;i<data.length;i+=4){r+=data[i];g+=data[i+1];b+=data[i+2];n++;}return'#'+new THREE.Color(r/n/255,g/n/255,b/n/255).getHexString(THREE.LinearSRGBColorSpace);};
  // Camera: average a small patch under the ring (video is object-fit: cover, centred).
  let lastS=0;
  function tick(){if(closed)return;requestAnimationFrame(tick);
    if(mode!=='cam'||frozen||video.readyState<2)return;const now=performance.now();if(now-lastS<120)return;lastS=now;
    const vw=video.videoWidth,vh=video.videoHeight;if(!vw)return;const box=video.getBoundingClientRect();
    const sc=Math.max(box.width/vw,box.height/vh),rr=ring.getBoundingClientRect();
    const cx=vw/2+((rr.left+rr.width/2)-(box.left+box.width/2))/sc,cy=vh/2+((rr.top+rr.height/2)-(box.top+box.height/2))/sc,R=rr.width*.28/sc;
    sctx.drawImage(video,cx-R,cy-R,R*2,R*2,0,0,16,16);setColor(avg(sctx.getImageData(0,0,16,16).data));}
  tick();
  async function startCam(){
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('no camera');
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
      if(closed){stopCam();return;}
      video.srcObject=stream;await video.play().catch(()=>{});mode='cam';back.classList.add('cc-cam');frozen=false;
    }catch(e){mode='photo';back.classList.add('cc-nocam');$('.cc-hint').textContent=TEXT.noCam;}
  }
  function stopCam(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}video.srcObject=null;}
  startCam();

  // Photo fallback: draw it cover-fitted and sample where she taps.
  const pctx=photo.getContext('2d',{willReadFrequently:true});
  $('.cc-file input').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;
    const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{
      stopCam();mode='photo';back.classList.remove('cc-cam');back.classList.add('cc-hasphoto');$('.cc-hint').textContent=TEXT.photoHint;
      const r=photo.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);photo.width=r.width*dpr;photo.height=r.height*dpr;
      const sc=Math.max(photo.width/img.width,photo.height/img.height);pctx.drawImage(img,(photo.width-img.width*sc)/2,(photo.height-img.height*sc)/2,img.width*sc,img.height*sc);
      URL.revokeObjectURL(url);ring.style.left='50%';ring.style.top='45%';samplePhoto(r.left+r.width/2,r.top+r.height*.45);};
    img.src=url;};
  function samplePhoto(x,y){const r=photo.getBoundingClientRect(),dpr=photo.width/r.width;const px=(x-r.left)*dpr,py=(y-r.top)*dpr,R=10*dpr;
    setColor(avg(pctx.getImageData(Math.max(0,px-R),Math.max(0,py-R),R*2,R*2).data));}
  photo.addEventListener('pointerdown',e=>{if(mode!=='photo')return;const r=back.querySelector('.cc-wrap').getBoundingClientRect();
    ring.style.left=(e.clientX-r.left)+'px';ring.style.top=(e.clientY-r.top)+'px';samplePhoto(e.clientX,e.clientY);});

  $('.cc-pick').onclick=()=>{if(mode!=='cam')return;frozen=!frozen;$('.cc-pick').textContent=frozen?TEXT.live:TEXT.pick;back.classList.toggle('cc-frozen',frozen);if(frozen)video.pause();else video.play().catch(()=>{});};
  $('.cc-save').onclick=()=>{if(!current)return;const c=tintColors(current).petal;saveTint(cfg.id,c);toast(TEXT.saved);try{onPick&&onPick(c);}catch(e){console.error(e);}setTimeout(close,900);};
  $('.cc-restore').onclick=()=>{clearTint();preview(null);current=null;toast(TEXT.restored);try{onPick&&onPick(null);}catch(e){console.error(e);}setTimeout(close,900);};
  let tt=0;function toast(m){const t=$('.cc-toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2000);}
  $('.cc-x').onclick=()=>{onPreview&&onPreview(loadTint()?.color||null);close();};
  function close(){if(closed)return;closed=true;stopCam();back.classList.remove('cc-in');
    setTimeout(()=>{v.dispose();for(const x of fl.system.geos.values())x.dispose();for(const m of fl.system.mats.values())m.dispose();back.remove();onClose&&onClose();},380);}
  return{close};
}
