// Shared helpers for the push endpoints. Files starting with "_" are not routes on Vercel.
import {Redis} from '@upstash/redis';
import webpush from 'web-push';
import {createHash} from 'node:crypto';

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

export async function readJson(req){
  if(req.body&&typeof req.body==='object')return req.body;
  if(typeof req.body==='string'){try{return JSON.parse(req.body);}catch{return null;}}
  let raw='';for await(const c of req)raw+=c;if(raw.length>8000)return null;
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
export async function deliver(id,rec,data){
  try{await push().sendNotification(rec.sub,data,{TTL:60*60*12,urgency:'normal'});return 'ok';}
  catch(e){
    if(e&&(e.statusCode===404||e.statusCode===410)){await db().hdel(SUBS_KEY,id);return 'gone';}
    return 'error';
  }
}
export function parseRec(v){if(!v)return null;if(typeof v==='string'){try{return JSON.parse(v);}catch{return null;}}return v;}
