// Shared helpers for the push endpoints. Files starting with "_" are not routes on Vercel.
import {Redis} from '@upstash/redis';
import webpush from 'web-push';
import {createHash,timingSafeEqual,randomBytes,randomInt} from 'node:crypto';

export const SUBS_KEY='nesa:subs';

let redis=null;
export function db(){
  if(redis)return redis;
  const url=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL;
  const token=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
  if(!url||!token)throw new Error('Redis env vars missing');
  redis=new Redis({url,token});return redis;
}
export function _setDb(r){redis=r;} // tests

let vapidReady=false;
export function push(){
  if(!vapidReady){
    const pub=process.env.VAPID_PUBLIC_KEY,priv=process.env.VAPID_PRIVATE_KEY;
    if(!pub||!priv)throw new Error('VAPID env vars missing');
    webpush.setVapidDetails(process.env.VAPID_SUBJECT||'mailto:hello@example.com',pub,priv);vapidReady=true;
  }
  return webpush;
}

export const idOf=endpoint=>createHash('sha256').update(String(endpoint)).digest('hex').slice(0,32);

export function validSub(s){
  return s&&typeof s.endpoint==='string'&&/^https:\/\//.test(s.endpoint)&&s.endpoint.length<1000&&
    s.keys&&typeof s.keys.p256dh==='string'&&typeof s.keys.auth==='string';
}

export async function readJson(req,max=8000){
  if(req.body&&typeof req.body==='object')return req.body;
  if(typeof req.body==='string'){if(req.body.length>max)return null;try{return JSON.parse(req.body);}catch{return null;}}
  let raw='';for await(const c of req){raw+=c;if(raw.length>max)return null;}
  try{return JSON.parse(raw||'null');}catch{return null;}
}

export function send(res,status,obj){res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(obj));}

const MESSAGES=[
  {title:'دیلی نسا 🌸',body:'نسا، گل امروزت رسید 🌸'},
  {title:'دیلی نسا 💧',body:'نسا، گل امروزت تشنه‌ست 💧'},
  {title:'دیلی نسا ✿',body:'یه دسته‌گل تازه منتظرته، با یه نامه‌ی کوچیک ✉️'},
  {title:'دیلی نسا 🌷',body:'صبح بخیر نسا! گل امروز منتظر دست‌های مهربونته.'},
  {title:'دیلی نسا ☀️',body:'امروز هم یه گل قشنگ برات اومده. بیا ببینش ♡'},
];
export function messageFor(date=new Date()){
  const day=Math.floor(date.getTime()/86400000);return MESSAGES[day%MESSAGES.length];
}
export function payload(msg,extra={}){return JSON.stringify({...msg,url:'/',tag:'daily-nesa',...extra});}

/** Sends to one stored record; deletes it if the push service says it's gone. Returns 'ok'|'gone'|'error'. */
export async function deliver(id,rec,data,{urgency='normal'}={}){
  try{await push().sendNotification(rec.sub,data,{TTL:60*60*12,urgency});return 'ok';}
  catch(e){
    if(e&&(e.statusCode===404||e.statusCode===410)){await db().hdel(SUBS_KEY,id);return 'gone';}
    return 'error';
  }
}
export function parseRec(v){if(!v)return null;if(typeof v==='string'){try{return JSON.parse(v);}catch{return null;}}return v;}

// ─────────── v13: live link between the giver (Karaj) and Nesa (Istanbul) ───────────
/** Every Redis key used by the link lives under "nesa:". */
export const K={
  feed:'nesa:feed',            // list, newest first: drops + hearts from the giver to Nesa
  inbox:'nesa:inbox',          // list, newest first: pings, replies and moods from Nesa
  moods:'nesa:moods',          // hash date -> mood key
  seen:'nesa:seen',            // hash drop id -> time Nesa opened it
  settings:'nesa:settings',    // JSON {giverName, meetDate, avatar}
  pings:'nesa:pings',          // counter: Nesa -> giver hearts
  seq:'nesa:feedSeq',
  devices:'nesa:devices',      // hash deviceId (sha256 of token) -> JSON {created,last,label}
  pair:c=>'nesa:pair:'+c,      // one-time pairing code (stored hashed), 15 min          // counter: cursor for the feed (strictly increasing, unlike timestamps)
  water:d=>'nesa:giverWater:'+d,
  rate:(k,ip)=>`nesa:rl:${k}:${ip}`,
};
export const FEED_MAX=200,INBOX_MAX=500;

