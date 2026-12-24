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
  const eyes=[],pupils=[];
  for(const s of[-1,1]){
    const e=new THREE.Group();e.position.set(s*.095,.215,.222);e.rotation.y=s*.28;head.add(e);
    mesh(sphere(1,24,16),M.eye,e,[0,0,0],[.042,.056,.02]);
    // The iris and its highlights sit in a "pupil" group so the gaze can slide them.
    const pupil=new THREE.Group();e.add(pupil);pupils.push(pupil);
    mesh(sphere(1,20,12),M.iris,pupil,[0,-.012,.008],[.03,.034,.014]);
    mesh(sphere(1,12,8),M.shine,pupil,[-s*.012,.02,.019],[.014,.016,.006]);
    mesh(sphere(1,10,8),M.shine,pupil,[s*.014,-.022,.018],[.007,.007,.004]);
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
  return{root,body,legs,arms,neck,head,eyes,pupils,smile,mouthOpen,hairLocks,clip,blushes};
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

// ─────────────────────────── props for the little performances ───────────────────────────

/** A cute naive painting of a flower cfg ({petal,light,deep,center,shape}) on a 2D canvas. */
export function paintFlowerCanvas(cfg={},w=192,h=240,seed=7){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  let s=seed>>>0||7;const R=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);
  const petal=cfg.petal||'#f18eb4',light=cfg.light||'#ffc0d5',deep=cfg.deep||'#cf638f',center=cfg.center||'#f5cf54',shape=cfg.shape||'round';
  // Paper and a soft wash.
  const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#fff8f0');bg.addColorStop(1,'#fbe4ea');x.fillStyle=bg;x.fillRect(0,0,w,h);
  x.globalAlpha=.18;for(let i=0;i<14;i++){x.fillStyle=i%2?light:'#e8f2ff';x.beginPath();x.ellipse(R()*w,R()*h*.7,20+R()*30,10+R()*16,R()*3,0,7);x.fill();}
  x.globalAlpha=1;
  const cx=w/2,baseY=h*.92;
  // Wrap (a paper cone) with a ribbon.
  x.fillStyle='#f3d2c1';x.beginPath();x.moveTo(cx-w*.27,h*.6);x.lineTo(cx+w*.27,h*.6);x.lineTo(cx+w*.06,baseY);x.lineTo(cx-w*.06,baseY);x.closePath();x.fill();
  x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(cx-w*.2,h*.6);x.lineTo(cx-w*.08,h*.6);x.lineTo(cx-w*.02,baseY);x.lineTo(cx-w*.05,baseY);x.closePath();x.fill();
  // Stems and leaves.
  const heads=[];const n=shape==='spike'?4:3+Math.floor(R()*2);
  for(let i=0;i<n;i++){const u=n===1?0:i/(n-1)-.5;heads.push({x:cx+u*w*.52+(R()-.5)*10,y:h*(.22+Math.abs(u)*.16)+(R()-.5)*14,r:w*(.13+R()*.03)*(i===Math.floor(n/2)?1.12:1)});}
  x.lineCap='round';
  for(const H of heads){x.strokeStyle='#6fa864';x.lineWidth=4;x.beginPath();x.moveTo(cx+(H.x-cx)*.15,h*.66);x.quadraticCurveTo(H.x+(R()-.5)*12,(H.y+h*.66)/2,H.x,H.y);x.stroke();
    x.fillStyle='#8cc47a';x.beginPath();const ly=H.y+(h*.62-H.y)*.55,lx=(H.x+cx)/2;x.ellipse(lx+(H.x<cx?-8:8),ly,11,5,H.x<cx?.6:-.6,0,7);x.fill();}
  // Ribbon bow over the stems.
  x.fillStyle=deep;x.beginPath();x.ellipse(cx-12,h*.66,11,6,.4,0,7);x.ellipse(cx+12,h*.66,11,6,-.4,0,7);x.fill();x.beginPath();x.arc(cx,h*.66,4.5,0,7);x.fill();
  // Flower heads.
  for(const H of heads){
    x.save();x.translate(H.x,H.y);
    if(shape==='spike'){for(let k=0;k<7;k++){x.fillStyle=k%2?petal:light;x.beginPath();x.ellipse((k%2?3:-3),-k*7+12,6,5,0,0,7);x.fill();}}
    else if(shape==='tulip'||shape==='lily'||shape==='iris'){x.fillStyle=deep;x.beginPath();x.ellipse(0,2,H.r*.75,H.r*.8,0,0,7);x.fill();
      for(const a of[-.45,0,.45]){x.fillStyle=a?petal:light;x.beginPath();x.ellipse(Math.sin(a)*H.r*.45,-H.r*.15,H.r*.38,H.r*.82,a,0,7);x.fill();}}
    else{const many=shape==='daisy'||shape==='sunflower';const np=many?12:shape==='cluster'?9:6;const pr=many?H.r*.36:H.r*.55;
      for(let layer=0;layer<(many?1:2);layer++)for(let k=0;k<np;k++){const a=k/np*Math.PI*2+layer*.4;x.fillStyle=layer?light:(k%2?petal:deep);x.globalAlpha=.92;
        x.beginPath();x.ellipse(Math.cos(a)*H.r*(layer?.38:.62),Math.sin(a)*H.r*(layer?.38:.62),pr*(many?1.2:1)*(layer?.7:1),pr*(many?.45:.8)*(layer?.7:1),a,0,7);x.fill();}
      x.globalAlpha=1;x.fillStyle=center;x.beginPath();x.arc(0,0,H.r*(many?.34:.22),0,7);x.fill();
      x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.arc(-H.r*.08,-H.r*.08,H.r*.07,0,7);x.fill();}
    x.restore();}
  // A tiny heart and a few sparkles.
  x.fillStyle='#ff8fb0';const hx=w*.84,hy=h*.12;x.beginPath();x.moveTo(hx,hy+9);x.bezierCurveTo(hx-12,hy,hx-7,hy-9,hx,hy-3);x.bezierCurveTo(hx+7,hy-9,hx+12,hy,hx,hy+9);x.fill();
  x.fillStyle='#fff';for(let i=0;i<6;i++){x.globalAlpha=.7;x.beginPath();x.arc(R()*w,R()*h*.5,1.5+R()*1.5,0,7);x.fill();}
  x.globalAlpha=1;return c;
}

