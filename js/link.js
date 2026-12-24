// Live link between the giver (Karaj) and Nesa (Istanbul): Nesa's side.
// Polls /api/link, flies a paper crane for every surprise drop, plays hearts, applies "water from afar",
// and owns the heart button, mood check-in, the two-cities chip/map and the meeting countdown chip.
// Everything degrades silently: until this device is paired (one-time code from the giver's admin tab), or if
// /api/link fails, the connection UI hides. The two-cities chip and map need no server and always show.
import {flyCrane} from './crane.js';
import * as ui from './connect-ui.js';
import * as xt from './link-extras.js';
export {openQuestion,openLetters,openLantern,isTogether,questionFor} from './link-extras.js';

// ─── Texts (edit freely). {name} = the giver's display name (default "من") ───
export const LINK_TEXT={
  heartSent:'دلتنگیت رسید 💗',
  heartFailed:'الان نرفت، یه کم دیگه دوباره نگه دار',
  heartIn:name=>name==='من'?'دلم برات تنگ شده 💗':`${name} دلش برات تنگ شده 💗`,
  waterIn:'از راه دور به گلت آب دادم 💧',
  replySent:'پیامت رسید 💌',
  replyFailed:'الان نرفت، بعداً دوباره امتحان کن',
  moodSaved:'ممنون که گفتی ♡',
  slowDown:'یه کم صبر کن، بعد دوباره 🫶',
  paired:name=>name==='من'?'وصل شدیم 🤍':`به ${name} وصل شدی 🤍`,
  pairWrong:'این کد درست نیست یا تموم شده. یه کد تازه بگیر.',
  pairFailed:'الان وصل نشد، یه کم دیگه دوباره امتحان کن',
};

const POLL_MS=60000,POLL_SLOW_MS=5*60000;
const KEYS={state:'daily-nesa-link-state',drops:'daily-nesa-link-drops',mood:'daily-nesa-link-mood',role:'daily-nesa-link-role',token:'daily-nesa-link-token'};

