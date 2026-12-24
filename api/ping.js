// "Send me a test": only pushes to the caller's own, already-stored subscription, once a minute.
import {db,idOf,readJson,send,SUBS_KEY,deliver,parseRec,payload} from './_lib.js';
export default async function handler(req,res){
  if(req.method!=='POST')return send(res,405,{error:'method'});
  const body=await readJson(req);
  if(!body||typeof body.endpoint!=='string')return send(res,400,{error:'bad request'});
  const id=idOf(body.endpoint);
  try{
    const rec=parseRec(await db().hget(SUBS_KEY,id));
    if(!rec)return send(res,404,{error:'not subscribed'});
    const fresh=await db().set('nesa:ping:'+id,'1',{nx:true,ex:60});
    if(!fresh)return send(res,429,{error:'slow down'});
    const r=await deliver(id,rec,payload({title:'دیلی نسا ✿',body:'اعلان‌ها روشنه! هر روز صبح خبرت می‌کنم 🌸'},{tag:'daily-nesa-test'}));
    send(res,r==='ok'?200:502,{result:r});
  }catch{send(res,500,{error:'server'});}
}
