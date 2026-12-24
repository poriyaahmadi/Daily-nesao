// Hand control with the front camera: open your hand → the flower blooms, make a fist → the petals fold,
// wave → petals drift, pinch and move → the bouquet turns.
// MediaPipe Tasks Vision (HandLandmarker) is loaded lazily, only when she turns this on, from pinned URLs.
// Frames are processed on the phone and are never stored or sent anywhere.

// ─── texts the giver may want to edit ───────────────────────────────────────
const TEXT={
  privacy:'تصویر دوربین فقط همین‌جا روی گوشی خودت پردازش می‌شه؛ هیچ‌جا ذخیره یا فرستاده نمی‌شه 🤍',
  allow:'روشنش کن',
  cancel:'نه، ممنون',
  on:'روشن',
  stop:'خاموش',
  loading:'یه لحظه، دارم آماده می‌شم…',
  show:'دستت رو جلوی دوربین بگیر ✋',
  tips:'باز کن 🌸 · مشت کن · دست تکون بده · نیشگون بگیر و بچرخون',
  denied:'اجازه‌ی دوربین داده نشد؛ اشکالی نداره، با لمس هم همه‌چی کار می‌کنه',
  loadFail:'نتونستم ابزار دست رو بیارم؛ شاید اینترنت ضعیفه. بعداً دوباره امتحان کن',
  unsupported:'این گوشی از این قابلیت پشتیبانی نمی‌کنه؛ ولی با لمس همه‌چی هست',
  slow:'گوشیت برای این بازی یه کم کند بود، خاموشش کردم که اذیت نشی 🌿',
  bye:'دستی ندیدم، دوربین رو خاموش کردم',
};

