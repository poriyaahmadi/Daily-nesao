// Time capsule: Nesa writes a letter to her future self, seals it with wax, and it stays shut until the day she chose.
import {addMemoriesCss} from './memories.js';

// ─────────── EDITABLE TEXT ───────────
const T={
  title:'نامه به نسای آینده',
  sub:'یه چیزی برای خودت بنویس. مهر و موم می‌شه و تا روزی که انتخاب کنی، دیگه باز نمی‌شه.',
  placeholder:'نسای عزیز آینده…',
  when:'کی باز بشه؟',
  day30:'روز ۳۰',
  year:'یک سال دیگه',
  seal:'مهر و مومش کن 🔒',
  sealing:'داره مهر می‌شه…',
  sealedTitle:'نامه‌ت مهر و موم شده',
  sealedSub:d=>`تا ${d} باز نمی‌شه. قول.`,
  countdown:'تا باز شدن:',
  tooEarly:['هنوز زوده 🤫','دست نزن! 😄','صبر کن… ارزششو داره 🤍'],
  readyTitle:'وقتشه! ✨',
  readySub:'نامه‌ای که برای خودت نوشته بودی، منتظرته.',
  breakSeal:'مهر رو بشکن',
  letterHead:d=>`نوشته شده در ${d}`,
  newLetter:'یه نامه‌ی تازه بنویس ✍️',
  close:'بستن',
  sealMark:'ن', // the letter pressed into the wax
};
// ─────────────────────────────────────

