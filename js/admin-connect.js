// The giver's "ارتباط" tab inside the admin panel: send drops / water / hearts, read Nesa's inbox,
// mood history and settings (name, meeting date, avatar look), and mark this phone as the giver's.
// Talks to /api/admin with header x-admin = ADMIN_KEY, a long random secret the giver pastes once on their phone
// (stored in localStorage 'daily-nesa-giver-key'). The 4-digit PIN only hides the panel; the server never sees it.
import {enablePush,pushState} from './push.js';
import {previewDrop,isGiverDevice,setGiverDevice} from './link.js';
import {MOODS} from './connect-ui.js';
import {renderAdminExtras} from './link-extras.js';

// ─── Texts (edit freely) ───
const T={
  tab:'ارتباط',
  offline:'سرور ارتباط هنوز وصل نیست. مراحل فایل <b>PUSH-SETUP.md</b> رو انجام بده (Upstash Redis + کلیدها) و دوباره Deploy کن.',
  noKeyEnv:'روی سرور هنوز <b>ADMIN_KEY</b> گذاشته نشده (یا کوتاه‌تر از ۲۴ حرفه). طبق PUSH-SETUP.md بسازش، توی Vercel بذارش و Redeploy کن.',
  keyTitle:'کلید ادمین',
  keyNote:'همون ADMIN_KEY که توی Vercel گذاشتی رو اینجا Paste کن. فقط یه بار روی همین گوشی لازمه و هیچ‌جا نشون داده نمی‌شه.',
  keyWrong:'این کلید با سرور جور نیست.',
  keySave:'ذخیره',keyForget:'فراموش کردن کلید روی این گوشی',
  pairTitle:'وصل کردن گوشی نسا',pairBtn:'ساختن کد اتصال',pairNote:'این کد رو برای نسا بفرست تا توی اپ (نقشه‌ی کرج و استانبول ← «یه کد اتصال داری؟») بنویسه. یه بار مصرفه.',
  pairLeft:m=>`تا ${fa(m)} دقیقه‌ی دیگه معتبره`,pairExpired:'تموم شد، یه کد تازه بساز',copy:'کپی',copied:'کپی شد ✓',
  devices:'گوشی‌های وصل',noDevices:'هنوز هیچ گوشی‌ای وصل نشده',revoke:'قطع کن',revokeAsk:'این گوشی دیگه به پیام‌ها دسترسی نداشته باشه؟',lastSeen:'آخرین بار',
  locked:'زیادی رمز اشتباه زده شده. یه ساعت دیگه دوباره امتحان کن.',
  send:'بفرست برای نسا 🕊️',
  kinds:[['message','پیام'],['flower','گل'],['letter','نامه']],
  phMessage:'یه پیام کوتاه برای نسا…',
  phLetter:'یه نامه‌ی بلند… (تا ۴۰۰۰ حرف)',
  phFlowerNote:'یه جمله کنار گل (اختیاری)',
  sent:'رفت! وقتی نسا اپ رو باز کنه، یه درنای کاغذی براش میاد 🕊️',
  water:'آب بده از راه دور','waterSub':'امروزِ استانبول، فقط یه بار',
  watered:'آب دادی 💧 (وقتی نسا اپ رو باز کنه، میای و آب می‌دی)',already:'امروز قبلاً آب دادی 💧',
  heart:'یه قلب بفرست 💗',heartSub:'برای نسا یه قلب تپنده می‌ره',heartSent:'قلبت رفت 💗',
  preview:'پیش‌نمایش درنا',previewSub:'فقط روی همین گوشی',
  mine:'این گوشیِ منه 📱',mineSub:'دلتنگی‌ها و پیام‌های نسا اینجا اعلان می‌شن',mineOn:'این گوشی مال توئه ✓',mineOff:'دیگه گوشی من نیست',
  needsInstall:'اول سایت رو با Share ← Add to Home Screen نصب کن و از همون آیکون باز کن.',
  pushDenied:'اعلان‌ها برای این اپ خاموشه (Settings ← Notifications).',
  inbox:'صندوق نامه‌ها',inboxEmpty:'هنوز چیزی نیومده. صبور باش 🫶',clear:'پاک کردن صندوق',clearAsk:'همه‌ی پیام‌های صندوق پاک بشه؟',
  ping:'دلش برات تنگ شده 💗',moodOf:(e,l)=>`حالش: ${e} ${l}`,inReplyTo:'در جواب',
  moods:'حال نسا در روزهای اخیر',moodsEmpty:'هنوز حالی ثبت نشده',
  sentTitle:'فرستاده‌ها',seen:'دید ✓✓',notSeen:'هنوز ندیده',unsend:'پس بگیر',unsendAsk:'این یکی پس گرفته بشه؟',
  settings:'تنظیمات',name:'اسمی که نسا می‌بینه',meet:'تاریخ دیدار بعدی',meetClear:'پاک کردن تاریخ',
  look:'قیافه‌ی من توی صحنه',hair:'مو',hairColor:'رنگ مو',outfit:'رنگ لباس',
  hairs:[['short','کوتاه'],['long','بلند'],['bun','گوجه‌ای'],['curly','فرفری']],
  save:'ذخیره‌ی تنظیمات',saved:'ذخیره شد ✓',
  failed:'نشد، دوباره امتحان کن',
  stats:(p,n,g)=>[['دلتنگی‌های نسا',p],['گوشی نسا',n],['گوشی من',g]],
};
const HAIR_COLORS=['#2b1d18','#4a3226','#7a5236','#b88a5a','#d9b98c','#3b3b3b'];
const OUTFIT_COLORS=['#a98ad8','#e7a6c2','#8fc3e8','#9fd6b4','#f3d27a','#2c2433','#f4efe9'];
const KEY='daily-nesa-giver-key';

