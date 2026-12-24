import {createStage} from './js/stage.js';
import {flowers} from './js/data.js';
import {CITY,SPECIAL_DATES,greeting,DAILY_NOTES,SECRETS,YALDA} from './js/texts.js';
import {eventFor,upcoming} from './js/events.js';
import {fetchWeather,seasonOf} from './js/sky.js';
import {initFeatures,gardenPlants} from './js/features.js';
import {setAccent,showInstallGuide} from './js/ui.js';
import {seasonFor,seasonWrap} from './js/season.js';
import {unboxedToday} from './js/unbox.js';
import {mountAdminConnect} from './js/admin-connect.js';
import {MEANINGS as meanings} from './js/meanings.js';
import {WRAP_STYLES} from './js/bouquet.js';
import {LOOKS} from './js/character.js';
import {pushState,enablePush,disablePush,sendTestPush} from './js/push.js';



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
  return {day,flower,message:messages[messageIndex],today,cycle:state.cycle||0};
}

const todayInfo=getToday();
// Preview helpers: ?flower=rose shows another flower without touching saved progress.
const params=new URLSearchParams(location.search);
const previewId=params.get('flower');
if(previewId&&flowers.some(f=>f.id===previewId))todayInfo.flower=flowers.find(f=>f.id===previewId);
const {day,flower,message,today,cycle}=todayInfo;
const SEASON=seasonFor(cycle);
let F=null;                      // everything in js/features.js, once the stage is up
setAccent(flower);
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
if(previewId&&params.has('water')){const w=Math.max(0,Math.min(4,Number(params.get('water'))||0));todayCare={...todayCare,water:w,completed:w>=4,noteUnlocked:w>=4};}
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
function saveCare(){if(previewId)return;try{localStorage.setItem(CARE_STORAGE_KEY,JSON.stringify(careStore));}catch{}}
function faNum(n){return Number(n).toLocaleString('fa-IR');}
function showToast(text,icon='✿',ms=2600){const el=document.getElementById('toast');document.getElementById('toast-text').textContent=text;document.getElementById('toast-icon').textContent=icon;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('show'),ms);}
function getEarnedBadges(){const n=careStore.completed.length;const all=[{id:'first',title:'اولین شکوفه',desc:'اولین گلت رو به شکوفایی کامل رسوندی.',icon:'✿',unlocked:n>=1},{id:'seven',title:'باغبان مهربون',desc:'از ۷ گل با حوصله مراقبت کردی.',icon:'❀',unlocked:n>=7},{id:'thirty',title:'باغبان حرفه‌ای',desc:'۳۰ گل رو در باغ نسا شکوفا کردی.',icon:'✧',unlocked:n>=30}];return all;}
function updateCareUI(){const water=todayCare.water||0,percent=Math.min(100,water*25),done=!!todayCare.completed;document.getElementById('care-percent').textContent=faNum(percent)+'٪';document.getElementById('care-fill').style.width=percent+'%';document.getElementById('water-dose').textContent=faNum(water)+' / ۴';document.getElementById('care-stage').textContent=done?'شکوفایی کامل':water===0?'هنوز آب نخورده':water===1?'جوانه بیدار شده':water===2?'گل در حال باز شدنه':'در آستانه شکوفایی';const status=document.getElementById('care-status');status.textContent=done?'کاملاً شاداب':water===0?'به آب نیاز داره':'داره جون می‌گیره';status.classList.toggle('is-full',done);document.getElementById('care-hint').textContent=done?'مراقبت امروزت رو عالی انجام دادی.':'هر بار آب دادن، گل رو یک قدم جلوتر می‌بره.';document.getElementById('water-button-title').textContent=done?'گل امروز شکوفا شد':'نسا، به گل آب بده';document.getElementById('water-button-subtitle').textContent=done?'یادداشت جایزه‌ات آماده‌ست':'بذار نسا خودش از گل مراقبت کنه';document.getElementById('water-button').disabled=done;document.getElementById('water-button').classList.toggle('is-done',done);document.getElementById('badge-count').textContent=faNum(getEarnedBadges().filter(b=>b.unlocked).length);document.getElementById('open-reward-note').hidden=!todayCare.noteUnlocked;}
function openModal(id){const el=document.getElementById(id);el.classList.add('open');el.setAttribute('aria-hidden','false');}
function closeModal(id){const el=document.getElementById(id);el.classList.remove('open');el.setAttribute('aria-hidden','true');}
function openBadges(){const badges=getEarnedBadges();document.getElementById('badges-summary').textContent=`تا امروز ${faNum(careStore.completed.length)} گل رو به شکوفایی رسوندی.`;document.getElementById('badge-list').innerHTML=badges.map(b=>`<div class="badge-item ${b.unlocked?'':'locked'}"><span class="badge-item-icon">${b.icon}</span><div><strong>${b.title}</strong><small>${b.desc}</small></div><em>${b.unlocked?'دریافت شد':'قفل'}</em></div>`).join('');openModal('badges-modal');}
function showReward(noteIndex,badge){document.getElementById('reward-description').textContent='گل امروزت با مراقبت تو به شکوفایی کامل رسید. این شکوفه و یادداشتش برای تو می‌مونه.';document.getElementById('earned-badge-title').textContent=badge?badge.title:'شکوفه کامل';document.getElementById('reward-note-text').textContent=rewardNotes[noteIndex%rewardNotes.length];openModal('reward-modal');}
// ─────────── the day's setup: event, golden flower, wrap, Nesa's look ───────────
const now=new Date();
const event=(params.get('event')||eventFor(now)||'').replace(/^none$/,'')||null;
const isGolden=params.has('golden')||seeded(dayNumber(today)*7+3)()<1/12;
const LS={get(k,d=null){try{const v=localStorage.getItem(k);return v==null?d:v;}catch{return d;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const WRAP_KEY='daily-nesa-wrap',LOOK_KEY='daily-nesa-look',SECRET_KEY='daily-nesa-secrets',FIRST_KEY='daily-nesa-first-run';
let wrapChoice=LS.get(WRAP_KEY,'auto');
const wrapFor=()=>wrapChoice!=='auto'?wrapChoice:todayCare.completed?'vase':cycle>0?seasonWrap(SEASON,day):'auto';
let look={hair:'dark',dress:'pink'};try{look={...look,...JSON.parse(LS.get(LOOK_KEY,'{}'))};}catch{}
if(event)document.body.classList.add('ev-'+event);
if(isGolden)document.body.classList.add('golden-day');
const [greet,greetIcon]=greeting(now.getHours());
document.getElementById('date-label').textContent=`${greet} ${greetIcon}`;
if(event==='yalda')document.getElementById('letter-message').textContent=YALDA.letter;

// How thirsty the flowers look: they start to bow their heads in the afternoon if nobody watered them.
function droopNow(){if(todayCare.water>0)return 0;const h=new Date().getHours()+new Date().getMinutes()/60;return Math.max(0,Math.min(1,(h-11)/8))*.85;}

// Ink: words appear one by one, as if written by hand.
function inkWrite(el,text,{delay=0,step=.085}={}){
  el.classList.remove('go');el.innerHTML='';
  text.split(/(\s+)/).forEach((w,i)=>{if(/^\s+$/.test(w)){el.appendChild(document.createTextNode(w));return;}
    const s=document.createElement('span');s.className='w';s.textContent=w;s.style.setProperty('--d',(delay+i/2*step).toFixed(2)+'s');el.appendChild(s);});
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('go')));
}

// ─────────── watering: Nesa climbs up, then waits for you to pour (hold the button or tilt the phone) ───────────
const pourState={holding:false,tilt:0,raf:0};
function pourLoop(){
  if(!document.body.classList.contains('pouring')){pourState.raf=0;return;}
  const level=Math.max(pourState.holding?1:0,pourState.tilt);
  if(level>0&&stage)stage.setPour(level);
  sound.pourLevel(level>0?level:0);
  pourState.raf=requestAnimationFrame(pourLoop);
}
const arc=document.getElementById('pour-arc');
let rewardDue=false;
function closeReward(){closeModal('reward-modal');if(rewardDue){rewardDue=false;setTimeout(()=>F&&F.afterReward(),600);}}
function waterFlower(){
  if(todayCare.completed||waterFlower.busy||(F&&(F.immersive||!F.opened)))return;
  waterFlower.busy=true;askMotion();
  const button=document.getElementById('water-button');button.classList.add('is-active');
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
  document.getElementById('water-button-title').textContent='نسا داره می‌ره بالا…';
  document.getElementById('water-button-subtitle').textContent='صبر کن تا برسه بالای پله‌ها';
  sound.unlock();
  const finish=()=>{
    document.body.classList.remove('pouring');sound.pourStop();
    updateCareUI();waterFlower.busy=false;button.classList.remove('is-active','holding');
    if(navigator.vibrate)navigator.vibrate(isFinal?[20,60,30]:15);
    sound.chime(isFinal?[784,987.8,1174.7,1568]:[1046.5,1318.5]);
    if(rewardData){
      if(wrapChoice==='auto'&&stage)setTimeout(()=>stage.setWrap('vase',true),300);
      rewardDue=true;F&&F.onWatered(true);
      setTimeout(()=>{showReward(rewardData.noteIndex,rewardData.badge);if(day===30)setTimeout(()=>document.getElementById('open-finale').hidden=false,400);},isFinal?2600:0);
    }
    else{const tips=['جوانه بیدار شد؛ یه کم دیگه آب می‌خواد.','آفرین! گل داره کم‌کم باز می‌شه.','فقط یک نوبت دیگه تا شکوفایی کامل مونده!'];showToast(tips[todayCare.water-1],'💧');F&&F.onWatered(false);}
  };
  if(!stage){finish();return;}
  stage.water(bloomFor(todayCare.water),isFinal,{interactive:true,
    onReady(){
      document.body.classList.add('pouring');
      document.getElementById('water-button-title').textContent='نگه دار تا آب بریزه 💧';
      document.getElementById('water-button-subtitle').textContent=motion.ok?'یا گوشی رو آروم کج کن':'انگشتت رو روی دکمه نگه دار';
      document.getElementById('pour-sub').textContent=motion.ok?'دکمه رو نگه دار یا گوشی رو کج کن':'دکمه‌ی آب رو نگه دار';
      sound.pourStart();if(!pourState.raf)pourLoop();
      if(navigator.vibrate)navigator.vibrate(8);
    },
    onProgress(f){arc.style.strokeDashoffset=(119.4*(1-f)).toFixed(1);},
  }).then(finish);
}
const waterBtn=document.getElementById('water-button');
waterBtn.addEventListener('click',waterFlower);
waterBtn.addEventListener('pointerdown',e=>{if(document.body.classList.contains('pouring')){pourState.holding=true;waterBtn.classList.add('holding');waterBtn.setPointerCapture?.(e.pointerId);}});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>waterBtn.addEventListener(ev,()=>{pourState.holding=false;waterBtn.classList.remove('holding');}));
waterBtn.addEventListener('contextmenu',e=>e.preventDefault());

