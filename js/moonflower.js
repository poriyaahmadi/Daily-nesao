// The moon flower: a glowing, iridescent pearl-white and silver-blue bloom with
// translucent petals, shining stamens, floating light motes and a soft halo.
// buildMoonFlower(opts) -> THREE.Group with setOpen(k 0..1) and update(t seconds).
import * as THREE from 'three';
import {petalGeometry,seeded,glowTexture} from './geometry.js';

const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

function ringTexture(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  const r=g.createRadialGradient(128,128,60,128,128,128);
  r.addColorStop(0,'rgba(190,215,255,0)');r.addColorStop(.72,'rgba(210,228,255,.55)');r.addColorStop(.8,'rgba(255,255,255,.75)');
  r.addColorStop(.88,'rgba(190,210,255,.25)');r.addColorStop(1,'rgba(190,210,255,0)');
  g.fillStyle=r;g.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

/** Petal material: physical, iridescent, slightly see-through, with a glowing fresnel rim and a slow shimmer. */
function petalMaterial(uni){
  const m=new THREE.MeshPhysicalMaterial({vertexColors:true,color:0xffffff,roughness:.28,metalness:0,
    transparent:true,opacity:.86,side:THREE.DoubleSide,
    iridescence:1,iridescenceIOR:1.45,iridescenceThicknessRange:[180,620],
    sheen:1,sheenRoughness:.35,sheenColor:new THREE.Color(0xcfe0ff),
    clearcoat:.5,clearcoatRoughness:.25,emissive:new THREE.Color(0x7f9ce8),emissiveIntensity:.3});
  m.onBeforeCompile=sh=>{
    sh.uniforms.uMfTime=uni.uTime;sh.uniforms.uMfGlow=uni.uGlow;
    sh.fragmentShader='uniform float uMfTime;uniform float uMfGlow;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      {
        vec3 mV=normalize(vViewPosition);
        float rim=pow(1.0-abs(dot(normalize(vNormal),mV)),2.2);
        float sh=0.5+0.5*sin(uMfTime*1.3+vViewPosition.x*6.0+vViewPosition.y*4.0);
        vec3 tintA=vec3(0.78,0.86,1.0),tintB=vec3(1.0,0.86,0.96);
        outgoingLight+=mix(tintA,tintB,sh*0.45)*rim*uMfGlow*1.1+vec3(0.55,0.68,1.0)*uMfGlow*0.16;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'moonflower-petal';
  return m;
}

export function buildMoonFlower({seed=11,lowPower=false,scale=1,stemHeight=1.55}={}){
  const rng=seeded(seed*97+5);
  const root=new THREE.Group();root.name='moonflower';root.scale.setScalar(scale);
  const uni={uTime:{value:0},uGlow:{value:.4}};
  const disposables=[];const keep=o=>{disposables.push(o);return o;};

  // ── stem: a soft S curve, a pale jade with a faint inner glow ──
  const stemCurve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,0,0),new THREE.Vector3(.05,stemHeight*.3,.02),new THREE.Vector3(-.05,stemHeight*.65,-.02),new THREE.Vector3(0,stemHeight,0)]);
  const stemMat=keep(new THREE.MeshPhysicalMaterial({color:0x7fa79a,roughness:.45,sheen:.6,sheenColor:new THREE.Color(0xbfe6ff),emissive:new THREE.Color(0x2a4a5a),emissiveIntensity:.4}));
  const stem=new THREE.Mesh(keep(new THREE.TubeGeometry(stemCurve,40,.028,8,false)),stemMat);root.add(stem);
  // Leaves.
  const leafGeo=keep(petalGeometry({length:.55,width:.2,baseP:.5,tipP:.7,cup:.25,curl:.6,fold:.15,segU:6,segV:10,seed:3,base:'#5d8a7c',mid:'#8bbcae',tip:'#b8dccf',edge:'#d9f0ff',edgeAmt:.4,midrib:1,midribColor:'#cfe9e2'}));
  const leafMat=keep(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.4,side:THREE.DoubleSide,sheen:.8,sheenColor:new THREE.Color(0xd8f0ff),emissive:new THREE.Color(0x1e3a44),emissiveIntensity:.5}));
  const leaves=[];
  [[.42,.4,1],[.78,2.6,.85]].forEach(([h,az,s])=>{
    const p=stemCurve.getPoint(h/stemHeight*.98);
    const g=new THREE.Group();g.position.copy(p);g.rotation.y=az;
    const l=new THREE.Mesh(leafGeo,leafMat);l.rotation.x=1.05;l.scale.setScalar(s);g.add(l);root.add(g);leaves.push({g,l,s});
  });

  // ── the head ──
  const head=new THREE.Group();head.position.copy(stemCurve.getPoint(1));root.add(head);
  const petalMat=keep(petalMaterial(uni));
  const LAYERS=[
    {n:lowPower?5:6, len:.40,w:.26,closed:-.16,open:.5,delay:.34,cup:.55,y:.035,r:.02},
    {n:lowPower?7:8, len:.54,w:.33,closed:-.06,open:.88,delay:.17,cup:.42,y:.02,r:.035},
    {n:lowPower?8:11,len:.64,w:.36,closed:.04,open:1.22,delay:0,cup:.3,y:0,r:.05},
  ];
  const petals=[];
  LAYERS.forEach((L,li)=>{
    const geos=[0,1,2].map(k=>keep(petalGeometry({length:L.len,width:L.w,baseP:.55,tipP:.38,cup:L.cup,curl:.35+li*.12,curlP:2.2,
      roll:.06,ruffle:.035,ruffleFreq:5,wobble:.03,segU:8,segV:14,seed:seed+li*7+k,
      base:'#a9bfff',mid:'#eef1ff',tip:'#fdfcff',edge:'#93b1ff',edgeAmt:.6})));
    for(let i=0;i<L.n;i++){
      const az=i/L.n*Math.PI*2+li*.37+(rng()-.5)*.12;
      const pivot=new THREE.Group();pivot.rotation.y=az;pivot.position.y=L.y;head.add(pivot);
      const tilt=new THREE.Group();tilt.position.z=L.r;pivot.add(tilt);
      const m=new THREE.Mesh(geos[i%3],petalMat);m.renderOrder=2;tilt.add(m);
      petals.push({tilt,m,L,j:rng()*.06,s:.92+rng()*.16});
    }
  });
  // Stamens: glowing filaments with pearl tips.
  const SN=lowPower?10:16;
  const filGeo=keep(new THREE.CylinderGeometry(.004,.006,.2,4).translate(0,.1,0));
  const tipGeo=keep(new THREE.SphereGeometry(.016,10,8));
  const filMat=keep(new THREE.MeshBasicMaterial({color:0xcfe2ff,transparent:true,opacity:.85}));
  const tipMat=keep(new THREE.MeshBasicMaterial({color:0xf4fbff}));
  const stamens=new THREE.Group();head.add(stamens);
  const filI=new THREE.InstancedMesh(filGeo,filMat,SN),tipI=new THREE.InstancedMesh(tipGeo,tipMat,SN);
  {const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(1,1,1),D=new THREE.Vector3();
    for(let i=0;i<SN;i++){const az=i/SN*Math.PI*2+rng()*.3,tl=.22+rng()*.3,len=.75+rng()*.5;
      E.set(0,az,0);Q.setFromEuler(E);const Q2=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),tl);Q.multiply(Q2);
      S.set(1,len,1);P.set(0,.02,0);M.compose(P,Q,S);filI.setMatrixAt(i,M);
      D.set(0,.2*len,0).applyQuaternion(Q).add(P);M.compose(D,Q,S.set(1,1,1));tipI.setMatrixAt(i,M);}
  }
  stamens.add(filI,tipI);
  const pistil=new THREE.Mesh(keep(new THREE.SphereGeometry(.045,16,12)),keep(new THREE.MeshBasicMaterial({color:0xffffff})));pistil.position.y=.06;head.add(pistil);

  // Glows (additive sprites): a core, a wide halo and a thin ring.
  const glowTex=keep(glowTexture('rgba(220,235,255,1)','rgba(160,190,255,0)'));
  const spr=(tex,color,op)=>{const s=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:tex,color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending})));s.renderOrder=3;return s;};
  const core=spr(glowTex,0xe6f0ff,.9);core.position.y=.08;head.add(core);
  const halo=spr(glowTex,0x9fb8ff,.5);halo.position.y=.1;halo.renderOrder=1;head.add(halo);
  const ring=spr(keep(ringTexture()),0xdfe8ff,.0);ring.position.y=.1;ring.renderOrder=1;head.add(ring);

  // Floating light motes around the head.
  const MN=lowPower?50:110,mp=new Float32Array(MN*3),mseed=[];
  for(let i=0;i<MN;i++){const r=.35+rng()*1.25,a=rng()*Math.PI*2,y=(rng()-.35)*1.4;mseed.push({r,a,y,sp:.15+rng()*.35,ph:rng()*6});mp[i*3]=Math.cos(a)*r;mp[i*3+1]=y;mp[i*3+2]=Math.sin(a)*r;}
  const mg=keep(new THREE.BufferGeometry());mg.setAttribute('position',new THREE.BufferAttribute(mp,3));
  const moteMat=keep(new THREE.PointsMaterial({map:glowTexture('rgba(255,255,255,1)','rgba(170,200,255,0)'),color:0xd6e4ff,size:.07,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  disposables.push(moteMat.map);
  const motes=new THREE.Points(mg,moteMat);motes.position.copy(head.position);root.add(motes);

  let open=-1;
  function setOpen(k){
    k=Math.max(0,Math.min(1,k));if(k===open)return;open=k;
    for(const p of petals){
      const e=smooth(p.L.delay,p.L.delay+.66,k+p.j);
      // a tiny overshoot as each petal settles
      const o=e+Math.sin(e*Math.PI)*.06;
      p.tilt.rotation.x=p.L.closed+(p.L.open-p.L.closed)*o;
      const s=p.s*(.62+.38*smooth(0,.6,k+p.j));p.m.scale.setScalar(s);
    }
    const st=smooth(.45,1,k);stamens.scale.set(.4+.6*st,.2+.8*st,.4+.6*st);stamens.visible=k>.3;
    pistil.scale.setScalar(.5+.5*st);
    uni.uGlow.value=.3+.9*k;
    core.scale.setScalar(.25+.5*k);core.material.opacity=.35+.6*k;
    halo.scale.setScalar(.6+2.4*smooth(.2,1,k));halo.material.opacity=.12+.42*smooth(.3,1,k);
    ring.material.opacity=.55*smooth(.75,1,k);
    moteMat.opacity=.15+.85*smooth(.3,1,k);
  }
  setOpen(0);

  function update(t){
    uni.uTime.value=t;
    head.rotation.z=Math.sin(t*.7)*.035;head.rotation.x=Math.cos(t*.55)*.03;head.rotation.y=t*.08;
    leaves.forEach((L,i)=>{L.l.rotation.z=Math.sin(t*.9+i*2)*.06;});
    const pulse=1+Math.sin(t*1.6)*.05;
    ring.scale.setScalar((1.9+Math.sin(t*.8)*.08)*(.5+.5*open));core.material.rotation=t*.2;
    halo.material.opacity=(.12+.42*smooth(.3,1,open))*pulse;
    const a=mg.attributes.position.array;
    for(let i=0;i<MN;i++){const s=mseed[i];const ang=s.a+t*s.sp*.5;const r=s.r*(.55+.45*open);
      a[i*3]=Math.cos(ang)*r;a[i*3+1]=s.y*(.5+.5*open)+Math.sin(t*s.sp*2+s.ph)*.12+((t*.06*s.sp+s.ph)%1)*.35;a[i*3+2]=Math.sin(ang)*r;}
    mg.attributes.position.needsUpdate=true;
  }

  root.setOpen=setOpen;root.update=update;root.head=head;root.halo=halo;
  root.get=()=>open;
  root.dispose=()=>{disposables.forEach(d=>d.dispose&&d.dispose());};
  return root;
}
