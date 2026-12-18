// Nesa: a little vinyl-figure gardener with a jointed body, real hair locks,
// blinking glossy eyes, a watering can and a wooden step stool to reach the flowers.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {petalGeometry} from './geometry.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp01=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp01(t);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;

function mesh(geo,mat,parent,pos=[0,0,0],scale=null,rot=null){
  const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);if(rot)m.rotation.set(...rot);
  m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
const sphere=(r=1,w=32,h=20)=>new THREE.SphereGeometry(r,w,h);
function capsuleBetween(parent,mat,a,b,r){
  const A=V(...a),B=V(...b),d=B.clone().sub(A);
  const m=mesh(new THREE.CapsuleGeometry(r,Math.max(.001,d.length()),6,14),mat,parent,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);
  m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;
}

function materials(){
  const P=o=>new THREE.MeshPhysicalMaterial(o);
  return{
    skin:P({color:0xf7d3c1,roughness:.55,sheen:.6,sheenColor:new THREE.Color(0xffc6b4),sheenRoughness:.6,clearcoat:.12,clearcoatRoughness:.6}),
    hair:P({vertexColors:true,color:0x4a2e33,roughness:.38,clearcoat:.45,clearcoatRoughness:.3,sheen:.5,sheenColor:new THREE.Color(0x8a5a5a),side:THREE.DoubleSide}),
    hairCap:P({color:0x2e1d20,roughness:.4,clearcoat:.4,clearcoatRoughness:.3}),
    dress:P({color:0xe79ab6,roughness:.62,sheen:1,sheenColor:new THREE.Color(0xffd6e4),sheenRoughness:.45,side:THREE.DoubleSide}),
    dressDark:P({color:0xc76f92,roughness:.6,sheen:.8,sheenColor:new THREE.Color(0xffc0d4)}),
    white:P({color:0xfff8f4,roughness:.55,sheen:.6,sheenColor:new THREE.Color(0xffffff),side:THREE.DoubleSide}),
    shoe:P({color:0x5a2f3f,roughness:.3,clearcoat:.8,clearcoatRoughness:.15}),
    sock:P({color:0xfff6f2,roughness:.8}),
    eye:P({color:0x2a1719,roughness:.08,clearcoat:1,clearcoatRoughness:.03}),
    iris:P({color:0x6b3d2e,roughness:.1,clearcoat:1}),
    shine:new THREE.MeshBasicMaterial({color:0xffffff}),
    line:new THREE.MeshStandardMaterial({color:0x3a2326,roughness:.6}),
    mouth:P({color:0xb4586b,roughness:.4}),
    blush:new THREE.MeshBasicMaterial({color:0xff8fa6,transparent:true,opacity:.45,depthWrite:false}),
    enamel:P({color:0x9fcfc0,roughness:.25,metalness:.1,clearcoat:.9,clearcoatRoughness:.12}),
    brass:P({color:0xd6b07a,roughness:.28,metalness:.85}),
    wood:P({color:0xd9b48a,roughness:.7,clearcoat:.2}),
    woodTop:P({color:0xf3c9d3,roughness:.6}),
    water:new THREE.MeshPhysicalMaterial({color:0xc9f2ff,roughness:.05,transmission:0,transparent:true,opacity:.9,emissive:0x3aa7d8,emissiveIntensity:.6}),
  };
}

function hairLock(len,width,curl,cup=.7){
  return petalGeometry({length:len,width,baseP:.35,tipP:.75,cup,curl,curlP:1.6,wobble:.02,base:'#a8a8a8',mid:'#c4c4c4',tip:'#ffffff',segU:6,segV:12,seed:Math.floor(len*100+width*1000)});
}

