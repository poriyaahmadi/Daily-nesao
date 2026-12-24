// Live-link extras, client side: question of the day, "together now" presence, "open when" letters,
// real handwriting (cleaned on the giver's phone, written in on Nesa's), and wish lanterns.
// Nesa's side is driven by js/link.js (setup + onFeed); the giver's side by js/admin-connect.js (renderAdminExtras)
// and startGiverPresence() on the giver's phone. All texts are in js/texts-link.js.
import {QUESTIONS,LETTER_KINDS,XT} from './texts-link.js';
import * as ui from './connect-ui.js';

const fa=n=>Number(n).toLocaleString('fa-IR');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d;}catch{return d;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const istDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function dayNum(s){const [y,m,d]=String(s).split('-').map(Number);return Math.floor(Date.UTC(y,m-1,d)/86400000);}
/** The question of a day (Istanbul calendar), the same on both phones. */
export function questionFor(date=istDate()){return QUESTIONS[((dayNum(date)%QUESTIONS.length)+QUESTIONS.length)%QUESTIONS.length];}
const kindOf=id=>LETTER_KINDS.find(k=>k.id===id)||LETTER_KINDS[LETTER_KINDS.length-1];
const KEYS={meet:'daily-nesa-link-lantern-meet',qaSeen:'daily-nesa-link-qa-revealed'};

function ensureCss(){if(document.getElementById('lx-css'))return;const l=document.createElement('link');l.id='lx-css';l.rel='stylesheet';l.href=new URL('../css/link-extras.css',import.meta.url).href;document.head.appendChild(l);}
function sheet(html,{dark=false}={}){
  ensureCss();ui.setup({});
  const el=document.createElement('div');el.className='cn-overlay cn-sheet-wrap';
  el.innerHTML=`<div class="cn-sheet ${dark?'cn-mapsheet':'paper'} lx-sheet"><span class="cn-grab"></span>${html}</div>`;
  document.body.appendChild(el);
  let res;const closed=new Promise(r=>res=r);let gone=false;
  const close=()=>{if(gone)return;gone=true;el.classList.remove('open');setTimeout(()=>{el.remove();res();},380);};
  el.addEventListener('click',e=>{if(e.target===el)close();});
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('open')));
  return {el,close,closed,box:el.firstElementChild};
}

// ════════════════════════ Nesa's side ════════════════════════
const N={post:null,get:null,name:()=>'من',toast:(t,i)=>ui.toast(t,i),onTogether:null,onLanternsMeet:null,
  state:{qa:null,lantern:null,letters:[],together:false}};
/** Called by js/link.js once. post(body)->json (throws {slow}), get(query)->Response. */
export function setup(o){Object.assign(N,o);ensureCss();}
/** Called by js/link.js with every /api/link feed answer. */
export function onFeed(j){
  if(!j)return;
  if(typeof j.together==='boolean'&&j.together!==N.state.together){N.state.together=j.together;
    if(j.together)N.toast(XT.together,'🤍',3000);N.onTogether&&N.onTogether(j.together);
    document.querySelector('.cn-heart')?.classList.toggle('lx-together',j.together);}
  if(j.qa){const prev=N.state.qa;N.state.qa=j.qa;
    if(j.qa.theirs&&j.qa.mine&&read(KEYS.qaSeen,null)!==j.qa.date&&prev&&!prev.theirs){N.toast(XT.qBothToast,'💭',3400);}
    else if(j.qa.theirsAnswered&&!j.qa.mine&&!(prev&&prev.theirsAnswered))N.toast(XT.qTheyAnswered(N.name()),'💭',3400);}
  if(j.lantern){N.state.lantern=j.lantern;checkMeet(j.lantern);}
  if(Array.isArray(j.letters))N.state.letters=j.letters;
}
function checkMeet(l){
  if(!l||!l.mine||!l.theirs||read(KEYS.meet,null)===l.date)return;
  write(KEYS.meet,l.date);N.toast(XT.lanMeet,'🏮',3600);
  N.onLanternsMeet&&N.onLanternsMeet({date:l.date,mine:l.mine,theirs:l.theirs});
}
/** Items for the heart button's menu. */
export function menuItems(){
  const qa=N.state.qa,sealed=N.state.letters.filter(l=>!l.opened).length;
  return [
    {key:'q',icon:'💭',label:XT.menuQuestion,badge:qa&&!qa.mine?'•':qa&&qa.theirs&&read(KEYS.qaSeen,null)!==qa.date?'✓':'',onClick:openQuestion},
    {key:'l',icon:'✉️',label:XT.menuLetters,badge:sealed?fa(sealed):'',onClick:openLetters,hidden:!N.state.letters.length},
    {key:'n',icon:'🏮',label:XT.menuLantern,badge:N.state.lantern&&!N.state.lantern.mine?'•':'',onClick:openLantern},
  ].filter(x=>!x.hidden);
}
export function isTogether(){return N.state.together;}

