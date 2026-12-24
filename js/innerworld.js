// Journey into the flower: the camera dives into the heart of today's flower and arrives in a tiny
// world inside it. Petals rise as glowing cliffs, stamens stand like lantern trees, pollen drifts
// like stars over a dew-drop lake, and a tiny Nesa sits by the water. One short note is hidden somewhere.
import * as THREE from 'three';
import {WORLD_TEXT,HIDDEN_NOTES} from './texts-worlds.js';
import {worldsCSS} from './popupbook.js';

// One persistent stage extension (the stage has no removeExtension); it drives the dive in and out.
const hooks=new WeakMap();
function hookFor(stage){let h=hooks.get(stage);if(!h){h={drive:null};stage.addExtension({name:'ks-innerworld',update(dt,t){h.drive&&h.drive(dt,t);}});hooks.set(stage,h);}return h;}

const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
function rng(seed){let x=seed||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return((x>>>0)%100000)/100000;};}
function glowTex(inner,outer){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,inner);g.addColorStop(1,outer);x.fillStyle=g;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

// Shape → how the world is built.
const SHAPES={
  daisy:{n:16,w:1.5,h:10,curl:.5,lean:.35,pointed:false,stamens:11,stH:[2.2,3.4]},
  sunflower:{n:20,w:1.7,h:8.5,curl:.4,lean:.4,pointed:true,stamens:13,stH:[1.8,2.8]},
  peony:{n:9,w:4.6,h:8.5,curl:2.4,lean:.05,pointed:false,inner:{n:7,w:3.4,h:5.5},stamens:9,stH:[2.4,3.6]},
  rose:{n:8,w:4.8,h:9,curl:2.8,lean:-.05,pointed:false,inner:{n:6,w:3.6,h:6.5},stamens:7,stH:[2.4,3.4]},
  ruffle:{n:12,w:3.2,h:7,curl:1.6,lean:.15,pointed:false,inner:{n:9,w:2.4,h:5},stamens:8,stH:[2.2,3.2]},
  tulip:{n:6,w:6.5,h:15,curl:2.2,lean:-.12,pointed:false,stamens:6,stH:[3.5,5]},
  calla:{n:4,w:8,h:16,curl:3,lean:-.1,pointed:true,stamens:5,stH:[4,6]},
  lily:{n:6,w:3.4,h:13,curl:.9,lean:.6,pointed:true,stamens:6,stH:[4.5,6.5]},
  orchid:{n:5,w:5.5,h:9,curl:1.2,lean:.35,pointed:false,stamens:6,stH:[2.6,3.6]},
  iris:{n:6,w:4.2,h:11,curl:1,lean:.5,pointed:false,stamens:6,stH:[3,4.2]},
  cluster:{n:14,w:2.4,h:5.5,curl:.8,lean:.3,pointed:false,inner:{n:10,w:1.8,h:3.6},stamens:9,stH:[1.6,2.6]},
  spike:{n:10,w:1.8,h:14,curl:.7,lean:.08,pointed:true,stamens:8,stH:[3,4.5]},
  bird:{n:5,w:1.8,h:14,curl:.4,lean:.45,pointed:true,stamens:5,stH:[3.5,5]},
};

function petalGeometry(w,h,curl,lean,pointed,cDeep,cMid,cLight,segW=8,segH=16){
  const g=new THREE.PlaneGeometry(w,h,segW,segH);g.translate(0,h/2,0);
  const p=g.attributes.position,col=new Float32Array(p.count*3),c=new THREE.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),t=y/h,u=x/(w/2);
    const wid=pointed?Math.pow(Math.sin(Math.PI*Math.min(.999,t*.97+.02)),.85)*(1-.2*t):Math.pow(Math.sin(Math.PI*(.05+.95*t)),.5);
    const xx=x*wid,uu=u*wid;
    p.setXYZ(i,xx,y,curl*uu*uu*(.25+t)-lean*t*t*h);   // +z faces the centre: the edges cup inward, the top leans out
    if(t<.5)c.copy(cDeep).lerp(cMid,t*2);else c.copy(cMid).lerp(cLight,(t-.5)*2);
    c.lerp(cLight,Math.abs(uu)*.35);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g;
}