const fa=n=>Number(n).toLocaleString('fa-IR');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>new Date(t).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const istanbulToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function ensureCss(){if(document.getElementById('cn-css'))return;const l=document.createElement('link');l.id='cn-css';l.rel='stylesheet';l.href=new URL('../css/connect.css',import.meta.url).href;document.head.appendChild(l);}

/**
 * Adds the 5th tab ("ارتباط") to the existing admin panel element built by app.js buildAdmin().
 * opts: {flowers, onClose}   (pinHash is accepted for compatibility and ignored)
 */
export function mountAdminConnect(adminEl,opts={}){
  const tabs=adminEl&&adminEl.querySelector('.ad-tabs');if(!tabs||tabs.querySelector('[data-tab="connect"]'))return;
  ensureCss();
  const b=document.createElement('button');b.dataset.tab='connect';b.textContent=T.tab;tabs.appendChild(b);tabs.classList.add('cn-5');
  const sec=document.createElement('section');sec.className='ad-page';sec.dataset.page='connect';
  const pages=adminEl.querySelectorAll('.ad-page');pages[pages.length-1].after(sec);
  let rendered=false;
  b.addEventListener('click',()=>{adminEl.querySelectorAll('.ad-tabs button,.ad-page').forEach(x=>x.classList.remove('on'));b.classList.add('on');sec.classList.add('on');
    if(!rendered){rendered=true;renderAdminConnect(sec,opts);}else sec.dispatchEvent(new Event('cn-refresh'));});
}

