// Unit tests for the live-link API with an in-memory Redis and a fake web-push.
// Run from the project root:  node dev/connect-api.test.mjs
// (No npm install needed: '@upstash/redis' and 'web-push' are stubbed with module hooks.)
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deflateSync,crc32} from 'node:zlib';

const STUBS={
  '@upstash/redis':'export class Redis{constructor(){throw new Error("real redis in tests")}}',
  'web-push':'export default {setVapidDetails(){},async sendNotification(sub,data,opts){const f=globalThis.__pushFail&&globalThis.__pushFail(sub);if(f){const e=new Error("x");e.statusCode=f;throw e;}globalThis.__sent.push({endpoint:sub.endpoint,data:JSON.parse(data),opts});}}',
};
registerHooks({resolve(spec,ctx,next){if(STUBS[spec])return {url:'data:text/javascript,'+encodeURIComponent(STUBS[spec]),shortCircuit:true};return next(spec,ctx);}});
globalThis.__sent=[];
process.env.ADMIN_KEY='test-only-admin-key-'+Math.random().toString(36).slice(2)+'xxxxxxxx'; // random per run, never a real key
process.env.VAPID_PUBLIC_KEY='pub';process.env.VAPID_PRIVATE_KEY='priv';process.env.CRON_SECRET='cs';

class FakeRedis{
  constructor(){this.m=new Map();this.ttl=new Map();}
  async get(k){return this.m.has(k)?this.m.get(k):null;}
  async set(k,v,o={}){if(o.nx&&this.m.has(k))return null;this.m.set(k,String(v));if(o.ex)this.ttl.set(k,o.ex);return 'OK';}
  async del(...ks){let n=0;for(const k of ks)n+=this.m.delete(k)?1:0;return n;}
  async incr(k){const n=(Number(this.m.get(k))||0)+1;this.m.set(k,String(n));return n;}
  async expire(k,s){this.ttl.set(k,s);return 1;}
  L(k){if(!this.m.has(k))this.m.set(k,[]);return this.m.get(k);}
  async lpush(k,...v){const l=this.L(k);for(const x of v)l.unshift(x);return l.length;}
  async rpush(k,...v){const l=this.L(k);l.push(...v);return l.length;}
  async lrange(k,a,b){const l=this.m.get(k)||[];return l.slice(a,b<0?l.length+b+1:b+1);}
  async ltrim(k,a,b){const l=this.m.get(k);if(l)this.m.set(k,l.slice(a,b+1));return 'OK';}
  H(k){if(!this.m.has(k))this.m.set(k,{});return this.m.get(k);}
  async hset(k,o){Object.assign(this.H(k),Object.fromEntries(Object.entries(o).map(([a,b])=>[a,String(b)])));return 1;}
  async hget(k,f){const h=this.m.get(k);return h&&f in h?h[f]:null;}
  async hgetall(k){const h=this.m.get(k);return h&&Object.keys(h).length?{...h}:null;}
  async hdel(k,f){const h=this.m.get(k);if(h&&f in h){delete h[f];return 1;}return 0;}
}

const lib=await import('../api/_lib.js');
const ex=await import('../api/_extras.js');
const link=(await import('../api/link.js')).default;
const admin=(await import('../api/admin.js')).default;
const subscribe=(await import('../api/subscribe.js')).default;
const cron=(await import('../api/cron.js')).default;


