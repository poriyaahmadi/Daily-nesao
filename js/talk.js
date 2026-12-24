// Nesa talks: a speech bubble over the 3D Nesa's head, plus a small memory of your visits.
import * as THREE from 'three';
import {pickLine} from './lines.js';

const VISITS_KEY='daily-nesa-visits';
const DAY=86400000;
const pad=n=>String(n).padStart(2,'0');
const keyOf=ts=>{const d=new Date(ts);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
const dayIndex=ts=>{const d=new Date(ts);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY);};

function readVisits(){try{const v=JSON.parse(localStorage.getItem(VISITS_KEY)||'[]');return Array.isArray(v)?v.filter(Number.isFinite):[];}catch{return[];}}

/** Records a visit now. Returns {daysAway, streak, visitsToday, firstEver, lastVisit}. */
export function recordVisit(now=Date.now()){
  const list=readVisits().sort((a,b)=>a-b);
  const prev=list.length?list[list.length-1]:null;
  list.push(now);
  // Keep at most 3 stamps per day (first ones), then the last 60, so the streak survives busy days.
  const perDay={},kept=[];
  for(const ts of list){const k=keyOf(ts);perDay[k]=(perDay[k]||0)+1;if(perDay[k]<=3||ts===now)kept.push(ts);}
  const trimmed=kept.slice(-60);
  try{localStorage.setItem(VISITS_KEY,JSON.stringify(trimmed));}catch{}
  const today=dayIndex(now);
  const days=new Set(trimmed.map(dayIndex));
  let streak=0;while(days.has(today-streak))streak++;
  return{
    daysAway:prev==null?0:Math.max(0,today-dayIndex(prev)),
    streak,
    visitsToday:trimmed.filter(ts=>dayIndex(ts)===today).length,
    firstEver:prev==null,
    lastVisit:prev,
  };
}

