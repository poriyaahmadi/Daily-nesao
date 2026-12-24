import {send} from './_lib.js';
export default async function handler(req,res){
  const key=process.env.VAPID_PUBLIC_KEY;
  if(!key)return send(res,503,{error:'not configured'});
  res.setHeader('Cache-Control','public, max-age=3600');
  res.statusCode=200;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({key}));
}