function buildWorld(stage,cfg){
  const low=!!stage.lowPower,seed=hash(cfg.id),R=rng(seed);
  const own=[];const keep=o=>{own.push(o);return o;};
  const P=new THREE.Color(cfg.petal),L=new THREE.Color(cfg.light),D=new THREE.Color(cfg.deep),CC=new THREE.Color(cfg.center);
  const hsl={};P.getHSL(hsl);
  const warm=hsl.h<.17||hsl.h>.83,pale=hsl.l>.8||hsl.s<.25;
  const S=SHAPES[cfg.shape]||SHAPES.daisy;

  // Mood: pale flowers feel like dawn, deep ones like a velvet night; warm hues glow amber, cool ones silver.
  const skyTop=D.clone().multiplyScalar(pale?.55:.22).lerp(new THREE.Color(warm?0x2a0f1a:0x0d1030),pale?.2:.5);
  const skyLow=L.clone().lerp(new THREE.Color(warm?0xffc9a0:0xcfd8ff),.35).multiplyScalar(pale?.9:.6);
  const scene=new THREE.Scene();scene.background=skyTop.clone();
  scene.fog=new THREE.FogExp2(skyLow.clone().lerp(skyTop,.5).getHex(),low?.035:.028);
  scene.environment=stage.scene.environment;scene.environmentIntensity=.4;
  const hemi=new THREE.HemisphereLight(skyLow.getHex(),D.clone().multiplyScalar(.3).getHex(),pale?.85:.55);scene.add(hemi);
  const heart=new THREE.PointLight(CC.clone().lerp(new THREE.Color(1,.9,.7),.4).getHex(),low?14:22,16,1.5);heart.position.set(0,2.2,-1.5);scene.add(heart);
  const moon=new THREE.DirectionalLight(warm?0xffe2c8:0xdfe6ff,.9);moon.position.set(-4,10,6);scene.add(moon);

  // Sky dome with a soft gradient (not fogged).
  const skyGeo=keep(new THREE.SphereGeometry(60,32,16)),sp=skyGeo.attributes.position,sc=new Float32Array(sp.count*3),tc=new THREE.Color();
  for(let i=0;i<sp.count;i++){const k=Math.max(0,sp.getY(i)/60);tc.copy(skyLow).lerp(skyTop,Math.pow(k,.6));sc[i*3]=tc.r;sc[i*3+1]=tc.g;sc[i*3+2]=tc.b;}
  skyGeo.setAttribute('color',new THREE.BufferAttribute(sc,3));
  scene.add(new THREE.Mesh(skyGeo,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}))));

  // Ground: the flower's heart, a shallow bowl that rises toward the petals.
  const RAD=8.5,gy=r=>Math.pow(Math.min(r,RAD+2)/RAD,3)*1.3;
  const groundGeo=keep(new THREE.RingGeometry(0,RAD+2.5,64,14)),gp=groundGeo.attributes.position,gc=new Float32Array(gp.count*3);
  for(let i=0;i<gp.count;i++){const x=gp.getX(i),y=gp.getY(i),r=Math.hypot(x,y);gp.setZ(i,gy(r)+(R()-.5)*.04);   // laid flat below: local z is up
   
    tc.copy(CC).multiplyScalar(.55).lerp(D.clone().multiplyScalar(.6),Math.min(1,r/RAD));gc[i*3]=tc.r;gc[i*3+1]=tc.g;gc[i*3+2]=tc.b;}
  groundGeo.setAttribute('color',new THREE.BufferAttribute(gc,3));groundGeo.computeVertexNormals();
  const ground=new THREE.Mesh(groundGeo,keep(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95})));ground.rotation.x=-Math.PI/2;scene.add(ground);

  // Petal cliffs.
  const glowK=low?.42:.3;
  const petalMat=keep(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.55,emissive:L.clone().lerp(P,.4),emissiveIntensity:glowK}));
  const ring=(n,w,h,r,off,scaleV)=>{const geo=keep(petalGeometry(w,h,S.curl,S.lean,S.pointed,D,P,L));
    for(let i=0;i<n;i++){const a=off+i/n*Math.PI*2+(R()-.5)*.08,m=new THREE.Mesh(geo,petalMat);
      m.position.set(Math.cos(a)*r,gy(r)-.3,Math.sin(a)*r);m.lookAt(0,m.position.y,0);m.scale.setScalar(scaleV*(.9+R()*.2));scene.add(m);}};
  ring(S.n,S.w,S.h,RAD,R()*6,1);
  if(S.inner)ring(S.inner.n,S.inner.w,S.inner.h,RAD*.68,R()*6,1);
  // Soft glow at the petal tips.
  const tipTex=keep(glowTex(`rgba(${L.r*255|0},${L.g*255|0},${L.b*255|0},.55)`,'rgba(255,255,255,0)'));
  const tipMat=keep(new THREE.SpriteMaterial({map:tipTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  for(let i=0;i<S.n;i++){const a=i/S.n*Math.PI*2,s=new THREE.Sprite(tipMat);s.position.set(Math.cos(a)*RAD*1.05,S.h*.85,Math.sin(a)*RAD*1.05);s.scale.setScalar(S.w*2.2);scene.add(s);}

  // Dew-drop lake.
  const lake={x:-.3,z:-3.6,r:1.8};const ly=gy(Math.hypot(lake.x,lake.z))+.04;
  const water=new THREE.Mesh(keep(new THREE.CircleGeometry(lake.r,48)),keep(new THREE.MeshStandardMaterial({color:L.clone().lerp(new THREE.Color(0xbfe8ff),.6),emissive:L.clone().lerp(new THREE.Color(0x9fdcff),.5),emissiveIntensity:.35,metalness:.35,roughness:.05,transparent:true,opacity:.82,envMapIntensity:1.6})));
  water.rotation.x=-Math.PI/2;water.position.set(lake.x,ly,lake.z);scene.add(water);
  const rimGeo=keep(new THREE.TorusGeometry(lake.r,.07,8,48)),rim=new THREE.Mesh(rimGeo,keep(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.1,metalness:.3,transparent:true,opacity:.5})));
  rim.rotation.x=-Math.PI/2;rim.position.copy(water.position);scene.add(rim);
  const rippleMat=keep(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.0,depthWrite:false,blending:THREE.AdditiveBlending}));
  const ripples=[0,1].map(k=>{const m=new THREE.Mesh(keep(new THREE.RingGeometry(.96,1,48)),rippleMat.clone());keep(m.material);m.rotation.x=-Math.PI/2;m.position.set(lake.x+.3-k*.6,ly+.01,lake.z+.2*k);scene.add(m);return{m,ph:k*.5};});
  // Pebbles around the lake.
  const pebGeo=keep(new THREE.SphereGeometry(.12,10,8)),pebMat=keep(new THREE.MeshStandardMaterial({color:CC.clone().lerp(new THREE.Color(0xf4efe6),.6),roughness:.6}));
  const pebN=low?10:18,pebbles=new THREE.InstancedMesh(pebGeo,pebMat,pebN);const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SV=new THREE.Vector3();
  for(let i=0;i<pebN;i++){const a=i/pebN*Math.PI*2+R()*.2,r=lake.r+.12+R()*.15;V.set(lake.x+Math.cos(a)*r,ly,lake.z+Math.sin(a)*r);SV.set(1+R(),.5+R()*.4,1+R()*.6);Q.setFromAxisAngle(new THREE.Vector3(0,1,0),R()*6);M4.compose(V,Q,SV);pebbles.setMatrixAt(i,M4);}
  scene.add(pebbles);

  // Stamens: tall lantern trees. Tap one for a soft note.
  const stems=[],antherGeo=keep(new THREE.SphereGeometry(.24,16,12));
  const stemMat=keep(new THREE.MeshStandardMaterial({color:CC.clone().lerp(new THREE.Color(0x7fa060),.45),roughness:.6}));
  const cl={};CC.getHSL(cl);const antherCol=(cl.l<.35?L.clone().lerp(new THREE.Color(1,.85,.45),.5):CC.clone()).lerp(new THREE.Color(1,.95,.7),.25);   // dark centres get warm golden lanterns
  const lantTex=keep(glowTex(`rgba(${antherCol.r*255|0},${antherCol.g*255|0},${antherCol.b*255|0},.9)`,'rgba(255,230,180,0)'));
  const n=S.stamens;
  for(let i=0;i<n;i++){
    const a=(i/n)*Math.PI*2+R()*.4,r=3.2+R()*2.2;let x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(Math.hypot(x-lake.x,z-lake.z)<lake.r+.6){x*=1.35;z*=1.35;}
    const h=S.stH[0]+R()*(S.stH[1]-S.stH[0]),base=new THREE.Vector3(x,gy(Math.hypot(x,z))-.05,z);
    const lean=new THREE.Vector3(-x,0,-z).normalize().multiplyScalar(.25+R()*.3);
    const curve=new THREE.CatmullRomCurve3([base,base.clone().add(new THREE.Vector3(lean.x*.3,h*.45,lean.z*.3)),base.clone().add(new THREE.Vector3(lean.x,h,lean.z))]);
    const tube=new THREE.Mesh(keep(new THREE.TubeGeometry(curve,low?10:16,.055,6)),stemMat);scene.add(tube);
    const mat=keep(new THREE.MeshStandardMaterial({color:antherCol,emissive:antherCol,emissiveIntensity:.9,roughness:.4}));
    const anther=new THREE.Mesh(antherGeo,mat);anther.position.copy(curve.getPoint(1));anther.scale.set(1,1.35,1);scene.add(anther);
    const halo=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:lantTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.75})));
    halo.scale.setScalar(1.6);halo.position.copy(anther.position);scene.add(halo);
    stems.push({anther,halo,mat,ph:R()*6,ping:0,note:i});
  }

  // Pollen drifting like stars, and a few real stars far above.
  const PN=low?160:360,pg=keep(new THREE.BufferGeometry()),pp=new Float32Array(PN*3),pv=new Float32Array(PN);
  for(let i=0;i<PN;i++){const a=R()*Math.PI*2,r=Math.sqrt(R())*9;pp[i*3]=Math.cos(a)*r;pp[i*3+1]=R()*9;pp[i*3+2]=Math.sin(a)*r;pv[i]=.08+R()*.25;}
  pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const pollenTex=keep(glowTex('rgba(255,245,210,1)','rgba(255,230,170,0)'));
  const pollen=new THREE.Points(pg,keep(new THREE.PointsMaterial({map:pollenTex,size:.12,color:antherCol.clone().lerp(new THREE.Color(1,1,1),.5),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));scene.add(pollen);
  const SN=pale?120:260,sg=keep(new THREE.BufferGeometry()),ssp=new Float32Array(SN*3);
  for(let i=0;i<SN;i++){const a=R()*Math.PI*2,e=.35+R()*1.1;ssp[i*3]=Math.cos(a)*Math.cos(e)*50;ssp[i*3+1]=Math.sin(e)*50;ssp[i*3+2]=Math.sin(a)*Math.cos(e)*50;}
  sg.setAttribute('position',new THREE.BufferAttribute(ssp,3));
  const stars=new THREE.Points(sg,keep(new THREE.PointsMaterial({map:pollenTex,size:.6,sizeAttenuation:true,transparent:true,opacity:pale?.4:.9,depthWrite:false,fog:false,blending:THREE.AdditiveBlending})));scene.add(stars);

  // A tiny Nesa sitting on a pebble by the water (a clone: shares the stage's geometry and materials, so never disposed here).
  let nesa=null;
  try{
    nesa=stage.nesa.root.clone(true);
    nesa.traverse(o=>{if(o.isGroup&&Math.abs(o.position.y-.4)<.05&&Math.abs(Math.abs(o.position.x)-.075)<.02){o.rotation.set(-1.45,0,0);const knee=o.children.find(c=>c.isGroup);if(knee)knee.rotation.x=1.5;}});
    const nx=lake.x+1.35,nz=lake.z+1.55;const ny=gy(Math.hypot(nx,nz));
    const seat=new THREE.Mesh(pebGeo,pebMat);seat.scale.set(2.2,1.8,2);seat.position.set(nx,ny+.08,nz);scene.add(seat);
    nesa.position.set(nx,ny+.06,nz);nesa.scale.setScalar(.6);nesa.rotation.set(0,Math.atan2(lake.x-nx,lake.z-nz),0);scene.add(nesa);
  }catch(e){console.warn('nesa clone',e);nesa=null;}

  // The hidden note: a little folded paper glowing faintly behind you, by a petal's foot.
  const noteA=(seed%628)/100+Math.PI*.6,noteR=5.6;const nX=Math.cos(noteA)*noteR,nZ=Math.abs(Math.sin(noteA))*noteR*.9+1;
  const paperTex=keep(new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fbf3e6';x.fillRect(0,0,64,64);
    x.fillStyle='#c2304a';x.beginPath();x.arc(32,34,8,0,7);x.fill();x.strokeStyle='rgba(120,90,60,.3)';x.strokeRect(2,2,60,60);return c;})()));paperTex.colorSpace=THREE.SRGBColorSpace;
  const note=new THREE.Group();const noteMat=keep(new THREE.MeshStandardMaterial({map:paperTex,emissive:0xfff0d8,emissiveIntensity:.35,side:THREE.DoubleSide,roughness:.8}));
  const leafGeo=keep(new THREE.PlaneGeometry(.42,.32));for(const s of[-1,1]){const m=new THREE.Mesh(leafGeo,noteMat);m.rotation.set(-Math.PI/2+s*.55,0,0);m.position.z=s*.07;note.add(m);}
  note.position.set(nX,gy(Math.hypot(nX,nZ))+.13,nZ);note.rotation.y=R()*3;scene.add(note);
  const noteGlow=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:pollenTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.6})));noteGlow.position.copy(note.position).add(new THREE.Vector3(0,.25,0));noteGlow.scale.setScalar(.9);scene.add(noteGlow);
  const noteHit=new THREE.Mesh(keep(new THREE.SphereGeometry(.6,8,6)),keep(new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})));noteHit.position.copy(note.position);scene.add(noteHit);

  function dispose(){own.forEach(o=>o.dispose());if(nesa)scene.remove(nesa);}
  return{scene,stems,pollen,pg,pv,PN,ripples,note,noteGlow,noteHit,water,nesa,dispose,mood:{warm,pale},S,lakeY:ly,lake};
}

