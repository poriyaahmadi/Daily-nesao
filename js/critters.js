// Little visitors: a butterfly and a bee that visit the flowers, a ladybug that
// crawls on a petal, and Nesa's cat. Same rounded vinyl-toy style as Nesa.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp01=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp01(t);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);
const DOME_C=V(0,1.98,0);
const P=o=>new THREE.MeshPhysicalMaterial(o);

function mesh(geo,mat,parent,pos=[0,0,0],scale=null,rot=null){
  const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);if(rot)m.rotation.set(...rot);
  m.castShadow=true;parent.add(m);return m;
}
const sphere=(r=1,w=20,h=14)=>new THREE.SphereGeometry(r,w,h);
function capsuleBetween(parent,mat,a,b,r,seg=10){
  const A=V(...a),B=V(...b),d=B.clone().sub(A);
  const m=mesh(new THREE.CapsuleGeometry(r,Math.max(.001,d.length()),4,seg),mat,parent,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);
  m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;
}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function hitSphere(parent,r){const m=new THREE.Mesh(new THREE.SphereGeometry(r,8,6),new THREE.MeshBasicMaterial());m.visible=false;parent.add(m);return m;}
function spriteTex(draw){return canvasTex(64,64,(x)=>draw(x));}
const heartTex=()=>spriteTex(x=>{x.fillStyle='#ff8fb0';x.beginPath();x.moveTo(32,54);x.bezierCurveTo(4,34,10,8,32,20);x.bezierCurveTo(54,8,60,34,32,54);x.fill();});
const noteTex=()=>spriteTex(x=>{x.fillStyle='#ffe2ee';x.font='bold 46px serif';x.textAlign='center';x.textBaseline='middle';x.fillText('♪',32,34);});
const zTex=()=>spriteTex(x=>{x.fillStyle='rgba(235,228,255,.95)';x.font='bold 40px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('z',32,34);});

/** Bake each group's static child meshes into one mesh per material (fewer draw calls). */
function mergeStatic(group,keep=new Set()){
  const kids=[...group.children];
  const byMat=new Map();
  for(const c of kids){
    if(c.isMesh&&!keep.has(c)&&c.visible){const k=c.material.uuid;if(!byMat.has(k))byMat.set(k,[]);byMat.get(k).push(c);}
    else if(!c.isMesh)mergeStatic(c,keep);
  }
  for(const list of byMat.values()){
    if(list.length<2)continue;
    const geos=list.map(m=>{m.updateMatrix();let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      for(const n of Object.keys(g.attributes))if(!['position','normal','uv'].includes(n))g.deleteAttribute(n);
      if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
      return g.applyMatrix4(m.matrix);});
    const merged=mergeGeometries(geos,false);if(!merged)continue;
    const mm=new THREE.Mesh(merged,list[0].material);mm.castShadow=true;mm.receiveShadow=list[0].receiveShadow;
    list.forEach(m=>group.remove(m));group.add(mm);
  }
}

// ─────────────────────────── butterfly ───────────────────────────
const WING_PALETTES=[
  ['#ffd9ea','#f4a8cc','#b78ae6','#3e2652'],
  ['#fff3d6','#ffc98f','#f08a6b','#4a2a22'],
  ['#e3f4ff','#a9d4ff','#7d8df0','#26305a'],
];
function wingTexture([c0,c1,c2,edge]){
  return canvasTex(256,256,(x,s)=>{
    const fore=new Path2D();fore.moveTo(4,124);fore.bezierCurveTo(30,60,120,8,210,10);fore.bezierCurveTo(252,14,248,62,222,92);fore.bezierCurveTo(190,120,120,130,4,132);fore.closePath();
    const hind=new Path2D();hind.moveTo(4,132);hind.bezierCurveTo(80,128,176,138,190,178);hind.bezierCurveTo(204,218,160,250,108,242);hind.bezierCurveTo(58,234,20,192,4,140);hind.closePath();
    for(const w of[hind,fore]){
      const g=x.createRadialGradient(0,128,8,0,128,250);g.addColorStop(0,c0);g.addColorStop(.45,c1);g.addColorStop(.85,c2);g.addColorStop(1,edge);
      x.fillStyle=g;x.fill(w);
      x.save();x.clip(w);
      // Veins.
      x.strokeStyle='rgba(40,20,50,.28)';x.lineWidth=2;
      for(let i=0;i<7;i++){const a=-1.25+i*.36;x.beginPath();x.moveTo(4,130);x.quadraticCurveTo(90*Math.cos(a)+20,130+90*Math.sin(a),260*Math.cos(a),130+260*Math.sin(a));x.stroke();}
      // Dark margin with pale dots.
      x.lineWidth=16;x.strokeStyle=edge;x.stroke(w);
      x.restore();
    }
    x.fillStyle='rgba(255,255,255,.9)';
    [[196,22,5],[224,34,4.5],[232,58,4],[214,84,3.5],[180,196,4.5],[160,226,4],[124,236,3.5],[184,170,3.5]].forEach(([px,py,r])=>{x.beginPath();x.arc(px,py,r,0,7);x.fill();});
    // Eye-spot on the hind wing.
    const e=x.createRadialGradient(118,192,0,118,192,22);e.addColorStop(0,'#fffaf0');e.addColorStop(.35,'#ffcf6e');e.addColorStop(.7,edge);e.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=e;x.beginPath();x.arc(118,192,22,0,7);x.fill();
  });
}
function makeButterfly(){
  const g=new THREE.Group();
  const dark=P({color:0x2d1e26,roughness:.5,sheen:.6,sheenColor:new THREE.Color(0x8a6a7a)});
  capsuleBetween(g,dark,[0,0,-.055],[0,0,.04],.011);
  mesh(sphere(.016,12,10),dark,g,[0,.002,.058]);
  for(const s of[-1,1]){capsuleBetween(g,dark,[s*.006,.01,.066],[s*.035,.05,.12],.0022,4);mesh(sphere(.006,8,6),dark,g,[s*.035,.05,.12]);}
  const textures=WING_PALETTES.map(wingTexture);
  const wingMat=new THREE.MeshStandardMaterial({map:textures[0],alphaTest:.4,side:THREE.DoubleSide,roughness:.55,emissive:0xffffff,emissiveMap:textures[0],emissiveIntensity:.18});
  const wingGeo=new THREE.PlaneGeometry(.22,.22).translate(.11,0,0).rotateX(Math.PI/2);
  const wings=[];
  for(const s of[-1,1]){const piv=new THREE.Group();piv.position.set(s*.006,.004,0);g.add(piv);
    const w=new THREE.Mesh(wingGeo,wingMat);w.scale.x=s;w.castShadow=true;piv.add(w);wings.push({piv,s});}
  mergeStatic(g);
  const hit=hitSphere(g,.16);
  g.scale.setScalar(1.6);
  return{group:g,wings,hit,setPalette(i){wingMat.map=textures[i];wingMat.emissiveMap=textures[i];wingMat.needsUpdate=true;}};
}

// ─────────────────────────── bee ───────────────────────────
function makeBee(){
  const g=new THREE.Group();
  const stripes=canvasTex(64,64,(x,w,h)=>{x.fillStyle='#ffc93c';x.fillRect(0,0,w,h);x.fillStyle='#2a1c14';for(const[a,b]of[[.42,.52],[.6,.7],[.78,.88]])x.fillRect(0,a*h,w,(b-a)*h);x.fillRect(0,.95*h,w,.05*h);});
  const fuzz=P({map:stripes,roughness:.85,sheen:1,sheenRoughness:.8,sheenColor:new THREE.Color(0xfff0b0)});
  const black=P({color:0x2a1c14,roughness:.6,sheen:.8,sheenColor:new THREE.Color(0x7a6040)});
  const body=mesh(sphere(1,20,16),fuzz,g,[0,0,-.012],[.034,.034,.05],[-Math.PI/2,0,0]);
  mesh(sphere(.026,16,12),P({color:0xffd24a,roughness:.85,sheen:1,sheenColor:new THREE.Color(0xfff6c8)}),g,[0,.004,.035]);
  mesh(sphere(.02,14,10),black,g,[0,.004,.064]);
  const eyeM=P({color:0x120a08,roughness:.1,clearcoat:1});
  for(const s of[-1,1]){mesh(sphere(.008,10,8),eyeM,g,[s*.012,.01,.076]);capsuleBetween(g,black,[s*.006,.02,.074],[s*.018,.045,.095],.002,4);}
  mesh(new THREE.ConeGeometry(.006,.018,8),black,g,[0,-.002,-.066],null,[-Math.PI/2,0,0]);
  const wingMat=new THREE.MeshPhysicalMaterial({color:0xeef8ff,transparent:true,opacity:.42,roughness:.1,side:THREE.DoubleSide,depthWrite:false,iridescence:.6});
  const wingGeo=new THREE.CircleGeometry(1,16).scale(.05,.028,1).translate(.045,0,0).rotateX(-Math.PI/2);
  const wings=[];
  for(const s of[-1,1]){const piv=new THREE.Group();piv.position.set(s*.01,.03,.02);piv.rotation.y=s*-.35;g.add(piv);const w=new THREE.Mesh(wingGeo,wingMat);w.scale.x=s;piv.add(w);wings.push({piv,s});}
  mergeStatic(g,new Set([body]));
  const hit=hitSphere(g,.13);
  g.scale.setScalar(1.7);
  return{group:g,wings,hit,body};
}

// ─────────────────────────── ladybug ───────────────────────────
function makeLadybug(){
  const g=new THREE.Group();const r=.032;
  const red=P({color:0xe0262b,roughness:.18,clearcoat:1,clearcoatRoughness:.05});
  const black=P({color:0x16100f,roughness:.3,clearcoat:.6});
  const white=P({color:0xfaf4ee,roughness:.4});
  mesh(sphere(1,16,10),black,g,[0,r*.25,0],[r*.92,r*.45,r*1.05]);
  const head=mesh(sphere(1,14,10),black,g,[0,r*.35,r*.95],[r*.55,r*.42,r*.45]);
  for(const s of[-1,1])mesh(sphere(r*.13,8,6),white,g,[s*r*.28,r*.55,r*.98]);
  const elytra=[];
  for(const s of[-1,1]){
    const piv=new THREE.Group();piv.position.set(0,r*.3,r*.55);g.add(piv);
    const geo=new THREE.SphereGeometry(r,20,12,s>0?Math.PI/2:-Math.PI/2,Math.PI,0,Math.PI/2);
    geo.translate(0,0,-r*.55);
    const e=mesh(geo,red,piv,[0,0,0],[1,.78,1.08]);e.material=red;
    [[.45,.35,-.25],[.55,.55,-.8],[.2,.7,-.5],[.38,.12,-1.2]].forEach(([dx,dy,dz])=>{
      const n=V(s*dx,dy,dz*.6).normalize();const d=mesh(sphere(r*.16,8,6),black,piv,[n.x*r,n.y*r*.78,-r*.55+n.z*r*1.08],[1,.35,1]);d.quaternion.setFromUnitVectors(V(0,1,0),n);});
    elytra.push({piv,s});
  }
  const wingMat=new THREE.MeshBasicMaterial({color:0xf3e9e0,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false});
  const wingGeo=new THREE.PlaneGeometry(.06,.03).translate(.03,0,-.01).rotateX(-Math.PI/2);
  const wings=[];
  for(const s of[-1,1]){const piv=new THREE.Group();piv.position.set(0,r*.35,0);g.add(piv);const w=new THREE.Mesh(wingGeo,wingMat);w.scale.x=s;piv.add(w);piv.visible=false;wings.push({piv,s});}
  mergeStatic(g);
  const hit=hitSphere(g,.12);
  g.scale.setScalar(2.1);
  return{group:g,elytra,wings,hit,head};
}

// ─────────────────────────── cat ───────────────────────────
function makeCat(){
  const M={
    fur:P({color:0xf0a868,roughness:.55,sheen:.9,sheenColor:new THREE.Color(0xffd7a8),sheenRoughness:.5,clearcoat:.12,clearcoatRoughness:.6}),
    cream:P({color:0xfff1e2,roughness:.55,sheen:.8,sheenColor:new THREE.Color(0xffffff),clearcoat:.1}),
    pink:P({color:0xf59aac,roughness:.4,clearcoat:.4}),
    eye:P({color:0x2b2a1a,roughness:.06,clearcoat:1,clearcoatRoughness:.03}),
    iris:P({color:0x8fbf5a,roughness:.1,clearcoat:1}),
    shine:new THREE.MeshBasicMaterial({color:0xffffff}),
    line:new THREE.MeshStandardMaterial({color:0x4a2d22,roughness:.6}),
    stripe:P({color:0xd9864a,roughness:.55,sheen:.6,sheenColor:new THREE.Color(0xffc890)}),
  };
  const root=new THREE.Group();
  const hop=new THREE.Group();root.add(hop);
  const pivot=new THREE.Group();pivot.position.set(0,.11,-.1);hop.add(pivot);
  // Torso.
  mesh(sphere(1,28,20),M.fur,pivot,[0,.04,.1],[.125,.115,.19]);
  mesh(sphere(1,20,14),M.cream,pivot,[0,.0,.16],[.09,.085,.12]);
  for(const z of[.0,.07,.14])mesh(new THREE.TorusGeometry(.105,.012,6,20,Math.PI*.7),M.stripe,pivot,[0,.06,z],[1,1,.8],[0,Math.PI/2,Math.PI*.15+Math.PI/2]);
  // Haunches.
  for(const s of[-1,1])mesh(sphere(1,18,12),M.fur,pivot,[s*.075,-.005,.0],[.06,.075,.085]);
  const backPaws=[-1,1].map(s=>mesh(sphere(1,12,8),M.cream,pivot,[s*.07,-.095,.04],[.035,.022,.05]));
  // Front legs.
  const front=[];
  for(const s of[-1,1]){const g=new THREE.Group();g.position.set(s*.055,.0,.22);pivot.add(g);
    capsuleBetween(g,M.fur,[0,0,0],[0,-.085,0],.026);mesh(sphere(1,12,8),M.cream,g,[0,-.1,.012],[.03,.022,.038]);front.push(g);}
  const backLegs=[];
  // Tail: a chain of segments.
  const tail=[];let parent=pivot;let pos=[0,.06,-.07];
  for(let i=0;i<6;i++){const seg=new THREE.Group();seg.position.set(...pos);parent.add(seg);
    const r=.022-i*.0015;capsuleBetween(seg,i===5?M.stripe:M.fur,[0,0,0],[0,.055,0],r,8);tail.push(seg);parent=seg;pos=[0,.055,0];}
  // Head.
  const neck=new THREE.Group();neck.position.set(0,.13,.24);pivot.add(neck);
  const head=new THREE.Group();neck.add(head);
  mesh(sphere(1,32,22),M.fur,head,[0,.05,0],[.125,.11,.11]);
  for(const s of[-1,1])mesh(sphere(1,14,10),M.cream,head,[s*.03,.018,.085],[.038,.03,.03]);
  mesh(sphere(1,14,10),M.cream,head,[0,.0,.075],[.04,.025,.03]);
  mesh(sphere(1,10,8),M.pink,head,[0,.04,.106],[.013,.009,.008]);
  const mouth=mesh(sphere(1,10,8),M.pink,head,[0,.004,.1],[.016,.014,.008]);mouth.visible=false;
  for(const s of[-1,1])capsuleBetween(head,M.line,[0,.028,.104],[s*.016,.018,.1],.0022,4);
  // Ears.
  const ears=[];
  for(const s of[-1,1]){const g=new THREE.Group();g.position.set(s*.07,.135,.0);g.rotation.set(-.15,0,s*-.35);head.add(g);
    mesh(new THREE.ConeGeometry(.045,.075,16),M.fur,g,[0,.03,0]);mesh(new THREE.ConeGeometry(.028,.05,12),M.pink,g,[0,.024,.016],null,[.1,0,0]);ears.push(g);}
  // Stripes on the forehead.
  for(const x of[-.025,0,.025])capsuleBetween(head,M.stripe,[x,.15,.03],[x*1.3,.12,.085],.008,4);
  // Big glossy eyes.
  const eyes=[];
  for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*.05,.065,.088);e.rotation.y=s*.3;head.add(e);
    mesh(sphere(1,18,12),M.eye,e,[0,0,0],[.026,.032,.014]);
    mesh(sphere(1,14,10),M.iris,e,[0,-.002,.006],[.018,.024,.01]);
    mesh(sphere(1,10,8),M.eye,e,[0,-.002,.01],[.007,.018,.006]);
    mesh(sphere(1,8,6),M.shine,e,[-s*.008,.012,.013],[.008,.009,.004]);
    eyes.push(e);}
  // Whiskers.
  for(const s of[-1,1])for(const k of[-1,0,1])capsuleBetween(head,M.cream,[s*.06,.02+k*.008,.085],[s*.14,.03+k*.022,.07],.0016,3);
  mergeStatic(root,new Set([mouth,...backPaws]));
  root.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  const hit=hitSphere(root,.24);hit.position.y=.2;
  root.scale.setScalar(1.05);
  return{root,hop,pivot,front,backPaws,tail,neck,head,ears,eyes,mouth,hit};
}

