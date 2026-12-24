// Petals: a little trail of 2D petals under her finger, a shower of 3D petals over the whole scene,
// and the shared shake detector (moderate shake → petal rain; strong shake → snow globe swirl).
import * as THREE from 'three';
import {petalGeometry} from './geometry.js';
import {ensureCss} from './glass.js';

// ── shake detection (one listener for every module) ─────────────────────────
// A "shake" = at least 3 back-and-forth reversals on the same axis above 9 m/s² within 0.8s.
// Its level comes from the peak acceleration: < STRONG → 'moderate', ≥ STRONG → 'strong'.
export const SHAKE={MIN:9,STRONG:24,REVERSALS:3,WINDOW:800,COOLDOWN:1100};
const shakeFns=new Set();let shakeOn=false;
const hist=[];let gx=0,gy=0,gz=0,lastShake=0;
function onMotion(e){
  let a=e.acceleration,x,y,z;
  if(a&&a.x!=null){x=a.x;y=a.y;z=a.z;}
  else{const g=e.accelerationIncludingGravity;if(!g||g.x==null)return;gx+=(g.x-gx)*.1;gy+=(g.y-gy)*.1;gz+=(g.z-gz)*.1;x=g.x-gx;y=g.y-gy;z=g.z-gz;}
  const m=Math.hypot(x,y,z),now=performance.now();
  while(hist.length&&now-hist[0].t>SHAKE.WINDOW)hist.shift();
  if(m<SHAKE.MIN)return;
  const ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z),axis=ax>ay&&ax>az?0:ay>az?1:2,v=[x,y,z][axis];
  const prev=hist[hist.length-1];if(prev&&prev.axis===axis&&Math.sign(prev.v)===Math.sign(v)){if(m>prev.m){prev.m=m;}return;}
  hist.push({t:now,m,axis,v});
  let rev=0,peak=0;for(let i=1;i<hist.length;i++){if(hist[i].axis===hist[i-1].axis&&Math.sign(hist[i].v)!==Math.sign(hist[i-1].v))rev++;}
  for(const h of hist)peak=Math.max(peak,h.m);
  if(rev>=SHAKE.REVERSALS&&now-lastShake>SHAKE.COOLDOWN){lastShake=now;hist.length=0;
    const ev={level:peak>=SHAKE.STRONG?'strong':'moderate',peak,strength:Math.min(1,(peak-SHAKE.MIN)/(SHAKE.STRONG*1.4-SHAKE.MIN))};
    shakeFns.forEach(fn=>fn(ev));}
}
/** listenShake(fn({level,peak,strength})) → unsubscribe. Motion permission is asked by app.js (askMotion). */
export function listenShake(fn){shakeFns.add(fn);if(!shakeOn){shakeOn=true;window.addEventListener('devicemotion',onMotion);}return()=>shakeFns.delete(fn);}
/** For tests on desktop: pretend the phone was shaken. */
export function fakeShake(level='moderate'){const ev={level,peak:level==='strong'?30:15,strength:level==='strong'?.9:.4};shakeFns.forEach(fn=>fn(ev));}

// ── petal sprites for the 2D trail ──
function petalSprite(c1,c2){const S=48,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  x.translate(S/2,S/2);const g=x.createLinearGradient(0,-S*.45,0,S*.45);g.addColorStop(0,c2);g.addColorStop(1,c1);x.fillStyle=g;
  x.beginPath();x.moveTo(0,S*.44);x.bezierCurveTo(S*.38,S*.2,S*.3,-S*.38,S*.04,-S*.44);x.quadraticCurveTo(0,-S*.36,-S*.04,-S*.44);x.bezierCurveTo(-S*.3,-S*.38,-S*.38,S*.2,0,S*.44);x.fill();
  x.globalAlpha=.35;x.strokeStyle='#fff';x.lineWidth=1.2;x.beginPath();x.moveTo(0,S*.38);x.quadraticCurveTo(S*.04,0,0,-S*.3);x.stroke();return c;}