// Phone motion: parallax always, pouring when the phone is tipped sideways.
const motion={ok:false,asked:false};
function onOrient(e){motion.ok=true;if(stage)stage.setTilt(e.beta,e.gamma);const g=Math.abs(e.gamma||0);pourState.tilt=g>22?Math.min(1,(g-22)/30):0;}
function askMotion(){
  if(motion.asked)return;motion.asked=true;
  const D=window.DeviceOrientationEvent;if(!D)return;
  if(typeof D.requestPermission==='function'){D.requestPermission().then(r=>{if(r==='granted')window.addEventListener('deviceorientation',onOrient);}).catch(()=>{});}
  else window.addEventListener('deviceorientation',onOrient);
}

document.getElementById('badge-button').addEventListener('click',openBadges);
document.getElementById('open-reward-note').addEventListener('click',()=>{if(todayCare.noteUnlocked)showReward(todayCare.rewardNoteIndex??0,null)});
document.getElementById('close-reward').addEventListener('click',closeReward);
document.getElementById('reward-close-action').addEventListener('click',closeReward);
document.getElementById('close-badges').addEventListener('click',()=>closeModal('badges-modal'));
document.getElementById('reward-modal').addEventListener('click',e=>{if(e.target.dataset.closeReward)closeReward()});
document.getElementById('badges-modal').addEventListener('click',e=>{if(e.target.dataset.closeBadges)closeModal('badges-modal')});
const _showReward=showReward;showReward=function(i,b){_showReward(i,b);inkWrite(document.getElementById('reward-note-text'),rewardNotes[i%rewardNotes.length],{delay:.5});};
updateCareUI();
if(!todayCare.completed&&droopNow()>.25){const st=document.getElementById('care-status');st.textContent='یه کم سرش خم شده';}

// ─────────── flower meaning, letter, garden ───────────
document.getElementById('flower-en').textContent=flower.en;
const swatch=f=>`radial-gradient(circle at 38% 32%,${f.light} 0%,${f.petal} 45%,${f.deep} 100%)`;
const bindSheet=(id,closeBtn,flag)=>{document.getElementById(closeBtn).addEventListener('click',()=>closeModal(id));document.getElementById(id).addEventListener('click',e=>{if(e.target.dataset[flag])closeModal(id)});};

function openInfo(){
  document.getElementById('info-swatch').style.background=isGolden?'radial-gradient(circle at 38% 32%,#fff4c4,#f3c76a 50%,#9a6a1c)':swatch(flower);
  document.getElementById('info-en').textContent=flower.en.toUpperCase();
  document.getElementById('info-title').textContent=flower.fa+(isGolden?' · طلایی ✨':'');
  document.getElementById('info-meaning').textContent=meanings[flower.id]||'';
  document.getElementById('info-day').textContent=faNum(day);
  openModal('info-modal');
}
document.getElementById('flower-info-button').addEventListener('click',openInfo);
bindSheet('info-modal','close-info','closeInfo');

