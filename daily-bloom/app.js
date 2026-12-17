import {createStage} from './js/stage.js';
import {flowers} from './js/data.js';



const messages = [
  'کاش می‌تونستی خودت رو از چشم آدمایی ببینی که واقعاً دوستت دارن. احتمالاً خیلی بیشتر از چیزی که فکر می‌کنی به خودت افتخار می‌کردی.',
  'یه نسخه خیلی قشنگ‌تر از زندگی هنوز منتظرته. عجله نکن، ولی دست از ساختنش هم برندار.',
  'گزارش امروز: یک گل زیبا به دستت رسید. دلیلش؟ چون ظاهراً بعضیا زیادی خاصن و باید روزانه بهشون یادآوری بشه! 😂',
  'بعضی چیزا رو نمی‌شه با کلمه توضیح داد؛ مثل ارزش حضور بعضی آدما. این گل هم یکی از همون توضیح‌های کوچیکه.',
  'امیدوارم زندگی برات پر از گل‌هایی باشه که هیچ‌وقت پژمرده نمی‌شن؛ از اون خوشحالی‌هایی که حتی بعد از گذشت زمان هم قشنگی‌شون باقی می‌مونه.',
  'امیدوارم امروز یه اتفاق کوچیک بیفته که بی‌دلیل لبخند بیاد روی لبت. از اون اتفاقایی که کل روزتو قشنگ‌تر می‌کنه.',
  'لازم نیست هر روز فوق‌العاده باشی. همین که با وجود همه‌چیز ادامه می‌دی، خودش خیلی ارزشمنده.',
  'تو از اون آدمایی هستی که حتی وقتی خودشون حواسشون نیست، می‌تونن حال یه نفر دیگه رو خوب کنن. امیدوارم دنیا هم همین‌قدر باهات مهربون باشه.',
  'یه روزایی فقط باید به خودت افتخار کنی؛ نه به خاطر کاری که کردی، فقط به خاطر آدمی که هستی.',
  'امیدوارم هیچ‌وقت اون قسمت قشنگ و پرانرژی وجودت رو به خاطر سختی‌های زندگی خاموش نکنی.',
  'اگه امروز کسی بهت نگفت چقدر دوست‌داشتنی‌ای، بدون حداقل یه نفر هست که اینو می‌دونه. :)',
  'امیدوارم امروزت به اندازه خودت قشنگ باشه. البته استاندارد بالایی گذاشتی! 😂',
  'این گل رو بهونه کردم که بگم حواسم هست که یه آدم فوق‌العاده توی این دنیا وجود داره. همین.',
  'امیدوارم هیچ‌وقت برای دوست‌داشتنی بودن، خودت رو شبیه چیزی که نیستی نکنی. همون خود واقعی‌ات کافیه.',
  'امیدوارم هیچ‌وقت خودت رو با سرعت زندگی بقیه مقایسه نکنی. مسیر تو مال خودته و قرار نیست شبیه هیچ‌کس دیگه‌ای باشه.',
  'حتی روزایی که خودت رو دوست نداری، باز هم لایق محبت، آرامش و اتفاقای خوبی.',
  'امیدوارم یه روز به عقب نگاه کنی و ببینی چقدر از چیزایی که یه زمانی فقط آرزوشون رو داشتی، واقعی شدن.',
  'نذار ترس از اشتباه کردن جلوی تجربه‌کردن چیزای جدید رو بگیره. زندگی برای امتحان کردن هم هست.',
  'امیدوارم همیشه جرئت انتخاب چیزایی رو داشته باشی که واقعاً خوشحالت می‌کنن، نه فقط چیزایی که ازت انتظار دارن.',
  'یه روزی می‌رسه که بابت همین روزایی که الان داری پشت سر می‌ذاری، به خودت افتخار می‌کنی.',
  'لطفاً امروز به اندازه کافی آب بخور، غذا بخور و به خودت سخت نگیر. این دستور رسمی مدیریت گل‌هاست! 🌷',
  'این گل هیچ انتظاری ازت نداره؛ نه جواب می‌خواد، نه توضیح، نه حتی تشکر. فقط اومده خوشحالت کنه.',
  'اگه امروز روز خوبی نبود، اشکال نداره. فردا دوباره امتحان می‌کنیم. ما که عجله‌ای نداریم!',
  'یه یادآوری کوچیک: تو اجازه داری خوشحال باشی، استراحت کنی، بخندی و گاهی هم کلاً هیچ کاری نکنی!',
  'امیدوارم امروز انقدر اتفاقای خوب برات بیفته که آخر شب ندونی کدومش رو اول تعریف کنی.',
  'امیدوارم همیشه توی زندگیت جایی برای چیزای کوچیک و قشنگ داشته باشی؛ یه آهنگ خوب، یه قهوه دلچسب، یه غروب قشنگ و یه عالمه لبخند.',
  'امیدوارم همیشه آدمایی دور و برت باشن که لازم نباشه پیششون وانمود کنی حالت خوبه.',
  'یه وقتایی به خودت یادآوری کن که تو هم به اندازه تمام آدمایی که دوستشون داری، ارزش توجه و مراقبت داری.',
  'امیدوارم یه روز معمولی، یه اتفاق غیرمنتظره بیفته و تبدیل بشه به یکی از قشنگ‌ترین خاطراتت.',
  'زندگی رو فقط برای رسیدن به مقصد زندگی نکن؛ وسط مسیر هم کلی چیز قشنگ هست که ارزش دیدن دارن.'
];