// ─── Question of the day ───
function qaBody(qa,name){
  const q=questionFor(qa.date);
  if(qa.mine&&qa.theirs){write(KEYS.qaSeen,qa.date);
    return `<p class="lx-q">${esc(q)}</p><div class="lx-reveal">
      <div class="lx-note a"><small>${XT.qYou}</small><p>${esc(qa.mine)}</p></div>
      <div class="lx-note b"><small>${esc(XT.qThem(name))}</small><p>${esc(qa.theirs)}</p></div></div>`;}
  return `<p class="lx-q">${esc(q)}</p>
    ${qa.theirsAnswered&&!qa.mine?`<p class="cn-sub">${esc(XT.qTheyAnswered(name))}</p>`:''}
    <textarea maxlength="500" rows="4" placeholder="${XT.qPlaceholder}">${esc(qa.mine||'')}</textarea>
    <div class="cn-row"><small class="cn-count"></small><button class="cn-btn" data-a="send">${XT.qSend}</button></div>
    ${qa.mine?`<p class="cn-sub">${esc(XT.qWaiting(name))}</p>`:''}`;
}
export function openQuestion(){
  const qa=N.state.qa||{date:istDate(),mine:null,theirsAnswered:false,theirs:null};
  const s=sheet(`<h3>${XT.qTitle}</h3><div class="lx-qa"></div><button class="cn-link" data-a="arch">${XT.qArchive}</button><div class="lx-arch"></div>`);
  const box=s.el.querySelector('.lx-qa');
  const draw=q=>{box.innerHTML=qaBody(q,N.name());const ta=box.querySelector('textarea'),cnt=box.querySelector('.cn-count');
    if(ta){const upd=()=>cnt.textContent=`${fa(ta.value.length)} / ${fa(500)}`;upd();ta.addEventListener('input',upd);}};
  draw(qa);
  s.el.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;
    if(b.dataset.a==='send'){const t=box.querySelector('textarea').value.trim();if(!t)return;b.disabled=true;b.classList.add('busy');
      try{const r=await N.post({action:'qa',text:t});N.state.qa=r.qa;draw(r.qa);if(r.qa.theirs)box.querySelector('.lx-reveal')?.classList.add('pop');}
      catch(err){N.toast(err.slow?'یه کم صبر کن 🫶':XT.lOpenFailed,'🫧');b.disabled=false;b.classList.remove('busy');}}
    if(b.dataset.a==='arch'){b.hidden=true;const a=s.el.querySelector('.lx-arch');a.textContent='…';
      try{const r=await N.get('qa=archive');const j=await r.json();a.innerHTML=archiveHtml(j.archive||[],N.name());}catch{a.textContent='';}}
  });
  return s.closed;
}
function archiveHtml(list,name){
  if(!list.length)return `<p class="cn-sub">${XT.qArchiveEmpty}</p>`;
  return list.map(d=>`<div class="lx-arch-day"><small>${new Date(d.date+'T12:00:00').toLocaleDateString('fa-IR',{day:'numeric',month:'long'})}</small>
    <b>${esc(questionFor(d.date))}</b><p><i>${XT.qYou}:</i> ${d.mine?esc(d.mine):'—'}</p>
    <p><i>${esc(name)}:</i> ${d.theirs?esc(d.theirs):d.theirsAnswered?XT.qHidden:'—'}</p></div>`).join('');
}

