// Daily Nesa v13 · UI polish layer.
// Loaded once by index.html (<script type="module" src="/js/ui.js">) so the glass press effects,
// the shared-element sheet morph and the toast morph work with zero app.js changes.
// app.js may also import it (same module instance):
//   import {setAccent,maybeShowInstallGuide,showInstallGuide,morphOpen} from './js/ui.js';

// ───────────── Texts the giver may want to edit ─────────────
const TEXTS={
  a2hsKicker:'ADD TO HOME SCREEN',
  a2hsTitle:'نسا، بیا بذارش روی صفحه‌ی گوشیت',
  a2hsWhy:'تا یادآوری‌ها و اعلان‌ها کار کنن و تمام‌صفحه باز شه',
  a2hsSteps:[ // HTML allowed; {share} becomes the Share icon
    'پایین صفحه دکمه‌ی اشتراک‌گذاری {share} رو بزن. اگه نمی‌بینیش، اول دکمه‌ی ⋯ رو بزن.',
    'یه کم پایین‌تر برو و <b>Add to Home Screen</b> (افزودن به صفحه‌ی اصلی) رو بزن.',
    'بالای صفحه <b>Add</b> رو بزن. از این به بعد از همون آیکون بازش کن ♡',
  ],
  a2hsOk:'باشه، الان انجامش می‌دم',
  a2hsLater:'بعداً',
  androidTitle:'نسا، نصبش کن روی گوشیت',
  androidSub:'یه آیکون کوچولو روی صفحه‌ی گوشیت می‌شینه که هر روز با یه لمس بیای سراغ گلت.',
  androidInstall:'نصبش کن ♡',
  androidManual:'از منوی ⋮ مرورگر، گزینه‌ی <b>Add to Home screen</b> یا <b>Install app</b> رو بزن.',
};
const WORLD={
  kicker:"NESA'S WORLD",
  title:'دنیای نسا',
  sub:'هر چی اینجا هست مال توئه، نسا',
  groups:['باغ من','یادگاری‌ها','بازی و جادو','من و تو'],   // order of the groups in the menu
  quick:'تنظیمات کوچولو',
  sound:'صدا',reminder:'یادآوری',install:'نصب اپ',
  close:'بستن',
  // Built-in tiles (proxies to the existing buttons, so every app.js id keeps working)
  garden:'باغ ۳۰ روزه',style:'سلیقه‌ی نسا',info:'گل امروز',badges:'نشان‌ها',
  share:'عکس و والپیپر',album:'گل‌های خشک',letter:'نامه‌ی امروز',
};
const A2HS_KEY='daily-nesa-a2hs';           // timestamp of the last dismissal
const A2HS_SNOOZE=3*24*3600*1000;

// ───────────── CSS ─────────────
(function injectCSS(){
  try{
    if(document.querySelector('link[href$="css/ui13.css"]'))return;
    const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/ui13.css',import.meta.url).href;document.head.appendChild(l);
  }catch{}
})();

const reduceMotion=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{return false;}};

// ───────────── Accent from today's flower ─────────────
const hexToRgb=h=>{h=String(h||'').replace('#','');if(h.length===3)h=h.replace(/./g,c=>c+c);const n=parseInt(h,16);return Number.isFinite(n)&&h.length===6?[n>>16&255,n>>8&255,n&255]:null;};
const rgbToHex=([r,g,b])=>'#'+[r,g,b].map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
function rgbToHsl([r,g,b]){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return [h,s,l];}
function hslToRgb([h,s,l]){h=((h%360)+360)%360/360;const f=t=>{t=(t+1)%1;const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};
  return s===0?[l*255,l*255,l*255]:[f(h+1/3)*255,f(h)*255,f(h-1/3)*255];}
