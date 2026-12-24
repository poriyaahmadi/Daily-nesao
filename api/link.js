// Nesa's side of the live link. Every call except 'pair' needs header "x-link: <device token>".
// A device gets its token by typing the one-time code the giver creates in the admin tab:
//   POST /api/link {action:'pair', code}  -> {token}   (rate-limited; code is single-use, 15 min)
//   GET  /api/link?since=<seq>&today=YYYY-MM-DD  -> new drops/hearts (n > since), current seq, today's giver-water flag, settings, today's mood
//        &here=1 also marks Nesa present (90 s TTL) and returns together/qa/lantern/letters (sealed: titles only)
//   GET  /api/link?hw=<drop id>       -> {img} handwriting PNG of a drop
//   GET  /api/link?qa=archive         -> past questions (the other answer only where both answered)
//   POST /api/link {action:'ping'|'reply'|'mood'|'seen'|'qa'|'lantern'|'open-letter'|'away', ...}  (token; rate-limited; size-limited)
import {db,send,readJson,K,INBOX_MAX,FEED_MAX,rateOk,clean,newId,DATE_RE,listJson,pushList,getSettings,pushRole,linkDevice,normCode,shaHex,newToken,deviceId,parse} from './_lib.js';
import {qaToday,qaArchive,qaAnswer,lanternToday,lanternRelease,beat,lettersSealed,letterOpen,hwGet} from './_extras.js';

// ─── Push texts the giver receives (edit freely) ───
const PUSH={
  ping:{title:'دیلی نسا 💗',body:'نسا دلش برات تنگ شده 💗'},
  reply:t=>({title:'یه پیام از نسا 💌',body:t.length>90?t.slice(0,90)+'…':t}),
  mood:(emoji,label)=>({title:'حال امروز نسا',body:`${emoji} ${label}`}),
};
export const MOODS={happy:['😊','خوشحال'],calm:['😌','آروم'],tired:['😴','خسته'],missing:['🥺','دلتنگ'],upset:['😣','کلافه']};
const REPLY_MAX=500;

export default async function handler(req,res){
  try{
    if(req.method==='POST'){
      const body=await readJson(req);
      if(body&&body.action==='pair')return await pair(req,res,body);
      const dev=await linkDevice(req);if(!dev)return send(res,401,{error:'not paired'});
      return await act(req,res,body);
    }
    if(req.method==='GET'){
      const dev=await linkDevice(req);if(!dev)return send(res,401,{error:'not paired'});
      await touch(dev);
      return await feed(req,res);
    }
    return send(res,405,{error:'method'});
  }catch(e){return send(res,503,{error:'unavailable'});}
}

async function feed(req,res){
  const q=new URL(req.url||'/','http://x').searchParams;
  if(q.has('hw')){const img=await hwGet(q.get('hw'));return img?send(res,200,{ok:true,img}):send(res,404,{error:'gone'});}
  if(q.get('qa')==='archive')return send(res,200,{ok:true,archive:await qaArchive('nesa')});
  const since=Math.max(0,Number(q.get('since'))||0);
  const today=DATE_RE.test(q.get('today')||'')?q.get('today'):null;
  const items=(await listJson(K.feed,FEED_MAX)).filter(x=>(x.n||0)>since).sort((a,b)=>(a.n||0)-(b.n||0))
    .map(({id,n,t,kind,text,flower})=>({id,n,t,kind,text:text||'',flower:flower||null}));
  const [seq,water,mood,settings]=await Promise.all([
    db().get(K.seq),
    today?db().get(K.water(today)):null,
    today?db().hget(K.moods,today):null,
    getSettings(),
  ]);
  const [together,qa,lantern,letters]=await Promise.all([beat('nesa',q.get('here')==='1'),qaToday('nesa'),lanternToday('nesa'),lettersSealed()]);
  send(res,200,{ok:true,now:Date.now(),seq:Number(seq)||0,items,water:!!water,mood:mood||null,settings,together,qa,lantern,letters});
}

