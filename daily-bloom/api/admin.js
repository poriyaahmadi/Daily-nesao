// The giver's side of the live link. Every call needs header "x-admin: <ADMIN_KEY>" (a long random env secret).
// Fails closed: 503 when ADMIN_KEY is missing or shorter than 24 characters.
//   GET  /api/admin -> inbox, moods, sent drops (with seen time), settings, counters, paired devices
//   POST /api/admin {action:'drop'|'water'|'heart'|'settings'|'unsend'|'clear-inbox'|'pair-code'|'revoke'
//                    |'qa'|'lantern'|'here'|'away'|'letter'|'letter-delete', ...}
//   drop kind 'handwriting' carries {image: PNG data URL}; it is re-built without metadata chunks, max 512 KB / 1600 px.
import {db,send,readJson,K,FEED_MAX,isAdmin,rateOk,clean,newId,DATE_RE,listJson,pushList,getSettings,pushRole,parse,SUBS_KEY,parseRec,ipOf,adminKey,newPairCode,shaHex,PAIR_TTL} from './_lib.js';
import {qaToday,qaArchive,qaAnswer,lanternToday,lanternRelease,beat,lettersFull,letterCreate,letterDelete,cleanPng,hwStore,hwDelete,X} from './_extras.js';

// ─── Push texts Nesa receives (edit freely) ───
const PUSH={
  drop:{title:'دیلی نسا 🕊️',body:'یه چیزی از راه رسید 🕊️'},
  water:{title:'دیلی نسا 💧',body:'از راه دور به گلت آب دادم 💧'},
  heart:name=>({title:'دیلی نسا 💗',body:name&&name!=='من'?`${name} دلش برات تنگ شده 💗`:'دلم برات تنگ شده 💗'}),
};
const LIMIT={message:500,letter:4000,name:24};
const HAIR=['short','long','bun','curly'];
const COLOR=/^#[0-9a-f]{6}$/i,FLOWER=/^[a-z0-9-]{1,32}$/;

export default async function handler(req,res){
  if(!adminKey())return send(res,503,{error:'not configured'});
  try{
    // Slow down key guessing: after 20 wrong tries an IP is locked out for an hour (even with the right PIN).
    const failKey=K.rate('adminfail',ipOf(req));
    if((Number(await db().get(failKey))||0)>=20)return send(res,429,{error:'slow down'});
    if(!isAdmin(req)){await rateOk('adminfail',req,20);return send(res,401,{error:'unauthorized'});}
    if(req.method==='GET')return await overview(res);
    if(req.method==='POST')return await act(req,res);
    return send(res,405,{error:'method'});
  }catch(e){return send(res,503,{error:'unavailable'});}
}

async function overview(res){
  const [inbox,sent,moods,seen,settings,pings,subs,devs]=await Promise.all([
    listJson(K.inbox,200),listJson(K.feed,60),db().hgetall(K.moods),db().hgetall(K.seen),getSettings(),db().get(K.pings),db().hgetall(SUBS_KEY),db().hgetall(K.devices),
  ]);
  const [qa,qaPast,lantern,letters,nesaHere]=await Promise.all([qaToday('giver'),qaArchive('giver'),lanternToday('giver'),lettersFull(),db().get(X.here('nesa'))]);
  const devices=Object.entries(devs||{}).map(([id,v])=>{const r=parse(v)||{};return {id:id.slice(0,16),created:r.created||0,last:r.last||0,label:r.label||''};}).sort((a,b)=>b.created-a.created);
  const roles={nesa:0,giver:0};
  for(const v of Object.values(subs||{})){const r=parseRec(v);if(r&&r.sub)roles[r.role==='giver'?'giver':'nesa']++;}
  const seenMap=seen||{};
  send(res,200,{ok:true,now:Date.now(),inbox,moods:moods||{},settings,pings:Number(pings)||0,subs:roles,devices,qa,qaPast,lantern,letters,nesaHere:!!nesaHere,
    sent:sent.map(x=>({...x,seen:seenMap[x.id]?Number(seenMap[x.id]):null}))});
}

