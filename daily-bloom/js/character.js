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
    hair:P({vertexColors:true,roughness:.38,clearcoat:.45,clearcoatRoughness:.3,sheen:.5,sheenColor:new THREE.Color(0x8a5a5a),side:THREE.DoubleSide}),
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
  return petalGeometry({length:len,width,baseP:.35,tipP:.75,cup,curl,curlP:1.6,wobble:.02,base:'#2b1a1d',mid:'#33201f',tip:'#4d302c',segU:6,segV:12,seed:Math.floor(len*100+width*1000)});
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
  for(const s of[-1,1]){const b=mesh(new THREE.CircleGeometry(1,24),M.blush,head,[s*.16,.15,.205],[.045,.028,1],[0,s*.55,0]);b.castShadow=false;}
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
  return{root,body,legs,arms,neck,head,eyes,smile,mouthOpen,hairLocks};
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

function heartTexture(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.fillStyle='#ff8fb0';x.beginPath();x.moveTo(32,54);x.bezierCurveTo(4,34,10,8,32,20);x.bezierCurveTo(54,8,60,34,32,54);x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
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
  const stool=buildStool(M,U);scene.add(stool.group);
  const stepPos=stool.steps.map(s=>({p:U.clone().multiplyScalar(s.r),h:s.h}));
  const faceTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
  const FACE_BOUQUET=faceTo(U,V(0,0,0));

  // Water drops.
  const DROPS=90;
  const dropMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,8,6),M.water,DROPS);dropMesh.frustumCulled=false;scene.add(dropMesh);
  const drops=Array.from({length:DROPS},()=>({p:V(0,-9,0),v:V(),life:0,alive:false}));
  const dm=new THREE.Matrix4(),dq=new THREE.Quaternion(),ds=V(1,1,1);
  // Hearts after the final watering.
  const heartMat=new THREE.SpriteMaterial({map:heartTexture(),transparent:true,depthWrite:false});
  const hearts=Array.from({length:7},()=>{const s=new THREE.Sprite(heartMat.clone());s.visible=false;s.scale.setScalar(.14);scene.add(s);return{s,t:0,x:0,z:0};});

  let action=null,blinkAt=1.5,blinkT=0,lastBloomCall=false;
  const state={pos:HOME.clone(),y:0,face:faceTo(HOME,V(0,0,0))-.5,walk:0,crouch:0,armsUp:0,pour:0,happy:0,hold:0};

  function poseCanOnFloor(){can.group.position.copy(CAN_HOME);can.group.rotation.set(0,faceTo(CAN_HOME,V(0,0,0))+1.2,0);}
  poseCanOnFloor();

  const tmp=V(),tmp2=V(),spoutDir=V();
  function update(dt,now){
    const t=now/1000;
    // ── timeline ──
    let walking=false;
    if(action){
      const a=(now-action.start)/1000;const S=state;
      const T=action.T;
      if(a<T.pick){ // turn to the can and crouch to pick it up
        S.face=lerpAngle(S.face,faceTo(HOME,CAN_HOME),ease(a/.5));S.crouch=ease((a-.35)/.35)*(1-ease((a-.85)/.3));S.hold=a>.75?1:0;
      }else if(a<T.walk1){const k=(a-T.pick)/(T.walk1-T.pick);S.pos.lerpVectors(HOME,APPROACH,ease(k));S.face=faceTo(HOME,APPROACH);walking=true;S.crouch=0;}
      else if(a<T.climb){const k=(a-T.walk1)/(T.climb-T.walk1),i=Math.min(2,Math.floor(k*3)),f=k*3-i;
        const from=i===0?{p:APPROACH,h:0}:stepPos[i-1],to=stepPos[i];
        S.pos.lerpVectors(from.p,to.p,ease(f));S.y=lerp(from.h,to.h,ease(f))+Math.sin(f*Math.PI)*.12;S.face=FACE_BOUQUET;S.crouch=Math.sin(f*Math.PI)*.4;}
      else if(a<T.raise){S.armsUp=ease((a-T.climb)/(T.raise-T.climb));S.crouch=0;}
      else if(a<T.pourEnd){S.pour=ease((a-T.raise)/.35)*(1-ease((a-T.pourEnd+.35)/.35));if(!lastBloomCall&&a>T.raise+.6){lastBloomCall=true;action.onPour&&action.onPour();}}
      else if(a<T.lower){S.pour=0;S.armsUp=1-ease((a-T.pourEnd)/(T.lower-T.pourEnd));}
      else if(a<T.down){const k=(a-T.lower)/(T.down-T.lower),i=Math.min(2,Math.floor(k*3)),f=k*3-i;
        const seq=[stepPos[2],stepPos[1],stepPos[0],{p:APPROACH,h:0}];const from=seq[i],to=seq[i+1];
        S.pos.lerpVectors(from.p,to.p,ease(f));S.y=lerp(from.h,to.h,ease(f))+Math.sin(f*Math.PI)*.08;S.face=faceTo(U.clone().multiplyScalar(0),U)+0;S.crouch=Math.sin(f*Math.PI)*.3;}
      else if(a<T.walk2){const k=(a-T.down)/(T.walk2-T.down);S.y=0;S.pos.lerpVectors(APPROACH,HOME,ease(k));S.face=faceTo(APPROACH,HOME);walking=true;}
      else if(a<T.place){const k=(a-T.walk2)/(T.place-T.walk2);S.face=lerpAngle(S.face,faceTo(HOME,CAN_HOME),ease(k*2));S.crouch=Math.sin(clamp01(k)*Math.PI);if(k>.5)S.hold=0;}
      else if(a<T.end){const k=(a-T.place)/(T.end-T.place);S.face=lerpAngle(S.face,faceTo(HOME,V(camera.position.x,0,camera.position.z)),ease(k*2));
        if(action.final){S.happy=Math.sin(clamp01(k)*Math.PI);if(!action.heartsOn){action.heartsOn=true;spawnHearts();}}S.crouch=0;}
      else{state.happy=0;state.pos.copy(HOME);state.y=0;state.hold=0;state.armsUp=0;state.pour=0;const done=action.resolve;action=null;controls.autoRotate=true;done&&done();}
    }
    state.walk+=walking?dt*9:0;

    // ── apply pose ──
    const S=state;
    n.root.position.set(S.pos.x,S.y+Math.abs(Math.sin(S.walk))*.03*(walking?1:0),S.pos.z);
    n.root.rotation.y=S.face;
    const breathe=Math.sin(t*2.1)*.012;
    n.body.position.y=-S.crouch*.12+S.happy*.18*Math.abs(Math.sin(t*9));
    n.body.scale.set(1+breathe*.5,1-breathe*.3,1+breathe*.5);
    n.body.rotation.x=S.crouch*.35;
    n.legs.forEach((L,i)=>{const sw=walking?Math.sin(S.walk+i*Math.PI)*.55:0;L.hip.rotation.x=sw-S.crouch*.9;L.knee.rotation.x=Math.max(0,-sw)*.6+S.crouch*1.4;});
    n.arms.forEach(A=>{
      const swing=walking&&!S.hold?Math.sin(S.walk+(A.s>0?Math.PI:0))*.5:0;
      const holdF=S.hold?(A.s>0?-.55:-.25):0;
      A.sh.rotation.x=swing+holdF*(1-S.armsUp)+lerp(0,-2.85,S.armsUp)-S.crouch*.6-S.happy*2.6;
      A.sh.rotation.z=A.s*(.12+S.happy*.4)-A.s*S.armsUp*.18;
      A.el.rotation.x=-.2-S.hold*.35*(1-S.armsUp)-S.armsUp*.15;
    });
    // Head follows the camera when idle, looks at the flowers while pouring.
    const camLocal=n.root.worldToLocal(tmp.copy(camera.position));
    const lookYaw=action?0:Math.max(-.6,Math.min(.6,Math.atan2(camLocal.x,camLocal.z)));
    n.neck.rotation.y+= (lookYaw-n.neck.rotation.y)*.06;
    n.neck.rotation.x=-S.armsUp*.35+Math.sin(t*.8)*.03;
    n.neck.rotation.z=Math.sin(t*.6)*.05;
    n.hairLocks.forEach((h,i)=>{h.m.rotation.x=h.base.x+Math.sin(t*1.7+i)*.03*h.k+(walking?Math.sin(S.walk*2)*.05:0);});
    // Blink.
    if(t>blinkAt){blinkT=t;blinkAt=t+2.2+Math.random()*3;}
    const b=t-blinkT,bl=b<.14?1-Math.sin(b/.14*Math.PI)*.92:1;
    n.eyes.forEach(e=>e.scale.y=S.happy>.2?.35:bl);
    n.smile.visible=S.happy<.2&&S.pour<.3;n.mouthOpen.visible=!n.smile.visible;

    // ── watering can ──
    if(S.hold){
      n.arms[1].hand.getWorldPosition(tmp);
      can.group.position.copy(tmp).add(tmp2.set(0,lerp(-.29,.12,S.armsUp),0));
      can.group.rotation.set(S.pour*.62,S.face,0,'YXZ');
      if(S.armsUp>0){can.group.position.addScaledVector(U,-.3*S.armsUp);}
    }else if(!action||(now-action.start)/1000>action.T.place-.1)poseCanOnFloor();

    // ── water stream ──
    can.tip.getWorldPosition(tmp);
    spoutDir.set(0,.3,1).applyQuaternion(can.group.quaternion).normalize();
    let toSpawn=S.pour>.6?4:0;
    for(let i=0;i<DROPS;i++){const d=drops[i];
      if(!d.alive&&toSpawn>0){toSpawn--;d.alive=true;d.life=0;d.y0=tmp.y;d.p.copy(tmp).add(V((Math.random()-.5)*.04,0,(Math.random()-.5)*.04));d.v.copy(spoutDir).multiplyScalar(.9+Math.random()*.4).add(V((Math.random()-.5)*.25,0,(Math.random()-.5)*.25));}
      if(d.alive){d.life+=dt;d.v.y-=7.5*dt;d.p.addScaledVector(d.v,dt);if(d.p.y<Math.min(2.3,d.y0-.25)||d.life>1.1)d.alive=false;}
      const sc=d.alive?1:0;dq.setFromUnitVectors(V(0,1,0),d.alive?d.v.clone().normalize():V(0,1,0));
      dm.compose(d.alive?d.p:V(0,-9,0),dq,ds.set(sc,sc*(1+Math.min(2,d.v.length()*.6)),sc));dropMesh.setMatrixAt(i,dm);}
    dropMesh.instanceMatrix.needsUpdate=true;

    hearts.forEach(h=>{if(!h.s.visible)return;h.t+=dt;const k=h.t/2.2;h.s.position.set(n.root.position.x+h.x+Math.sin(h.t*3+h.x*20)*.05,n.root.position.y+1.3+k*1.1,n.root.position.z+h.z);h.s.material.opacity=1-k;h.s.scale.setScalar(.1+.08*Math.sin(Math.min(1,k*4)*Math.PI/2));if(k>=1)h.s.visible=false;});
  }
  function spawnHearts(){hearts.forEach((h,i)=>{h.s.visible=true;h.t=-i*.18;h.x=(Math.random()-.5)*.5;h.z=(Math.random()-.5)*.3;h.s.material.opacity=0;});}
  function lerpAngle(a,b,t){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t;}

  const T={pick:1.0,walk1:1.9,climb:3.2,raise:3.6,pourEnd:5.7,lower:6.0,down:6.9,walk2:7.8,place:8.3,end:9.3};
  return{
    duration:T.end,
    /** Plays the whole watering ritual. `onPour` fires when water reaches the flowers. */
    start({final=false,onPour}={}){
      if(action)return Promise.resolve();
      lastBloomCall=false;controls.autoRotate=false;
      return new Promise(resolve=>{action={start:performance.now(),T,final,onPour,resolve,heartsOn:false};});
    },
    update,
  };
}