function buildNesa(M){
  const root=new THREE.Group();
  const body=new THREE.Group();root.add(body);

  // Legs: hip → knee → ankle, with white socks and glossy Mary-Janes.
  const legs=[];
  for(const s of[-1,1]){
    const hip=new THREE.Group();hip.position.set(s*.075,.4,0);body.add(hip);
    capsuleBetween(hip,M.skin,[0,0,0],[0,-.16,0],.052);
    const knee=new THREE.Group();knee.position.set(0,-.17,0);hip.add(knee);
    capsuleBetween(knee,M.sock,[0,0,0],[0,-.15,0],.05);
    const shoe=mesh(sphere(1),M.shoe,knee,[0,-.19,.03],[.065,.045,.1]);
    mesh(new THREE.TorusGeometry(.04,.008,6,16,Math.PI),M.shoe,knee,[0,-.165,.02],null,[0,Math.PI/2,0]);
    legs.push({hip,knee,shoe});
  }

  // Dress: a lathe with a flared, softly ruffled skirt.
  const prof=[];const pts=[[.0,.86],[.1,.85],[.13,.8],[.145,.72],[.13,.64],[.15,.58],[.22,.48],[.29,.38],[.32,.33]];
  pts.forEach(([r,y])=>prof.push(new THREE.Vector2(r,y)));
  const dressGeo=new THREE.LatheGeometry(prof,64);
  { const p=dressGeo.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i);const a=Math.atan2(x,z);const k=clamp01((.6-y)/.27);const f=1+.07*k*Math.sin(a*9);p.setX(i,x*f);p.setZ(i,z*f);}
    dressGeo.computeVertexNormals();}
  mesh(dressGeo,M.dress,body);
  mesh(new THREE.TorusGeometry(.322,.014,8,90),M.white,body,[0,.335,0],null,[Math.PI/2,0,0]);
  mesh(new THREE.TorusGeometry(.142,.016,8,40),M.dressDark,body,[0,.635,0],null,[Math.PI/2,0,0]);
  // Little bow on the waist ribbon.
  for(const s of[-1,1])mesh(sphere(1,16,10),M.dressDark,body,[s*.04,.64,.14],[.04,.025,.015],[0,0,s*.4]);
  mesh(sphere(1,12,8),M.dressDark,body,[0,.64,.148],[.016,.016,.012]);
  // Peter Pan collar.
  const collarGeo=petalGeometry({length:.09,width:.11,baseP:.4,tipP:.35,cup:-.2,curl:1.2,base:'#ffffff',segU:6,segV:6});
  for(const s of[-1,1]){const c=new THREE.Mesh(collarGeo,M.white);c.position.set(s*.035,.86,.06);c.rotation.set(-.2,s*.7,s*-1.9);c.castShadow=true;body.add(c);}

  // Arms: shoulder (puff sleeve) → elbow → hand.
  const arms=[];
  for(const s of[-1,1]){
    const sh=new THREE.Group();sh.position.set(s*.15,.8,0);body.add(sh);
    mesh(sphere(1,20,14),M.dress,sh,[s*.01,-.015,0],[.075,.07,.07]);
    capsuleBetween(sh,M.skin,[0,-.03,0],[0,-.15,0],.036);
    const el=new THREE.Group();el.position.set(0,-.16,0);sh.add(el);
    capsuleBetween(el,M.skin,[0,0,0],[0,-.12,0],.033);
    const hand=new THREE.Group();hand.position.set(0,-.15,0);el.add(hand);
    mesh(sphere(1,16,12),M.skin,hand,[0,0,0],[.045,.05,.04]);
    arms.push({sh,el,hand,s});
  }

  // Head.
  const neck=new THREE.Group();neck.position.set(0,.86,0);body.add(neck);
  capsuleBetween(neck,M.skin,[0,-.02,0],[0,.05,0],.04);
  const head=new THREE.Group();head.position.set(0,.035,0);neck.add(head);
  const C=V(0,.24,0);
  mesh(sphere(1,48,32),M.skin,head,[0,.24,0],[.27,.255,.25]);
  for(const s of[-1,1])mesh(sphere(1,16,12),M.skin,head,[s*.262,.22,0],[.035,.05,.03]);
  // Eyes with iris, two highlights and lashes; blinking scales the eye group.
  const eyes=[];
  for(const s of[-1,1]){
    const e=new THREE.Group();e.position.set(s*.095,.215,.222);e.rotation.y=s*.28;head.add(e);
    mesh(sphere(1,24,16),M.eye,e,[0,0,0],[.042,.056,.02]);
    mesh(sphere(1,20,12),M.iris,e,[0,-.012,.008],[.03,.034,.014]);
    mesh(sphere(1,12,8),M.shine,e,[-s*.012,.02,.019],[.014,.016,.006]);
    mesh(sphere(1,10,8),M.shine,e,[s*.014,-.022,.018],[.007,.007,.004]);
    const lash=mesh(new THREE.TorusGeometry(.046,.006,6,20,Math.PI*.8),M.line,e,[0,.004,.006],[1,1.05,1],[0,0,Math.PI*.1]);
    mesh(new THREE.CapsuleGeometry(.004,.02,3,6),M.line,e,[s*.045,.04,.004],null,[0,0,-s*.9]);
    eyes.push(e);
  }
  for(const s of[-1,1])capsuleBetween(head,M.hairCap,[s*.06,.31,.235],[s*.13,.3,.215],.007);
  const blushes=[];for(const s of[-1,1]){const b=mesh(new THREE.CircleGeometry(1,24),M.blush,head,[s*.16,.15,.205],[.045,.028,1],[0,s*.55,0]);b.castShadow=false;blushes.push(b);}
  mesh(sphere(1,12,8),M.skin,head,[0,.165,.25],[.014,.011,.01]);
  const smile=mesh(new THREE.TorusGeometry(.028,.0042,6,20,Math.PI),M.mouth,head,[0,.118,.236],null,[0,0,Math.PI]);
  const mouthOpen=mesh(sphere(1,16,10),M.mouth,head,[0,.112,.236],[.026,.02,.01]);mouthOpen.visible=false;

  // Hair: a glossy cap, curved bangs, face-framing locks and long back hair.
  const capGeo=new THREE.SphereGeometry(.28,48,24,0,Math.PI*2,0,Math.PI*.58);
  const cap=mesh(capGeo,M.hairCap,head,[0,.255,-.012],[1,1.02,1.02],[-.42,0,0]);
  const hairLocks=[];
  const bang=hairLock(.17,.1,-.9,.9);
  for(let i=0;i<7;i++){const u=(i/6-.5);const m=new THREE.Mesh(bang,M.hair);
    const a=u*1.9;m.position.set(Math.sin(a)*.2,.43-Math.abs(u)*.07,Math.cos(a)*.2+.02);
    m.rotation.set(Math.PI-.35,a+Math.PI,(u)*.4);m.castShadow=true;head.add(m);}
  const side=hairLock(.36,.1,-.35,.8);
  for(const s of[-1,1]){const m=new THREE.Mesh(side,M.hair);m.position.set(s*.255,.36,.07);m.rotation.set(Math.PI-.08,s*-1.25,s*.1);m.castShadow=true;head.add(m);hairLocks.push({m,base:m.rotation.clone(),k:.5});}
  const back=hairLock(.52,.15,.35,.6);
  for(let i=0;i<9;i++){const a=Math.PI+(i/8-.5)*2.5;const m=new THREE.Mesh(back,M.hair);
    m.position.set(Math.sin(a)*.23,.38,Math.cos(a)*.23);m.rotation.set(Math.PI-.15,a+Math.PI,0);m.castShadow=true;head.add(m);hairLocks.push({m,base:m.rotation.clone(),k:1});}
  // Flower hair clip: a tiny five-petal bloom.
  const clip=new THREE.Group();clip.position.set(-.2,.42,.12);clip.rotation.set(.3,-.6,.3);head.add(clip);
  const cp=petalGeometry({length:.05,width:.045,baseP:.4,tipP:.35,cup:.3,base:'#f39bb7',mid:'#ffc2d4',tip:'#ffe3ec',segU:4,segV:5});
  const cpm=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.5,sheen:.6,side:THREE.DoubleSide});
  for(let i=0;i<5;i++){const p=new THREE.Mesh(cp,cpm);p.rotation.set(1.3,i/5*Math.PI*2,0,'YXZ');clip.add(p);}
  mesh(sphere(.015,10,8),new THREE.MeshStandardMaterial({color:0xf6cf5a,roughness:.5}),clip,[0,.005,0]);

  root.scale.setScalar(.88);
  return{root,body,legs,arms,neck,head,eyes,smile,mouthOpen,hairLocks,clip,blushes};
}