let TOKEN=null; // Nesa's paired device token, sent as x-link on /api/link calls (unless noLink)
function call(h,{method='GET',url='/',body,headers={},ip='1.1.1.1',noLink=false}={}){
  return new Promise((resolve,reject)=>{
    const auto=h===link&&TOKEN&&!noLink?{'x-link':TOKEN}:{};
    const req={method,url,body,headers:{'x-forwarded-for':ip,...auto,...headers},socket:{remoteAddress:ip}};
    const res={statusCode:0,headers:{},setHeader(k,v){this.headers[k]=v;},end(s){resolve({status:this.statusCode,json:JSON.parse(s)});}};
    h(req,res).catch(reject);
  });
}
const A={'x-admin':process.env.ADMIN_KEY};
const sub=n=>({endpoint:'https://push.example/'+n,keys:{p256dh:'p',auth:'a'}});
let passed=0;const test=async(name,fn)=>{await fn();passed++;console.log('  ✓',name);};
async function pairDevice(ip='1.1.1.1'){
  const c=await call(admin,{method:'POST',headers:A,body:{action:'pair-code'}});
  const p=await call(link,{method:'POST',body:{action:'pair',code:c.json.code},ip,noLink:true});
  assert.equal(p.status,200);return p.json.token;
}
const fresh=async({paired=true}={})=>{const r=new FakeRedis();lib._setDb(r);globalThis.__sent=[];globalThis.__pushFail=null;TOKEN=null;if(paired)TOKEN=await pairDevice('7.7.7.7');return r;};

console.log('connect API');

await test('missing Redis env -> link answers 503 (client hides UI)',async()=>{
  lib._setDb(null);delete process.env.KV_REST_API_URL;delete process.env.UPSTASH_REDIS_REST_URL;
  const r=await call(link,{url:'/api/link?since=0&today=2026-12-19',headers:{'x-link':'A'.repeat(43)}});assert.equal(r.status,503);
  assert.equal((await call(link,{method:'POST',body:{action:'pair',code:'ABCDEFGH'}})).status,503);
  const r2=await call(admin,{headers:A});assert.equal(r2.status,503);
});

await test('subscribe roles: nesa default, giver needs admin header',async()=>{
  const db=await fresh();
  assert.equal((await call(subscribe,{method:'POST',body:{subscription:sub(1)}})).json.role,'nesa');
  assert.equal((await call(subscribe,{method:'POST',body:{subscription:sub(2),role:'giver'}})).status,401);
  assert.equal((await call(subscribe,{method:'POST',body:{subscription:sub(2),role:'giver'},headers:A})).json.role,'giver');
  const recs=Object.values(db.m.get(lib.SUBS_KEY)).map(JSON.parse);
  assert.deepEqual(recs.map(r=>r.role).sort(),['giver','nesa']);
});

await test('cron only reminds Nesa (and old role-less subs)',async()=>{
  const db=await fresh();
  await call(subscribe,{method:'POST',body:{subscription:sub(1)}});
  await call(subscribe,{method:'POST',body:{subscription:sub(2),role:'giver'},headers:A});
  await db.hset(lib.SUBS_KEY,{old:JSON.stringify({sub:sub(3)})}); // pre-v13 record, no role
  const r=await call(cron,{headers:{authorization:'Bearer cs'}});
  assert.equal(r.json.ok,2);assert.equal(r.json.skipped,1);
  assert.deepEqual(__sent.map(s=>s.endpoint).sort(),['https://push.example/1','https://push.example/3']);
});

await test('admin fails closed (503) without ADMIN_KEY or with a short one',async()=>{
  await fresh();const keep=process.env.ADMIN_KEY;
  delete process.env.ADMIN_KEY;
  assert.equal((await call(admin,{headers:A})).status,503);
  assert.equal((await call(admin,{headers:{'x-admin':''}})).status,503);
  process.env.ADMIN_KEY='short-key-123';
  assert.equal((await call(admin,{headers:{'x-admin':'short-key-123'}})).status,503);
  // the giver role can't subscribe either
  assert.equal((await call(subscribe,{method:'POST',body:{subscription:sub(9),role:'giver'},headers:{'x-admin':'short-key-123'}})).status,401);
  process.env.ADMIN_KEY=keep;
  assert.equal((await call(admin,{headers:A})).status,200);
});

await test('the old PIN hash authorizes nothing',async()=>{
  await fresh();
  const pinHash=createHash('sha256').update('8580').digest('hex');
  assert.equal((await call(admin,{headers:{'x-admin':pinHash}})).status,401);
  assert.equal((await call(admin,{headers:{'x-admin':'8580'}})).status,401);
  assert.equal((await call(subscribe,{method:'POST',body:{subscription:sub(9),role:'giver'},headers:{'x-admin':pinHash}})).status,401);
});