// Soft notes for the stamens: a pentatonic scale, major for warm flowers, minor for cool ones.
function makeVoice(warm){
  let ac=null;const scale=warm?[0,2,4,7,9,12,14,16]:[0,3,5,7,10,12,15,17];const base=warm?523.25:440;
  return{
    play(i){try{
      if(!ac){const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();}if(ac.state==='suspended')ac.resume();
      const f=base*Math.pow(2,scale[i%scale.length]/12),t=ac.currentTime;
      const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain();o.type='sine';o2.type='sine';o.frequency.value=f;o2.frequency.value=f*2.003;g2.gain.value=.25;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.015);g.gain.exponentialRampToValueAtTime(.0005,t+2.2);
      const dl=ac.createDelay(1);dl.delayTime.value=.32;const fb=ac.createGain();fb.gain.value=.3;dl.connect(fb);fb.connect(dl);
      o.connect(g);o2.connect(g2);g2.connect(g);g.connect(ac.destination);g.connect(dl);dl.connect(ac.destination);
      o.start(t);o2.start(t);o.stop(t+2.3);o2.stop(t+2.3);setTimeout(()=>{try{dl.disconnect();fb.disconnect();}catch{}},4000);
    }catch{}},
    chime(){[0,4,7].forEach((k,j)=>setTimeout(()=>this.play(k+2),j*120));},
    close(){ac&&ac.close().catch(()=>{});},
  };
}

