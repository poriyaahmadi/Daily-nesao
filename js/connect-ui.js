// DOM for the live link on Nesa's side: drop cards with ink handwriting, heart button + menu, beating heart,
// reply / mood / archive sheets, the two-cities chip with its map, and the meeting chip. All classes use ".cn-".
import {fetchWeather} from './sky.js';
import {CITY} from './texts.js';

// ─── Texts (edit freely). {name} is the giver's display name (default "من") ───
export const UI_TEXT={
  from:name=>name==='من'?'از طرف من':`از طرف ${name}`,
  reply:'جواب بده',
  close:'بستن ♡',
  seeFlower:'ببینش 🌸',
  flowerFor:'یه گل اضافه، فقط برای تو',
  heartAria:'دلم برات تنگ شده',
  holdHint:'نگهش دار تا دلتنگیت برسه 💗',
  menuMessage:name=>`یه پیام برای ${name}`,
  menuMood:'حال امروزم',
  menuArchive:'پیام‌های رسیده',
  menuMap:'کرج و استانبول',
  replyTitle:name=>`یه پیام برای ${name}`,
  replyPlaceholder:'هر چی دلت می‌خواد بنویس…',
  replySend:'بفرست 🕊️',
  moodTitle:'امروز حالت چطوره؟',
  moodSub:'فقط برای من می‌ره ♡',
  moodLater:'بعداً',
  archiveTitle:'پیام‌هایی که از راه رسیدن',
  archiveEmpty:'هنوز چیزی نرسیده، ولی می‌رسه 🕊️',
  karaj:'کرج',istanbul:'استانبول',
  mapTitle:'از کرج تا استانبول',
  mapDistance:km=>`${km} کیلومتر فاصله، ولی یه دل`,
  timeDiff:m=>m===0?'ساعت‌هامون یکیه':`ساعت کرج ${dur(Math.abs(m))} ${m>0?'جلوتره':'عقب‌تره'}`,
  pairTitle:name=>name==='من'?'وصل شو به من':`وصل شو به ${name}`,
  pairSub:'کد ۸ حرفی‌ای که برات فرستادم رو اینجا بنویس. فقط یه بار لازمه 🤍',
  pairGo:'وصل شو',
  pairEntry:'یه کد اتصال داری؟',
  meet:d=>d===0?'امروز می‌بینمت 🤍':d===1?'فردا می‌بینمت 🤍':`${fa(d)} روز تا دیدنت 🤍`,
};
export const MOODS={happy:['😊','خوشحال'],calm:['😌','آروم'],tired:['😴','خسته'],missing:['🥺','دلتنگ'],upset:['😣','کلافه']};
const KARAJ={lat:35.8400,lon:50.9391,tz:'Asia/Tehran'},IST={lat:CITY.lat,lon:CITY.lon,tz:'Europe/Istanbul'};

const fa=n=>Number(n).toLocaleString('fa-IR');
function dur(m){const h=Math.floor(m/60),r=m%60;if(!h)return r===30?'نیم ساعت':`${fa(r)} دقیقه`;return r===30?`${fa(h)} ساعت و نیم`:r?`${fa(h)} ساعت و ${fa(r)} دقیقه`:`${fa(h)} ساعت`;}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let cfg={toast:null,pairEntry:null};
export function setup(o={}){cfg={...cfg,...o};ensureCss();}
function ensureCss(){
  if(document.getElementById('cn-css'))return;
  const l=document.createElement('link');l.id='cn-css';l.rel='stylesheet';l.href=new URL('../css/connect.css',import.meta.url).href;document.head.appendChild(l);
}

// ─── Toast (uses the app's when given) ───
export function toast(text,icon='✿',ms=2800){
  if(cfg.toast){try{cfg.toast(text,icon,ms);return;}catch{}}
  ensureCss();
  let el=document.getElementById('cn-toast');
  if(!el){el=document.createElement('div');el.id='cn-toast';el.className='cn-toast';document.body.appendChild(el);}
  el.innerHTML=`<i>${esc(icon)}</i><span>${esc(text)}</span>`;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),ms);
}

