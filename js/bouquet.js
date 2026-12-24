// The florist bouquet: a dome of the day's flowers, greenery and fillers,
// wrapped in layered paper and tied with a satin bow.
import * as THREE from 'three';
import {petalGeometry,tint,ribbonGeometry,paperTextures,satinTexture,addSway,seeded,glowTexture} from './geometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FlowerSystem,GOLDEN} from './flowers.js';
import {speciesFor} from './species.js';

const UP=new THREE.Vector3(0,1,0);
const DOME_C=new THREE.Vector3(0,1.98,0),DOME_R=1.04,DOME_MAX=1.02;

// Paper palettes: blush for soft colours, noir for deep reds, kraft for warm yellows.
const PALETTES={
  blush:{outer:'#f2e8df',middle:'#d8a1ae',sheer:'#fffaf6',ribbon:'#c98097',ribbonDark:'#8f4d63'},
  noir:{outer:'#1d1a1f',middle:'#3a2a33',sheer:'#f3ece8',ribbon:'#efe4de',ribbonDark:'#a59389'},
  kraft:{outer:'#c49a6c',middle:'#e9dcc6',sheer:'#fffaf0',ribbon:'#efe6d6',ribbonDark:'#b9a88a'},
  lilac:{outer:'#ece6f1',middle:'#c9b5dc',sheer:'#ffffff',ribbon:'#8e79b8',ribbonDark:'#5c4a85'},
  sky:{outer:'#eef1f5',middle:'#b8c8e6',sheer:'#ffffff',ribbon:'#f2f4f8',ribbonDark:'#aab3c4'},
  velvet:{outer:'#5a1428',middle:'#2a0d16',sheer:'#f6e7e4',ribbon:'#e9c98f',ribbonDark:'#a8834a',kind:'velvet'},
  lace:{outer:'#fffaf4',middle:'#f2dfe3',sheer:'#ffffff',ribbon:'#e8b8c6',ribbonDark:'#b9788d',kind:'lace'},
  yalda:{outer:'#6e0f1f',middle:'#c9a35a',sheer:'#fff3e6',ribbon:'#d9b062',ribbonDark:'#94702e',kind:'velvet'},
};
/** Wrap styles Nesa can choose from (shown in the "style" sheet). */
export const WRAP_STYLES=[
  {id:'auto',fa:'مخصوص گل امروز'},{id:'kraft',fa:'کرافت'},{id:'blush',fa:'صورتی کرمی'},{id:'velvet',fa:'مخمل زرشکی'},
  {id:'lace',fa:'توری سفید'},{id:'noir',fa:'مشکی'},{id:'lilac',fa:'یاسی'},{id:'sky',fa:'آسمونی'},{id:'vase',fa:'گلدون شیشه‌ای'},
];
const PALETTE_BY_FLOWER={rose:'noir',camellia:'noir',poppy:'noir',dahlia:'noir',sunflower:'kraft',gerbera:'kraft',chrysanthemum:'kraft',freesia:'kraft',bird:'kraft',ranunculus:'kraft',
  lavender:'lilac',orchid:'lilac',iris:'lilac',anemone:'lilac',hyacinth:'lilac',hydrangea:'sky',forget:'sky',bluebell:'sky',lily:'blush',calla:'blush'};


/**
 * Where the sun is at a given hour (0..24), as a world direction for setSunDir, or null when it is down.
 * East is on the left of the front view, the noon sun stands high in front, west on the right.
 */
export function sunDirAt(hour){
  if(hour<6.2||hour>17.8)return null;
  const a=(hour-6)/12*Math.PI;
  return new THREE.Vector3(-Math.cos(a),.15+.9*Math.sin(a),.25+.55*Math.sin(a)).normalize();
}

/**
 * opts.mix: other flower cfgs for the weekly bouquet (the main cfg stays dominant).
 * opts.camera: used to lean the bouquet and tilt the vase water in screen directions (setCamera can set it later).
 */
