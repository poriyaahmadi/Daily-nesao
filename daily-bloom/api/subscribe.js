// Stores a push subscription. role: 'nesa' (default) or 'giver' (needs the admin header).
import {db,idOf,validSub,readJson,send,SUBS_KEY,isAdmin} from './_lib.js';
export default async function handler(req,res){
  if(req.method!=='POST')return send(res,405,{error:'method'});
  const body=await readJson(req);const sub=body&&body.subscription;
  if(!validSub(sub))return send(res,400,{error:'bad subscription'});
  const role=body.role==='giver'?'giver':'nesa';
  if(role==='giver'&&!isAdmin(req))return send(res,401,{error:'unauthorized'});
  const tz=Number.isFinite(+body.tz)?Math.max(-840,Math.min(840,Math.round(+body.tz))):-210;
  const hour=Number.isFinite(+body.hour)?Math.max(0,Math.min(23,Math.round(+body.hour))):9;
  const id=idOf(sub.endpoint);
  try{await db().hset(SUBS_KEY,{[id]:JSON.stringify({sub:{endpoint:sub.endpoint,keys:{p256dh:sub.keys.p256dh,auth:sub.keys.auth}},tz,hour,role,created:Date.now()})});}
  catch(e){return send(res,500,{error:'storage'});}
  send(res,200,{ok:true,role});
}