// ─── Overlay helper ───
function overlay(cls,html,{dismiss=true}={}){
  ensureCss();
  const el=document.createElement('div');el.className='cn-overlay '+cls;el.innerHTML=html;document.body.appendChild(el);
  let res;const closed=new Promise(r=>res=r);let gone=false;
  const close=()=>{if(gone)return;gone=true;el.classList.remove('open');setTimeout(()=>{el.remove();res();},380);};
  if(dismiss)el.addEventListener('click',e=>{if(e.target===el)close();});
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('open')));
  return {el,close,closed};
}

// ─── Drop card: paper + ink handwriting ───
function inkHtml(text,instant){
  const lines=String(text||'').split('\n');
  let n=0;lines.forEach(l=>{l.split(/\s+/).filter(Boolean).forEach(()=>n++);});
  const step=Math.max(.035,Math.min(.12,7/Math.max(1,n)));
  let i=0;
  const html=lines.map(l=>l.split(/\s+/).filter(Boolean).map(w=>`<span class="cn-w" style="animation-delay:${instant?0:(.35+i++*step).toFixed(2)}s">${esc(w)}</span>`).join(' ')).join('<br>');
  return html;
}
/**
 * Opens the paper card for a drop. Resolves when it closes.
 * opts: {giverName, flower (cfg or null), onShowFlower, onReply, instant}
 */
export function dropCard(item,{giverName='من',flower=null,onShowFlower=null,onReply=null,instant=false,title=''}={}){
  const date=item.t?new Date(item.t).toLocaleDateString('fa-IR',{day:'numeric',month:'long'}):'';
  const kind=item.kind||'message';
  const flowerHtml=flower?`<div class="cn-flower"><i style="background:radial-gradient(circle at 50% 45%,${flower.center} 0 18%,${flower.light} 19%,${flower.petal} 60%,${flower.deep})"></i>
    <div><b>${esc(flower.fa)}</b><small>${esc(flower.en)} · ${UI_TEXT.flowerFor}</small></div>
    ${onShowFlower?`<button class="cn-btn sm" data-a="flower">${UI_TEXT.seeFlower}</button>`:''}</div>`:'';
  const o=overlay('cn-drop',`<div class="cn-paper ${kind==='letter'?'letter':''} ${instant?'instant':''}">
    <span class="cn-crease"></span>
    <header><span class="cn-stamp">${kind==='flower'?'🌸':kind==='letter'?'📜':'🕊️'}</span><small>${esc(UI_TEXT.from(giverName))}${date?' · '+date:''}</small>${title?`<b class="cn-title">${esc(title)}</b>`:''}</header>
    ${flowerHtml}
    ${item.text?`<div class="cn-ink ${instant?'done':''}">${inkHtml(item.text,instant)}</div>`:''}
    <footer>${onReply?`<button class="cn-btn ghost" data-a="reply">${UI_TEXT.reply}</button>`:''}<button class="cn-btn" data-a="close">${UI_TEXT.close}</button></footer>
  </div>`);
  const ink=o.el.querySelector('.cn-ink');
  if(ink)ink.addEventListener('click',()=>ink.classList.add('done'));
  o.el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;
    if(b.dataset.a==='close')o.close();
    else if(b.dataset.a==='reply'){o.close();onReply&&onReply();}
    else if(b.dataset.a==='flower'){o.close();setTimeout(()=>onShowFlower&&onShowFlower(),380);}});
  return o.closed;
}

// ─── Beating heart (a heart from the giver) ───
export function heartBurst(){
  ensureCss();
  const bits=Array.from({length:14},(_,i)=>`<i style="left:${(6+Math.random()*88).toFixed(1)}%;animation-delay:${(Math.random()*1.6).toFixed(2)}s;font-size:${(12+Math.random()*16).toFixed(0)}px">${i%3?'♥':'💗'}</i>`).join('');
  const o=overlay('cn-burst',`<div class="cn-bigheart"><svg viewBox="0 0 64 58"><defs><radialGradient id="cnhg" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#ffd6e6"/><stop offset=".55" stop-color="#f08fb7"/><stop offset="1" stop-color="#c1578b"/></radialGradient></defs>
    <path d="M32 56C14 42 2 31 2 17 2 8 9 2 17 2c6 0 11 3 15 9 4-6 9-9 15-9 8 0 15 6 15 15 0 14-12 25-30 39z" fill="url(#cnhg)"/></svg></div><div class="cn-bits">${bits}</div>`,{dismiss:false});
  o.el.addEventListener('click',()=>o.close());
  setTimeout(o.close,3600);
  return o.closed;
}