/**
 * createPetals(stage,{cfg, shake:true, suppressShake:()=>false})
 * → {trail(on), rain(strength=1), setColors(cfg), update(dt), get trailOn, dispose()}
 * A moderate or strong shake calls rain() (at most once every 4s) unless suppressShake() is true
 * (pass ()=>globe.on so shaking inside the snow globe only swirls snow).
 */
export function createPetals(stage,{cfg=null,shake=true,suppressShake=()=>false,onRain=null}={}){
  ensureCss();
  const low=!!stage.lowPower,host=stage.renderer.domElement.parentElement;
  let palette=['#f18eb4','#ffc0d5','#cf638f'],sprites=[];
  // ── 2D trail ──
  const cv=document.createElement('canvas');cv.className='pt-canvas';host.appendChild(cv);const cx=cv.getContext('2d');
  const parts=[];let trailOn=false,downId=null,lastP=null,cw=0,ch=0,dpr=1;
  const MAXP=low?40:80;
  function fit(){const w=host.clientWidth,h=host.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);if(w!==cw||h!==ch){cw=w;ch=h;cv.width=w*dpr;cv.height=h*dpr;}}
  function emit(x,y,vx,vy){if(parts.length>=MAXP)parts.shift();
    parts.push({x,y,vx:vx*.15+(Math.random()-.5)*40,vy:vy*.15-20-Math.random()*30,r:Math.random()*6.28,vr:(Math.random()-.5)*6,s:7+Math.random()*7,
      life:0,max:1.2+Math.random()*.7,sp:sprites[(Math.random()*sprites.length)|0],ph:Math.random()*6.28});}
  const okTarget=t=>t===stage.renderer.domElement||(t&&t.classList&&t.classList.contains('gl-layer'));
  host.addEventListener('pointerdown',e=>{if(!trailOn||!okTarget(e.target))return;downId=e.pointerId;const r=host.getBoundingClientRect();lastP={x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now()};},{capture:true,passive:true});
  host.addEventListener('pointermove',e=>{if(!trailOn||e.pointerId!==downId||!lastP)return;const r=host.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,now=performance.now();
    const d=Math.hypot(x-lastP.x,y-lastP.y);if(d<13)return;const dt=Math.max(.008,(now-lastP.t)/1000);
    const n=Math.min(3,Math.floor(d/13));for(let i=0;i<n;i++){const u=(i+1)/n;emit(lastP.x+(x-lastP.x)*u,lastP.y+(y-lastP.y)*u,(x-lastP.x)/dt,(y-lastP.y)/dt);}
    lastP={x,y,t:now};},{capture:true,passive:true});
  const up=e=>{if(e.pointerId===downId){downId=null;lastP=null;}};
  host.addEventListener('pointerup',up,{capture:true,passive:true});host.addEventListener('pointercancel',up,{capture:true,passive:true});
  let drawn=false;
  function update2D(dt){
    if(!parts.length){if(drawn){cx.clearRect(0,0,cv.width,cv.height);drawn=false;}return;}
    fit();cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);drawn=true;
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life+=dt;if(p.life>p.max){parts.splice(i,1);continue;}
      p.vy+=60*dt;p.vx*=1-dt*2.2;p.vy*=1-dt*1.2;p.ph+=dt*4;p.x+=(p.vx+Math.sin(p.ph)*18)*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
      const k=p.life/p.max,a=k<.12?k/.12:1-Math.pow((k-.12)/.88,1.6);
      cx.globalAlpha=Math.max(0,a)*.95;cx.setTransform(dpr*Math.cos(p.r),dpr*Math.sin(p.r),-dpr*Math.sin(p.r)*Math.abs(Math.cos(p.ph*.5)),dpr*Math.cos(p.r)*Math.abs(Math.cos(p.ph*.5)),p.x*dpr,p.y*dpr);
      cx.drawImage(p.sp,-p.s/2,-p.s/2,p.s,p.s);}
    cx.globalAlpha=1;
  }

  // ── 3D petal rain ──
  const N=low?70:150;
  const geo=petalGeometry({length:1,width:.78,cup:.38,curl:.35,roll:.2,segU:3,segV:5,base:'#f3dfe6',tip:'#ffffff',wobble:.05});geo.translate(0,-.45,0);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.55,metalness:0,envMapIntensity:.6});
  const mesh=new THREE.InstancedMesh(geo,mat,N);mesh.frustumCulled=false;mesh.visible=false;mesh.castShadow=!low;mesh.count=0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);stage.scene.add(mesh);
  const P=[];for(let i=0;i<N;i++)P.push({p:new THREE.Vector3(),v:new THREE.Vector3(),q:new THREE.Quaternion(),axis:new THREE.Vector3(),spin:0,ph:0,s:0,t:0,delay:0,landed:0,on:false});
  const m4=new THREE.Matrix4(),qa=new THREE.Quaternion(),sc=new THREE.Vector3(),flatQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0)),tmpQ=new THREE.Quaternion();
  const col=new THREE.Color();let active=0;
  function setColors(c){if(!c)return;palette=[c.petal,c.light,c.deep];
    sprites=[petalSprite(c.petal,c.light),petalSprite(c.deep,c.petal),petalSprite(c.petal,'#ffffff')];}
  setColors(cfg||{petal:'#f18eb4',light:'#ffc0d5',deep:'#cf638f'});
  function rain(strength=1){
    const n=Math.round(N*(.55+.45*Math.min(1,strength)));active=n;mesh.count=n;mesh.visible=true;
    for(let i=0;i<n;i++){const o=P[i],a=Math.random()*6.28,r=Math.sqrt(Math.random())*3.4;
      o.p.set(.2+Math.cos(a)*r,3.6+Math.random()*1.8,.3+Math.sin(a)*r*.8);o.v.set((Math.random()-.5)*.2,-(.6+Math.random()*.4),(Math.random()-.5)*.2);
      o.axis.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();o.spin=2+Math.random()*4;o.ph=Math.random()*6.28;
      o.q.setFromEuler(new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6));o.s=.09+Math.random()*.07;o.t=0;o.delay=Math.random()*1.6;o.landed=0;o.on=true;
      col.set(palette[(Math.random()*3)|0]);col.offsetHSL(0,0,(Math.random()-.5)*.06);mesh.setColorAt(i,col);}
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    onRain&&onRain();
  }
  function update3D(dt,t){
    if(!mesh.visible)return;let alive=0;
    for(let i=0;i<active;i++){const o=P[i];if(!o.on){m4.makeScale(0,0,0);mesh.setMatrixAt(i,m4);continue;}
      o.t+=dt;if(o.t<o.delay){m4.makeScale(0,0,0);mesh.setMatrixAt(i,m4);alive++;continue;}
      let s=o.s;
      if(!o.landed){o.ph+=dt*2.2;o.p.x+=(o.v.x+Math.sin(o.ph)*.35)*dt;o.p.z+=(o.v.z+Math.cos(o.ph*.8)*.25)*dt;o.p.y+=o.v.y*dt*(.8+.35*Math.sin(o.ph*1.7));
        qa.setFromAxisAngle(o.axis,o.spin*dt);o.q.premultiply(qa);
        if(o.p.y<=.012){o.p.y=.012;o.landed=.0001;}}
      else{o.landed+=dt;tmpQ.copy(flatQ);o.q.slerp(tmpQ,Math.min(1,dt*6));if(o.landed>3.5)s*=Math.max(0,1-(o.landed-3.5)/1.2);if(o.landed>4.7)o.on=false;}
      alive++;sc.setScalar(s);m4.compose(o.p,o.q,sc);mesh.setMatrixAt(i,m4);}
    mesh.instanceMatrix.needsUpdate=true;
    if(!alive){mesh.visible=false;active=0;mesh.count=0;}
  }

  // ── shake → rain ──
  let lastRain=-1e9;
  const off=shake?listenShake(ev=>{if(suppressShake())return;const now=performance.now();if(now-lastRain<4000)return;lastRain=now;rain(ev.level==='strong'?1:.7);}):null;

  function update(dt,t){update2D(dt);update3D(dt,t);}
  stage.addExtension({name:'petals',update});
  return{trail(on=true){trailOn=!!on;fit();},get trailOn(){return trailOn;},rain,setColors,update,
    dispose(){off&&off();cv.remove();stage.scene.remove(mesh);geo.dispose();mat.dispose();mesh.dispose();}};
}
