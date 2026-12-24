// Special days: which theme a date gets, and the little Yalda-night still life beside the bouquet.
import * as THREE from 'three';
import {glowTexture} from './geometry.js';
import {BIRTH} from './texts.js';

/** 'birthday' (BIRTH in texts.js), 'yalda' (21 Dec, and the small hours after), 'nowruz' (21 Mar – 2 Apr) or null. */
export function eventFor(d=new Date()){
  const m=d.getMonth()+1,day=d.getDate(),h=d.getHours();
  const [bm,bd]=BIRTH.date.split('-').slice(1).map(Number);if(m===bm&&day===bd)return 'birthday';
  if((m===12&&day===21)||(m===12&&day===22&&h<6))return 'yalda';
  if((m===3&&day>=20)||(m===4&&day<=2))return 'nowruz';
  return null;
}

/** Days until the next occurrence of each special date (yearly 'MM-DD' or a fixed 'YYYY-MM-DD'). */
export function upcoming(list,now=new Date()){
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  return list.map(e=>{
    let d;
    if(/^\d{2}-\d{2}$/.test(e.date)){const [m,dd]=e.date.split('-').map(Number);d=new Date(today.getFullYear(),m-1,dd);if(d<today)d=new Date(today.getFullYear()+1,m-1,dd);}
    else{const [y,m,dd]=e.date.split('-').map(Number);d=new Date(y,m-1,dd);}
    return{...e,days:Math.round((d-today)/86400000)};
  }).filter(e=>e.days>=0).sort((a,b)=>a.days-b.days);
}

// ─────────────────────────── Yalda still life ───────────────────────────