export function buildBouquet(cfg,{seed=1,golden=false,wrap='auto',event=null,note=null,mix=null,camera=null}={}){
  const rng=seeded(seed*131+7);
  const root=new THREE.Group();
  // Everything hangs from a pivot at the base so the whole bouquet can lean and spring back.
  const pivot=new THREE.Group();root.add(pivot);
  const flowersGroup=new THREE.Group();pivot.add(flowersGroup);
  const mixCfgs=[];if(Array.isArray(mix))for(const c of mix){if(c&&c.id!==cfg.id&&!mixCfgs.some(m=>m.id===c.id))mixCfgs.push(c);}
  if(mixCfgs.length>6)mixCfgs.length=6;
  const weekly=mixCfgs.length>0;
  // Every day is arranged a little differently: the dome is turned and the fillers vary.
  flowersGroup.rotation.y=rng()*Math.PI*2;
  const sys=new FlowerSystem();
  const sp=speciesFor(cfg);
  const lay={...sp,gyp:Math.round(sp.gyp*(.6+rng()*.8)),euc:Math.max(0,sp.euc+Math.round((rng()-.5)*4))};
  const autoPal=event==='yalda'?'yalda':PALETTE_BY_FLOWER[cfg.id]||'blush';

  // ── flower heads on a spherical cap ──
  const capArea=2*Math.PI*DOME_R*DOME_R*(1-Math.cos(DOME_MAX));
  const n=Math.max(4,Math.round(capArea*1.45/(Math.PI*(lay.vis/2)**2)));
  const scale=lay.vis/sp.diameter;
  const dirs=[];
  if(weekly)buildWeeklyHeads(sys,cfg,sp,mixCfgs,capArea,rng,golden);
  else for(let k=0;k<n;k++){
    const th=(DOME_MAX+.1)*Math.sqrt((k+.3)/n)+(rng()-.5)*.05,ph=k*GOLDEN+rng()*.2;
    const dir=new THREE.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));dirs.push(dir);
    const pos=DOME_C.clone().addScaledVector(dir,DOME_R+(rng()-.5)*.08);
    const up=dir.clone().lerp(UP,.28).normalize();
    const sc=scale*(.9+rng()*.18)*(k===0?1.06:1);
    const h=sys.addHead(pos,up,sc);
    sys.markFlower(h,lay.vis*.5*sc/scale,rng,sp);
    if(golden&&k===0)sys.goldRoot=h;
    sp.build(sys,cfg,h,rng);
    sys.goldRoot=null;
  }
  const headInfo=sys.flowers.map(h=>({pos:sys.heads[h].position.clone(),up:sys.heads[h].flower.up.clone()}));

  // ── greenery: a collar of leaves at the paper opening plus leaves tucked between heads ──
  const LEAVES={
    lance:{length:.42,width:.16,tipP:1.05,fold:.18,curl:.35},
    serr:{length:.36,width:.22,tipP:.8,fold:.15,curl:.3,serrate:.12,serrateFreq:9},
    strap:{length:.75,width:.11,tipP:1.3,fold:.25,curl:.6,curlP:1.6},
    glossy:{length:.4,width:.2,tipP:.75,fold:.12,curl:.3,base:'#1f3d22',mid:'#2c5530',tip:'#356236'},
    paddle:{length:.55,width:.2,tipP:.7,fold:.2,curl:.4},
  };
  const lt=sp.leaf||'lance';
  const gLeaf=sys.geo('leaf-'+lt,()=>petalGeometry({baseP:.5,cup:.05,wobble:.03,base:'#2e5230',mid:'#3f6e3a',tip:'#4c7c40',edge:'#2a4a2b',edgeAmt:.3,midribColor:'#6f9a5a',segU:6,segV:16,seed:90,...LEAVES[lt]}));
  const leafMat=lt==='glossy'?'wax':'leaf';
  for(let i=0;i<34;i++){
    const a=i*GOLDEN,r=.95+rng()*.16,y=2.12+rng()*.22;
    const dir=new THREE.Vector3(Math.cos(a),.75+rng()*.4,Math.sin(a)).normalize();
    const h=sys.addHead(new THREE.Vector3(Math.cos(a)*r*.82,y,Math.sin(a)*r*.82),dir,1);
    sys.part(gLeaf,leafMat,{head:h,tc:.15+rng()*.25,roll:(rng()-.5)*.6,s:.85+rng()*.4});
  }
  for(let i=0;i<110;i++){
    const th=DOME_MAX*Math.sqrt(rng())*.95,ph=rng()*Math.PI*2;
    const dir=new THREE.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
    const h=sys.addHead(DOME_C.clone().addScaledVector(dir,DOME_R-.12),dir.clone().lerp(UP,.1),1);
    sys.part(gLeaf,leafMat,{head:h,tc:.25+rng()*.3,s:.7+rng()*.3});
  }

  // ── eucalyptus sprigs reaching out from the rim ──
  const gEuc=sys.geo('euc',()=>petalGeometry({length:.13,width:.12,baseP:.45,tipP:.45,cup:.12,curl:.1,base:'#7d998a',mid:'#93ad9f',tip:'#a8c0b2',edge:'#c3d4c9',edgeAmt:.4,segU:6,segV:8,seed:95}));
  const gTwig=sys.geo('twig',()=>tint(new THREE.CylinderGeometry(.007,.011,.62,5).translate(0,.31,0),'#6d7d62'));
  for(let i=0;i<lay.euc;i++){
    const a=i/lay.euc*Math.PI*2+rng()*.4;
    const dir=new THREE.Vector3(Math.cos(a),.5+rng()*.5,Math.sin(a)).normalize();
    const h=sys.addHead(new THREE.Vector3(Math.cos(a)*.8,2.2+rng()*.2,Math.sin(a)*.8),dir,.9+rng()*.3);
    sys.part(gTwig,'solid',{head:h});
    for(let j=0;j<9;j++){const t=j/8;for(const side of[0,Math.PI])sys.part(gEuc,'leaf',{head:h,az:side+j*.5,h:.06+t*.54,r:.008,tc:.9-t*.3,roll:(rng()-.5)*.3,s:1.15-t*.55});}
  }

  // ── gypsophila (baby's breath) clouds ──
  if(lay.gyp){
    const gFl=sys.geo('gyp',()=>tint(new THREE.IcosahedronGeometry(1,0),'#ffffff'));
    const gSt=sys.geo('gyp-stem',()=>tint(new THREE.CylinderGeometry(.004,.006,1,4).translate(0,.5,0),'#7b8f68'));
    for(let i=0;i<lay.gyp;i++){
      const th=DOME_MAX*(.35+.7*rng()),ph=rng()*Math.PI*2;
      const dir=new THREE.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
      const h=sys.addHead(DOME_C.clone().addScaledVector(dir,DOME_R+.04),dir,1);
      for(let k=0;k<11;k++){const az=rng()*Math.PI*2,tilt=rng()*.9,len=.08+rng()*.12;
        sys.part(gSt,'solid',{head:h,az,tc:tilt,s:[1,len,1]});
        for(let f=0;f<4;f++){const s=.011+rng()*.008;
          sys.part(gFl,'matte',{head:h,az:az+(rng()-.5)*.4,r:Math.sin(tilt)*len+(rng()-.5)*.05,h:Math.cos(tilt)*len+(rng()-.5)*.04,s,color:rng()<.2?0xf3efe4:0xffffff});}
      }
    }
  }

  sys.build(flowersGroup);

  // Dark, deep foliage behind everything hides gaps between heads.
  const innerDome=new THREE.Mesh(new THREE.SphereGeometry(DOME_R-.1,40,20,0,Math.PI*2,0,DOME_MAX+.2),new THREE.MeshStandardMaterial({color:0x243a22,roughness:1}));
  innerDome.position.copy(DOME_C);flowersGroup.add(innerDome);

  if(event==='yalda')flowersGroup.add(pomegranatePicks(rng));

  // ── dew: tiny drops sitting on real petal surfaces ──
  const dew=buildDew(sys,flowersGroup,rng);

  // ── the wrap (paper, velvet, lace) or a glass vase; swappable ──
  const tag=buildTag(note);
  let wrapGroup=null,wrapId=null,anim=null;
  const stems=buildStems(headInfo);stems.visible=false;flowersGroup.add(stems);
  function makeWrap(id){
    const g=new THREE.Group();
    if(id==='vase'){g.add(buildVase());g.userData.vase=true;}
    else{const pal=PALETTES[id==='auto'?autoPal:id]||PALETTES.blush;g.add(buildWrap(pal,seeded(seed*17+3)));g.add(buildBow(pal));}
    return g;
  }
  function setWrap(id,{animate=false}={}){
    if(id===wrapId)return;const old=wrapGroup;wrapId=id;wrapGroup=makeWrap(id);pivot.add(wrapGroup);
    water=wrapGroup.children[0]?.userData.water||null;
    placeTag(tag,id==='vase');wrapGroup.add(tag);
    stems.visible=id==='vase';
    if(animate&&old){anim={t:0,old,neu:wrapGroup};wrapGroup.scale.set(.001,.001,.001);}
    else if(old)disposeGroup(old,pivot);
  }
  let water=null;
  setWrap(wrap);
  if(weekly)root.scale.setScalar(1.08);

  let wet=0,wetTarget=0;
  function tick(dt){
    sys.tick(dt);
    if(Math.abs(wetTarget-wet)>.002)wet+=(wetTarget-wet)*(1-Math.exp(-dt*.8));
    dew.update(dt,wet);
    if(anim){anim.t+=dt/1.8;const t=Math.min(1,anim.t);
      // The old wrap unfurls outward and vanishes; the new one grows in with a little overshoot.
      const a=Math.min(1,t*1.6);anim.old.children.forEach((c,i)=>{c.scale.setScalar(Math.max(.001,1-a));c.rotation.y=a*.6*(i%2?1:-1);});
      const b=Math.max(0,(t-.35)/.65),e=b<1?1+Math.sin(b*Math.PI)*.08-(1-b)*(1-b)*(1-b):1;
      anim.neu.scale.set(Math.max(.001,e),Math.max(.001,b<1?e*(.2+.8*b):1),Math.max(.001,e));
      if(t>=1){disposeGroup(anim.old,pivot);anim.neu.scale.set(1,1,1);anim=null;}}
    life(dt);
  }

  // ─────────── living behaviour: lean on a spring, finger opening, vase water ───────────
  let cam=camera;
  const _R=new THREE.Vector3(),_F=new THREE.Vector3(),_A=new THREE.Vector3(),_P=new THREE.Vector3(),_M=new THREE.Matrix4(),_Q=new THREE.Quaternion(),_Q2=new THREE.Quaternion();
  const NECK=new THREE.Vector3(0,.78,0),baseYaw=flowersGroup.rotation.y,_yawQ=new THREE.Quaternion().setFromAxisAngle(UP,baseYaw);
  const lean={x:0,z:0,vx:0,vz:0,tx:0,tz:0,drag:false,cx:0,cz:0,cvx:0,cvz:0,active:false};
  function screenAxes(){
    // Camera right and "toward the camera" directions on the floor plane (front view if no camera).
    if(cam){cam.updateMatrixWorld();_R.setFromMatrixColumn(cam.matrixWorld,0);_F.setFromMatrixColumn(cam.matrixWorld,2);}
    else{_R.set(1,0,0);_F.set(0,0,1);}
    _R.y=0;_F.y=0;if(_R.lengthSq()<1e-6)_R.set(1,0,0);if(_F.lengthSq()<1e-6)_F.set(0,0,1);_R.normalize();_F.normalize();
  }
  function drag(dx,dy,camOverride){
    if(camOverride)cam=camOverride;screenAxes();
    const k=.0042;lean.drag=true;lean.active=true;
    lean.tx+=(_R.x*dx+_F.x*dy)*k;lean.tz+=(_R.z*dx+_F.z*dy)*k;
    const L=Math.hypot(lean.tx,lean.tz),MAX=.3;if(L>MAX){lean.tx*=MAX/L;lean.tz*=MAX/L;}
    lean.vx+=(_R.x*dx+_F.x*dy)*.012;lean.vz+=(_R.z*dx+_F.z*dy)*.012;
  }
  function release(){if(!lean.drag)return;lean.drag=false;lean.tx=0;lean.tz=0;
    // A little shiver through the heads as the bouquet swings back.
    const amp=Math.min(.6,Math.hypot(lean.x,lean.z)*2.2);if(amp>.08)for(const h of sys.flowers)sys.wiggle(h,amp*(.5+Math.random()*.5));}
  const press={head:-1,k:0,full:false};
  const sunLocal=new THREE.Vector3();
  const wat={x:0,z:0,vx:0,vz:0,tx:0,tz:0,live:false,beta:45,gamma:0,set:false};
  function life(dt){
    if(!dt)return;
    // Lean: a damped spring toward the finger (firm) or back to upright (loose and wobbly).
    if(lean.active){
      const K=lean.drag?42:24,C=lean.drag?7.5:1.7;
      lean.vx+=(K*(lean.tx-lean.x)-C*lean.vx)*dt;lean.vz+=(K*(lean.tz-lean.z)-C*lean.vz)*dt;
      lean.x+=lean.vx*dt;lean.z+=lean.vz*dt;
      // The crown of flowers lags behind the wrap (a second, softer spring at the neck).
      lean.cvx+=(30*(-lean.vx*.045-lean.cx)-3.2*lean.cvx)*dt;lean.cvz+=(30*(-lean.vz*.045-lean.cz)-3.2*lean.cvz)*dt;
      lean.cx+=lean.cvx*dt;lean.cz+=lean.cvz*dt;
      const L=Math.hypot(lean.x,lean.z);
      if(L>1e-5)pivot.quaternion.setFromAxisAngle(_A.set(lean.z/L,0,-lean.x/L),L);else pivot.quaternion.identity();
      const cL=Math.hypot(lean.cx,lean.cz);
      if(cL>1e-5){_Q.setFromAxisAngle(_A.set(lean.cz/cL,0,-lean.cx/cL),cL);
        flowersGroup.quaternion.copy(_Q).multiply(_yawQ);flowersGroup.position.copy(NECK).sub(_P.copy(NECK).applyQuaternion(_Q));}
      else{flowersGroup.quaternion.copy(_yawQ);flowersGroup.position.set(0,0,0);}
      if(!lean.drag&&L<1e-4&&Math.abs(lean.vx)+Math.abs(lean.vz)<1e-3&&cL<1e-4&&Math.abs(lean.cvx)+Math.abs(lean.cvz)<1e-3){
        lean.active=false;lean.x=lean.z=lean.vx=lean.vz=lean.cx=lean.cz=lean.cvx=lean.cvz=0;
        pivot.quaternion.identity();flowersGroup.quaternion.copy(_yawQ);flowersGroup.position.set(0,0,0);}
    }
    // Finger on a head that is not fully open: it opens under the finger with a warm pulse.
    const G=sys.glow;
    if(press.head>=0){
      const o=sys.boost(press.head,dt*.3);
      if(o>=.985&&!press.full){press.full=true;sys.wiggle(press.head,.5);}
      press.k=Math.min(1,press.k+dt*2.2);
    }else press.k=Math.max(0,press.k-dt*1.6);
    G.uPress.value=press.k;
    if(press.k>0&&press.at!=null){const hd=sys.heads[press.at];flowersGroup.updateWorldMatrix(true,false);
      G.uPressPos.value.copy(hd.position).addScaledVector(hd.flower.up,hd.flower.radius*.2).applyMatrix4(flowersGroup.matrixWorld);
      G.uPressR.value=hd.flower.radius*1.1*root.scale.x;}
    // At night, heads she opened by hand slowly fall asleep again.
    if(press.head<0&&sys.nightTarget>.5){for(const h of sys.flowers){const f=sys.heads[h].flower;if(f.boost>0&&f.close){f.boost=Math.max(0,f.boost-dt*.02);sys.dirtyRoots.add(h);}}}
    // Vase water: the surface stays level against the lean and the phone tilt, and sloshes.
    if(water){
      if(wat.set){screenAxes();const g=THREE.MathUtils.clamp(wat.gamma/45,-1,1)*.22,b=THREE.MathUtils.clamp((wat.beta-45)/45,-1,1)*.16;
        wat.tx=-_R.x*g+_F.x*b;wat.tz=-_R.z*g+_F.z*b;}
      const tx=wat.tx-lean.x,tz=wat.tz-lean.z;
      wat.vx+=(26*(tx-wat.x)-2.1*wat.vx)*dt;wat.vz+=(26*(tz-wat.z)-2.1*wat.vz)*dt;wat.x+=wat.vx*dt;wat.z+=wat.vz*dt;
      const mv=Math.abs(wat.x)+Math.abs(wat.z)+Math.abs(wat.vx)+Math.abs(wat.vz);
      if(mv>2e-4||wat.live){wat.live=mv>2e-4;
        const sx=THREE.MathUtils.clamp(wat.x,-.26,.26),sz=THREE.MathUtils.clamp(wat.z,-.26,.26);
        water.setSlope(sx,sz);}
    }
  }
  /** Phone tilt (deviceorientation beta/gamma): the vase water tilts and sloshes. */
  function setTilt(beta,gamma){wat.beta=beta==null?45:beta;wat.gamma=gamma||0;wat.set=true;}
  function pick(rayWorld){flowersGroup.updateWorldMatrix(true,false);const inv=new THREE.Matrix4().copy(flowersGroup.matrixWorld).invert();
    const r=rayWorld.clone().applyMatrix4(inv);const hit=sys.pick(r);if(!hit)return null;
    hit.world=hit.center.clone().applyMatrix4(flowersGroup.matrixWorld);hit.worldUp=hit.up.clone().transformDirection(flowersGroup.matrixWorld);
    hit.open=sys.openOf(hit.head);return hit;}
  /** Finger down on a head: if it is not fully open, it starts opening (returns true). Fully open → false (close-up). */
  function pressStart(rayWorld){
    const hit=pick(rayWorld);if(!hit)return false;
    if(hit.open>=.97){return false;}
    press.head=hit.head;press.at=hit.head;press.full=false;return true;
  }
  function pressEnd(){press.head=-1;}
  const _dome=new THREE.Sphere(DOME_C.clone(),DOME_R+.18),_body=new THREE.Sphere(new THREE.Vector3(0,1.05,0),.72),_lr=new THREE.Ray();
  return {group:root,flowers:flowersGroup,pivot,system:sys,tag,weekly,
    setBloom:v=>{sys.setOpen(v);sys.tick(0);},
    setDroop:v=>sys.setDroop(v),
    setWet:v=>{wetTarget=v;},splash:()=>{dew.splash();wetTarget=Math.max(wetTarget,1);wet=Math.max(wet,.6);},
    setWrap,get wrap(){return wrapId;},
    /** Ray in world space → tapped flower (centre in world space, plus its openness) or null. */
    pick,
    /** True if a world ray touches the bouquet (flowers or wrap): a drag starting here should lean it. */
    hit(rayWorld){root.updateWorldMatrix(true,false);_M.copy(root.matrixWorld).invert();_lr.copy(rayWorld).applyMatrix4(_M);
      return _lr.intersectsSphere(_dome)||_lr.intersectsSphere(_body);},
    /** World-space landing spots on top of the flower heads (for butterflies). */
    spots(){flowersGroup.updateWorldMatrix(true,false);return sys.flowers.map(h=>{const hd=sys.heads[h];const up=hd.flower.up.clone().transformDirection(flowersGroup.matrixWorld);
      return{pos:hd.position.clone().addScaledVector(hd.flower.up,hd.flower.radius*.35).applyMatrix4(flowersGroup.matrixWorld),normal:up};});},
    /** Sun direction in world space (see sunDirAt) or null: heliotropic heads slowly turn toward it. */
    setSunDir(v){if(!v){sys.setSun(null);return;}sunLocal.copy(v).applyAxisAngle(UP,-baseYaw);sys.setSun(sunLocal);},
    /** 0 day … 1 night: species that close at night fold their petals in (eased). */
    setNight:k=>sys.setNight(k),
    /** 0..1 full-moon glow: petals light softly in their own colour. */
    setGlow:k=>{sys.glow.uGlow.value=Math.max(0,Math.min(1.5,k));},
    pressStart,pressEnd,
    /** Convenience form: call every frame while the finger is held; returns true while a head is opening. */
    pressOpen(rayWorld){if(press.head>=0)return true;return pressStart(rayWorld);},
    get pressing(){return press.head>=0;},
    drag,release,get dragging(){return lean.drag;},
    setTilt,setCamera(c){cam=c;},
    /** Recolour the petals (keeps their shading). hex null → original colours. from: the original petal colour (default cfg.petal). */
    setTint(hex,{from=cfg.petal,k=1}={}){const G=sys.glow;if(!hex){G.uTintK.value=0;return;}G.uTint.value.set(hex);G.uTintFrom.value.set(from);G.uTintK.value=k;},
    tick,
  };
}