function buildCan(M){
  const g=new THREE.Group();
  const prof=[[0,0],[.13,0],[.15,.02],[.155,.2],[.14,.24],[.07,.255],[.07,.27],[.08,.275]].map(([x,y])=>new THREE.Vector2(x,y));
  mesh(new THREE.LatheGeometry(prof,40),M.enamel,g);
  mesh(new THREE.TorusGeometry(.152,.008,6,40),M.brass,g,[0,.1,0],null,[Math.PI/2,0,0]);
  const spoutCurve=new THREE.CatmullRomCurve3([V(0,.05,.12),V(0,.13,.26),V(0,.24,.38),V(0,.31,.44)]);
  mesh(new THREE.TubeGeometry(spoutCurve,24,.02,10),M.enamel,g);
  const rose=new THREE.Group();rose.position.set(0,.32,.455);rose.lookAt(V(0,.45,.58));g.add(rose);
  mesh(new THREE.ConeGeometry(.045,.06,18,1,true),M.brass,rose,[0,0,.0],null,[Math.PI/2,0,0]);
  mesh(new THREE.CircleGeometry(.045,18),M.brass,rose,[0,0,.03]);
  mesh(new THREE.TorusGeometry(.12,.016,8,24,Math.PI),M.enamel,g,[0,.27,-.02],null,[0,Math.PI/2,0]);
  const tip=new THREE.Object3D();tip.position.set(0,.33,.49);g.add(tip);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return{group:g,tip};
}

function buildStool(M,dirU){
  const g=new THREE.Group();
  const steps=[];
  [[1.82,.42],[1.62,.84],[1.42,1.26]].forEach(([r,h],i)=>{
    const box=mesh(new RoundedBoxGeometry(.5,h,.24,3,.025),M.wood,g,[0,h/2,-(r)]);
    mesh(new RoundedBoxGeometry(.5,.025,.24,2,.01),M.woodTop,g,[0,h+.01,-(r)]);
    steps.push({r,h});
  });
  g.rotation.y=Math.atan2(-dirU.x,-dirU.z);
  return{group:g,steps};
}

function spriteTexture(draw,size=64){
  const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const heartTexture=()=>spriteTexture(x=>{x.fillStyle='#ff8fb0';x.beginPath();x.moveTo(32,54);x.bezierCurveTo(4,34,10,8,32,20);x.bezierCurveTo(54,8,60,34,32,54);x.fill();});
const zTexture=()=>spriteTexture(x=>{x.fillStyle='#e9e4ff';x.font='bold 46px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='rgba(160,140,255,.8)';x.shadowBlur=8;x.fillText('z',32,34);});

// ─────────────────────────── outfits ───────────────────────────

function knitTexture(a,b){
  return spriteTexture((x,S)=>{x.fillStyle=a;x.fillRect(0,0,S,S);x.fillStyle=b;for(let i=0;i<S;i+=16)x.fillRect(0,i,S,7);
    x.strokeStyle='rgba(0,0,0,.12)';x.lineWidth=1.5;for(let i=0;i<S;i+=6){x.beginPath();x.moveTo(i,0);x.lineTo(i+3,S);x.stroke();}},128);
}
function buildScarf(colors){
  const g=new THREE.Group();
  const tex=knitTexture(colors[0],colors[1]);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(4,1);
  const m=new THREE.MeshPhysicalMaterial({map:tex,roughness:.9,sheen:1,sheenRoughness:.8,sheenColor:new THREE.Color(colors[1])});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.11,.042,12,32),m);ring.rotation.x=Math.PI/2;ring.position.y=.85;ring.scale.set(1,1.1,.8);g.add(ring);
  const tail=new THREE.Mesh(new RoundedBoxGeometry(.075,.24,.03,2,.012),m);tail.position.set(.07,.72,.12);tail.rotation.set(.15,0,.12);g.add(tail);
  for(let i=0;i<5;i++){const f=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.035,4),m);f.position.set(.045+i*.013,.585,.135);g.add(f);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}
function buildBeanie(color){
  const g=new THREE.Group();const m=new THREE.MeshPhysicalMaterial({map:knitTexture(color,'#ffffff'),roughness:.95,sheen:1,sheenColor:new THREE.Color(0xffffff)});
  m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;m.map.repeat.set(6,2);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.29,40,20,0,Math.PI*2,0,Math.PI*.42),m);dome.position.y=.29;g.add(dome);
  const band=new THREE.Mesh(new THREE.TorusGeometry(.268,.035,10,48),new THREE.MeshPhysicalMaterial({color:0xfaf5f0,roughness:.95,sheen:1}));band.rotation.x=Math.PI/2;band.position.y=.37;g.add(band);
  const pom=new THREE.Mesh(new THREE.IcosahedronGeometry(.075,2),new THREE.MeshPhysicalMaterial({color:0xfffaf6,roughness:1,sheen:1,sheenRoughness:1}));pom.position.y=.6;g.add(pom);
  g.rotation.x=-.25;g.position.set(0,.0,-.02);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}