// ─── Heart button (bottom-left, above the dock) ───
let heartEl=null,menuEl=null;
export function mountHeartButton({name,onPing,onReply,onMood,onMap,onArchive,archiveCount,extra=null}){
  ensureCss();if(heartEl)return heartEl;
  heartEl=document.createElement('button');heartEl.type='button';heartEl.className='cn-heart';heartEl.hidden=true;heartEl.setAttribute('aria-label',UI_TEXT.heartAria);
  heartEl.innerHTML=`<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" class="cn-ring-bg"/><circle cx="24" cy="24" r="21" class="cn-ring"/></svg><span>💗</span>`;
  document.body.appendChild(heartEl);
  const ring=heartEl.querySelector('.cn-ring'),C=2*Math.PI*21;ring.style.strokeDasharray=C;ring.style.strokeDashoffset=C;
  const place=()=>{const dock=document.querySelector('.dock');const top=dock?dock.getBoundingClientRect().top:innerHeight-150;
    heartEl.style.bottom=Math.max(90,innerHeight-top+10)+'px';if(menuEl)menuEl.style.bottom=(parseFloat(heartEl.style.bottom)+58)+'px';};
  place();addEventListener('resize',place);setTimeout(place,600);setTimeout(place,2500);
  let t0=0,raf=0,fired=false,down=false;
  const HOLD=800;
  const reset=()=>{cancelAnimationFrame(raf);ring.style.transition='stroke-dashoffset .3s';ring.style.strokeDashoffset=C;heartEl.classList.remove('hold');};
  const tick=()=>{const k=Math.min(1,(performance.now()-t0)/HOLD);ring.style.strokeDashoffset=C*(1-k);
    if(k>=1&&!fired){fired=true;heartEl.classList.remove('hold');heartEl.classList.add('sent');floatHearts(heartEl);setTimeout(()=>heartEl.classList.remove('sent'),700);
      Promise.resolve(onPing&&onPing()).finally(()=>setTimeout(reset,350));return;}
    raf=requestAnimationFrame(tick);};
  heartEl.addEventListener('pointerdown',e=>{if(e.button>0)return;down=true;fired=false;t0=performance.now();ring.style.transition='none';heartEl.classList.add('hold');closeMenu();raf=requestAnimationFrame(tick);try{heartEl.setPointerCapture(e.pointerId);}catch{}});
  const up=()=>{if(!down)return;down=false;const el=performance.now()-t0;if(!fired){reset();if(el<350)toggleMenu();}};
  heartEl.addEventListener('pointerup',up);heartEl.addEventListener('pointercancel',()=>{down=false;if(!fired)reset();});
  heartEl.addEventListener('contextmenu',e=>e.preventDefault());
  // the little menu
  function toggleMenu(){if(menuEl&&menuEl.classList.contains('open'))return closeMenu();
    if(!menuEl){menuEl=document.createElement('div');menuEl.className='cn-menu';document.body.appendChild(menuEl);
      menuEl.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;closeMenu();
        if(b.dataset.m.startsWith('x:')){const it=(extra?extra():[]).find(x=>'x:'+x.key===b.dataset.m);it&&it.onClick();return;}
        ({msg:onReply,mood:onMood,map:onMap,arch:onArchive})[b.dataset.m]?.();});
      document.addEventListener('pointerdown',e=>{if(menuEl.classList.contains('open')&&!menuEl.contains(e.target)&&!heartEl.contains(e.target))closeMenu();},true);}
    const n=archiveCount?archiveCount():0;
    menuEl.innerHTML=`<p>${UI_TEXT.holdHint}</p>
      <button data-m="msg"><i>✉️</i>${esc(UI_TEXT.menuMessage(name()))}</button>
      <button data-m="mood"><i>🙂</i>${UI_TEXT.menuMood}</button>
      ${n?`<button data-m="arch"><i>🕊️</i>${UI_TEXT.menuArchive} <small>${fa(n)}</small></button>`:''}
      ${(extra?extra():[]).map(x=>`<button data-m="x:${x.key}"><i>${x.icon}</i>${esc(x.label)}${x.badge?` <small>${esc(x.badge)}</small>`:''}</button>`).join('')}
      <button data-m="map"><i>🗺️</i>${UI_TEXT.menuMap}</button>`;
    place();menuEl.classList.add('open');}
  function closeMenu(){menuEl&&menuEl.classList.remove('open');}
  return heartEl;
}
function floatHearts(from){
  const r=from.getBoundingClientRect();
  for(let i=0;i<7;i++){const h=document.createElement('i');h.className='cn-float';h.textContent=i%2?'♥':'💗';
    h.style.left=(r.left+r.width/2-8+(Math.random()-.5)*30)+'px';h.style.top=(r.top)+'px';h.style.animationDelay=(i*.07)+'s';
    document.body.appendChild(h);setTimeout(()=>h.remove(),1700);}
}
export function setLinkVisible(on){if(heartEl)heartEl.hidden=!on;if(!on&&menuEl)menuEl.classList.remove('open');}