/** The weekly bouquet: the day's flower dominant (centre and between), each of the week's others as a small cluster around the dome. */
function buildWeeklyHeads(sys,cfg,sp,mixCfgs,capArea,rng,golden){
  const TAU=Math.PI*2,m=mixCfgs.length;
  const all=mixCfgs.map(c=>({cfg:c,sp:speciesFor(c)}));
  const nSingle=capArea*1.45/(Math.PI*(sp.vis/2)**2);
  const mixPer=m<=3?3:2,mainN=Math.max(5,Math.round(nSingle*.62)),n=mainN+m*mixPer;
  // Shrink every head a little so the larger mixed crowd still fits the dome.
  let area=mainN*Math.PI*(sp.vis/2)**2;for(const a of all)area+=mixPer*Math.PI*(a.sp.vis/2)**2;
  const fit=Math.max(.8,Math.min(1.15,Math.sqrt(capArea*1.5/area)));
  const off=rng()*TAU,slots=[];
  for(let k=0;k<n;k++){
    const th=(DOME_MAX+.12)*Math.sqrt((k+.3)/n)+(rng()-.5)*.05,ph=k*GOLDEN+rng()*.2;
    const a=(((ph-off)%TAU)+TAU)%TAU;
    slots.push({k,th,ph,sec:Math.floor(a/TAU*m),who:-1,jit:rng()});
  }
  // Each weekly flower takes the first free outer slots in its own sector (a cluster), the rest is the main flower.
  for(let j=0;j<m;j++){let got=0;
    for(const s of slots){if(got>=mixPer)break;if(s.k>0&&s.th>.3&&s.sec===j&&s.who<0){s.who=j;got++;}}
    for(const s of slots){if(got>=mixPer)break;if(s.k>0&&s.th>.3&&s.who<0&&Math.abs(s.sec-j)<=1){s.who=j;got++;}}}
  for(const s of slots){
    const dir=new THREE.Vector3(Math.sin(s.th)*Math.cos(s.ph),Math.cos(s.th),Math.sin(s.th)*Math.sin(s.ph));
    const main=s.who<0,pick=main?{cfg,sp}:all[s.who],sx=pick.sp,base=sx.vis/sx.diameter*fit;
    const pos=DOME_C.clone().addScaledVector(dir,DOME_R+(s.jit-.5)*.08+(main?0:.04));
    const up=dir.clone().lerp(UP,.28).normalize();
    const sc=base*(.92+rng()*.16)*(s.k===0?1.1:1);
    const h=sys.addHead(pos,up,sc);
    sys.markFlower(h,sx.vis*.5*sc/(sx.vis/sx.diameter),rng,sx);
    if(golden&&s.k===0)sys.goldRoot=h;
    sx.build(sys,pick.cfg,h,rng);
    sys.goldRoot=null;
  }
}