function buildEasel(){
  const woodM=new THREE.MeshStandardMaterial({color:0xc99a6c,roughness:.75});
  const cvs=document.createElement('canvas');cvs.width=192;cvs.height=240;
  const tex=new THREE.CanvasTexture(cvs);tex.colorSpace=THREE.SRGBColorSpace;
  const canvasM=new THREE.MeshStandardMaterial({map:tex,roughness:.9});
  const backM=new THREE.MeshStandardMaterial({color:0xf3ece4,roughness:.9});
  const g=new THREE.Group();
  const leg=new THREE.CylinderGeometry(.014,.016,1.0,6);
  const L=(x,z,rx,rz)=>{const m=new THREE.Mesh(leg,woodM);m.position.set(x,.48,z);m.rotation.set(rx,0,rz);m.castShadow=true;g.add(m);};
  L(-.17,.04,-.06,-.16);L(.17,.04,-.06,.16);L(0,-.2,.36,0);
  const ledge=new THREE.Mesh(new THREE.BoxGeometry(.42,.025,.06),woodM);ledge.position.set(0,.44,.06);ledge.castShadow=true;g.add(ledge);
  const board=new THREE.Mesh(new THREE.BoxGeometry(.4,.5,.018),backM);board.position.set(0,.705,.06);board.rotation.x=-.1;board.castShadow=true;g.add(board);
  const art=new THREE.Mesh(new THREE.PlaneGeometry(.38,.475),canvasM);art.position.set(0,0,.0095);board.add(art);
  const top=new THREE.Mesh(new THREE.BoxGeometry(.1,.03,.05),woodM);top.position.set(0,.97,.03);g.add(top);
  g.scale.setScalar(.95);
  return{group:g,cvs,ctx:cvs.getContext('2d'),tex,mats:[woodM,canvasM,backM],art};
}
function buildBrush(){
  const g=new THREE.Group();
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(.006,.009,.16,6),new THREE.MeshStandardMaterial({color:0xb56f8c,roughness:.5}));handle.position.y=-.04;g.add(handle);
  const ferrule=new THREE.Mesh(new THREE.CylinderGeometry(.008,.007,.02,6),new THREE.MeshStandardMaterial({color:0xd6b07a,metalness:.8,roughness:.3}));ferrule.position.y=-.125;g.add(ferrule);
  const tipM=new THREE.MeshStandardMaterial({color:0xf18eb4,roughness:.6});
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.008,.03,6),tipM);tip.position.y=-.15;tip.rotation.x=Math.PI;g.add(tip);
  g.rotation.x=.5;g.visible=false;return{group:g,tipM};
}
function buildBook(){
  const g=new THREE.Group();
  const coverM=new THREE.MeshStandardMaterial({color:0xb98ad8,roughness:.6});
  const pageM=new THREE.MeshStandardMaterial({color:0xfffaf0,roughness:.9,side:THREE.DoubleSide});
  for(const s of[-1,1]){const half=new THREE.Group();half.rotation.z=s*-.16;g.add(half);
    const cv=new THREE.Mesh(new THREE.BoxGeometry(.13,.008,.17),coverM);cv.position.set(s*.065,-.006,0);half.add(cv);
    const pg=new THREE.Mesh(new THREE.BoxGeometry(.12,.014,.155),pageM);pg.position.set(s*.062,.006,0);half.add(pg);}
  const flip=new THREE.Group();flip.position.y=.014;g.add(flip);
  const page=new THREE.Mesh(new THREE.PlaneGeometry(.118,.152).rotateX(-Math.PI/2).translate(.059,0,0),pageM);flip.add(page);
  // A tiny heart bookmark ribbon.
  const rib=new THREE.Mesh(new THREE.BoxGeometry(.008,.002,.05),new THREE.MeshBasicMaterial({color:0xff8fb0}));rib.position.set(.01,.02,-.09);g.add(rib);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.visible=false;
  return{group:g,flip};
}
function buildPolaroidCam(){
  const g=new THREE.Group();
  const bodyM=new THREE.MeshPhysicalMaterial({color:0xfff6ef,roughness:.35,clearcoat:.6});
  const darkM=new THREE.MeshPhysicalMaterial({color:0x2a2228,roughness:.2,clearcoat:1});
  const body=new THREE.Mesh(new RoundedBoxGeometry(.17,.12,.09,2,.02),bodyM);g.add(body);
  const top=new THREE.Mesh(new RoundedBoxGeometry(.17,.04,.06,2,.012),bodyM);top.position.set(0,.07,-.012);g.add(top);
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(.034,.036,.03,18),darkM);lens.rotation.x=Math.PI/2;lens.position.set(0,-.005,.055);g.add(lens);
  const glass=new THREE.Mesh(new THREE.CircleGeometry(.022,16),new THREE.MeshBasicMaterial({color:0x6a7ea8}));glass.position.set(0,-.005,.0705);g.add(glass);
  const flashWin=new THREE.Mesh(new THREE.PlaneGeometry(.04,.018),new THREE.MeshBasicMaterial({color:0xeef4ff}));flashWin.position.set(.05,.07,.0185);g.add(flashWin);
  const cols=[0xff6b6b,0xffb84d,0xffe15a,0x5fcf80,0x58a8ff];
  cols.forEach((c,i)=>{const st=new THREE.Mesh(new THREE.PlaneGeometry(.012,.11),new THREE.MeshBasicMaterial({color:c}));st.position.set(-.035+i*.012,0,.0455);g.add(st);});
  const btn=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,.01,10),new THREE.MeshStandardMaterial({color:0xe2525e}));btn.position.set(-.06,.095,-.01);g.add(btn);
  // A soft flash glow in front of the lens (shown for a blink).
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:spriteTexture(x=>{const gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,250,235,.6)');gr.addColorStop(1,'rgba(255,240,220,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  glow.position.set(.05,.07,.06);glow.scale.setScalar(.6);glow.visible=false;g.add(glow);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.visible=false;
  return{group:g,glow};
}
function buildPhotoCard(){
  const g=new THREE.Group();
  const frame=new THREE.Mesh(new THREE.PlaneGeometry(.1,.12),new THREE.MeshStandardMaterial({color:0xfffdf8,roughness:.8,side:THREE.DoubleSide}));g.add(frame);
  const imgM=new THREE.MeshBasicMaterial({color:0x3e3a44,side:THREE.DoubleSide});
  const img=new THREE.Mesh(new THREE.PlaneGeometry(.084,.084),imgM);img.position.set(0,.01,.001);g.add(img);
  g.visible=false;return{group:g,imgM};
}

export const LOOKS={
  hair:{dark:['#4a2e33','قهوه‌ای تیره'],black:['#231a1c','مشکی'],chestnut:['#7a4530','بلوطی'],caramel:['#b9773f','کاراملی'],auburn:['#94352a','شرابی'],rose:['#e39ab0','صورتی']},
  dress:{pink:['#e79ab6','صورتی'],lilac:['#b9a0dc','یاسی'],mint:['#9fd6bf','نعنایی'],sky:['#9cc4ee','آسمونی'],cream:['#f1e3cf','کرم'],red:['#c8324a','قرمز']},
};

// ─────────────────────────── controller ───────────────────────────

const pollenTexture=()=>spriteTexture(x=>{const g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(255,246,190,1)');g.addColorStop(.5,'rgba(255,225,120,.75)');g.addColorStop(1,'rgba(255,210,110,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
let flashEl=null;
/** A quick white camera flash over the whole page (DOM, so it never ends up in a snapshot). */
function domFlash(){
  if(typeof document==='undefined')return;
  if(!flashEl){flashEl=document.createElement('div');flashEl.setAttribute('aria-hidden','true');
    flashEl.style.cssText='position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9998;transition:opacity .55s cubic-bezier(.2,.8,.2,1)';document.body.appendChild(flashEl);}
  flashEl.style.transition='none';flashEl.style.opacity='.92';void flashEl.offsetWidth;
  flashEl.style.transition='opacity .55s cubic-bezier(.2,.8,.2,1)';flashEl.style.opacity='0';
}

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
  const ORIGIN=V(0,0,0),STOOL_C=U.clone().multiplyScalar(1.62);
  const LAP=SEAT.clone().addScaledVector(U,.12);LAP.y=.53;   // where a cat can curl up when she sleeps sitting

  // Water drops.
  const DROPS=110;
  const dropMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,8,6),M.water,DROPS);dropMesh.frustumCulled=false;scene.add(dropMesh);
  const drops=Array.from({length:DROPS},()=>({p:V(0,-9,0),v:V(),life:0,alive:false}));
  const dm=new THREE.Matrix4(),dq=new THREE.Quaternion(),ds=V(1,1,1),HIDE=V(0,-9,0),UPV=V(0,1,0);
  // Hearts and sleepy z's.
  const heartTex=heartTexture();
  const heartMat=new THREE.SpriteMaterial({map:heartTex,transparent:true,depthWrite:false});
  const hearts=Array.from({length:9},()=>{const s=new THREE.Sprite(heartMat.clone());s.visible=false;s.scale.setScalar(.14);scene.add(s);return{s,t:0,x:0,z:0};});
  const zMat=new THREE.SpriteMaterial({map:zTexture(),transparent:true,depthWrite:false});
  const zs=Array.from({length:3},(_,i)=>{const s=new THREE.Sprite(zMat.clone());s.visible=false;scene.add(s);return{s,t:i*1.1};});
  // One big heart (welcome) and a few pollen puffs (sneeze).
  const bigHeart=new THREE.Sprite(new THREE.SpriteMaterial({map:heartTex,transparent:true,depthWrite:false}));bigHeart.visible=false;scene.add(bigHeart);
  let bigHeartT=-1;
  const pollenMat=new THREE.SpriteMaterial({map:pollenTexture(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const puffs=Array.from({length:10},()=>{const s=new THREE.Sprite(pollenMat.clone());s.visible=false;scene.add(s);return{s,t:0,v:V()};});

  // Outfit pieces (built on demand).
  const outfit={scarf:null,beanie:null,umbrella:null,crown:null,pom:null};
  let look={hair:'dark',dress:'pink'},wear={scarf:false,beanie:false,umbrella:false,crown:false,yalda:false,boots:false};

  // Performance props (built on first use).
  const P={easel:null,brush:null,book:null,cam:null,photo:null};
  const EASEL_POS=HOME.clone().add(V(.44,0,-.12));
  let todayFlower=null,easelOpacity=0,easelTarget=0,easelFadeAt=-1;
  function ensureEasel(){if(!P.easel){P.easel=buildEasel();P.easel.group.position.copy(EASEL_POS);P.easel.group.visible=false;P.easel.mats.forEach(m=>{m.transparent=true;m.opacity=0;});scene.add(P.easel.group);}return P.easel;}
  function ensureBrush(){if(!P.brush){P.brush=buildBrush();n.arms[1].hand.add(P.brush.group);}return P.brush;}
  function ensureBook(){if(!P.book){P.book=buildBook();P.book.group.position.set(0,.74,.28);P.book.group.rotation.x=-.75;n.body.add(P.book.group);}return P.book;}
  function ensureCam(){if(!P.cam){P.cam=buildPolaroidCam();P.cam.group.position.set(0,1.0,.31);n.body.add(P.cam.group);}return P.cam;}
  function ensurePhoto(){if(!P.photo){P.photo=buildPhotoCard();n.body.add(P.photo.group);}return P.photo;}

  let action=null,blinkAt=1.5,blinkT=0;
  const S={pos:HOME.clone(),y:0,face:faceTo(HOME,V(0,0,0))-.5,walk:0,crouch:0,armsUp:0,pour:0,happy:0,hold:0,
    sit:0,sleep:0,wave:0,stretch:0,lean:0,shy:0,hop:0,chest:0,yawn:0,lookSweep:0,eyesShut:0,
    paint:0,hold2:0,readDown:0,cam:0,shake:0,wave2:0,chaseArms:0,giggle:0,run:0,ahh:0,choo:0,
    holdHand:0,holdSide:-1,holdPh:0,lookP:0,sway:0};
  const partnerPos=V();
  let night=0,idle=null,idleAt=6,react=null,sleepState='awake',sleepAnim=null,pourLevel=0,lastPourInput=-1;
  let idleWalking=false,chaseSource=null,wakeThen=null;
  const lastDone={};                                       // kind → time it last ran (idle cooldowns)
  // Gaze (finger following): NDC target, smoothed yaw/pitch in the body frame, weight.
  const gz={on:false,x:0,y:0,yaw:0,pitch:0,w:0,px:0,py:0};
  const gv=V(),gw=V(),gf=V(),gh=V(),HEAD_L=V(0,1.135,0);
  const DEVELOPED=new THREE.Color(1,.86,.9);

  function poseCanOnFloor(){can.group.position.copy(CAN_HOME);can.group.rotation.set(0,faceTo(CAN_HOME,V(0,0,0))+1.2,0);}
  poseCanOnFloor();

  const tmp=V(),tmp2=V(),tmp3=V(),spoutDir=V(),camXZ=V();
  function walkTo(from,to,k){S.pos.lerpVectors(from,to,ease(k));S.face=faceTo(from,to);}
  function faceCam(dt){camXZ.set(camera.position.x,0,camera.position.z);S.face=lerpAngle(S.face,faceTo(S.pos,camXZ),1-Math.exp(-dt*7));}
  /** Keep a ground point in Nesa's half of the garden (clear of the bouquet, the stool and the giver's side). */
  function clampArea(v){
    v.y=0;let r=Math.hypot(v.x,v.z);if(r<1.55){if(r<1e-3){v.set(1.55,0,0);}else v.multiplyScalar(1.55/r);}
    v.x=Math.max(-.2,Math.min(2.15,v.x));v.z=Math.max(1.0,Math.min(2.7,v.z));   // stay in front of the stool
    const dx=v.x-STOOL_C.x,dz=v.z-STOOL_C.z,d=Math.hypot(dx,dz);if(d<.5){const k=.5/(d||1e-3);v.x=STOOL_C.x+dx*k;v.z=STOOL_C.z+dz*k;}
    return v;
  }
  function spawnPollen(at,dir){let c=0;for(const p of puffs){if(c>=8)break;if(p.s.visible)continue;c++;p.s.visible=true;p.t=-c*.015;p.s.position.copy(at);
    p.v.copy(dir).multiplyScalar(.55+Math.random()*.5).add(tmp3.set((Math.random()-.5)*.5,(Math.random()-.2)*.4,(Math.random()-.5)*.5));p.s.material.opacity=0;}}

  // ── painting on the easel: the finished picture is revealed dab by dab ──
  const PAINT_W=192,PAINT_H=240;
  function makeDabs(){const out=[];for(let r=0;r<8;r++)for(let c=0;c<6;c++)out.push({x:(c+.5)*32+(Math.random()-.5)*12,y:(r+.5)*30+(Math.random()-.5)*10,rx:26+Math.random()*6,ry:18+Math.random()*5,rot:(Math.random()-.5)*1.2,o:-r*1.2+Math.random()*2.2});
    // Paint from the bottom (wrap, stems) up to the flowers.
    out.sort((a,b)=>b.y+b.o*30-(a.y+a.o*30));return out;}
  function paintDab(I,d){const x=P.easel.ctx;x.save();x.beginPath();x.ellipse(d.x,d.y,d.rx,d.ry,d.rot,0,Math.PI*2);x.clip();x.drawImage(I.final,0,0);x.restore();}

  // ── small idle performances (also callable directly) ──
  // f(k,t,dt,I): k is 0..1 of dur, I the running instance. Return true to finish early.
  const IDLES={
    stretch:{dur:2.4,f:(k)=>{const e=Math.sin(Math.min(1,k)*Math.PI);S.stretch=e;S.yawn=e;S.eyesShut=e*.8;S.hop=e*.03;}},
    wave:{dur:2.2,f:(k,t)=>{const e=Math.sin(Math.min(1,k)*Math.PI);S.wave=Math.min(1,e*1.6);S.happy=0;}},
    sniff:{dur:2.6,f:(k,t,dt,I)=>{const e=Math.sin(Math.min(1,k)*Math.PI);S.lean=e;S.eyesShut=e;S.chest=e*.7;if(k>.55&&!I.heart){I.heart=true;spawnHearts(2);}}},
    hop:{dur:1.4,f:(k)=>{S.hop=Math.abs(Math.sin(k*Math.PI*2))*.12;S.happy=.3*Math.sin(k*Math.PI);}},
    look:{dur:2.8,f:(k)=>{S.lookSweep=Math.sin(k*Math.PI*2)*Math.sin(k*Math.PI);}},

    // Sniffs the flowers… ah… ah… choo! A little pollen puff, then a shy giggle.
    sneeze:{dur:3.9,keep:true,f:(k,t,dt,I)=>{const a=I.a;
      S.face=lerpAngle(S.face,faceTo(S.pos,ORIGIN),.08);
      if(a<1.5){const e=Math.sin(Math.min(1,a/1.5)*Math.PI*.5);S.lean=e;S.eyesShut=e;S.chest=e*.7;}
      else if(a<2.35){const q=(a-1.5)/.85;S.lean=1-q*.8;S.chest=.7*(1-q);S.ahh=ease(q)*(.85+.15*Math.sin(q*18));S.eyesShut=.75;}
      else if(a<2.65){const q=(a-2.35)/.3;S.choo=Math.sin(q*Math.PI);S.ahh=(1-q)*.5;S.eyesShut=1;
        if(!I.puffed){I.puffed=true;n.head.getWorldPosition(tmp);tmp2.set(Math.sin(S.face),-.15,Math.cos(S.face));tmp.addScaledVector(tmp2,.22);tmp.y-=.08;spawnPollen(tmp,tmp2);}}
      else{const q=(a-2.65)/1.25;S.shy=Math.sin(clamp01(q)*Math.PI)*.8;S.giggle=Math.sin(clamp01(q)*Math.PI)*.7;}}},

    // An easel appears next to her and she paints today's flower.
    paint:{dur:11,keep:true,
      begin(I){const e=ensureEasel(),b=ensureBrush();
        tmp.copy(HOME).sub(EASEL_POS).setY(0).normalize();tmp2.set(camera.position.x-EASEL_POS.x,0,camera.position.z-EASEL_POS.z).normalize();tmp.add(tmp2);
        e.group.rotation.y=Math.atan2(tmp.x,tmp.z);
        I.final=paintFlowerCanvas(todayFlower||{},PAINT_W,PAINT_H,Math.floor(Date.now()/86400000));
        e.ctx.fillStyle='#fdfaf5';e.ctx.fillRect(0,0,PAINT_W,PAINT_H);e.tex.needsUpdate=true;
        I.dabs=makeDabs();I.drawn=0;I.texAt=0;easelTarget=1;easelFadeAt=-1;
        b.tipM.color.set((todayFlower&&todayFlower.petal)||'#f18eb4');},
      f(k,t,dt,I){const a=I.a;
        S.face=lerpAngle(S.face,a<9.4?faceTo(S.pos,EASEL_POS)+.35:faceTo(S.pos,camXZ.set(camera.position.x,0,camera.position.z)),1-Math.exp(-dt*5));
        if(a>.6&&a<8.7){const on=Math.min(1,(a-.6)/.4)*Math.min(1,(8.7-a)/.3);const look=(a%2.8)>2.3;   // now and then she leans back to look
          S.paint=on*(look?.25:1);S.lean=look?-.25:.12+.06*Math.sin(a*2.1);P.brush.group.visible=true;
          const want=Math.floor(clamp01((a-.9)/7.4)*I.dabs.length);let ch=false;while(I.drawn<want){paintDab(I,I.dabs[I.drawn++]);ch=true;}
          if(ch&&t-I.texAt>.1){I.texAt=t;P.easel.tex.needsUpdate=true;}}
        else if(a>=8.7){if(!I.full){I.full=true;P.easel.ctx.drawImage(I.final,0,0);P.easel.tex.needsUpdate=true;}
          P.brush.group.visible=a<9.1;S.happy=Math.sin(clamp01((a-9.0)/1.6)*Math.PI)*.8;if(!I.hearts&&a>9.3){I.hearts=true;spawnHearts(3);}}},
      end(I,cut){if(P.brush)P.brush.group.visible=false;
        if(!cut&&I.final){I.result=I.final.toDataURL('image/png');}
        easelFadeAt=performance.now()/1000+(cut?1.5:22);}},

    // Sits on her stool and reads a little book, turning the pages.
    read:{dur:13.4,keep:true,
      begin(I){ensureBook();I.from=S.pos.clone();},
      f(k,t,dt,I){const a=I.a,B=P.book;
        if(a<1.3){walkTo(I.from,SEAT,a/1.3);idleWalking=true;}
        else if(a<2.1){S.pos.copy(SEAT);const q=ease((a-1.3)/.8);S.face=lerpAngle(S.face,FACE_OUT,q);S.sit=q;}
        else if(a<11.2){S.pos.copy(SEAT);S.sit=1;S.face=FACE_OUT;const h=ease((a-2.1)/.5)*(1-ease((a-10.7)/.5));S.hold2=h;S.readDown=h;
          B.group.visible=h>.03;B.group.scale.setScalar(.3+.7*h);
          const pa=(a-3.2)%2.4;B.flip.rotation.z=a>3.2&&pa<.7?ease(pa/.7)*Math.PI*.97:0;
          if(a>6.4&&a<7.6)S.giggle=Math.sin((a-6.4)/1.2*Math.PI)*.8;}
        else if(a<11.9){B.group.visible=false;S.sit=1-ease((a-11.2)/.7);}
        else{S.sit=0;walkTo(SEAT,HOME,(a-11.9)/1.3);idleWalking=true;}},
      end(){if(P.book)P.book.group.visible=false;}},

    // Runs after the butterfly, arms up, giggling.
    chase:{dur:40,keep:true,
      begin(I){I.goal=S.pos.clone();I.phase='run';I.lost=0;I.runFor=I.opts.duration||4.5;},
      f(k,t,dt,I){const a=I.a;
        if(I.phase==='run'){const p=I.fn&&I.fn();if(p){I.goal.set(p.x,0,p.z);clampArea(I.goal);I.lost=0;}else I.lost+=dt;
          tmp.copy(I.goal).sub(S.pos);tmp.y=0;const d=tmp.length();
          if(d>.08){S.pos.addScaledVector(tmp.divideScalar(d),Math.min(d,1.5*dt));S.face=lerpAngle(S.face,Math.atan2(tmp.x,tmp.z),1-Math.exp(-dt*8));idleWalking=true;S.run=1;}
          else S.hop=Math.abs(Math.sin(a*6))*.1;
          S.chaseArms=Math.min(1,a/.3);S.giggle=1;
          if(a>I.runFor||I.lost>1||(!I.fn&&a>.2)){I.phase='back';I.backFrom=S.pos.clone();I.backA=0;I.backDur=Math.max(.3,S.pos.distanceTo(HOME)/1.1);spawnHearts(2);}}
        else{I.backA+=dt;const q=I.backA/I.backDur;S.chaseArms=Math.max(0,1-I.backA*3);S.giggle=Math.max(0,1-I.backA*.8);
          if(q<1){walkTo(I.backFrom,HOME,q);idleWalking=true;}else{S.pos.copy(HOME);if(I.backA>I.backDur+.3)return true;}}}},

    // After a long time away: runs to the camera, jumps, waves both arms and shows a big heart.
    welcome:{dur:7.2,keep:true,
      begin(I){I.from=S.pos.clone();tmp.set(camera.position.x-HOME.x,0,camera.position.z-HOME.z).normalize();I.to=clampArea(HOME.clone().addScaledVector(tmp,1.0));I.to.z=Math.min(I.to.z,2.75);},
      f(k,t,dt,I){const a=I.a;
        if(a<1.1){walkTo(I.from,I.to,a/1.1);idleWalking=true;S.run=1;S.giggle=.6;}
        else if(a<1.8){S.pos.copy(I.to);faceCam(dt);const q=(a-1.1)/.7;S.crouch=q<.2?Math.sin(q/.2*Math.PI)*.6:0;S.hop=q>.15?Math.sin((q-.15)/.85*Math.PI)*.34:0;S.chaseArms=Math.sin(q*Math.PI);S.giggle=1;}
        else if(a<4.6){faceCam(dt);S.wave2=Math.min(1,(a-1.8)/.3)*Math.min(1,(4.6-a)/.3);S.giggle=1;S.hop=Math.abs(Math.sin((a-1.8)*5))*.035;
          if(!I.heart&&a>2.0){I.heart=true;bigHeartT=0;spawnHearts(5);}}
        else if(a<5.0){faceCam(dt);S.happy=.4*Math.sin((a-4.6)/.4*Math.PI);}
        else{const q=(a-5)/1.5;if(q<1){walkTo(I.to,HOME,q);idleWalking=true;}else{S.pos.copy(HOME);faceCam(dt);}}}},

    // Raises a polaroid camera: flash! Then shakes the photo while it develops.
    // Holding hands with the giver. Driven by a shared ctrl object (see createTogether):
    // {spot, partner:Vector3, hold 0..1, look 0..1, phase, heart (counter), leave}
    together:{dur:1e9,keep:true,
      begin(I){I.c=I.opts.ctrl;I.hh=0;I.lp=0;I.heartN=I.c.heart||0;},
      f(k,t,dt,I){const c=I.c;partnerPos.copy(c.partner||ORIGIN);
        if(c.leave){I.la=(I.la||0)+dt;I.hh*=Math.exp(-dt*8);S.holdHand=I.hh;
          if(I.la<1.7){faceCam(dt);S.wave=Math.min(1,Math.sin(Math.min(1,I.la/1.7)*Math.PI)*1.6);S.giggle=.4;}
          else{if(!I.back){I.back=S.pos.clone();I.bd=Math.max(.3,S.pos.distanceTo(HOME)/1.0);}
            const q=(I.la-1.7)/I.bd;if(q<1){walkTo(I.back,HOME,q);idleWalking=true;}else{S.pos.copy(HOME);return true;}}
          return;}
        tmp.copy(c.spot).sub(S.pos);tmp.y=0;const d=tmp.length();
        if(d>.04){S.pos.addScaledVector(tmp.divideScalar(d),Math.min(d,1.0*dt));S.face=lerpAngle(S.face,Math.atan2(tmp.x,tmp.z),1-Math.exp(-dt*8));idleWalking=true;I.arrived=false;}
        else{I.arrived=true;faceCam(dt);}
        c.nesaArrived=I.arrived;
        I.hh+=((I.arrived?c.hold||0:0)-I.hh)*(1-Math.exp(-dt*4));I.lp+=((c.look||0)-I.lp)*(1-Math.exp(-dt*4));
        S.holdHand=I.hh;S.lookP=I.lp;S.holdPh=c.phase||t;S.sway=Math.sin(S.holdPh)*.035*I.hh;S.giggle=I.lp>.6?.35:0;
        n.root.worldToLocal(tmp2.copy(partnerPos));S.holdSide=tmp2.x>=0?1:-1;
        if((c.heart||0)!==I.heartN){I.heartN=c.heart||0;spawnHearts(1);}}},

    polaroid:{dur:6.6,keep:true,
      begin(I){ensureCam();ensurePhoto();P.photo.imgM.color.setHex(0x3e3a44);},
      f(k,t,dt,I){const a=I.a,C=P.cam,F=P.photo;faceCam(dt);
        if(a<2.6){S.cam=ease((a-.4)/.5);C.group.visible=S.cam>.03;C.group.scale.setScalar(1.3*(.4+.6*S.cam));
          if(a>1.2&&a<1.9)S.eyesShut=.55;                                         // aiming, one squint
          if(a>1.9&&!I.flashed){I.flashed=true;I.flashAt=a;if(I.resolve){const r=I.resolve;I.resolve=null;r(true);}}
          else if(I.flashed&&!I.shown&&a>I.flashAt){I.shown=true;C.glow.visible=true;domFlash();}
          if(I.shown&&a>I.flashAt+.16)C.glow.visible=false;
          if(a>2.0){F.group.visible=true;const q=ease((a-2.0)/.55);F.group.position.set(0,.93-.07*q,.33);F.group.rotation.set(0,0,0);F.group.scale.setScalar(.6+.4*q);}}
        else if(a<3.2){const q=ease((a-2.6)/.6);S.cam=1-q;C.group.scale.setScalar(1.3*(.4+.6*S.cam));C.group.visible=q<.95;S.shake=q*.6;
          n.arms[1].hand.getWorldPosition(tmp);n.body.worldToLocal(tmp);F.group.position.lerp(tmp.add(tmp2.set(0,.05,.04)),q);}
        else if(a<5.7){C.group.visible=false;S.shake=Math.min(1,.6+(a-3.2)*1.5);S.giggle=.5;
          n.arms[1].hand.getWorldPosition(tmp);n.body.worldToLocal(tmp);F.group.position.copy(tmp).add(tmp2.set(0,.05,.04));F.group.rotation.set(0,0,Math.sin(t*28)*.35);
          F.imgM.color.setHex(0x3e3a44).lerp(DEVELOPED,ease((a-3.2)/2.3));}
        else{const q=ease((a-5.7)/.6);S.shake=1-q;S.happy=.5*Math.sin(clamp01((a-5.7)/.9)*Math.PI);
          n.arms[1].hand.getWorldPosition(tmp);n.body.worldToLocal(tmp);F.group.position.copy(tmp).add(tmp2.set(0,.05,.04));F.group.rotation.z=0;F.group.scale.setScalar(1-q*.9);F.group.visible=q<.9;}},
      end(){if(P.cam){P.cam.group.visible=false;P.cam.glow.visible=false;}if(P.photo)P.photo.group.visible=false;}},
  };
  const REACTIONS={
    giggle:{dur:1.4,f:k=>{S.happy=Math.sin(Math.min(1,k)*Math.PI);}},
    heart:{dur:1.8,f:k=>{S.chest=Math.sin(Math.min(1,k)*Math.PI);S.eyesShut=S.chest*.9;if(!react.done){react.done=true;spawnHearts(4);}}},
    shy:{dur:2.2,f:k=>{S.shy=Math.sin(Math.min(1,k)*Math.PI);}},
    stir:{dur:1.6,f:k=>{S.sleep=1-.7*Math.sin(Math.min(1,k)*Math.PI);}},
  };
  const resetOverlay=()=>{S.wave=S.stretch=S.lean=S.shy=S.hop=S.chest=S.yawn=S.lookSweep=S.eyesShut=0;
    S.paint=S.hold2=S.readDown=S.cam=S.shake=S.wave2=S.chaseArms=S.giggle=S.run=S.ahh=S.choo=0;S.holdHand=S.lookP=S.sway=0;
    if(!action){S.happy=0;S.crouch=0;}};

  // Running performances: stopIdle() cancels (result null), finishIdle() completes.
  function stopIdle(){if(!idle)return;const I=idle;idle=null;const D=IDLES[I.kind];D.end&&D.end(I,true);if(I.resolve){const r=I.resolve;I.resolve=null;r(null);}}
  function finishIdle(t){const I=idle;idle=null;const D=IDLES[I.kind];D.end&&D.end(I,false);lastDone[I.kind]=t;if(I.resolve){const r=I.resolve;I.resolve=null;r(I.result!==undefined?I.result:true);}}
  /** Run a performance now (waking her if needed). Resolves with its result, or null if it could not run / was cut. */
  function perform(kind,opts={},fn=null){
    return new Promise(resolve=>{
      if(action){resolve(null);return;}
      const go=()=>{if(action){resolve(null);return;}stopIdle();react=null;idle={kind,a:0,forced:true,resolve,opts,fn};};
      if(sleepState==='asleep'&&!sleepAnim||sleepAnim&&sleepAnim.kind==='sleep'){sleepAnim={kind:'wake',a:0};wakeThen=go;}
      else if(sleepAnim){const prev=wakeThen;wakeThen=()=>{prev&&prev();go();};}
      else go();
    });
  }
  function pickIdle(t){
    const W=night>=1?{stretch:2,look:1,sniff:1,read:1.4}:{wave:2,sniff:1.6,sneeze:.6,stretch:1,hop:1,look:1,paint:.9,read:.9,chase:1.6};
    const cool={paint:150,read:80,chase:40,sneeze:30};
    if(W.paint&&(!todayFlower||easelOpacity>0))delete W.paint;
    if(W.chase&&!(chaseSource&&chaseSource()))delete W.chase;
    for(const k in cool)if(W[k]&&lastDone[k]!=null&&t-lastDone[k]<cool[k])delete W[k];
    let sum=0;for(const k in W)sum+=W[k];let r=Math.random()*sum;
    for(const k in W){r-=W[k];if(r<=0)return k;}return 'look';
  }

  function update(dt,now){
    const t=now/1000;
    let walking=false;idleWalking=false;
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
      // Interrupted a performance away from home: stand up and walk back first.
      if(A.phase==='home'){const sitT=A.sit0>.01?.6:0;
        if(a<sitT){S.sit=A.sit0*(1-ease(a/sitT));S.pos.copy(A.from);}
        else{S.sit=0;const k=(a-sitT)/A.homeDur;walkTo(A.from,HOME,k);walking=true;if(k>=1){S.pos.copy(HOME);A.phase='go';A.a=0;}}}
      else if(A.phase==='go'){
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
      if(idle){const D=IDLES[idle.kind];
        if(!idle.begun){idle.begun=true;D.begin&&D.begin(idle);}
        idle.a+=dt;const k=idle.a/D.dur;const r=D.f(k,t,dt,idle);
        if(idle){
          if(idle.kind==='wave'||idle.kind==='hop')S.face=lerpAngle(S.face,faceTo(S.pos,V(camera.position.x,0,camera.position.z)),.08);
          if(idle.kind==='sniff')S.face=lerpAngle(S.face,faceTo(S.pos,V(0,0,0)),.08);
          if(k>=1||r===true){finishIdle(t);idleAt=t+7+Math.random()*8;}}}
      else if(night>=2&&!react){sleepAnim={kind:'sleep',a:0};}
      else if(t>idleAt&&!react){idle={kind:pickIdle(t),a:0,opts:{},fn:null};if(idle.kind==='chase')idle.fn=chaseSource;}
    }
    if(react){react.a+=dt;const R=REACTIONS[react.kind],k=react.a/R.dur;R.f(k);if(k>=1)react=null;}
    walking=walking||idleWalking;
    S.walk+=walking?dt*9*(1+S.run*.75):0;

    // Easel fades in when painting starts and out a while after.
    if(P.easel){if(easelFadeAt>0&&t>easelFadeAt){easelTarget=0;easelFadeAt=-1;}
      if(easelOpacity!==easelTarget){easelOpacity=easelTarget>easelOpacity?Math.min(1,easelOpacity+dt/.6):Math.max(0,easelOpacity-dt/1.2);
        const e=P.easel;e.mats.forEach(m=>m.opacity=easelOpacity);e.group.visible=easelOpacity>0;
        e.group.scale.setScalar(.95*(easelTarget?.85+.15*Math.sin(Math.min(1,easelOpacity)*Math.PI*.5)+.04*Math.sin(easelOpacity*Math.PI):1));}}

    // ── apply pose ──
    const sitY=.14;  // hips resting on the first step
    n.root.position.set(S.pos.x,S.y+(S.sit>0?lerp(0,sitY,S.sit):0)+Math.abs(Math.sin(S.walk))*(.03+S.run*.03)*(walking?1:0)+S.hop,S.pos.z);
    n.root.rotation.y=S.face;n.root.rotation.z=S.sway;
    const breathe=Math.sin(t*(S.sleep>.5?1.2:2.1))*(S.sleep>.5?.02:.012);
    n.body.position.y=-S.crouch*.12+S.happy*.18*Math.abs(Math.sin(t*9));
    n.body.scale.set(1+breathe*.5,1-breathe*.3,1+breathe*.5);
    n.body.rotation.x=S.crouch*.35+S.lean*.3-S.sit*.12+S.choo*.28-S.ahh*.08+S.run*.12;
    n.legs.forEach((L,i)=>{const sw=walking?Math.sin(S.walk+i*Math.PI)*(.55+S.run*.25):0;
      L.hip.rotation.x=sw-S.crouch*.9-S.sit*1.5;L.knee.rotation.x=Math.max(0,-sw)*(.6+S.run*.4)+S.crouch*1.4+S.sit*(1.45+Math.sin(t*1.3+i)*.08*(1-S.sleep));});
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
      // Performance poses on top.
      if(S.hold2>0){x=lerp(x,-.95,S.hold2);ex=lerp(ex,-.8,S.hold2);z=lerp(z,-A.s*.3,S.hold2);}
      if(S.cam>0){x=lerp(x,-1.72,S.cam);ex=lerp(ex,-1.05,S.cam);z=lerp(z,-A.s*.2,S.cam);}
      if(S.wave2>0){const ph=t*11+(A.s>0?0:Math.PI);x=lerp(x,-2.7,S.wave2);z=lerp(z,A.s*(.38+.3*Math.sin(ph)),S.wave2);ex=lerp(ex,-.35,S.wave2);}
      if(S.chaseArms>0){x=lerp(x,-2.55+Math.sin(t*9+A.s)*.22,S.chaseArms);z=lerp(z,A.s*.32,S.chaseArms);ex=lerp(ex,-.3,S.chaseArms);}
      if(A.s>0&&S.paint>0){x=lerp(x,-1.2+Math.sin(t*7)*.16,S.paint);z=lerp(z,.02+Math.cos(t*5.3)*.12,S.paint);ex=lerp(ex,-.55+Math.sin(t*7+1)*.12,S.paint);}
      if(A.s>0&&S.shake>0){x=lerp(x,-1.25,S.shake);ex=lerp(ex,-.55,S.shake);z=lerp(z,.08+Math.sin(t*26)*.16,S.shake);}
      if(S.holdHand>0&&A.s===S.holdSide){x=lerp(x,-.15+Math.sin(S.holdPh)*.12,S.holdHand);z=lerp(z,A.s*.55,S.holdHand);ex=lerp(ex,-.12,S.holdHand);}
      if(umbArm){x=-1.05;z=-.15;ex=-1.05;}
      A.sh.rotation.x=x;A.sh.rotation.z=z;A.el.rotation.x=ex;
    });
    // Gaze: the finger on the screen (NDC) becomes a point on that ray, a bit in front of the camera.
    // Seen from her, the whole screen is "where the camera is", so: a virtual camera 3 units in front of her,
    // plus the finger's offset measured at her depth → clear left/right/up/down.
    if(gz.on){gv.set(gz.x,gz.y,.5).unproject(camera).sub(camera.position).normalize();n.head.getWorldPosition(gw);
      camera.getWorldDirection(gf);const tt=gf.dot(gh.copy(gw).sub(camera.position))/Math.max(.05,gv.dot(gf));
      gh.copy(camera.position).addScaledVector(gv,tt).sub(gw);                       // finger offset at her depth
      gf.copy(camera.position).sub(gw).normalize();gw.addScaledVector(gf,3).add(gh);
      n.body.worldToLocal(gw).sub(HEAD_L);
      const ty=Math.max(-1.1,Math.min(1.1,Math.atan2(gw.x,gw.z))),tp=Math.max(-.6,Math.min(.6,Math.atan2(gw.y,Math.hypot(gw.x,gw.z))));
      const f=1-Math.exp(-dt*9);gz.yaw+=(ty-gz.yaw)*f;gz.pitch+=(tp-gz.pitch)*f;}
    gz.w+=((gz.on&&S.sleep<.3?1:0)-gz.w)*(1-Math.exp(-dt*6));
    // Head follows the camera when idle, looks up at the flowers while pouring, nods off when asleep.
    const camLocal=n.root.worldToLocal(tmp.copy(camera.position));
    let lookYaw=action||S.sleep>.3?0:Math.max(-.6,Math.min(.6,Math.atan2(camLocal.x,camLocal.z)))+S.lookSweep*.7;
    lookYaw*=1-S.hold2*.8;
    if(S.lookP>.01){n.root.worldToLocal(tmp2.copy(partnerPos));lookYaw=lerp(lookYaw,Math.max(-.95,Math.min(.95,Math.atan2(tmp2.x,tmp2.z))),S.lookP);}
    if(gz.w>.001)lookYaw=lerp(lookYaw,Math.max(-.7,Math.min(.7,gz.yaw))*(action?.4:1),gz.w*(1-S.readDown*.7));
    n.neck.rotation.y+=(lookYaw-n.neck.rotation.y)*.06;
    n.neck.rotation.x=-S.armsUp*.35+Math.sin(t*.8)*.03+S.sleep*.42+S.shy*.3+S.lean*.2-S.yawn*.25
      +S.readDown*.38-S.ahh*.38+S.choo*.6-gz.pitch*.3*gz.w;
    n.neck.rotation.z=Math.sin(t*.6)*.05+S.sleep*.22+S.shy*.15+S.giggle*.08*Math.sin(t*7);
    n.hairLocks.forEach((h,i)=>{h.m.rotation.x=h.base.x+Math.sin(t*1.7+i)*.03*h.k+(walking?Math.sin(S.walk*2)*.05:0);});
    n.blushes.forEach(b=>b.material.opacity=.45+S.shy*.45+S.happy*.15+S.giggle*.15);
    // Pupils lead the head: they take whatever turn the head has not made yet.
    const resid=gz.w>.001?Math.max(-1,Math.min(1,(gz.yaw-n.neck.rotation.y)/.45)):0;
    const tpx=Math.max(-.012,Math.min(.012,resid*.008+Math.max(-1,Math.min(1,gz.yaw/1.1))*.005))*gz.w,tpy=Math.max(-1,Math.min(1,gz.pitch/.45))*.008*gz.w;
    gz.px+=(tpx-gz.px)*(1-Math.exp(-dt*14));gz.py+=(tpy-gz.py)*(1-Math.exp(-dt*14));
    n.pupils.forEach(p=>p.position.set(gz.px,gz.py,0));
    // Blink.
    if(t>blinkAt){blinkT=t;blinkAt=t+2.2+Math.random()*3;}
    const b=t-blinkT,bl=b<.14?1-Math.sin(b/.14*Math.PI)*.92:1;
    const shut=Math.max(S.eyesShut,S.sleep,S.happy>.2?.65:0,S.giggle>.3?.6:0);
    n.eyes.forEach(e=>e.scale.y=Math.min(bl,1-shut*.9));
    const open=S.pour>.3||S.happy>.2||S.yawn>.2||S.giggle>.3||S.ahh>.3||S.choo>.2;
    n.smile.visible=!open;n.mouthOpen.visible=open;n.mouthOpen.scale.set(.026,.02+S.yawn*.022+S.ahh*.018,.01);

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
    // Big welcome heart: pops, bobs, fades.
    if(bigHeartT>=0){bigHeartT+=dt;const k=bigHeartT/2.8;bigHeart.visible=k<1;
      const pop=k<.18?Math.sin(k/.18*Math.PI*.5)*1.15:1+.06*Math.sin(bigHeartT*7)*(1-k);
      bigHeart.scale.setScalar(.46*pop);bigHeart.position.set(n.root.position.x,n.root.position.y+1.55+k*.25,n.root.position.z);
      bigHeart.material.opacity=k>.75?1-(k-.75)/.25:1;if(k>=1)bigHeartT=-1;}
    // Pollen puffs.
    for(const p of puffs){if(!p.s.visible)continue;p.t+=dt;if(p.t<0)continue;const k=p.t/1.3;
      p.v.multiplyScalar(1-dt*2.2);p.v.y-=.15*dt;p.s.position.addScaledVector(p.v,dt);
      p.s.material.opacity=k<.1?k/.1:Math.max(0,1-(k-.1)/.9);p.s.scale.setScalar(.05+k*.07);if(k>=1)p.s.visible=false;}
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
      controls.autoRotate=false;stopIdle();
      return new Promise(resolve=>{
        const go=()=>{stopIdle();
          const away=S.pos.distanceTo(HOME);
          action={a:0,phase:away>.05||S.sit>.01?'home':'go',from:S.pos.clone(),sit0:S.sit,homeDur:Math.max(.3,away/1.2),
            T:{pick:1.0,walk1:1.9,climb:3.2,raise:3.6,pourEnd:5.7,lower:6.0,down:6.9,walk2:7.8,place:8.3,end:9.3},
            final,onPour,onReady,onProgress,resolve,heartsOn:false,interactive,need,poured:0,wait:0,autoAfter:interactive?9:0,bloomed:false};};
        if(sleepState==='asleep'&&!sleepAnim||sleepAnim&&sleepAnim.kind==='sleep'){sleepAnim={kind:'wake',a:0};wakeThen=go;}
        else if(sleepAnim){const prev=wakeThen;wakeThen=()=>{prev&&prev();go();};}
        else go();
      });
    },
    /** 0..1 from the hold button or the phone's tilt. */
    setPour(v){pourLevel=Math.max(0,Math.min(1,v));lastPourInput=performance.now()/1000;},
    get phase(){return action?action.phase:sleepState;},
    get busy(){return!!action;},
    /** Name of the performance running now ('paint','read',…) or null. */
    get performing(){return idle?idle.kind:null;},
    /** Tapped: a little reaction. Returns its name. */
    tap(){
      if(action)return null;
      if(sleepState==='asleep'){react={kind:'stir',a:0};return 'stir';}
      const k=['giggle','heart','shy'][Math.floor(Math.random()*3)];react={kind:k,a:0,done:false};
      if(idle&&!IDLES[idle.kind].keep)stopIdle();return k;
    },
    hit(ray){n.root.getWorldPosition(tmp);tmp.y+=.5;return ray.distanceSqToPoint(tmp)<.38*.38?ray.origin.distanceTo(tmp):null;},
    /** 0 day, 1 evening (sleepy), 2 night (asleep on the stool). */
    setNight(v){night=v;if(v<2&&sleepState==='asleep'&&!action&&!sleepAnim){sleepAnim={kind:'wake',a:0};wakeThen=null;}},
    setOutfit,
    setLook(l){look={...look,...l};applyColors();},
    state(){return{pos:n.root.position.clone(),moving:!!(action&&(action.phase!=='pour'))||!!sleepAnim||idleWalking,y:S.y,asleep:sleepState==='asleep',
      lap:sleepState==='asleep'&&!sleepAnim&&S.sit>.9?LAP.clone():null,performing:idle?idle.kind:null};},
    root:n.root,
    update,

    // ── v13: alive ──
    /** Eyes (and a little head turn) follow a point on screen. x,y in NDC -1..1; null releases. */
    gaze(x,y){if(x==null||y==null){gz.on=false;return;}gz.on=true;gz.x=Math.max(-1,Math.min(1,x));gz.y=Math.max(-1,Math.min(1,y));},
    /** Today's flower cfg (from data.js): its colours are used for the painting. */
    setTodayFlower(cfg){todayFlower=cfg||null;},
    /** Lets her chase the butterfly in her idle rotation: fn() → Vector3 | null. */
    setChaseTarget(fn){chaseSource=fn||null;},
    /** Paints today's flower on an easel. Resolves with the painting (PNG dataURL), or null if interrupted. */
    paint(){return perform('paint');},
    /** Sits on the stool and reads a little book. */
    read(){return perform('read');},
    /** Runs after a target (fn() → Vector3|null, e.g. critters.getButterflyPos) for a few seconds. */
    chase(getTargetFn,{duration=4.5}={}){const fn=getTargetFn||chaseSource;return perform('chase',{duration},fn);},
    /** Sniff… achoo! */
    sneeze(){return perform('sneeze');},
    /** Big hello after a long time away: runs to the camera, jumps, waves both arms, shows a heart. */
    welcome(){return perform('welcome');},
    /** Polaroid: resolves (true) exactly when the flash goes off, so the caller can take stage.snapshot(). */
    polaroid(){return perform('polaroid');},
    /** A friendly wave (e.g. back at the giver). */
    wave(){return perform('wave');},
    /** Stops the running performance (its promise resolves null). */
    stopPerformance(){stopIdle();},
    /** Hold hands with the giver (used by createTogether). Resolves when she has waved and walked home (null if cut). */
    together(ctrl){return perform('together',{ctrl});},
    /** A few little hearts above her. */
    hearts(n=1){spawnHearts(n);},
    /** Where she sits on the stool, and the direction she faces there. */
    get seat(){return SEAT.clone();},
    get seatFace(){return FACE_OUT;},
    get home(){return HOME.clone();},
    /** World position of her lap while she sleeps on the stool (for the cat), else null. */
    get lap(){return sleepState==='asleep'&&!sleepAnim&&S.sit>.9?LAP:null;},
  };
}


// ─────────────────────────── the giver ───────────────────────────
// A second chibi in the same vinyl style: hoodie, trousers, sneakers. Neutral and customisable.

function giverMaterials(){
  const Ph=o=>new THREE.MeshPhysicalMaterial(o),St=o=>new THREE.MeshStandardMaterial(o);
  return{
    skin:Ph({color:0xf3cdb8,roughness:.55,sheen:.6,sheenColor:new THREE.Color(0xffc6b4),sheenRoughness:.6,clearcoat:.12,clearcoatRoughness:.6}),
    hair:St({vertexColors:true,color:0x3a2a2a,roughness:.38,side:THREE.DoubleSide}),
    hairCap:St({color:0x2a1d1d,roughness:.4}),
    curl:St({color:0x3a2a2a,roughness:.45}),
    top:Ph({color:0x8fb3d9,roughness:.82,sheen:1,sheenColor:new THREE.Color(0xffffff),sheenRoughness:.6,side:THREE.DoubleSide}),
    topDark:St({color:0x6d8db0,roughness:.8}),
    pants:St({color:0x4a4560,roughness:.75}),
    shoe:St({color:0xfaf7f2,roughness:.45}),
    sole:St({color:0xe7a6c2,roughness:.5}),
    eye:St({color:0x241618,roughness:.12}),
    shine:new THREE.MeshBasicMaterial({color:0xffffff}),
    line:St({color:0x3a2326,roughness:.6}),
    mouth:St({color:0xa85868,roughness:.4}),
    white:St({color:0xfffaf6,roughness:.6}),
    blush:new THREE.MeshBasicMaterial({color:0xff9fb0,transparent:true,opacity:.35,depthWrite:false}),
    enamel:Ph({color:0xc6b3ea,roughness:.25,metalness:.1,clearcoat:.9,clearcoatRoughness:.12}),
    brass:St({color:0xd6b07a,roughness:.28,metalness:.85}),
    water:new THREE.MeshPhysicalMaterial({color:0xc9f2ff,roughness:.05,transparent:true,opacity:.9,emissive:0x3aa7d8,emissiveIntensity:.6}),
  };
}

function buildGiver(M){
  const root=new THREE.Group();const body=new THREE.Group();root.add(body);
  const legs=[];
  for(const s of[-1,1]){
    const hip=new THREE.Group();hip.position.set(s*.078,.42,0);body.add(hip);
    capsuleBetween(hip,M.pants,[0,0,0],[0,-.17,0],.06);
    const knee=new THREE.Group();knee.position.set(0,-.18,0);hip.add(knee);
    capsuleBetween(knee,M.pants,[0,0,0],[0,-.15,0],.056);
    mesh(sphere(1,16,12),M.shoe,knee,[0,-.19,.03],[.07,.052,.108]);
    mesh(new THREE.CylinderGeometry(.07,.07,.018,16),M.sole,knee,[0,-.232,.03],[1,1,1.5]);
    legs.push({hip,knee});
  }
  // Hoodie: a soft, slightly boxy lathe with a hem band, kangaroo pocket, hood and drawstrings.
  const prof=[[0,.89],[.1,.88],[.14,.84],[.158,.75],[.165,.6],[.172,.47],[.176,.4],[.16,.37],[.0,.37]].map(([x,y])=>new THREE.Vector2(x,y));
  mesh(new THREE.LatheGeometry(prof,40),M.top,body);
  mesh(new THREE.TorusGeometry(.17,.017,8,40),M.topDark,body,[0,.39,0],null,[Math.PI/2,0,0]);
  mesh(new RoundedBoxGeometry(.19,.09,.03,2,.012),M.topDark,body,[0,.5,.162],null,[-.05,0,0]);
  mesh(sphere(1,20,12),M.top,body,[0,.85,-.1],[.15,.085,.095]);
  for(const s of[-1,1])capsuleBetween(body,M.white,[s*.032,.84,.135],[s*.036,.73,.16],.006);
  // Arms: hoodie sleeves with cuffs.
  const arms=[];
  for(const s of[-1,1]){
    const sh=new THREE.Group();sh.position.set(s*.162,.8,0);body.add(sh);
    mesh(sphere(1,14,10),M.top,sh,[0,-.01,0],[.06,.06,.06]);
    capsuleBetween(sh,M.top,[0,-.02,0],[0,-.15,0],.044);
    const el=new THREE.Group();el.position.set(0,-.16,0);sh.add(el);
    capsuleBetween(el,M.top,[0,0,0],[0,-.1,0],.041);
    mesh(new THREE.TorusGeometry(.038,.012,6,16),M.topDark,el,[0,-.115,0],null,[Math.PI/2,0,0]);
    const hand=new THREE.Group();hand.position.set(0,-.15,0);el.add(hand);
    mesh(sphere(1,14,10),M.skin,hand,[0,0,0],[.045,.05,.04]);
    arms.push({sh,el,hand,s});
  }
  // Head.
  const neck=new THREE.Group();neck.position.set(0,.88,0);body.add(neck);
  capsuleBetween(neck,M.skin,[0,-.02,0],[0,.05,0],.042);
  const head=new THREE.Group();head.position.set(0,.035,0);neck.add(head);
  mesh(sphere(1,40,28),M.skin,head,[0,.24,0],[.262,.25,.245]);
  for(const s of[-1,1])mesh(sphere(1,12,10),M.skin,head,[s*.255,.22,0],[.034,.048,.03]);
  // Calm almond eyes with one highlight, soft brows (different from Nesa's big glossy ones).
  const eyes=[];
  for(const s of[-1,1]){
    const e=new THREE.Group();e.position.set(s*.092,.205,.222);e.rotation.y=s*.28;head.add(e);
    mesh(sphere(1,16,12),M.eye,e,[0,0,0],[.03,.038,.014]);
    mesh(sphere(1,8,6),M.shine,e,[-s*.008,.014,.012],[.009,.01,.004]);
    eyes.push(e);
    capsuleBetween(head,M.line,[s*.06,.285,.23],[s*.125,.28,.205],.0065);
  }
  for(const s of[-1,1]){const b=mesh(new THREE.CircleGeometry(1,20),M.blush,head,[s*.155,.14,.205],[.04,.025,1],[0,s*.55,0]);b.castShadow=false;}
  mesh(sphere(1,10,8),M.skin,head,[0,.16,.248],[.016,.012,.011]);
  const smile=mesh(new THREE.TorusGeometry(.024,.004,6,16,Math.PI),M.mouth,head,[0,.112,.236],null,[0,0,Math.PI]);
  const mouthOpen=mesh(sphere(1,12,8),M.mouth,head,[0,.108,.236],[.022,.017,.01]);mouthOpen.visible=false;
  // Hair: a cap plus four switchable styles.
  mesh(new THREE.SphereGeometry(.276,40,20,0,Math.PI*2,0,Math.PI*.56),M.hairCap,head,[0,.255,-.012],[1,1.02,1.02],[-.38,0,0]);
  const styles={short:new THREE.Group(),long:new THREE.Group(),bun:new THREE.Group(),curly:new THREE.Group()};
  for(const k in styles)head.add(styles[k]);
  const fringe=(grp,len,sweep)=>{const geo=hairLock(len,.1,-.9,.9);
    for(let i=0;i<6;i++){const u=i/5-.5;const m=new THREE.Mesh(geo,M.hair);const a=u*1.8+sweep;
      m.position.set(Math.sin(a)*.2,.44-Math.abs(u)*.06,Math.cos(a)*.2+.02);m.rotation.set(Math.PI-.3,a+Math.PI,u*.4+sweep*.8);m.castShadow=true;grp.add(m);}};
  fringe(styles.short,.12,.25);
  { const side=hairLock(.13,.08,-.5,.8);for(const s of[-1,1]){const m=new THREE.Mesh(side,M.hair);m.position.set(s*.25,.36,.02);m.rotation.set(Math.PI-.1,s*-1.3,s*.1);styles.short.add(m);}}
  fringe(styles.long,.15,-.15);
  { const side=hairLock(.3,.1,-.35,.8),back=hairLock(.44,.15,.35,.6);
    for(const s of[-1,1]){const m=new THREE.Mesh(side,M.hair);m.position.set(s*.25,.36,.06);m.rotation.set(Math.PI-.08,s*-1.25,s*.1);m.castShadow=true;styles.long.add(m);}
    for(let i=0;i<7;i++){const a=Math.PI+(i/6-.5)*2.3;const m=new THREE.Mesh(back,M.hair);m.position.set(Math.sin(a)*.23,.38,Math.cos(a)*.23);m.rotation.set(Math.PI-.15,a+Math.PI,0);m.castShadow=true;styles.long.add(m);}}
  fringe(styles.bun,.11,.35);
  mesh(sphere(1,20,14),M.hairCap,styles.bun,[0,.5,-.13],[.11,.1,.1]);
  mesh(new THREE.TorusGeometry(.065,.014,8,20),M.topDark,styles.bun,[0,.45,-.1],null,[1.1,0,0]);
  { const n=30,im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.06,1),M.curl,n);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=V(1,1,1),p=V();
    for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.15,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.399963;
      p.set(Math.cos(a)*r,y,Math.sin(a)*r);if(p.z>.55&&p.y<.55)p.y=.55+(p.y-.55)*.2;      // keep the face clear
      p.multiplyScalar(.27).add(V(0,.27,-.01));sc.setScalar(.8+((i*37)%10)/25);m4.compose(p,q,sc);im.setMatrixAt(i,m4);}
    im.castShadow=true;styles.curly.add(im);}
  root.scale.setScalar(.9);
  return{root,body,legs,arms,neck,head,eyes,smile,mouthOpen,styles};
}