// ─── "Open when…" letters ───
export function openLetters(){
  const list=N.state.letters;
  const s=sheet(`<h3>${XT.lTitle}</h3><p class="cn-sub">${XT.lSub}</p>
    ${list.length?`<div class="lx-env-grid">${list.map((l,i)=>{const k=kindOf(l.kind);return `<button class="lx-env ${l.opened?'opened':''}" data-i="${i}" style="animation-delay:${i*.05}s">
      <span class="lx-flap"></span><span class="lx-seal">${l.opened?'✓':k.icon}</span><b>${esc(l.title)}</b><small>${l.opened?XT.lOpened:XT.lSealed}</small></button>`;}).join('')}</div>`
      :`<p class="cn-sub">${XT.lEmpty}</p>`}`);
  s.el.addEventListener('click',async e=>{const b=e.target.closest('[data-i]');if(!b||b.classList.contains('busy'))return;
    const l=list[+b.dataset.i];b.classList.add('busy','opening');
    try{const r=await N.post({action:'open-letter',id:l.id});l.opened=r.letter.opened;
      await new Promise(r=>setTimeout(r,650));s.close();
      setTimeout(()=>ui.dropCard({kind:'letter',text:r.letter.text,t:r.letter.t},{giverName:N.name(),title:r.letter.title}),300);}
    catch{b.classList.remove('busy','opening');N.toast(XT.lOpenFailed,'🫧');}});
  return s.closed;
}

// ─── Wish lantern ───
export function openLantern(){
  const l=N.state.lantern||{date:istDate(),mine:null,theirsReleased:false,theirs:null};
  const name=N.name();
  const status=x=>x.theirsReleased?`<p class="cn-sub">${esc(XT.lanTheirs(name))}${x.theirs?`: «${esc(x.theirs)}»`:''}</p>`:'';
  const s=sheet(`<h3>${XT.lanTitle}</h3><div class="lx-lantern-box">
    <div class="lx-lantern ${l.mine?'up':''}"><i></i></div>
    ${l.mine?`<p class="lx-wish">«${esc(l.mine)}»</p><p class="cn-sub">${XT.lanDone}</p>${status(l)}`
      :`<p class="cn-sub">${XT.lanSub}</p>${status(l)}<input class="lx-wish-in" maxlength="120" placeholder="${XT.lanPlaceholder}">
        <button class="cn-btn" data-a="go">${XT.lanSend}</button>`}</div>`,{dark:true});
  s.el.addEventListener('click',async e=>{const b=e.target.closest('[data-a="go"]');if(!b)return;
    const w=s.el.querySelector('.lx-wish-in').value.trim();if(!w)return;b.disabled=true;
    try{const r=await N.post({action:'lantern',wish:w});N.state.lantern=r.lantern;
      s.el.querySelector('.lx-lantern').classList.add('up','fly');
      setTimeout(()=>{s.close();N.toast(XT.lanDone,'🏮');checkMeet(r.lantern);},1600);}
    catch(err){b.disabled=false;N.toast(err.slow?'یه کم صبر کن 🫶':XT.lOpenFailed,'🫧');}});
  return s.closed;
}

