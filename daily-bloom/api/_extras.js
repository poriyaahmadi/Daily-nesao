// Live-link extras shared by /api/link (side 'nesa', paired device token) and /api/admin (side 'giver', ADMIN_KEY):
// question of the day, presence ("together now"), "open when" letters, handwriting images, wish lanterns.
// Access rules live HERE, not in the UI:
//   - the other side's answer / wish is never returned until this side has answered / released too
//   - a letter's text is only returned by openLetter() (Nesa) or to the giver who wrote it
import {db,K,clean,newId,parse,pushRole} from './_lib.js';

export const X={
  qa:'nesa:qa',                 // hash "<date>|<side>" -> {text,t}
  lan:'nesa:lanterns',          // hash "<date>|<side>" -> {wish,t}
  letters:'nesa:openwhen',      // hash id -> {id,t,kind,title,text,opened}
  here:s=>'nesa:here:'+s,       // presence flag, short TTL
  hw:id=>'nesa:hw:'+id,         // handwriting PNG (data URL), stripped of metadata
};
export const PRESENCE_TTL=90;   // seconds; clients beat every 60 s while visible
export const LIMITS={answer:500,wish:120,letter:4000,title:40,hwBytes:512*1024,hwDim:1600};
export const LETTER_KINDS=['sad','sleep','happy','miss','badday','custom'];
const other=s=>s==='nesa'?'giver':'nesa';

// ─── Push texts (edit freely) ───
const PUSH={
  qa:{nesa:{title:'سؤال امروز 💭',body:'نسا جواب سؤال امروز رو داد. نوبت توئه!'},giver:{title:'سؤال امروز 💭',body:'من جواب سؤال امروز رو دادم، نوبت توئه 🙈'}},
  lantern:{nesa:{title:'فانوس آرزو 🏮',body:'نسا امروز یه فانوس رها کرد'},giver:{title:'فانوس آرزو 🏮',body:'امروز یه فانوس برات رها کردم 🏮'}},
  letter:title=>({title:'دیلی نسا ✉️',body:`یه نامه برات گذاشتم: «${title}»`}),
  opened:title=>({title:'نامه باز شد ✉️',body:`نسا نامه‌ی «${title}» رو باز کرد`}),
};
const LETTER_TITLES={sad:'وقتی دلت گرفته',sleep:'وقتی خوابت نمی‌بره',happy:'وقتی خیلی خوشحالی',miss:'وقتی دلت برام تنگ شده',badday:'وقتی روز بدی داشتی'};

/** The shared calendar day: Istanbul's date, decided by the server so both sides always agree. */
export const istDate=(d=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);

// ─── Question of the day ───
/** Today's state for one side. theirs is null unless BOTH answered. */
export async function qaToday(side){
  const date=istDate();
  const [m,t]=await Promise.all([db().hget(X.qa,`${date}|${side}`),db().hget(X.qa,`${date}|${other(side)}`)]);
  const mine=parse(m),theirs=parse(t);
  return {date,mine:mine?mine.text:null,theirsAnswered:!!theirs,theirs:mine&&theirs?theirs.text:null};
}
/** Past days (newest first, max 60). Same rule: the other answer only where both answered. */
export async function qaArchive(side){
  const all=await db().hgetall(X.qa)||{};const today=istDate();const days={};
  for(const [f,v] of Object.entries(all)){const [d,s]=f.split('|');if(d>=today)continue;(days[d]=days[d]||{})[s]=parse(v);}
  return Object.keys(days).sort().reverse().slice(0,60).map(d=>{const mine=days[d][side],theirs=days[d][other(side)];
    return {date:d,mine:mine?mine.text:null,theirsAnswered:!!theirs,theirs:mine&&theirs?theirs.text:null};});
}
/** Answers today's question. Editable until both answered, then locked. */
export async function qaAnswer(side,text){
  const t=clean(text,LIMITS.answer);if(!t)return {status:400,body:{error:'empty'}};
  const date=istDate();
  const cur=await qaToday(side);
  if(cur.mine&&cur.theirsAnswered)return {status:409,body:{error:'locked',qa:cur}};
  await db().hset(X.qa,{[`${date}|${side}`]:JSON.stringify({text:t,t:Date.now()})});
  if(!cur.mine)await pushRole(other(side),PUSH.qa[side],{tag:'daily-nesa-qa'});
  return {status:200,body:{ok:true,qa:await qaToday(side)}};
}

// ─── Wish lanterns: one per side per day ───
export async function lanternToday(side){
  const date=istDate();
  const [m,t]=await Promise.all([db().hget(X.lan,`${date}|${side}`),db().hget(X.lan,`${date}|${other(side)}`)]);
  const mine=parse(m),theirs=parse(t);
  return {date,mine:mine?mine.wish:null,theirsReleased:!!theirs,theirs:mine&&theirs?theirs.wish:null};
}
export async function lanternRelease(side,wish){
  const w=clean(wish,LIMITS.wish);if(!w)return {status:400,body:{error:'empty'}};
  const date=istDate(),f=`${date}|${side}`;
  if(await db().hget(X.lan,f))return {status:409,body:{error:'already',lantern:await lanternToday(side)}};
  await db().hset(X.lan,{[f]:JSON.stringify({wish:w,t:Date.now()})});
  await pushRole(other(side),PUSH.lantern[side],{tag:'daily-nesa-lantern'});
  return {status:200,body:{ok:true,lantern:await lanternToday(side)}};
}