const STORAGE_KEY = 'daily-bloom-cycle-v1';
const CARE_STORAGE_KEY = 'daily-nesa-flower-care-v1';
const pad = n => String(n).padStart(2,'0');
function dateKey(d=new Date()){ return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function dayNumber(key){ const [y,m,d]=key.split('-').map(Number); return Math.floor(Date.UTC(y,m-1,d)/86400000); }
function seeded(seed){let x=seed|0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffled(arr,rand){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function getToday(){
  const today=dateKey(); let state;
  try{state=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');}catch{}
  if(!state || !state.startDate){state={startDate:today,cycle:0,flowerOrder:[],messageOrder:[]};}
  const elapsed=Math.max(0,dayNumber(today)-dayNumber(state.startDate));
  const cycle=Math.floor(elapsed/30);
  if(cycle!==state.cycle || !state.flowerOrder?.length){
    const rng=seeded(dayNumber(today)+cycle*991);
    const rest=shuffled(flowers.slice(2).map(f=>f.id),rng);
    state.cycle=cycle; state.flowerOrder=['peony','lily',...rest];
    state.messageOrder=shuffled(messages.map((_,i)=>i),seeded(dayNumber(today)+cycle*1777));
    // Day one always opens with the first approved message; the rest are shuffled.
    state.messageOrder=[0,...state.messageOrder.filter(i=>i!==0)];
  }
  localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  const day=(elapsed%30)+1;
  const flower=flowers.find(f=>f.id===state.flowerOrder[day-1])||flowers[0];
  const messageIndex=state.messageOrder[day-1]??(day-1);
  return {day,flower,message:messages[messageIndex],today};
}

const todayInfo=getToday();
// Preview helpers: ?flower=rose shows another flower without touching saved progress.
const params=new URLSearchParams(location.search);
const previewId=params.get('flower');
if(previewId&&flowers.some(f=>f.id===previewId))todayInfo.flower=flowers.find(f=>f.id===previewId);
const {day,flower,message,today}=todayInfo;
const bloomFor=w=>.42+.58*Math.min(4,w||0)/4;
let stage=null;
document.getElementById('day-count').textContent=`DAY ${pad(day)} / 30`;
document.getElementById('flower-number').textContent=pad(day);
document.getElementById('flower-name').textContent=flower.fa;
document.getElementById('date-label').textContent='یه گل برای امروز، یه گل برای نسا';
document.getElementById('letter-day').textContent=pad(day);
document.getElementById('letter-message').textContent=message;

// Care progress is stored separately from the original flower-cycle data.
// This keeps the existing 30-day sequence and all previous daily messages intact.
let careStore={days:{},completed:[],badges:[]};
try{const saved=JSON.parse(localStorage.getItem(CARE_STORAGE_KEY)||'null');if(saved&&typeof saved==='object')careStore={...careStore,...saved,days:saved.days||{},completed:saved.completed||[],badges:saved.badges||[]};}catch{}
const todayCareKey=today;
if(!careStore.days[todayCareKey])careStore.days[todayCareKey]={flowerId:flower.id,water:0,completed:false,noteUnlocked:false};
let todayCare=careStore.days[todayCareKey];
if(todayCare.flowerId!==flower.id)todayCare={flowerId:flower.id,water:0,completed:false,noteUnlocked:false};
careStore.days[todayCareKey]=todayCare;
const rewardNotes=[
'می‌دونی قشنگ‌ترین قسمت مراقبت چیه؟ اینکه با حوصله به چیزی فرصت رشد می‌دی. امیدوارم همین مهربونی همیشه سهم خودت هم باشه. ♡',
'بعضی شکوفه‌ها با چند قطره آب باز می‌شن؛ بعضی لبخندها هم با یه توجه کوچیک. امیدوارم امروز سهم تو از دنیا پر از همین لحظه‌ها باشه.',
'تو امروز ثابت کردی چیزهای قشنگ با مراقبت ساخته می‌شن. برای آرزوهای خودت هم همین‌قدر وقت و عشق کنار بذار.',
'این گل به خاطر تو شکوفا شد؛ امیدوارم هر چیزی که توی دلت کاشتی هم به قشنگ‌ترین شکل ممکن رشد کنه.',
'یه یادآوری کوچیک از طرف باغ: لازم نیست همیشه قوی باشی. حتی گل‌ها هم برای شکوفه زدن به مراقبت نیاز دارن.',
'چه خوب که برای یک گل وقت گذاشتی. امیدوارم آدم‌هایی هم کنارت باشن که بدون درخواست، حواسشون به حال دلت باشه.',
'هر قطره‌ای که دادی، یه قدم به شکوفایی نزدیک‌ترش کرد. قدم‌های کوچیک توی زندگی خودت رو هم دست‌کم نگیر.',
'امروز یه گل رو خوشحال کردی. امیدوارم دنیا هم به وقتش با اتفاق‌های کوچیک و دوست‌داشتنی خوشحالت کنه.',
'رشد همیشه یک‌دفعه اتفاق نمی‌افته؛ گاهی فقط باید هر روز کمی مراقبت کرد. تو اینو قشنگ انجام دادی.',
'این شکوفه یه نشونه کوچیکه که توجه و مهربونی بی‌اثر نمی‌مونن. حتی وقتی نتیجه‌شون دیر دیده می‌شه.',
'امیدوارم هیچ‌وقت برای مراقبت از خودت احساس عذاب وجدان نکنی. تو هم به اندازه این گل سزاوار توجهی.',
'امروز باغبان خوبی بودی! حالا نوبت خودته که کمی به خودت استراحت و حال خوب هدیه بدی.',
'بعضی چیزهای قشنگ با عجله به دست نمیان. ممنون که به این گل فرصت دادی با ریتم خودش باز بشه.',
'اگه روزی حس کردی پیشرفتت کنده، این گل رو یادت بیار؛ رشدهای قشنگ گاهی از چند قطره ساده شروع می‌شن.',
'این گل کامل شد، اما مهربونی تو قرار نیست به همین‌جا ختم بشه. با خودت هم مهربون بمون.',
'امیدوارم همیشه جایی برای ذوق‌های کوچیک داشته باشی؛ مثل دیدن یک گل که با دست‌های تو شکوفا شده.',
'تو به این گل آب دادی و اون بهت یک شکوفه هدیه داد. کاش زندگی هم همین‌قدر قشنگ جواب مهربونی‌هات رو بده.',
'قرار نیست همه روزها آفتابی باشن. مهم اینه که حتی روزهای معمولی هم می‌تونن با کمی توجه قشنگ‌تر بشن.',
'این شکوفه رو به افتخار صبر و حوصله‌ات نگه دار. چیزهای ارزشمند با مراقبت مداوم قشنگ‌تر می‌شن.',
'امروز یک کار کوچیک رو تا آخر انجام دادی. به همین قدم‌های ساده افتخار کن؛ خیلی بیشتر از چیزی که فکر می‌کنی مهمن.',
'گل‌ها با آب رشد می‌کنن و آدم‌ها با محبت. امیدوارم هر دو به اندازه کافی نصیب تو بشه.',
'یک شکوفه دیگه به باغت اضافه شد؛ یک بهانه دیگه برای لبخند. همین لحظه‌های کوچیک رو جمع کن.',
'گاهی بهترین هدیه اینه که کسی بی‌هیچ انتظاری حواسش بهت باشه. این یادداشت هم از همون جنس هدیه‌هاست.',
'به خودت یادآوری کن که لازم نیست برای دوست‌داشتنی بودن کاری انجام بدی. همین که خودتی، کافیه.',
'چه خوب که این گل رو تنها نذاشتی. امیدوارم هیچ‌وقت توی روزهای سخت، خودت رو تنها نذاری.',
'هر شکوفه پایان یک مسیر کوچیکه و شروع یک خاطره تازه. امیدوارم مسیرهای پیش روت پر از اتفاق‌های خوب باشن.',
'تو امروز با چند قطره آب، یک اتفاق قشنگ ساختی. برای خوشحال کردن خودت هم منتظر اتفاق بزرگ نمون.',
'باغت داره بزرگ‌تر می‌شه؛ درست مثل ظرفیتت برای ساختن روزهای قشنگ. به خودت فرصت بده.',
'این گل رو ببین؛ برای شکوفا شدن لازم نبود شبیه گل دیگه‌ای باشه. تو هم لازم نیست شبیه هیچ‌کس باشی.',
'آخرین یادداشت این مجموعه: امیدوارم همیشه چیزی برای مراقبت کردن، چیزی برای ذوق کردن و کسی برای دوست داشتن داشته باشی. ♡'
];
function saveCare(){try{localStorage.setItem(CARE_STORAGE_KEY,JSON.stringify(careStore));}catch{}}
function faNum(n){return Number(n).toLocaleString('fa-IR');}
function showToast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('show'),2400);}
function getEarnedBadges(){const n=careStore.completed.length;const all=[{id:'first',title:'اولین شکوفه',desc:'اولین گلت رو به شکوفایی کامل رسوندی.',icon:'✿',unlocked:n>=1},{id:'seven',title:'باغبان مهربون',desc:'از ۷ گل با حوصله مراقبت کردی.',icon:'❀',unlocked:n>=7},{id:'thirty',title:'باغبان حرفه‌ای',desc:'۳۰ گل رو در باغ نسا شکوفا کردی.',icon:'✧',unlocked:n>=30}];return all;}
function updateCareUI(){const water=todayCare.water||0,percent=Math.min(100,water*25),done=!!todayCare.completed;document.getElementById('care-percent').textContent=faNum(percent)+'٪';document.getElementById('care-fill').style.width=percent+'%';document.getElementById('water-dose').textContent=faNum(water)+' / ۴';document.getElementById('care-stage').textContent=done?'شکوفایی کامل':water===0?'هنوز آب نخورده':water===1?'جوانه بیدار شده':water===2?'گل در حال باز شدنه':'در آستانه شکوفایی';const status=document.getElementById('care-status');status.textContent=done?'کاملاً شاداب':water===0?'به آب نیاز داره':'داره جون می‌گیره';status.classList.toggle('is-full',done);document.getElementById('care-hint').textContent=done?'مراقبت امروزت رو عالی انجام دادی.':'هر بار آب دادن، گل رو یک قدم جلوتر می‌بره.';document.getElementById('water-button-title').textContent=done?'گل امروز شکوفا شد':'نسا، به گل آب بده';document.getElementById('water-button-subtitle').textContent=done?'یادداشت جایزه‌ات آماده‌ست':'بذار نسا خودش از گل مراقبت کنه';document.getElementById('water-button').disabled=done;document.getElementById('water-button').classList.toggle('is-done',done);document.getElementById('badge-count').textContent=faNum(getEarnedBadges().filter(b=>b.unlocked).length);document.getElementById('open-reward-note').hidden=!todayCare.noteUnlocked;}
function openModal(id){const el=document.getElementById(id);el.classList.add('open');el.setAttribute('aria-hidden','false');}
function closeModal(id){const el=document.getElementById(id);el.classList.remove('open');el.setAttribute('aria-hidden','true');}
function openBadges(){const badges=getEarnedBadges();document.getElementById('badges-summary').textContent=`تا امروز ${faNum(careStore.completed.length)} گل رو به شکوفایی رسوندی.`;document.getElementById('badge-list').innerHTML=badges.map(b=>`<div class="badge-item ${b.unlocked?'':'locked'}"><span class="badge-item-icon">${b.icon}</span><div><strong>${b.title}</strong><small>${b.desc}</small></div><em>${b.unlocked?'دریافت شد':'قفل'}</em></div>`).join('');openModal('badges-modal');}
function showReward(noteIndex,badge){document.getElementById('reward-description').textContent='گل امروزت با مراقبت تو به شکوفایی کامل رسید. این شکوفه و یادداشتش برای تو می‌مونه.';document.getElementById('earned-badge-title').textContent=badge?badge.title:'شکوفه کامل';document.getElementById('reward-note-text').textContent=rewardNotes[noteIndex%rewardNotes.length];openModal('reward-modal');}
function waterFlower(){
  if(todayCare.completed||waterFlower.busy)return;
  waterFlower.busy=true;
  const button=document.getElementById('water-button');button.disabled=true;button.classList.add('is-active');
  if(navigator.vibrate)navigator.vibrate(12);
  todayCare.water=Math.min(4,(todayCare.water||0)+1);
  const isFinal=todayCare.water===4;let rewardData=null;
  if(isFinal){
    todayCare.completed=true;todayCare.noteUnlocked=true;
    const before=careStore.completed.length;careStore.completed.push({date:todayCareKey,flowerId:flower.id});
    const newly=getEarnedBadges().find(b=>b.unlocked&&!careStore.badges.includes(b.id));if(newly)careStore.badges.push(newly.id);
    const noteIndex=before%rewardNotes.length;todayCare.rewardNoteIndex=noteIndex;rewardData={noteIndex,badge:newly||null};
  }
  saveCare();
  const finish=()=>{
    updateCareUI();waterFlower.busy=false;button.classList.remove('is-active');
    if(!todayCare.completed)button.disabled=false;
    if(navigator.vibrate)navigator.vibrate(isFinal?[20,60,30]:15);
    if(rewardData)showReward(rewardData.noteIndex,rewardData.badge);
    else{const tips=['جوانه بیدار شد؛ یه کم دیگه آب می‌خواد.','آفرین! گل داره کم‌کم باز می‌شه.','فقط یک نوبت دیگه تا شکوفایی کامل مونده!'];showToast(tips[todayCare.water-1]);}
  };
  (stage?stage.water(bloomFor(todayCare.water),isFinal):Promise.resolve()).then(finish);
}
document.getElementById('water-button').addEventListener('click',waterFlower);
document.getElementById('badge-button').addEventListener('click',openBadges);
document.getElementById('open-reward-note').addEventListener('click',()=>{if(todayCare.noteUnlocked)showReward(todayCare.rewardNoteIndex??0,null)});
document.getElementById('close-reward').addEventListener('click',()=>closeModal('reward-modal'));
document.getElementById('reward-close-action').addEventListener('click',()=>closeModal('reward-modal'));
document.getElementById('close-badges').addEventListener('click',()=>closeModal('badges-modal'));
document.getElementById('reward-modal').addEventListener('click',e=>{if(e.target.dataset.closeReward)closeModal('reward-modal')});
document.getElementById('badges-modal').addEventListener('click',e=>{if(e.target.dataset.closeBadges)closeModal('badges-modal')});
updateCareUI();



// ─────────── flower meaning, intro, letter, garden, sound, snapshot, countdown ───────────
const meanings={
  peony:'پیونی نماد خوشبختی، عشقِ بی‌دریغ و زندگیِ پربرکته؛ گلی که هرچی بیشتر باز می‌شه، قشنگ‌تر می‌شه.',
  lily:'لیلیوم یعنی پاکی، آرامش و یه شروع تازه. عطرش می‌تونه یه اتاق رو پر از حال خوب کنه.',
  rose:'رز قرمز زبونِ قدیمیِ دوست‌داشتنه؛ احترام، شور و دلبستگی، همه توی یه گل.',
  tulip:'لاله یعنی عشقِ کامل و بهاری که همیشه دوباره برمی‌گرده.',
  sunflower:'آفتابگردون همیشه رو به نوره؛ نماد امید، وفاداری و شادیِ گرم.',
  orchid:'ارکیده نماد ظرافت، زیباییِ کمیاب و قدرتی آروم و بی‌صداست.',
  daisy:'بابونه یعنی سادگی، معصومیت و شادیِ بی‌دلیل؛ از اون خوشحالی‌های کوچیک و واقعی.',
  hydrangea:'هورتانسیا یعنی قدردانی؛ از دلی که بدون توضیح، همه‌چیز رو می‌فهمه.',
  lavender:'اسطوخودوس نماد آرامش و وفاداریه؛ مثل یه نفسِ عمیق بعد از یه روز شلوغ.',
  cherry:'شکوفه گیلاس یادآوری می‌کنه که لحظه‌های قشنگ رو باید همین الان دید و نگه داشت.',
  iris:'زنبق پیام‌آورِ امید، خِرَد و خبرهای خوبه.',
  carnation:'میخک نماد محبتِ پایدار و دلیه که فراموش نمی‌کنه.',
  gerbera:'ژربرا یعنی سرزندگی و انرژی؛ لبخندی که به همه سرایت می‌کنه.',
  magnolia:'ماگنولیا نماد وقار و استقامته؛ زیبایی‌ای که از درون میاد.',
  ranunculus:'آلاله با این همه گلبرگِ تودرتو یعنی: «تو جذاب‌تر از چیزی هستی که فکر می‌کنی.»',
  gardenia:'گاردنیا نماد دوست‌داشتنِ پنهون و لطافتِ پاکه.',
  dahlia:'کوکب نماد مهربونیِ پایدار و وقاره، حتی وسط همه تغییرها.',
  poppy:'شقایق یعنی رؤیا، یادِ عزیز و آرامشی که بعد از طوفان میاد.',
  freesia:'فریزیا نماد اعتماد و دوستیه؛ عطری که آدم رو یاد یه نفر خاص می‌ندازه.',
  anemone:'آنمون یعنی انتظارِ قشنگ و امید به چیزهای خوبی که در راهن.',
  calla:'شیپوری نماد زیباییِ باشکوه و آرامشیه که به خودش مطمئنه.',
  gladiolus:'گلایل یعنی قدرتِ شخصیت، صداقت و پشتکار.',
  hyacinth:'سنبل نماد بازیگوشی، بهار و شروعِ دوباره‌ست.',
  sweetpea:'نخود شیرین یعنی «ممنون برای همه لحظه‌های قشنگی که ساختی.»',
  camellia:'کاملیا نماد ستایش و عشقیه که با حوصله مراقبت می‌کنه.',
  zinnia:'زینیا یعنی دوستی‌ای که با گذر زمان کمرنگ نمی‌شه، پررنگ‌تر می‌شه.',
  forget:'فراموشم مکن همونیه که اسمش می‌گه: یادِ تو همیشه می‌مونه.',
  chrysanthemum:'داوودی نماد شادی، خوش‌بینی و عمرِ طولانیه.',
  bird:'استرلیتزیا نماد آزادی و شگفتیه؛ مثل پرنده‌ای که از بالا دنیا رو قشنگ‌تر می‌بینه.',
  bluebell:'گل زنگوله‌ای یعنی فروتنی، وفاداری و صدای آرومِ مهربونی.',
};
document.getElementById('flower-en').textContent=flower.en;
const swatch=f=>`radial-gradient(circle at 38% 32%,${f.light} 0%,${f.petal} 45%,${f.deep} 100%)`;

function openSheet(id){openModal(id);}
function openInfo(){
  document.getElementById('info-swatch').style.background=swatch(flower);
  document.getElementById('info-en').textContent=flower.en.toUpperCase();
  document.getElementById('info-title').textContent=flower.fa;
  document.getElementById('info-meaning').textContent=meanings[flower.id]||'';
  document.getElementById('info-day').textContent=faNum(day);
  openSheet('info-modal');
}
document.getElementById('flower-info-button').addEventListener('click',openInfo);
document.getElementById('close-info').addEventListener('click',()=>closeModal('info-modal'));
document.getElementById('info-modal').addEventListener('click',e=>{if(e.target.dataset.closeInfo)closeModal('info-modal')});

// Garden: every day of the current cycle, bloomed, received or still on its way.
function openGarden(){
  let cyc={};try{cyc=JSON.parse(localStorage.getItem('daily-bloom-cycle-v1')||'{}');}catch{}
  const order=cyc.flowerOrder||flowers.map(f=>f.id);
  const start=cyc.startDate?dayNumber(cyc.startDate)+(cyc.cycle||0)*30:dayNumber(today)-(day-1);
  const keyOf=n=>{const d=new Date(n*86400000);return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;};
  let bloomed=0;
  const cells=order.map((id,i)=>{
    const f=flowers.find(x=>x.id===id)||flowers[0],n=i+1,care=careStore.days[keyOf(start+i)];
    const st=n>day?'locked':care&&care.completed&&care.flowerId===id?'bloomed':'received';if(st==='bloomed')bloomed++;
    return `<div class="g-cell ${st} ${n===day?'today':''}"><b>${faNum(n)}</b><i class="bloom" style="background:${swatch(f)}"></i><span>${st==='locked'?'؟':f.fa}</span></div>`;
  }).join('');
  document.getElementById('garden-grid').innerHTML=cells;
  document.getElementById('garden-summary').textContent=`${faNum(day)} گل از ۳۰ رسیده و ${faNum(bloomed)} تاش با مراقبت تو کامل شکوفا شده.`;
  openSheet('garden-modal');
}
document.getElementById('garden-button').addEventListener('click',openGarden);
document.getElementById('close-garden').addEventListener('click',()=>closeModal('garden-modal'));
document.getElementById('garden-modal').addEventListener('click',e=>{if(e.target.dataset.closeGarden)closeModal('garden-modal')});

// Letter: the envelope opens, then the note slides out.
const letterModal=document.getElementById('letter-modal');
const LETTER_READ='daily-nesa-letter-read';
function openLetter(){letterModal.classList.add('open');letterModal.setAttribute('aria-hidden','false');setTimeout(()=>letterModal.classList.add('opened'),120);
  try{localStorage.setItem(LETTER_READ,today);}catch{}document.getElementById('letter-button').classList.add('read');sound.paper();}
function closeLetter(){letterModal.classList.remove('opened');setTimeout(()=>{letterModal.classList.remove('open');letterModal.setAttribute('aria-hidden','true');},380);}
try{if(localStorage.getItem(LETTER_READ)===today)document.getElementById('letter-button').classList.add('read');}catch{}
document.getElementById('letter-button').addEventListener('click',openLetter);
document.getElementById('close-letter').addEventListener('click',closeLetter);
letterModal.addEventListener('click',e=>{if(e.target.dataset.close)closeLetter();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){closeLetter();['reward-modal','badges-modal','info-modal','garden-modal'].forEach(closeModal);}});

// Soft synthesized sound: a water pour and a little chime. No audio files needed.
const sound=(()=>{
  let ctx=null,on=true;try{on=localStorage.getItem('daily-nesa-sound')!=='off';}catch{}
  const btn=document.getElementById('sound-button');btn.classList.toggle('muted',!on);
  const ac=()=>{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(C)ctx=new C();}if(ctx&&ctx.state==='suspended')ctx.resume();return ctx;};
  function pour(sec){const c=on&&ac();if(!c)return;const len=c.sampleRate*sec,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(.6+.4*Math.sin(i/c.sampleRate*40));
    const src=c.createBufferSource();src.buffer=buf;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1400;f.Q.value=.7;
    const g=c.createGain();const t=c.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.3);g.gain.setValueAtTime(.07,t+sec-.4);g.gain.linearRampToValueAtTime(0,t+sec);
    src.connect(f).connect(g).connect(c.destination);src.start();}
  function chime(notes=[880,1108.7,1318.5]){const c=on&&ac();if(!c)return;notes.forEach((fr,i)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.13;o.type='sine';o.frequency.value=fr;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.06,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);o.connect(g).connect(c.destination);o.start(t);o.stop(t+1.5);});}
  function paper(){const c=on&&ac();if(!c)return;const len=c.sampleRate*.25,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);const s=c.createBufferSource();s.buffer=buf;const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const g=c.createGain();g.gain.value=.05;s.connect(f).connect(g).connect(c.destination);s.start();}
  btn.addEventListener('click',()=>{on=!on;btn.classList.toggle('muted',!on);try{localStorage.setItem('daily-nesa-sound',on?'on':'off');}catch{}if(on){ac();chime([1318.5]);}});
  return{pour,chime,paper,unlock:ac};
})();
document.getElementById('water-button').addEventListener('click',()=>{if(!stage||waterFlower.busy||todayCare.completed)return;sound.unlock();const T=stage.timing;setTimeout(()=>sound.pour(T.pourEnd-T.pourStart),T.pourStart*1000);setTimeout(()=>sound.chime(todayCare.completed?[784,987.8,1174.7,1568]:[1046.5,1318.5]),T.total*1000-600);},true);