await test('admin auth: wrong/missing key -> 401, IP locked after 20 fails',async()=>{
  await fresh();
  assert.equal((await call(admin)).status,401);
  assert.equal((await call(admin,{headers:{'x-admin':process.env.ADMIN_KEY+'x'}})).status,401);
  for(let i=0;i<20;i++)assert.equal((await call(admin,{ip:'9.9.9.9'})).status,401);
  assert.equal((await call(admin,{ip:'9.9.9.9'})).status,429);
  assert.equal((await call(admin,{headers:A,ip:'9.9.9.9'})).status,429); // locked out: no guessing through
  assert.equal((await call(admin,{headers:A,ip:'8.8.8.8'})).status,200);
});

await test('unpaired: GET and POST /api/link -> 401; reminders still subscribe without pairing',async()=>{
  await fresh({paired:false});
  assert.equal((await call(link,{url:'/api/link'})).status,401);
  assert.equal((await call(link,{method:'POST',body:{action:'ping'}})).status,401);
  assert.equal((await call(link,{method:'POST',body:{action:'reply',text:'hi'},headers:{'x-link':'A'.repeat(43)}})).status,401);
  assert.equal((await call(subscribe,{method:'POST',body:{subscription:sub(1)}})).status,200);
});

await test('pairing: one-time code -> token; token hash stored, not the token',async()=>{
  const db=await fresh({paired:false});
  const c=await call(admin,{method:'POST',headers:A,body:{action:'pair-code'}});
  assert.match(c.json.code,/^[A-HJKMNP-Z2-9]{8}$/);
  assert.equal([...db.ttl.entries()].find(([k])=>k.startsWith('nesa:pair:'))[1],900);
  const pretty=c.json.code.toLowerCase().replace(/(....)/,'$1-'); // typed in lowercase with a dash: still fine
  const p=await call(link,{method:'POST',body:{action:'pair',code:pretty,label:'iPhone'}});
  assert.equal(p.status,200);const tok=p.json.token;assert.ok(tok.length>=40);
  const stored=JSON.stringify([...db.m.entries()]);
  assert.ok(!stored.includes(tok),'raw token must not be stored');
  assert.ok(!stored.includes(c.json.code),'raw code must not be stored');
  assert.equal((await call(link,{url:'/api/link',headers:{'x-link':tok}})).status,200);
  // single use
  assert.equal((await call(link,{method:'POST',body:{action:'pair',code:c.json.code}})).status,403);
  assert.equal((await call(link,{method:'POST',body:{action:'pair',code:'ABC'}})).status,400);
  const o=await call(admin,{headers:A});assert.equal(o.json.devices.length,1);assert.equal(o.json.devices[0].label,'iPhone');
});

await test('pairing: expired code is rejected',async()=>{
  const db=await fresh({paired:false});
  const c=await call(admin,{method:'POST',headers:A,body:{action:'pair-code'}});
  for(const k of [...db.m.keys()])if(k.startsWith('nesa:pair:'))db.m.delete(k); // what Redis does after 15 min
  assert.equal((await call(link,{method:'POST',body:{action:'pair',code:c.json.code}})).status,403);
});

await test('pairing: guesses are rate-limited per IP and overall',async()=>{
  await fresh({paired:false});
  for(let i=0;i<10;i++)assert.equal((await call(link,{method:'POST',body:{action:'pair',code:'AAAAAAAA'},ip:'4.4.4.4'})).status,403);
  assert.equal((await call(link,{method:'POST',body:{action:'pair',code:'AAAAAAAA'},ip:'4.4.4.4'})).status,429);
  for(let i=0;i<30;i++)await call(link,{method:'POST',body:{action:'pair',code:'AAAAAAAA'},ip:'4.4.5.'+i}); // 10 + 30 = 40 counted
  const c=await call(admin,{method:'POST',headers:A,body:{action:'pair-code'}});
  assert.equal((await call(link,{method:'POST',body:{action:'pair',code:c.json.code},ip:'3.3.3.3'})).status,429); // 41st try this hour
});