/** Renders the connect tab into a container (works standalone too, e.g. dev/connect.html). */
export function renderAdminConnect(container,{flowers=[],pinHash='',onClose=null}={}){
  ensureCss();
  container.classList.add('cn-ad');
  const key=()=>{try{return localStorage.getItem(KEY)||'';}catch{return '';}};
  const api=async(method,body)=>{
    if(!key())throw Object.assign(new Error('no key'),{status:401,nokey:true});
    const r=await fetch('/api/admin',{method,cache:'no-store',headers:{'Content-Type':'application/json','x-admin':key()},body:body?JSON.stringify(body):undefined});
    let j=null;try{j=await r.json();}catch{}
    if(!r.ok)throw Object.assign(new Error('admin '+r.status),{status:r.status,body:j});
    return j;
  };
  let kind='message',flowerId=flowers[0]&&flowers[0].id,data=null;

  container.innerHTML=`<div class="ad-stats" data-r="stats"></div>
    <div data-r="off" hidden></div>
    <div data-r="main">
      <h3>${T.send.replace(' 🕊️','')}</h3>
      <div class="ad-seg" data-name="cn-kind">${T.kinds.map(([v,l],i)=>`<button data-v="${v}" class="${i?'':'on'}">${l}</button>`).join('')}</div>
      <div class="cn-ad-flowers" data-r="flowers" hidden>${flowers.map((f,i)=>`<button data-fl="${f.id}" class="${i?'':'on'}"><i style="background:radial-gradient(circle at 50% 45%,${f.center} 0 18%,${f.light} 19%,${f.petal} 60%,${f.deep})"></i>${esc(f.fa)}</button>`).join('')}</div>
      <textarea data-r="text" rows="3" maxlength="500" placeholder="${T.phMessage}"></textarea><small class="cn-ad-count" data-r="count"></small>
      <button class="ad-main" data-a="send">${T.send}</button>
      <p class="cn-ad-status" data-r="status"></p>
      <div class="ad-list">
        <button class="ad-btn" data-a="water"><b>💧 ${T.water}</b><small>${T.waterSub}</small></button>
        <button class="ad-btn" data-a="heart"><b>${T.heart}</b><small>${T.heartSub}</small></button>
        <button class="ad-btn" data-a="mine"><b>${T.mine}</b><small data-r="mine">${T.mineSub}</small></button>
        <button class="ad-btn" data-a="preview"><b>🕊️ ${T.preview}</b><small>${T.previewSub}</small></button>
      </div>
      <h3>${T.pairTitle}</h3>
      <button class="ad-btn" data-a="pair" style="width:100%"><b>🔗 ${T.pairBtn}</b><small>${T.pairNote}</small></button>
      <div data-r="code"></div>
      <h3>${T.devices}</h3><div class="cn-ad-inbox" data-r="devices"></div>
      <div data-r="extras"></div>
      <h3>${T.inbox}</h3><div class="cn-ad-inbox" data-r="inbox"></div>
      <h3>${T.moods}</h3><div class="cn-ad-moods" data-r="moods"></div>
      <h3>${T.sentTitle}</h3><div class="cn-ad-inbox" data-r="sent"></div>
      <h3>${T.settings}</h3>
      <label class="ad-label">${T.name}</label><input type="text" data-r="name" maxlength="24" placeholder="من">
      <label class="ad-label">${T.meet}</label><div class="ad-row"><input type="date" data-r="meet"><button class="ad-main sm" data-a="meet-clear" style="background:rgba(255,255,255,.08);color:inherit">✕</button></div>
      <label class="ad-label">${T.look}</label>
      <div class="ad-seg" data-name="cn-hair">${T.hairs.map(([v,l])=>`<button data-v="${v}">${l}</button>`).join('')}</div>
      <div class="cn-ad-colors" data-r="hc"><span>${T.hairColor}</span>${HAIR_COLORS.map(c=>`<button data-c="${c}" style="background:${c}"></button>`).join('')}<input type="color" data-r="hcx"></div>
      <div class="cn-ad-colors" data-r="oc" style="margin-top:8px"><span>${T.outfit}</span>${OUTFIT_COLORS.map(c=>`<button data-c="${c}" style="background:${c}"></button>`).join('')}<input type="color" data-r="ocx"></div>
      <button class="ad-main" data-a="save">${T.save}</button>
      <p class="cn-ad-status" data-r="status2"></p>
      <button class="ad-exit" data-a="forget">${T.keyForget}</button>
    </div>`;
  const $=r=>container.querySelector(`[data-r="${r}"]`);
  const status=(t,err=false,which='status')=>{const el=$(which);el.textContent=t;el.classList.toggle('err',err);clearTimeout(el._t);el._t=setTimeout(()=>el.textContent='',6000);};
  const ta=$('text'),count=$('count');
  const syncKind=()=>{const max=kind==='letter'?4000:500;ta.maxLength=max;ta.rows=kind==='letter'?8:3;
    ta.placeholder=kind==='letter'?T.phLetter:kind==='flower'?T.phFlowerNote:T.phMessage;$('flowers').hidden=kind!=='flower';count.textContent=`${fa(ta.value.length)} / ${fa(max)}`;};
  ta.addEventListener('input',syncKind);syncKind();

  // avatar state
  let look={hair:'short',hairColor:HAIR_COLORS[0],outfit:OUTFIT_COLORS[0]};
  const drawLook=()=>{
    container.querySelectorAll('[data-name="cn-hair"] button').forEach(b=>b.classList.toggle('on',b.dataset.v===look.hair));
    $('hc').querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===look.hairColor));$('hcx').value=look.hairColor;
    $('oc').querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===look.outfit));$('ocx').value=look.outfit;};
  $('hcx').addEventListener('input',e=>{look.hairColor=e.target.value;drawLook();});
  $('ocx').addEventListener('input',e=>{look.outfit=e.target.value;drawLook();});
  drawLook();

  const drawMine=async()=>{const el=$('mine');if(isGiverDevice()){let st='';try{st=await pushState();}catch{}
    el.textContent=T.mineOn+(st==='subscribed'?' · 🔔':'');}else el.textContent=T.mineSub;};
  drawMine();

  function showOff(html){$('off').hidden=false;$('off').innerHTML=html;$('main').hidden=true;$('stats').hidden=true;}
  function showKeyForm(wrong){
    showOff(`<div class="cn-ad-off"><b>${T.keyTitle}</b><br>${T.keyNote}${wrong?`<br><b style="color:#ffb3c0">${T.keyWrong}</b>`:''}</div><label class="ad-label"></label>
      <div class="ad-row"><input type="password" data-r="keyin" autocomplete="off"><button class="ad-main sm" data-a="key">${T.keySave}</button></div>`);
  }
  async function load(){
    try{data=await api('GET');}
    catch(e){
      if(e.status===401)return showKeyForm(!e.nokey);
      if(e.status===429)return showOff(`<div class="cn-ad-off">${T.locked}</div>`);
      if(e.status===503&&e.body&&e.body.error==='not configured')return showOff(`<div class="cn-ad-off">${T.noKeyEnv}</div>`);
      return showOff(`<div class="cn-ad-off">${T.offline}</div>`);
    }
    $('off').hidden=true;$('main').hidden=false;$('stats').hidden=false;
    $('stats').innerHTML=T.stats(fa(data.pings),fa(data.subs.nesa),fa(data.subs.giver)).map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('');
    const sentById=Object.fromEntries(data.sent.map(x=>[x.id,x]));
    $('inbox').innerHTML=data.inbox.length?data.inbox.map(x=>{
      const icon=x.kind==='ping'?'💗':x.kind==='mood'?(MOODS[x.mood]||['🙂'])[0]:'💌';
      const body=x.kind==='ping'?T.ping:x.kind==='mood'?T.moodOf(...(MOODS[x.mood]||['🙂',x.mood])):esc(x.text);
      const re=x.re&&sentById[x.re]?`<q>${T.inReplyTo}: ${esc((sentById[x.re].text||sentById[x.re].flower||'').slice(0,50))}</q>`:'';
      return `<div class="cn-ad-item"><i>${icon}</i><div><b>${body}</b>${re}<small>${when(x.t)}</small></div></div>`;}).join('')+`<button class="ad-exit" data-a="clear">${T.clear}</button>`
      :`<p class="cn-ad-empty">${T.inboxEmpty}</p>`;
    const days=Object.keys(data.moods).sort().reverse().slice(0,21);
    $('moods').innerHTML=days.length?days.map(d=>{const m=MOODS[data.moods[d]]||['·',''];return `<div title="${m[1]}"><i>${m[0]}</i><small>${new Date(d+'T12:00:00').toLocaleDateString('fa-IR',{day:'numeric',month:'short'})}</small></div>`;}).join(''):`<p class="cn-ad-empty">${T.moodsEmpty}</p>`;
    const ic={message:'🕊️',letter:'📜',flower:'🌸',heart:'💗'};
    const fname=id=>(flowers.find(f=>f.id===id)||{}).fa||id;
    $('sent').innerHTML=data.sent.length?data.sent.slice(0,15).map(x=>`<div class="cn-ad-item"><i>${ic[x.kind]||'🕊️'}</i><div><b>${esc(x.kind==='flower'?fname(x.flower)+(x.text?' · '+x.text:''):x.kind==='heart'?'💗':(x.text||'').slice(0,120))}</b>
      <small>${when(x.t)} · ${x.seen?T.seen+' '+when(x.seen):T.notSeen}</small></div>${x.seen?'':`<button data-unsend="${x.id}">${T.unsend}</button>`}</div>`).join(''):`<p class="cn-ad-empty">—</p>`;
    renderAdminExtras($('extras'),{api,data,reload:load,status:(t,e)=>status(t,e)});
    const devs=data.devices||[];
    $('devices').innerHTML=devs.length?devs.map(d=>`<div class="cn-ad-item"><i>📱</i><div><b>${esc(d.label||'—')}</b><small>${when(d.created)} · ${T.lastSeen} ${when(d.last||d.created)}</small></div><button data-revoke="${d.id}">${T.revoke}</button></div>`).join(''):`<p class="cn-ad-empty">${T.noDevices}</p>`;
    const s=data.settings||{};
    $('name').value=s.giverName&&s.giverName!=='من'?s.giverName:'';
    $('meet').value=s.meetDate||'';
    if(s.avatar)look={...look,...s.avatar};drawLook();
  }
  container.addEventListener('cn-refresh',load);
  let codeTimer=0;
  function showCode(code,expires){
    clearInterval(codeTimer);const pretty=code.slice(0,4)+'-'+code.slice(4);
    const draw=()=>{const m=Math.ceil((expires-Date.now())/60000);
      if(m<=0){clearInterval(codeTimer);$('code').innerHTML=`<div class="cn-ad-code"><small>${T.pairExpired}</small></div>`;return;}
      const sm=$('code').querySelector('small');if(sm)sm.textContent=T.pairLeft(m);};
    $('code').innerHTML=`<div class="cn-ad-code"><b>${pretty}</b><small></small><br><button class="ad-main sm" data-a="copy" data-code="${pretty}" style="margin-top:8px">${T.copy}</button></div>`;
    draw();codeTimer=setInterval(draw,15000);
  }

  container.addEventListener('click',async e=>{
    const seg=e.target.closest('.ad-seg button');
    if(seg){const g=seg.parentElement;g.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===seg));
      if(g.dataset.name==='cn-kind'){kind=seg.dataset.v;syncKind();}
      if(g.dataset.name==='cn-hair'){look.hair=seg.dataset.v;}
      return;}
    const fl=e.target.closest('[data-fl]');
    if(fl){flowerId=fl.dataset.fl;$('flowers').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===fl));return;}
    const col=e.target.closest('[data-c]');
    if(col){if(col.parentElement.dataset.r==='hc')look.hairColor=col.dataset.c;else look.outfit=col.dataset.c;drawLook();return;}
    const rv=e.target.closest('[data-revoke]');
    if(rv){if(!confirm(T.revokeAsk))return;try{await api('POST',{action:'revoke',id:rv.dataset.revoke});load();}catch{status(T.failed,true);}return;}
    const un=e.target.closest('[data-unsend]');
    if(un){if(!confirm(T.unsendAsk))return;try{await api('POST',{action:'unsend',id:un.dataset.unsend});load();}catch{status(T.failed,true);}return;}
    const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='send'){
      const text=ta.value.trim();if(kind!=='flower'&&!text){ta.focus();return;}
      b.disabled=true;
      try{await api('POST',{action:'drop',kind,text,flower:kind==='flower'?flowerId:undefined});ta.value='';syncKind();status(T.sent);load();}
      catch{status(T.failed,true);}finally{b.disabled=false;}
    }else if(a==='water'){
      try{const r=await api('POST',{action:'water',date:istanbulToday()});status(r.already?T.already:T.watered);}catch{status(T.failed,true);}
    }else if(a==='heart'){
      try{await api('POST',{action:'heart'});status(T.heartSent);load();}catch{status(T.failed,true);}
    }else if(a==='mine'){
      if(isGiverDevice()&&!confirm(T.mineOff+'؟')){return;}
      if(isGiverDevice()){setGiverDevice(false);drawMine();return;}
      setGiverDevice(true);drawMine();
      try{const st=await enablePush({role:'giver',adminKey:key()});
        if(st==='needs-install')status(T.needsInstall,true);else if(st==='denied')status(T.pushDenied,true);
        else if(st==='subscribed')status(T.mineOn);load();drawMine();}
      catch{status(T.failed,true);}
    }else if(a==='preview'){
      onClose&&onClose();setTimeout(()=>previewDrop(kind==='flower'?{kind:'flower',flower:flowerId,text:ta.value.trim()}:{kind,text:ta.value.trim()||undefined,t:Date.now()}),300);
    }else if(a==='clear'){
      if(!confirm(T.clearAsk))return;try{await api('POST',{action:'clear-inbox'});load();}catch{status(T.failed,true);}
    }else if(a==='meet-clear'){$('meet').value='';}
    else if(a==='save'){
      try{await api('POST',{action:'settings',giverName:$('name').value.trim()||'من',meetDate:$('meet').value||'',avatar:look});status(T.saved,false,'status2');}
      catch{status(T.failed,true,'status2');}
    }else if(a==='key'){
      const v=(($('keyin')||{}).value||'').trim();if(!v)return;
      try{localStorage.setItem(KEY,v);}catch{}load();
    }else if(a==='forget'){
      try{localStorage.removeItem(KEY);}catch{}showKeyForm(false);
    }else if(a==='pair'){
      b.disabled=true;
      try{const r=await api('POST',{action:'pair-code'});showCode(r.code,r.expires);}catch{status(T.failed,true);}finally{b.disabled=false;}
    }else if(a==='copy'){
      const c=b.dataset.code;try{await navigator.clipboard.writeText(c);b.textContent=T.copied;}catch{}
    }
  });
  load();
}