function disposeGroup(g,parent){parent.remove(g);g.traverse(o=>{if(o.isMesh&&!o.userData.keep){o.geometry.dispose();}});}

// ─────────────────────────── dew ───────────────────────────

function buildDew(sys,parent,rng){
  const N=120;
  const mat=addSway(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.02,metalness:0,transparent:true,opacity:.55,clearcoat:1,clearcoatRoughness:0,envMapIntensity:2.6,specularIntensity:1,depthWrite:false}));
  const mesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),mat,N);mesh.frustumCulled=false;mesh.renderOrder=2;mesh.visible=false;mesh.name='dew';parent.add(mesh);
  {const Z0=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<N;i++)mesh.setMatrixAt(i,Z0);}
  const sites=sys.surfaceSites(N,rng).map(s=>({...s,size:.011+rng()*.012,slide:0,speed:0,phase:rng()}));
  const M=new THREE.Matrix4(),P=new THREE.Vector3(),Nn=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),NM=new THREE.Matrix3(),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3();
  let visible=-1,dirty=true;sys.onApply=()=>{dirty=true;};
  function place(wet){
    sites.forEach((d,k)=>{
      d.p.mesh.getMatrixAt(d.i,M);
      const pa=d.p.mesh.geometry.attributes.position,na=d.p.mesh.geometry.attributes.normal;
      P.fromBufferAttribute(pa,d.vi).applyMatrix4(M);
      Nn.fromBufferAttribute(na,d.vi).applyMatrix3(NM.getNormalMatrix(M)).normalize();
      if(Nn.y<0)Nn.negate();                                   // drops sit on the upper face
      P.addScaledVector(Nn,d.size*.45);
      if(d.slide>0)P.y-=d.slide*.12;
      const show=wet>(d.phase*.9)?1:0;const sc=d.size*show*Math.max(0,1-d.slide*.8);
      Q.setFromUnitVectors(Y,Nn);M.compose(P,Q,S.set(sc,sc*.62,sc));
      if(sc===0)M.compose(Z,Q,S.set(0,0,0));
      mesh.setMatrixAt(k,M);
    });
    mesh.instanceMatrix.needsUpdate=true;
  }
  return{
    update(dt,wet){
      let sliding=false;for(const d of sites){if(d.speed>0){d.slide+=d.speed*dt;sliding=true;if(d.slide>1.2){d.slide=0;d.speed=0;}}}
      const vis=wet>.01;mesh.visible=vis;
      if(!vis)return;
      const q=Math.round(wet*40);if(q!==visible||dirty||sliding){visible=q;dirty=false;place(wet);}
    },
    splash(){sites.forEach(d=>{if(rng()<.5){d.slide=0;d.speed=.5+rng()*.6;}});},
  };
}