let cssAdded=false;
function addCss(){if(cssAdded)return;cssAdded=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/talk.css',import.meta.url).href;document.head.appendChild(l);}

// Grapheme split so emoji (and ZWJ sequences) type in as one step.
const seg=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('fa',{granularity:'grapheme'}):null;
const graphemes=s=>seg?Array.from(seg.segment(s),x=>x.segment):Array.from(s);

/**
 * Speech bubble over Nesa's head.
 * createTalk(stage,{headY}) → {say(text,{ms,mood,force}), react(kind,ctx), update(), hide(), mute(bool), dispose(), el}
 */
export function createTalk(stage,{headY=1.24,minGap=8000,rnd=Math.random}={}){
  addCss();
  const wrap=document.createElement('div');wrap.className='tk-wrap';wrap.setAttribute('aria-live','polite');
  wrap.innerHTML='<div class="tk-bubble"><span class="tk-ghost"></span><span class="tk-text"></span><i class="tk-tail"></i></div>';
  document.body.appendChild(wrap);
  const bubble=wrap.firstChild,ghost=bubble.children[0],textEl=bubble.children[1];
  bubble.addEventListener('click',()=>hide());

  const v=new THREE.Vector3();
  let rect=stage.renderer.domElement.getBoundingClientRect();
  let bw=0,bh=0,showing=false,muted=false,typeTimer=0,hideTimer=0,followTimer=0,lastSaid=-1e9,off=false;
  const onResize=()=>{rect=stage.renderer.domElement.getBoundingClientRect();if(showing)measure();};
  window.addEventListener('resize',onResize);

  function measure(){bw=bubble.offsetWidth;bh=bubble.offsetHeight;}
  function place(){
    stage.nesa.root.getWorldPosition(v);v.y+=headY*(stage.nesa.root.scale.y/.88);
    v.project(stage.camera);
    const behind=v.z>1;
    const x=rect.left+(v.x*.5+.5)*rect.width,y=rect.top+(-v.y*.5+.5)*rect.height;
    const isOff=behind||x<rect.left-10||x>rect.right+10||y<rect.top+20||y>rect.bottom;
    if(isOff!==off){off=isOff;wrap.classList.toggle('tk-off',off);}
    if(off)return;
    const vw=window.innerWidth,m=10;
    let left=x-bw/2;left=Math.max(m,Math.min(vw-m-bw,left));
    const top=Math.max(m,y-bh-14);
    const tx=Math.max(18,Math.min(bw-18,x-left));
    wrap.style.transform=`translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0)`;
    bubble.style.setProperty('--tx',tx.toFixed(1)+'px');
  }
  const ext=stage.addExtension({name:'talk',after(){if(showing)place();}});

  function hide(){
    clearTimeout(typeTimer);clearTimeout(hideTimer);
    if(!showing)return;showing=false;
    wrap.classList.remove('tk-in');wrap.classList.add('tk-out');
  }

  /** Shows `text` in the bubble (replacing any current one). ms: how long it stays (auto from length). */
  function say(text,{ms,mood}={}){
    if(!text||muted)return false;
    clearTimeout(typeTimer);clearTimeout(hideTimer);
    lastSaid=performance.now();
    const g=graphemes(String(text));
    ghost.textContent=text;textEl.textContent='';
    bubble.dataset.mood=mood||'';
    wrap.classList.remove('tk-out','tk-in','tk-off');off=false;
    // Restart the pop animation.
    void wrap.offsetWidth;measure();place();wrap.classList.add('tk-in');showing=true;
    let i=0;const step=()=>{i++;textEl.textContent=g.slice(0,i).join('');if(i<g.length)typeTimer=setTimeout(step,/[\s،.!؟?…]/.test(g[i-1])?70:38);};
    typeTimer=setTimeout(step,180);
    const stay=ms??Math.min(7000,2600+g.length*55);
    hideTimer=setTimeout(hide,stay+g.length*38);
    return true;
  }

  // ── the brain ──
  const taps=[];
  const hourOf=ctx=>ctx.hour??new Date().getHours();
  const isLate=h=>h>=0&&h<4;
  const greetKey=h=>h>=5&&h<11?'greet.morning':h>=11&&h<16?'greet.noon':h>=16&&h<20?'greet.evening':'greet.night';
  function weatherKey(w,h=new Date().getHours()){
    if(!w)return null;
    if((w.snow||0)>.05)return'weather.snow';
    if((w.rain||0)>.05)return'weather.rain';
    if(w.temp!=null&&w.temp<=6)return'weather.cold';
    if(h>=8&&h<17&&(w.cloud??0)<.4&&(w.temp==null||w.temp>=14))return'weather.sun';
    return null;
  }
  const line=(key,ctx)=>key&&pickLine(key,rnd,{days:Math.max(1,(ctx.visit?.daysAway||1)-1),temp:ctx.weather?.temp!=null?Math.round(ctx.weather.temp):null});

  /**
   * kind: 'open'|'tap'|'watered'|'bloomed'|'thirsty'|'weather'|'mood'
   * ctx: {hour, weather:{rain,snow,temp,label,cloud}, visit, care:{water,completed}, event, golden, mood, force}
   * Returns the line said ('' if nothing).
   */
  function react(kind,ctx={}){
    const h=hourOf(ctx),care=ctx.care||{},visit=ctx.visit||{};
    let key=null,force=!!ctx.force,mood=null,follow=null;
    if(kind==='open'){
      clearTimeout(followTimer);
      const wk=weatherKey(ctx.weather,h);
      const missed=Math.max(0,(visit.daysAway||0)-1); // daysAway 1 = came yesterday, 2 = skipped one day
      const thirsty=!care.completed&&!(care.water>0)&&h>=11;
      if(ctx.event==='birthday')key='birthday';
      else if(isLate(h))key='late';
      else if(ctx.event==='yalda'||ctx.event==='nowruz')key=ctx.event;
      else if(missed>=2)key='back.many';
      else if(missed===1)key='back.one';
      else if(visit.visitsToday<=1&&[14,7,3].includes(visit.streak))key='streak.'+visit.streak;
      else if(ctx.golden&&!care.completed)key='golden';
      else key=greetKey(h);
      force=true;
      // A second, quieter line a little later: weather, then thirst, then the golden flower.
      if(key!=='late'&&key!=='birthday'){
        follow=[wk,thirsty&&'flower.thirsty',ctx.golden&&!care.completed&&key!=='golden'&&'golden'].find(Boolean)||null;
        if(follow)followTimer=setTimeout(()=>{if(!showing&&!muted)say(line(follow,ctx));},minGap+1500);
      }
    }else if(kind==='tap'){
      const now=performance.now();taps.push(now);while(taps.length&&now-taps[0]>5000)taps.shift();
      key=taps.length>=4?'tap.many':isLate(h)&&taps.length===1?'late':'tap.once';
      // Now and then she answers a tap with something about today instead.
      if(key==='tap.once'&&rnd()<.25){const alt=[weatherKey(ctx.weather,h),!care.completed&&!(care.water>0)&&'flower.thirsty',ctx.golden&&!care.completed&&'golden'].filter(Boolean);if(alt.length)key=alt[Math.floor(rnd()*alt.length)];}
      force=true;
    }else if(kind==='watered'){key=care.completed?'flower.bloomed':'flower.watered';force=true;}
    else if(kind==='bloomed'){key='flower.bloomed';force=true;}
    else if(kind==='thirsty'){key='flower.thirsty';}
    else if(kind==='weather'){key=weatherKey(ctx.weather,h);}
    else if(kind==='mood'){key=ctx.mood?'mood.'+ctx.mood:null;mood=ctx.mood;force=true;}
    if(!key)return'';
    if(!force&&performance.now()-lastSaid<minGap)return'';
    if(kind!=='open')clearTimeout(followTimer);
    const text=line(key,ctx);
    say(text,{mood});
    return text;
  }

  return{
    el:wrap,say,react,hide,
    /** Re-reads the canvas rect and repositions (call after layout changes). */
    update(){onResize();if(showing)place();},
    /** Mute while a modal or the finale covers the scene. */
    mute(b=true){muted=!!b;if(muted){hide();clearTimeout(followTimer);}},
    get showing(){return showing;},
    dispose(){hide();clearTimeout(followTimer);window.removeEventListener('resize',onResize);ext.after=null;wrap.remove();},
  };
}