// ─── Presence: a flag with a short TTL; costs one SET + one GET per beat ───
export async function beat(side,here){
  if(here)await db().set(X.here(side),'1',{ex:PRESENCE_TTL});else await db().del(X.here(side));
  const o=await db().get(X.here(other(side)));
  return !!(here&&o);
}

// ─── "Open when…" letters ───
async function allLetters(){const all=await db().hgetall(X.letters)||{};return Object.values(all).map(parse).filter(Boolean).sort((a,b)=>a.t-b.t);}
/** Nesa's view: titles only, never the text. */
export async function lettersSealed(){return (await allLetters()).map(({id,kind,title,opened,t})=>({id,kind,title,opened:opened||null,t}));}
/** The giver's view: everything, with opened times. */
export async function lettersFull(){return allLetters();}
export async function letterCreate(body){
  const kind=LETTER_KINDS.includes(body.kind)?body.kind:null;if(!kind)return {status:400,body:{error:'bad kind'}};
  const title=clean(body.title,LIMITS.title)||LETTER_TITLES[kind]||'';
  const text=clean(body.text,LIMITS.letter);
  if(!title||!text)return {status:400,body:{error:'empty'}};
  const item={id:newId(),t:Date.now(),kind,title,text,opened:null};
  await db().hset(X.letters,{[item.id]:JSON.stringify(item)});
  await pushRole('nesa',PUSH.letter(title),{tag:'daily-nesa-letter'});
  return {status:200,body:{ok:true,letter:item}};
}
export async function letterDelete(id){return {status:200,body:{ok:true,removed:await db().hdel(X.letters,String(id||''))}};}
/** Nesa opens one: marks it opened (first time pushes the giver) and returns its text. */
export async function letterOpen(id){
  if(typeof id!=='string'||!/^[a-z0-9]{4,24}$/.test(id))return {status:400,body:{error:'bad id'}};
  const l=parse(await db().hget(X.letters,id));if(!l)return {status:404,body:{error:'gone'}};
  if(!l.opened){l.opened=Date.now();await db().hset(X.letters,{[id]:JSON.stringify(l)});await pushRole('giver',PUSH.opened(l.title),{tag:'daily-nesa-opened'});}
  return {status:200,body:{ok:true,letter:{id:l.id,kind:l.kind,title:l.title,text:l.text,opened:l.opened,t:l.t}}};
}

// ─── Handwriting images ───
// Accepts only a PNG data URL, rebuilds it from whitelisted chunks (drops eXIf/tEXt/iTXt/zTXt and anything
// unknown), and enforces size and dimensions. Returns the clean data URL or null.
const KEEP=new Set(['IHDR','PLTE','tRNS','IDAT','IEND','sRGB','gAMA','cHRM','iCCP']);
const SIG=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
export function cleanPng(dataUrl,{maxBytes=LIMITS.hwBytes,maxDim=LIMITS.hwDim}={}){
  if(typeof dataUrl!=='string'||dataUrl.length>maxBytes*1.4+64)return null;
  const m=/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);if(!m)return null;
  const buf=Buffer.from(m[1],'base64');
  if(buf.length<57||buf.length>maxBytes||!buf.subarray(0,8).equals(SIG))return null;
  const out=[SIG];let p=8,sawIHDR=false,sawIDAT=false,ended=false;
  while(p+12<=buf.length){
    const len=buf.readUInt32BE(p),type=buf.toString('latin1',p+4,p+8),end=p+12+len;
    if(end>buf.length||!/^[A-Za-z]{4}$/.test(type))return null;
    if(!sawIHDR){if(type!=='IHDR'||len!==13)return null;sawIHDR=true;
      const w=buf.readUInt32BE(p+8),h=buf.readUInt32BE(p+12);if(!w||!h||w>maxDim||h>maxDim)return null;}
    if(type==='IDAT')sawIDAT=true;
    if(KEEP.has(type))out.push(buf.subarray(p,end));
    p=end;if(type==='IEND'){ended=true;break;}
  }
  if(!sawIDAT||!ended)return null;
  return 'data:image/png;base64,'+Buffer.concat(out).toString('base64');
}
export async function hwStore(id,clean){await db().set(X.hw(id),clean,{ex:400*86400});}
export async function hwGet(id){if(typeof id!=='string'||!/^[a-z0-9]{4,24}$/.test(id))return null;return await db().get(X.hw(id));}
export async function hwDelete(id){await db().del(X.hw(id));}