// ─── Handwriting card: written in right-to-left, line by line ───
/** Shows a handwriting drop. Fetches its image with the device token. Resolves when closed. */
export async function handwritingCard(item,{giverName='من',onReply=null,get=N.get}={}){
  ensureCss();ui.setup({});
  const el=document.createElement('div');el.className='cn-overlay cn-drop';
  el.innerHTML=`<div class="cn-paper letter lx-hw"><span class="cn-crease"></span>
    <header><span class="cn-stamp">✍️</span><small>${esc(XT.hwTitle(giverName))}${item.t?' · '+new Date(item.t).toLocaleDateString('fa-IR',{day:'numeric',month:'long'}):''}</small></header>
    <div class="lx-hw-box"><canvas></canvas><p class="cn-sub lx-hw-wait">${XT.hwLoading}</p></div>
    ${item.text?`<p class="lx-hw-cap">${esc(item.text)}</p>`:''}
    <footer>${onReply?`<button class="cn-btn ghost" data-a="reply">جواب بده</button>`:''}<button class="cn-btn" data-a="close">بستن ♡</button></footer></div>`;
  document.body.appendChild(el);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('open')));
  let res;const closed=new Promise(r=>res=r);let raf=0,gone=false;
  const close=()=>{if(gone)return;gone=true;cancelAnimationFrame(raf);el.classList.remove('open');setTimeout(()=>{el.remove();res();},380);};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;close();if(b.dataset.a==='reply')onReply&&onReply();});
  try{
    const r=await get('hw='+encodeURIComponent(item.id));const j=r.ok?await r.json():null;if(!j||!j.img)throw 0;
    const img=new Image();img.src=j.img;await img.decode();
    el.querySelector('.lx-hw-wait').remove();
    raf=writeIn(el.querySelector('canvas'),img,id=>raf=id);
  }catch{const w=el.querySelector('.lx-hw-wait');if(w)w.textContent=XT.hwFailed;}
  return closed;
}
/** Finds the lines (bands of ink rows) and reveals each from right to left. Tap to finish. */
function writeIn(cv,img,setRaf){
  const W=img.naturalWidth,H=img.naturalHeight;cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  const probe=document.createElement('canvas');probe.width=W;probe.height=H;const pc=probe.getContext('2d',{willReadFrequently:true});pc.drawImage(img,0,0);
  const a=pc.getImageData(0,0,W,H).data;const rows=new Float32Array(H);
  for(let y=0;y<H;y++){let s=0;for(let x=3,i=y*W*4+3;x<W*4;x+=16,i+=16)s+=a[i];rows[y]=s;}
  const max=Math.max(...rows)||1;const bands=[];let start=-1,gap=0;
  for(let y=0;y<H;y++){const ink=rows[y]>max*.04;
    if(ink){if(start<0)start=y;gap=0;}else if(start>=0&&++gap>Math.max(6,H*.012)){bands.push([start,y-gap+1]);start=-1;gap=0;}}
  if(start>=0)bands.push([start,H]);
  // merge thin slivers (dots, diacritics) into neighbours, pad each band
  const lines=[];for(const b of bands){const last=lines[lines.length-1];if(last&&(b[1]-b[0]<H*.025||b[0]-last[1]<H*.01))last[1]=b[1];else lines.push([...b]);}
  if(!lines.length)lines.push([0,H]);
  const pad=Math.round(H*.012);lines.forEach((l,i)=>{l[0]=Math.max(0,l[0]-pad);l[1]=Math.min(H,l[1]+pad);if(i)l[0]=Math.max(l[0],lines[i-1][1]);});
  lines[lines.length-1][1]=H;
  const per=Math.max(.7,Math.min(1.8,9/lines.length));let t0=performance.now(),done=false;
  cv.addEventListener('click',()=>done=true);
  const frame=now=>{
    const t=(now-t0)/1000,k=done?lines.length:t/per;ctx.clearRect(0,0,W,H);
    lines.forEach(([y0,y1],i)=>{const p=Math.max(0,Math.min(1,k-i));if(p<=0)return;
      const e=1-Math.pow(1-p,1.6),w=Math.ceil(W*e),x=W-w;
      ctx.drawImage(img,x,y0,w,y1-y0,x,y0,w,y1-y0);});
    if(k<lines.length)setRaf(requestAnimationFrame(frame));
  };
  return requestAnimationFrame(frame);
}

// ════════════════════════ The giver's phone ════════════════════════
let giverTimer=0,giverOn=false,giverTogether=false;
/**
 * Presence + lantern meeting on the giver's phone (needs the admin key saved by the admin tab).
 * One POST /api/admin {action:'here'} every 60 s while visible; 'away' when hidden.
 */
export function startGiverPresence({onTogether,onLanternsMeet,toast=(t,i)=>ui.toast(t,i)}={}){
  if(giverOn)return;giverOn=true;
  const key=()=>{try{return localStorage.getItem('daily-nesa-giver-key')||'';}catch{return '';}};
  const send=async(action,keepalive=false)=>{if(!key())return null;
    try{const r=await fetch('/api/admin',{method:'POST',keepalive,headers:{'Content-Type':'application/json','x-admin':key()},body:JSON.stringify({action})});return r.ok?await r.json():null;}catch{return null;}};
  const tick=async()=>{clearTimeout(giverTimer);if(document.visibilityState==='hidden')return;
    const j=await send('here');
    if(j){if(j.together!==giverTogether){giverTogether=j.together;onTogether&&onTogether(j.together);if(j.together)toast(XT.together,'🤍');}
      const l=j.lantern;if(l&&l.mine&&l.theirs&&read(KEYS.meet,null)!==l.date){write(KEYS.meet,l.date);onLanternsMeet&&onLanternsMeet({date:l.date,mine:l.mine,theirs:l.theirs});}}
    giverTimer=setTimeout(tick,60000);};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick();
    else{clearTimeout(giverTimer);send('away',true);if(giverTogether){giverTogether=false;onTogether&&onTogether(false);}}});
  tick();
}