// Photo of the bouquet: share sheet on phones, download elsewhere.
document.getElementById('snap-button').addEventListener('click',async()=>{
  if(!stage)return;sound.chime([1568]);
  const url=stage.snapshot();const name=`daily-nesa-day-${pad(day)}.png`;
  try{const blob=await (await fetch(url)).blob();const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Daily Nesa'});return;}}catch(e){if(e&&e.name==='AbortError')return;}
  const a=document.createElement('a');a.href=url;a.download=name;a.click();showToast('عکس دسته‌گل ذخیره شد ♡');
});

// Countdown to the next flower (midnight, local time).
const toFa=s=>String(s).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
function tickCountdown(){const now=new Date(),next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);const ms=next-now;
  const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000);document.getElementById('countdown').textContent=`گل بعدی ${toFa(pad(h))}:${toFa(pad(m))}`;
  if(ms<1500)setTimeout(()=>location.reload(),2000);}
tickCountdown();setInterval(tickCountdown,20000);

// ─────────── stage + opening ───────────
const INTRO_KEY='daily-nesa-intro-seen';
let showIntro=!previewId;try{showIntro=showIntro&&localStorage.getItem(INTRO_KEY)!==today;}catch{}
if(params.has('intro'))showIntro=true;
try{
  stage=createStage(document.getElementById('scene'),flower,{seed:day,intro:showIntro,bloom:bloomFor(previewId&&params.get('water')?Number(params.get('water')):todayCare.water)});
  const mood=stage.setTimeOfDay(new Date().getHours());document.body.classList.add('tod-'+mood);
  if(params.has('debug'))window.__stage=stage;
}catch(err){console.error(err);showIntro=false;showToast('نمایش سه‌بعدی روی این دستگاه بارگذاری نشد.');}
document.getElementById('intro-day').textContent=`DAY ${pad(day)} · A FLOWER FOR YOU`;
document.getElementById('intro-flower').textContent=flower.fa;
const intro=document.getElementById('intro');
document.getElementById('intro-open').addEventListener('click',()=>{
  intro.classList.remove('show');intro.setAttribute('aria-hidden','true');try{localStorage.setItem(INTRO_KEY,today);}catch{}
  sound.unlock();sound.chime([659.3,784,987.8,1318.5]);if(navigator.vibrate)navigator.vibrate(15);
  stage&&stage.reveal();
});
const sceneHint=document.querySelector('.scene-hint');
document.getElementById('scene').addEventListener('pointerdown',()=>sceneHint.classList.add('hide'),{once:true});
window.addEventListener('load',()=>setTimeout(()=>{document.getElementById('loading').classList.add('done');if(showIntro){intro.classList.add('show');intro.setAttribute('aria-hidden','false');}},450));
if('serviceWorker' in navigator){window.addEventListener('load',async()=>{try{navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!window.__dailyNesaReloaded){window.__dailyNesaReloaded=true;window.location.reload();}});const reg=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});reg.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{});});}catch{}});}