await test('revoked device loses access, others keep it',async()=>{
  await fresh();const other=await pairDevice('2.2.2.2');
  const o=await call(admin,{headers:A});assert.equal(o.json.devices.length,2);
  const mine=lib.deviceId(TOKEN).slice(0,16);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'revoke',id:mine}})).json.removed,1);
  assert.equal((await call(link,{url:'/api/link'})).status,401);
  assert.equal((await call(link,{method:'POST',body:{action:'ping'}})).status,401);
  assert.equal((await call(link,{url:'/api/link',headers:{'x-link':other}})).status,200);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'revoke',id:'zz'}})).status,400);
});

await test('drops: message / letter / flower -> feed + push to nesa only',async()=>{
  await fresh();
  await call(subscribe,{method:'POST',body:{subscription:sub(1)}});
  await call(subscribe,{method:'POST',body:{subscription:sub(2),role:'giver'},headers:A});
  const m=await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'message',text:'  سلام نسا \u0007 '}});
  assert.equal(m.status,200);assert.equal(m.json.item.text,'سلام نسا');
  assert.equal(__sent.length,1);assert.equal(__sent[0].endpoint,'https://push.example/1');
  assert.equal(__sent[0].data.body,'یه چیزی از راه رسید 🕊️');
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'message',text:'x'.repeat(900)}})).json.item.text.length,500);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'letter',text:'y'.repeat(5000)}})).json.item.text.length,4000);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'flower',flower:'peony',text:'برات'}})).json.item.flower,'peony');
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'flower',flower:'<script>'}})).status,400);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'message',text:'   '}})).status,400);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'bomb',text:'x'}})).status,400);
  const f=await call(link,{url:'/api/link?since=0&today=2026-12-19'});
  assert.equal(f.json.items.length,4);assert.deepEqual(f.json.items.map(x=>x.kind),['message','message','letter','flower']);
  assert.equal(f.json.seq,4);
  const since=f.json.items[1].n;
  const f2=await call(link,{url:`/api/link?since=${since}`});
  assert.deepEqual(f2.json.items.map(x=>x.kind),['letter','flower']);
});

await test('unsend removes one drop',async()=>{
  await fresh();
  const a=await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'message',text:'one'}});
  await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'message',text:'two'}});
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'unsend',id:a.json.item.id}})).json.removed,1);
  const f=await call(link,{url:'/api/link'});assert.deepEqual(f.json.items.map(x=>x.text),['two']);
});

await test('water from afar: once per date, visible in Nesa feed for that date',async()=>{
  await fresh();await call(subscribe,{method:'POST',body:{subscription:sub(1)}});
  const w=await call(admin,{method:'POST',headers:A,body:{action:'water',date:'2026-12-19'}});
  assert.equal(w.json.already,false);assert.equal(__sent.length,1);
  const w2=await call(admin,{method:'POST',headers:A,body:{action:'water',date:'2026-12-19'}});
  assert.equal(w2.json.already,true);assert.equal(__sent.length,1);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'water',date:'tomorrow'}})).status,400);
  assert.equal((await call(link,{url:'/api/link?today=2026-12-19'})).json.water,true);
  assert.equal((await call(link,{url:'/api/link?today=2026-12-20'})).json.water,false);
});

