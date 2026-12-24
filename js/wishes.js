// Shooting-star wishes: a dreamy sheet to write a wish, and a starry sky of all saved wishes.
// Storage: localStorage 'daily-nesa-wishes' = [{text, date}] (date = ISO string).

// ───────────── texts (edit freely) ─────────────
const WISH_TEXT={
  title:'یه آرزو کن ✨',
  sub:'یه ستاره‌ی دنباله‌دار گرفتی! آرزوت رو بنویس، من می‌فرستمش بالا.',
  placeholder:'آرزوم اینه که…',
  send:'بفرستش به آسمون',
  later:'بعداً',
  saved:'آرزوت رفت بالا، پیش ستاره‌ها 🌠',
  skyTitle:'آسمون آرزوهات',
  skySub:'روی هر ستاره بزن تا آرزوش رو بخونی',
  skyEmpty:'هنوز آرزویی نکردی. شب‌ها حواست به ستاره‌های دنباله‌دار باشه ✨',
  close:'بستن',
};

const KEY='daily-nesa-wishes';
const MAX_LEN=220;

let cssDone=false;
function css(){if(cssDone)return;cssDone=true;
  const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/wishes.css',import.meta.url).href;document.head.appendChild(l);}

const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const faDate=iso=>{try{return new Date(iso).toLocaleDateString('fa-IR',{day:'numeric',month:'long'});}catch{return'';}};

/** All saved wishes, oldest first: [{text, date}]. */
export function listWishes(){
  try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(w=>w&&typeof w.text==='string'):[];}catch{return[];}
}
function saveWish(text){
  const w={text:text.slice(0,MAX_LEN),date:new Date().toISOString()};
  const all=listWishes();all.push(w);try{localStorage.setItem(KEY,JSON.stringify(all));}catch{}
  return w;
}

function starsInto(box,n,seed=5){
  let s=seed;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<n;i++){const d=el('i','wsh-dot');d.style.left=(rnd()*100)+'%';d.style.top=(rnd()*100)+'%';
    const z=1+rnd()*2;d.style.width=d.style.height=z+'px';d.style.animationDelay=(-rnd()*4)+'s';d.style.animationDuration=(2+rnd()*3)+'s';box.appendChild(d);}
}

function closeSheet(root){root.classList.remove('wsh-show');setTimeout(()=>root.remove(),420);}

/**
 * Opens the "make a wish" sheet. Resolves to the saved {text,date}, or null when dismissed.
 */
export function openWish({title=WISH_TEXT.title,sub=WISH_TEXT.sub}={}){
  css();
  return new Promise(resolve=>{
    const root=el('div','wsh-sheet');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.dir='rtl';
    const back=el('div','wsh-back');const card=el('div','wsh-card');const sky=el('div','wsh-sky');starsInto(sky,40);
    const star=el('div','wsh-star','🌠');const h=el('h3','wsh-title',title);const p=el('p','wsh-sub',sub);
    const ta=el('textarea','wsh-input');ta.maxLength=MAX_LEN;ta.placeholder=WISH_TEXT.placeholder;ta.rows=3;
    const row=el('div','wsh-row');const go=el('button','wsh-go',WISH_TEXT.send);const later=el('button','wsh-later',WISH_TEXT.later);
    go.type=later.type='button';go.disabled=true;
    row.append(go,later);card.append(sky,star,h,p,ta,row);root.append(back,card);document.body.appendChild(root);
    requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('wsh-show')));
    setTimeout(()=>{try{ta.focus({preventScroll:true});}catch{}},380);
    ta.addEventListener('input',()=>{go.disabled=!ta.value.trim();});
    let done=false;
    const finish=v=>{if(done)return;done=true;
      if(v){card.classList.add('wsh-sent');h.textContent=WISH_TEXT.saved;setTimeout(()=>closeSheet(root),1100);}else closeSheet(root);
      resolve(v);};
    go.addEventListener('click',()=>{const t=ta.value.trim();if(t)finish(saveWish(t));});
    later.addEventListener('click',()=>finish(null));
    back.addEventListener('click',()=>finish(null));
    root.addEventListener('keydown',e=>{if(e.key==='Escape')finish(null);});
  });
}

/**
 * A full-screen starry sky; every saved wish is a star you can tap to read. Resolves when closed.
 */
export function showWishes({title=WISH_TEXT.skyTitle,sub=WISH_TEXT.skySub}={}){
  css();
  return new Promise(resolve=>{
    const wishes=listWishes();
    const root=el('div','wsh-sheet wsh-full');root.dir='rtl';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
    const sky=el('div','wsh-sky');starsInto(sky,110,9);
    const head=el('div','wsh-head');head.append(el('h3','wsh-title',title),el('p','wsh-sub',wishes.length?sub:WISH_TEXT.skyEmpty));
    const field=el('div','wsh-field');
    // Lay the wishes out on a loose spiral so they never pile up, then jitter a little.
    let s=17;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    wishes.forEach((w,i)=>{
      const a=i*2.399963+rnd()*.5,r=Math.min(44,10+Math.sqrt(i+1)*11);
      const b=el('button','wsh-wish');b.type='button';b.setAttribute('aria-label',w.text);
      b.style.left=(50+Math.cos(a)*r*.92)+'%';b.style.top=(48+Math.sin(a)*r*.78)+'%';b.style.animationDelay=(i*.12)+'s';
      b.style.setProperty('--wsh-s',(.8+rnd()*.5).toFixed(2));
      b.addEventListener('click',e=>{e.stopPropagation();read(w,b);});field.appendChild(b);});
    const note=el('div','wsh-note');const noteText=el('p','wsh-note-text');const noteDate=el('span','wsh-note-date');note.append(noteText,noteDate);
    const close=el('button','wsh-close',WISH_TEXT.close);close.type='button';
    root.append(sky,field,head,note,close);document.body.appendChild(root);
    requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('wsh-show')));
    let open=null;
    function read(w,b){if(open)open.classList.remove('wsh-on');open=b;b.classList.add('wsh-on');
      noteText.textContent=w.text;noteDate.textContent=faDate(w.date);note.classList.add('wsh-note-show');}
    root.addEventListener('click',e=>{if(e.target===root||e.target===field||e.target===sky){note.classList.remove('wsh-note-show');if(open)open.classList.remove('wsh-on');open=null;}});
    close.addEventListener('click',()=>{closeSheet(root);resolve();});
  });
}