// ════════════════════════ Handwriting cleanup (giver's phone, on device) ════════════════════════
/**
 * Loads a photo and prepares it. Returns {render({threshold,ink}) -> canvas, export() -> {dataUrl,bytes,width,height}}.
 * Steps: honour EXIF rotation, grayscale, estimate the paper's uneven lighting (block-wise bright envelope,
 * smoothed and upsampled), divide it out, turn paper transparent with a soft threshold, tint the ink, crop to the ink,
 * resize. Re-encoding through canvas drops EXIF/GPS; the server also strips every metadata chunk.
 */
export async function prepareHandwriting(file,{maxSide=1400}={}){
  let src;
  try{src=await createImageBitmap(file,{imageOrientation:'from-image'});}
  catch{src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file);});}
  const sw=src.width||src.naturalWidth,sh=src.height||src.naturalHeight,sc=Math.min(1,maxSide/Math.max(sw,sh));
  const W=Math.max(1,Math.round(sw*sc)),H=Math.max(1,Math.round(sh*sc));
  const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(src,0,0,W,H);if(src.close)src.close();
  const d=ctx.getImageData(0,0,W,H).data;const g=new Float32Array(W*H);
  for(let i=0,p=0;p<g.length;i+=4,p++)g[p]=.299*d[i]+.587*d[i+1]+.114*d[i+2];
  // lighting: bright envelope per block, then a 3x3 smooth, then bilinear upsample
  const B=Math.max(16,Math.round(Math.max(W,H)/40)),bw=Math.ceil(W/B),bh=Math.ceil(H/B);const blk=new Float32Array(bw*bh);
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){const vals=[];
    for(let y=by*B;y<Math.min(H,(by+1)*B);y+=2)for(let x=bx*B;x<Math.min(W,(bx+1)*B);x+=2)vals.push(g[y*W+x]);
    vals.sort((a,b)=>a-b);blk[by*bw+bx]=vals[Math.floor(vals.length*.9)]||255;}
  const sm=new Float32Array(bw*bh);
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){let s=0,n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<bw&&Y<bh){s+=blk[Y*bw+X];n++;}}sm[y*bw+x]=Math.max(30,s/n);}
  const norm=new Float32Array(W*H);
  for(let y=0;y<H;y++){const fy=Math.min(bh-1.001,Math.max(0,y/B-.5)),y0=Math.floor(fy),ty=fy-y0,y1=Math.min(bh-1,y0+1);
    for(let x=0;x<W;x++){const fx=Math.min(bw-1.001,Math.max(0,x/B-.5)),x0=Math.floor(fx),tx=fx-x0,x1=Math.min(bw-1,x0+1);
      const bg=(sm[y0*bw+x0]*(1-tx)+sm[y0*bw+x1]*tx)*(1-ty)+(sm[y1*bw+x0]*(1-tx)+sm[y1*bw+x1]*tx)*ty;
      norm[y*W+x]=g[y*W+x]/bg;}}
  let last=null;
  const render=({threshold=.5,ink='#3a2346'}={})=>{
    const thr=.62+.3*threshold,soft=.1;const col=hex(ink);
    const out=new ImageData(W,H);const o=out.data;let x0=W,y0=H,x1=-1,y1=-1;
    for(let p=0,i=0;p<norm.length;p++,i+=4){const a=Math.max(0,Math.min(1,(thr-norm[p])/soft));
      if(a>0){o[i]=col[0];o[i+1]=col[1];o[i+2]=col[2];o[i+3]=Math.round(a*255);
        if(a>.25){const x=p%W,y=(p/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}}
    const full=document.createElement('canvas');full.width=W;full.height=H;full.getContext('2d').putImageData(out,0,0);
    if(x1<0){x0=0;y0=0;x1=W-1;y1=H-1;}
    const pad=Math.round(Math.max(W,H)*.02);x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(W-1,x1+pad);y1=Math.min(H-1,y1+pad);
    last={full,crop:[x0,y0,x1-x0+1,y1-y0+1]};
    const pv=document.createElement('canvas');pv.width=last.crop[2];pv.height=last.crop[3];
    pv.getContext('2d').drawImage(full,...last.crop,0,0,pv.width,pv.height);return pv;
  };
  const exportPng=(maxW=900)=>{
    if(!last)render();
    for(let mw=maxW;mw>=360;mw=Math.round(mw*.8)){
      const [x,y,w,h]=last.crop,s=Math.min(1,mw/w,1600/h);const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*s));cv.height=Math.max(1,Math.round(h*s));
      const cx=cv.getContext('2d');cx.imageSmoothingQuality='high';cx.drawImage(last.full,x,y,w,h,0,0,cv.width,cv.height);
      const dataUrl=cv.toDataURL('image/png');const bytes=Math.floor((dataUrl.length-22)*3/4);
      if(bytes<=500*1024)return {dataUrl,bytes,width:cv.width,height:cv.height};
    }
    return null;
  };
  return {render,export:exportPng,width:W,height:H};
}
function hex(h){const m=/^#?([0-9a-f]{6})$/i.exec(h||'');const n=parseInt(m?m[1]:'3a2346',16);return [n>>16&255,n>>8&255,n&255];}

// ════════════════════════ Admin tab sections ════════════════════════
const INKS=['#3a2346','#1d2a4a','#5a2a3a','#2b2b2b','#6b3f8f'];
/**
 * Renders the extras inside the admin "ارتباط" tab. api(method,body) is the admin fetch helper,
 * data the GET /api/admin answer, reload() refreshes the tab, status(text,err) shows a line.
 */
export function renderAdminExtras(el,{api,data,reload,status,name='من'}){
  ensureCss();
  const qa=data.qa||{date:istDate()},lan=data.lantern||{},letters=data.letters||[];
  el.innerHTML=`
    <h3>${data.nesaHere?'🟢 نسا الان توی اپه':'⚪ نسا الان توی اپ نیست'}</h3>
    <h3>💭 ${XT.qTitle}</h3>
    <div class="lx-ad-card"><p class="lx-q sm">${esc(questionFor(qa.date))}</p>
      ${qa.mine&&qa.theirs?`<div class="lx-reveal dark"><div class="lx-note a"><small>${XT.qYou}</small><p>${esc(qa.mine)}</p></div><div class="lx-note b"><small>نسا</small><p>${esc(qa.theirs)}</p></div></div>`
        :`<textarea data-x="qa" rows="3" maxlength="500" placeholder="${XT.qPlaceholder}">${esc(qa.mine||'')}</textarea>
          <p class="ad-note">${qa.theirsAnswered?'نسا جواب داده 🙈 جوابش بعد از جواب تو باز می‌شه':'نسا هنوز جواب نداده'}${qa.mine?' · جوابت ثبت شده':''}</p>
          <button class="ad-main sm" data-x="qa-send">${qa.mine?'ویرایش جواب':'ثبت جواب'}</button>`}
      ${(data.qaPast||[]).length?`<details class="lx-ad-past"><summary>${XT.qArchive}</summary>${archiveHtml(data.qaPast,'نسا')}</details>`:''}</div>
    <h3>🏮 ${XT.lanTitle}</h3>
    <div class="lx-ad-card">${lan.mine?`<p>فانوس امروزت: «${esc(lan.mine)}»</p><p class="ad-note">${lan.theirsReleased?`فانوس نسا: «${esc(lan.theirs||'')}»`:'نسا هنوز فانوسش رو رها نکرده'}</p>`
      :`<div class="ad-row"><input type="text" data-x="wish" maxlength="120" placeholder="${XT.lanPlaceholder}"><button class="ad-main sm" data-x="lan">رها کن</button></div>
        <p class="ad-note">${lan.theirsReleased?'نسا امروز یه فانوس رها کرده؛ آرزوش بعد از فانوس تو معلوم می‌شه':'روزی یه فانوس'}</p>`}</div>
    <h3>✉️ ${XT.lTitle}</h3>
    <div class="lx-ad-card">
      <div class="ad-seg" data-x="lkind">${LETTER_KINDS.map((k,i)=>`<button data-v="${k.id}" class="${i?'':'on'}">${k.icon} ${k.title||'دلخواه'}</button>`).join('')}</div>
      <input type="text" data-x="ltitle" maxlength="40" placeholder="عنوان (برای «دلخواه» لازمه)">
      <textarea data-x="ltext" rows="5" maxlength="4000" placeholder="متن نامه… (تا ۴۰۰۰ حرف)"></textarea>
      <button class="ad-main sm" data-x="lsave">بذارش توی پاکت‌ها</button>
      <div class="cn-ad-inbox" style="margin-top:10px">${letters.length?letters.map(l=>`<div class="cn-ad-item"><i>${kindOf(l.kind).icon}</i><div><b>${esc(l.title)}</b>
        <small>${l.opened?'باز شد ✓ '+new Date(l.opened).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'هنوز مهر و مومه'}</small></div><button data-ldel="${l.id}">حذف</button></div>`).join(''):'<p class="cn-ad-empty">هنوز نامه‌ای نذاشتی</p>'}</div></div>
    <h3>✍️ دست‌خط</h3>
    <div class="lx-ad-card">
      <p class="ad-note">از یه نامه‌ی دست‌نویس عکس بگیر. همین‌جا روی گوشی تمیز می‌شه (نور یکدست، کاغذ شفاف، اطلاعات مکان و EXIF پاک) و بعد برای نسا می‌ره.</p>
      <label class="ad-btn lx-file"><b>📷 انتخاب عکس</b><input type="file" accept="image/*" data-x="file" hidden></label>
      <div data-x="hwui" hidden>
        <div class="lx-hw-prev"></div>
        <label class="ad-label">حساسیت: <output data-x="thout">۵۰</output></label><input type="range" min="0" max="100" value="50" data-x="th">
        <div class="cn-ad-colors" data-x="inks"><span>رنگ جوهر</span>${INKS.map((c,i)=>`<button data-ink="${c}" class="${i?'':'on'}" style="background:${c}"></button>`).join('')}</div>
        <input type="text" data-x="cap" maxlength="200" placeholder="یه جمله زیرش (اختیاری)" style="margin-top:8px">
        <p class="ad-note" data-x="size"></p>
        <button class="ad-main" data-x="hwsend">بفرست برای نسا ✍️</button>
      </div>
    </div>`;
  const $=k=>el.querySelector(`[data-x="${k}"]`);
  let lkind='sad',hw=null,th=.5,ink=INKS[0],pend=0;
  const redraw=()=>{if(!hw)return;cancelAnimationFrame(pend);pend=requestAnimationFrame(()=>{const pv=hw.render({threshold:th,ink});const box=el.querySelector('.lx-hw-prev');box.innerHTML='';box.appendChild(pv);
    const ex=hw.export();$('size').textContent=ex?`${fa(ex.width)}×${fa(ex.height)} · ${fa(Math.round(ex.bytes/1024))} KB`:'خیلی بزرگه، حساسیت رو کم کن';});};
  $('file')?.addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;$('hwui').hidden=false;el.querySelector('.lx-hw-prev').textContent='…';
    try{hw=await prepareHandwriting(f);redraw();}catch{status('این عکس باز نشد',true);}});
  $('th')?.addEventListener('input',e=>{th=e.target.value/100;$('thout').textContent=fa(e.target.value);redraw();});
  el.addEventListener('click',async e=>{
    const inkB=e.target.closest('[data-ink]');if(inkB){ink=inkB.dataset.ink;$('inks').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===inkB));redraw();return;}
    const seg=e.target.closest('[data-x="lkind"] button');if(seg){lkind=seg.dataset.v;$('lkind').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===seg));return;}
    const del=e.target.closest('[data-ldel]');if(del){if(!confirm('این نامه حذف بشه؟'))return;try{await api('POST',{action:'letter-delete',id:del.dataset.ldel});reload();}catch{status('نشد',true);}return;}
    const b=e.target.closest('[data-x]');if(!b||b.tagName==='INPUT'||b.tagName==='TEXTAREA')return;const x=b.dataset.x;
    try{
      if(x==='qa-send'){const t=$('qa').value.trim();if(!t)return;await api('POST',{action:'qa',text:t});status('جوابت ثبت شد 💭');reload();}
      else if(x==='lan'){const w=$('wish').value.trim();if(!w)return;await api('POST',{action:'lantern',wish:w});status('فانوست رها شد 🏮');reload();}
      else if(x==='lsave'){const text=$('ltext').value.trim(),title=$('ltitle').value.trim();if(!text||(lkind==='custom'&&!title)){status('متن (و برای دلخواه، عنوان) لازمه',true);return;}
        await api('POST',{action:'letter',kind:lkind,title,text});status('نامه توی پاکت‌ها گذاشته شد ✉️');reload();}
      else if(x==='hwsend'){const ex=hw&&hw.export();if(!ex){status('اول یه عکس انتخاب کن',true);return;}b.disabled=true;
        await api('POST',{action:'drop',kind:'handwriting',image:ex.dataUrl,text:$('cap').value.trim()});status('دست‌خطت رفت ✍️');hw=null;reload();}
    }catch(err){status(err&&err.status===409?'قبلاً ثبت شده':'نشد، دوباره امتحان کن',true);b.disabled=false;}
  });
}