// Pinned sources (approved exception: only these two hosts/packages).
export const MP_VERSION='0.10.14';
export const MP_URL=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`;
export const MP_WASM=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
export const MP_MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

let cssDone=false;
function ensureCss(){if(cssDone)return;cssDone=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/hands.css',import.meta.url).href;document.head.appendChild(l);}

// ── gesture logic (pure; fed with 21 MediaPipe landmarks in normalized image coords) ──
const d2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/** Openness of a hand: 0 = fist, 1 = fully open. */
export function openness(L){
  const w=L[0],tips=[8,12,16,20],mcps=[5,9,13,17];let r=0;
  for(let i=0;i<4;i++)r+=d2(L[tips[i]],w)/Math.max(1e-4,d2(L[mcps[i]],w));
  r/=4;return Math.max(0,Math.min(1,(r-1.15)/(1.8-1.15)));
}
/** Thumb–index distance relative to hand size (small = pinch). */
export function pinchRatio(L){return d2(L[4],L[8])/Math.max(1e-4,d2(L[0],L[9]));}

/**
 * GestureTracker: smoothing + hysteresis. update(landmarks|null, tMs) → events array.
 * Events: {type:'open'|'close'|'wave'|'pinch'|'pinchmove'|'pinchend'|'lost'|'found', ...}
 * Also exposes .open (smoothed 0..1), .state ('open'|'closed'|'mid'), .pinching.
 */
export class GestureTracker{
  constructor(){this.open=null;this.state='mid';this.pinching=false;this.px=0;this.hist=[];this.lastWave=-1e9;this.lastSeen=-1e9;this.seen=false;this.stable=0;}
  update(L,t){
    const ev=[];
    if(!L){if(this.seen&&t-this.lastSeen>1200){this.seen=false;this.open=null;this.stable=0;this.hist.length=0;if(this.pinching){this.pinching=false;ev.push({type:'pinchend'});}ev.push({type:'lost'});}return ev;}
    if(!this.seen){this.seen=true;ev.push({type:'found'});}
    this.lastSeen=t;this.stable++;
    // pinch with hysteresis
    const pr=pinchRatio(L),pxRaw=1-(L[4].x+L[8].x)/2;     // mirrored, like a selfie
    if(!this.pinching&&pr<.33&&this.stable>2){this.pinching=true;this.px=pxRaw;ev.push({type:'pinch'});}
    else if(this.pinching&&pr>.55){this.pinching=false;ev.push({type:'pinchend'});}
    else if(this.pinching){const dx=pxRaw-this.px;this.px+=dx*.6;if(Math.abs(dx)>.002)ev.push({type:'pinchmove',dx:dx*.6});}
    // openness (frozen while pinching: a pinch half-closes the hand)
    if(!this.pinching){const o=openness(L);this.open=this.open==null?o:this.open+(o-this.open)*.35;
      if(this.state!=='open'&&this.open>.68&&this.stable>2){this.state='open';ev.push({type:'open'});}
      else if(this.state!=='closed'&&this.open<.3&&this.stable>2){this.state='closed';ev.push({type:'close'});}}
    // wave: palm x swings back and forth (≥3 reversals of ≥6% within 1.3s) with an open hand
    const cx=1-(L[0].x+L[9].x)/2;this.hist.push({t,x:cx});while(this.hist.length&&t-this.hist[0].t>1300)this.hist.shift();
    if(!this.pinching&&(this.open??0)>.55&&t-this.lastWave>2500){
      let rev=0,dir=0,a=this.hist[0].x;const th=.06;
      for(const h of this.hist){const x=h.x;
        if(dir===0){if(x-a>th){dir=1;a=x;}else if(a-x>th){dir=-1;a=x;}}
        else if(dir===1){if(x>a)a=x;else if(a-x>th){rev++;dir=-1;a=x;}}
        else{if(x<a)a=x;else if(x-a>th){rev++;dir=1;a=x;}}}
      if(rev>=3){this.lastWave=t;this.hist.length=0;ev.push({type:'wave'});}}
    return ev;
  }
}

/**
 * createHands(stage,{onOpen,onClose,onWave,onPinch,onState,getBloom,setBloom,petals,fps})
 * → {start(), stop(reason), active, state, feed(landmarks,tMs), dispose()}
 * - start() must run from a tap: it shows the privacy line and asks for the camera only after "روشنش کن".
 * - Bloom is a temporary override: getBloom() is read once when a hand takes over, and restored with
 *   setBloom() when the hand leaves or the feature stops. Nothing here touches saved progress/localStorage.
 * - Defaults: wave → petals.rain(.5) if `petals` is given; pinch-move turns stage.bouquet.group.
 * - feed() lets tests drive the gesture logic with recorded/synthetic landmarks, without a camera.
 */
export function createHands(stage,{onOpen,onClose,onWave,onPinch,onState,getBloom=null,setBloom=v=>stage.setBloom(v),petals=null,fps=14,noHandStop=60000}={}){
  ensureCss();
  const host=stage.renderer.domElement.parentElement;
  let state='off',stream=null,video=null,landmarker=null,timer=0,active=false,lastHand=0,slowN=0,avgMs=0,frames=0,lastTs=0;
  const tracker=new GestureTracker();
  const setState=s=>{state=s;card.dataset.state=s;onState&&onState(s);};
  // ── DOM: consent sheet + preview card ──
  const sheet=document.createElement('div');sheet.className='hd-sheet';sheet.hidden=true;
  sheet.innerHTML=`<div class="hd-box"><div class="hd-ico">✋</div><p class="hd-priv"></p><div class="hd-row"><button class="hd-no" type="button"></button><button class="hd-yes" type="button"></button></div></div>`;
  sheet.querySelector('.hd-priv').textContent=TEXT.privacy;sheet.querySelector('.hd-yes').textContent=TEXT.allow;sheet.querySelector('.hd-no').textContent=TEXT.cancel;
  document.body.appendChild(sheet);
  const card=document.createElement('div');card.className='hd-card';card.hidden=true;
  card.innerHTML=`<div class="hd-vid"><video playsinline muted autoplay></video><span class="hd-live"><i></i><b></b></span></div><div class="hd-side"><small class="hd-msg"></small><div class="hd-meter"><i></i></div><button class="hd-stop" type="button"></button></div>`;
  host.appendChild(card);
  video=card.querySelector('video');const msg=card.querySelector('.hd-msg'),meter=card.querySelector('.hd-meter i');
  card.querySelector('.hd-live b').textContent=TEXT.on;card.querySelector('.hd-stop').textContent=TEXT.stop;
  card.addEventListener('pointerdown',e=>e.stopPropagation());
  card.querySelector('.hd-stop').onclick=e=>{e.stopPropagation();stop('user');};
  const say=(t)=>{msg.textContent=t;};
  const toast=(t)=>{let el=host.querySelector(':scope > .hd-toast');if(!el){el=document.createElement('div');el.className='hd-toast';host.appendChild(el);}
    el.textContent=t;el.classList.remove('hd-show');void el.offsetWidth;el.classList.add('hd-show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('hd-show'),4200);};

  // ── bloom override ──
  let base=null,want=null,sent=null;
  function driveBloom(o){if(!getBloom)return;if(base==null)base=getBloom();
    want=.1+.9*o;if(sent==null||Math.abs(want-sent)>.03){sent=want;setBloom(want);}}
  function releaseBloom(){if(base!=null){setBloom(base);}base=null;want=null;sent=null;}

  // ── gesture events → actions ──
  const bq=stage.bouquet&&stage.bouquet.group;
  function handle(evs,L){
    for(const e of evs){
      if(e.type==='open'){onOpen&&onOpen();}
      else if(e.type==='close'){onClose&&onClose();}
      else if(e.type==='wave'){onWave?onWave():petals&&petals.rain(.5);}
      else if(e.type==='pinch'){onPinch&&onPinch({active:true,dx:0});}
      else if(e.type==='pinchmove'){if(onPinch)onPinch({active:true,dx:e.dx});if(bq)bq.rotation.y+=e.dx*5;}
      else if(e.type==='pinchend'){onPinch&&onPinch({active:false,dx:0});}
      else if(e.type==='lost'){releaseBloom();if(active)say(TEXT.show);}
      else if(e.type==='found'){if(active)say(TEXT.tips);}
    }
    if(L&&!tracker.pinching&&tracker.open!=null&&tracker.stable>2)driveBloom(tracker.open);
    meter.style.width=Math.round((tracker.open??0)*100)+'%';
  }
  /** Feed landmarks directly (tests). */
  function feed(L,t=performance.now()){if(L)lastHand=t;handle(tracker.update(L,t),L);return tracker;}

  // ── camera + model ──
  function supported(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return false;
    if(typeof WebAssembly!=='object')return false;
    try{const c=document.createElement('canvas');if(!(c.getContext('webgl2')||c.getContext('webgl')))return false;}catch{return false;}
    return true;
  }
  let vision=null;
  async function loadModel(){
    if(landmarker)return landmarker;
    vision=vision||await import(/* @vite-ignore */MP_URL);
    const files=await vision.FilesetResolver.forVisionTasks(MP_WASM);
    const opts=d=>({baseOptions:{modelAssetPath:MP_MODEL,delegate:d},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.5});
    try{landmarker=await vision.HandLandmarker.createFromOptions(files,opts('GPU'));}
    catch(e){landmarker=await vision.HandLandmarker.createFromOptions(files,opts('CPU'));}
    // warm-up (the first inference compiles shaders and can take seconds): keep it out of the speed check
    try{const c=document.createElement('canvas');c.width=64;c.height=48;c.getContext('2d').fillRect(0,0,64,48);landmarker.detectForVideo(c,performance.now());}catch{}
    return landmarker;
  }
  function ask(){return new Promise(res=>{sheet.hidden=false;void sheet.offsetWidth;sheet.classList.add('hd-show');
    const done=v=>{sheet.classList.remove('hd-show');setTimeout(()=>sheet.hidden=true,300);res(v);};
    sheet.querySelector('.hd-yes').onclick=()=>done(true);sheet.querySelector('.hd-no').onclick=()=>done(false);
    sheet.onclick=e=>{if(e.target===sheet)done(false);};});}

  async function start(){
    if(active||state==='loading'||state==='consent')return true;
    if(!supported()){setState('error:unsupported');toast(TEXT.unsupported);return false;}
    setState('consent');
    if(!await ask()){setState('off');return false;}
    setState('loading');card.hidden=false;void card.offsetWidth;card.classList.add('hd-show');say(TEXT.loading);
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:320},height:{ideal:240},frameRate:{ideal:24,max:30}},audio:false});}
    catch(e){cleanup();setState('error:denied');toast(TEXT.denied);return false;}
    video.srcObject=stream;try{await video.play();}catch{}
    try{await loadModel();}
    catch(e){cleanup();setState('error:load');toast(TEXT.loadFail);return false;}
    if(!stream){return false;}                         // stopped while loading
    active=true;lastHand=performance.now();slowN=0;avgMs=0;frames=0;say(TEXT.show);setState('running');loop();
    return true;
  }
  function loop(){
    if(!active)return;
    const t0=performance.now();let L=null;
    if(video.readyState>=2&&video.currentTime!==lastTs){lastTs=video.currentTime;
      try{const r=landmarker.detectForVideo(video,t0);L=r&&r.landmarks&&r.landmarks[0]||null;}catch(e){L=null;}}
    const ms=performance.now()-t0;frames++;avgMs=frames<5?ms:avgMs*.85+ms*.15;
    feed(L,t0);
    // too slow: detection alone eats more than ~110ms (under ~8fps) for a few seconds
    if(frames>12&&avgMs>110){if(++slowN>20){toast(TEXT.slow);stop('slow');return;}}else slowN=Math.max(0,slowN-1);
    if(t0-lastHand>noHandStop){toast(TEXT.bye);stop('nohand');return;}
    timer=setTimeout(loop,Math.max(0,1000/fps-ms));
  }
  function cleanup(){
    clearTimeout(timer);timer=0;active=false;
    if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
    if(video){video.pause();video.srcObject=null;}
    card.classList.remove('hd-show');setTimeout(()=>{if(!active)card.hidden=true;},350);
  }
  function stop(reason='user'){
    const was=active||!!stream;cleanup();releaseBloom();tracker.update(null,1e12);
    if(was||state!=='off')setState(reason==='slow'?'slow':'off');
  }
  const onVis=()=>{if(document.hidden&&(active||stream))stop('hidden');};
  document.addEventListener('visibilitychange',onVis);
  const onHide=()=>{if(active||stream)stop('hidden');};window.addEventListener('pagehide',onHide);
  return{start,stop,feed,get stats(){return{avgMs:+avgMs.toFixed(1),frames,slowN};},get active(){return active;},get state(){return state;},get tracker(){return tracker;},
    dispose(){stop('dispose');document.removeEventListener('visibilitychange',onVis);window.removeEventListener('pagehide',onHide);sheet.remove();card.remove();try{landmarker&&landmarker.close();}catch{}landmarker=null;}};
}