/**
 * The giver's avatar. Hidden until visit(): walks in from the left, waves at Nesa,
 * waters the bouquet with a small can, waves again and walks out.
 * look = {hair:'short'|'long'|'bun'|'curly', hairColor:'#hex', outfit:'#hex'}
 */
export function createGiver(scene,{look={}}={}){
  const M=giverMaterials();
  const g=buildGiver(M);g.root.visible=false;scene.add(g.root);
  const can=buildCan(M);can.group.scale.setScalar(.6);can.group.visible=false;scene.add(can.group);
  const DROPS=48;
  const dropMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.02,6,5),M.water,DROPS);dropMesh.frustumCulled=false;dropMesh.visible=false;scene.add(dropMesh);
  const drops=Array.from({length:DROPS},()=>({p:V(),v:V(),life:0,T:1,alive:false}));
  const dm=new THREE.Matrix4(),dq=new THREE.Quaternion(),ds=V(1,1,1),HIDE=V(0,-9,0),UPV=V(0,1,0);
  const tmp=V(),tmp2=V(),aim=V();
  const BQ=V(0,1.95,0);
  // The left side of the bouquet (Nesa keeps to the right).
  const START=V(-3.6,0,1.75),SPOT=V(-.95,0,1.3),EXIT=V(-3.8,0,2.05);
  const faceTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
  const G={pos:START.clone(),face:faceTo(START,SPOT),walk:0,wave:0,raise:0,pour:0,happy:0,carry:1};
  let seq=null,blinkAt=1,blinkT=-1,cur={hair:'short',hairColor:'#3a2a2a',outfit:'#8fb3d9'};
  // "Stay" mode (holding hands / sitting by sleeping Nesa): walk to a target and take poses from `pose`.
  let stay=null;const pose={hold:0,look:0,sit:0,phase:0,lookAt:V(),face:null};
  const ps={hold:0,look:0,sit:0,side:1};

  function setLook(l={}){cur={...cur,...l};
    for(const k in g.styles)g.styles[k].visible=k===(g.styles[cur.hair]?cur.hair:'short');
    const hc=new THREE.Color(cur.hairColor);M.hair.color.copy(hc);M.curl.color.copy(hc);M.hairCap.color.copy(hc).multiplyScalar(.75);
    const oc=new THREE.Color(cur.outfit);M.top.color.copy(oc);M.top.sheenColor.copy(oc).lerp(new THREE.Color(1,1,1),.6);M.topDark.color.copy(oc).multiplyScalar(.78);}
  setLook(look);

  function lerpAngle(a,b,t){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t;}

  function update(dt,t){
    if(!seq&&!g.root.visible)return;
    dt=Math.min(dt,.05);
    let walking=false;G.wave=0;G.happy=0;
    if(seq){seq.a+=dt;let a=seq.a,step=null;
      for(const s of seq.steps){if(a<s.d){step=s;break;}a-=s.d;}
      if(!step){const r=seq.resolve;seq=null;g.root.visible=false;can.group.visible=false;r&&r(true);return;}
      const q=clamp01(a/step.d);
      switch(step.k){
        case 'in':G.pos.lerpVectors(START,SPOT,ease(q)*.15+q*.85);G.face=faceTo(START,SPOT);walking=true;break;
        case 'turnN':G.face=lerpAngle(G.face,faceTo(SPOT,seq.nesa),1-Math.exp(-dt*7));break;
        case 'wave':G.face=lerpAngle(G.face,faceTo(SPOT,seq.nesa),1-Math.exp(-dt*7));G.wave=Math.min(1,Math.sin(q*Math.PI)*1.6);G.happy=.4;
          if(!step.fired&&q>.1){step.fired=true;seq.onWave&&seq.onWave();}break;
        case 'turnB':G.face=lerpAngle(G.face,faceTo(SPOT,ORIGIN0),1-Math.exp(-dt*7));break;
        case 'raise':G.face=faceTo(SPOT,ORIGIN0);G.raise=ease(q);break;
        case 'pour':G.raise=1;G.pour=Math.min(1,q*5)*Math.min(1,(1-q)*6);if(!step.fired&&q>.15){step.fired=true;seq.onPour&&seq.onPour();}break;
        case 'lower':G.raise=1-ease(q);G.pour=0;break;
        case 'turnC':tmp.set(seq.cam.x,0,seq.cam.z);G.face=lerpAngle(G.face,faceTo(SPOT,tmp),1-Math.exp(-dt*7));break;
        case 'wave2':tmp.set(seq.cam.x,0,seq.cam.z);G.face=lerpAngle(G.face,(faceTo(SPOT,tmp)+faceTo(SPOT,seq.nesa))/2,1-Math.exp(-dt*7));
          G.wave=Math.min(1,Math.sin(q*Math.PI)*1.6);G.happy=.6;if(!step.fired&&q>.1){step.fired=true;seq.onWave&&seq.onWave();}break;
        case 'out':G.pos.lerpVectors(SPOT,EXIT,ease(q)*.15+q*.85);G.face=faceTo(SPOT,EXIT);walking=true;break;
      }}
    else if(stay){
      if(stay.leaving){stay.la+=dt;const a=stay.la;
        if(a<.7){/* stand up */}
        else if(a<2.3){tmp.set(seqCam.x,0,seqCam.z);G.face=lerpAngle(G.face,faceTo(G.pos,tmp),1-Math.exp(-dt*7));G.wave=Math.min(1,Math.sin((a-.7)/1.6*Math.PI)*1.6);G.happy=.5;}
        else{if(!stay.from){stay.from=G.pos.clone();stay.dur=Math.max(.5,G.pos.distanceTo(EXIT)/1.05);}
          const q=(a-2.3)/stay.dur;G.pos.lerpVectors(stay.from,EXIT,Math.min(1,q));G.face=faceTo(stay.from,EXIT);walking=true;
          if(q>=1){const r=stay.resolve;stay=null;g.root.visible=false;r&&r(true);}}}
      else{tmp.copy(stay.target).sub(G.pos);tmp.y=0;const d=tmp.length();
        if(d>.04&&ps.sit<.05){G.pos.addScaledVector(tmp.divideScalar(d),Math.min(d,1.05*dt));G.face=lerpAngle(G.face,Math.atan2(tmp.x,tmp.z),1-Math.exp(-dt*8));walking=true;stay.arrived=false;}
        else{stay.arrived=true;let want;if(pose.face!=null)want=pose.face;else{tmp.set(seqCam.x,0,seqCam.z);want=faceTo(G.pos,tmp);}G.face=lerpAngle(G.face,want,1-Math.exp(-dt*6));}}}
    if(stay){const arrived=stay.arrived&&!stay.leaving,f=1-Math.exp(-dt*4);
      ps.hold+=((arrived?pose.hold:0)-ps.hold)*f;ps.look+=((stay.leaving?0:pose.look)-ps.look)*f;ps.sit+=((arrived?pose.sit:0)-ps.sit)*(1-Math.exp(-dt*4));
      g.root.updateMatrixWorld();g.root.worldToLocal(tmp2.copy(pose.lookAt));ps.side=tmp2.x>=0?1:-1;ps.yaw=Math.max(-.95,Math.min(.95,Math.atan2(tmp2.x,tmp2.z)));}
    else{ps.hold=ps.look=ps.sit=0;}
    if(walking)G.walk+=dt*9;
    // Pose.
    g.root.position.set(G.pos.x,Math.abs(Math.sin(G.walk))*.03*(walking?1:0)+G.happy*.03*Math.abs(Math.sin(t*8))-ps.sit*.3,G.pos.z);
    g.root.rotation.y=G.face;g.root.rotation.z=Math.sin(pose.phase)*.035*ps.hold;
    const br=Math.sin(t*2)*.012;g.body.scale.set(1+br*.5,1-br*.3,1+br*.5);
    g.legs.forEach((L,i)=>{const sw=walking?Math.sin(G.walk+i*Math.PI)*.55:0;L.hip.rotation.x=sw-ps.sit*1.5;L.knee.rotation.x=Math.max(0,-sw)*.6+ps.sit*(.25+i*.15);});
    g.body.rotation.x=-ps.sit*.1;
    g.arms.forEach(A=>{const swing=walking?Math.sin(G.walk+(A.s>0?Math.PI:0))*.45:0;
      let x=swing,z=A.s*.1,ex=-.2;
      if(A.s<0){x=lerp(swing*.3-.2,-2.05,G.raise);ex=lerp(-.35,-.25,G.raise);z=lerp(-.08,-.05,G.raise);}   // can hand
      else{x-=G.wave*2.75;z+=G.wave*(.25+.3*Math.sin(t*11));ex-=G.wave*.3;}
      if(stay){if(A.s<0){x=swing;ex=-.2;z=-.1;}
        x=lerp(x,-.45,ps.sit);ex=lerp(ex,-.6,ps.sit);
        if(ps.hold>0&&A.s===ps.side){x=lerp(x,-.15+Math.sin(pose.phase)*.12,ps.hold);z=lerp(z,A.s*.55,ps.hold);ex=lerp(ex,-.12,ps.hold);}}
      A.sh.rotation.x=x;A.sh.rotation.z=z;A.el.rotation.x=ex;});
    g.neck.rotation.x=Math.sin(t*.8)*.03-G.raise*.25+ps.sit*.08;g.neck.rotation.z=Math.sin(t*.6)*.04+(ps.sit>.5?ps.side*.12*ps.look:0);
    g.neck.rotation.y+=((stay?ps.yaw*ps.look:0)-g.neck.rotation.y)*(1-Math.exp(-dt*5));
    if(t>blinkAt){blinkT=t;blinkAt=t+2.4+Math.random()*3;}
    const b=t-blinkT,bl=b<.14?1-Math.sin(b/.14*Math.PI)*.92:1;
    g.eyes.forEach(e=>e.scale.y=Math.min(bl,G.happy>.5?.45:1));
    g.smile.visible=G.happy<.5&&G.pour<.3;g.mouthOpen.visible=!g.smile.visible;
    // Can in the left hand (not while just staying).
    can.group.visible=!!seq;
    g.arms[0].hand.getWorldPosition(tmp);
    can.group.position.copy(tmp).add(tmp2.set(0,lerp(-.17,.05,G.raise),0));
    tmp2.set(Math.sin(G.face),0,Math.cos(G.face));can.group.position.addScaledVector(tmp2,.08*G.raise);
    can.group.rotation.set(G.pour*.75,G.face,0,'YXZ');
    // Aimed water: each drop flies a ballistic arc into the near side of the bouquet.
    let spawn=G.pour>.3?2:0,any=false;
    can.tip.getWorldPosition(tmp);
    for(let i=0;i<DROPS;i++){const d=drops[i];
      if(!d.alive&&spawn>0){spawn--;d.alive=true;d.life=0;d.p.copy(tmp);
        aim.set(G.pos.x,0,G.pos.z).normalize().multiplyScalar(.75).add(BQ);aim.x+=(Math.random()-.5)*.6;aim.y+=(Math.random()-.5)*.35;aim.z+=(Math.random()-.5)*.6;
        const dx=aim.x-tmp.x,dz=aim.z-tmp.z,D=Math.hypot(dx,dz),T=Math.max(.35,D/1.7);d.T=T;
        d.v.set(dx/T,(aim.y-tmp.y)/T+.5*7.5*T,dz/T);}
      if(d.alive){d.life+=dt;d.v.y-=7.5*dt;d.p.addScaledVector(d.v,dt);if(d.life>d.T||d.p.y<.03)d.alive=false;}
      if(d.alive){any=true;dq.setFromUnitVectors(UPV,tmp2.copy(d.v).normalize());dm.compose(d.p,dq,ds.set(1,1+Math.min(1.6,d.v.length()*.3),1));}
      else dm.compose(HIDE,dq.identity(),ds.set(0,0,0));
      dropMesh.setMatrixAt(i,dm);}
    dropMesh.visible=any;if(any||G.pour>0)dropMesh.instanceMatrix.needsUpdate=true;
  }
  const ORIGIN0=V(0,0,0),seqCam=V(0,3.3,9.6);

  return{
    root:g.root,
    get busy(){return!!seq;},
    /** In stay mode (together / sitting by Nesa)? */
    get staying(){return!!stay;},
    get arrived(){return!!(stay&&stay.arrived&&!stay.leaving);},
    /** Walk in (or over) to `target` and stay there. Returns false while a visit runs. */
    stay(target,{cameraPos=null}={}){if(seq)return false;if(cameraPos)seqCam.copy(cameraPos);
      if(!stay||stay.leaving){if(stay&&stay.leaving){stay.resolve&&stay.resolve(null);}
        if(!g.root.visible){G.pos.copy(START);G.face=faceTo(START,target);}
        stay={target:target.clone(),arrived:false,leaving:false};g.root.visible=true;}
      else stay.target.copy(target);
      return true;},
    /** Pose while staying: {hold 0..1, look 0..1, sit 0..1, phase (shared sway phase), lookAt:Vector3, face:angle|null}. */
    setPose(p={}){for(const k of['hold','look','sit','phase'])if(p[k]!=null)pose[k]=p[k];if(p.lookAt)pose.lookAt.copy(p.lookAt);if('face' in p)pose.face=p.face;},
    /** Wave and walk out. Resolves true when gone. */
    leave(){if(!stay)return Promise.resolve(true);if(stay.leaving)return stay.promise;
      stay.leaving=true;stay.la=0;stay.from=null;stay.promise=new Promise(r=>{stay.resolve=r;});return stay.promise;},
    setLook,
    get look(){return{...cur};},
    /**
     * Walk in, wave at Nesa, (water), wave, walk out. Resolves true when gone (null if already visiting).
     * opts: {water=true, nesaPos:Vector3, cameraPos:Vector3, onWave(), onPour()}
     */
    visit({water=true,nesaPos=null,cameraPos=null,onWave=null,onPour=null}={}){
      if(seq||stay)return Promise.resolve(null);
      return new Promise(resolve=>{
        const steps=[{k:'in',d:2.8},{k:'turnN',d:.45},{k:'wave',d:1.9},{k:'turnB',d:.5}];
        if(water)steps.push({k:'raise',d:.7},{k:'pour',d:2.6},{k:'lower',d:.5});
        steps.push({k:'turnC',d:.45},{k:'wave2',d:1.6},{k:'out',d:2.9});
        seq={a:0,steps,resolve,onWave,onPour,nesa:(nesaPos||V(.94,0,1.67)).clone().setY(0),cam:(cameraPos||V(0,3.3,9.6)).clone()};
        G.pos.copy(START);G.face=faceTo(START,SPOT);G.raise=0;G.pour=0;
        g.root.visible=true;can.group.visible=true;
      });
    },
    /** Hit test (tap on the giver): distance along the ray or null. */
    hit(ray){if(!g.root.visible)return null;g.root.getWorldPosition(tmp);tmp.y+=.5;return ray.distanceSqToPoint(tmp)<.4*.4?ray.origin.distanceTo(tmp):null;},
    update,
  };
}