// ─────────────────────────── vase & stems ───────────────────────────

const VASE_PROFILE=[[0,0],[.34,0],[.4,.04],[.5,.22],[.58,.5],[.56,.82],[.46,1.18],[.38,1.5],[.4,1.66],[.47,1.76]];
function buildVase(){
  const g=new THREE.Group();
  const prof=VASE_PROFILE.map(([r,y])=>new THREE.Vector2(r,y));
  const glass=new THREE.MeshPhysicalMaterial({color:0xf4fbff,roughness:.03,metalness:0,transparent:true,opacity:.2,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:2.4,specularIntensity:1,side:THREE.DoubleSide,depthWrite:false});
  const v=new THREE.Mesh(new THREE.LatheGeometry(prof,72),glass);v.renderOrder=3;g.add(v);
  // Thick glass base and a rim highlight.
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.36,.34,.06,48),glass.clone());base.material.opacity=.35;base.position.y=.03;base.renderOrder=3;g.add(base);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.47,.012,8,72),glass.clone());rim.material.opacity=.45;rim.rotation.x=Math.PI/2;rim.position.y=1.76;g.add(rim);
  // Water inside, up to just under the shoulder, with a bright surface.
  const wprof=VASE_PROFILE.filter(([,y])=>y<=1.05).map(([r,y])=>new THREE.Vector2(Math.max(0,r-.025),Math.max(.06,y)));wprof.push(new THREE.Vector2(.5,1.05));
  const water=new THREE.Mesh(new THREE.LatheGeometry(wprof,64),new THREE.MeshPhysicalMaterial({color:0xbfe6f2,roughness:.05,transparent:true,opacity:.16,envMapIntensity:1.6,depthWrite:false,side:THREE.DoubleSide}));
  water.renderOrder=2;g.add(water);
  const surf=new THREE.Mesh(new THREE.CircleGeometry(.5,48),new THREE.MeshPhysicalMaterial({color:0xe8f8ff,roughness:.02,transparent:true,opacity:.3,clearcoat:1,envMapIntensity:2.5,depthWrite:false}));
  surf.rotation.x=-Math.PI/2;surf.position.y=1.05;surf.renderOrder=2;g.add(surf);
  // Slosh: the surface disc tilts and the top ring of the water body follows it.
  {const P=wprof.length,pa=water.geometry.attributes.position,top=[];for(let i=0;i<pa.count;i++)if(i%P===P-1)top.push(i);
    const Y=new THREE.Vector3(0,1,0),N=new THREE.Vector3(),Q=new THREE.Quaternion(),Q0=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
    g.userData.water={setSlope(sx,sz){
      // sx, sz: how far the surface normal leans along x and z (radians, small).
      N.set(sx,1,sz).normalize();Q.setFromUnitVectors(Y,N);surf.quaternion.copy(Q).multiply(Q0);
      surf.scale.setScalar(1-Math.min(.12,(Math.abs(sx)+Math.abs(sz))*.35));
      for(const i of top)pa.setY(i,1.05-(sx*pa.getX(i)+sz*pa.getZ(i)));pa.needsUpdate=true;}};}
  // A thin satin band around the neck, where the tag hangs.
  const band=new THREE.Mesh(new THREE.TorusGeometry(.395,.018,8,64),new THREE.MeshPhysicalMaterial({color:0xe8b8c6,roughness:.35,sheen:.6}));band.rotation.x=Math.PI/2;band.position.y=1.5;g.add(band);
  g.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});v.castShadow=false;
  return g;
}

