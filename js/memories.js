// Keepsakes Nesa makes herself: one line about her day and one photo of the day,
// kept next to that day's pressed flower.

// ─────────── EDITABLE TEXT ───────────
const T={
  kicker:'یادگاری',
  title:'یه خط از امروزت',
  sub:'امروز چی شد؟ فقط یه خط کافیه، برای این‌که بعداً یادت بمونه.',
  placeholder:'مثلاً: امروز زیر بارون یه چای خیلی خوب خوردم…',
  preview:'این‌جوری تو دفترت نوشته می‌شه:',
  previewEmpty:'جای نوشته‌ی امروز…',
  saved:'ذخیره شد ✓',
  photoTitle:'عکس امروز',
  photoEmpty:'یه عکس از امروز',
  camera:'📷 دوربین',
  gallery:'🖼 گالری',
  removePhoto:'حذف عکس',
  processing:'یه لحظه…',
  photoError:'عکس ذخیره نشد 🥺 یه بار دیگه امتحان کن',
  pressedLabel:'گل خشک‌شده‌ی این روز',
  noFlower:'این روز هنوز گلش شکوفا نشده 🌱',
  done:'تموم شد 🤍',
  dayLabel:n=>`روز ${Number(n).toLocaleString('fa-IR')}`,
  addMemory:'＋ یادگاری',
  close:'بستن',
};
// ─────────────────────────────────────

const JOURNAL_KEY='daily-nesa-journal';
export const JOURNAL_MAX=140;
const fa=n=>Number(n).toLocaleString('fa-IR');
const pad=n=>String(n).padStart(2,'0');
export const dateKeyOf=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const prettyDate=k=>{try{return new Date(k+'T12:00:00').toLocaleDateString('fa-IR',{day:'numeric',month:'long'});}catch{return k;}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let cssAdded=false;
export function addMemoriesCss(){if(cssAdded)return;cssAdded=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/memories.css',import.meta.url).href;document.head.appendChild(l);}

// ─────────── journal (localStorage) ───────────
function readJournal(){try{const o=JSON.parse(localStorage.getItem(JOURNAL_KEY)||'{}');return o&&typeof o==='object'?o:{};}catch{return{};}}
/** The journal line for 'YYYY-MM-DD' ('' if none). */
export function journalFor(dateKey){return readJournal()[dateKey]||'';}
/** Saves (or clears, with '') the journal line for a day. */
export function setJournal(dateKey,text){
  const j=readJournal();const t=String(text||'').replace(/\s+/g,' ').trim().slice(0,JOURNAL_MAX);
  if(t)j[dateKey]=t;else delete j[dateKey];
  try{localStorage.setItem(JOURNAL_KEY,JSON.stringify(j));}catch{}
  return t;
}

// ─────────── photos (IndexedDB 'daily-nesa' / 'photos') ───────────
let dbP=null;
function openDb(){
  if(dbP)return dbP;
  if(!('indexedDB' in window))return Promise.reject(new Error('no indexedDB'));
  const ready=db=>{db.onversionchange=()=>{db.close();dbP=null;};return db;};
  dbP=new Promise((res,rej)=>{
    const r=indexedDB.open('daily-nesa');
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('photos'))r.result.createObjectStore('photos');};
    r.onerror=()=>rej(r.error);
    r.onsuccess=()=>{
      const db=r.result;if(db.objectStoreNames.contains('photos'))return res(ready(db));
      // The db exists (another module made it) without our store: bump the version and add it.
      const v=db.version+1;db.close();
      const r2=indexedDB.open('daily-nesa',v);
      r2.onupgradeneeded=()=>{if(!r2.result.objectStoreNames.contains('photos'))r2.result.createObjectStore('photos');};
      r2.onsuccess=()=>res(ready(r2.result));r2.onerror=()=>rej(r2.error);r2.onblocked=()=>rej(new Error('blocked'));
    };
  }).catch(e=>{dbP=null;throw e;});
  return dbP;
}
function tx(mode,fn){return openDb().then(db=>new Promise((res,rej)=>{const t=db.transaction('photos',mode);const st=t.objectStore('photos');const req=fn(st);t.oncomplete=()=>res(req&&req.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);}));}

/** Shrinks an image File to max 1080px, JPEG .82. Returns {blob,w,h}. */
export async function resizePhoto(file,max=1080,q=.82){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
    const w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k));
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
    x.imageSmoothingQuality='high';x.drawImage(img,0,0,w,h);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));
    if(!blob)throw new Error('toBlob failed');
    return{blob,w,h};
  }finally{URL.revokeObjectURL(url);}
}