async function act(req,res){
  const body=await readJson(req,900000); // room for one handwriting image
  if(!body||typeof body.action!=='string')return send(res,400,{error:'bad request'});
  const a=body.action,t=Date.now();
  if(a==='here'||a==='away'){
    const together=await beat('giver',a==='here');
    if(a==='away')return send(res,200,{ok:true});
    const [qa,lantern]=await Promise.all([qaToday('giver'),lanternToday('giver')]);
    return send(res,200,{ok:true,together,qa,lantern});
  }
  if(a==='qa'||a==='lantern'||a==='letter'||a==='letter-delete'){
    const r=a==='qa'?await qaAnswer('giver',body.text):a==='lantern'?await lanternRelease('giver',body.wish):a==='letter'?await letterCreate(body):await letterDelete(body.id);
    return send(res,r.status,r.body);
  }
  if(a==='drop'&&body.kind==='handwriting'){
    const img=cleanPng(body.image);if(!img)return send(res,400,{error:'bad image'});
    const item={id:newId(),n:await db().incr(K.seq),t,kind:'handwriting',text:clean(body.text,200),flower:null};
    await hwStore(item.id,img);
    await pushList(K.feed,item,FEED_MAX);
    const p=await pushRole('nesa',{title:'دیلی نسا 🕊️',body:'یه چیزی از راه رسید 🕊️'},{tag:'daily-nesa-drop'});
    return send(res,200,{ok:true,item,push:p});
  }
  if(a==='drop'){
    const kind=['message','letter','flower'].includes(body.kind)?body.kind:null;if(!kind)return send(res,400,{error:'bad kind'});
    const text=clean(body.text,kind==='letter'?LIMIT.letter:LIMIT.message);
    const flower=kind==='flower'?(FLOWER.test(body.flower||'')?body.flower:null):null;
    if(kind==='flower'&&!flower)return send(res,400,{error:'bad flower'});
    if(kind!=='flower'&&!text)return send(res,400,{error:'empty'});
    const item={id:newId(),n:await db().incr(K.seq),t,kind,text,flower};
    await pushList(K.feed,item,FEED_MAX);
    const p=await pushRole('nesa',PUSH.drop,{tag:'daily-nesa-drop'});
    return send(res,200,{ok:true,item,push:p});
  }
  if(a==='heart'){
    const item={id:newId(),n:await db().incr(K.seq),t,kind:'heart',text:'',flower:null};
    await pushList(K.feed,item,FEED_MAX);
    const s=await getSettings();
    const p=await pushRole('nesa',PUSH.heart(s.giverName),{tag:'daily-nesa-heart'});
    return send(res,200,{ok:true,item,push:p});
  }
  if(a==='water'){
    if(!DATE_RE.test(body.date||''))return send(res,400,{error:'bad date'});
    const fresh=await db().set(K.water(body.date),String(t),{nx:true,ex:3*86400});
    const p=fresh?await pushRole('nesa',PUSH.water,{tag:'daily-nesa-water'}):null;
    return send(res,200,{ok:true,already:!fresh,push:p});
  }
  if(a==='settings'){
    const cur=parse(await db().get(K.settings))||{};
    const next={...cur};
    if('giverName' in body){next.giverName=clean(body.giverName,LIMIT.name)||'من';}
    if('meetDate' in body){next.meetDate=DATE_RE.test(body.meetDate||'')?body.meetDate:null;}
    if('avatar' in body){
      const v=body.avatar;
      next.avatar=v&&typeof v==='object'?{
        hair:HAIR.includes(v.hair)?v.hair:'short',
        hairColor:COLOR.test(v.hairColor||'')?v.hairColor:'#3a2a24',
        outfit:COLOR.test(v.outfit||'')?v.outfit:'#a98ad8',
      }:null;
    }
    await db().set(K.settings,JSON.stringify(next));
    return send(res,200,{ok:true,settings:await getSettings()});
  }
  if(a==='unsend'){
    const id=String(body.id||'');
    const all=await listJson(K.feed,FEED_MAX);const keep=all.filter(x=>x.id!==id);
    if(keep.length!==all.length){await hwDelete(id);await db().del(K.feed);if(keep.length)await db().rpush(K.feed,...keep.map(x=>JSON.stringify(x)));}
    return send(res,200,{ok:true,removed:all.length-keep.length});
  }
  if(a==='pair-code'){
    const code=newPairCode();
    await db().set(K.pair(shaHex(code)),String(t),{ex:PAIR_TTL});
    return send(res,200,{ok:true,code,expires:t+PAIR_TTL*1000});
  }
  if(a==='revoke'){
    const pre=String(body.id||'');if(!/^[0-9a-f]{16}$/.test(pre))return send(res,400,{error:'bad id'});
    const all=Object.keys(await db().hgetall(K.devices)||{});let removed=0;
    for(const id of all)if(id.startsWith(pre))removed+=await db().hdel(K.devices,id);
    return send(res,200,{ok:true,removed});
  }
  if(a==='clear-inbox'){await db().del(K.inbox);return send(res,200,{ok:true});}
  return send(res,400,{error:'bad action'});
}