function buildStems(heads){
  const geos=[];
  heads.forEach((h,i)=>{
    const d=new THREE.Vector3(h.pos.x,0,h.pos.z);const L=d.length()||1;d.multiplyScalar(1/L);
    const end=h.pos.clone().addScaledVector(h.up,-.12);
    const pts=[new THREE.Vector3(d.x*.08,.07,d.z*.08),new THREE.Vector3(d.x*.18,.8,d.z*.18),new THREE.Vector3(d.x*.3,1.62,d.z*.3),
      new THREE.Vector3(d.x*(.3+L*.25),1.95,d.z*(.3+L*.25)),end];
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),18,.016+(i%3)*.003,5));
  });
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const d=new THREE.Vector3(Math.cos(a),0,Math.sin(a));
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(d.x*.1,.07,d.z*.1),new THREE.Vector3(d.x*.2,.9,d.z*.2),new THREE.Vector3(d.x*.32,1.62,d.z*.32),new THREE.Vector3(d.x*.7,2.1,d.z*.7)]),14,.013,5));}
  const g=mergeGeometries(geos);geos.forEach(x=>x.dispose());
  const m=new THREE.Mesh(g,addSway(new THREE.MeshStandardMaterial({color:0x5d8a48,roughness:.6})));m.castShadow=true;return m;
}

// ─────────────────────────── gift tag ───────────────────────────