export function createYaldaProps(){
  const g=new THREE.Group();g.name='yalda';
  const P=o=>new THREE.MeshPhysicalMaterial(o);
  const brass=P({color:0xc9a25c,metalness:.85,roughness:.3});
  // Engraved brass tray.
  const tray=new THREE.Mesh(new THREE.CylinderGeometry(.62,.58,.04,64),brass);tray.position.y=.02;g.add(tray);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.61,.018,8,64),brass);lip.rotation.x=Math.PI/2;lip.position.y=.045;g.add(lip);

  // Whole pomegranates.
  const skin=P({color:0xa3122a,roughness:.3,clearcoat:.85,clearcoatRoughness:.18,sheen:.3,sheenColor:new THREE.Color(0xff7070)});
  const crownM=P({color:0x6a1a1c,roughness:.55});
  function pomegranate(x,z,s,ry=0){const p=new THREE.Group();p.position.set(x,.04+.13*s*.92,z);p.scale.setScalar(s);p.rotation.y=ry;
    const b=new THREE.Mesh(new THREE.SphereGeometry(.13,32,24),skin);b.scale.set(1,.92,1);p.add(b);
    for(let k=0;k<6;k++){const c=new THREE.Mesh(new THREE.ConeGeometry(.02,.07,5),crownM);const a=k/6*Math.PI*2;c.position.set(Math.cos(a)*.032,.13,Math.sin(a)*.032);c.rotation.set(Math.sin(a)*.55,0,-Math.cos(a)*.55);p.add(c);}
    g.add(p);return p;}
  pomegranate(-.28,-.18,1.05);pomegranate(-.05,-.32,.9,1);
  // A broken-open half full of ruby arils.
  const half=new THREE.Group();half.position.set(.08,.05,.1);half.rotation.set(-1.1,.4,0);g.add(half);
  half.add(new THREE.Mesh(new THREE.SphereGeometry(.125,32,16,0,Math.PI*2,0,Math.PI/2),P({color:0xa3122a,roughness:.3,clearcoat:.8,side:THREE.DoubleSide})));
  const pith=new THREE.Mesh(new THREE.CircleGeometry(.12,32),P({color:0xf3dcc2,roughness:.8}));pith.rotation.x=-Math.PI/2;pith.position.y=.002;half.add(pith);
  const aril=new THREE.InstancedMesh(new THREE.SphereGeometry(.014,10,8),P({color:0xd6102c,roughness:.05,clearcoat:1,clearcoatRoughness:0,transparent:true,opacity:.9,emissive:0x400008}),110);
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion();
  for(let i=0;i<110;i++){const r=.105*Math.sqrt(Math.random()),a=Math.random()*Math.PI*2;M.compose(new THREE.Vector3(Math.cos(a)*r,.008+Math.random()*.008,Math.sin(a)*r),Q.random(),new THREE.Vector3(1,1.3,1));aril.setMatrixAt(i,M);}
  half.add(aril);
  // Loose arils on the tray.
  const loose=new THREE.InstancedMesh(aril.geometry,aril.material,18);
  for(let i=0;i<18;i++){M.compose(new THREE.Vector3(.25+Math.random()*.15,.055,.2+Math.random()*.12),Q.random(),new THREE.Vector3(1,1.3,1));loose.setMatrixAt(i,M);}g.add(loose);

  // Watermelon slice: an extruded wedge with flesh, white and green rind and seeds.
  const R=.36,ang=.9;const sh=new THREE.Shape();sh.moveTo(0,0);sh.absarc(0,0,R,Math.PI/2-ang/2,Math.PI/2+ang/2,false);sh.lineTo(0,0);
  const wg=new THREE.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2,curveSegments:32});
  const pos=wg.attributes.position,col=[];const cRed=new THREE.Color('#e8394c'),cWhite=new THREE.Color('#f4f1dc'),cGreen=new THREE.Color('#2f6b2c'),c=new THREE.Color();
  for(let i=0;i<pos.count;i++){const r=Math.hypot(pos.getX(i),pos.getY(i))/R;c.copy(r<.82?cRed:r<.9?cWhite:cGreen);col.push(c.r,c.g,c.b);}
  wg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));wg.computeVertexNormals();
  const melon=new THREE.Mesh(wg,P({vertexColors:true,roughness:.45,clearcoat:.4}));melon.rotation.set(-Math.PI/2+.0,0,.3);melon.position.set(.18,.06,-.05);
  melon.rotation.set(-.15,-.6,0);melon.position.set(.3,.05,-.24);melon.rotation.order='YXZ';melon.rotation.set(-1.25,-.9,0);
  g.add(melon);
  const seedM=new THREE.Mesh(new THREE.SphereGeometry(.01,8,6),P({color:0x1a1410,roughness:.3,clearcoat:1}));
  for(let i=0;i<9;i++){const a=Math.PI/2+(Math.random()-.5)*ang*.7,r=R*(.45+Math.random()*.3);const sd=seedM.clone();sd.position.set(Math.cos(a)*r,Math.sin(a)*r,.095);sd.scale.set(1,1.6,.6);sd.rotation.z=a;melon.add(sd);}

  // Bowl of nuts (pistachio, almond, walnut tones).
  const bowl=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.1,0],[.15,.04],[.17,.09],[.175,.1]].map(([x,y])=>new THREE.Vector2(x,y)),40),P({color:0xf4efe8,roughness:.2,clearcoat:1,side:THREE.DoubleSide}));
  bowl.position.set(-.33,.04,.22);g.add(bowl);
  const nut=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,10,8),P({vertexColors:false,roughness:.6}),36);
  const nc=['#c8a46a','#9c6b3f','#b9c47a','#e2cfa8','#7b4b2e'];
  for(let i=0;i<36;i++){const r=.12*Math.sqrt(Math.random()),a=Math.random()*Math.PI*2;M.compose(new THREE.Vector3(-.33+Math.cos(a)*r,.12+Math.random()*.03,.22+Math.sin(a)*r),Q.random(),new THREE.Vector3(1,.7,1.4));nut.setMatrixAt(i,M);nut.setColorAt(i,new THREE.Color(nc[i%5]));}
  g.add(nut);

  // Candles with living flames.
  const wax=P({color:0xfff2dc,roughness:.6,sheen:.5,sheenColor:new THREE.Color(0xffe2b0),emissive:0x3a1a00,emissiveIntensity:.25});
  const flameTex=glowTexture('rgba(255,220,140,1)','rgba(255,140,40,0)');
  const flames=[];
  [[.42,.05,-.02,.32],[.5,.05,.12,.22],[.36,.05,.22,.16]].forEach(([x,y,z,h])=>{
    const cdl=new THREE.Mesh(new THREE.CylinderGeometry(.045,.048,h,24),wax);cdl.position.set(x,y+h/2,z);g.add(cdl);
    const wick=new THREE.Mesh(new THREE.CylinderGeometry(.003,.003,.02,4),new THREE.MeshBasicMaterial({color:0x222222}));wick.position.set(x,y+h+.01,z);g.add(wick);
    const f=new THREE.Sprite(new THREE.SpriteMaterial({map:flameTex,color:0xffd28a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    f.position.set(x,y+h+.05,z);f.scale.set(.05,.11,1);g.add(f);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:flameTex,color:0xff9a3c,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}));
    halo.position.copy(f.position);halo.scale.set(.35,.35,1);g.add(halo);
    flames.push({f,halo,base:f.position.y,ph:Math.random()*10});
  });
  const light=new THREE.PointLight(0xffa24a,2.2,3.2,2);light.position.set(.45,.5,.1);g.add(light);

  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.position.set(-1.55,0,.3);g.rotation.y=.7;
  return{group:g,update(t){flames.forEach(F=>{const k=Math.sin(t*13+F.ph)*.5+Math.sin(t*7.3+F.ph*2)*.5;F.f.scale.set(.05+k*.006,.11+k*.02,1);F.f.position.y=F.base+k*.004;F.halo.material.opacity=.3+k*.06;});
    light.intensity=2.1+Math.sin(t*11)*.25+Math.sin(t*17.3)*.15;}};
}