const urls=new Map();
function dropUrl(k){const u=urls.get(k);if(u){URL.revokeObjectURL(u);urls.delete(k);}}
/** Saves a photo File for a day (resized). Resolves when stored. */
export async function savePhoto(dateKey,file){
  const {blob,w,h}=await resizePhoto(file);
  try{await tx('readwrite',st=>st.put({blob,w,h,at:Date.now()},dateKey));}
  catch(e){ // Older WebKit can't keep Blobs in IndexedDB: store the bytes instead.
    const buf=await blob.arrayBuffer();await tx('readwrite',st=>st.put({buf,type:'image/jpeg',w,h,at:Date.now()},dateKey));}
  dropUrl(dateKey);
}
export async function removePhoto(dateKey){await tx('readwrite',st=>st.delete(dateKey));dropUrl(dateKey);}
/** Promise of an object URL for the day's photo, or null. URLs are cached per day. */
export async function photoFor(dateKey){
  if(urls.has(dateKey))return urls.get(dateKey);
  try{
    const v=await tx('readonly',st=>st.get(dateKey));if(!v)return null;
    const blob=v.blob||(v.buf?new Blob([v.buf],{type:v.type||'image/jpeg'}):null);if(!blob)return null;
    const u=URL.createObjectURL(blob);urls.set(dateKey,u);return u;
  }catch{return null;}
}
async function photoKeys(){try{return(await tx('readonly',st=>st.getAllKeys()))||[];}catch{return[];}}

/** Every day with a journal line or a photo, newest first: [{dateKey,text,hasPhoto}]. */
export async function listMemories(){
  const j=readJournal(),pk=new Set((await photoKeys()).map(String));
  const keys=new Set([...Object.keys(j),...pk]);
  return[...keys].sort().reverse().map(k=>({dateKey:k,text:j[k]||'',hasPhoto:pk.has(k)}));
}

// ─────────── album decoration ───────────
/** Adds a tiny photo and the journal line to a pressed-flower album cell. onOpen(dateKey) makes it tappable. */
export async function decorateAlbumCell(cellEl,dateKey,{onOpen}={}){
  addMemoriesCss();
  const text=journalFor(dateKey),photo=await photoFor(dateKey);
  cellEl.querySelectorAll(':scope > .mm-deco,:scope > .mm-thumb').forEach(e=>e.remove());
  const deco=document.createElement('div');deco.className='mm-deco';
  if(photo){const p=document.createElement('span');p.className='mm-thumb';p.innerHTML=`<img alt="" src="${photo}">`;cellEl.appendChild(p);}
  if(text){const s=document.createElement('p');s.className='mm-snip';s.textContent=text;deco.appendChild(s);}
  else if(onOpen&&!photo){const b=document.createElement('span');b.className='mm-add';b.textContent=T.addMemory;deco.appendChild(b);}
  cellEl.appendChild(deco);
  if(onOpen&&!cellEl.dataset.mmBound){cellEl.dataset.mmBound='1';cellEl.classList.add('mm-tappable');cellEl.addEventListener('click',()=>onOpen(dateKey));}
  return{text,photo};
}

// ─────────── the memory sheet ───────────
let openSheet=null;
/**
 * Opens the day's keepsake sheet: pressed flower + journal line + photo, all editable.
 * opts: {dateKey, flowerCfg, dayNumber, stage?, flowerSrc?, onChange?(dateKey)}
 * Returns a Promise that resolves when it closes.
 */