function buildTag(note){
  const c=document.createElement('canvas');c.width=256;c.height=384;const x=c.getContext('2d');
  x.fillStyle='#d9b98f';x.beginPath();x.moveTo(40,0);x.lineTo(216,0);x.lineTo(256,40);x.lineTo(256,384);x.lineTo(0,384);x.lineTo(0,40);x.closePath();x.fill();
  for(let i=0;i<1600;i++){x.fillStyle=`rgba(${Math.random()<.5?'120,90,60':'255,240,220'},${Math.random()*.08})`;x.fillRect(Math.random()*256,Math.random()*384,2,2);}
  x.strokeStyle='rgba(120,80,50,.35)';x.setLineDash([6,6]);x.lineWidth=2;x.strokeRect(14,24,228,346);
  x.fillStyle='#fff3e4';x.beginPath();x.arc(128,46,15,0,Math.PI*2);x.fill();
  x.fillStyle='#7a4a32';x.textAlign='center';x.direction='rtl';
  x.font='600 44px "Vazirmatn", "Tahoma", sans-serif';x.fillText(note?.title||'برای نسا',128,170);
  x.font='72px serif';x.fillText('♡',128,270);
  x.font='500 26px "Vazirmatn", "Tahoma", sans-serif';x.fillStyle='rgba(122,74,50,.8)';x.fillText(note?.sub||'بازم کن',128,340);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const g=new THREE.Group();g.name='note-tag';
  const card=new THREE.Mesh(new THREE.PlaneGeometry(.19,.285),new THREE.MeshStandardMaterial({map:t,roughness:.85,side:THREE.DoubleSide}));
  card.position.y=-.2;card.castShadow=true;g.add(card);card.userData.tag=true;
  const str=new THREE.Mesh(new THREE.CylinderGeometry(.003,.003,.08,4),new THREE.MeshStandardMaterial({color:0xb28763,roughness:.9}));str.position.y=-.04;g.add(str);
  g.userData.card=card;return g;
}
function placeTag(tag,vase){
  if(vase){tag.position.set(-.18,1.49,.36);tag.rotation.set(-.12,-.45,.06);}
  else{const r=wrapRadius(.75)+.04;tag.position.set(-.17,.72,r+.01);tag.rotation.set(-.1,-.35,.1);}
}

// ─────────────────────────── Yalda: pomegranates tucked into the bouquet ───────────────────────────

function pomegranatePicks(rng){
  const g=new THREE.Group();
  const skin=new THREE.MeshPhysicalMaterial({color:0xa3122a,roughness:.32,clearcoat:.8,clearcoatRoughness:.2,sheen:.3,sheenColor:new THREE.Color(0xff6a6a)});
  const crown=new THREE.MeshStandardMaterial({color:0x6e1a1a,roughness:.6});
  const berry=new THREE.MeshPhysicalMaterial({color:0xd01c2c,roughness:.15,clearcoat:1});
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2+rng()*.4,th=.55+rng()*.35;
    const dir=new THREE.Vector3(Math.sin(th)*Math.cos(a),Math.cos(th),Math.sin(th)*Math.sin(a));
    const p=new THREE.Group();p.position.copy(DOME_C).addScaledVector(dir,DOME_R+.05);p.quaternion.setFromUnitVectors(UP,dir);
    const body=new THREE.Mesh(new THREE.SphereGeometry(.13,28,20),skin);body.scale.set(1,.92,1);body.castShadow=true;p.add(body);
    for(let k=0;k<6;k++){const c=new THREE.Mesh(new THREE.ConeGeometry(.018,.06,5),crown);const b=k/6*Math.PI*2;c.position.set(Math.cos(b)*.03,.135,Math.sin(b)*.03);c.rotation.set(Math.sin(b)*.5,0,-Math.cos(b)*.5);p.add(c);}
    g.add(p);}
  // Clusters of red berries (hypericum) between the flowers.
  const bg=new THREE.SphereGeometry(.028,12,10);
  const inst=new THREE.InstancedMesh(bg,berry,60);const M=new THREE.Matrix4();
  for(let i=0;i<60;i++){const a=rng()*Math.PI*2,th=DOME_MAX*Math.sqrt(rng());const dir=new THREE.Vector3(Math.sin(th)*Math.cos(a),Math.cos(th),Math.sin(th)*Math.sin(a));
    M.makeTranslation(DOME_C.x+dir.x*(DOME_R+.02),DOME_C.y+dir.y*(DOME_R+.02),DOME_C.z+dir.z*(DOME_R+.02));inst.setMatrixAt(i,M);}
  inst.castShadow=true;g.add(inst);
  return g;
}

/** A single open flower at the origin, pointing up (used for the pressed-flower album and the finale). */
export function buildSingle(cfg,{scale=1,seed=5,open=1}={}){
  const rng=seeded(seed);const sys=new FlowerSystem();const sp=speciesFor(cfg);
  const h=sys.addHead(new THREE.Vector3(0,0,0),new THREE.Vector3(0,1,0),scale*sp.vis/sp.diameter,0);
  sys.markFlower(h,sp.vis*.5,rng,sp);
  sp.build(sys,cfg,h,rng);
  const g=new THREE.Group();sys.build(g);sys.setOpen(open);sys.tick(0);
  return{group:g,system:sys,vis:sp.vis*scale};
}

// ─────────────────────────── paper wrap ───────────────────────────

function wrapRadius(y){return y<.75?.31+(.75-y)*.07:.31+.98*Math.pow((y-.75)/1.5,1.3);}

