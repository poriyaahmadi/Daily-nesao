// Seasons: every 30-day cycle is a new "garden". Pure data plus a short title-card intro.
import {SEASONS,SEASON_TEXT} from './texts-keepsake.js';
import {keepsakeCSS} from './record.js';

// Visual data per season (texts live in texts-keepsake.js). wrapPalette uses ids from bouquet.js WRAP_STYLES;
// outfitExtras are keys stage.setOutfit understands; look uses ids from character.js LOOKS.
const LOOK=[
  {accent:'#f1c6d8',accent2:'#2a1b2c',wrapPalette:['auto','blush','kraft','lace'],outfitExtras:{},look:null,sky:{stars:1}},
  {accent:'#b9b4ff',accent2:'#1c1a3d',wrapPalette:['noir','sky','lilac'],outfitExtras:{},look:{dress:'sky'},sky:{stars:1.8}},
  {accent:'#9fd6bf',accent2:'#16282a',wrapPalette:['sky','vase','lace'],outfitExtras:{boots:true},look:{dress:'mint'},sky:{stars:1}},
  {accent:'#ffd2a1',accent2:'#2e1d1a',wrapPalette:['blush','lace','kraft'],outfitExtras:{crown:true},look:{dress:'cream'},sky:{stars:1.2}},
];
const ORD=['اول','دوم','سوم','چهارم','پنجم','ششم','هفتم','هشتم','نهم','دهم','یازدهم','دوازدهم'];
const ordinal=n=>ORD[n-1]||`${Number(n).toLocaleString('fa-IR')}م`;

// Small hue shift for repeated seasons so season 5 isn't a copy of season 1.
function shiftHue(hex,deg){
  const n=parseInt(hex.slice(1),16);let r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6;}
  h=(h+deg/360+1)%1;
  const f=(p,q,t)=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};
  const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;
  return'#'+[f(p,q,h+1/3),f(p,q,h),f(p,q,h-1/3)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}

/**
 * Season data for a cycle (0-based, from app state.cycle).
 * → {n, cycle, title, tagline, sub, accent, accent2, wrapPalette, outfitExtras, look, sky, intro:{title,sub}, letterPrefix}
 */
export function seasonFor(cycle=0){
  cycle=Math.max(0,cycle|0);const n=cycle+1,i=cycle%SEASONS.length,round=Math.floor(cycle/SEASONS.length);
  const T=SEASONS[i],V=LOOK[i%LOOK.length];
  let title=T.title;
  if(round>0){const part=T.title.includes(':')?T.title.split(':').slice(1).join(':').trim():'';title=`باغ ${ordinal(n)}`+(part?`: ${part}`:'');}
  const accent=round?shiftHue(V.accent,round*24):V.accent;
  // Rotate the wrap palette each round so repeats feel fresh.
  const wp=V.wrapPalette.slice(round%V.wrapPalette.length).concat(V.wrapPalette.slice(0,round%V.wrapPalette.length));
  return{n,cycle,title,tagline:T.tagline,sub:T.sub,accent,accent2:V.accent2,wrapPalette:wp,outfitExtras:{...V.outfitExtras},
    look:V.look?{...V.look}:null,sky:{...V.sky},intro:{title,sub:T.sub},
    letterPrefix:round?`فصل ${ordinal(n)} ${(T.letterPrefix.trim().split(/\s+/).pop())||'🌷'} `:T.letterPrefix};
}

/** Wrap id for a given day (1..30) of a season. */
export function seasonWrap(season,day){return season.wrapPalette[(Math.max(1,day)-1)%season.wrapPalette.length];}

const SEEN_KEY='daily-nesa-season-seen';
/** True when this cycle's intro hasn't been shown yet (never for the very first season). */
export function shouldShowSeasonIntro(cycle){
  if(!cycle)return false;let seen=-1;try{seen=Number(localStorage.getItem(SEEN_KEY)??-1);}catch{}
  return seen<cycle;
}
export function markSeasonIntroSeen(cycle){try{localStorage.setItem(SEEN_KEY,String(cycle));}catch{}}

/**
 * Full-screen "new season" title card. `n` is the season number (1-based).
 * Resolves after it fades out (tap to skip after a moment, or it closes itself).
 */
export function seasonIntro(n=2,{hold=6500}={}){
  keepsakeCSS();
  const S=seasonFor(n-1);
  const el=document.createElement('div');el.className='ks-season';el.setAttribute('role','dialog');
  el.style.setProperty('--ks-a',S.accent);el.style.setProperty('--ks-a2',S.accent2);
  const stars=Array.from({length:26},(_,i)=>`<i style="left:${(i*37%100)}%;top:${(i*61%90)+5}%;animation-delay:${(i*.37%3.2).toFixed(2)}s"></i>`).join('');
  el.innerHTML=`<div class="ks-stars">${stars}</div><div class="ks-box">
    <div class="ks-n">${SEASON_TEXT.seasonWord(S.n)}</div>
    <h2 class="ks-t">${S.intro.title}</h2><div class="ks-line"></div>
    <p class="ks-s">${S.intro.sub}</p>
    <div class="ks-sprout">${SEASON_TEXT.carried}</div></div>
    <div class="ks-tap">${SEASON_TEXT.tapToStart}</div>`;
  document.body.appendChild(el);
  return new Promise(res=>{
    let done=false;const t0=performance.now();
    const close=()=>{if(done)return;done=true;clearTimeout(timer);el.classList.add('out');el.classList.remove('show');setTimeout(()=>{el.remove();res(S);},900);};
    el.addEventListener('click',()=>{if(performance.now()-t0>1200)close();});
    const timer=setTimeout(close,hold);
    void el.offsetWidth;el.classList.add('show');
  });
}