export function openMemorySheet({dateKey=dateKeyOf(),flowerCfg=null,dayNumber=null,stage=null,flowerSrc=null,onChange=null}={}){
  addMemoriesCss();
  if(openSheet)openSheet.close(true);
  const root=document.createElement('div');root.className='mm-modal';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
  const kicker=[dayNumber?T.dayLabel(dayNumber):null,prettyDate(dateKey)].filter(Boolean).join(' · ');
  const text0=journalFor(dateKey);
  root.innerHTML=`
  <button class="mm-backdrop" aria-label="${T.close}"></button>
  <article class="mm-sheet">
    <i class="mm-grab"></i>
    <button class="mm-close" aria-label="${T.close}">×</button>
    <p class="mm-kicker">${esc(T.kicker)} · ${esc(kicker)}</p>
    <h2 class="mm-title">${esc(T.title)}</h2>
    <div class="mm-row">
      <figure class="mm-pressed">
        <i class="mm-tape"></i>
        <div class="mm-pressed-img">${flowerCfg?'<span class="mm-spin"></span>':`<small>${esc(T.noFlower)}</small>`}</div>
        <figcaption>${flowerCfg?esc(flowerCfg.fa):esc(T.pressedLabel)}</figcaption>
      </figure>
      <figure class="mm-polaroid">
        <i class="mm-tape mm-tape-b"></i>
        <button class="mm-photo" type="button"><span class="mm-photo-empty"><b>📷</b>${esc(T.photoEmpty)}</span></button>
        <div class="mm-photo-acts">
          <label class="mm-chip">${esc(T.camera)}<input type="file" accept="image/*" capture="environment" hidden data-src="camera"></label>
          <label class="mm-chip">${esc(T.gallery)}<input type="file" accept="image/*" hidden data-src="gallery"></label>
          <button class="mm-chip mm-del" type="button" hidden>${esc(T.removePhoto)}</button>
        </div>
      </figure>
    </div>
    <p class="mm-sub">${esc(T.sub)}</p>
    <div class="mm-lined"><textarea class="mm-input" rows="3" maxlength="${JOURNAL_MAX}" placeholder="${esc(T.placeholder)}">${esc(text0)}</textarea></div>
    <div class="mm-meta"><span class="mm-saved"></span><span class="mm-count"></span></div>
    <p class="mm-plabel">${esc(T.preview)}</p>
    <p class="mm-ink"></p>
    <button class="mm-done" type="button">${esc(T.done)}</button>
  </article>`;
  document.body.appendChild(root);
  const $=s=>root.querySelector(s);
  const input=$('.mm-input'),count=$('.mm-count'),ink=$('.mm-ink'),saved=$('.mm-saved'),photoBtn=$('.mm-photo'),del=$('.mm-del');

  // Pressed flower.
  if(flowerCfg){
    const box=$('.mm-pressed-img');
    const put=src=>{box.innerHTML=`<img alt="${esc(flowerCfg.fa)}" src="${src}">`;};
    if(flowerSrc)put(flowerSrc);
    else if(stage)import('./herbarium.js').then(({pressedFlower})=>requestAnimationFrame(()=>{try{put(pressedFlower(stage,flowerCfg));}catch(e){console.error(e);box.innerHTML='';}}));
    else box.innerHTML='<span class="mm-flower-dot"></span>';
  }

  // Journal: autosave as she types.
  let saveT=0;
  const refresh=()=>{const n=[...input.value].length;count.textContent=`${fa(n)} / ${fa(JOURNAL_MAX)}`;count.classList.toggle('mm-near',n>JOURNAL_MAX-20);
    const t=input.value.replace(/\s+/g,' ').trim();ink.textContent=t||T.previewEmpty;ink.classList.toggle('mm-ink-empty',!t);};
  input.addEventListener('input',()=>{refresh();saved.classList.remove('mm-show');clearTimeout(saveT);saveT=setTimeout(()=>{setJournal(dateKey,input.value);saved.textContent=T.saved;saved.classList.add('mm-show');onChange&&onChange(dateKey);},450);});
  refresh();

  // Photo.
  const showPhoto=async()=>{const u=await photoFor(dateKey);
    photoBtn.innerHTML=u?`<img alt="" src="${u}">`:`<span class="mm-photo-empty"><b>📷</b>${esc(T.photoEmpty)}</span>`;photoBtn.classList.toggle('mm-has',!!u);del.hidden=!u;};
  showPhoto();
  photoBtn.addEventListener('click',()=>root.querySelector('input[data-src=gallery]').click());
  root.querySelectorAll('input[type=file]').forEach(inp=>inp.addEventListener('change',async()=>{
    const f=inp.files&&inp.files[0];inp.value='';if(!f)return;
    photoBtn.innerHTML=`<span class="mm-photo-empty"><span class="mm-spin"></span>${esc(T.processing)}</span>`;
    try{await savePhoto(dateKey,f);await showPhoto();photoBtn.classList.remove('mm-develop');void photoBtn.offsetWidth;photoBtn.classList.add('mm-develop');onChange&&onChange(dateKey);}
    catch(e){console.error(e);await showPhoto();saved.textContent=T.photoError;saved.classList.add('mm-show');}
  }));
  del.addEventListener('click',async()=>{await removePhoto(dateKey).catch(()=>{});await showPhoto();onChange&&onChange(dateKey);});

  let done;const closed=new Promise(r=>done=r);
  function close(instant=false){
    if(!root.isConnected)return;clearTimeout(saveT);
    if(setJournal(dateKey,input.value)!==text0)onChange&&onChange(dateKey);
    root.classList.remove('mm-open');openSheet=null;
    setTimeout(()=>root.remove(),instant?0:420);done();
  }
  $('.mm-backdrop').addEventListener('click',()=>close());$('.mm-close').addEventListener('click',()=>close());$('.mm-done').addEventListener('click',()=>close());
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('mm-open')));
  openSheet={close};
  return closed;
}