function cycleCells(){
  let cyc={};try{cyc=JSON.parse(localStorage.getItem('daily-bloom-cycle-v1')||'{}');}catch{}
  const order=cyc.flowerOrder||flowers.map(f=>f.id);
  const start=cyc.startDate?dayNumber(cyc.startDate)+(cyc.cycle||0)*30:dayNumber(today)-(day-1);
  const keyOf=n=>{const d=new Date(n*86400000);return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;};
  return order.map((id,i)=>{const f=flowers.find(x=>x.id===id)||flowers[0],n=i+1,care=careStore.days[keyOf(start+i)];
    return{f,n,date:keyOf(start+i),st:n>day?'locked':care&&care.completed&&care.flowerId===id?'bloomed':'received'};});
}
function openGarden(){
  const cells=cycleCells();const bloomed=cells.filter(c=>c.st==='bloomed').length;
  document.getElementById('garden-grid').innerHTML=cells.map(({f,n,st})=>`<div class="g-cell ${st} ${n===day?'today':''}"><b>${faNum(n)}</b><i class="bloom" style="background:${swatch(f)}"></i><span>${st==='locked'?'؟':f.fa}</span></div>`).join('');
  document.getElementById('garden-summary').textContent=`${faNum(day)} گل از ۳۰ رسیده و ${faNum(bloomed)} تاش با مراقبت تو کامل شکوفا شده.`;
  document.getElementById('open-finale').hidden=!(day===30||params.has('finale'));
  openModal('garden-modal');
}
document.getElementById('garden-button').addEventListener('click',openGarden);
bindSheet('garden-modal','close-garden','closeGarden');

const letterModal=document.getElementById('letter-modal');
const LETTER_READ='daily-nesa-letter-read';
function openLetter(){letterModal.classList.add('open');letterModal.setAttribute('aria-hidden','false');setTimeout(()=>letterModal.classList.add('opened'),120);
  inkWrite(document.getElementById('letter-message'),event==='yalda'?YALDA.letter:message,{delay:1.35});
  LS.set(LETTER_READ,today);document.getElementById('letter-button').classList.add('read');sound.paper();}
function closeLetter(){letterModal.classList.remove('opened');setTimeout(()=>{letterModal.classList.remove('open');letterModal.setAttribute('aria-hidden','true');},380);}
if(LS.get(LETTER_READ)===today)document.getElementById('letter-button').classList.add('read');
document.getElementById('letter-button').addEventListener('click',openLetter);
document.getElementById('close-letter').addEventListener('click',closeLetter);
letterModal.addEventListener('click',e=>{if(e.target.dataset.close)closeLetter();});
const ALL_MODALS=['reward-modal','badges-modal','info-modal','garden-modal','note-modal','secret-modal','share-modal','style-modal','album-modal'];
window.addEventListener('keydown',e=>{if(e.key==='Escape'){closeLetter();ALL_MODALS.forEach(closeModal);stage&&stage.exitMacro();}});

// ─────────── sound: pour, chime, paper, pen and wind, all synthesized ───────────
const sound=(()=>{
  let ctx=null,on=LS.get('daily-nesa-sound')!=='off',pourNode=null;
  const btn=document.getElementById('sound-button');btn.classList.toggle('muted',!on);
  const ac=()=>{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(C)ctx=new C();}if(ctx&&ctx.state==='suspended')ctx.resume();return ctx;};
  const noise=(c,sec,shape=()=>1)=>{const len=Math.floor(c.sampleRate*sec),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*shape(i/len,i);const s=c.createBufferSource();s.buffer=buf;return s;};
  function pourStart(){const c=on&&ac();if(!c||pourNode)return;
    const src=noise(c,2,(u,i)=>.6+.4*Math.sin(i/c.sampleRate*40));src.loop=true;
    const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1300;f.Q.value=.7;const g=c.createGain();g.gain.value=0;
    src.connect(f).connect(g).connect(c.destination);src.start();pourNode={src,g,f};}
  function pourLevel(v){if(!pourNode||!ctx)return;pourNode.g.gain.setTargetAtTime(.085*v,ctx.currentTime,.06);pourNode.f.frequency.setTargetAtTime(1000+700*v,ctx.currentTime,.1);}
  function pourStop(){if(!pourNode||!ctx)return;const n=pourNode;pourNode=null;n.g.gain.setTargetAtTime(0,ctx.currentTime,.08);setTimeout(()=>{try{n.src.stop();}catch{}},500);}
  function chime(notes=[880,1108.7,1318.5],gain=.06){const c=on&&ac();if(!c)return;notes.forEach((fr,i)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.13;o.type='sine';o.frequency.value=fr;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);o.connect(g).connect(c.destination);o.start(t);o.stop(t+1.5);});}
  function paper(){const c=on&&ac();if(!c)return;const s=noise(c,.25,u=>Math.pow(1-u,2));const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const g=c.createGain();g.gain.value=.05;s.connect(f).connect(g).connect(c.destination);s.start();}
  function pop(){const c=on&&ac();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='sine';o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(980,t+.08);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.2);}
  function wind(sec=7){const c=on&&ac();if(!c)return;const s=noise(c,sec,u=>Math.sin(u*Math.PI));const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const g=c.createGain();g.gain.value=.12;s.connect(f).connect(g).connect(c.destination);s.start();}
  btn.addEventListener('click',()=>{on=!on;btn.classList.toggle('muted',!on);LS.set('daily-nesa-sound',on?'on':'off');if(on){ac();chime([1318.5]);}else pourStop();});
  return{pourStart,pourLevel,pourStop,chime,paper,pop,wind,unlock:ac};
})();

// ─────────── secrets ───────────
let found=[];try{found=JSON.parse(LS.get(SECRET_KEY,'[]'));}catch{}
function revealSecret(id){
  const S=SECRETS[id];if(!S)return;const isNew=!found.includes(id);if(isNew){found.push(id);LS.set(SECRET_KEY,JSON.stringify(found));}
  const total=Object.keys(SECRETS).length;
  document.getElementById('secret-count').textContent=`${found.length}/${total}`;
  const left=Object.keys(SECRETS).filter(k=>!found.includes(k));
  document.getElementById('secret-left').textContent=left.length?`راهنمای بعدی: ${SECRETS[left[0]].hint}`:'همه‌ی پیام‌های مخفی رو پیدا کردی! 🏆';
  openModal('secret-modal');inkWrite(document.getElementById('secret-text'),S.text,{delay:.35});
  sound.chime([1318.5,1568,2093]);if(navigator.vibrate)navigator.vibrate([10,40,10]);
  F&&F.syncDoor();
}
bindSheet('secret-modal','close-secret','closeSecret');
const counters={};
function countTap(k,need,windowMs=4000){const c=counters[k]=(counters[k]&&performance.now()-counters[k].t<windowMs)?counters[k]:{n:0,t:performance.now()};c.n++;c.t=performance.now();if(c.n>=need){counters[k]=null;return true;}return false;}