// ─────────────────────────── together (both online) ───────────────────────────
/**
 * When the giver and Nesa are both online: the giver walks in, they meet to the left of the bouquet facing the
 * camera and hold hands with a shared sway, glancing at each other with a little heart now and then.
 * If Nesa is asleep the giver sits quietly beside her stool instead of waking her.
 * set(on) is debounced (presence flickers). Call update(dt,t) every frame (after giver.update is fine).
 */
export function createTogether(nesa,giver,{onDelay=1500,offDelay=4000,cameraPos=null}={}){
  const NESA_SPOT=V(-.5,0,1.65),GIVER_SPOT=V(-1.02,0,1.6);
  const sitSpot=V();{const S=nesa.seat,L=Math.hypot(S.x,S.z)||1,ux=S.x/L,uz=S.z/L;sitSpot.set(S.x+ux*.38-uz*.36,0,S.z+uz*.38+ux*.36);}   // front-right of her stool, clear of the can
  let want=false,changedAt=0,active=false,mode='idle',ctrl=null,phase=0,nextLook=0,lookAt=-1,heartAt=0,leaving=null,lastT=0;
  function begin(){active=true;leaving=null;nextLook=lastT+3;heartAt=lastT+4;}
  function end(){active=false;mode='idle';const c=ctrl;ctrl=null;if(c)c.leave=true;
    const p=giver.leave();leaving=p;p.then(()=>{if(leaving===p)leaving=null;});}
  return{
    /** Presence of both: true / false (debounced). */
    set(on){on=!!on;if(on!==want){want=on;changedAt=performance.now();}},
    /** Same, without the debounce (tests / admin). */
    force(on){want=!!on;changedAt=-1e9;},
    get state(){return{want,active,mode,leaving:!!leaving};},
    update(dt,t){
      lastT=t;
      const stable=performance.now()-changedAt>=(want?onDelay:offDelay);
      if(stable){if(want&&!active&&!giver.busy)begin();else if(!want&&active)end();}
      if(!active)return;
      phase+=dt*1.4;
      const asleep=nesa.phase==='asleep'&&nesa.performing!=='together';
      if(asleep){
        // Don't wake her: sit on the floor beside the stool, head tilted towards her.
        if(ctrl){ctrl.leave=true;ctrl=null;}
        mode='sit';giver.stay(sitSpot,{cameraPos});
        giver.setPose({sit:1,hold:0,look:.9,phase,lookAt:nesa.root.position,face:null});
        if(giver.arrived&&t>heartAt){heartAt=t+9;nesa.hearts(1);}
        return;
      }
      mode='meet';giver.stay(GIVER_SPOT,{cameraPos});
      if(!nesa.busy&&nesa.performing!=='together'&&nesa.phase==='awake'){
        ctrl={spot:NESA_SPOT,partner:giver.root.position,hold:0,look:0,phase,heart:0,leave:false,nesaArrived:false};
        nesa.together(ctrl);
      }
      if(nesa.busy){   // watering (or a visit step) in progress: wait, watching her
        giver.setPose({hold:0,look:1,sit:0,phase,lookAt:nesa.root.position,face:null});return;}
      if(!ctrl)return;
      ctrl.phase=phase;
      const both=ctrl.nesaArrived&&giver.arrived&&nesa.performing==='together';
      ctrl.hold=both?1:0;
      let look=0;
      if(both){if(lookAt<0&&t>nextLook){lookAt=t;}
        if(lookAt>=0){const a=t-lookAt;look=a<1.9?1:0;if(a>.7&&!ctrl._h){ctrl._h=true;ctrl.heart++;}
          if(a>=1.9){lookAt=-1;ctrl._h=false;nextLook=t+4+Math.random()*3.5;}}}
      ctrl.look=look;
      giver.setPose({hold:ctrl.hold,look,sit:0,phase,lookAt:nesa.root.position,face:null});
    },
    dispose(){if(active)end();},
  };
}