await test('hearts both ways + ping counter + giver push',async()=>{
  await fresh();
  await call(subscribe,{method:'POST',body:{subscription:sub(1)}});
  await call(subscribe,{method:'POST',body:{subscription:sub(2),role:'giver'},headers:A});
  const p=await call(link,{method:'POST',body:{action:'ping'}});assert.equal(p.json.count,1);
  assert.equal(__sent.at(-1).endpoint,'https://push.example/2');assert.equal(__sent.at(-1).data.body,'نسا دلش برات تنگ شده 💗');
  await call(link,{method:'POST',body:{action:'ping'}});
  const h=await call(admin,{method:'POST',headers:A,body:{action:'heart'}});assert.equal(h.json.item.kind,'heart');
  assert.equal(__sent.at(-1).endpoint,'https://push.example/1');assert.equal(__sent.at(-1).data.body,'دلم برات تنگ شده 💗');
  await call(admin,{method:'POST',headers:A,body:{action:'settings',giverName:'پوریا'}});
  await call(admin,{method:'POST',headers:A,body:{action:'heart'}});
  assert.equal(__sent.at(-1).data.body,'پوریا دلش برات تنگ شده 💗');
  const o=await call(admin,{headers:A});assert.equal(o.json.pings,2);assert.equal(o.json.inbox.filter(x=>x.kind==='ping').length,2);
  assert.deepEqual(o.json.subs,{nesa:1,giver:1});
});

await test('replies: 500-char cap, empty rejected, re id kept, goes to inbox',async()=>{
  await fresh();
  assert.equal((await call(link,{method:'POST',body:{action:'reply',text:'  '}})).status,400);
  await call(link,{method:'POST',body:{action:'reply',text:'ز'.repeat(800),re:'abc123'}});
  await call(link,{method:'POST',body:{action:'reply',text:'مرسی',re:'../bad'}});
  const o=await call(admin,{headers:A});
  const [b,a]=o.json.inbox;assert.equal(a.text.length,500);assert.equal(a.re,'abc123');assert.equal(b.re,null);
});

await test('mood: valid keys only, stored per date, today mood in feed',async()=>{
  await fresh();
  assert.equal((await call(link,{method:'POST',body:{action:'mood',mood:'angry'}})).status,400);
  await call(link,{method:'POST',body:{action:'mood',mood:'missing',date:'2026-12-19'}});
  await call(link,{method:'POST',body:{action:'mood',mood:'calm',date:'2026-12-18'}});
  const o=await call(admin,{headers:A});assert.deepEqual(o.json.moods,{'2026-12-19':'missing','2026-12-18':'calm'});
  assert.equal((await call(link,{url:'/api/link?today=2026-12-19'})).json.mood,'missing');
});

await test('rate limit: 30 Nesa posts per hour per IP',async()=>{
  await fresh();
  for(let i=0;i<30;i++)assert.equal((await call(link,{method:'POST',body:{action:'ping'},ip:'5.5.5.5'})).status,200);
  assert.equal((await call(link,{method:'POST',body:{action:'ping'},ip:'5.5.5.5'})).status,429);
  assert.equal((await call(link,{method:'POST',body:{action:'ping'},ip:'6.6.6.6'})).status,200);
  assert.equal((await call(link,{method:'POST',body:{action:'nope'}})).status,400);
  assert.equal((await call(link,{method:'POST',body:'not json'})).status,400);
});

await test('seen receipts show in admin sent list',async()=>{
  await fresh();
  const d=await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'message',text:'hi'}});
  let o=await call(admin,{headers:A});assert.equal(o.json.sent[0].seen,null);
  await call(link,{method:'POST',body:{action:'seen',ids:[d.json.item.id,'<bad>']}});
  o=await call(admin,{headers:A});assert.ok(o.json.sent[0].seen>0);
});

await test('settings: validation + defaults, visible to Nesa',async()=>{
  await fresh();
  let f=await call(link,{url:'/api/link'});assert.deepEqual(f.json.settings,{giverName:'من',meetDate:null,avatar:null});
  await call(admin,{method:'POST',headers:A,body:{action:'settings',giverName:'   ',meetDate:'2027-01-05',avatar:{hair:'curly',hairColor:'#112233',outfit:'red'}}});
  f=await call(link,{url:'/api/link'});
  assert.deepEqual(f.json.settings,{giverName:'من',meetDate:'2027-01-05',avatar:{hair:'curly',hairColor:'#112233',outfit:'#a98ad8'}});
  await call(admin,{method:'POST',headers:A,body:{action:'settings',meetDate:''}});
  f=await call(link,{url:'/api/link'});assert.equal(f.json.settings.meetDate,null);assert.equal(f.json.settings.avatar.hair,'curly');
});