// ─────────── the paper tag with today's little note ───────────
function openNote(){document.getElementById('note-day').textContent=pad(day);openModal('note-modal');inkWrite(document.getElementById('note-text'),DAILY_NOTES[(day-1)%DAILY_NOTES.length],{delay:.3});sound.paper();}
bindSheet('note-modal','close-note','closeNote');

// ─────────── share: photo, wallpaper, AR ───────────
function downloadOrShare(blob,name,title='Daily Nesa'){
  const file=new File([blob],name,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file],title}).catch(e=>{if(e&&e.name!=='AbortError')throw e;});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);showToast('ذخیره شد ♡','📥');
}
const canvasBlob=(c,type='image/png',q=.92)=>new Promise(r=>c.toBlob(r,type,q));
document.getElementById('snap-button').addEventListener('click',()=>{openModal('share-modal');});
bindSheet('share-modal','close-share','closeShare');
document.getElementById('share-photo').addEventListener('click',async()=>{
  if(!stage)return;sound.chime([1568]);const url=stage.snapshot();const blob=await (await fetch(url)).blob();
  await downloadOrShare(blob,`daily-nesa-day-${pad(day)}.png`);
});
document.getElementById('share-wall').addEventListener('click',async e=>{
  if(!stage)return;const tile=e.currentTarget;tile.classList.add('busy');
  try{
    const W=1179,H=2556,shot=stage.wallpaper(W,H);
    const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
    const cs=getComputedStyle(document.body);const g=x.createRadialGradient(W/2,H*.55,0,W/2,H*.55,H*.75);
    g.addColorStop(0,cs.getPropertyValue('--sky1').trim()||'#2a1b2c');g.addColorStop(.5,cs.getPropertyValue('--sky2').trim()||'#140e17');g.addColorStop(1,cs.getPropertyValue('--sky3').trim()||'#070508');
    x.fillStyle=g;x.fillRect(0,0,W,H);
    const glow=x.createRadialGradient(W/2,H*.62,0,W/2,H*.62,W*.7);glow.addColorStop(0,'rgba(242,167,195,.22)');glow.addColorStop(1,'rgba(242,167,195,0)');x.fillStyle=glow;x.fillRect(0,0,W,H);
    x.drawImage(shot,0,0);
    x.textAlign='center';x.direction='rtl';x.fillStyle='rgba(255,240,248,.92)';
    await document.fonts.ready;
    x.font='600 64px "Noto Nastaliq Urdu","Vazirmatn",serif';x.fillText(flower.fa,W/2,H-330);
    x.font='400 36px "Vazirmatn",sans-serif';x.fillStyle='rgba(230,210,226,.75)';
    x.fillText(new Date().toLocaleDateString('fa-IR',{day:'numeric',month:'long',year:'numeric'}),W/2,H-250);
    x.font='600 26px ui-sans-serif,Arial';x.fillStyle='rgba(230,210,226,.45)';x.direction='ltr';x.fillText('DAILY NESA · DAY '+pad(day),W/2,H-190);
    const blob=await canvasBlob(c,'image/jpeg',.93);
    await downloadOrShare(blob,`nesa-wallpaper-${pad(day)}.jpg`);
    showToast('توی Photos بازش کن و «Use as Wallpaper» رو بزن','📱',4200);
  }catch(err){console.error(err);showToast('الان نشد، دوباره امتحان کن','⚠️');}
  tile.classList.remove('busy');
});
document.getElementById('share-ar').addEventListener('click',async e=>{
  if(!stage)return;const tile=e.currentTarget;tile.classList.add('busy');document.getElementById('ar-sub').textContent='داره آماده می‌شه…';
  try{const {bouquetToUSDZ,openARQuickLook}=await import('./js/ar.js');
    const blob=await bouquetToUSDZ(stage.bouquet.group,{renderer:stage.renderer});
    openARQuickLook(blob,`daily-nesa-${flower.id}.usdz`);}
  catch(err){console.error(err);showToast('این دستگاه AR رو باز نکرد','⚠️');}
  tile.classList.remove('busy');document.getElementById('ar-sub').textContent='با دوربین آیفون (AR)';
});
import('./js/ar.js').then(m=>{if(!m.arSupported())document.getElementById('ar-sub').textContent='فایل سه‌بعدی (برای آیفون)';}).catch(()=>{});

// ─────────── style: wrap paper and Nesa's look ───────────
const WRAP_SWATCH={auto:'conic-gradient(#f2a7c3,#e9c88c,#8fd7ee,#b9a0dc,#f2a7c3)',kraft:'#c49a6c',blush:'#e8c4cc',velvet:'#5a1428',lace:'repeating-radial-gradient(circle,#fff 0 2px,#eadfe3 2px 4px)',noir:'#1d1a1f',lilac:'#c9b5dc',sky:'#b8c8e6',vase:'linear-gradient(135deg,#e6f6ff,#9ccbe0)'};
function renderStyle(){
  const opt=(group,id,label,bg,sel)=>`<button class="opt ${sel?'sel':''}" data-group="${group}" data-id="${id}" type="button"><i style="background:${bg}"></i>${label}</button>`;
  document.getElementById('wrap-options').innerHTML=WRAP_STYLES.map(w=>opt('wrap',w.id,w.fa,WRAP_SWATCH[w.id],w.id===wrapChoice)).join('');
  document.getElementById('hair-options').innerHTML=Object.entries(LOOKS.hair).map(([id,[c,fa]])=>opt('hair',id,fa,c,id===look.hair)).join('');
  document.getElementById('dress-options').innerHTML=Object.entries(LOOKS.dress).map(([id,[c,fa]])=>opt('dress',id,fa,c,id===look.dress)).join('');
}
document.getElementById('style-button').addEventListener('click',()=>{renderStyle();openModal('style-modal');});
document.getElementById('style-modal').addEventListener('click',e=>{
  const b=e.target.closest('.opt');if(!b)return;const {group,id}=b.dataset;sound.pop();
  if(group==='wrap'){wrapChoice=id;LS.set(WRAP_KEY,id);stage&&stage.setWrap(wrapFor(),true);}
  else{look[group]=id;LS.set(LOOK_KEY,JSON.stringify(look));stage&&stage.setLook(look);}
  renderStyle();
});
bindSheet('style-modal','close-style','closeStyle');