const lum=rgb=>{const c=rgb.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const contrast=(a,b)=>{const A=lum(a),B=lum(b);return (Math.max(A,B)+.05)/(Math.min(A,B)+.05);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Move lightness until the colour reaches `ratio` against `bg` (dir +1 lighter, -1 darker). */
function fit(hsl,bg,ratio,dir){let [h,s,l]=hsl;for(let i=0;i<60;i++){const rgb=hslToRgb([h,s,l]);if(contrast(rgb,bg)>=ratio)return rgb;l=clamp(l+dir*.015,0,1);}return hslToRgb([h,s,l]);}

const DARK_BG=[23,17,29],WHITE=[255,255,255],PAPER=[251,244,247];
/**
 * Sets --accent, --accent-2, --accent-soft, --accent-ink (+ helpers) from a flower cfg {petal,light,deep,center}.
 * Contrast-checked: --accent reads on the dark UI, --accent-strong/-mid/-2-strong carry white text,
 * --accent-paper reads on the light sheets, --accent-ink reads on top of --accent.
 * Call setAccent(null) to go back to the default pink look.
 */
export function setAccent(cfg){
  const root=document.documentElement.style;
  const KEYS=['--accent','--accent-2','--accent-soft','--accent-ink','--accent-rgb','--accent-2-rgb','--accent-strong','--accent-mid','--accent-2-strong','--accent-paper'];
  if(!cfg){KEYS.forEach(k=>root.removeProperty(k));return null;}
  try{
    const petal=hexToRgb(cfg.petal),light=hexToRgb(cfg.light)||petal,deep=hexToRgb(cfg.deep)||petal,center=hexToRgb(cfg.center);
    if(!petal)return null;
    let [h,s]=rgbToHsl(petal);const [hd,sd]=rgbToHsl(deep);
    // White/cream flowers have no real hue: borrow warmth from the flower's centre, softly.
    if(s<.3||rgbToHsl(petal)[2]>.9&&s<.5){const c=center?rgbToHsl(center):[335,.6,.6];h=c[0];s=.5;}
    s=clamp(s,.42,.85);
    // Second colour: the deep tone, nudged 35° along the wheel (pinks→violet, yellows→coral, blues→teal-ish).
    let h2=(s<.5&&sd<.3)?h-28:hd-28;const s2=clamp(Math.max(sd,s*.85),.38,.8);
    const accent=fit([h,s,.7],DARK_BG,6.5,+1);
    const accent2=fit([h2,s2,.66],DARK_BG,5,+1);
    const strong=fit([h,clamp(s*.75,.35,.7),.52],WHITE,4.5,-1);
    const mid=fit([(h+h2)/2+(Math.abs(h-h2)>180?180:0),clamp(s*.6,.3,.6),.45],WHITE,4.8,-1);
    const strong2=fit([h2,clamp(s2*.7,.3,.6),.45],WHITE,5,-1);
    const paper=fit([h,clamp(s*.8,.4,.75),.42],PAPER,4.6,-1);
    const ink=fit([h,clamp(s*.6,.25,.55),.2],hslToRgb([h,s,.78]),7,-1);
    const set={'--accent':rgbToHex(accent),'--accent-2':rgbToHex(accent2),'--accent-soft':`rgba(${accent.map(Math.round).join(',')},.16)`,
      '--accent-ink':rgbToHex(ink),'--accent-rgb':accent.map(Math.round).join(','),'--accent-2-rgb':accent2.map(Math.round).join(','),
      '--accent-strong':rgbToHex(strong),'--accent-mid':rgbToHex(mid),'--accent-2-strong':rgbToHex(strong2),'--accent-paper':rgbToHex(paper)};
    Object.entries(set).forEach(([k,v])=>root.setProperty(k,v));
    try{const m=document.querySelector('meta[name="theme-color"]');if(m&&!m.dataset.uiKeep)m.content='#0b080d';}catch{}
    return set;
  }catch(err){console.warn('[ui] setAccent',err);return null;}
}

// ───────────── ZWNJ hygiene ─────────────
// A ZWNJ that isn't between two Persian letters (e.g. before "!" or a space) can render as a visible gap.
const FA=/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
export function fixText(str){
  if(typeof str!=='string'||!str.includes('\u200c'))return str;
  let out='';for(let i=0;i<str.length;i++){const c=str[i];if(c==='\u200c'&&!(FA.test(str[i-1]||'')&&FA.test(str[i+1]||'')))continue;out+=c;}
  return out;
}
export function fixZwnj(root){
  try{if(!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
    while((n=w.nextNode())){if(n.data.includes('\u200c')){const t=fixText(n.data);if(t!==n.data)n.data=t;}}}catch{}
}

// ───────────── Liquid-glass press: springy squash + finger highlight ─────────────
const PRESS_SEL='.icon-button,.letter-button,.chip-button,.mini-chip,.macro-exit,.water-button,.share-tile,.opt,.ad-btn,.g-cell,.reward-action,.intro-open,.ui-glass,.ui-btn,.brand-mark';
let pressed=null;
function setSpot(el,e){const r=el.getBoundingClientRect();if(!r.width)return;
  el.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');el.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');}
function release(){if(!pressed)return;const el=pressed;pressed=null;el.classList.remove('ui-press');}
document.addEventListener('pointerdown',e=>{
  lastDown={el:e.target,x:e.clientX,y:e.clientY,t:performance.now()};
  const el=e.target&&e.target.closest&&e.target.closest(PRESS_SEL);if(!el||el.disabled)return;
  release();pressed=el;setSpot(el,e);el.classList.add('ui-press');
},{capture:true,passive:true});
window.addEventListener('pointermove',e=>{if(pressed)setSpot(pressed,e);},{passive:true});
['pointerup','pointercancel','blur'].forEach(t=>window.addEventListener(t,release,{passive:true}));
document.addEventListener('pointerleave',release,{passive:true});

// ───────────── State morphs: a small squash-pop when controls change state ─────────────
function pop(el){if(!el||reduceMotion())return;el.classList.remove('ui-pop');void el.offsetWidth;el.classList.add('ui-pop');
  el.addEventListener('animationend',()=>el.classList.remove('ui-pop'),{once:true});}
function watchState(el,classes){
  if(!el)return;let prev=classes.map(c=>el.classList.contains(c)).join();
  new MutationObserver(()=>{const now=classes.map(c=>el.classList.contains(c)).join();if(now!==prev){prev=now;pop(el);}}).observe(el,{attributes:true,attributeFilter:['class']});
}

// ───────────── Toast island: width/height morph between messages ─────────────
function setupIsland(){
  const el=document.getElementById('toast'),txt=document.getElementById('toast-text');if(!el||!txt)return;
  let lastW=0,lastH=0,busy=false;
  const measure=()=>{
    if(busy)return;busy=true;
    try{
      const t=fixText(txt.textContent);if(t!==txt.textContent)txt.textContent=t;
      const maxW=Math.min(innerWidth*.92,420);
      el.style.transition='none';const prevW=el.style.width,prevH=el.style.height;
      el.classList.remove('ui-tall');el.style.width='auto';el.style.height='';
      // natural one-line width = chrome (padding+icon+gap) + the full text width
      let w=Math.ceil(el.offsetWidth-txt.offsetWidth+txt.scrollWidth)+1,h=40,tall=false;
      if(w>maxW){tall=true;el.classList.add('ui-tall');el.style.width=maxW+'px';el.style.height='auto';w=maxW;h=Math.max(40,Math.ceil(el.scrollHeight));}
      el.style.width=lastW?lastW+'px':(prevW||w+'px');el.style.height=(lastH||40)+'px';
      void el.offsetWidth;el.style.transition='';
      el.style.width=w+'px';el.style.height=h+'px';el.classList.toggle('ui-tall',tall);
      lastW=w;lastH=h;
    }catch{el.style.width='';el.style.height='';}
    busy=false;
  };
  new MutationObserver(measure).observe(txt,{childList:true,characterData:true,subtree:true});
  addEventListener('resize',()=>{lastW=0;lastH=0;if(el.classList.contains('show'))measure();},{passive:true});
}

// ───────────── Shared-element transitions for modals (FLIP) ─────────────
let lastDown=null,manualTrigger=null,guard=false;
const modalState=new WeakMap();   // modal -> {open, trigger:{el,x,y}|null, anim}
const SPRING=(()=>{
  // A gentle spring as CSS linear() easing (fallback: overshooting cubic-bezier).
  try{const k=190,c=19,dt=1/240;let x=0,v=0,t=0;const pts=[0];
    while(t<1.5){const acc=-k*(x-1)-c*v;v+=acc*dt;x+=v*dt;t+=dt;pts.push(x);if(t>.25&&Math.abs(x-1)<.002&&Math.abs(v)<.03)break;}
    const n=40,arr=[];for(let i=0;i<=n;i++)arr.push(i===n?1:+pts[Math.round(i/n*(pts.length-1))].toFixed(3));
    const s=`linear(${arr.join(',')})`;if(CSS.supports('transition-timing-function',s))return {easing:s,dur:Math.round(clamp(t,.45,.85)*1000)};}catch{}
  return {easing:'cubic-bezier(.25,1.2,.4,1)',dur:560};
})();

function panelOf(modal){return modal.querySelector(':scope > [role=dialog]')||modal.querySelector(':scope > .ui-panel')||[...modal.children].find(c=>!c.classList.contains('modal-backdrop'));}
function visibleRect(el){
  if(!el||!el.isConnected)return null;
  if(el.closest&&el.closest('.modal:not(.open)'))return null;
  const r=el.getBoundingClientRect();if(r.width<4||r.height<4)return null;
  if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return null;
  return r;
}
function triggerRect(trig){
  if(!trig)return null;
  // Big targets (the 3D canvas, a whole sheet) → grow from the finger instead.
  const r=visibleRect(trig.el);
  if(r&&r.width*r.height<innerWidth*innerHeight*.25)return {rect:r,radius:parseFloat(getComputedStyle(trig.el).borderTopLeftRadius)||14};
  if(trig.x!=null)return {rect:new DOMRect(trig.x-22,trig.y-22,44,44),radius:22};
  return null;
}
function pickTrigger(modal){
  const now=performance.now();
  if(manualTrigger&&manualTrigger.modal===modal&&now-manualTrigger.t<1500){const m=manualTrigger;manualTrigger=null;return {el:m.el,x:null,y:null};}
  if(lastDown&&now-lastDown.t<1200&&!modal.contains(lastDown.el)){
    const el=lastDown.el.closest?lastDown.el.closest('button,[role=button],a,.g-cell,.share-tile,.opt,.brand-mark')||lastDown.el:lastDown.el;
    return {el,x:lastDown.x,y:lastDown.y};
  }
  return null;
}
function flip(modal,opening){
  const st=modalState.get(modal);const panel=panelOf(modal);
  if(!panel||typeof panel.animate!=='function'||reduceMotion())return false;
  const tr=triggerRect(st.trigger);if(!tr)return false;
  if(st.anim){const a=st.anim;st.anim=null;try{a.cancel();}catch{}}
  modal.classList.add('ui-flip');panel.classList.add('ui-flipping');
  // Measure the panel in its open state (on close, briefly put .open back; the observer ignores it).
  if(!opening){guard=true;modal.classList.add('open');}
  const R=panel.getBoundingClientRect();const cs=getComputedStyle(panel);const base=cs.transform;const endR=parseFloat(cs.borderTopLeftRadius)||0;
  if(!opening){modal.classList.remove('open');guard=false;}if(R.width<10||R.height<10){modal.classList.remove('ui-flip');panel.classList.remove('ui-flipping');return false;}
  const T=tr.rect;const baseT=base&&base!=='none'?' '+base:'';
  const s=clamp(Math.max(T.width/R.width,T.height/R.height),.06,1);
  const dx=(T.left+T.width/2)-(R.left+R.width/2),dy=(T.top+T.height/2)-(R.top+R.height/2);
  const ix=Math.max(0,(R.width-T.width/s)/2),iy=Math.max(0,(R.height-T.height/s)/2),rr=tr.radius/s;
  const isEnvelope=panel.classList.contains('envelope');
  const small={transform:`translate(${dx}px,${dy}px) scale(${s})${baseT}`,clipPath:`inset(${iy}px ${ix}px ${iy}px ${ix}px round ${rr}px)`,opacity:.55};
  const big={transform:`translate(0px,0px) scale(1)${baseT}`,clipPath:`inset(${isEnvelope?-140:0}px 0px 0px 0px round ${endR}px)`,opacity:1};
  const done=()=>{if(st.anim!==anim)return;st.anim=null;modal.classList.remove('ui-flip');panel.classList.remove('ui-flipping');};
  let anim;
  try{
    anim=opening
      ?panel.animate([small,big],{duration:SPRING.dur,easing:SPRING.easing})
      :panel.animate([{...big,clipPath:`inset(0px 0px 0px 0px round ${endR}px)`},small],{duration:300,easing:'cubic-bezier(.4,0,.7,.2)',fill:'forwards'});
  }catch(err){modal.classList.remove('ui-flip');panel.classList.remove('ui-flipping');return false;}
  st.anim=anim;
  if(opening)anim.finished.then(done,done);
  else anim.finished.then(()=>setTimeout(()=>{if(st.anim!==anim)return;done();try{anim.cancel();}catch{}},140),()=>{});
  return true;
}
function onModalClass(modal){
  if(guard)return;
  let st=modalState.get(modal);if(!st){st={open:modal.classList.contains('open'),trigger:null,anim:null};modalState.set(modal,st);return;}
  const open=modal.classList.contains('open');if(open===st.open)return;st.open=open;
  try{
    if(open){st.trigger=pickTrigger(modal);fixZwnj(modal);if(st.trigger&&!flip(modal,true)){modal.classList.remove('ui-flip');}}
    else{if(!st.trigger||!flip(modal,false)){modal.classList.remove('ui-flip');const p=panelOf(modal);p&&p.classList.remove('ui-flipping');}}
  }catch(err){console.warn('[ui] morph',err);modal.classList.remove('ui-flip');}
}
const modalObserver=new MutationObserver(recs=>{const seen=new Set();for(const r of recs){if(!seen.has(r.target)){seen.add(r.target);onModalClass(r.target);}}});
function watchModal(m){if(modalState.has(m))return;modalState.set(m,{open:m.classList.contains('open'),trigger:null,anim:null});modalObserver.observe(m,{attributes:true,attributeFilter:['class']});}
function scanModals(root=document){root.querySelectorAll&&root.querySelectorAll('.modal').forEach(watchModal);if(root.classList&&root.classList.contains('modal'))watchModal(root);}

/**
 * Open a modal so it grows out of `triggerEl` (and later shrinks back into it).
 * Works for any `.modal` with a `[role=dialog]` (or `.ui-panel`) child.
 */
export function morphOpen(triggerEl,modalId){
  const modal=typeof modalId==='string'?document.getElementById(modalId):modalId;if(!modal)return;
  watchModal(modal);
  manualTrigger={el:triggerEl,modal,t:performance.now()};
  if(!modal.classList.contains('open')){modal.classList.add('open');modal.setAttribute('aria-hidden','false');}
}

// ───────────── Add to Home Screen ─────────────
let deferredPrompt=null,wantAndroid=false;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if(wantAndroid){wantAndroid=false;showAndroid();}});
addEventListener('appinstalled',()=>{deferredPrompt=null;closeGuide();});
const ua=navigator.userAgent||'';
const isIOS=()=>/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=()=>/Android/i.test(ua);
const isStandalone=()=>navigator.standalone===true||(()=>{try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;}catch{return false;}})();
const snoozed=()=>{try{const t=Number(localStorage.getItem(A2HS_KEY)||0);return t&&Date.now()-t<A2HS_SNOOZE;}catch{return false;}};
const snooze=()=>{try{localStorage.setItem(A2HS_KEY,String(Date.now()));}catch{}};