// ─────────────────────────── a light Nesa figure (for other scenes, e.g. her little house) ───────────────────────────
/** {root, set({sit, sleep}), wave(), giggle(), update(dt,t), dispose()} — no stool, can or water. */
export function createNesaFigure({look={}}={}){
  const M=materials();const n=buildNesa(M);
  const hc=new THREE.Color(LOOKS.hair[look.hair]?.[0]||LOOKS.hair.dark[0]);M.hair.color.copy(hc);M.hairCap.color.copy(hc).multiplyScalar(.72);
  const dc=new THREE.Color(LOOKS.dress[look.dress]?.[0]||LOOKS.dress.pink[0]);M.dress.color.copy(dc);M.dress.sheenColor.copy(dc).lerp(new THREE.Color(1,1,1),.6);M.dressDark.color.copy(dc).multiplyScalar(.78);
  const S={sit:0,sleep:0,tSit:0,tSleep:0,wave:-1,gig:-1};let blinkAt=1,blinkT=-1;
  function update(dt,t){
    S.sit+=(S.tSit-S.sit)*(1-Math.exp(-dt*4));S.sleep+=(S.tSleep-S.sleep)*(1-Math.exp(-dt*2));
    let wave=0,happy=0;
    if(S.wave>=0){S.wave+=dt;wave=Math.min(1,Math.sin(Math.min(1,S.wave/2)*Math.PI)*1.6);if(S.wave>2)S.wave=-1;}
    if(S.gig>=0){S.gig+=dt;happy=Math.sin(Math.min(1,S.gig/1.3)*Math.PI);if(S.gig>1.3)S.gig=-1;}
    const br=Math.sin(t*(S.sleep>.5?1.2:2.1))*(S.sleep>.5?.02:.012);
    n.body.scale.set(1+br*.5,1-br*.3,1+br*.5);n.body.rotation.x=-S.sit*.12;n.body.position.y=happy*.08*Math.abs(Math.sin(t*9));
    n.legs.forEach((L,i)=>{L.hip.rotation.x=-S.sit*1.5;L.knee.rotation.x=S.sit*(1.45+Math.sin(t*1.3+i)*.08*(1-S.sleep));});
    n.arms.forEach(A=>{let x=lerp(0,-.5,S.sit)-happy*2.4,z=A.s*(.12+happy*.4),ex=lerp(-.2,-.7,S.sit);
      if(A.s>0){x=lerp(x,-2.75,wave);z+=wave*(.25+.3*Math.sin(t*11));ex-=wave*.3;}
      A.sh.rotation.x=x;A.sh.rotation.z=z;A.el.rotation.x=ex;});
    n.neck.rotation.x=Math.sin(t*.8)*.03+S.sleep*.42;n.neck.rotation.z=Math.sin(t*.6)*.05+S.sleep*.22;n.neck.rotation.y=Math.sin(t*.37)*.25*(1-S.sleep);
    n.hairLocks.forEach((h,i)=>{h.m.rotation.x=h.base.x+Math.sin(t*1.7+i)*.03*h.k;});
    if(t>blinkAt){blinkT=t;blinkAt=t+2.2+Math.random()*3;}
    const b=t-blinkT,bl=b<.14?1-Math.sin(b/.14*Math.PI)*.92:1;
    n.eyes.forEach(e=>e.scale.y=Math.min(bl,1-Math.max(S.sleep,happy>.2?.65:0)*.9));
    const open=happy>.2;n.smile.visible=!open;n.mouthOpen.visible=open;
  }
  return{root:n.root,
    set({sit,sleep}={}){if(sit!=null)S.tSit=sit;if(sleep!=null)S.tSleep=sleep;},
    wave(){S.wave=0;},giggle(){S.gig=0;},
    hit(ray,tmp=new THREE.Vector3()){n.root.getWorldPosition(tmp);tmp.y+=.45*n.root.scale.y/.88;return ray.distanceSqToPoint(tmp)<.35*.35?ray.origin.distanceTo(tmp):null;},
    update,
    dispose(){n.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();}});Object.values(M).forEach(m=>m.dispose&&m.dispose());},
  };
}