// ─── Sheets ───
export function replySheet({name='من',quote='',onSend}){
  const q=quote?String(quote).replace(/\s+/g,' ').slice(0,90)+(quote.length>90?'…':''):'';
  const o=overlay('cn-sheet-wrap',`<div class="cn-sheet paper"><span class="cn-grab"></span>
    <h3>${esc(UI_TEXT.replyTitle(name))}</h3>${q?`<blockquote>${esc(q)}</blockquote>`:''}
    <textarea maxlength="500" rows="5" placeholder="${UI_TEXT.replyPlaceholder}"></textarea>
    <div class="cn-row"><small class="cn-count">${fa(0)} / ${fa(500)}</small><button class="cn-btn" data-a="send" disabled>${UI_TEXT.replySend}</button></div></div>`);
  const ta=o.el.querySelector('textarea'),cnt=o.el.querySelector('.cn-count'),btn=o.el.querySelector('[data-a="send"]');
  ta.addEventListener('input',()=>{cnt.textContent=`${fa(ta.value.length)} / ${fa(500)}`;btn.disabled=!ta.value.trim();});
  setTimeout(()=>ta.focus(),420);
  btn.addEventListener('click',async()=>{const t=ta.value.trim().slice(0,500);if(!t)return;btn.disabled=true;btn.classList.add('busy');
    const ok=await onSend(t);btn.classList.remove('busy');if(ok)o.close();else btn.disabled=false;});
  return o.closed;
}
export function moodSheet({current=null,onPick}){
  const o=overlay('cn-sheet-wrap',`<div class="cn-sheet paper"><span class="cn-grab"></span><h3>${UI_TEXT.moodTitle}</h3><p class="cn-sub">${UI_TEXT.moodSub}</p>
    <div class="cn-moods">${Object.entries(MOODS).map(([k,[e,l]],i)=>`<button data-mood="${k}" class="${k===current?'on':''}" style="animation-delay:${.12+i*.06}s"><i>${e}</i><small>${l}</small></button>`).join('')}</div>
    <button class="cn-link" data-a="later">${UI_TEXT.moodLater}</button></div>`);
  o.el.addEventListener('click',e=>{const b=e.target.closest('[data-mood]');if(b){b.classList.add('on','pop');setTimeout(()=>{o.close();onPick(b.dataset.mood);},380);return;}
    if(e.target.closest('[data-a="later"]'))o.close();});
  return o.closed;
}
export function archiveSheet(list,{onOpen}){
  const ic={message:'🕊️',letter:'📜',flower:'🌸',handwriting:'✍️'};
  const o=overlay('cn-sheet-wrap',`<div class="cn-sheet paper"><span class="cn-grab"></span><h3>${UI_TEXT.archiveTitle}</h3>
    ${list.length?`<div class="cn-arch">${list.map((d,i)=>`<button data-i="${i}"><i>${ic[d.kind]||'🕊️'}</i><span>${esc((d.text||'').replace(/\s+/g,' ').slice(0,60))||'—'}</span><small>${d.t?new Date(d.t).toLocaleDateString('fa-IR',{day:'numeric',month:'short'}):''}</small></button>`).join('')}</div>`:`<p class="cn-sub">${UI_TEXT.archiveEmpty}</p>`}</div>`);
  o.el.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)onOpen(list[+b.dataset.i]);});
  return o.closed;
}