let active=null;
/**
 * Dives into today's flower. cfg: the flower cfg; worldPos: THREE.Vector3 of the flower head (e.g. from the
 * stage 'flower' event: fl.world). Resolves when the person comes back out.
 */
export function enterFlower(stage,{cfg,worldPos=null,onClose=null,note=null}={}){
  if(active)return active;if(!cfg)throw new Error('enterFlower needs cfg');
  worldsCSS();
  const cam=stage.camera,C=stage.controls;
  const saved={pos:cam.position.clone(),quat:cam.quaternion.clone(),fov:cam.fov,target:C.target.clone(),enabled:C.enabled,auto:C.autoRotate};
  const W=worldPos?worldPos.clone():new THREE.Vector3(0,2.3,0);
  const hook=hookFor(stage);
  const text=note||HIDDEN_NOTES[hash(cfg.id)%HIDDEN_NOTES.length];

  const ui=document.createElement('div');ui.className='wd-ui';
  const c1='#fff',c2=cfg.light,c3=cfg.petal;ui.style.setProperty('--wd-c1',c1);ui.style.setProperty('--wd-c2',c2);ui.style.setProperty('--wd-c3',c3);
  ui.innerHTML=`<div class="wd-flash"></div>
    <div class="wd-top"><div class="wd-title">${WORLD_TEXT.welcome(cfg.fa)}</div><span></span></div>
    <div class="wd-hint">${WORLD_TEXT.hint}</div>
    <button class="wd-btn" type="button">↩ ${WORLD_TEXT.back}</button>
    <div class="wd-note" role="dialog"><small>${WORLD_TEXT.found}</small><p></p><button type="button">${WORLD_TEXT.close}</button></div>`;
  document.body.appendChild(ui);
  const noteEl=ui.querySelector('.wd-note');noteEl.querySelector('p').textContent=text;

  let world=null,camW=null,phase='dive',resolveFn,closing=false;const done=new Promise(r=>resolveFn=r);
  C.enabled=false;C.autoRotate=false;if(stage.inMacro){/* keep the macro framing: it is restored exactly */}

  // ── 1. dive into the flower (on the stage scene) ──
  const dir=saved.pos.clone().sub(W).normalize();const end=W.clone().addScaledVector(dir,.12);let k=0;
  hook.drive=(dt)=>{
    if(phase!=='dive')return;k=Math.min(1,k+dt/1.6);const e=ease(k);
    cam.position.lerpVectors(saved.pos,end,e);cam.lookAt(W);cam.fov=saved.fov+(18-saved.fov)*e;cam.updateProjectionMatrix();
    if(k>.55&&!ui.classList.contains('flash'))ui.classList.add('flash');
    if(k>=1){phase='switch';hook.drive=null;setTimeout(arrive,120);}
  };

  // ── 2. the world inside ──
  let yaw=0,pitch=.1,vy=0,vp=0,T=0,intro=0;const eye=new THREE.Vector3(.1,1.35,2.6);const look=new THREE.Vector3();
  function arrive(){
    world=buildWorld(stage,cfg);camW=new THREE.PerspectiveCamera(62,1,.05,140);
    stage.setOverride({scene:world.scene,camera:camW,update});
    // Hand the stage camera back right away (it's hidden behind the override anyway).
    cam.position.copy(saved.pos);cam.quaternion.copy(saved.quat);cam.fov=saved.fov;cam.updateProjectionMatrix();C.target.copy(saved.target);
    phase='world';
    setTimeout(()=>{ui.classList.remove('flash');ui.classList.add('ready','hint');},150);
    setTimeout(()=>ui.classList.remove('hint'),6500);
  }
  const voice=makeVoice(true);let voiceSet=false;
  function update(dt,t){
    T+=dt;intro=Math.min(1,intro+dt/3.2);const e=ease(intro);
    const {w,h}=stage.size;camW.aspect=w/h;camW.fov=w/h<.7?70:58;camW.updateProjectionMatrix();
    yaw+=vy;pitch+=vp;vy*=.9;vp*=.9;pitch=Math.max(-.45,Math.min(1.05,pitch));
    const ay=yaw+Math.sin(T*.11)*.06,ap=pitch+Math.sin(T*.17)*.025;
    // Float down from above into the seat by the water.
    camW.position.set(eye.x,eye.y+(1-e)*8,eye.z+(1-e)*3);
    look.set(eye.x-Math.sin(ay)*Math.cos(ap)*4,eye.y+Math.sin(ap)*4-(1-e)*6,eye.z-Math.cos(ay)*Math.cos(ap)*4);camW.lookAt(look);
    const W2=world;
    for(const s of W2.stems){s.ping=Math.max(0,s.ping-dt*1.2);const b=.85+.15*Math.sin(t*1.3+s.ph)+s.ping*1.5;s.mat.emissiveIntensity=b;s.halo.scale.setScalar(1.6+s.ping*1.6);s.halo.material.opacity=.6+s.ping*.4;}
    const a=W2.pg.attributes.position;for(let i=0;i<W2.PN;i++){let y=a.getY(i)+W2.pv[i]*dt;if(y>9)y=0;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(t*.4+i)*.002);}a.needsUpdate=true;
    W2.ripples.forEach(r=>{const k2=((t*.25+r.ph)%1);r.m.scale.setScalar(.2+k2*1.3);r.m.material.opacity=(1-k2)*.35;});
    W2.noteGlow.material.opacity=.35+.3*Math.sin(t*2.2);W2.note.position.y+=Math.sin(t*1.7)*.0008;
    if(W2.nesa){const head=W2.nesa.children[0];if(head)head.rotation.z=Math.sin(t*.8)*.03;}
  }

  // ── input: drag to look around, tap stamens and the note ──
  const el=stage.renderer.domElement;let press=null;const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  function onDown(e){if(phase!=='world')return;press={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,t:performance.now(),moved:false};}
  function onMove(e){if(!press)return;const dx=e.clientX-press.lx,dy=e.clientY-press.ly;press.lx=e.clientX;press.ly=e.clientY;
    if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)press.moved=true;
    if(press.moved){vy=dx*.0006;vp=dy*.0005;yaw+=dx*.004;pitch+=dy*.003;}}
  function onUp(e){if(!press)return;const p=press;press=null;if(p.moved||performance.now()-p.t>500||phase!=='world')return;
    const r=el.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camW);
    if(!voiceSet){voiceSet=true;Object.assign(voice,makeVoice(world.mood.warm));}
    if(ray.intersectObject(world.noteHit,false).length){openNote();return;}
    let best=null,bd=Infinity;for(const s of world.stems){const hit=ray.intersectObject(s.anther,false)[0];const d=ray.ray.distanceToPoint(s.anther.position);
      if(hit||d<.6){const dd=hit?hit.distance:camW.position.distanceTo(s.anther.position);if(dd<bd){bd=dd;best=s;}}}
    if(best){best.ping=1;best.taps=(best.taps||0)+1;voice.play(best.note);}
  }
  el.addEventListener('pointerdown',onDown);el.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);
  function openNote(){noteEl.classList.add('show');voice.chime();}
  noteEl.querySelector('button').addEventListener('click',()=>noteEl.classList.remove('show'));

  // ── 3. back out ──
  function close(){
    if(closing||phase!=='world')return;closing=true;
    noteEl.classList.remove('show');ui.classList.remove('ready','hint');ui.classList.add('flash');
    setTimeout(()=>{   // outside the override's update
      el.removeEventListener('pointerdown',onDown);el.removeEventListener('pointermove',onMove);window.removeEventListener('pointerup',onUp);window.removeEventListener('keydown',onKey);
      stage.setOverride(null);if(world){world.dispose();world=null;}voice.close();
      // Rise back out of the flower to exactly where the camera was.
      let k2=0;cam.position.copy(end);cam.lookAt(W);cam.fov=18;cam.updateProjectionMatrix();
      ui.classList.remove('flash');
      hook.drive=(dt)=>{k2=Math.min(1,k2+dt/1.3);const e=ease(k2);
        cam.position.lerpVectors(end,saved.pos,e);cam.lookAt(W.clone().lerp(saved.target,e));cam.fov=18+(saved.fov-18)*e;cam.updateProjectionMatrix();
        if(k2>=1){hook.drive=null;
          cam.position.copy(saved.pos);cam.quaternion.copy(saved.quat);cam.fov=saved.fov;cam.updateProjectionMatrix();C.target.copy(saved.target);
          C.enabled=saved.enabled;C.autoRotate=saved.auto;C.update();
          setTimeout(()=>{ui.remove();active=null;onClose&&onClose();resolveFn();},400);}};
    },600);
  }
  ui.querySelector('.wd-btn').addEventListener('click',close);
  const onKey=e=>{if(e.key==='Escape')close();};window.addEventListener('keydown',onKey);
  active=done;done.close=close;done.debug={get world(){return world;},get camera(){return camW;},get phase(){return phase;},openNote,
    tapStamen:i=>{const s=world&&world.stems[i];if(s){s.ping=1;voice.play(s.note);}},look:(y,p)=>{yaw=y;pitch=p;}};
  return done;
}
