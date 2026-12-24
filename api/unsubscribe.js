import {db,idOf,readJson,send,SUBS_KEY} from './_lib.js';
export default async function handler(req,res){
  if(req.method!=='POST')return send(res,405,{error:'method'});
  const body=await readJson(req);
  if(!body||typeof body.endpoint!=='string')return send(res,400,{error:'bad request'});
  try{await db().hdel(SUBS_KEY,idOf(body.endpoint));}catch{return send(res,500,{error:'storage'});}
  send(res,200,{ok:true});
}