/** One-time pairing code sheet. onSubmit(code) -> {ok,msg}. Resolves true when paired. */
export function pairSheet({name='من',onSubmit}){
  let paired=false;
  const o=overlay('cn-sheet-wrap',`<div class="cn-sheet paper"><span class="cn-grab"></span><h3>${esc(UI_TEXT.pairTitle(name))}</h3><p class="cn-sub">${UI_TEXT.pairSub}</p>
    <input class="cn-code" maxlength="9" autocomplete="one-time-code" autocapitalize="characters" autocorrect="off" spellcheck="false" inputmode="latin" dir="ltr" placeholder="XXXX-XXXX">
    <p class="cn-pair-msg"></p><button class="cn-btn" data-a="pair" disabled>${UI_TEXT.pairGo}</button></div>`);
  const inp=o.el.querySelector('.cn-code'),btn=o.el.querySelector('[data-a="pair"]'),msg=o.el.querySelector('.cn-pair-msg');
  const norm=v=>v.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
  inp.addEventListener('input',()=>{const c=norm(inp.value);inp.value=c.length>4?c.slice(0,4)+'-'+c.slice(4):c;btn.disabled=c.length!==8;msg.textContent='';});
  setTimeout(()=>inp.focus(),420);
  btn.addEventListener('click',async()=>{btn.disabled=true;btn.classList.add('busy');
    const r=await onSubmit(norm(inp.value));btn.classList.remove('busy');
    if(r&&r.ok){paired=true;o.close();}else{msg.textContent=(r&&r.msg)||'';btn.disabled=false;inp.select();}});
  return o.closed.then(()=>paired);
}

// ─── Two cities: chip + map sheet ───
const fmtTime=tz=>new Intl.DateTimeFormat('fa-IR',{timeZone:tz,hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());
function tzOffset(tz,d=new Date()){ // minutes east of UTC
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(d).map(x=>[x.type,x.value]));
  return Math.round((Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute)-Math.floor(d.getTime()/60000)*60000)/60000);
}
export function distanceKm(a=KARAJ,b=IST){
  const R=6371,r=x=>x*Math.PI/180,dLat=r(b.lat-a.lat),dLon=r(b.lon-a.lon);
  const h=Math.sin(dLat/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(h));
}
const W_KEY='daily-nesa-link-karaj-weather';
/** Karaj weather via sky.js, without disturbing the app's own (Istanbul) weather cache. */
export async function karajWeather(){
  try{const c=JSON.parse(localStorage.getItem(W_KEY)||'null');if(c&&Date.now()-c.at<30*60000)return c.data;}catch{}
  let prev=null;try{prev=localStorage.getItem('daily-nesa-weather');}catch{}
  const w=await fetchWeather({lat:KARAJ.lat,lon:KARAJ.lon});
  try{if(prev!==null)localStorage.setItem('daily-nesa-weather',prev);if(w)localStorage.setItem(W_KEY,JSON.stringify({at:Date.now(),data:w}));}catch{}
  return w;
}
const wIcon=w=>!w?'':w.storm?'⛈️':w.snow>.2?'❄️':w.rain>.2?'🌧️':w.fog?'🌫️':w.cloud>.65?'☁️':w.cloud>.3?(w.isDay?'⛅':'☁️'):(w.isDay?'☀️':'🌙');
const temp=w=>w&&Number.isFinite(w.temp)?`${fa(Math.round(w.temp))}°`:'';