// ─────────── pressed-flower album ───────────
document.getElementById('open-album').addEventListener('click',async()=>{
  closeModal('garden-modal');const pages=document.getElementById('album-pages');
  const seen=new Set();const list=[...careStore.completed].reverse().filter(c=>{if(seen.has(c.flowerId))return false;seen.add(c.flowerId);return true;});
  document.getElementById('album-sub').textContent=list.length?`${faNum(list.length)} گل تا حالا شکوفا شده و لای این دفتر خشک شده.`:'هنوز هیچ گلی کامل شکوفا نشده. اولین گلی که چهار بار آب بخوره، میاد این‌جا.';
  pages.innerHTML=list.length?list.map((c,i)=>{const f=flowers.find(x=>x.id===c.flowerId);if(!f)return'';const d=new Date(c.date+'T12:00:00');
    return `<figure class="pressed" data-date="${c.date}"><i class="tape"></i><img data-id="${f.id}" alt="${f.fa}" /><b>${f.fa}</b><small>${d.toLocaleDateString('fa-IR',{day:'numeric',month:'long'})}</small></figure>`;}).join(''):`<div class="pressed empty">جای اولین گل خشک‌شده‌ی تو ✿</div><div class="pressed empty">…</div>`;
  document.querySelector('#album-modal .album').scrollTop=0;openModal('album-modal');
  import('./js/memories.js').then(m=>pages.querySelectorAll('figure[data-date]').forEach(fig=>{const c=list.find(x=>x.date===fig.dataset.date),f=flowers.find(x=>x.id===c.flowerId);
    m.decorateAlbumCell(fig,c.date,{onOpen:k=>m.openMemorySheet({dateKey:k,flowerCfg:f,stage,onChange:()=>m.decorateAlbumCell(fig,k)})});})).catch(e=>console.error(e));
  if(!stage)return;const {pressedFlower}=await import('./js/herbarium.js');
  for(const img of pages.querySelectorAll('img[data-id]')){await new Promise(r=>requestAnimationFrame(r));const f=flowers.find(x=>x.id===img.dataset.id);try{img.src=pressedFlower(stage,f);}catch(e){console.error(e);}}
});
bindSheet('album-modal','close-album','closeAlbum');

// ─────────── 30-day finale ───────────
let finaleRun=null;
async function playFinale(){
  if(!stage)return;closeModal('garden-modal');closeModal('reward-modal');
  const {createFinale}=await import('./js/finale.js');
  if(finaleRun)return;
  const order=cycleCells().map(c=>c.f);
  const fin=createFinale(stage,order);finaleRun=fin;
  const el=document.getElementById('finale'),name=document.getElementById('finale-name'),end=document.getElementById('finale-end');
  document.body.classList.add('finale-on');window.dispatchEvent(new Event('resize'));el.classList.add('show');end.classList.remove('show');sound.wind(10);
  let i=0;return new Promise(done=>{finaleRun.done=done;fin.start({onFlower:(k,n)=>{name.style.opacity=0;setTimeout(()=>{name.textContent=n;name.style.opacity=1;},250);sound.chime([[523.3,587.3,659.3,784,880,1046.5][i++%6]],.035);},
    onEnd:()=>{end.classList.add('show');sound.chime([659.3,784,987.8,1318.5]);done();}});});
}
function stopFinale(){if(!finaleRun)return;finaleRun.stop();finaleRun.done&&finaleRun.done();finaleRun=null;document.getElementById('finale').classList.remove('show');document.getElementById('finale-end').classList.remove('show');document.body.classList.remove('finale-on');window.dispatchEvent(new Event('resize'));
  if(F&&F.afterFinale){const f=F.afterFinale;F.afterFinale=null;f();}}
document.getElementById('open-finale').addEventListener('click',playFinale);
document.getElementById('finale-skip').addEventListener('click',()=>{if(document.getElementById('finale-end').classList.contains('show'))stopFinale();else document.getElementById('finale-end').classList.add('show');});
document.getElementById('finale-close').addEventListener('click',stopFinale);

// ─────────── daily reminder (push) ───────────
const pushBtn=document.getElementById('push-button');
pushState().then(s=>pushBtn.classList.toggle('on',s==='subscribed')).catch(()=>{});
pushBtn.addEventListener('click',async()=>{
  try{const s=await pushState();
    if(s==='unsupported'){showToast('این مرورگر یادآوری نداره','🔕');return;}
    if(s==='needs-install'){showInstallGuide();return;}
    if(s==='denied'){showToast('اعلان‌ها توی تنظیمات آیفون خاموشه','🔕',3800);return;}
    if(s==='subscribed'){await disablePush();pushBtn.classList.remove('on');showToast('یادآوری روزانه خاموش شد','🔕');return;}
    const r=await enablePush();if(r==='subscribed'){pushBtn.classList.add('on');sendTestPush().catch(()=>{});showToast('هر روز صبح خبرت می‌کنم 🌸','🔔',3400);}
  }catch(err){console.error(err);showToast('الان نشد، بعداً دوباره امتحان کن','⚠️');}
});

// ─────────── countdown to the next flower, and to special days ───────────
const toFa=s=>String(s).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
function tickCountdown(){const now=new Date(),next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);const ms=next-now;
  const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000);document.getElementById('countdown').textContent=`گل بعدی ${toFa(pad(h))}:${toFa(pad(m))}`;
  if(ms<1500)setTimeout(()=>location.reload(),2000);}
tickCountdown();setInterval(tickCountdown,20000);
{const up=upcoming(SPECIAL_DATES)[0];const chip=document.getElementById('event-chip');
  if(up&&up.days<=60){chip.hidden=false;chip.textContent=up.days===0?`امروز ${up.title}ه ${up.emoji}`:up.days===1?`فردا ${up.title}ه ${up.emoji}`:`${faNum(up.days)} روز تا ${up.title} ${up.emoji}`;}}