function buildUmbrella(){
  const g=new THREE.Group();
  const c=document.createElement('canvas');c.width=256;c.height=32;const x=c.getContext('2d');
  for(let i=0;i<8;i++){x.fillStyle=i%2?'#ffd6e2':'#f48fb1';x.fillRect(i*32,0,32,32);}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const prof=[];for(let i=0;i<=12;i++){const t=i/12;prof.push(new THREE.Vector2(Math.sin(t*Math.PI/2)*.5,.62+Math.cos(t*Math.PI/2)*.2));}
  const canopy=new THREE.LatheGeometry(prof,64);
  const p=canopy.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i),Y=p.getY(i);const a=Math.atan2(X,Z);const r=Math.hypot(X,Z);const k=r/.5;p.setY(i,Y-Math.pow(Math.abs(Math.cos(a*4)),.5)*.0+(1-Math.abs(Math.cos(a*4)))*.035*k*k);}
  canopy.computeVertexNormals();
  g.add(new THREE.Mesh(canopy,new THREE.MeshPhysicalMaterial({map:tex,roughness:.35,clearcoat:.8,clearcoatRoughness:.2,side:THREE.DoubleSide})));
  const metal=new THREE.MeshStandardMaterial({color:0xd8c2a0,metalness:.8,roughness:.3});
  const stick=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.84,8),metal);stick.position.y=.4;g.add(stick);
  const tip=new THREE.Mesh(new THREE.SphereGeometry(.018,10,8),metal);tip.position.y=.84;g.add(tip);
  const hook=new THREE.Mesh(new THREE.TorusGeometry(.035,.011,8,20,Math.PI),new THREE.MeshPhysicalMaterial({color:0x9a5b3c,roughness:.4,clearcoat:.6}));hook.position.set(.035,0,0);hook.rotation.z=Math.PI;g.add(hook);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}
function buildCrown(){
  const g=new THREE.Group();
  const cols=['#ffd1dc','#fff4c2','#d9f2d0','#e3d4ff','#ffe0c7'];
  const geo=petalGeometry({length:.045,width:.04,baseP:.4,tipP:.35,cup:.3,base:'#ffffff',segU:3,segV:4});
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;const f=new THREE.Group();f.position.set(Math.sin(a)*.265,.36,Math.cos(a)*.25);f.lookAt(Math.sin(a)*2,.9,Math.cos(a)*2);
    const m=new THREE.MeshPhysicalMaterial({color:cols[i%5],roughness:.5,sheen:.6,side:THREE.DoubleSide});
    for(let k=0;k<5;k++){const p=new THREE.Mesh(geo,m);p.rotation.set(1.3,k/5*Math.PI*2,0,'YXZ');f.add(p);}
    const c=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),new THREE.MeshStandardMaterial({color:0xf6cf5a}));f.add(c);g.add(f);}
  g.rotation.x=-.3;return g;
}
function buildPomClip(){
  const g=new THREE.Group();
  const m=new THREE.Mesh(new THREE.SphereGeometry(.035,16,12),new THREE.MeshPhysicalMaterial({color:0xb3122e,roughness:.3,clearcoat:.9}));g.add(m);
  for(let k=0;k<5;k++){const c=new THREE.Mesh(new THREE.ConeGeometry(.006,.018,4),new THREE.MeshStandardMaterial({color:0x6e1a1a}));const b=k/5*Math.PI*2;c.position.set(Math.cos(b)*.008,.038,Math.sin(b)*.008);g.add(c);}
  return g;
}

export const LOOKS={
  hair:{dark:['#4a2e33','قهوه‌ای تیره'],black:['#231a1c','مشکی'],chestnut:['#7a4530','بلوطی'],caramel:['#b9773f','کاراملی'],auburn:['#94352a','شرابی'],rose:['#e39ab0','صورتی']},
  dress:{pink:['#e79ab6','صورتی'],lilac:['#b9a0dc','یاسی'],mint:['#9fd6bf','نعنایی'],sky:['#9cc4ee','آسمونی'],cream:['#f1e3cf','کرم'],red:['#c8324a','قرمز']},
};

// ─────────────────────────── controller ───────────────────────────