let chipEl=null,chipTimer=0,kW=null;
export function mountCitiesChip(host){
  ensureCss();if(!host||chipEl)return chipEl;
  host.classList.add('cn-wrap');
  chipEl=document.createElement('button');chipEl.type='button';chipEl.className='mini-chip cn-chip cn-city';
  host.appendChild(chipEl);
  const draw=()=>{chipEl.textContent=[UI_TEXT.karaj+(kW?' '+temp(kW):''),fmtTime(KARAJ.tz)].join(' · ');};
  draw();chipTimer=setInterval(draw,30000);
  setTimeout(()=>karajWeather().then(w=>{kW=w;draw();}).catch(()=>{}),5000); // after the app's own weather call
  chipEl.addEventListener('click',()=>openMap());
  return chipEl;
}
let meetEl=null;
export function mountMeetChip(host,days){
  if(!host)return;ensureCss();
  if(days==null){if(meetEl)meetEl.hidden=true;return;}
  if(!meetEl){meetEl=document.createElement('span');meetEl.className='mini-chip cn-chip cn-meet';host.classList.add('cn-wrap');host.appendChild(meetEl);}
  meetEl.hidden=false;meetEl.textContent=UI_TEXT.meet(days);
}

// simplified coastlines (lon,lat) for an abstract map
const SEAS={
  black:[[27.5,42.5],[28,43.5],[28.6,44.3],[29.7,45.2],[30.8,46.5],[32,46],[33.5,45],[35.3,45.3],[36.6,45.3],[38.2,47.1],[39.3,47],[37.8,46],[38.5,45],[39.8,44],[41.5,42],[41.6,41.5],[40,40.9],[38,40.9],[36,41.7],[35,42],[33.3,42],[31.2,41.1],[29.2,41.2],[28.1,41.6]],
  caspian:[[46.7,44.5],[47.5,45.6],[49,46.6],[51.2,47.1],[53,46.8],[53.1,45.3],[51.3,44.5],[51.3,43.2],[52.7,41.8],[52.9,41],[54,40.9],[53.9,39.6],[53.9,37.3],[51.6,36.8],[50.3,37.4],[49,37.6],[48.9,38.5],[49.4,40.2],[50.3,40.4],[49.6,40.6],[48.6,41.8],[47.5,43],[47.5,43.9]],
  med:[[24,40.9],[26,40.6],[26.7,40.4],[26.2,39.5],[26.8,38.7],[27.2,37.9],[27.3,37],[28.2,36.7],[29.6,36.2],[30.6,36.8],[32,36.5],[33.5,36.2],[34.6,36.8],[36,36.9],[36.1,35.8],[35.9,35],[35.5,33.9],[35,33],[34.5,31.6],[33,31.1],[32,31.1],[30,31.4],[29,30.9],[25,31.7],[24,31.7]],
  marmara:[[27,40.6],[28.9,41],[29.9,40.7],[29,40.4],[27.5,40.3]],
  gulf:[[47.9,28],[47.9,30],[48.9,30.4],[49.6,29.8],[50.6,29],[51.2,28]],
  van:[[42.5,38.6],[43,38.9],[43.6,38.6],[43.2,38.3],[42.7,38.4]],
  urmia:[[45.2,38.1],[45.6,38.2],[45.9,37.6],[45.6,37.2],[45.3,37.5]],
};
const MAP={W:340,H:256,lon0:24,lon1:56,lat1:47};
const proj=(lon,lat)=>{const k=MAP.W/(MAP.lon1-MAP.lon0);return [(lon-MAP.lon0)*k,(MAP.lat1-lat)*k/Math.cos(38*Math.PI/180)];};
const pathOf=pts=>pts.map((p,i)=>{const [x,y]=proj(p[0],p[1]);return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`;}).join('')+'Z';

export function openMap(){
  const pairFn=cfg.pairEntry?cfg.pairEntry():null;
  const [ix,iy]=proj(IST.lon,IST.lat),[kx,ky]=proj(KARAJ.lon,KARAJ.lat);
  const cx=(ix+kx)/2,cy=Math.min(iy,ky)-62; // the arc's control point
  const km=Math.round(distanceKm()/10)*10;
  const dots=[];for(let x=8;x<MAP.W;x+=14)for(let y=8;y<MAP.H;y+=14)dots.push(`M${x} ${y}h.01`);
  const o=overlay('cn-sheet-wrap',`<div class="cn-sheet cn-mapsheet"><span class="cn-grab"></span><h3>${UI_TEXT.mapTitle}</h3>
    <svg class="cn-map" viewBox="0 0 ${MAP.W} ${MAP.H}">
      <defs><radialGradient id="cnglow"><stop offset="0" stop-color="#ffd7e7" stop-opacity=".95"/><stop offset=".35" stop-color="#f1a6c8" stop-opacity=".45"/><stop offset="1" stop-color="#f1a6c8" stop-opacity="0"/></radialGradient>
      <linearGradient id="cnsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d2547"/><stop offset="1" stop-color="#211a33"/></linearGradient></defs>
      <path d="${dots.join('')}" class="cn-grid"/>
      ${Object.values(SEAS).map(p=>`<path d="${pathOf(p)}" class="cn-sea"/>`).join('')}
      <path id="cn-arc" d="M${kx} ${ky}Q${cx} ${cy} ${ix} ${iy}" class="cn-arc"/>
      <g class="cn-city-dot" transform="translate(${ix} ${iy})"><circle r="18" fill="url(#cnglow)" class="cn-pulse"/><circle r="3.6" class="cn-core"/></g>
      <g class="cn-city-dot" transform="translate(${kx} ${ky})"><circle r="18" fill="url(#cnglow)" class="cn-pulse b"/><circle r="3.6" class="cn-core"/></g>
      <text x="${ix}" y="${iy+22}" class="cn-lbl">${UI_TEXT.istanbul}</text><text x="${kx}" y="${ky+22}" class="cn-lbl">${UI_TEXT.karaj}</text>
      <g id="cn-plane"><path d="M-9 -6 L10 0 L-9 6 L-5 0Z" class="cn-plane"/><path d="M-5 0 L10 0" class="cn-plane-crease"/></g>
    </svg>
    <p class="cn-dist">${UI_TEXT.mapDistance(fa(km))}</p>
    <div class="cn-cities">
      <div data-city="ist"><small>${UI_TEXT.istanbul}</small><b class="t">${fmtTime(IST.tz)}</b><span class="w">…</span></div>
      <div data-city="kar"><small>${UI_TEXT.karaj}</small><b class="t">${fmtTime(KARAJ.tz)}</b><span class="w">…</span></div>
    </div>
    <p class="cn-sub">${UI_TEXT.timeDiff(tzOffset(KARAJ.tz)-tzOffset(IST.tz))}</p>
    ${pairFn?`<button class="cn-link light" data-a="pair">${UI_TEXT.pairEntry}</button>`:''}</div>`);
  if(pairFn)o.el.querySelector('[data-a="pair"]').addEventListener('click',()=>{o.close();setTimeout(pairFn,380);});
  const fill=(k,w)=>{const el=o.el.querySelector(`[data-city="${k}"] .w`);if(el)el.textContent=w?`${wIcon(w)} ${temp(w)} ${w.label||''}`:'—';};
  fetchWeather({lat:IST.lat,lon:IST.lon}).then(w=>fill('ist',w)).catch(()=>fill('ist',null));
  karajWeather().then(w=>fill('kar',w)).catch(()=>fill('kar',null));
  // paper plane along the arc, back and forth
  const plane=o.el.querySelector('#cn-plane');let raf=0;const t0=performance.now();
  const B=(a,b,c,t)=>(1-t)*(1-t)*a+2*(1-t)*t*b+t*t*c,D=(a,b,c,t)=>2*(1-t)*(b-a)+2*t*(c-b);
  const frame=now=>{const s=((now-t0)/4200)%2,fw=s<1,u=fw?s:2-s,t=u*u*(3-2*u);
    const x=B(kx,cx,ix,t),y=B(ky,cy,iy,t);let dx=D(kx,cx,ix,t),dy=D(ky,cy,iy,t);if(!fw){dx=-dx;dy=-dy;}
    plane.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(dy,dx)*180/Math.PI).toFixed(1)})`);
    raf=requestAnimationFrame(frame);};
  raf=requestAnimationFrame(frame);
  const tick=setInterval(()=>{o.el.querySelector('[data-city="ist"] .t').textContent=fmtTime(IST.tz);o.el.querySelector('[data-city="kar"] .t').textContent=fmtTime(KARAJ.tz);},20000);
  o.closed.then(()=>{cancelAnimationFrame(raf);clearInterval(tick);});
  return o.closed;
}