// ─────────── stage + opening ───────────
const INTRO_KEY='daily-nesa-intro-seen';
let showIntro=!previewId;try{showIntro=showIntro&&localStorage.getItem(INTRO_KEY)!==today;}catch{}
if(params.has('intro'))showIntro=true;
const firstRun=params.has('cinema')||(!LS.get(FIRST_KEY)&&!previewId);
if(firstRun)showIntro=true;
const showBox=!previewId&&!unboxedToday(today);
// Every seventh day the bouquet also holds the week's other flowers.
const weekMix=!previewId&&day%7===0?cycleCells().slice(day-7,day-1).map(c=>c.f):null;
const plants=await gardenPlants(flowers,careStore.completed).catch(()=>[]);
try{
  stage=createStage(document.getElementById('scene'),flower,{seed:dayNumber(today)%9973,intro:showIntro||showBox,mix:weekMix,garden:plants,golden:isGolden,wrap:wrapFor(),event,look,
    note:{title:'برای نسا',sub:'روم بزن'},
    bloom:bloomFor(previewId&&params.get('water')?Number(params.get('water')):todayCare.water)});
  const hour=params.has('hour')?Number(params.get('hour')):new Date().getHours();
  const mood=stage.setTimeOfDay(hour);document.body.classList.add('tod-'+mood);
  stage.setDroop(params.has('thirsty')?.85:droopNow());
  // Outfit for the season, the weather and special days.
  const season=seasonOf(now);
  const outfit={scarf:season==='winter'||event==='yalda',yalda:event==='yalda',crown:event==='nowruz',...(cycle>0?SEASON.outfitExtras:{})};
  stage.setOutfit(outfit);
  F=initFeatures({stage,flowers,flower,day,today,now,event,hour,mood,cycle,isGolden,preview:!!previewId,secondSeason:cycle>0,showBox,careStore,todayCare:()=>todayCare,
    bloomNow:()=>bloomFor(todayCare.water),cycleCells,sound,showToast,look:()=>look,allFound:()=>Object.keys(SECRETS).every(k=>found.includes(k)),playFinale,stopFinale});
  const applyWeather=w=>{if(!w)return;stage.setWeather(w);F.onWeather(w);
    stage.setOutfit({...outfit,umbrella:w.rain>.05&&w.snow<.05,boots:w.rain>.05,beanie:w.snow>.05,scarf:outfit.scarf||w.snow>.05||w.temp<8});
    const chip=document.getElementById('weather-chip');chip.hidden=false;chip.textContent=`${CITY.name} ${faNum(Math.round(w.temp))}° · ${w.label}`;};
  if(params.has('sun'))applyWeather({rain:0,snow:0,cloud:0,wind:.1,temp:22,label:'آفتابی'});
  else if(params.has('cloudy'))applyWeather({rain:0,snow:0,cloud:.9,wind:.2,temp:12,label:'ابری'});
  else if(params.has('rain'))applyWeather({rain:1,snow:0,cloud:.8,wind:.3,temp:9,label:'بارونی'});
  else if(params.has('snow'))applyWeather({rain:0,snow:1,cloud:.8,wind:.2,temp:-2,label:'برفی'});
  else fetchWeather(CITY).then(applyWeather).catch(()=>{});
  // Touch events from the scene.
  stage.on('flower',fl=>{F.onFlower(fl);if(navigator.vibrate)navigator.vibrate(6);
    if(isGolden&&fl.head===stage.bouquet.system.flowers[0])revealSecret('golden');});
  stage.on('nesa',kind=>{if(countTap('nesa',7))revealSecret('nesa7');else if(kind==='heart')sound.chime([1046.5,1318.5],.04);else if(kind)sound.pop();F.onNesa();});
  stage.on('tag',openNote);
  stage.on('bow',()=>revealSecret('bow'));
  stage.on('moon',()=>{sound.chime([2093],.03);if(countTap('moon',3))revealSecret('moon');});
  stage.on('cat',()=>{sound.pop();F.onCat();if(countTap('cat',5,6000))revealSecret('cat');});
  ['butterfly','bee','ladybug'].forEach(k=>stage.on(k,()=>sound.chime([1568,2093],.03)));
  stage.on('macro',on=>{document.body.classList.toggle('macro',on);if(on)showToast('برای برگشتن، روی جای خالی بزن','🔍');});
  stage.on('wish',()=>sound.chime([2093,2637],.04));
  stage.on('opening',()=>{if(navigator.vibrate)navigator.vibrate(6);});
  if(params.has('debug')){window.__stage=stage;window.__F=F;}
  if(isGolden&&!previewId)setTimeout(()=>showToast('امروز یه گل طلایی وسط دسته‌گله! پیداش کن ✨','✨',4200),showIntro?4500:1800);
}catch(err){console.error(err);showIntro=false;showToast('نمایش سه‌بعدی روی این دستگاه بارگذاری نشد.','⚠️');}
document.getElementById('macro-exit').addEventListener('click',()=>stage&&stage.exitMacro());

document.getElementById('intro-day').textContent=`DAY ${pad(day)} · A FLOWER FOR YOU`;
document.getElementById('intro-flower').textContent=flower.fa;
document.getElementById('intro-greet').textContent=`${greet} ${greetIcon}`;
if(event==='yalda'){document.getElementById('intro-title').textContent=YALDA.intro+' 🍉';document.getElementById('intro-sub').textContent=YALDA.sub;}
if(isGolden&&event!=='yalda')document.getElementById('intro-sub').innerHTML=`امروز یه <b>${flower.fa}</b> با یه گل طلایی کمیاب برات رسیده ✨`;
const intro=document.getElementById('intro');
document.getElementById('intro-open').addEventListener('click',()=>{
  intro.classList.remove('show');intro.setAttribute('aria-hidden','true');LS.set(INTRO_KEY,today);
  sound.unlock();sound.chime([659.3,784,987.8,1318.5]);if(navigator.vibrate)navigator.vibrate(15);askMotion();
  if(F)F.open({fresh:true,cinematic:firstRun});else stage&&stage.reveal({cinematic:firstRun});LS.set(FIRST_KEY,'1');
});
const cinema=document.getElementById('cinema');
document.getElementById('cinema-go').addEventListener('click',()=>{sound.unlock();sound.wind(6);sound.chime([523.3,659.3,784],.04);
  cinema.classList.add('fade');setTimeout(()=>{cinema.classList.remove('show','fade');intro.classList.add('show');intro.setAttribute('aria-hidden','false');},1200);});
const sceneHint=document.querySelector('.scene-hint');
document.getElementById('scene').addEventListener('pointerdown',()=>sceneHint.classList.add('hide'),{once:true});
const startUp=()=>setTimeout(()=>{document.getElementById('loading').classList.add('done');
  if(firstRun){cinema.classList.add('show');cinema.setAttribute('aria-hidden','false');}
  else if(showIntro){intro.classList.add('show');intro.setAttribute('aria-hidden','false');}
  else F&&F.open();},450);
if(document.readyState==='complete')startUp();else window.addEventListener('load',startUp);   // the module may finish after 'load'
if(params.has('finale'))setTimeout(playFinale,1500);
if('serviceWorker' in navigator){const onLoad=f=>document.readyState==='complete'?f():window.addEventListener('load',f);onLoad(async()=>{try{navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!window.__dailyNesaReloaded){window.__dailyNesaReloaded=true;window.location.reload();}});const reg=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});reg.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{});});}catch{}});}