// ─────────────────────────── yarn ball ───────────────────────────
function makeYarn(){
  const g=new THREE.Group();const r=.06;
  const tex=canvasTex(128,64,(x,w,h)=>{x.fillStyle='#f39bb7';x.fillRect(0,0,w,h);
    x.lineWidth=2.2;for(let i=0;i<46;i++){x.strokeStyle=i%3?'rgba(255,214,226,.85)':'rgba(190,80,120,.55)';x.beginPath();
      const y0=Math.random()*h,a=(Math.random()-.5)*1.6;x.moveTo(0,y0);x.bezierCurveTo(w*.33,y0+a*30,w*.66,y0-a*30,w,y0+a*10);x.stroke();}});
  const mat=P({map:tex,roughness:.9,sheen:1,sheenColor:new THREE.Color(0xffd6e4),sheenRoughness:.7});
  const ball=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),mat);ball.position.y=r;ball.castShadow=true;g.add(ball);
  // A loose strand trailing on the floor.
  const tail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,.01,0),V(-.06,.004,.05),V(-.12,.004,.03),V(-.2,.004,.08)]),12,.0045,4),mat);
  g.add(tail);
  return{group:g,ball,tail,r};
}

// ─────────────────────────── controller ───────────────────────────
export function createCritters(scene,camera,{getSpots=()=>[],getNesa=()=>null,lowPower=false}={}){
  const root=new THREE.Group();root.name='critters';scene.add(root);
  const enabled={butterfly:true,bee:true,ladybug:true,cat:true};
  let night=false;

  const bf=makeButterfly();root.add(bf.group);bf.group.visible=false;
  const bee=makeBee();root.add(bee.group);bee.group.visible=false;
  const lb=makeLadybug();root.add(lb.group);lb.group.visible=false;
  const cat=makeCat();root.add(cat.root);
  const yarn=makeYarn();root.add(yarn.group);
  // Cat identity: name (shown in a bubble by the app) and age 0..1 (kitten → grown).
  let catName='پشمک',catAge=1,nesaSeat=null;

  // Sprites (hearts, notes, z's).
  const tex={heart:heartTex(),note:noteTex(),z:zTex()};
  const sprites=Array.from({length:8},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.heart,transparent:true,depthWrite:false}));s.visible=false;root.add(s);return{s,t:0,life:1,v:V()};});
  function puff(kind,pos,{vy=.35,life=1.4,size=.09,spread=.08}={}){const sp=sprites.find(p=>!p.s.visible);if(!sp)return;
    sp.s.material.map=tex[kind];sp.s.material.needsUpdate=true;sp.s.visible=true;sp.t=0;sp.life=life;sp.size=size;
    sp.s.position.copy(pos).add(V(rand(-spread,spread),0,rand(-spread,spread)));sp.v.set(rand(-.05,.05),vy,0);}

  // Shared flight state for the flying visitors.
  const flyer=(obj,kind)=>({obj,kind,active:false,state:'off',pos:V(),vel:V(),target:V(),spot:null,timer:0,visits:0,exit:V(),flap:0,open:0});
  const B=flyer(bf,'butterfly'),E=flyer(bee,'bee'),L=flyer(lb,'ladybug');
  const flyers=[B,E,L];
  const farPoint=()=>{const a=rand(0,Math.PI*2);return V(Math.cos(a)*5.5,rand(2.6,4.2),Math.sin(a)*5.5-1);};
  const wanderPoint=()=>{const a=rand(-.4,Math.PI+.4);const r=rand(1.4,2.3);return V(Math.cos(a)*r,rand(1.9,3.3),Math.sin(a)*r*.9+.3);};
  function pickSpot(){
    let spots=getSpots()||[];if(!spots.length){
      // Fallback: a dome of points.
      spots=[];for(let i=0;i<20;i++){const th=Math.sqrt(Math.random())*1.0,ph=Math.random()*Math.PI*2;const n=V(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));spots.push({pos:DOME_C.clone().addScaledVector(n,1.3),normal:n});}}
    // Prefer spots facing the camera so the visit is visible.
    const cam=V(camera.position.x,0,camera.position.z).normalize();
    let best=null,bs=-9;for(let i=0;i<8;i++){const s=spots[Math.floor(Math.random()*spots.length)];const sc=s.normal.y*.6+V(s.normal.x,0,s.normal.z).normalize().dot(cam)*.6+Math.random()*.5;if(sc>bs){bs=sc;best=s;}}
    return {pos:best.pos.clone(),normal:(best.normal||V(0,1,0)).clone().normalize()};
  }
  function launch(F){
    F.active=true;F.obj.group.visible=true;F.pos.copy(farPoint());F.vel.set(0,0,0);F.visits=0;F.timer=0;F.exit.copy(farPoint());
    if(F.kind==='butterfly'){bf.setPalette(Math.floor(Math.random()*WING_PALETTES.length));F.state='wander';F.target.copy(wanderPoint());F.timer=rand(2,4);}
    else{F.state='approach';F.spot=pickSpot();}
  }
  function leave(F,fast=false){F.state=fast?'flee':'exit';F.spot=null;F.timer=0;if(fast)F.exit.copy(F.pos).add(V(rand(-1.5,1.5),2.5,rand(-1,1))).normalize().multiplyScalar(6).setY(rand(4,5.5));}

  // Steering with soft obstacle avoidance around the bouquet dome.
  const tmp=V(),tmp2=V(),up=V(0,1,0),m4=new THREE.Matrix4();
  function steer(F,dt,speed,agility){
    tmp.copy(F.target).sub(F.pos);const d=tmp.length();
    const want=tmp.normalize().multiplyScalar(Math.min(speed,d*2.2+.05));
    F.vel.lerp(want,1-Math.exp(-dt*agility));
    // Push away from the inside of the dome / wrap.
    tmp2.copy(F.pos).sub(DOME_C);const dd=tmp2.length();
    if(F.state!=='land'&&F.state!=='approach'&&dd<1.25)F.vel.addScaledVector(tmp2.normalize(),(1.25-dd)*6*dt);
    if(F.pos.y<.4)F.vel.y+=3*dt;
    F.pos.addScaledVector(F.vel,dt);return d;
  }
  function faceVelocity(obj,F,bank=.0){
    if(F.vel.lengthSq()>1e-5){tmp.copy(F.pos).add(tmp2.copy(F.vel).setY(F.vel.y*.4));obj.group.position.copy(F.pos);obj.group.lookAt(tmp);obj.group.rotateZ(bank);}
    else obj.group.position.copy(F.pos);
  }
  function orientOnSurface(obj,pos,normal,heading){
    const f=V(Math.sin(heading),0,Math.cos(heading));f.sub(tmp.copy(normal).multiplyScalar(f.dot(normal))).normalize();
    if(f.lengthSq()<1e-4)f.set(1,0,0);
    const r=V().crossVectors(normal,f).normalize();m4.makeBasis(r,normal,f);
    obj.group.position.copy(pos);obj.group.quaternion.setFromRotationMatrix(m4);
  }

  function updateButterfly(F,dt,t){
    const o=bf;F.timer-=dt;let flapSpeed=15,amp=1.0,base=.25;
    if(F.state==='wander'){steer(F,dt,.75,2.2);F.pos.y+=Math.sin(t*9)*.004;
      if(F.pos.distanceTo(F.target)<.25||F.timer<0){if(F.visits<2&&Math.random()<.75){F.state='approach';F.spot=pickSpot();}else if(F.visits>=2)leave(F);else{F.target.copy(wanderPoint());F.timer=rand(2,4);}}}
    else if(F.state==='approach'){const d=F.pos.distanceTo(F.spot.pos);F.target.copy(F.spot.pos).addScaledVector(F.spot.normal,Math.max(.012,Math.min(.45,d*.6)));
      steer(F,dt,.65,3);if(d<.05){F.state='land';F.timer=rand(5,9);F.heading=rand(0,Math.PI*2);}}
    else if(F.state==='land'){F.pos.lerp(F.spot.pos,1-Math.exp(-dt*6));F.vel.set(0,0,0);
      flapSpeed=1.3;amp=.45;base=1.05;if(F.timer<0){F.visits++;F.vel.copy(F.spot.normal).multiplyScalar(.6);F.state='wander';F.target.copy(wanderPoint());F.timer=rand(2,4);}}
    else if(F.state==='exit'||F.state==='flee'){F.target.copy(F.exit);steer(F,dt,F.state==='flee'?2.2:.9,F.state==='flee'?5:2);flapSpeed=F.state==='flee'?24:15;
      if(F.pos.distanceTo(F.exit)<.5){F.active=false;o.group.visible=false;F.state='off';}}
    F.flap+=dt*flapSpeed;
    const a=F.state==='land'?base+Math.sin(F.flap)*amp*.5:base+Math.sin(F.flap)*amp*.95;
    o.wings.forEach(w=>w.piv.rotation.z=w.s*a);
    if(F.state==='land')orientOnSurface(o,F.pos,F.spot.normal,F.heading+Math.sin(t*.4)*.1);
    else{faceVelocity(o,F,Math.sin(t*2.3)*.25);o.group.position.y+=Math.sin(F.flap)*.012;}
  }
  function updateBee(F,dt,t){
    const o=bee;F.timer-=dt;
    if(F.state==='approach'){const d=F.pos.distanceTo(F.spot.pos);F.target.copy(F.spot.pos).addScaledVector(F.spot.normal,Math.max(.09,Math.min(.5,d*.5)));
      steer(F,dt,1.3,4);if(d<.14){F.state='hover';F.timer=rand(1.6,2.8);}}
    else if(F.state==='hover'){F.target.copy(F.spot.pos).addScaledVector(F.spot.normal,.085).add(V(Math.sin(t*7)*.012,Math.sin(t*11)*.01,Math.cos(t*6)*.012));
      steer(F,dt,.5,8);if(F.timer<0){F.visits++;if(F.visits>=4)leave(F);else{F.state='approach';F.spot=pickSpot();}}}
    else if(F.state==='exit'||F.state==='flee'){F.target.copy(F.exit);steer(F,dt,F.state==='flee'?2.6:1.5,4);
      if(F.pos.distanceTo(F.exit)<.5){F.active=false;o.group.visible=false;F.state='off';}}
    o.wings.forEach((w,i)=>w.piv.rotation.z=w.s*(.25+Math.sin(t*95+i)*.55));
    if(F.state==='hover'){o.group.position.copy(F.pos);tmp.copy(F.spot.pos);o.group.lookAt(tmp);}
    else faceVelocity(o,F);
    o.body.scale.set(.034,.034*(1+Math.sin(t*14)*.04),.05);
  }
  function updateLadybug(F,dt,t){
    const o=lb;F.timer-=dt;let open=0,flying=true;
    if(F.state==='approach'){const d=F.pos.distanceTo(F.spot.pos);F.target.copy(F.spot.pos).addScaledVector(F.spot.normal,Math.max(.01,Math.min(.4,d*.6)));
      steer(F,dt,.9,4);open=1;if(d<.04){F.state='crawl';F.timer=rand(25,40);F.heading=rand(0,Math.PI*2);F.crawlA=0;F.anchor=F.spot.pos.clone();}}
    else if(F.state==='crawl'){flying=false;F.crawlA+=dt*.35;F.heading+=Math.sin(t*.5)*dt*.6;
      // Wander a few centimetres over the petal.
      const r=V(1,0,0).cross(F.spot.normal).normalize();if(r.lengthSq()<.1)r.set(0,0,1);const f2=V().crossVectors(F.spot.normal,r);
      const off=r.multiplyScalar(Math.sin(F.crawlA)*.035).add(f2.multiplyScalar(Math.sin(F.crawlA*.7)*.03));
      F.pos.copy(F.anchor).add(off);F.heading=Math.atan2(Math.cos(F.crawlA)*.035,Math.cos(F.crawlA*.7)*.7*.03)+0;
      if(F.timer<0){F.open=0;leave(F,true);}}
    else if(F.state==='exit'||F.state==='flee'){F.openT=(F.openT||0)+dt;open=1;
      if(F.openT>.35){F.target.copy(F.exit);steer(F,dt,1.4,3);}
      if(F.pos.distanceTo(F.exit)<.5){F.active=false;o.group.visible=false;F.state='off';F.openT=0;}}
    F.open=lerp(F.open,open,1-Math.exp(-dt*10));
    o.elytra.forEach(e=>{e.piv.rotation.z=-e.s*F.open*.95;e.piv.rotation.x=-F.open*.35;});
    o.wings.forEach((w,i)=>{w.piv.visible=F.open>.4;w.piv.rotation.z=w.s*(.2+Math.sin(t*80+i)*.6);});
    if(F.state==='crawl')orientOnSurface(o,F.pos,F.spot.normal,F.heading);
    else if((F.state==='flee'||F.state==='exit')&&(F.openT||0)<=.35){/* hold still while opening */}
    else faceVelocity(o,F);
  }

  // ── cat ──
  const C={pos:V(.6,0,2.0),face:0,walk:0,sit:1,sleep:0,groom:0,groomAt:6,hop:-1,blinkAt:1,blinkT:-1,zAt:0,moving:false,earT:3};
  cat.root.position.copy(C.pos);
  function catTarget(n){
    const d=V(n.pos.x,0,n.pos.z);const len=d.length()||1;d.divideScalar(len);
    let perp=V(-d.z,0,d.x);if(perp.x>0)perp.negate();
    const t=V(n.pos.x,0,n.pos.z).addScaledVector(d,-.08).addScaledVector(perp,.5);
    const r=Math.hypot(t.x,t.z);if(r<1.3)t.multiplyScalar(1.3/r);return t;
  }
  let catGoal=C.pos.clone();
  // Yarn: rolls with friction, stays in the garden clear of the bouquet.
  const Y={pos:V(1.85,0,2.2),vel:V(),q:new THREE.Quaternion()};
  const yq=new THREE.Quaternion(),yAxis=V(),catV=V(),lapG=V();
  yarn.group.position.copy(Y.pos);
  C.playAt=rand(14,26);C.play=null;C.batT=-1;C.lapK=0;C.onLap=false;
  function updateYarn(dt){
    const sp=Y.vel.length();if(sp<.002)return;
    Y.pos.addScaledVector(Y.vel,dt);Y.vel.multiplyScalar(Math.exp(-dt*1.9));
    const r=Math.hypot(Y.pos.x,Y.pos.z);if(r<1.45){Y.pos.x*=1.45/r;Y.pos.z*=1.45/r;const nx=Y.pos.x/r,nz=Y.pos.z/r,d=Y.vel.x*nx+Y.vel.z*nz;if(d<0){Y.vel.x-=2*d*nx;Y.vel.z-=2*d*nz;}}
    if(Y.pos.x<-.3||Y.pos.x>2.4)Y.vel.x*=-.6;if(Y.pos.z<.5||Y.pos.z>2.75)Y.vel.z*=-.6;
    Y.pos.x=Math.max(-.3,Math.min(2.4,Y.pos.x));Y.pos.z=Math.max(.5,Math.min(2.75,Y.pos.z));
    yAxis.set(Y.vel.z,0,-Y.vel.x).normalize();yq.setFromAxisAngle(yAxis,sp*dt/yarn.r);Y.q.premultiply(yq);
    yarn.group.position.copy(Y.pos);yarn.ball.quaternion.copy(Y.q);yarn.tail.rotation.y=Math.atan2(-Y.vel.x,-Y.vel.z)+Math.PI/2;
  }
  function updateCat(dt,t){
    const n=getNesa();
    const lap=nesaSeat||(n&&n.lap)||null;
    // ── curled up on Nesa's lap while she sleeps on the stool ──
    if(lap&&night||C.lapK>0){
      if(lap&&night){lapG.set(lap.x,0,lap.z);
        if(C.lapK<=0&&C.pos.distanceTo(lapG)>.14){catGoal.copy(lapG);}
        else{C.lapK=Math.min(1,C.lapK+dt/.7);C.onLap=true;}}
      else{C.lapK=Math.max(0,C.lapK-dt/.5);if(C.lapK===0)C.onLap=false;}
      if(C.onLap){const k=ease(C.lapK),ly=(lap?lap.y:lapG.y||.53);
        C.pos.set(lapG.x,0,lapG.z);cat.root.position.set(lapG.x,ly*k+Math.sin(k*Math.PI)*.14,lapG.z);
        C.face=lerpAngle(C.face,Math.atan2(-lapG.z,lapG.x),1-Math.exp(-dt*6));cat.root.rotation.y=C.face;
        C.sleep=lerp(C.sleep,lap&&night&&k>.9?1:0,1-Math.exp(-dt*2));C.sit=lerp(C.sit,0,1-Math.exp(-dt*4));
        poseCat(dt,t,false,C.sleep,1);cat.root.scale.setScalar(catScale()*lerp(1,.82,k));return;}
    }
    cat.root.scale.setScalar(catScale());
    // ── yarn play now and then (daytime, when Nesa stands still) ──
    if(!C.play&&!night&&t>C.playAt&&!(n&&n.moving)&&C.hop<0){C.play={bats:0,max:2+Math.floor(Math.random()*2)};}
    if(C.play&&(night||(n&&n.moving&&(n.y||0)>.05))){C.play=null;C.playAt=t+rand(20,40);}
    if(C.play){
      if(C.batT<0&&Y.vel.length()<.08){catV.subVectors(Y.pos,C.pos);catV.y=0;const d=catV.length()||1;
        catGoal.copy(Y.pos).addScaledVector(catV.divideScalar(d),-.24);
        if(C.pos.distanceTo(catGoal)<.07){C.face=lerpAngle(C.face,Math.atan2(catV.x,catV.z),1-Math.exp(-dt*10));
          if(Math.abs(((Math.atan2(catV.x,catV.z)-C.face+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI)<.25){C.batT=0;}}}
      if(C.batT>=0){C.batT+=dt;
        if(C.batT>.22&&!C.batHit){C.batHit=true;const hx=1.5-Y.pos.x,hz=2.0-Y.pos.z,far=Math.hypot(hx,hz)>.45;const a=(far?Math.atan2(hx,hz):C.face)+rand(-.5,.5),v=rand(.75,1.15);/* drift back toward the middle */Y.vel.set(Math.sin(a)*v,0,Math.cos(a)*v);}
        if(C.batT>.55){C.batT=-1;C.batHit=false;C.play.bats++;if(C.play.bats>=C.play.max){C.play=null;C.playAt=t+rand(25,50);}}}
    }
    else if(!(lap&&night)&&n&&(n.y||0)<.05&&!n.climbing){const g=catTarget(n);if(g.distanceTo(catGoal)>.22||n.moving)catGoal.copy(g);}
    const toGoal=V().subVectors(catGoal,C.pos);toGoal.y=0;const dist=toGoal.length();
    const wantWalk=dist>(C.moving?.05:(C.play||C.lapK>0||(lap&&night))?.06:.2)&&C.hop<0&&C.batT<0;
    C.moving=wantWalk;
    if(wantWalk){const speed=Math.min(1.55,dist*3+.3);C.pos.addScaledVector(toGoal.normalize(),Math.min(dist,speed*dt));
      C.face=lerpAngle(C.face,Math.atan2(toGoal.x,toGoal.z),1-Math.exp(-dt*10));C.walk+=dt*speed*14;}
    else{
      // Idle: look at the camera, or up at Nesa when she is on the stool.
      let lookAt=camera.position;if(n&&(n.y||0)>.05)lookAt=n.pos;if(C.play)lookAt=Y.pos;
      const yaw=Math.atan2(lookAt.x-C.pos.x,lookAt.z-C.pos.z);C.face=lerpAngle(C.face,yaw,1-Math.exp(-dt*(night?0:C.play?8:2.2)));}
    const r=Math.hypot(C.pos.x,C.pos.z);if(r<1.25){C.pos.x*=1.25/r;C.pos.z*=1.25/r;}
    // Pose weights.
    const sleeping=night&&!wantWalk&&!(lap&&C.lapK<=0);
    C.sleep=lerp(C.sleep,sleeping?1:0,1-Math.exp(-dt*2));
    C.sit=lerp(C.sit,!wantWalk&&!sleeping?1:0,1-Math.exp(-dt*(wantWalk?12:4)));
    if(!wantWalk&&!sleeping&&!C.play&&t>C.groomAt){C.groomT=t;C.groomAt=t+rand(9,16);}
    const gk=C.groomT!=null&&t-C.groomT<3.2?Math.sin(clamp01((t-C.groomT)/3.2)*Math.PI):0;C.groom=lerp(C.groom,gk,1-Math.exp(-dt*8));
    let hopY=0,squash=1;
    if(C.hop>=0){C.hop+=dt/.6;const k=C.hop;hopY=Math.sin(Math.min(1,k)*Math.PI)*.26;squash=k<.12?1-.25*Math.sin(k/.12*Math.PI):1+.12*Math.sin(clamp01(k)*Math.PI);if(k>=1)C.hop=-1;}
    cat.root.position.set(C.pos.x,0,C.pos.z);cat.root.rotation.y=C.face;
    poseCat(dt,t,wantWalk,C.sleep,0,hopY,squash);
    updateYarn(dt);
  }
  function catScale(){return 1.05*lerp(.7,1,catAge);}
  function poseCat(dt,t,wantWalk,sleepW,onLap,hopY=0,squash=1){
    const S=C.sit*(1-C.sleep),Z=C.sleep,wk=wantWalk?1:0;
    const bat=C.batT>=0?Math.sin(clamp01(C.batT/.5)*Math.PI):0;
    cat.hop.position.y=hopY+(wk?Math.abs(Math.sin(C.walk))*.015:0)-Z*.07;cat.hop.scale.set(1/Math.sqrt(squash),squash,1/Math.sqrt(squash));
    cat.pivot.rotation.x=-.72*S;
    cat.pivot.scale.set(1+Z*.08,1-Z*.12,1-Z*.12);
    cat.front.forEach((g,i)=>{const sw=wk?Math.sin(C.walk+i*Math.PI)*.6:0;g.rotation.x=.72*S+sw-(i===1?C.groom*2.2+bat*1.5:0);g.rotation.z=i===1?C.groom*.3:0;
      g.scale.set(1,lerp(1,2.05,S)*(1-Z*.6),1);});
    cat.backPaws.forEach((p,i)=>{p.position.z=.04+(wk?Math.sin(C.walk+i*Math.PI+Math.PI/2)*.03:0);});
    cat.neck.rotation.set(.72*S*.85+C.groom*.45+Z*.55+(C.play?.3:0)+bat*.15,Z*.95+(night?0:Math.sin(t*.7)*.06),C.groom*.35+Z*.25);
    cat.neck.position.set(Z*.06,.13-Z*.08,.24-Z*.02);
    cat.tail.forEach((s,i)=>{const sway=Math.sin(t*(wk?5:1.6)-i*.55)*(wk?.25:.16)*(1-Z*.8);
      s.rotation.x=i===0?lerp(lerp(-.35,1.25,S),1.55,Z):lerp(lerp(.18,.32,S),.1,Z);
      s.rotation.z=sway;s.rotation.y=Z*.55+S*(i>2?.25:0);});
    // Face.
    if(t>C.blinkAt){C.blinkT=t;C.blinkAt=t+rand(2.5,6);}
    const b=t-C.blinkT,bl=b<.15?1-Math.sin(b/.15*Math.PI)*.9:1;
    cat.eyes.forEach(e=>e.scale.y=Z>.5?.1:(C.groom>.4?.25:bl));
    cat.mouth.visible=C.hop>=0&&C.hop<.7;
    if(t>C.earT){C.earT=t+rand(3,8);C.earTw=t;}
    cat.ears.forEach((e,i)=>{e.rotation.z=(i?1:-1)*-.35+(i===0&&C.earTw&&t-C.earTw<.25?Math.sin((t-C.earTw)/.25*Math.PI)*.4:0);});
    // Sleepy z's.
    if(Z>.8&&t>C.zAt){C.zAt=t+1.3;cat.head.getWorldPosition(tmp);puff('z',tmp.add(V(0,.12,0)),{vy:.18,life:2.4,size:.07,spread:.02});}
  }
  const bfOut=V(),headOut=V();
  function lerpAngle(a,b,t){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t;}

  // ── scheduler ──
  let nextVisitor=4,nextLadybug=12;
  function schedule(dt){
    nextVisitor-=dt;nextLadybug-=dt;
    if(!night&&nextVisitor<0&&!B.active&&!E.active){
      const opts=[];if(enabled.butterfly)opts.push(B,B);if(enabled.bee)opts.push(E);
      if(opts.length)launch(opts[Math.floor(Math.random()*opts.length)]);nextVisitor=rand(22,45);}
    if(!night&&enabled.ladybug&&nextLadybug<0&&!L.active){launch(L);nextLadybug=rand(55,95);}
    if(night){for(const F of[B,E])if(F.active&&F.state!=='exit'&&F.state!=='flee')leave(F);}
    if(!enabled.butterfly&&B.active&&B.state!=='flee'&&B.state!=='exit')leave(B);
    if(!enabled.bee&&E.active&&E.state!=='flee'&&E.state!=='exit')leave(E);
    if(!enabled.ladybug&&L.active&&L.state!=='flee')leave(L,true);
  }

  const ray=[];
  return{
    update(dt,t){
      dt=Math.min(dt,.05);schedule(dt);
      if(B.active)updateButterfly(B,dt,t);if(E.active)updateBee(E,dt,t);if(L.active)updateLadybug(L,dt,t);
      cat.root.visible=enabled.cat;if(enabled.cat)updateCat(dt,t);
      sprites.forEach(p=>{if(!p.s.visible)return;p.t+=dt;const k=p.t/p.life;p.s.position.addScaledVector(p.v,dt);p.s.position.x+=Math.sin(p.t*4)*.002;
        p.s.material.opacity=k<.15?k/.15:1-ease((k-.15)/.85);p.s.scale.setScalar(p.size*(.6+.4*Math.min(1,k*4)));if(k>=1)p.s.visible=false;});
    },
    /** Returns true when the tap hit a critter (it reacts). */
    tap(raycaster){
      const targets=[];
      if(B.active)targets.push([bf.hit,'b']);if(E.active)targets.push([bee.hit,'e']);if(L.active)targets.push([lb.hit,'l']);
      if(enabled.cat)targets.push([cat.hit,'c']);
      root.updateMatrixWorld(true);
      let best=null;for(const[m,k]of targets){ray.length=0;m.raycast(raycaster,ray);if(ray.length&&(!best||ray[0].distance<best.d))best={k,d:ray[0].distance};}
      if(!best)return false;
      if(best.k==='b'){if(B.state!=='flee'){leave(B,true);B.vel.y=1.2;}}
      else if(best.k==='e'){if(E.state!=='flee'){leave(E,true);}}
      else if(best.k==='l'){if(L.state!=='flee'){L.openT=0;leave(L,true);}}
      else{
        if(C.sleep>.5){C.sleep=.4;C.blinkAt=0;}
        C.hop=0;cat.head.getWorldPosition(tmp);puff('note',tmp.clone().add(V(.05,.15,0)),{vy:.3,life:1.3,size:.11});
        setTimeout(()=>{cat.head.getWorldPosition(tmp);puff('heart',tmp.clone().add(V(-.04,.18,0)),{vy:.32,life:1.5,size:.1});},220);
      }
      return {b:'butterfly',e:'bee',l:'ladybug',c:'cat'}[best.k];
    },
    setNight(v){night=!!v;},
    /** Cat identity: {name, age 0..1} (kitten ≈0.7× → grown). */
    setCat({name,age}={}){if(name)catName=String(name);if(age!=null)catAge=clamp01(+age||0);},
    /** The cat's name, for the bubble the app shows when 'cat' is tapped. */
    get catName(){return catName;},
    /** World position just above the cat's head (for placing a name bubble). */
    catHeadPosition(out=headOut){cat.head.getWorldPosition(out);out.y+=.2;return out;},
    /** Where Nesa's lap is while she sleeps on the stool (world Vector3) or null; the cat curls up there at night. */
    setNesaSeat(p){nesaSeat=p?(nesaSeat||V()).copy(p):null;},
    /** Ask the cat to play with its yarn now. */
    playYarn(){if(!night){C.play={bats:0,max:3};}},
    /** Butterfly position while it is around (shared Vector3, copy it), else null. */
    getButterflyPos(){return B.active&&B.state!=='flee'&&B.state!=='exit'?bfOut.copy(B.pos):null;},
    setEnabled(o={}){Object.assign(enabled,o);},
    /** Optional: bring a visitor in now ('butterfly' | 'bee' | 'ladybug'). */
    spawn(kind){const F={butterfly:B,bee:E,ladybug:L}[kind];if(F&&!F.active)launch(F);},
    /** Optional: the cat's world position (e.g. to keep other props clear). */
    get catPosition(){return C.pos.clone();},
    get _debug(){return flyers.map(F=>({k:F.kind,active:F.active,state:F.state,pos:F.pos.toArray().map(v=>+v.toFixed(2)),spot:F.spot&&F.spot.pos.toArray().map(v=>+v.toFixed(2))}));},
    dispose(){scene.remove(root);},
  };
}


/** A standalone cat (for other scenes, e.g. Nesa's house): {root, set({sleep}), hop(), update(dt,t), dispose()}. */
export function createCatFigure({age=1}={}){
  const cat=makeCat();cat.root.scale.setScalar(1.05*lerp(.7,1,clamp01(age)));
  const C={sit:1,sleep:0,tSleep:0,hop:-1,blinkAt:1,blinkT:-1};
  function update(dt,t){
    C.sleep+=(C.tSleep-C.sleep)*(1-Math.exp(-dt*2));const Z=C.sleep,S=1-Z;
    let hopY=0;if(C.hop>=0){C.hop+=dt/.6;hopY=Math.sin(Math.min(1,C.hop)*Math.PI)*.22;if(C.hop>=1)C.hop=-1;}
    cat.hop.position.y=hopY-Z*.07;cat.pivot.rotation.x=-.72*S;cat.pivot.scale.set(1+Z*.08,1-Z*.12,1-Z*.12);
    cat.front.forEach(g=>{g.rotation.x=.72*S;g.scale.set(1,lerp(1,2.05,S)*(1-Z*.6),1);});
    cat.neck.rotation.set(.72*S*.85+Z*.55,Z*.95+Math.sin(t*.7)*.06*S,Z*.25);cat.neck.position.set(Z*.06,.13-Z*.08,.24-Z*.02);
    cat.tail.forEach((s,i)=>{s.rotation.x=i===0?lerp(1.25,1.55,Z):lerp(.32,.1,Z);s.rotation.z=Math.sin(t*1.6-i*.55)*.16*(1-Z*.8);s.rotation.y=Z*.55+S*(i>2?.25:0);});
    if(t>C.blinkAt){C.blinkT=t;C.blinkAt=t+rand(2.5,6);}
    const b=t-C.blinkT,bl=b<.15?1-Math.sin(b/.15*Math.PI)*.9:1;cat.eyes.forEach(e=>e.scale.y=Z>.5?.1:bl);
    cat.mouth.visible=C.hop>=0&&C.hop<.7;
  }
  return{root:cat.root,set({sleep}={}){if(sleep!=null)C.tSleep=sleep?1:0;},hop(){C.hop=0;C.tSleep=0;},
    hit(ray){const r=[];cat.hit.raycast(new THREE.Raycaster(ray.origin,ray.direction),r);return r.length?r[0].distance:null;},
    update,dispose(){cat.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}};
}