const KEY='daily-nesa-capsule';
const fa=n=>Number(n).toLocaleString('fa-IR');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pretty=ts=>new Date(ts).toLocaleDateString('fa-IR',{day:'numeric',month:'long',year:'numeric'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

function read(){try{const c=JSON.parse(localStorage.getItem(KEY)||'null');return c&&c.text?c:null;}catch{return null;}}
function write(c){try{localStorage.setItem(KEY,JSON.stringify(c));}catch{}}

/** {sealed, unlockAt, ready, opened, exists} */
export function capsuleState(now=Date.now()){
  const c=read();if(!c)return{sealed:false,unlockAt:null,ready:false,opened:false,exists:false};
  return{sealed:!c.openedAt,unlockAt:c.unlockAt,ready:!c.openedAt&&now>=c.unlockAt,opened:!!c.openedAt,exists:true};
}

function countdown(ms){
  if(ms<=0)return'';
  const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);
  if(d>=2)return`${fa(d)} روز${h?` و ${fa(h)} ساعت`:''}`;
  if(d===1)return`۱ روز و ${fa(h)} ساعت`;
  if(h)return`${fa(h)} ساعت و ${fa(m)} دقیقه`;
  return`${fa(m)} دقیقه و ${fa(s)} ثانیه`;
}

function envelopeHTML(){return`
  <div class="cp-env">
    <div class="cp-back"></div>
    <div class="cp-paper"><i></i><i></i><i></i><i></i></div>
    <div class="cp-pocket"></div>
    <div class="cp-flap"></div>
    <div class="cp-wax">${['l','r'].map(s=>`<span class="cp-wax-half cp-wax-${s}"><b>${esc(T.sealMark)}</b></span>`).join('')}<i class="cp-drip d1"></i><i class="cp-drip d2"></i><i class="cp-drip d3"></i></div>
  </div>`;}

let current=null;
/**
 * Opens the capsule sheet (write, sealed countdown, or ready to open).
 * opts: {day (1..30), today:'YYYY-MM-DD'} so "روز ۳۰" becomes an absolute date.
 */
export function openCapsule({day=1,today=null}={}){
  addMemoriesCss();
  if(current)current.close(true);
  const root=document.createElement('div');root.className='cp-modal';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
  root.innerHTML=`<button class="cp-backdrop" aria-label="${T.close}"></button><article class="cp-sheet"><button class="cp-close" aria-label="${T.close}">×</button><div class="cp-body"></div></article>`;
  document.body.appendChild(root);
  const body=root.querySelector('.cp-body');
  let timer=0;
  const base=today?new Date(today+'T00:00:00'):new Date(new Date().setHours(0,0,0,0));

  function show(view){clearInterval(timer);body.classList.remove('cp-fade');void body.offsetWidth;body.classList.add('cp-fade');view();}

  // ── write ──
  function compose(){
    const d30=new Date(base);d30.setDate(d30.getDate()+(30-day));
    const yr=new Date(base);yr.setFullYear(yr.getFullYear()+1);
    const opts=[];if(d30>base)opts.push({id:'day30',label:T.day30,at:d30.getTime()});opts.push({id:'year',label:T.year,at:yr.getTime()});
    let pick=opts[0];
    body.innerHTML=`
      <h2 class="cp-title">${esc(T.title)}</h2>
      <p class="cp-sub">${esc(T.sub)}</p>
      <div class="cp-lined"><textarea class="cp-input" rows="7" maxlength="1500" placeholder="${esc(T.placeholder)}"></textarea></div>
      <p class="cp-when">${esc(T.when)}</p>
      <div class="cp-opts">${opts.map((o,i)=>`<button type="button" class="cp-opt${i?'':' cp-on'}" data-i="${i}"><b>${esc(o.label)}</b><small>${pretty(o.at)}</small></button>`).join('')}</div>
      <button type="button" class="cp-go" disabled>${esc(T.seal)}</button>`;
    const input=body.querySelector('.cp-input'),go=body.querySelector('.cp-go');
    body.querySelectorAll('.cp-opt').forEach(b=>b.addEventListener('click',()=>{pick=opts[+b.dataset.i];body.querySelectorAll('.cp-opt').forEach(x=>x.classList.toggle('cp-on',x===b));}));
    input.addEventListener('input',()=>{go.disabled=input.value.trim().length<3;});
    go.addEventListener('click',async()=>{
      const c={text:input.value.trim(),writtenAt:Date.now(),unlockAt:pick.at,unlockLabel:pick.id,openedAt:null};
      write(c);go.disabled=true;go.textContent=T.sealing;await sealAnim(c);
    });
    setTimeout(()=>input.focus({preventScroll:true}),450);
  }

  // ── seal: the letter slides in, the flap closes, the wax drops and squashes ──
  async function sealAnim(c){
    body.innerHTML=`<div class="cp-scene cp-sealing">${envelopeHTML()}</div><p class="cp-caption"></p>`;
    const env=body.querySelector('.cp-env');env.classList.add('cp-open','cp-paper-out');
    await sleep(60);env.classList.remove('cp-paper-out');      // paper slides in
    await sleep(750);env.classList.remove('cp-open');           // flap closes
    await sleep(650);env.classList.add('cp-stamp');             // wax stamps
    await sleep(900);
    const cap=body.querySelector('.cp-caption');cap.textContent=T.sealedSub(pretty(c.unlockAt));cap.classList.add('cp-show');
    await sleep(1300);if(root.isConnected)show(sealed);
  }

  // ── sealed: envelope + live countdown ──
  function sealed(){
    const c=read();
    body.innerHTML=`<h2 class="cp-title">${esc(T.sealedTitle)}</h2>
      <div class="cp-scene"><div class="cp-float">${envelopeHTML()}</div></div>
      <p class="cp-cd-label">${esc(T.countdown)}</p><p class="cp-cd"></p>
      <p class="cp-sub">${esc(T.sealedSub(pretty(c.unlockAt)))}</p><p class="cp-tease"></p>`;
    body.querySelector('.cp-env').classList.add('cp-stamped');
    const cd=body.querySelector('.cp-cd'),tease=body.querySelector('.cp-tease');let n=0;
    body.querySelector('.cp-env').addEventListener('click',e=>{const env=e.currentTarget;env.classList.remove('cp-shake');void env.offsetWidth;env.classList.add('cp-shake');tease.textContent=T.tooEarly[n++%T.tooEarly.length];});
    const tick=()=>{const left=c.unlockAt-Date.now();if(left<=0){show(ready);return;}cd.textContent=countdown(left);};
    tick();timer=setInterval(tick,1000);
  }

  // ── ready: glowing envelope, break the seal ──
  function ready(){
    body.innerHTML=`<h2 class="cp-title">${esc(T.readyTitle)}</h2><p class="cp-sub">${esc(T.readySub)}</p>
      <div class="cp-scene cp-glow"><div class="cp-float">${envelopeHTML()}</div></div>
      <button type="button" class="cp-go">${esc(T.breakSeal)}</button>`;
    const env=body.querySelector('.cp-env');env.classList.add('cp-stamped');
    const go=async()=>{
      if(env.classList.contains('cp-broken'))return;
      const c=read();c.openedAt=Date.now();write(c);
      body.querySelector('.cp-go').disabled=true;
      env.classList.add('cp-broken');await sleep(650);
      env.classList.add('cp-open');await sleep(650);
      env.classList.add('cp-paper-up');await sleep(900);
      if(root.isConnected)show(letter);
    };
    body.querySelector('.cp-go').addEventListener('click',go);env.addEventListener('click',go);
  }

  // ── the letter, written in ink ──
  function letter(){
    const c=read();
    body.innerHTML=`<div class="cp-letter"><p class="cp-lhead">${esc(T.letterHead(pretty(c.writtenAt)))}</p><div class="cp-ink"></div></div>
      <button type="button" class="cp-again">${esc(T.newLetter)}</button>`;
    const ink=body.querySelector('.cp-ink');let i=0;
    c.text.split(/\n/).forEach((ln,li)=>{const p=document.createElement('p');ln.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){p.appendChild(document.createTextNode(w));return;}
      const s=document.createElement('span');s.className='cp-w';s.textContent=w;s.style.animationDelay=(.25+i++*.09).toFixed(2)+'s';p.appendChild(s);});ink.appendChild(p);});
    body.querySelector('.cp-again').addEventListener('click',()=>show(compose));
  }

  function close(instant=false){if(!root.isConnected)return;clearInterval(timer);root.classList.remove('cp-on-screen');current=null;setTimeout(()=>root.remove(),instant?0:420);}
  root.querySelector('.cp-backdrop').addEventListener('click',()=>close());root.querySelector('.cp-close').addEventListener('click',()=>close());

  const st=capsuleState();
  show(!st.exists?compose:st.opened?letter:st.ready?ready:sealed);
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('cp-on-screen')));
  current={close};
  return{close};
}