const S={
  opts:null,up:false,started:false,timer:0,inflight:null,queue:[],running:false,pending:new Set(),
  st:{since:0,seen:[],water:null,pingsSent:0,pingsIn:0,settings:null},
};
const read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch{return d;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const save=()=>write(KEYS.state,S.st);
const faNum=n=>Number(n).toLocaleString('fa-IR');
function dayNum(s){const [y,m,d]=String(s).split('-').map(Number);return Math.floor(Date.UTC(y,m-1,d)/86400000);}
function localDate(d=new Date()){const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;}
const today=()=>S.opts&&S.opts.today||localDate();

// ─── Public read-only helpers (safe to call before initLink) ───
/** Hearts exchanged both ways (sent + received). Integrator: one butterfly each, cap 12. */
export function pingCount(){const st=S.opts?S.st:read(KEYS.state,{});return (st.pingsSent||0)+(st.pingsIn||0);}
/** Today's mood key ('happy'|'calm'|'tired'|'missing'|'upset') or null. */
export function todayMood(){const m=read(KEYS.mood,null);return m&&m.date===today()?m.mood:null;}
/** Days until the meeting date the giver set (0 = today), or null if unset or already past. */
export function meetDays(){const s=giverSettings();if(!s.meetDate)return null;const d=dayNum(s.meetDate)-dayNum(today());return d>=0?d:null;}
/** {giverName, meetDate, avatar:{hair,hairColor,outfit}|null} as last received from the server. */
export function giverSettings(){const s=(S.opts?S.st:read(KEYS.state,{})).settings||{};return {giverName:s.giverName||'من',meetDate:s.meetDate||null,avatar:s.avatar||null};}
/** true once /api/link answered. */
export function linkUp(){return S.up;}
/** The device token from pairing, or null. */
function linkToken(){try{return localStorage.getItem(KEYS.token)||null;}catch{return null;}}
/** true when this device was paired with the giver (typed the one-time code). */
export function isPaired(){return !!linkToken();}
const hdr=()=>({'Content-Type':'application/json','x-link':linkToken()||''});
function unpair(){try{localStorage.removeItem(KEYS.token);}catch{}}
/** This phone belongs to the giver: Nesa-side features (cranes, heart button, mood) stay off. */
export function isGiverDevice(){try{return localStorage.getItem(KEYS.role)==='giver';}catch{return false;}}
export function setGiverDevice(on){try{on?localStorage.setItem(KEYS.role,'giver'):localStorage.removeItem(KEYS.role);}catch{}}
/** Drops Nesa already opened (newest first), for re-reading. */
export function receivedDrops(){return read(KEYS.drops,[]);}
export {MOODS} from './connect-ui.js';

/**
 * Starts the link. Call once, after the stage exists (stage may be null if 3D failed).
 * opts:
 *   stage          the stage (for the crane); may be null
 *   today          'YYYY-MM-DD' (the app's today)
 *   flowers        js/data.js flowers (to name a flower drop)
 *   onDrop(drop)   called after a drop's card opens: {id,kind:'message'|'letter'|'flower',text,flower}
 *   onShowFlower(id)  "ببینش" on a flower card: the integrator opens that flower's preview
 *   onGiverWater({date})  the giver watered from afar today (fires at most once per day per device)
 *   onHeart()      a heart from the giver arrived (after the animation starts)
 *   onPing(count)  pingCount() changed (sent or received)
 *   onSettings(s)  giver settings changed: {giverName, meetDate, avatar}
 *   onMood(mood)   Nesa picked today's mood
 *   toast(text,icon,ms)  the app's toast (optional; a small built-in one is used otherwise)
 *   isBusy()       true while something must not be interrupted (intro, letter…). Has a sensible default.
 *   chipHost       where the chips go (default '.chips-line')
 *   onTogether(bool)          both apps are open right now (presence); fires on change, on both phones
 *   onLanternsMeet({date,mine,theirs})  both released a lantern today; once per day per phone
 */
export function initLink(opts={}){
  if(S.started)return api;
  S.started=true;S.opts={...opts};
  S.st={...S.st,...read(KEYS.state,{})};
  ui.setup({toast:opts.toast,pairEntry:()=>!isGiverDevice()&&!isPaired()?openPairing:null});
  const giver=isGiverDevice();
  xt.setup({post,get:q=>fetch('/api/link?'+q,{cache:'no-store',headers:hdr()}),name:()=>giverSettings().giverName,
    toast:(t,i,ms)=>ui.toast(t,i,ms),onTogether:opts.onTogether,onLanternsMeet:opts.onLanternsMeet});
  if(giver)xt.startGiverPresence({onTogether:opts.onTogether,onLanternsMeet:opts.onLanternsMeet,toast:(t,i,ms)=>ui.toast(t,i,ms)});
  // two cities chip: needs no server
  ui.mountCitiesChip(chipHost());
  if(!giver){
    ui.mountHeartButton({
      name:()=>giverSettings().giverName,
      onPing:sendPing,
      onReply:()=>openReply(null),
      onMood:()=>openMood(),
      onMap:()=>ui.openMap(),
      onArchive:openArchive,
      archiveCount:()=>receivedDrops().length,
      extra:()=>xt.menuItems(),
    });
    ui.setLinkVisible(false);
  }
  refreshMeetChip();
  poll();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')poll();else{clearTimeout(S.timer);away();}});
  addEventListener('pagehide',away);
  if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='daily-nesa-push')poll();});
  return api;
}
const api={openQuestion:xt.openQuestion,openLetters:xt.openLetters,openLantern:xt.openLantern,isTogether:xt.isTogether,pingCount,todayMood,meetDays,giverSettings,linkUp,isPaired,openPairing,maybeAskMood,previewDrop,receivedDrops,refresh:()=>poll()};
function chipHost(){const h=S.opts.chipHost;return typeof h==='string'?document.querySelector(h):h||document.querySelector('.chips-line');}

// ─── Polling ───
async function poll(){
  clearTimeout(S.timer);
  if(S.inflight)return S.inflight;
  S.inflight=(async()=>{
    let ok=false;
    if(isPaired()&&!isGiverDevice())try{
      const here=document.visibilityState==='visible'?'&here=1':''; // presence rides on the normal 60 s poll: no extra requests
      const r=await fetch(`/api/link?since=${S.st.since||0}&today=${today()}${here}`,{cache:'no-store',headers:hdr()});
      if(r.status===401)unpair(); // revoked by the giver: hide everything until paired again
      const j=r.ok?await r.json():null;
      if(j&&j.ok){ok=true;handleFeed(j);}
    }catch{}
    if(S.up!==ok){S.up=ok;if(!isGiverDevice())ui.setLinkVisible(ok);refreshMeetChip();}
  })().finally(()=>{S.inflight=null;if(document.visibilityState!=='hidden'&&isPaired()&&!isGiverDevice())S.timer=setTimeout(poll,S.up?POLL_MS:POLL_SLOW_MS);});
  return S.inflight;
}