// ─────────── admin panel: tap the logo 8 times ───────────
const SECRET_NAMES={nesa7:'هفت بار لمس نسا',bow:'نگه داشتن پاپیون',moon:'سه بار لمس ماه',cat:'پنج بار لمس گربه',golden:'گل طلایی'};
function adminGo(extra={}){const q=new URLSearchParams({admin:'1',...extra});location.href='/?'+q.toString();}
function realWater(){try{const c=JSON.parse(localStorage.getItem(CARE_STORAGE_KEY)||'{}');const d=c.days&&c.days[today];return d?d.water||0:0;}catch{return 0;}}
function buildAdmin(){
  if(document.getElementById('admin'))return document.getElementById('admin');
  const cells=cycleCells();
  const cur=k=>params.get(k);
  const el=document.createElement('div');el.id='admin';el.className='admin';el.setAttribute('aria-hidden','true');
  const btn=(act,label,sub='')=>`<button class="ad-btn" data-act="${act}"><b>${label}</b>${sub?`<small>${sub}</small>`:''}</button>`;
  const seg=(name,opts,val)=>`<div class="ad-seg" data-name="${name}">${opts.map(([v,l])=>`<button data-v="${v}" class="${String(val)===String(v)?'on':''}">${l}</button>`).join('')}</div>`;
  const weatherNow=['sun','cloudy','rain','snow'].find(k=>params.has(k))||'real';
  el.innerHTML=`
  <div class="ad-panel">
    <header class="ad-head"><div><small>DAILY NESA</small><h2>پنل ادمین</h2></div><button class="ad-x" data-act="close" aria-label="بستن">✕</button></header>
    <nav class="ad-tabs">${[['flowers','گل‌ها'],['scene','صحنه'],['parts','بخش‌ها'],['data','داده‌ها']].map(([k,l],i)=>`<button data-tab="${k}" class="${i?'':'on'}">${l}</button>`).join('')}</nav>
    <section class="ad-page on" data-page="flowers">
      <p class="ad-note">روی هر گل بزنی پیش‌نمایشش باز می‌شه. پیشرفت واقعی نسا تغییر نمی‌کنه.</p>
      <div class="ad-grid">${cells.map(({f,n,st})=>`<button class="ad-flower ${f.id===flower.id?'cur':''} ${st}" data-flower="${f.id}"><i style="background:${swatch(f)}"></i><b>${f.fa}</b><small>روز ${faNum(n)}${n===day?' · امروز':''}</small></button>`).join('')}</div>
    </section>
    <section class="ad-page" data-page="scene">
      <label class="ad-label">ساعت: <output id="ad-hour-out">${faNum(cur('hour')??new Date().getHours())}</output></label>
      <input id="ad-hour" type="range" min="0" max="23" value="${cur('hour')??new Date().getHours()}">
      <div class="ad-quick">${[[8,'صبح'],[13,'ظهر'],[18,'غروب'],[23,'شب']].map(([h,l])=>`<button data-hour="${h}">${l}</button>`).join('')}</div>
      <label class="ad-label">هوا</label>${seg('weather',[['real','واقعی'],['sun','آفتابی'],['cloudy','ابری'],['rain','بارونی'],['snow','برفی']],weatherNow)}
      <label class="ad-label">مناسبت</label>${seg('event',[['auto','خودکار'],['none','هیچ'],['yalda','یلدا'],['nowruz','نوروز'],['birthday','تولد']],cur('event')||'auto')}
      <label class="ad-label">مقدار آب (پیش‌نمایش)</label>${seg('water',[0,1,2,3,4].map(n=>[n,faNum(n)]),cur('water')??todayCare.water??0)}
      <div class="ad-checks">
        <label><input type="checkbox" id="ad-golden" ${params.has('golden')?'checked':''}> گل طلایی</label>
        <label><input type="checkbox" id="ad-thirsty" ${params.has('thirsty')?'checked':''}> گل تشنه</label>
      </div>
      <button class="ad-main" data-act="apply">نمایش صحنه</button>
    </section>
    <section class="ad-page" data-page="parts">
      <h3>صفحه‌ها</h3>
      <div class="ad-list">
        ${btn('letter','نامه‌ی امروز')}${btn('note','یادداشت برچسب')}${btn('reward','یادداشت جایزه')}${btn('badges','نشان‌ها')}
        ${btn('garden','باغ ۳۰ روزه')}${btn('album','دفتر گل‌های خشک')}${btn('finale','فیلم پایان ۳۰ روز')}${btn('info','درباره‌ی گل')}
        ${btn('style','سلیقه‌ی نسا')}${btn('share','عکس، والپیپر، AR')}${btn('cinema','شروع سینمایی')}${btn('intro','صفحه‌ی خوش‌آمد')}
      </div>
      <h3>چیزهای تازه</h3>
      <div class="ad-list">${F?F.adminButtons.map(([a,l])=>btn(a,l)).join(''):''}</div>
      <h3>پیام‌های مخفی</h3>
      <div class="ad-list">${Object.keys(SECRETS).map(k=>btn('secret:'+k,SECRET_NAMES[k]||k,found.includes(k)?'پیدا شده ✓':'هنوز پیدا نشده')).join('')}</div>
      <h3>دیگه</h3>
      <div class="ad-list">${btn('push','ارسال نوتیف تست','فقط وقتی یادآوری روشنه')}${btn('macro','نزدیک دیدن گل')}</div>
    </section>
    <section class="ad-page" data-page="data">
      <div class="ad-stats" id="ad-stats"></div>
      <h3>رفتن به روز</h3>
      <div class="ad-row"><input id="ad-day" type="number" min="1" max="30" value="${day}"><button class="ad-main sm" data-act="day">برو</button></div>
      <p class="ad-note">روز واقعی برنامه عوض می‌شه، ترتیب گل‌ها همون می‌مونه.</p>
      <h3>آب امروز (واقعی)</h3>
      ${seg('realwater',[0,1,2,3,4].map(n=>[n,faNum(n)]),realWater())}
      <h3>ریست</h3>
      <div class="ad-list">
        ${btn('reset-intro','دوباره نشون دادن شروع سینمایی')}${btn('reset-secrets','پنهان کردن دوباره‌ی پیام‌های مخفی')}
        ${btn('reset-letter','نخونده کردن نامه')}${btn('reset-all','پاک کردن همه‌ی داده‌ها','همه‌چی از روز ۱ شروع می‌شه')}
      </div>
    </section>
    ${params.has('admin')?'<button class="ad-exit" data-act="exit">خروج از پیش‌نمایش ←</button>':''}
    <button class="ad-exit" data-act="lock">🔒 قفل کردن پنل</button>
  </div>`;
  document.body.appendChild(el);
  const stats=()=>{let cyc={};try{cyc=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');}catch{}
    document.getElementById('ad-stats').innerHTML=[['شروع',cyc.startDate||'—'],['روز امروز',faNum(day)+' / ۳۰'],['دوره',faNum((cyc.cycle||0)+1)],['گل‌های شکوفا',faNum(careStore.completed.length)],['آب امروز',faNum(realWater())+' / ۴'],['پیام مخفی',faNum(found.length)+' / '+faNum(Object.keys(SECRETS).length)]].map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('');};
  stats();
  el.querySelectorAll('.ad-tabs button').forEach(b=>b.addEventListener('click',()=>{el.querySelectorAll('.ad-tabs button,.ad-page').forEach(x=>x.classList.remove('on'));b.classList.add('on');el.querySelector(`[data-page="${b.dataset.tab}"]`).classList.add('on');}));
  el.querySelectorAll('.ad-seg').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;g.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
    if(g.dataset.name==='realwater')setRealWater(Number(b.dataset.v));}));
  const hr=el.querySelector('#ad-hour'),ho=el.querySelector('#ad-hour-out');hr.addEventListener('input',()=>ho.textContent=faNum(hr.value));
  el.querySelectorAll('[data-hour]').forEach(b=>b.addEventListener('click',()=>{hr.value=b.dataset.hour;ho.textContent=faNum(hr.value);}));
  el.querySelectorAll('[data-flower]').forEach(b=>b.addEventListener('click',()=>adminGo({...sceneParams(),flower:b.dataset.flower})));
  const sceneParams=()=>{const o={hour:hr.value};const v=n=>el.querySelector(`.ad-seg[data-name="${n}"] .on`)?.dataset.v;
    const w=v('weather');if(w&&w!=='real')o[w]='1';const ev=v('event');if(ev&&ev!=='auto')o.event=ev;o.water=v('water')??0;
    if(el.querySelector('#ad-golden').checked)o.golden='1';if(el.querySelector('#ad-thirsty').checked)o.thirsty='1';return o;};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
    const then=fn=>{closeAdmin();setTimeout(fn,260);};
    if(a.startsWith('x:')&&!F)return;
    if(a==='close')closeAdmin();
    else if(a==='exit'){sessionStorage.removeItem(ADMIN_OK);location.href='/';}
    else if(a==='apply')adminGo({...sceneParams(),flower:previewId||flower.id});
    else if(a==='letter')then(openLetter);
    else if(a==='note')then(openNote);
    else if(a==='reward')then(()=>showReward(day-1,null));
    else if(a==='badges')then(openBadges);
    else if(a==='garden')then(openGarden);
    else if(a==='album')then(()=>document.getElementById('open-album').click());
    else if(a==='finale')then(playFinale);
    else if(a==='info')then(openInfo);
    else if(a==='style')then(()=>document.getElementById('style-button').click());
    else if(a==='share')then(()=>document.getElementById('snap-button').click());
    else if(a==='cinema')adminGo({cinema:'1',flower:previewId||flower.id});
    else if(a==='intro')adminGo({intro:'1',flower:previewId||flower.id});
    else if(a.startsWith('x:'))then(()=>F.run(a));
    else if(a.startsWith('secret:'))then(()=>revealSecret(a.slice(7)));
    else if(a==='push')sendTestPush().then(()=>showToast('نوتیف تست فرستاده شد','🔔')).catch(()=>showToast('اول یادآوری رو روشن کن (دکمه‌ی زنگ)','🔕',3200));
    else if(a==='macro')then(()=>{if(!stage)return;stage.macroAt(0);});
    else if(a==='day'){const n=Math.max(1,Math.min(30,Number(el.querySelector('#ad-day').value)||1));goToDay(n);}
    else if(a==='reset-intro'){localStorage.removeItem(FIRST_KEY);localStorage.removeItem(INTRO_KEY);location.href='/';}
    else if(a==='reset-secrets'){localStorage.removeItem(SECRET_KEY);found=[];F&&F.syncDoor();showToast('پیام‌های مخفی دوباره پنهان شدن','🤫');closeAdmin();document.getElementById('admin').remove();}
    else if(a==='reset-letter'){localStorage.removeItem(LETTER_READ);document.getElementById('letter-button').classList.remove('read');showToast('نامه نخونده شد','✉️');}
    else if(a==='reset-all'){if(confirm('همه‌ی داده‌ها (روزها، آب دادن‌ها، نشان‌ها، پیام‌های مخفی) پاک بشه؟ این کار برنمی‌گرده.')){Object.keys(localStorage).filter(k=>/^daily-(nesa|bloom)/.test(k)).forEach(k=>localStorage.removeItem(k));location.href='/';}}
  });
  try{mountAdminConnect(el,{flowers,onClose:closeAdmin});}catch(e){console.error(e);}
  return el;
}
function goToDay(n){let cyc={};try{cyc=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');}catch{}
  const keyOf=num=>{const d=new Date(num*86400000);return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;};
  cyc.startDate=keyOf(dayNumber(today)-(n-1)-(cyc.cycle||0)*30);localStorage.setItem(STORAGE_KEY,JSON.stringify(cyc));
  location.href='/';}
function setRealWater(n){const c={...careStore};const d=c.days[todayCareKey]={flowerId:flower.id,water:n,completed:n>=4,noteUnlocked:n>=4};
  c.completed=c.completed.filter(x=>x.date!==todayCareKey);if(n>=4)c.completed.push({date:todayCareKey,flowerId:flower.id});
  try{localStorage.setItem(CARE_STORAGE_KEY,JSON.stringify(c));}catch{}location.href='/';}
function openAdmin(){const el=buildAdmin();el.classList.add('open');el.setAttribute('aria-hidden','false');sound.chime([784,1046.5,1318.5],.04);}
function closeAdmin(){const el=document.getElementById('admin');if(!el)return;el.classList.remove('open');el.setAttribute('aria-hidden','true');}
// PIN gate: only the SHA-256 of the code is stored. Unlocked for this browser session only.
const ADMIN_HASH='6aa7c5129d0dd04c12c48a39550e9a4da63ac857463439d9fec6f21198ebd4ee',ADMIN_OK='daily-nesa-admin-ok';
async function sha256(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function askPin(){
  let el=document.getElementById('admin-pin');
  if(!el){el=document.createElement('div');el.id='admin-pin';el.className='admin-pin';
    el.innerHTML=`<div class="pin-box"><small>DAILY NESA</small><h3>رمز ادمین</h3><div class="pin-dots"><i></i><i></i><i></i><i></i></div>
      <div class="pin-keys">${[1,2,3,4,5,6,7,8,9,'x',0,'<'].map(k=>`<button data-k="${k}">${k==='x'?'✕':k==='<'?'⌫':faNum(k)}</button>`).join('')}</div></div>`;
    document.body.appendChild(el);
    let code='';const dots=el.querySelectorAll('.pin-dots i');const draw=()=>dots.forEach((d,i)=>d.classList.toggle('on',i<code.length));
    el.addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b){if(e.target===el){el.classList.remove('open');code='';draw();}return;}
      const k=b.dataset.k;if(k==='x'){el.classList.remove('open');code='';draw();return;}
      if(k==='<'){code=code.slice(0,-1);draw();return;}
      if(code.length>=4)return;code+=k;draw();
      if(code.length===4){const ok=await sha256(code)===ADMIN_HASH;
        if(ok){sessionStorage.setItem(ADMIN_OK,'1');el.classList.remove('open');code='';draw();openAdmin();}
        else{el.querySelector('.pin-box').classList.add('shake');if(navigator.vibrate)navigator.vibrate(80);setTimeout(()=>{el.querySelector('.pin-box').classList.remove('shake');code='';draw();},450);}}});}
  el.classList.add('open');
}
document.querySelector('.brand-mark').addEventListener('click',()=>{if(!countTap('admin',8,5000))return;
  if(sessionStorage.getItem(ADMIN_OK)==='1')openAdmin();else askPin();});
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeAdmin();});
