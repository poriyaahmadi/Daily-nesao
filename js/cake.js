// Birthday cake: a two-tier pink cake with candles (and a number candle for her age) next to the bouquet.
// She makes a wish and blows into the mic (or taps the candles); the flames go out with little smoke
// wisps, confetti bursts, a music box plays Happy Birthday and a card appears.
import * as THREE from 'three';
import {createBlow} from './mic.js';
import {birthdaySong,audioCtx} from './notes.js';
import {ensureCss,stageHint} from './glass.js';
import {glowTexture} from './geometry.js';

// ─── texts the giver may want to edit ───────────────────────────────────────
const TEXT={
  title:'تولدت مبارک نسا 🎂',
  // {age} becomes her age in Persian digits
  body:'{age} سالگیت مبارک! امیدوارم امسال پر از روزهای آروم، خنده‌های از ته دل و آرزوهایی باشه که یکی‌یکی برآورده می‌شن. من همیشه از دور برات گل می‌فرستم ♡', // PLACEHOLDER
  pill:'آرزو کن و شمع‌ها رو فوت کن',
  micBtn:'🎤 فوت کن',
  listening:'فوت کن…',
  tapBtn:'روی شمع‌ها بزن 👆',
  noMic:'میکروفون در دسترس نیست؛ روی شمع‌ها بزن',
  again:'دوباره روشن کن 🕯️',
  close:'مرسی ♡',
};

const reveal=(el,cls)=>{el.hidden=false;void el.offsetWidth;el.classList.add(cls);};
const faNum=n=>Number(n).toLocaleString('fa-IR');
/** Her age on `date` (birth 'YYYY-MM-DD'). */
export function ageOn(date=new Date(),birth='2007-09-15'){const [y,m,d]=birth.split('-').map(Number);let a=date.getFullYear()-y;if(date.getMonth()+1<m||(date.getMonth()+1===m&&date.getDate()<d))a--;return a;}