function handleFeed(j){
  // settings
  const prev=JSON.stringify(S.st.settings||null);
  S.st.settings=j.settings||null;
  if(JSON.stringify(S.st.settings)!==prev){save();refreshMeetChip();S.opts.onSettings&&S.opts.onSettings(giverSettings());}
  if(isGiverDevice())return; // the giver's own phone never consumes Nesa's drops
  xt.onFeed(j);
  // the server was reset (Redis wiped): start over, seen ids keep us from repeating
  if((j.seq||0)<(S.st.since||0)){S.st.since=0;save();setTimeout(poll,50);return;}
  if(j.mood&&!todayMood())write(KEYS.mood,{date:today(),mood:j.mood});
  if(j.water&&S.st.water!==today()&&!S.pending.has('water:'+today()))enqueue({type:'water',date:today()});
  for(const it of j.items||[]){
    if(S.st.seen.includes(it.id)||S.pending.has(it.id)){S.st.since=Math.max(S.st.since||0,it.n||0);continue;}
    enqueue({type:it.kind==='heart'?'heart':'drop',item:it});
  }
  save();
}

// ─── The show queue: one thing at a time, never over the intro or an open letter ───
function busy(){
  if(S.opts.isBusy)try{if(S.opts.isBusy())return true;}catch{}
  return !!document.querySelector('#loading:not(.done),.intro.show,.modal.open,.cinema.show,.finale.show,.admin.open,.admin-pin.open,.cn-overlay.open');
}
const jobKey=j=>j.item?j.item.id:j.type+':'+j.date;
function enqueue(job){if(!job.preview)S.pending.add(jobKey(job));S.queue.push(job);run();}
async function run(){
  if(S.running)return;S.running=true;
  try{
    while(S.queue.length){
      while(busy()||document.visibilityState==='hidden')await wait(1500);
      const job=S.queue.shift();
      try{await play(job);}catch(e){console.warn('link',e);}
      if(job.item)markSeen(job.item);
      S.pending.delete(jobKey(job));
      await wait(500);
    }
  }finally{S.running=false;}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function play(job){
  const name=giverSettings().giverName;
  if(job.type==='water'){
    S.st.water=job.date;save();
    ui.toast(LINK_TEXT.waterIn,'💧',3600);
    if(S.opts.onGiverWater)S.opts.onGiverWater({date:job.date});
    else{const g=S.opts.stage&&S.opts.stage.giver;if(g&&g.visit)g.visit({water:true});}
    await wait(2600); // let the toast and the visit breathe before the next thing
    return;
  }
  if(job.type==='heart'){
    S.st.pingsIn=(S.st.pingsIn||0)+1;save();
    ui.toast(LINK_TEXT.heartIn(name),'💗',3800);
    const done=ui.heartBurst();
    S.opts.onHeart&&S.opts.onHeart();S.opts.onPing&&S.opts.onPing(pingCount());
    await done;return;
  }
  await showDrop(job.item,{preview:!!job.preview});
}

async function showDrop(item,{preview=false}={}){
  await flyCrane(S.opts.stage,{});
  if(item.kind==='handwriting'){
    if(!preview){const arch=receivedDrops().filter(d=>d.id!==item.id);arch.unshift({id:item.id,t:item.t,kind:item.kind,text:item.text,flower:null});write(KEYS.drops,arch.slice(0,40));
      S.opts.onDrop&&S.opts.onDrop({id:item.id,kind:item.kind,text:item.text,flower:null});}
    return xt.handwritingCard(item,{giverName:giverSettings().giverName,onReply:preview?null:()=>openReply(item)});
  }
  const fl=item.flower&&(S.opts.flowers||[]).find(f=>f.id===item.flower);
  const closed=ui.dropCard(item,{
    giverName:giverSettings().giverName,
    flower:fl||null,
    onShowFlower:fl&&S.opts.onShowFlower?()=>S.opts.onShowFlower(fl.id):null,
    onReply:preview||isGiverDevice()?null:()=>openReply(item),
  });
  if(!preview){
    const arch=receivedDrops().filter(d=>d.id!==item.id);arch.unshift({id:item.id,t:item.t,kind:item.kind,text:item.text,flower:item.flower});
    write(KEYS.drops,arch.slice(0,40));
    S.opts.onDrop&&S.opts.onDrop({id:item.id,kind:item.kind,text:item.text,flower:item.flower});
  }
  await closed;
}

function markSeen(item){
  if(!item||!item.id||item.preview)return;
  S.st.seen=[item.id,...S.st.seen.filter(x=>x!==item.id)].slice(0,300);
  S.st.since=Math.max(S.st.since||0,item.n||0);save();
  fetch('/api/link',{method:'POST',headers:hdr(),body:JSON.stringify({action:'seen',ids:[item.id]})}).catch(()=>{});
}

/** Plays a drop locally (no server, nothing saved). The admin tab uses it as a preview. */
export function previewDrop(item={kind:'message',text:'این فقط یه پیش‌نمایشه، نسا اینو نمی‌بینه 🕊️'}){
  if(!S.opts){ui.setup({});S.opts={};}
  S.queue.push({type:item.kind==='heart'?'heart':'drop',item:{id:'preview',preview:true,...item},preview:true});run();
}

/** Tells the server Nesa left (presence off right away instead of waiting for the TTL). */
function away(){if(!isPaired()||isGiverDevice()||!S.up)return;
  try{fetch('/api/link',{method:'POST',keepalive:true,headers:hdr(),body:JSON.stringify({action:'away'})}).catch(()=>{});}catch{}
  xt.onFeed({together:false});}

// ─── Nesa → giver ───
async function post(body){
  const r=await fetch('/api/link',{method:'POST',headers:hdr(),body:JSON.stringify(body)});
  if(r.status===401){unpair();S.up=false;ui.setLinkVisible(false);}
  if(r.status===429)throw Object.assign(new Error('slow'),{slow:true});
  if(!r.ok)throw new Error('post '+r.status);return r.json();
}
async function sendPing(){
  try{await post({action:'ping'});S.st.pingsSent=(S.st.pingsSent||0)+1;save();
    ui.toast(LINK_TEXT.heartSent,'💗');S.opts.onPing&&S.opts.onPing(pingCount());return true;}
  catch(e){ui.toast(e.slow?LINK_TEXT.slowDown:LINK_TEXT.heartFailed,'🫧');return false;}
}
function openReply(item){
  ui.replySheet({name:giverSettings().giverName,quote:item&&item.text,onSend:async text=>{
    try{await post({action:'reply',text,re:item&&item.id&&item.id!=='preview'?item.id:undefined});ui.toast(LINK_TEXT.replySent,'💌');return true;}
    catch(e){ui.toast(e.slow?LINK_TEXT.slowDown:LINK_TEXT.replyFailed,'🫧');return false;}
  }});
}
function openArchive(){
  ui.archiveSheet(receivedDrops(),{name:giverSettings().giverName,flowers:S.opts.flowers||[],onOpen:d=>{
    if(d.kind==='handwriting')return xt.handwritingCard(d,{giverName:giverSettings().giverName,onReply:()=>openReply(d)});
    const fl=d.flower&&(S.opts.flowers||[]).find(f=>f.id===d.flower);
    ui.dropCard(d,{giverName:giverSettings().giverName,flower:fl||null,instant:true,
      onShowFlower:fl&&S.opts.onShowFlower?()=>S.opts.onShowFlower(fl.id):null,onReply:()=>openReply(d)});
  }});
}

// ─── Pairing (Nesa types the giver's one-time code once; works in the Home Screen app's own storage) ───
/** Opens the "type the code" sheet. Resolves true when paired. Safe to call anytime. */
export function openPairing(){
  if(!S.opts){S.opts={};}ui.setup({toast:S.opts.toast});
  return ui.pairSheet({name:giverSettings().giverName,onSubmit:async code=>{
    try{
      const r=await fetch('/api/link',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'pair',code,label:/iPhone|iPad/.test(navigator.userAgent)?'iPhone':(navigator.platform||'').slice(0,30)})});
      if(r.status===403||r.status===400)return {ok:false,msg:LINK_TEXT.pairWrong};
      if(r.status===429)return {ok:false,msg:LINK_TEXT.slowDown};
      const j=r.ok?await r.json():null;if(!j||!j.token)return {ok:false,msg:LINK_TEXT.pairFailed};
      localStorage.setItem(KEYS.token,j.token);
      S.st.since=0;save();
      setTimeout(()=>{poll().then(()=>ui.toast(LINK_TEXT.paired(giverSettings().giverName),'🤍',3400));},400);
      return {ok:true};
    }catch{return {ok:false,msg:LINK_TEXT.pairFailed};}
  }});
}

// ─── Mood ───
function openMood(){
  ui.moodSheet({current:todayMood(),onPick:mood=>{
    write(KEYS.mood,{date:today(),mood});ui.toast(LINK_TEXT.moodSaved,ui.MOODS[mood][0]);
    S.opts.onMood&&S.opts.onMood(mood);
    post({action:'mood',mood,date:today()}).catch(()=>{});
  }});
}
/** Shows the mood sheet once per day (call after the intro). Returns true if it opened. */
export function maybeAskMood(){
  if(!S.opts||isGiverDevice()||!isPaired()||!S.up||todayMood())return false;
  const k='daily-nesa-link-mood-asked';let asked=null;try{asked=localStorage.getItem(k);}catch{}
  if(asked===today())return false;
  try{localStorage.setItem(k,today());}catch{}
  openMood();return true;
}

// ─── Meeting chip ───
function refreshMeetChip(){
  const host=chipHost();if(!host)return;
  const d=S.up?meetDays():null;
  ui.mountMeetChip(host,d);
}