await test('gone subscriptions are cleaned up on push',async()=>{
  const db=await fresh();
  await call(subscribe,{method:'POST',body:{subscription:sub(7)}});
  globalThis.__pushFail=()=>410;
  const r=await call(admin,{method:'POST',headers:A,body:{action:'heart'}});
  assert.equal(r.json.push.gone,1);assert.equal(await db.hgetall(lib.SUBS_KEY),null);
});

await test('clear inbox',async()=>{
  await fresh();await call(link,{method:'POST',body:{action:'ping'}});
  await call(admin,{method:'POST',headers:A,body:{action:'clear-inbox'}});
  assert.equal((await call(admin,{headers:A})).json.inbox.length,0);
});

// ─────────── extras: question of the day, presence, open-when letters, handwriting, lanterns ───────────
const raw=r=>JSON.stringify(r.json);
const feedOf=async(q='')=>call(link,{url:'/api/link?since=0&today=2026-12-22'+q});
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type,'latin1'),data]);const c=Buffer.alloc(4);c.writeUInt32BE(crc32(td)>>>0);return Buffer.concat([len,td,c]);}
function makePng(w,h,{extra=[],pad=0}={}){
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;
  const rows=Buffer.alloc(Math.min(h,4)*(1+w*4));
  const idat=deflateSync(Buffer.concat([rows,Buffer.alloc(pad)]),{level:0});
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),chunk('IHDR',ihdr),...extra,chunk('IDAT',idat),chunk('IEND',Buffer.alloc(0))]);
}
const url=b=>'data:image/png;base64,'+b.toString('base64');

await test('question of the day: the other answer never leaks before both answered (both sides)',async()=>{
  await fresh();
  const SECRET_N='جواب-محرمانه-نسا',SECRET_G='giver-secret-answer';
  let r=await call(link,{method:'POST',body:{action:'qa',text:SECRET_N}});
  assert.equal(r.status,200);assert.equal(r.json.qa.mine,SECRET_N);assert.equal(r.json.qa.theirs,null);
  // the giver sees "answered" but not the text — in the overview, in 'here' beats, everywhere
  let o=await call(admin,{headers:A});assert.equal(o.json.qa.theirsAnswered,true);assert.equal(o.json.qa.theirs,null);
  assert.ok(!raw(o).includes(SECRET_N),'overview leaks Nesa answer');
  const h=await call(admin,{method:'POST',headers:A,body:{action:'here'}});assert.ok(!raw(h).includes(SECRET_N));
  // Nesa may edit while waiting
  r=await call(link,{method:'POST',body:{action:'qa',text:SECRET_N+'2'}});assert.equal(r.status,200);
  // giver answers -> both revealed
  r=await call(admin,{method:'POST',headers:A,body:{action:'qa',text:SECRET_G}});assert.equal(r.json.qa.theirs,SECRET_N+'2');
  const f=await feedOf();assert.equal(f.json.qa.theirs,SECRET_G);assert.equal(f.json.qa.date,ex.istDate());
  // locked after both
  assert.equal((await call(link,{method:'POST',body:{action:'qa',text:'change'}})).status,409);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'qa',text:'change'}})).status,409);
  assert.equal((await call(link,{method:'POST',body:{action:'qa',text:'   '}})).status,400);
  assert.equal((await call(link,{method:'POST',body:{action:'qa',text:'x'}, noLink:true})).status,401);
});

