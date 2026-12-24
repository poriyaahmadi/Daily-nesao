// Daily reminder. Vercel Cron calls this with "Authorization: Bearer $CRON_SECRET".
// Only Nesa's devices get it (subscriptions without a role are Nesa's; the giver's phone has role 'giver').
import {db,send,SUBS_KEY,deliver,parseRec,payload,messageFor} from './_lib.js';
export default async function handler(req,res){
  const secret=process.env.CRON_SECRET;
  if(!secret||req.headers.authorization!==`Bearer ${secret}`)return send(res,401,{error:'unauthorized'});
  let all;try{all=await db().hgetall(SUBS_KEY)||{};}catch{return send(res,500,{error:'storage'});}
  const data=payload(messageFor());
  const stats={ok:0,gone:0,error:0,skipped:0};
  await Promise.all(Object.entries(all).map(async([id,v])=>{const rec=parseRec(v);if(!rec||!rec.sub){stats.error++;return;}
    if((rec.role||'nesa')!=='nesa'){stats.skipped++;return;}
    stats[await deliver(id,rec,data)]++;}));
  send(res,200,stats);
}