export function createNesa(scene,controls,camera){
  const M=materials();
  const n=buildNesa(M);scene.add(n.root);
  const can=buildCan(M);scene.add(can.group);

  // Layout around the front-right of the bouquet.
  const U=V(.93,0,.37).normalize();                       // direction of the stool from the bouquet
  const rot=(v,a)=>V(v.x*Math.cos(a)+v.z*Math.sin(a),0,-v.x*Math.sin(a)+v.z*Math.cos(a));
  const HOME=rot(U,-.68).multiplyScalar(1.92);
  const CAN_HOME=rot(U,-.5).multiplyScalar(2.2);
  const APPROACH=U.clone().multiplyScalar(2.05);
  const SEAT=U.clone().multiplyScalar(1.86);
  const stool=buildStool(M,U);scene.add(stool.group);
  const stepPos=stool.steps.map(s=>({p:U.clone().multiplyScalar(s.r),h:s.h}));
  const faceTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
  const FACE_BOUQUET=faceTo(U,V(0,0,0)),FACE_OUT=faceTo(V(0,0,0),U);

  // Water drops.
  const DROPS=110;
  const dropMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,8,6),M.water,DROPS);dropMesh.frustumCulled=false;scene.add(dropMesh);
  const drops=Array.from({length:DROPS},()=>({p:V(0,-9,0),v:V(),life:0,alive:false}));
  const dm=new THREE.Matrix4(),dq=new THREE.Quaternion(),ds=V(1,1,1),HIDE=V(0,-9,0),UPV=V(0,1,0);
  // Hearts and sleepy z's.
  const heartMat=new THREE.SpriteMaterial({map:heartTexture(),transparent:true,depthWrite:false});
  const hearts=Array.from({length:9},()=>{const s=new THREE.Sprite(heartMat.clone());s.visible=false;s.scale.setScalar(.14);scene.add(s);return{s,t:0,x:0,z:0};});
  const zMat=new THREE.SpriteMaterial({map:zTexture(),transparent:true,depthWrite:false});
  const zs=Array.from({length:3},(_,i)=>{const s=new THREE.Sprite(zMat.clone());s.visible=false;scene.add(s);return{s,t:i*1.1};});

  // Outfit pieces (built on demand).
  const outfit={scarf:null,beanie:null,umbrella:null,crown:null,pom:null};
  let look={hair:'dark',dress:'pink'},wear={scarf:false,beanie:false,umbrella:false,crown:false,yalda:false,boots:false};

  let action=null,blinkAt=1.5,blinkT=0;
  const S={pos:HOME.clone(),y:0,face:faceTo(HOME,V(0,0,0))-.5,walk:0,crouch:0,armsUp:0,pour:0,happy:0,hold:0,
    sit:0,sleep:0,wave:0,stretch:0,lean:0,shy:0,hop:0,chest:0,yawn:0,lookSweep:0,eyesShut:0};
  let night=0,idle=null,idleAt=6,react=null,sleepState='awake',sleepAnim=null,pourLevel=0,lastPourInput=-1;

  function poseCanOnFloor(){can.group.position.copy(CAN_HOME);can.group.rotation.set(0,faceTo(CAN_HOME,V(0,0,0))+1.2,0);}
  poseCanOnFloor();

  // ── small idle performances ──
  const IDLES={
    stretch:{dur:2.4,f:(k)=>{const e=Math.sin(Math.min(1,k)*Math.PI);S.stretch=e;S.yawn=e;S.eyesShut=e*.8;S.hop=e*.03;}},
    wave:{dur:2.2,f:(k,t)=>{const e=Math.sin(Math.min(1,k)*Math.PI);S.wave=Math.min(1,e*1.6);S.happy=0;}},
    sniff:{dur:2.6,f:(k)=>{const e=Math.sin(Math.min(1,k)*Math.PI);S.lean=e;S.eyesShut=e;S.chest=e*.7;if(k>.55&&!idle.heart){idle.heart=true;spawnHearts(2);}}},
    hop:{dur:1.4,f:(k)=>{S.hop=Math.abs(Math.sin(k*Math.PI*2))*.12;S.happy=.3*Math.sin(k*Math.PI);}},
    look:{dur:2.8,f:(k)=>{S.lookSweep=Math.sin(k*Math.PI*2)*Math.sin(k*Math.PI);}},
  };
  const REACTIONS={
    giggle:{dur:1.4,f:k=>{S.happy=Math.sin(Math.min(1,k)*Math.PI);}},
    heart:{dur:1.8,f:k=>{S.chest=Math.sin(Math.min(1,k)*Math.PI);S.eyesShut=S.chest*.9;if(!react.done){react.done=true;spawnHearts(4);}}},
    shy:{dur:2.2,f:k=>{S.shy=Math.sin(Math.min(1,k)*Math.PI);}},
    stir:{dur:1.6,f:k=>{S.sleep=1-.7*Math.sin(Math.min(1,k)*Math.PI);}},
  };
  const resetOverlay=()=>{S.wave=S.stretch=S.lean=S.shy=S.hop=S.chest=S.yawn=S.lookSweep=S.eyesShut=0;if(!action)S.happy=0;};

  const tmp=V(),tmp2=V(),spoutDir=V();
  function walkTo(from,to,k){S.pos.lerpVectors(from,to,ease(k));S.face=faceTo(from,to);}

  function update(dt,now){
    const t=now/1000;
    let walking=false;
    resetOverlay();

    // ── going to sleep / waking (night) ──
    if(sleepAnim){
      sleepAnim.a+=dt;const a=sleepAnim.a;
      if(sleepAnim.kind==='sleep'){
        if(a<1.3){walkTo(HOME,SEAT,a/1.3);walking=true;}
        else if(a<2.2){const k=ease((a-1.3)/.9);S.face=lerpAngle(S.face,FACE_OUT,k);S.sit=k;}
        else if(a<3.4){S.sit=1;S.yawn=Math.sin((a-2.2)/1.2*Math.PI);S.stretch=S.yawn*.6;}
        else{S.sit=1;S.sleep=Math.min(1,(a-3.4)/1.2);if(a>4.6){sleepAnim=null;sleepState='asleep';}}
      }else{ // wake
        if(a<.9){S.sit=1;S.sleep=1-ease(a/.6);S.stretch=Math.sin(Math.min(1,a/.9)*Math.PI)*.8;S.yawn=S.stretch;}
        else if(a<1.5){S.sit=1-ease((a-.9)/.6);S.sleep=0;}
        else if(a<2.6){S.sit=0;walkTo(SEAT,HOME,(a-1.5)/1.1);walking=true;}
        else{S.pos.copy(HOME);sleepAnim=null;sleepState='awake';const go=wakeThen;wakeThen=null;go&&go();}
      }
    }else if(sleepState==='asleep'){S.sit=1;S.sleep=1;S.pos.copy(SEAT);S.face=FACE_OUT;}

    // ── the watering ritual ──
    if(action){
      const A=action,T=A.T;
      if(A.phase==='pour'){
        const input=lastPourInput>=0&&t-lastPourInput<.25?pourLevel:0;
        if(input>0)A.touched=true;
        A.wait+=dt;
        const level=input>0?input:(A.wait>A.autoAfter||!A.interactive)?.85:0;
        S.pour+=(level-S.pour)*(1-Math.exp(-dt*7));
        A.poured+=S.pour*dt;
        if(!A.bloomed&&A.poured>.25){A.bloomed=true;A.onPour&&A.onPour();}
        A.onProgress&&A.onProgress(Math.min(1,A.poured/A.need),S.pour);
        if(A.poured>=A.need){A.phase='back';A.a=T.pourEnd;A.onProgress&&A.onProgress(1,0);}
      }else A.a+=dt;
      const a=A.a;
      if(A.phase==='go'){
        if(a<T.pick){S.face=lerpAngle(S.face,faceTo(HOME,CAN_HOME),ease(a/.5));S.crouch=ease((a-.35)/.35)*(1-ease((a-.85)/.3));S.hold=a>.75?1:0;}
        else if(a<T.walk1){walkTo(HOME,APPROACH,(a-T.pick)/(T.walk1-T.pick));walking=true;S.crouch=0;}
        else if(a<T.climb){const k=(a-T.walk1)/(T.climb-T.walk1),i=Math.min(2,Math.floor(k*3)),f=k*3-i;
          const from=i===0?{p:APPROACH,h:0}:stepPos[i-1],to=stepPos[i];
          S.pos.lerpVectors(from.p,to.p,ease(f));S.y=lerp(from.h,to.h,ease(f))+Math.sin(f*Math.PI)*.12;S.face=FACE_BOUQUET;S.crouch=Math.sin(f*Math.PI)*.4;}
        else if(a<T.raise){S.armsUp=ease((a-T.climb)/(T.raise-T.climb));S.crouch=0;}
        else{A.phase='pour';S.armsUp=1;A.onReady&&A.onReady();}
      }
      if(A.phase==='pour'){S.armsUp=1;S.y=stepPos[2].h;S.pos.copy(stepPos[2].p);S.face=FACE_BOUQUET;}
      if(A.phase==='back'){
        S.pour*=Math.exp(-dt*8);
        if(a<T.lower){S.armsUp=1-ease((a-T.pourEnd)/(T.lower-T.pourEnd));}
        else if(a<T.down){S.pour=0;const k=(a-T.lower)/(T.down-T.lower),i=Math.min(2,Math.floor(k*3)),f=k*3-i;
          const seq=[stepPos[2],stepPos[1],stepPos[0],{p:APPROACH,h:0}];const from=seq[i],to=seq[i+1];
          S.pos.lerpVectors(from.p,to.p,ease(f));S.y=lerp(from.h,to.h,ease(f))+Math.sin(f*Math.PI)*.08;S.face=FACE_OUT;S.crouch=Math.sin(f*Math.PI)*.3;S.armsUp=0;}
        else if(a<T.walk2){S.y=0;walkTo(APPROACH,HOME,(a-T.down)/(T.walk2-T.down));walking=true;}
        else if(a<T.place){const k=(a-T.walk2)/(T.place-T.walk2);S.face=lerpAngle(S.face,faceTo(HOME,CAN_HOME),ease(k*2));S.crouch=Math.sin(clamp01(k)*Math.PI);if(k>.5)S.hold=0;}
        else if(a<T.end){const k=(a-T.place)/(T.end-T.place);S.face=lerpAngle(S.face,faceTo(HOME,V(camera.position.x,0,camera.position.z)),ease(k*2));
          if(A.final){S.happy=Math.sin(clamp01(k)*Math.PI);if(!A.heartsOn){A.heartsOn=true;spawnHearts(7);}}else S.happy=.5*Math.sin(clamp01(k)*Math.PI);S.crouch=0;}
        else{S.pos.copy(HOME);S.y=0;S.hold=0;S.armsUp=0;S.pour=0;const done=A.resolve;action=null;controls.autoRotate=true;idleAt=t+5;done&&done();}
      }
    }
    // ── idle life when nothing else is happening ──
    else if(!sleepAnim&&sleepState==='awake'){
      if(night>=2&&!react){sleepAnim={kind:'sleep',a:0};idle=null;}
      else if(idle){idle.a+=dt;const k=idle.a/IDLES[idle.kind].dur;IDLES[idle.kind].f(k,t);
        if(idle.kind==='wave'||idle.kind==='hop')S.face=lerpAngle(S.face,faceTo(S.pos,V(camera.position.x,0,camera.position.z)),.08);
        if(idle.kind==='sniff')S.face=lerpAngle(S.face,faceTo(S.pos,V(0,0,0)),.08);
        if(k>=1){idle=null;idleAt=t+7+Math.random()*8;}}
      else if(t>idleAt&&!react){const pool=night>=1?['stretch','stretch','look','sniff']:['wave','sniff','stretch','hop','look','wave'];idle={kind:pool[Math.floor(Math.random()*pool.length)],a:0};}
    }
    if(react){react.a+=dt;const R=REACTIONS[react.kind],k=react.a/R.dur;R.f(k);if(k>=1)react=null;}
    S.walk+=walking?dt*9:0;

    // ── apply pose ──
    const sitY=.14;  // hips resting on the first step
    n.root.position.set(S.pos.x,S.y+(S.sit>0?lerp(0,sitY,S.sit):0)+Math.abs(Math.sin(S.walk))*.03*(walking?1:0)+S.hop,S.pos.z);
    n.root.rotation.y=S.face;
    const breathe=Math.sin(t*(S.sleep>.5?1.2:2.1))*(S.sleep>.5?.02:.012);
    n.body.position.y=-S.crouch*.12+S.happy*.18*Math.abs(Math.sin(t*9));
    n.body.scale.set(1+breathe*.5,1-breathe*.3,1+breathe*.5);
    n.body.rotation.x=S.crouch*.35+S.lean*.3-S.sit*.12;
    n.legs.forEach((L,i)=>{const sw=walking?Math.sin(S.walk+i*Math.PI)*.55:0;
      L.hip.rotation.x=sw-S.crouch*.9-S.sit*1.5;L.knee.rotation.x=Math.max(0,-sw)*.6+S.crouch*1.4+S.sit*(1.45+Math.sin(t*1.3+i)*.08*(1-S.sleep));});
    const umb=wear.umbrella?1:0;
    n.arms.forEach(A=>{
      const swing=walking&&!S.hold?Math.sin(S.walk+(A.s>0?Math.PI:0))*.5:0;
      const holdF=S.hold?(A.s>0?-.55:-.25):0;
      const umbArm=umb&&A.s<0;
      let x=swing+holdF*(1-S.armsUp)+lerp(0,-2.85,S.armsUp)-S.crouch*.6-S.happy*2.6;
      let z=A.s*(.12+S.happy*.4)-A.s*S.armsUp*.18;
      let ex=-.2-S.hold*.35*(1-S.armsUp)-S.armsUp*.15;
      if(A.s>0&&!S.hold){x-=S.wave*2.75;z+=S.wave*(.25+.3*Math.sin(t*11));ex-=S.wave*.3;}
      x-=S.stretch*2.9*(umbArm?0:1);x-=S.shy*1.7;ex-=S.shy*1.7;z-=A.s*S.shy*.3;
      x-=S.chest*.8;ex-=S.chest*1.5;z-=A.s*S.chest*.35;
      x=lerp(x,-.5,S.sit*(1-S.stretch));ex=lerp(ex,-.7,S.sit*(1-S.stretch));
      if(umbArm){x=-1.05;z=-.15;ex=-1.05;}
      A.sh.rotation.x=x;A.sh.rotation.z=z;A.el.rotation.x=ex;
    });
    // Head follows the camera when idle, looks up at the flowers while pouring, nods off when asleep.
    const camLocal=n.root.worldToLocal(tmp.copy(camera.position));
    const lookYaw=action||S.sleep>.3?0:Math.max(-.6,Math.min(.6,Math.atan2(camLocal.x,camLocal.z)))+S.lookSweep*.7;
    n.neck.rotation.y+=(lookYaw-n.neck.rotation.y)*.06;
    n.neck.rotation.x=-S.armsUp*.35+Math.sin(t*.8)*.03+S.sleep*.42+S.shy*.3+S.lean*.2-S.yawn*.25;
    n.neck.rotation.z=Math.sin(t*.6)*.05+S.sleep*.22+S.shy*.15;
    n.hairLocks.forEach((h,i)=>{h.m.rotation.x=h.base.x+Math.sin(t*1.7+i)*.03*h.k+(walking?Math.sin(S.walk*2)*.05:0);});
    n.blushes.forEach(b=>b.material.opacity=.45+S.shy*.45+S.happy*.15);
    // Blink.
    if(t>blinkAt){blinkT=t;blinkAt=t+2.2+Math.random()*3;}
    const b=t-blinkT,bl=b<.14?1-Math.sin(b/.14*Math.PI)*.92:1;
    const shut=Math.max(S.eyesShut,S.sleep,S.happy>.2?.65:0);
    n.eyes.forEach(e=>e.scale.y=Math.min(bl,1-shut*.9));
    const open=S.pour>.3||S.happy>.2||S.yawn>.2;
    n.smile.visible=!open;n.mouthOpen.visible=open;n.mouthOpen.scale.set(.026,.02+S.yawn*.022,.01);

    // ── watering can ──
    if(S.hold){
      n.arms[1].hand.getWorldPosition(tmp);
      can.group.position.copy(tmp).add(tmp2.set(0,lerp(-.29,.12,S.armsUp),0));
      can.group.rotation.set(S.pour*.7,S.face,0,'YXZ');
      if(S.armsUp>0){can.group.position.addScaledVector(U,-.3*S.armsUp);}
    }else if(!action||action.phase==='back'&&action.a>action.T.place-.1)poseCanOnFloor();
    // ── umbrella ──
    if(outfit.umbrella){outfit.umbrella.visible=!!wear.umbrella;if(wear.umbrella){n.arms[0].hand.getWorldPosition(tmp);outfit.umbrella.position.copy(tmp).add(tmp2.set(0,-.03,0));outfit.umbrella.rotation.set(Math.sin(t*.9)*.04,S.face,-.18);}}

    // ── water stream ──
    can.tip.getWorldPosition(tmp);
    spoutDir.set(0,.3,1).applyQuaternion(can.group.quaternion).normalize();
    let toSpawn=S.pour>.25?Math.round(1+S.pour*4.5):0;
    for(let i=0;i<DROPS;i++){const d=drops[i];
      if(!d.alive&&toSpawn>0){toSpawn--;d.alive=true;d.life=0;d.y0=tmp.y;d.p.copy(tmp).add(tmp2.set((Math.random()-.5)*.04,0,(Math.random()-.5)*.04));d.v.copy(spoutDir).multiplyScalar(.7+S.pour*.4+Math.random()*.4).add(tmp2.set((Math.random()-.5)*.25,0,(Math.random()-.5)*.25));}
      if(d.alive){d.life+=dt;d.v.y-=7.5*dt;d.p.addScaledVector(d.v,dt);if(d.p.y<Math.min(2.3,d.y0-.25)||d.life>1.1)d.alive=false;}
      if(d.alive){dq.setFromUnitVectors(UPV,tmp2.copy(d.v).normalize());dm.compose(d.p,dq,ds.set(1,1+Math.min(2,d.v.length()*.6),1));}
      else dm.compose(HIDE,dq.identity(),ds.set(0,0,0));
      dropMesh.setMatrixAt(i,dm);}
    dropMesh.instanceMatrix.needsUpdate=true;

    hearts.forEach(h=>{if(!h.s.visible)return;h.t+=dt;const k=h.t/2.2;h.s.position.set(n.root.position.x+h.x+Math.sin(h.t*3+h.x*20)*.05,n.root.position.y+1.1+k*1.1,n.root.position.z+h.z);h.s.material.opacity=Math.max(0,Math.min(1,1-k));h.s.scale.setScalar(.1+.08*Math.sin(Math.min(1,Math.max(0,k)*4)*Math.PI/2));if(k>=1)h.s.visible=false;});
    zs.forEach((z,i)=>{const on=S.sleep>.6;if(!on){z.s.visible=false;return;}z.s.visible=true;z.t+=dt;const k=(z.t%3.3)/3.3;
      n.head.getWorldPosition(tmp);z.s.position.set(tmp.x+.12+k*.25,tmp.y+.35+k*.55,tmp.z+Math.sin(k*6)*.05);z.s.material.opacity=Math.sin(k*Math.PI);z.s.scale.setScalar(.06+k*.1);});
  }
  function spawnHearts(count=7){let c=0;hearts.forEach((h,i)=>{if(c>=count||h.s.visible&&h.t<2)return;c++;h.s.visible=true;h.t=-c*.18;h.x=(Math.random()-.5)*.5;h.z=(Math.random()-.5)*.3;h.s.material.opacity=0;});}
  function lerpAngle(a,b,t){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t;}

  // ── looks & outfits ──
  function applyColors(){
    const hc=new THREE.Color(LOOKS.hair[look.hair]?.[0]||LOOKS.hair.dark[0]);
    M.hair.color.copy(hc);M.hairCap.color.copy(hc).multiplyScalar(.72);
    let dc=new THREE.Color(LOOKS.dress[look.dress]?.[0]||LOOKS.dress.pink[0]);
    if(wear.yalda)dc=new THREE.Color('#b5203a');
    else if(wear.crown)dc=new THREE.Color('#8fd3a8');
    M.dress.color.copy(dc);M.dress.sheenColor.copy(dc).lerp(new THREE.Color(1,1,1),.6);M.dressDark.color.copy(dc).multiplyScalar(.78);
    M.shoe.color.set(wear.boots?0xf2c230:0x5a2f3f);
    n.legs.forEach(L=>{L.shoe.scale.set(.065,wear.boots?.07:.045,.1);});
  }
  function setOutfit(o){
    wear={...wear,...o};
    const need=(k,make,parent)=>{if(wear[k]&&!outfit[k]){outfit[k]=make();parent.add(outfit[k]);}if(outfit[k])outfit[k].visible=!!wear[k];};
    need('scarf',()=>buildScarf(wear.yalda?['#b5203a','#e3c27a']:['#e2525e','#fff1e6']),n.body);
    need('beanie',()=>buildBeanie('#e86f84'),n.head);
    need('umbrella',buildUmbrella,scene);
    need('crown',buildCrown,n.head);
    need('pom',buildPomClip,n.head);
    if(outfit.pom){outfit.pom.visible=!!wear.yalda;outfit.pom.position.set(-.2,.42,.12);}
    n.clip.visible=!wear.yalda&&!wear.crown&&!wear.beanie;
    applyColors();
  }
  wear.pom=false;
  return{
    duration:9.3,
    /** The watering ritual. With `interactive`, Nesa waits on the top step until water is poured (hold / tilt). */
    start({final=false,onPour,onReady,onProgress,interactive=false,need=2.0}={}){
      if(action)return Promise.resolve();
      controls.autoRotate=false;idle=null;
      return new Promise(resolve=>{
        const go=()=>{action={a:0,phase:'go',T:{pick:1.0,walk1:1.9,climb:3.2,raise:3.6,pourEnd:5.7,lower:6.0,down:6.9,walk2:7.8,place:8.3,end:9.3},
          final,onPour,onReady,onProgress,resolve,heartsOn:false,interactive,need,poured:0,wait:0,autoAfter:interactive?9:0,bloomed:false};};
        if(sleepState==='asleep'||sleepAnim&&sleepAnim.kind==='sleep'){sleepAnim={kind:'wake',a:0};wakeThen=go;}else go();
      });
    },
    /** 0..1 from the hold button or the phone's tilt. */
    setPour(v){pourLevel=Math.max(0,Math.min(1,v));lastPourInput=performance.now()/1000;},
    get phase(){return action?action.phase:sleepState;},
    get busy(){return!!action;},
    /** Tapped: a little reaction. Returns its name. */
    tap(){
      if(action)return null;
      if(sleepState==='asleep'){react={kind:'stir',a:0};return 'stir';}
      const k=['giggle','heart','shy'][Math.floor(Math.random()*3)];react={kind:k,a:0,done:false};idle=null;return k;
    },
    hit(ray){n.root.getWorldPosition(tmp);tmp.y+=.5;return ray.distanceSqToPoint(tmp)<.38*.38?ray.origin.distanceTo(tmp):null;},
    /** 0 day, 1 evening (sleepy), 2 night (asleep on the stool). */
    setNight(v){night=v;if(v<2&&sleepState==='asleep'&&!action){sleepAnim={kind:'wake',a:0};wakeThen=null;}},
    setOutfit,
    setLook(l){look={...look,...l};applyColors();},
    state(){return{pos:n.root.position.clone(),moving:!!(action&&(action.phase!=='pour'))||!!sleepAnim,y:S.y,asleep:sleepState==='asleep'};},
    root:n.root,
    update,
  };
}
let wakeThen=null;