await test('question of the day: giver-first also hidden; 500-char cap; archive keeps the rule',async()=>{
  const db=await fresh();
  const G='only-the-giver-knows';
  await call(admin,{method:'POST',headers:A,body:{action:'qa',text:G}});
  const f=await feedOf();assert.equal(f.json.qa.theirsAnswered,true);assert.equal(f.json.qa.theirs,null);assert.ok(!raw(f).includes(G));
  const r=await call(link,{method:'POST',body:{action:'qa',text:'ن'.repeat(900)}});assert.equal(r.json.qa.mine.length,500);
  // past days: one where only the giver answered, one where both did
  await db.hset(ex.X.qa,{'2026-01-01|giver':JSON.stringify({text:'past-hidden',t:1}),'2026-01-02|giver':JSON.stringify({text:'past-shown',t:1}),'2026-01-02|nesa':JSON.stringify({text:'n-past',t:1})});
  const a=await call(link,{url:'/api/link?qa=archive'});
  assert.ok(!raw(a).includes('past-hidden'),'archive leaks an unanswered day');
  assert.deepEqual(a.json.archive.map(x=>[x.date,x.theirs]),[['2026-01-02','past-shown'],['2026-01-01',null]]);
  assert.ok(!a.json.archive.some(x=>x.date===ex.istDate()),'today is not in the archive');
  const o=await call(admin,{headers:A});assert.equal(o.json.qaPast.find(x=>x.date==='2026-01-01').mine,'past-hidden');
  assert.equal((await call(link,{url:'/api/link?qa=archive',noLink:true})).status,401);
});

await test('lanterns: one a day per side, the other wish hidden until both released',async()=>{
  await fresh();
  const W='wish-of-nesa';
  let r=await call(link,{method:'POST',body:{action:'lantern',wish:W}});assert.equal(r.json.lantern.mine,W);assert.equal(r.json.lantern.theirs,null);
  assert.equal((await call(link,{method:'POST',body:{action:'lantern',wish:'again'}})).status,409);
  let o=await call(admin,{headers:A});assert.equal(o.json.lantern.theirsReleased,true);assert.ok(!raw(o).includes(W));
  const h=await call(admin,{method:'POST',headers:A,body:{action:'here'}});assert.ok(!raw(h).includes(W));
  r=await call(admin,{method:'POST',headers:A,body:{action:'lantern',wish:'w'.repeat(300)}});
  assert.equal(r.json.lantern.mine.length,120);assert.equal(r.json.lantern.theirs,W);
  assert.equal((await feedOf()).json.lantern.theirs.length,120);
  assert.equal((await call(link,{method:'POST',body:{action:'lantern',wish:''}})).status,400); // empty wish
});

await test('presence: short TTL, both needed, away and GET-without-here do not mark present',async()=>{
  const db=await fresh();
  assert.equal((await feedOf('&here=1')).json.together,false);
  assert.equal(db.ttl.get(ex.X.here('nesa')),ex.PRESENCE_TTL);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'here'}})).json.together,true);
  assert.equal((await feedOf('&here=1')).json.together,true);
  assert.equal((await feedOf()).json.together,false); // a poll without here=1 never reports together…
  await call(link,{method:'POST',body:{action:'away'}});
  assert.equal(await db.get(ex.X.here('nesa')),null);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'here'}})).json.together,false);
  await call(admin,{method:'POST',headers:A,body:{action:'away'}});assert.equal(await db.get(ex.X.here('giver')),null);
  assert.equal((await call(link,{method:'POST',body:{action:'away'},noLink:true})).status,401);
  assert.equal((await call(admin,{method:'POST',body:{action:'here'}})).status,401);
});