const SHARE_SVG='<svg viewBox="0 0 24 24" aria-label="Share"><path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5v10h14V11h-1"/></svg>';
function guideEl(){
  let el=document.getElementById('ui-a2hs');if(el)return el;
  el=document.createElement('div');el.id='ui-a2hs';el.className='modal sheet-modal ui-a2';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<button class="modal-backdrop" data-ui-close="1" aria-label="بستن"></button>
  <article class="sheet" role="dialog" aria-modal="true" aria-labelledby="ui-a2-title">
    <div class="sheet-grip"></div>
    <span class="letter-kicker">${TEXTS.a2hsKicker}</span>
    <h2 id="ui-a2-title"></h2>
    <div class="ui-a2-stage" aria-hidden="true"><div class="ui-a2-phone"><div class="ui-a2-screen">
      <div class="ui-a2-island"></div>
      <div class="ui-a2-web"><i class="bq"></i><div class="ui-a2-bar"><i></i><i></i><span class="share">${SHARE_SVG}</span><i></i><i></i></div></div>
      <div class="ui-a2-sheet"><div class="row"></div><div class="row"></div><div class="row add"><b>+</b>Add to Home Screen</div><div class="row"></div><div class="row"></div></div>
      <div class="ui-a2-home">${'<i></i>'.repeat(6)}<i class="app"><img src="/icon-192.png" alt=""></i>${'<i></i>'.repeat(5)}</div>
      <div class="ui-a2-tap"></div>
    </div></div></div>
    <div class="ui-a2-body"></div>
    <div class="ui-a2-actions"></div>
  </article>`;
  document.body.appendChild(el);watchModal(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-ui-close]');if(b){snooze();closeGuide();}});
  return el;
}
let stepTimer=0;
function closeGuide(){const el=document.getElementById('ui-a2hs');if(!el)return;clearInterval(stepTimer);el.classList.remove('open');el.setAttribute('aria-hidden','true');}
function openGuide(el){
  // Restart the CSS loop so it begins at the Share tap.
  el.querySelectorAll('.ui-a2-phone *').forEach(n=>{n.style.animation='none';});void el.offsetWidth;el.querySelectorAll('.ui-a2-phone *').forEach(n=>{n.style.animation='';});
  el.classList.add('open');el.setAttribute('aria-hidden','false');
}
function showIOS(){
  const el=guideEl();el.classList.remove('ui-a2-android');
  el.querySelector('h2').textContent=TEXTS.a2hsTitle;
  el.querySelector('.ui-a2-body').innerHTML=`<ol class="ui-a2-steps">${TEXTS.a2hsSteps.map((s,i)=>`<li><i class="n">${(i+1).toLocaleString('fa-IR')}</i><span>${s.replace('{share}',SHARE_SVG)}</span></li>`).join('')}</ol>
    <p class="ui-a2-why">🔔 ${TEXTS.a2hsWhy}</p>`;
  el.querySelector('.ui-a2-actions').innerHTML=`<button class="ui-btn main" type="button" data-ui-close="1">${TEXTS.a2hsOk}</button><button class="ui-btn ghost" type="button" data-ui-close="1">${TEXTS.a2hsLater}</button>`;
  // Highlight the step that the phone mock is showing (the loop is 7s: share → add → home).
  const lis=[...el.querySelectorAll('.ui-a2-steps li')];let t0=performance.now();
  const tick=()=>{const p=((performance.now()-t0)%7000)/7000;const k=p<.3?0:p<.6?1:2;lis.forEach((li,i)=>li.classList.toggle('on',i===k));};
  clearInterval(stepTimer);if(!reduceMotion()){tick();stepTimer=setInterval(tick,250);}
  openGuide(el);
}
function showAndroid(){
  const el=guideEl();el.classList.add('ui-a2-android');
  el.querySelector('h2').textContent=TEXTS.androidTitle;
  el.querySelector('.ui-a2-body').innerHTML=`<p>${TEXTS.androidSub}</p>${deferredPrompt?'':`<p class="ui-a2-why">${TEXTS.androidManual}</p>`}<p class="ui-a2-why">🔔 ${TEXTS.a2hsWhy}</p>`;
  el.querySelector('.ui-a2-actions').innerHTML=deferredPrompt
    ?`<button class="ui-btn main" type="button" data-ui-install="1">${TEXTS.androidInstall}</button><button class="ui-btn ghost" type="button" data-ui-close="1">${TEXTS.a2hsLater}</button>`
    :`<button class="ui-btn main" type="button" data-ui-close="1">${TEXTS.a2hsOk}</button>`;
  const b=el.querySelector('[data-ui-install]');
  if(b)b.addEventListener('click',async()=>{const p=deferredPrompt;if(!p)return closeGuide();deferredPrompt=null;
    try{await p.prompt();const r=await p.userChoice;if(r&&r.outcome!=='accepted')snooze();}catch{}closeGuide();});
  openGuide(el);
}
/** Show the install guide if it makes sense: iOS not standalone, or Android with an install prompt. Returns true if shown. */
export function maybeShowInstallGuide(){
  try{
    if(isStandalone()||snoozed())return false;
    if(isIOS()){showIOS();return true;}
    if(deferredPrompt){showAndroid();return true;}
    if(isAndroid())wantAndroid=true;   // show as soon as Chrome offers the prompt
  }catch(err){console.warn('[ui] a2hs',err);}
  return false;
}
/** Force the guide (e.g. from the bell button when push needs an install). */
export function showInstallGuide(){
  try{if(!isIOS()&&(deferredPrompt||isAndroid()))showAndroid();else showIOS();}catch(err){console.warn('[ui] a2hs',err);}
}


// ───────────── "دنیای نسا": one menu sheet for everything that doesn't fit the topbar ─────────────
const tiles=new Map();   // id -> tile spec
let worldEl=null,worldOpen=false;
const callOr=(v,d)=>{try{return typeof v==='function'?v():v===undefined?d:v;}catch{return d;}};
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clickId=id=>()=>{const b=document.getElementById(id);b&&b.click();};
/**
 * Add (or replace, same id) a tile in the "دنیای نسا" menu.
 * @param {{id:string, group:string, icon:string, label:string, onClick:Function,
 *          visible?:boolean|(()=>boolean), badge?:string|number|boolean|(()=>any), order?:number}} t
 *   group: one of 'باغ من' | 'یادگاری‌ها' | 'بازی و جادو' | 'من و تو' (unknown groups go last).
 *   icon: an emoji, or an <svg> string. badge: truthy shows a dot, a number/short text shows a pill.
 * @returns {{update(patch?):void, remove():void}}
 */
export function registerTile(t){
  if(!t||!t.id)return {update(){},remove(){}};
  const prev=tiles.get(t.id);
  tiles.set(t.id,{order:prev?prev.order:tiles.size,...(prev||{}),...t});
  renderWorld();
  return {update(patch){if(patch)tiles.set(t.id,{...tiles.get(t.id),...patch});renderWorld();},remove(){tiles.delete(t.id);renderWorld();}};
}
/** Re-evaluate visible()/badge() of every tile (call after state changes). */
export function refreshTiles(){renderWorld();}
export function openWorld(trigger){const el=buildWorld();renderWorld();if(trigger)morphOpen(trigger,el);else{el.classList.add('open');el.setAttribute('aria-hidden','false');}}
export function closeWorld(){if(!worldEl)return;worldEl.classList.remove('open');worldEl.setAttribute('aria-hidden','true');}
function buildWorld(){
  if(worldEl)return worldEl;
  const el=document.createElement('div');el.id='ui-world';el.className='modal sheet-modal ui-world';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<button class="modal-backdrop" data-ui-wclose="1" aria-label="${WORLD.close}"></button>
  <article class="sheet ui-w-sheet" role="dialog" aria-modal="true" aria-labelledby="ui-w-title">
    <div class="sheet-grip"></div>
    <header class="ui-w-head"><span class="letter-kicker">${WORLD.kicker}</span><h2 id="ui-w-title">${WORLD.title}</h2><p class="ui-w-sub">${WORLD.sub}</p></header>
    <div class="ui-w-groups"></div>
    <section class="ui-w-quick"><h3>${WORLD.quick}</h3><div class="ui-w-qrow"></div></section>
    <button class="chip-button dark wide" type="button" data-ui-wclose="1">${WORLD.close}</button>
  </article>`;
  document.body.appendChild(el);watchModal(el);worldEl=el;
  el.addEventListener('click',e=>{
    if(e.target.closest('[data-ui-wclose]')){closeWorld();return;}
    const b=e.target.closest('[data-tile]');if(!b)return;
    const t=tiles.get(b.dataset.tile);if(!t)return;
    closeWorld();
    // let the menu start closing, then open the next thing (its own sheet morphs from here)
    setTimeout(()=>{try{t.onClick&&t.onClick(b);}catch(err){console.warn('[ui] tile',t.id,err);}},140);
  });
  // Quick toggles: the real #sound-button / #push-button move here, so app.js keeps driving them.
  const q=el.querySelector('.ui-w-qrow');
  const mk=(btn,label)=>{if(!btn)return;const w=document.createElement('label');w.className='ui-w-toggle';w.appendChild(btn);const s=document.createElement('span');s.textContent=label;w.appendChild(s);
    w.addEventListener('click',e=>{if(e.target!==btn&&!btn.contains(e.target)){e.preventDefault();btn.click();}});q.appendChild(w);};
  mk(document.getElementById('sound-button'),WORLD.sound);
  mk(document.getElementById('push-button'),WORLD.reminder);
  if(!isStandalone()){const b=document.createElement('button');b.type='button';b.className='icon-button';b.id='ui-install-button';b.setAttribute('aria-label',WORLD.install);
    b.innerHTML='<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 8v7M9 12l3 3 3-3"/></svg>';
    b.addEventListener('click',()=>{closeWorld();setTimeout(showInstallGuide,160);});mk(b,WORLD.install);}
  return el;
}
function renderWorld(){
  const dot=document.getElementById('world-button');
  const list=[...tiles.values()].filter(t=>callOr(t.visible,true));
  if(dot)dot.classList.toggle('ui-has-badge',list.some(t=>callOr(t.badge,false)));
  if(!worldEl)return;
  const order=[...WORLD.groups];list.forEach(t=>{if(!order.includes(t.group))order.push(t.group||'');});
  const html=order.map(g=>{const items=list.filter(t=>(t.group||'')===g).sort((a,b)=>a.order-b.order);if(!items.length)return'';
    return `<section class="ui-w-group"><h3>${esc(g)}</h3><div class="ui-w-grid">${items.map(t=>{const bd=callOr(t.badge,false);
      const icon=/^\s*<svg/i.test(t.icon||'')?t.icon:`<span class="ui-w-emoji">${esc(t.icon||'✿')}</span>`;
      return `<button type="button" class="ui-w-tile" data-tile="${esc(t.id)}"><span class="ui-w-ic">${icon}${bd?`<b class="ui-w-badge${bd===true?' dot':''}">${bd===true?'':esc(bd)}</b>`:''}</span><span class="ui-w-label">${esc(t.label)}</span></button>`;}).join('')}</div></section>`;}).join('');
  worldEl.querySelector('.ui-w-groups').innerHTML=html;
}
function setupWorld(){
  const g=WORLD.groups;
  registerTile({id:'garden',group:g[0],icon:'🌱',label:WORLD.garden,onClick:clickId('garden-button')});
  registerTile({id:'style',group:g[0],icon:'🎨',label:WORLD.style,onClick:clickId('style-button')});
  registerTile({id:'flower-info',group:g[0],icon:'🌸',label:WORLD.info,onClick:clickId('flower-info-button')});
  registerTile({id:'badges',group:g[0],icon:'✦',label:WORLD.badges,onClick:clickId('badge-button')});
  registerTile({id:'share',group:g[1],icon:'📸',label:WORLD.share,onClick:clickId('snap-button')});
  registerTile({id:'album',group:g[1],icon:'📖',label:WORLD.album,onClick:clickId('open-album')});
  registerTile({id:'letter',group:g[1],icon:'💌',label:WORLD.letter,onClick:clickId('letter-button'),badge:()=>{const b=document.getElementById('letter-button');return b&&!b.classList.contains('read');}});
  const wb=document.getElementById('world-button');
  if(wb)wb.addEventListener('click',()=>openWorld(wb));
  buildWorld();renderWorld();
  document.documentElement.classList.add('ui-ready');
}