async function pair(req,res,body){
  // 10 tries per hour per IP, 40 per hour overall: 31^8 codes stay out of reach.
  if(!(await rateOk('pair',req,10)))return send(res,429,{error:'slow down'});
  if(!(await rateOk('pairall',{headers:{'x-forwarded-for':'all'}},40)))return send(res,429,{error:'slow down'});
  const code=normCode(body.code);if(code.length!==8)return send(res,400,{error:'bad code'});
  const gone=await db().del(K.pair(shaHex(code))); // del = single use, even under races
  if(!gone)return send(res,403,{error:'wrong or expired code'});
  const token=newToken(),t=Date.now();
  const label=clean(String(body.label||''),40);
  await db().hset(K.devices,{[deviceId(token)]:JSON.stringify({created:t,last:t,label})});
  return send(res,200,{ok:true,token});
}
async function touch(id){try{const r=parse(await db().hget(K.devices,id));if(r&&Date.now()-(r.last||0)>10*60000)await db().hset(K.devices,{[id]:JSON.stringify({...r,last:Date.now()})});}catch{}}

async function act(req,res,body){
  if(!body||typeof body.action!=='string')return send(res,400,{error:'bad request'});
  const a=body.action;
  if(a==='seen'){
    if(!(await rateOk('seen',req,60)))return send(res,429,{error:'slow down'});
    const ids=(Array.isArray(body.ids)?body.ids:[]).filter(x=>typeof x==='string'&&/^[a-z0-9]{4,24}$/.test(x)).slice(0,20);
    if(ids.length)await db().hset(K.seen,Object.fromEntries(ids.map(id=>[id,Date.now()])));
    return send(res,200,{ok:true});
  }
  if(a==='away'){
    if(!(await rateOk('presence',req,120)))return send(res,429,{error:'slow down'});
    await beat('nesa',false);return send(res,200,{ok:true});
  }
  if(['qa','lantern','open-letter'].includes(a)){
    if(!(await rateOk('nesa',req,30)))return send(res,429,{error:'slow down'});
    const r=a==='qa'?await qaAnswer('nesa',body.text):a==='lantern'?await lanternRelease('nesa',body.wish):await letterOpen(body.id);
    return send(res,r.status,r.body);
  }
  if(!['ping','reply','mood'].includes(a))return send(res,400,{error:'bad action'});
  if(!(await rateOk('nesa',req,30)))return send(res,429,{error:'slow down'});
  const t=Date.now(),id=newId();
  if(a==='ping'){
    const n=await db().incr(K.pings);
    await pushList(K.inbox,{id,t,kind:'ping'},INBOX_MAX);
    await pushRole('giver',PUSH.ping,{tag:'daily-nesa-ping'});
    return send(res,200,{ok:true,count:n});
  }
  if(a==='reply'){
    const text=clean(body.text,REPLY_MAX);if(!text)return send(res,400,{error:'empty'});
    const re=typeof body.re==='string'&&/^[a-z0-9]{4,24}$/.test(body.re)?body.re:null;
    await pushList(K.inbox,{id,t,kind:'reply',text,re},INBOX_MAX);
    await pushRole('giver',PUSH.reply(text),{tag:'daily-nesa-reply-'+id});
    return send(res,200,{ok:true,id});
  }
  // mood
  const mood=String(body.mood||'');if(!MOODS[mood])return send(res,400,{error:'bad mood'});
  const date=DATE_RE.test(body.date||'')?body.date:new Date(t).toISOString().slice(0,10);
  await db().hset(K.moods,{[date]:mood});
  await pushList(K.inbox,{id,t,kind:'mood',mood,date},INBOX_MAX);
  await pushRole('giver',PUSH.mood(...MOODS[mood]),{tag:'daily-nesa-mood'});
  return send(res,200,{ok:true});
}