await test('open-when letters: sealed list never carries the text; opening marks it and tells the giver',async()=>{
  await fresh();
  await call(subscribe,{method:'POST',body:{subscription:sub(2),role:'giver'},headers:A});
  const TEXT='letter-body-only-when-opened';
  const c=await call(admin,{method:'POST',headers:A,body:{action:'letter',kind:'sleep',text:TEXT}});
  assert.equal(c.json.letter.title,'وقتی خوابت نمی‌بره');
  await call(admin,{method:'POST',headers:A,body:{action:'letter',kind:'custom',title:'وقتی امتحان داری',text:'b'}});
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'letter',kind:'custom',text:'no title'}})).status,400);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'letter',kind:'nope',text:'x'}})).status,400);
  const f=await feedOf();
  assert.equal(f.json.letters.length,2);assert.ok(!raw(f).includes(TEXT),'feed leaks a sealed letter');
  assert.ok(f.json.letters.every(l=>!('text' in l)));
  assert.equal((await call(link,{method:'POST',body:{action:'open-letter',id:c.json.letter.id},noLink:true})).status,401);
  const before=__sent.length;
  const o=await call(link,{method:'POST',body:{action:'open-letter',id:c.json.letter.id}});
  assert.equal(o.json.letter.text,TEXT);assert.ok(o.json.letter.opened>0);
  assert.equal(__sent.length,before+1);assert.equal(__sent.at(-1).endpoint,'https://push.example/2');
  await call(link,{method:'POST',body:{action:'open-letter',id:c.json.letter.id}}); // reopening: no second push
  assert.equal(__sent.length,before+1);
  const ov=await call(admin,{headers:A});assert.ok(ov.json.letters.find(l=>l.id===c.json.letter.id).opened>0);
  assert.equal((await feedOf()).json.letters.find(l=>l.id===c.json.letter.id).opened>0,true);
  assert.ok(!raw(await feedOf()).includes(TEXT),'even opened letters stay out of the feed');
  assert.equal((await call(link,{method:'POST',body:{action:'open-letter',id:'zzzzzz'}})).status,404);
  assert.equal((await call(link,{method:'POST',body:{action:'open-letter',id:'../x'}})).status,400);
  assert.equal((await call(admin,{method:'POST',headers:A,body:{action:'letter-delete',id:c.json.letter.id}})).json.removed,1);
});

await test('handwriting: PNG only, metadata chunks stripped, size + dimensions enforced, token needed to read',async()=>{
  const db=await fresh();
  const exif=chunk('eXIf',Buffer.from('GPS 41.0082N 28.9784E camera=iPhone'));
  const text=chunk('tEXt',Buffer.from('Comment\0secret location'));
  const png=makePng(600,300,{extra:[exif,text,chunk('sRGB',Buffer.from([0]))]});
  const r=await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'handwriting',image:url(png)}});
  assert.equal(r.status,200);assert.equal(r.json.item.kind,'handwriting');
  const stored=Buffer.from((await db.get(ex.X.hw(r.json.item.id))).split(',')[1],'base64');
  assert.ok(!stored.includes(Buffer.from('eXIf'))&&!stored.includes(Buffer.from('GPS'))&&!stored.includes(Buffer.from('tEXt')),'metadata survived');
  assert.ok(stored.includes(Buffer.from('IDAT'))&&stored.includes(Buffer.from('sRGB')));
  const f=await feedOf();const it=f.json.items.find(x=>x.kind==='handwriting');assert.ok(it);assert.ok(!raw(f).includes('base64'),'image inlined in feed');
  assert.ok((await call(link,{url:'/api/link?hw='+it.id})).json.img.startsWith('data:image/png;base64,'));
  assert.equal((await call(link,{url:'/api/link?hw='+it.id,noLink:true})).status,401);
  assert.equal((await call(link,{url:'/api/link?hw=nothere1'})).status,404);
  const bad=async image=>(await call(admin,{method:'POST',headers:A,body:{action:'drop',kind:'handwriting',image}})).status;
  assert.equal(await bad('data:image/jpeg;base64,'+Buffer.from([0xff,0xd8,0xff,0xe1]).toString('base64')),400);
  assert.equal(await bad(url(makePng(2000,300))),400);                 // too wide
  assert.equal(await bad(url(makePng(100,100,{pad:600*1024}))),400);   // too big
  assert.equal(await bad('data:image/png;base64,'+Buffer.from('not a png at all, just text padding....................').toString('base64')),400);
  assert.equal(await bad(url(png.subarray(0,png.length-12))),400);     // no IEND
  assert.equal(await bad(undefined),400);
  // unsend removes the image too
  await call(admin,{method:'POST',headers:A,body:{action:'unsend',id:it.id}});
  assert.equal(await db.get(ex.X.hw(it.id)),null);
});

console.log(`\n${passed} passed`);