// ───────────── layout: keep the floating bits (heart, stage rail, chips) out of each other's way ─────────────
function setupLayout(){
  const root=document.documentElement.style,dock=document.querySelector('.dock'),stage=document.querySelector('.stage');
  const measure=()=>{try{
    if(dock){const r=dock.getBoundingClientRect();root.setProperty('--ui-dock-top',Math.max(0,Math.round(innerHeight-r.top))+'px');}
    if(stage){const r=stage.getBoundingClientRect();root.setProperty('--ui-stage-h',Math.round(r.height)+'px');document.documentElement.classList.toggle('ui-short',r.height<330);}
  }catch{}};
  measure();addEventListener('resize',measure,{passive:true});addEventListener('orientationchange',()=>setTimeout(measure,300));
  if(window.ResizeObserver){const ro=new ResizeObserver(measure);dock&&ro.observe(dock);stage&&ro.observe(stage);}
  // chips line: centred when it fits, scrolls sideways when it doesn't
  const chips=document.querySelector('.chips-line');
  if(chips){const upd=()=>{chips.classList.toggle('ui-scroll',chips.scrollWidth>chips.clientWidth+2);};
    new MutationObserver(()=>requestAnimationFrame(upd)).observe(chips,{childList:true,subtree:true,attributes:true,characterData:true});
    addEventListener('resize',upd,{passive:true});upd();}
}

// ───────────── boot ─────────────
function boot(){
  try{
    scanModals();
    new MutationObserver(recs=>{for(const r of recs)r.addedNodes.forEach(n=>{if(n.nodeType===1)scanModals(n);});}).observe(document.body,{childList:true});
    setupIsland();
    try{setupWorld();}catch(err){console.warn('[ui] world',err);}
    try{setupLayout();}catch(err){console.warn('[ui] layout',err);}
    watchState(document.getElementById('water-button'),['is-done']);
    document.querySelectorAll('.icon-button').forEach(b=>watchState(b,['on','muted']));
    watchState(document.getElementById('letter-button'),['read']);
    fixZwnj(document.querySelector('.app-shell'));
  }catch(err){console.warn('[ui] boot',err);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