function flameTexture(){const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,92,2,32,80,46);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.25,'rgba(255,226,140,1)');g.addColorStop(.6,'rgba(255,150,60,.85)');g.addColorStop(1,'rgba(255,90,40,0)');
  x.fillStyle=g;x.beginPath();x.moveTo(32,4);x.bezierCurveTo(52,50,58,80,50,100);x.quadraticCurveTo(32,124,14,100);x.bezierCurveTo(6,80,12,50,32,4);x.fill();
  x.globalCompositeOperation='lighter';const b=x.createRadialGradient(32,104,0,32,104,12);b.addColorStop(0,'rgba(120,160,255,.55)');b.addColorStop(1,'rgba(120,160,255,0)');x.fillStyle=b;x.fillRect(0,80,64,48);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function stripeTexture(){const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');x.fillStyle='#fff7f9';x.fillRect(0,0,64,64);
  x.fillStyle='#f39bbd';for(let i=-64;i<128;i+=16){x.beginPath();x.moveTo(i,64);x.lineTo(i+8,64);x.lineTo(i+40,0);x.lineTo(i+32,0);x.fill();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function digitTexture(ch,mirror=false){const c=document.createElement('canvas');c.width=96;c.height=128;const x=c.getContext('2d');
  if(mirror){x.translate(96,0);x.scale(-1,1);}
  x.font='900 118px "Arial Rounded MT Bold",Vazirmatn,system-ui';x.textAlign='center';x.textBaseline='middle';
  x.lineJoin='round';x.lineWidth=14;x.strokeStyle='#fff6f0';x.strokeText(ch,48,68);
  const g=x.createLinearGradient(0,10,0,120);g.addColorStop(0,'#ffb8d2');g.addColorStop(.55,'#ec6f9e');g.addColorStop(1,'#c4497c');x.fillStyle=g;x.fillText(ch,48,68);
  x.globalAlpha=.35;x.fillStyle='#fff';x.fillText(ch,45,62);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

/**
 * createCake(stage,{age, position, onDone}) → {show(), hide(), update(dt,t), relight(), blowOut(), on, dispose()}
 * Tapping a candle (stage tap → event 'cake') snuffs that flame; the extension claims the tap.
 */
export function createCake(stage,{age=null,position=new THREE.Vector3(-1.02,0,1.0),scale=1.4,onDone=null}={}){
  ensureCss();
  const low=!!stage.lowPower,host=stage.renderer.domElement.parentElement;
  const root=new THREE.Group();root.name='cake';root.position.copy(position);root.visible=false;stage.scene.add(root);
  const disp=[];const keep=o=>(disp.push(o),o);
  const add=(geo,mat,x,y,z,p=root)=>{const m=new THREE.Mesh(keep(geo),mat);m.position.set(x,y,z);m.castShadow=!low;m.receiveShadow=true;p.add(m);return m;};
  const porcelain=keep(new THREE.MeshStandardMaterial({color:0xfbf6f8,roughness:.25,envMapIntensity:1.2}));
  const gold=keep(new THREE.MeshStandardMaterial({color:0xe6bd6a,roughness:.25,metalness:1}));
  const pink=keep(new THREE.MeshStandardMaterial({color:0xf5b5cc,roughness:.55}));
  const cream=keep(new THREE.MeshStandardMaterial({color:0xfff4f6,roughness:.45}));
  const berry=keep(new THREE.MeshStandardMaterial({color:0xd8283f,roughness:.3,envMapIntensity:1.3}));
  // plate on a little stand
  add(new THREE.CylinderGeometry(.08,.16,.12,20),porcelain,0,.06,0);
  add(new THREE.CylinderGeometry(.5,.47,.03,40),porcelain,0,.135,0);
  const rim=add(new THREE.TorusGeometry(.49,.008,6,48),gold,0,.15,0);rim.rotation.x=Math.PI/2;
  // tiers
  const Y1=.15,H1=.27,R1=.38,Y2=Y1+H1,H2=.2,R2=.26;
  add(new THREE.CylinderGeometry(R1,R1,H1,40),pink,0,Y1+H1/2,0);
  add(new THREE.CylinderGeometry(R2,R2,H2,36),cream,0,Y2+H2/2,0);
  // cream drips over the first tier, dollops and strawberries
  const dripG=keep(new THREE.CapsuleGeometry(.028,.06,3,8)),drips=new THREE.InstancedMesh(dripG,cream,26);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s3=new THREE.Vector3(),p3=new THREE.Vector3();
  for(let i=0;i<26;i++){const a=i/26*6.283,len=.6+Math.abs(Math.sin(i*2.7))*1.1;p3.set(Math.cos(a)*(R1+.004),Y1+H1-.03*len,Math.sin(a)*(R1+.004));s3.set(1,len,.55);q.setFromEuler(new THREE.Euler(0,-a,0));m4.compose(p3,q,s3);drips.setMatrixAt(i,m4);}
  root.add(drips);disp.push(drips);
  add(new THREE.CylinderGeometry(R1+.006,R1+.006,.03,40),cream,0,Y1+H1-.01,0);
  const dollG=keep(new THREE.SphereGeometry(.045,12,8)),doll=new THREE.InstancedMesh(dollG,cream,14);
  for(let i=0;i<14;i++){const a=i/14*6.283;p3.set(Math.cos(a)*(R2-.04),Y2+H2+.012,Math.sin(a)*(R2-.04));s3.set(1,.75,1);m4.compose(p3,q.identity(),s3);doll.setMatrixAt(i,m4);}root.add(doll);disp.push(doll);
  const berG=keep(new THREE.SphereGeometry(.05,12,10)),bers=new THREE.InstancedMesh(berG,berry,7);
  for(let i=0;i<7;i++){const a=i/7*6.283+.3;p3.set(Math.cos(a)*(R1-.06),Y1+H1+.035,Math.sin(a)*(R1-.06));s3.set(.85,1.15,.85);q.setFromEuler(new THREE.Euler(.3*Math.cos(a),0,.3*Math.sin(a)));m4.compose(p3,q,s3);bers.setMatrixAt(i,m4);}
  root.add(bers);disp.push(bers);
  // candles
  const top=Y2+H2+.01;
  const stripes=keep(stripeTexture());const candleM=keep(new THREE.MeshStandardMaterial({map:stripes,roughness:.5}));
  const candleG=keep(new THREE.CylinderGeometry(.014,.014,.16,10));const wickG=keep(new THREE.CylinderGeometry(.003,.003,.025,4));const wickM=keep(new THREE.MeshBasicMaterial({color:0x2a1d1a}));
  const flameTex=keep(flameTexture()),glowTex=keep(glowTexture('rgba(255,200,120,.75)','rgba(255,160,80,0)'));
  const flames=[];
  function addFlame(x,y,z){
    const f=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:flameTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));f.scale.set(.05,.1,1);f.position.set(x,y+.045,z);root.add(f);
    const g=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.4})));g.scale.setScalar(.2);g.position.set(x,y+.04,z);root.add(g);
    add(wickG,wickM,x,y+.01,z);
    flames.push({f,g,base:new THREE.Vector3(x,y+.045,z),health:1,lit:1,ph:Math.random()*6.28});
  }
  const ring=[];const nSmall=age!=null?4:6;
  for(let i=0;i<nSmall;i++){const a=i/nSmall*6.283+(age!=null?.785:0),x=Math.cos(a)*(R2-.09),z=Math.sin(a)*(R2-.09);add(candleG,candleM,x,top+.08,z);addFlame(x,top+.16,z);ring.push(a);}
  // the number candle: one standing digit per character, readable from front and back
  if(age!=null){const s=String(age);const wDig=.13;
    [...s].forEach((ch,i)=>{const x=(i-(s.length-1)/2)*wDig*.95;const grp=new THREE.Group();grp.position.set(x,top,.02);root.add(grp);
      const front=new THREE.Mesh(keep(new THREE.PlaneGeometry(wDig,wDig*1.33)),keep(new THREE.MeshStandardMaterial({map:keep(digitTexture(ch)),transparent:true,alphaTest:.4,roughness:.45})));front.position.y=wDig*.66;front.position.z=.004;grp.add(front);
      const back=new THREE.Mesh(front.geometry,keep(new THREE.MeshStandardMaterial({map:keep(digitTexture(ch,true)),transparent:true,alphaTest:.4,roughness:.45})));back.position.y=wDig*.66;back.position.z=-.004;back.rotation.y=Math.PI;grp.add(back);
      front.castShadow=true;addFlame(x,top+wDig*1.33+.005,.02);});}
  // one warm light for all flames (skipped on weak phones)
  const light=low?null:new THREE.PointLight(0xffb070,0,2.2,2);if(light){light.position.set(0,top+.3,0);root.add(light);}
  // smoke wisps
  const smokeTex=keep(glowTexture('rgba(235,228,240,.55)','rgba(235,228,240,0)'));
  const smoke=[];for(let i=0;i<(low?18:36);i++){const s=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:0})));s.visible=false;root.add(s);smoke.push({s,t:9,v:new THREE.Vector3(),ph:0});}
  function puff(at){let n=low?3:6;for(const o of smoke){if(o.t<2.6)continue;o.t=0;o.s.visible=true;o.s.position.copy(at);o.v.set((Math.random()-.5)*.04,.18+Math.random()*.12,(Math.random()-.5)*.04);o.ph=Math.random()*6.28;o.delay=(6-n)*.08;if(--n<=0)break;}}

  // ── DOM: pill, confetti, card ──
  const pill=document.createElement('div');pill.className='ck-pill';pill.innerHTML=`<span class="ck-txt"></span><button type="button"></button>`;pill.hidden=true;host.appendChild(pill);
  const pillTxt=pill.querySelector('.ck-txt'),pillBtn=pill.querySelector('button');pillTxt.textContent=TEXT.pill;pillBtn.textContent=TEXT.micBtn;
  pill.addEventListener('pointerdown',e=>e.stopPropagation());
  let mic=null,lean=0,leanT=0;
  pillBtn.addEventListener('click',async e=>{e.stopPropagation();audioCtx();
    if(!mic)mic=createBlow({onBlow:s=>blow(s),onLevel:l=>{pillBtn.style.setProperty('--lv',l.toFixed(2));leanT=Math.max(leanT,l*.8);},idleStop:30000});
    if(mic.active)return;pillBtn.textContent=TEXT.listening;
    const ok=await mic.start();
    if(ok){pillBtn.classList.add('ck-live');}else{pillBtn.classList.remove('ck-live');pillBtn.textContent=TEXT.tapBtn;pillBtn.disabled=true;stageHint(stage,TEXT.noMic,3200);}
  });
  const card=document.createElement('div');card.className='ck-card';card.setAttribute('role','dialog');
  card.innerHTML=`<div class="ck-emoji">🎂</div><h3></h3><p></p><div class="ck-row"><button class="ck-again" type="button"></button><button class="ck-close" type="button"></button></div>`;
  card.hidden=true;document.body.appendChild(card);
  card.querySelector('h3').textContent=TEXT.title;card.querySelector('p').textContent=TEXT.body.replace('{age}',age!=null?faNum(age):'');
  card.querySelector('.ck-again').textContent=TEXT.again;card.querySelector('.ck-close').textContent=TEXT.close;
  card.querySelector('.ck-again').onclick=()=>{card.classList.remove('ck-show');relight();};
  card.querySelector('.ck-close').onclick=()=>{card.classList.remove('ck-show');};
  let conf=null;
  function confetti(){
    const cv=document.createElement('canvas');cv.className='ck-confetti';document.body.appendChild(cv);const dpr=Math.min(2,devicePixelRatio||1);
    const W=innerWidth,H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;const x=cv.getContext('2d');x.scale(dpr,dpr);
    const cols=['#f1c6d8','#e7a6c2','#a98ad8','#f3cf7a','#ffffff','#9fd8c9','#ff8fb1'];const P=[];
    for(let i=0;i<(low?90:170);i++){const left=i%2===0;P.push({x:left?-10:W+10,y:H*.62,vx:(left?1:-1)*(180+Math.random()*320),vy:-(380+Math.random()*520),r:Math.random()*6.28,vr:(Math.random()-.5)*14,
      w:5+Math.random()*6,h:8+Math.random()*8,c:cols[(Math.random()*cols.length)|0],round:Math.random()<.25,ph:Math.random()*6.28});}
    let t0=performance.now(),last=t0;
    const step=now=>{const dt=Math.min(.04,(now-last)/1000);last=now;const age=(now-t0)/1000;x.clearRect(0,0,W,H);
      for(const p of P){p.vy+=620*dt;p.vx*=1-dt*1.6;p.vy*=1-dt*1.1;p.ph+=dt*6;p.x+=(p.vx+Math.sin(p.ph)*30)*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
        x.save();x.globalAlpha=Math.max(0,Math.min(1,(4.6-age)/1.2));x.translate(p.x,p.y);x.rotate(p.r);x.scale(1,Math.cos(p.ph));x.fillStyle=p.c;
        if(p.round){x.beginPath();x.arc(0,0,p.w*.5,0,6.283);x.fill();}else x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore();}
      if(age<4.8)conf=requestAnimationFrame(step);else{cv.remove();conf=null;}};
    conf=requestAnimationFrame(step);
  }

  let on=false,k=0,done=false;
  function snuff(fl){if(!fl.lit)return;fl.lit=0;fl.health=0;puff(fl.base);check();}
  function blow(s){if(!on||done)return;leanT=Math.max(leanT,.4+s);
    for(const fl of flames){if(!fl.lit)continue;fl.health-=s*(.35+Math.random()*.9);if(fl.health<=0)snuff(fl);}}
  function check(){if(done||flames.some(f=>f.lit))return;done=true;mic&&mic.stop();pillBtn.classList.remove('ck-live');
    setTimeout(()=>{pill.classList.remove('ck-show');confetti();birthdaySong();setTimeout(()=>reveal(card,'ck-show'),900);onDone&&onDone();},700);}
  function relight(){done=false;flames.forEach(f=>{f.lit=1;f.health=1;});pillBtn.disabled=false;pillBtn.textContent=mic&&mic.denied?TEXT.tapBtn:TEXT.micBtn;if(mic&&mic.denied)pillBtn.disabled=true;if(on)reveal(pill,'ck-show');}
  const tmp=new THREE.Vector3();
  function tap(ray){if(!on||k<.8)return;const hit=ray.intersectObject(root,true)[0];if(!hit)return;
    if(done)return'cake';let best=null,bd=1e9;for(const fl of flames){if(!fl.lit)continue;root.localToWorld(tmp.copy(fl.base));const d=tmp.distanceTo(hit.point);if(d<bd){bd=d;best=fl;}}
    if(best&&bd<.35){leanT=.8;snuff(best);}return'cake';}

  function update(dt,t){
    const target=on?1:0;
    if(k!==target){k=Math.max(0,Math.min(1,k+(target>k?dt/.9:-dt/.5)));if(!on&&k===0)root.visible=false;}
    if(!root.visible)return;
    const e=k<1?1-Math.pow(1-k,3)+Math.sin(k*Math.PI)*.1:1;root.scale.setScalar(Math.max(.001,e*scale));
    leanT*=Math.exp(-dt*3);lean+=(leanT-lean)*(1-Math.exp(-dt*12));
    let litN=0;
    for(const fl of flames){fl.lit=fl.lit?1:0;const fk=fl.f.material.opacity+((fl.lit?1:0)-fl.f.material.opacity)*(1-Math.exp(-dt*(fl.lit?6:14)));
      fl.f.material.opacity=fk;fl.g.material.opacity=fk*.4;fl.ph+=dt*(9+lean*20);
      const fl1=1+Math.sin(fl.ph)*.08+Math.sin(fl.ph*2.3)*.05;fl.f.scale.set(.05*(1+lean*.4),.1*fl1*(1-lean*.25),1);
      fl.f.position.set(fl.base.x+Math.sin(fl.ph*1.7)*.003+lean*.03,fl.base.y-lean*.01,fl.base.z);fl.f.material.rotation=-lean*.5+Math.sin(fl.ph*.9)*.04;
      fl.f.visible=fl.g.visible=fk>.01;if(fl.lit)litN++;}
    if(light)light.intensity=litN*.55*(1+Math.sin(t*13)*.07+Math.sin(t*7.3)*.05)*k;
    for(const o of smoke){if(o.t>=2.6)continue;o.t+=dt;if(o.t<(o.delay||0)){o.s.material.opacity=0;continue;}const u=Math.min(1,o.t/2.6);
      o.s.position.addScaledVector(o.v,dt);o.s.position.x+=Math.sin(o.t*3+o.ph)*.02*dt;o.s.scale.setScalar(.04+u*.22);o.s.material.opacity=Math.sin(Math.min(1,u*1.4)*Math.PI)*.45;if(o.t>=2.6)o.s.visible=false;}
  }
  stage.addExtension({name:'cake',update,tap});
  function show(){if(on)return;on=true;root.visible=true;if(!done)setTimeout(()=>{if(on&&!done)reveal(pill,'ck-show');},900);}
  function hide(){if(!on)return;on=false;pill.classList.remove('ck-show');mic&&mic.stop();card.classList.remove('ck-show');}
  return{show,hide,toggle(){on?hide():show();return on;},relight,blowOut(){flames.forEach(snuff);},blow,update,get on(){return on;},get done(){return done;},group:root,
    dispose(){hide();conf&&cancelAnimationFrame(conf);stage.scene.remove(root);pill.remove();card.remove();disp.forEach(d=>d.dispose&&d.dispose());}};
}