/**
 * Admin auth: a long random secret in the ADMIN_KEY env var, pasted once into the admin tab on the giver's phone
 * and sent as the "x-admin" header. The 4-digit PIN in app.js only hides the panel UI; it authorizes nothing here.
 * Returns null (= admin API closed) when ADMIN_KEY is unset or shorter than 24 characters.
 */
export function adminKey(){const k=String(process.env.ADMIN_KEY||'').trim();return k.length>=24?k:null;}
const sha=s=>createHash('sha256').update(String(s)).digest();
export const shaHex=s=>createHash('sha256').update(String(s)).digest('hex');
/** Timing-safe: both sides are hashed to 32 bytes first, so length never leaks either. */
export function safeEqual(a,b){return timingSafeEqual(sha(a),sha(b));}
export function isAdmin(req){
  const want=adminKey();if(!want)return false;
  const got=String((req.headers&&req.headers['x-admin'])||'').trim();
  if(!got||got.length>200)return false;
  return safeEqual(got,want);
}

// ─── Pairing Nesa's device: one-time 8-char code (admin) -> random device token (Nesa) ───
const CODE_ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L
export const PAIR_TTL=15*60;
export function newPairCode(){let c='';for(let i=0;i<8;i++)c+=CODE_ABC[randomInt(CODE_ABC.length)];return c;}
export const normCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16);
export const newToken=()=>randomBytes(32).toString('base64url');
/** The stored device id is a hash of the token; the token itself is never stored. */
export const deviceId=token=>shaHex('nesa-device:'+token);
/** Returns the device id for a valid x-link token, else null. */
export async function linkDevice(req){
  const tok=String((req.headers&&req.headers['x-link'])||'').trim();
  if(!/^[A-Za-z0-9_-]{30,80}$/.test(tok))return null;
  const id=deviceId(tok);
  const rec=await db().hget(K.devices,id);
  return rec?id:null;
}

export function ipOf(req){
  const xf=String((req.headers&&(req.headers['x-forwarded-for']||req.headers['x-real-ip']))||'').split(',')[0].trim();
  return (xf||(req.socket&&req.socket.remoteAddress)||'unknown').slice(0,64);
}
/** Fixed-window limiter. Returns true when the call is allowed. */
export async function rateOk(kind,req,limit=30,windowSec=3600){
  const key=K.rate(kind,ipOf(req));
  const n=await db().incr(key);
  if(n===1)await db().expire(key,windowSec);
  return n<=limit;
}

export function parse(v){if(v==null)return null;if(typeof v==='string'){try{return JSON.parse(v);}catch{return null;}}return v;}
/** Trims, strips control characters, caps length. Returns '' for non-strings. */
export function clean(t,max){
  if(typeof t!=='string')return '';
  return t.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').replace(/\r\n?/g,'\n').trim().slice(0,max);
}
export const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;

export async function listJson(key,n=100){const a=await db().lrange(key,0,n-1)||[];return a.map(parse).filter(Boolean);}
export async function pushList(key,obj,max){await db().lpush(key,JSON.stringify(obj));await db().ltrim(key,0,max-1);}
export async function getSettings(){
  const s=parse(await db().get(K.settings))||{};
  return {giverName:s.giverName||'من',meetDate:s.meetDate||null,avatar:s.avatar||null};
}

/** Pushes to every stored subscription with this role ('nesa' = anything without a role). Never throws. */
export async function pushRole(role,msg,extra={}){
  const stats={ok:0,gone:0,error:0};
  let all;try{all=await db().hgetall(SUBS_KEY)||{};}catch{return stats;}
  let data;try{push();data=payload(msg,extra);}catch{return stats;}
  await Promise.all(Object.entries(all).map(async([id,v])=>{
    const rec=parseRec(v);if(!rec||!rec.sub)return;
    if((rec.role||'nesa')!==role)return;
    stats[await deliver(id,rec,data,{urgency:'high'})]++;
  }));
  return stats;
}