function paperSheet(center,span,top,color,mat,offset,rng){
  const rows=22,cols=16,pos=[],uv=[],idx=[];
  const s1=rng()*6.28,s2=rng()*6.28,pleats=2+Math.floor(rng()*2);
  for(let j=0;j<=rows;j++){
    const t=j/rows;
    for(let i=0;i<=cols;i++){
      const u=i/cols;
      const yTop=top+.13*Math.sin(u*Math.PI)-.05;
      const y=.03+(yTop-.03)*t;
      const gather=.42+.58*Math.min(1,Math.max(0,(y-.75)/1.1));
      const a=center+(u-.5)*span*(y<.75?.75:gather);
      let r=wrapRadius(y)+offset;
      r+=Math.sin(t*Math.PI)*.04*(y>.75?1:0);
      r+=.035*Math.sin(u*Math.PI*pleats*2+s1)*Math.max(0,(y-.8))*.6;      // soft pleats
      r+=.012*Math.sin(u*23+t*17+s2)*t;                                        // crinkle
      if(t>.92)r+=(t-.92)*.9;                                                  // the top edge turns outward
      pos.push(Math.sin(a)*r,y,Math.cos(a)*r);uv.push(u*span*1.2,y*.8);
    }
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=mat.clone();m.color.set(color);
  const mesh=new THREE.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}

let laceTex=null;
function laceTexture(){
  if(laceTex)return laceTex;
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,256,256);x.fillStyle='#000';
  // A net of small holes with flower rosettes.
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){const cx=i*16+(j%2)*8,cy=j*16;x.beginPath();x.arc(cx,cy,4.2,0,Math.PI*2);x.fill();}
  for(const [cx,cy] of [[64,64],[192,64],[128,160],[0,160],[256,160],[64,256],[192,256],[64,0],[192,0]]){
    x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,30,0,Math.PI*2);x.fill();x.fillStyle='#000';
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2;x.beginPath();x.ellipse(cx+Math.cos(a)*17,cy+Math.sin(a)*17,6,3.5,a,0,Math.PI*2);x.fill();}
    x.beginPath();x.arc(cx,cy,5,0,Math.PI*2);x.fill();}
  laceTex=new THREE.CanvasTexture(c);laceTex.wrapS=laceTex.wrapT=THREE.RepeatWrapping;laceTex.repeat.set(1.4,1.4);return laceTex;
}
function buildWrap(pal,rng){
  const g=new THREE.Group();const tex=paperTextures();
  let paper=new THREE.MeshStandardMaterial({map:tex.map,bumpMap:tex.bump,bumpScale:1.2,roughness:.9,metalness:0,side:THREE.DoubleSide});
  if(pal.kind==='velvet')paper=new THREE.MeshPhysicalMaterial({map:tex.map,bumpMap:tex.bump,bumpScale:.4,roughness:.85,metalness:0,sheen:1,sheenRoughness:.35,sheenColor:new THREE.Color(pal.outer).lerp(new THREE.Color(0xffd6dc),.55),side:THREE.DoubleSide});
  if(pal.kind==='lace')paper=new THREE.MeshPhysicalMaterial({map:tex.map,alphaMap:laceTexture(),alphaTest:.45,roughness:.7,metalness:0,sheen:.8,sheenColor:new THREE.Color(0xffffff),side:THREE.DoubleSide});
  const sheer=new THREE.MeshPhysicalMaterial({map:tex.map,roughness:.55,metalness:0,transmission:0,transparent:true,opacity:.5,side:THREE.DoubleSide,sheen:.6,sheenColor:new THREE.Color(0xffffff),depthWrite:false});
  // Inner sheer layer, a tinted middle layer and the outer wrap, staggered so their edges show.
  for(let i=0;i<6;i++)g.add(paperSheet(i/6*Math.PI*2+.3,1.25,2.22+rng()*.08,pal.sheer,sheer,-.05,rng));
  for(let i=0;i<5;i++)g.add(paperSheet(i/5*Math.PI*2+.75,1.7,2.08+rng()*.08,pal.middle,paper,-.022,rng));
  for(let i=0;i<5;i++)g.add(paperSheet(i/5*Math.PI*2+Math.PI/5,1.85,1.9+rng()*.1,pal.outer,paper,.02+i*.004,rng));
  const cap=new THREE.Mesh(new THREE.CircleGeometry(.36,32),paper.clone());cap.material.color.set(pal.outer);cap.rotation.x=Math.PI/2;cap.position.y=.03;g.add(cap);
  return g;
}

// ─────────────────────────── satin bow ───────────────────────────

function buildBow(pal){
  const g=new THREE.Group();
  const satin=satinTexture();
  const mat=new THREE.MeshPhysicalMaterial({color:pal.ribbon,map:satin,roughness:.3,metalness:0,anisotropy:.85,clearcoat:.35,clearcoatRoughness:.35,sheen:.6,sheenRoughness:.35,sheenColor:new THREE.Color(pal.ribbon).lerp(new THREE.Color(0xffffff),.5),side:THREE.DoubleSide});
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  // Band around the gathered neck.
  const bandY=.75,bandR=wrapRadius(bandY)+.035;const pts=[];
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;pts.push(V(Math.sin(a)*bandR,bandY,Math.cos(a)*bandR));}
  g.add(new THREE.Mesh(ribbonGeometry(pts,{closed:true,width:()=>.15,widthDir:()=>V(0,1,0),samples:96,dome:.004}),mat));
  const bow=new THREE.Group();bow.position.set(0,bandY,bandR+.02);g.add(bow);
  // Two loops: the strip leaves the knot, sweeps out and back, and returns behind itself.
  for(const s of[-1,1]){
    const loop=[V(s*.03,0,.05),V(s*.16,.04,.13),V(s*.34,.09,.13),V(s*.47,.08,.04),V(s*.46,.03,-.07),V(s*.3,-.01,-.08),V(s*.12,-.01,-.02),V(s*.03,0,.02)];
    const geo=ribbonGeometry(loop,{width:t=>.12+.11*Math.sin(t*Math.PI),widthDir:t=>V(-s*.18*Math.sin(t*Math.PI),1,.15).normalize(),samples:72,dome:.018});
    const m=new THREE.Mesh(geo,mat);m.rotation.z=s*.32;m.castShadow=true;bow.add(m);
    // Tail hanging down with a dovetail cut.
    const tail=[V(s*.02,-.02,.07),V(s*.09,-.16,.1),V(s*.15,-.33,.09),V(s*.17,-.5,.11),V(s*.23,-.64,.12)];
    const tg=ribbonGeometry(tail,{width:()=>.13,widthDir:t=>V(1,0,s*.5*t).normalize(),samples:40,dome:.01,notch:.07});
    const tm=new THREE.Mesh(tg,mat);tm.castShadow=true;bow.add(tm);
  }
  // The knot: a short band wrapped around the centre.
  const knot=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2;knot.push(V(Math.sin(a)*.055,0,Math.cos(a)*.035+.06));}
  bow.add(new THREE.Mesh(ribbonGeometry(knot,{closed:true,width:()=>.13,widthDir:()=>V(0,1,0),samples:40,dome:.01}),mat));
  return g;
}
