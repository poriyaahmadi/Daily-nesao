// Scene-level magic for the stage: light shafts through the "window", water caustics
// under the glass vase, a soft floor reflection, fireflies that write her name,
// tappable shooting-star wishes, full-moon glow, a morning dolly shot and a
// zoom out to the cosy room the whole scene sits in.
// Everything attaches through createFx(stage); nothing here edits stage.js.
import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {moonIllumination} from './sky.js';
import {openWish} from './wishes.js';

// ───────────── texts and tunables the giver might want to change ─────────────
const FX_TEXT={
  name:'نسا',                       // what the fireflies write in the air
  nameFont:"800 120px Vazirmatn",   // font used to sample the letters
};

const clamp01=t=>Math.max(0,Math.min(1,t));
const approach=(a,b,dt,rate)=>a+(b-a)*(1-Math.exp(-dt*rate));
const smooth=t=>{t=clamp01(t);return t*t*(3-2*t);};
const smoother=t=>{t=clamp01(t);return t*t*t*(t*(t*6-15)+10);};
const easeIO=t=>{t=clamp01(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;};

function glowTex(inner,outer,size=128){
  const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');
  const g=x.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);g.addColorStop(0,inner);g.addColorStop(.25,inner.replace(/[\d.]+\)$/,m=>(parseFloat(m)*.45)+')'));g.addColorStop(1,outer);
  x.fillStyle=g;x.fillRect(0,0,size,size);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const pointScale=(camera,dpr)=>(window.innerHeight*dpr)/2/Math.tan(THREE.MathUtils.degToRad(camera.fov/2));

// Additive colour, canvas alpha untouched (the canvas is transparent over a CSS sky; adding alpha leaves hard rings).
const LIGHT={blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
const additive=(o)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,...LIGHT,...o});

/**
 * createFx(stage, {quality, autoName, onWish})
 *  quality: 'high' | 'low' (default from stage.lowPower). 'low' drops the reflection and thins particles.
 *  autoName: on some nights the fireflies write her name by themselves (default true).
 *  onWish(wish|null): called after the wish sheet closes ({text,date} when saved).
 */
export function createFx(stage,{quality,autoName=true,onWish=null}={}){
  const {scene,camera,controls,renderer}=stage;
  const HQ=(quality||(stage.lowPower?'low':'high'))==='high';
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const root=new THREE.Group();root.name='fx';scene.add(root);
  const T={time:{value:0}};                     // shared time uniform
  const state={mood:'day',cloud:0,wet:0,vase:null,fullMoon:null};
  const cur={sun:0,vase:0,moon:0,refl:0};
  const disposables=[];
  // The stage's UnrealBloomPass blurs with alpha=1, which lays a dark brown veil over the transparent
  // canvas (the CSS sky behind it). Carry the glow's brightness as its alpha instead.
  stage.fx?.bloomPass?.separableBlurMaterials?.forEach(m=>{
    const f=m.fragmentShader.replace('gl_FragColor = vec4(diffuseSum/weightSum, 1.0);','vec3 c_=diffuseSum/weightSum;gl_FragColor=vec4(c_,max(c_.r,max(c_.g,c_.b)));');
    if(f!==m.fragmentShader){m.fragmentShader=f;m.needsUpdate=true;}});
  const keep=(...o)=>{disposables.push(...o);return o[0];};

  // ═════════════ 1. light shafts + dust motes ═════════════
  const SRC=new THREE.Vector3(-4.6,7.6,-1.4);
  const shaftU={uK:{value:0},uColor:{value:new THREE.Color(1,.86,.62)}};
  const shaftDefs=HQ?[[new THREE.Vector3(.05,.9,.15),.22,1.05,0],[new THREE.Vector3(-.55,.2,.7),.14,.7,2.1],[new THREE.Vector3(.65,1.5,-.35),.12,.62,4.3],[new THREE.Vector3(-.15,1.9,-.55),.09,.45,5.7]]
                    :[[new THREE.Vector3(.05,.9,.15),.22,1.05,0],[new THREE.Vector3(-.55,.2,.7),.14,.7,2.1]];
  const shaftGroup=new THREE.Group();root.add(shaftGroup);
  const shafts=shaftDefs.map(([aim,rTop,rBot,phase])=>{
    const dir=aim.clone().sub(SRC);const len=dir.length()*1.18;dir.normalize();
    const geo=keep(new THREE.CylinderGeometry(rTop,rBot,len,20,1,true));
    const mat=keep(additive({side:THREE.DoubleSide,uniforms:{uTime:T.time,uK:shaftU.uK,uColor:shaftU.uColor,uPhase:{value:phase}},
      vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vV;varying float vY;
        void main(){vUv=uv;vec4 wp=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);vY=wp.y;gl_Position=projectionMatrix*viewMatrix*wp;}`,
      fragmentShader:`uniform float uTime,uK,uPhase;uniform vec3 uColor;varying vec2 vUv;varying vec3 vN;varying vec3 vV;varying float vY;
        void main(){float s=1.-vUv.y;float edge=abs(dot(vN,vV));edge=edge*edge*edge;
          float along=smoothstep(0.,.4,s)*(1.-smoothstep(.72,1.,s))*smoothstep(0.,.9,vY);
          float a1=vUv.x*6.2831853;float streak=.5+.5*sin(a1*5.+uTime*.16+uPhase)*sin(a1*3.-uTime*.11+uPhase*2.3);
          float breathe=.85+.15*sin(uTime*.35+uPhase);
          float a=uK*edge*along*(.45+.55*streak)*breathe*.28;if(a<.002)discard;gl_FragColor=vec4(uColor,a);}`}));
    const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=5;
    m.position.copy(SRC).addScaledVector(dir,len/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().negate());
    shaftGroup.add(m);return{m,dir,len,rTop,rBot};
  });
  // Dust motes drifting inside the shafts (all motion on the GPU).
  const MOTES=HQ?110:45;
  const moteGeo=keep(new THREE.BufferGeometry());{
    const p=new Float32Array(MOTES*3),s=new Float32Array(MOTES*2);const v=new THREE.Vector3(),side=new THREE.Vector3(),up=new THREE.Vector3();
    for(let i=0;i<MOTES;i++){const sh=shafts[i%Math.min(shafts.length,3)];const k=.38+Math.random()*.55;
      side.set(0,1,0).cross(sh.dir).normalize();up.copy(side).cross(sh.dir).normalize();
      const r=(sh.rTop+(sh.rBot-sh.rTop)*k)*Math.sqrt(Math.random())*.75,a=Math.random()*Math.PI*2;
      v.copy(SRC).addScaledVector(sh.dir,sh.len*k).addScaledVector(side,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r);
      if(v.y<.15)v.y=.15+Math.random()*.4;p.set([v.x,v.y,v.z],i*3);s[i*2]=Math.random();s[i*2+1]=Math.random();}
    moteGeo.setAttribute('position',new THREE.BufferAttribute(p,3));moteGeo.setAttribute('aS',new THREE.BufferAttribute(s,2));}
  const moteMat=keep(additive({uniforms:{uTime:T.time,uK:shaftU.uK,uColor:shaftU.uColor,uScale:{value:600}},
    vertexShader:`attribute vec2 aS;uniform float uTime,uScale;varying float vA;
      void main(){vec3 p=position+vec3(sin(uTime*.13+aS.x*20.)*.14,sin(uTime*.09+aS.y*13.)*.1,cos(uTime*.11+aS.x*17.)*.14);
        vA=.25+.75*pow(max(0.,sin(uTime*(.5+aS.y)+aS.x*30.)),6.);
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(.018+.014*aS.y)*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uK;uniform vec3 uColor;varying float vA;
      void main(){float d=length(gl_PointCoord*2.-1.);float a=exp(-d*d*5.)*vA*uK;if(a<.004)discard;gl_FragColor=vec4(uColor*1.2+.15,a);}`}));
  const motes=new THREE.Points(moteGeo,moteMat);motes.frustumCulled=false;motes.renderOrder=6;shaftGroup.add(motes);

  // ═════════════ 2. caustics under the glass vase ═════════════
  const CAU_C=new THREE.Vector3(-.12,.004,.08);
  const caustMat=keep(additive({uniforms:{uTime:T.time,uK:{value:0}},
    vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uK;varying vec2 vP;
      float caustic(vec2 uv,float t){vec2 p=mod(uv*6.2831853,6.2831853)-250.;vec2 i=p;float c=1.;const float inten=.005;
        for(int n=0;n<4;n++){float tt=t*(1.-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
          c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
        c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
      void main(){vec2 q=vP;float r=length(q*vec2(1.,1.25));
        float mask=(1.-smoothstep(.3,1.6,r))*smoothstep(.3,.5,r);if(mask<.01)discard;
        float c=caustic(q*.42+.5,uTime*.45)*.85+caustic(q*.29+.21,uTime*.33+3.)*.5;
        float a=clamp(c,0.,1.6)*mask*uK*.95;gl_FragColor=vec4(vec3(.78,.97,1.)*1.3,a);}`}));
  const caustics=new THREE.Mesh(keep(new THREE.PlaneGeometry(3.4,3.4)),caustMat);
  caustics.rotation.x=-Math.PI/2;caustics.position.copy(CAU_C);caustics.renderOrder=1;caustics.frustumCulled=false;caustics.visible=false;root.add(caustics);

  // ═════════════ 3. soft floor reflection (polished table) ═════════════
  let reflector=null;const hideForRefl=[];
  if(HQ){
    const size=Math.round(Math.min(512,Math.max(256,window.innerWidth*dpr*.4)));
    reflector=new Reflector(new THREE.CircleGeometry(3.2,48),{textureWidth:size,textureHeight:Math.round(size*Math.min(2,window.innerHeight/window.innerWidth)),clipBias:.003,multisample:0,
      shader:{name:'FxReflect',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},uK:{value:0},uTexel:{value:new THREE.Vector2(1/size,1/size)}},
        vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;
          void main(){vUv=textureMatrix*vec4(position,1.);vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
        fragmentShader:`uniform sampler2D tDiffuse;uniform float uK;uniform vec2 uTexel;varying vec4 vUv;varying vec3 vW;
          void main(){vec2 uv=vUv.xy/vUv.w;vec2 o=uTexel*1.6;
            vec4 c=texture2D(tDiffuse,uv)*.4+texture2D(tDiffuse,uv+vec2(o.x,o.y))*.15+texture2D(tDiffuse,uv+vec2(-o.x,o.y))*.15+texture2D(tDiffuse,uv+vec2(o.x,-o.y))*.15+texture2D(tDiffuse,uv-o)*.15;
            float r=length(vW.xz);float fade=1.-smoothstep(.6,3.1,r);
            vec3 V=normalize(cameraPosition-vW);float fres=.55+.45*pow(1.-abs(V.y),2.);
            float a=c.a*fade*fres*uK;if(a<.003)discard;gl_FragColor=vec4(c.rgb/max(c.a,.001)*.92,a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`}});
    reflector.material.transparent=true;reflector.material.depthWrite=false;
    reflector.rotation.x=-Math.PI/2;reflector.position.y=-.001;reflector.renderOrder=-2;reflector.frustumCulled=false;
    const orig=reflector.onBeforeRender;
    reflector.onBeforeRender=(r,s,c)=>{
      if(s.overrideMaterial||cur.refl<.01||c.position.y<.05)return;
      if(!hideForRefl.length)scene.children.forEach(o=>{if(o===root||o.name==='ambient'||(o.isMesh&&Math.abs(o.rotation.x+Math.PI/2)<.01&&o.position.y<.01))hideForRefl.push(o);});
      const vis=hideForRefl.map(o=>o.visible);hideForRefl.forEach(o=>o.visible=false);
      orig.call(reflector,r,s,c);
      hideForRefl.forEach((o,i)=>o.visible=vis[i]);
    };
    scene.add(reflector);disposables.push({dispose:()=>{scene.remove(reflector);reflector.dispose();reflector.geometry.dispose();}});
  }

  // ═════════════ 4. fireflies that write her name ═════════════
  const NAME_N=HQ?190:120;
  const nameGeo=keep(new THREE.BufferGeometry());const nP=new Float32Array(NAME_N*3),nB=new Float32Array(NAME_N);
  nameGeo.setAttribute('position',new THREE.BufferAttribute(nP,3));nameGeo.setAttribute('aB',new THREE.BufferAttribute(nB,1));
  const nameMat=keep(additive({uniforms:{uScale:{value:600}},
    vertexShader:`attribute float aB;uniform float uScale;varying float vB;void main(){vB=aB;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(.06+.05*min(aB,1.))*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying float vB;void main(){float d=length(gl_PointCoord*2.-1.);float core=exp(-d*d*16.);float halo=exp(-d*d*3.2)*.4;
      float a=(core+halo)*vB;if(a<.004)discard;gl_FragColor=vec4(vec3(1.,.87,.5)+vec3(.25,.15,-.1)*core,a);}`}));
  const namePts=new THREE.Points(nameGeo,nameMat);namePts.frustumCulled=false;namePts.visible=false;namePts.renderOrder=8;root.add(namePts);
  let nameTargets=null,nameAnim=null;
  const nameSeeds=Array.from({length:NAME_N},()=>({d:Math.random()*.7,j:new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5),c:new THREE.Vector3((Math.random()-.5)*1.6,.6+Math.random()*1.2,(Math.random()-.5)*1.2),
    v:new THREE.Vector3(),ph:Math.random()*6.28,s:new THREE.Vector3(),tw:.8+Math.random()*1.6}));
  async function sampleName(text){
    try{await document.fonts?.load(FX_TEXT.nameFont,text);}catch{}
    const W=512,H=200,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
    x.fillStyle='#fff';x.font=FX_TEXT.nameFont;x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillText(text,W/2,H/2);
    const d=x.getImageData(0,0,W,H).data,pts=[];
    for(let y=0;y<H;y+=3)for(let xx=0;xx<W;xx+=3)if(d[(y*W+xx)*4+3]>140)pts.push([xx,y]);
    if(!pts.length)return null;
    let minX=W,maxX=0,minY=H,maxY=0;pts.forEach(([a,b])=>{minX=Math.min(minX,a);maxX=Math.max(maxX,a);minY=Math.min(minY,b);maxY=Math.max(maxY,b);});
    // Spread evenly: shuffle, then take NAME_N.
    for(let i=pts.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pts[i],pts[j]]=[pts[j],pts[i]];}
    const span=Math.max(1,maxX-minX),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
    return Array.from({length:NAME_N},(_,i)=>{const[a,b]=pts[i%pts.length];return[(a-cx)/span,-(b-cy)/span];});
  }
  const nRight=new THREE.Vector3(),nUp=new THREE.Vector3(),nCenter=new THREE.Vector3(),tmpV=new THREE.Vector3(),tmpV2=new THREE.Vector3();
  /** Fireflies gather and spell the name above the bouquet, hold, then scatter. Resolves when done. */
  async function writeName(text=FX_TEXT.name,{hold=4}={}){
    if(nameAnim)return nameAnim.promise;
    const targets=await sampleName(text);if(!targets)return;
    nameTargets=targets;
    const amb=stage.ambient?.fireflies;const ff=amb&&amb.visible?amb:null;
    nameSeeds.forEach((s,i)=>{
      if(ff){const k=i%ff.count;s.s.set(ff.positions[k*3],ff.positions[k*3+1],ff.positions[k*3+2]).addScaledVector(s.j,i<ff.count?0:.5);}
      else{const a=Math.random()*Math.PI*2,r=1.3+Math.random()*1.4;s.s.set(Math.cos(a)*r,.5+Math.random()*2.4,Math.sin(a)*r);}
      s.v.set((Math.random()-.5)*2.4,.6+Math.random()*1.6,(Math.random()-.5)*2.4);});
    stage.ambient?.setFireflies?.(false);
    let resolve;const promise=new Promise(r=>resolve=r);
    let topY=3.2;try{topY=new THREE.Box3().setFromObject(stage.bouquet.flowers||stage.bouquet.group).max.y+.85;}catch{}
    nameAnim={y:Math.min(4.6,Math.max(2.8,topY)),t:0,gather:2.8,hold,scatter:2.6,fromFF:!!ff,resolve,promise};namePts.visible=true;
    return promise;
  }
  function updateName(dt,t){
    const A=nameAnim;A.t+=dt;const{gather,hold,scatter}=A,end=gather+hold+scatter;
    camera.updateMatrixWorld();nRight.setFromMatrixColumn(camera.matrixWorld,0);nUp.setFromMatrixColumn(camera.matrixWorld,1);
    // The word floats over the bouquet, a little toward the camera, sized to the view.
    nCenter.set(.1,A.y,0).addScaledVector(tmpV.setFromMatrixColumn(camera.matrixWorld,2),.6);
    const width=Math.min(2.1,Math.max(1.4,camera.position.distanceTo(nCenter)*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect*.85));
    for(let i=0;i<NAME_N;i++){const s=nameSeeds[i],[tx,ty]=nameTargets[i];
      tmpV.copy(nCenter).addScaledVector(nRight,tx*width).addScaledVector(nUp,ty*width);
      tmpV.x+=Math.sin(t*1.3+s.ph)*.012;tmpV.y+=Math.cos(t*1.1+s.ph)*.012;
      let b;const tt=A.t;
      if(tt<gather+hold){const k=smoother((tt-s.d)/(gather-.7));const ik=1-k;
        // Quadratic bezier: start → a lifted control point → its letter position.
        tmpV2.copy(s.s).add(s.c);
        nP[i*3]=ik*ik*s.s.x+2*ik*k*tmpV2.x+k*k*tmpV.x;nP[i*3+1]=ik*ik*s.s.y+2*ik*k*tmpV2.y+k*k*tmpV.y;nP[i*3+2]=ik*ik*s.s.z+2*ik*k*tmpV2.z+k*k*tmpV.z;
        const fadeIn=A.fromFF&&i<18?1:smooth(tt/.9);
        b=fadeIn*(k<1?.55+.45*k:.75+.35*Math.pow(Math.max(0,Math.sin(t*s.tw+s.ph)),3));
      }else{const k=(tt-gather-hold)/scatter,e=k*k*.6+k*.6;
        nP[i*3]=tmpV.x+s.v.x*e;nP[i*3+1]=tmpV.y+s.v.y*e*.8;nP[i*3+2]=tmpV.z+s.v.z*e;
        b=(1-smooth(k))*(.6+.4*Math.max(0,Math.sin(t*s.tw*2+s.ph)));}
      nB[i]=b;}
    nameGeo.attributes.position.needsUpdate=true;nameGeo.attributes.aB.needsUpdate=true;
    if(A.t>gather+hold+.4)stage.ambient?.setFireflies?.(true);
    if(A.t>=end){namePts.visible=false;nameAnim=null;stage.ambient?.setFireflies?.(true);A.resolve();}
  }

  // ═════════════ 5. shooting-star wishes ═════════════
  const orbTex=keep(glowTex('rgba(255,248,236,1)','rgba(255,210,235,0)'));
  const orb=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:orbTex,transparent:true,depthWrite:false,...LIGHT,opacity:0})));
  const orbHalo=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:orbTex,color:0xffb8d8,transparent:true,depthWrite:false,...LIGHT,opacity:0})));
  orb.frustumCulled=orbHalo.frustumCulled=false;orb.visible=orbHalo.visible=false;orb.renderOrder=orbHalo.renderOrder=9;root.add(orb,orbHalo);
  let wishOrb=null;            // {local: camera-space position, t, mode:'wait'|'fly'|'fade'}
  function catchWish(){
    const p=stage.ambient?.catchShoot?.();if(!p)return false;
    camera.updateMatrixWorld();
    wishOrb={local:camera.worldToLocal(p.clone()),t:0,mode:'wait',k:0};orb.visible=orbHalo.visible=true;
    openWish().then(w=>{if(wishOrb){wishOrb.mode=w?'fly':'fade';wishOrb.t=0;}try{onWish&&onWish(w);}catch(e){console.error(e);}});
    return true;
  }
  function updateWish(dt,t){
    const W=wishOrb;W.t+=dt;
    if(W.mode==='wait')W.k=Math.min(1,W.k+dt*3);
    if(W.mode==='fly'){W.local.y+=dt*(2+W.t*9);W.local.x+=Math.sin(W.t*6)*dt*.8;W.k=Math.max(0,1-W.t/2.4);}
    if(W.mode==='fade')W.k=Math.max(0,W.k-dt*1.5);
    camera.updateMatrixWorld();orb.position.copy(W.local).applyMatrix4(camera.matrixWorld);orbHalo.position.copy(orb.position);
    const pulse=1+.12*Math.sin(t*4);const s=W.mode==='fly'?.7+.5*W.k:1;
    orb.scale.setScalar(1.1*pulse*s);orbHalo.scale.setScalar(4.2*pulse*s);
    orb.material.opacity=W.k;orbHalo.material.opacity=.55*W.k;
    if(W.mode!=='wait'&&W.k<=0){orb.visible=orbHalo.visible=false;wishOrb=null;}
  }

  // ═════════════ 6. full-moon bioluminescence ═════════════
  const SPORES=HQ?130:55;
  const sporeGeo=keep(new THREE.BufferGeometry());{
    const p=new Float32Array(SPORES*3),s=new Float32Array(SPORES*4);for(let i=0;i<SPORES*4;i++)s[i]=Math.random();
    sporeGeo.setAttribute('position',new THREE.BufferAttribute(p,3));sporeGeo.setAttribute('aSeed',new THREE.BufferAttribute(s,4));}
  const moonU={uK:{value:0}};
  const sporeMat=keep(additive({uniforms:{uTime:T.time,uK:moonU.uK,uScale:{value:600}},
    vertexShader:`attribute vec4 aSeed;uniform float uTime,uScale;varying float vA;varying vec3 vC;
      void main(){const float H=2.8;float y=mod(uTime*(.1+.12*aSeed.x)+aSeed.y*H,H);float r=.45+aSeed.z*2.5;
        float an=aSeed.w*6.2831853+uTime*.05*(aSeed.x-.5)+sin(uTime*.4+aSeed.y*9.)*.18;
        vec3 p=vec3(cos(an)*r,y,sin(an)*r);vA=smoothstep(0.,.35,y)*(1.-smoothstep(H*.55,H,y))*(.55+.45*sin(uTime*2.2+aSeed.x*20.));
        vC=mix(vec3(.38,1.,.86),vec3(1.,.55,.85),step(.55,fract(aSeed.y*7.3)));
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(.035+.03*aSeed.z)*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uK;varying float vA;varying vec3 vC;
      void main(){float d=length(gl_PointCoord*2.-1.);float a=(exp(-d*d*10.)+exp(-d*d*2.5)*.3)*vA*uK;if(a<.004)discard;gl_FragColor=vec4(vC,a);}`}));
  const spores=new THREE.Points(sporeGeo,sporeMat);spores.frustumCulled=false;spores.visible=false;spores.renderOrder=7;root.add(spores);
  const groundGlow=new THREE.Mesh(keep(new THREE.CircleGeometry(3.4,48)),keep(additive({uniforms:{uTime:T.time,uK:moonU.uK},
    vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uK;varying vec2 vP;
      void main(){float d=length(vP)/3.4;float base=pow(1.-smoothstep(0.,1.,d),1.6);float an=atan(vP.y,vP.x);
        float m=.5+.5*sin(an*3.+uTime*.25+d*7.);float pulse=.75+.25*sin(uTime*.9+d*9.-an);
        vec3 c=mix(vec3(.25,.95,.82),vec3(1.,.5,.82),m);float a=base*pulse*uK*.34;if(a<.003)discard;gl_FragColor=vec4(c,a);}`})));
  groundGlow.rotation.x=-Math.PI/2;groundGlow.position.y=.006;groundGlow.renderOrder=1;groundGlow.visible=false;root.add(groundGlow);
  let glowSent=-1;

  // ═════════════ camera driver (dolly + world zoom) ═════════════
  let drive=null,hold=null,saved=null;
  const poseNow=()=>({pos:camera.position.clone(),target:controls.target.clone()});
  function savePose(){saved={pos:camera.position.clone(),target:controls.target.clone(),enabled:controls.enabled,autoRotate:controls.autoRotate,minD:controls.minDistance,maxD:controls.maxDistance};
    controls.enabled=false;controls.autoRotate=false;controls.minDistance=0;controls.maxDistance=Infinity;}
  function restorePose(){if(!saved)return;const s=saved;saved=null;camera.position.copy(s.pos);controls.target.copy(s.target);camera.lookAt(s.target);
    controls.minDistance=s.minD;controls.maxDistance=s.maxD;controls.enabled=s.enabled;controls.autoRotate=s.autoRotate;controls.update?.(0);}
  function driveTo(to,dur,{ease=easeIO,targetEase,arc=0,onStep}={}){
    return new Promise(resolve=>{const from=poseNow();drive={from,to,t:0,dur,ease,targetEase:targetEase||ease,arc,onStep,resolve};});
  }
  function updateDrive(dt){
    const D=drive;D.t+=dt/D.dur;const k=D.ease(D.t),kt=D.targetEase(D.t);
    camera.position.lerpVectors(D.from.pos,D.to.pos,k);if(D.arc)camera.position.y+=Math.sin(Math.PI*clamp01(D.t))*D.arc;
    controls.target.lerpVectors(D.from.target,D.to.target,kt);camera.lookAt(controls.target);
    D.onStep&&D.onStep(clamp01(D.t));
    if(D.t>=1){drive=null;D.resolve();}
  }

  // ═════════════ 7. morning dolly ═════════════
  let dolly=null;
  function topHead(){
    const b=stage.bouquet,sys=b?.system;if(!sys||!sys.flowers?.length)return null;
    b.flowers.updateWorldMatrix(true,false);let best=null,by=-1;const w=new THREE.Vector3();
    for(const h of sys.flowers){w.copy(sys.heads[h].position).applyMatrix4(b.flowers.matrixWorld);const score=w.y+w.z*.35;if(score>by){by=score;best=w.clone();}}
    if(!best)return null;
    const hit=b.pick(new THREE.Ray(camera.position.clone(),best.clone().sub(camera.position).normalize()));
    return hit||{world:best,worldUp:new THREE.Vector3(0,1,0),radius:.25};
  }
  /** Extreme macro on the top flower, then a slow pull back to the normal framing. Touch skips ahead. */
  function morningDolly({dur=4.6}={}){
    if(dolly||drive||saved)return Promise.resolve();
    if(stage.inMacro)stage.exitMacro();
    const head=topHead();if(!head)return Promise.resolve();
    renderer.domElement.style.opacity='1';
    savePose();const home={pos:saved.pos.clone(),target:saved.target.clone()};
    const dir=home.pos.clone().sub(head.world).normalize().lerp(head.worldUp,.45).normalize();
    const start={pos:head.world.clone().addScaledVector(dir,Math.max(.32,(head.radius||.25)*2.6)),target:head.world.clone()};
    camera.position.copy(start.pos);controls.target.copy(start.target);camera.lookAt(start.target);
    const bokeh=stage.fx?.bokeh,useBokeh=!!bokeh&&!stage.lowPower;
    const bo=useBokeh?{en:bokeh.enabled,ap:bokeh.uniforms.aperture.value,mb:bokeh.uniforms.maxblur.value}:null;
    if(useBokeh){bokeh.enabled=true;bokeh.uniforms.maxblur.value=.02;}
    const finish=()=>{if(useBokeh){bokeh.enabled=bo.en;bokeh.uniforms.aperture.value=bo.ap;bokeh.uniforms.maxblur.value=bo.mb;}
      window.removeEventListener('pointerdown',skip,true);dolly=null;restorePose();};
    const skip=()=>{if(!drive||drive.skipped)return;const r=drive.resolve;drive=null;
      driveTo(home,.75,{ease:smooth}).then(r);drive.skipped=true;};
    window.addEventListener('pointerdown',skip,true);
    const p=driveTo(home,dur,{ease:t=>smoother(Math.pow(clamp01(t),.85)),targetEase:t=>smoother((t-.12)/.88),arc:.25,
      onStep:k=>{if(useBokeh)bokeh.uniforms.aperture.value=bo.ap+(.09-bo.ap)*(1-smooth(k/.8));}}).then(finish);
    dolly={promise:p};return p;
  }

  // ═════════════ 8. the room around the table ═════════════
  let world=null,worldK=0,worldOut=false;const worldMats=[];
  function buildWorld(){
    const g=new THREE.Group();g.name='fx-world';g.visible=false;
    const M=(m)=>{m.transparent=true;m.opacity=0;worldMats.push(m);disposables.push(m);if(m.map)disposables.push(m.map);return m;};
    const G=(geo)=>keep(geo);
    const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
    const Y0=-9;     // room floor
    // Wallpaper: plum with soft stripes and tiny dots; a warm glow near the window.
    const wallTex=tex(512,512,(x,w,h)=>{x.fillStyle='#4a3045';x.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=32){x.fillStyle='rgba(255,220,235,.045)';x.fillRect(i,0,14,h);}
      x.fillStyle='rgba(255,226,240,.09)';for(let yy=8;yy<h;yy+=32)for(let xx=(yy/32%2)*16+8;xx<w;xx+=32){x.beginPath();x.arc(xx,yy,2,0,7);x.fill();}});
    wallTex.wrapS=wallTex.wrapT=THREE.RepeatWrapping;wallTex.repeat.set(1/4,1/4);
    // Back wall with a window opening (x -3.9..1.9, y 1.4..8.2) at z=-7.
    const WX0=-3.9,WX1=1.9,WY0=1.4,WY1=8.2,WZ=-7;
    const sh=new THREE.Shape();sh.moveTo(-9,Y0);sh.lineTo(32,Y0);sh.lineTo(32,20);sh.lineTo(-9,20);sh.lineTo(-9,Y0);
    const hole=new THREE.Path();hole.moveTo(WX0,WY0);hole.lineTo(WX0,WY1);hole.lineTo(WX1,WY1);hole.lineTo(WX1,WY0);hole.lineTo(WX0,WY0);sh.holes.push(hole);
    const wallMat=M(new THREE.MeshBasicMaterial({map:wallTex,color:0xffffff}));
    const back=new THREE.Mesh(G(new THREE.ShapeGeometry(sh)),wallMat);back.position.z=WZ;g.add(back);
    const leftWall=new THREE.Mesh(G(new THREE.PlaneGeometry(50,29)),M(new THREE.MeshBasicMaterial({map:wallTex,color:0xc9b5c4})));
    leftWall.geometry.attributes.uv.array.forEach((v,i,a)=>{a[i]=v*(i%2?29:50);});
    leftWall.rotation.y=Math.PI/2;leftWall.position.set(-9,Y0+14.5,WZ+25);g.add(leftWall);
    // Skirting board.
    const skirt=new THREE.Mesh(G(new THREE.BoxGeometry(41,.6,.12)),M(new THREE.MeshBasicMaterial({color:0x2c1d29})));skirt.position.set(11.5,Y0+.3,WZ+.06);g.add(skirt);
    // Floor: warm wooden planks, a round rug.
    const floorTex=tex(256,256,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#3b2622':'#432b26';x.fillRect(0,i*32,w,32);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,i*32,w,2);
      x.fillRect(((i*97)%w),i*32,2,32);}});
    floorTex.wrapS=floorTex.wrapT=THREE.RepeatWrapping;floorTex.repeat.set(10,10);
    const floorM=new THREE.Mesh(G(new THREE.PlaneGeometry(80,80)),M(new THREE.MeshBasicMaterial({map:floorTex,color:0xb8a0a8})));floorM.rotation.x=-Math.PI/2;floorM.position.set(10,Y0,25);g.add(floorM);
    const rugTex=tex(256,256,(x,w,h)=>{const r=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'#c98aa6');r.addColorStop(.78,'#b47896');r.addColorStop(.8,'#f1c6d8');r.addColorStop(.84,'#b47896');r.addColorStop(.97,'#a36c88');r.addColorStop(1,'rgba(163,108,136,0)');x.fillStyle=r;x.fillRect(0,0,w,h);});
    const rug=new THREE.Mesh(G(new THREE.CircleGeometry(8,48)),M(new THREE.MeshBasicMaterial({map:rugTex,color:0x9a8090})));rug.rotation.x=-Math.PI/2;rug.position.set(0,Y0+.02,0);g.add(rug);
    // The little round table the whole scene stands on.
    const wood=M(new THREE.MeshStandardMaterial({color:0x7a4b3a,roughness:.38,metalness:0,envMapIntensity:.8}));
    const top=new THREE.Mesh(G(new THREE.CylinderGeometry(3.55,3.45,.3,64)),wood);top.position.y=-.155;g.add(top);
    const lip=new THREE.Mesh(G(new THREE.TorusGeometry(3.5,.06,8,64)),wood);lip.rotation.x=Math.PI/2;lip.position.y=-.03;g.add(lip);
    const prof=[[0,Y0],[2.1,Y0],[2.0,Y0+.25],[1.1,Y0+.55],[.55,Y0+1.6],[.4,Y0+4.5],[.55,-1.6],[.42,-1.15],[.9,-.55],[1.6,-.3],[0,-.3]].map(([r,y])=>new THREE.Vector2(r,y));
    const leg=new THREE.Mesh(G(new THREE.LatheGeometry(prof,32)),wood);g.add(leg);
    // Window: cream frame, mullions, a sill; the city outside.
    const frameM=M(new THREE.MeshLambertMaterial({color:0xf3e6ec}));
    const bar=(w,h,x,y,d=.35)=>{const m=new THREE.Mesh(G(new THREE.BoxGeometry(w,h,d)),frameM);m.position.set(x,y,WZ+.1);g.add(m);};
    const cxW=(WX0+WX1)/2,cyW=(WY0+WY1)/2;
    bar(WX1-WX0+.5,.25,cxW,WY1+.12);bar(.25,WY1-WY0+.5,WX0-.12,cyW);bar(.25,WY1-WY0+.5,WX1+.12,cyW);bar(.12,WY1-WY0,cxW,cyW,.15);bar(WX1-WX0,.12,cxW,WY0+(WY1-WY0)*.62,.15);
    const sill=new THREE.Mesh(G(new THREE.BoxGeometry(WX1-WX0+1.1,.22,1.1)),frameM);sill.position.set(cxW,WY0-.1,WZ+.45);g.add(sill);
    // Outside: sky + generic skyline with twinkling windows (one draw).
    const cityTex=tex(1024,512,(x,w,h)=>{x.clearRect(0,0,w,h);let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
      const layer=(base,maxH,col,lit,step)=>{let xx=0;while(xx<w){const bw=step*(.6+rnd()*1.2),bh=base+rnd()*maxH;x.fillStyle=col;x.fillRect(xx,h-bh,bw+1,bh);
        if(rnd()<.25){x.fillRect(xx+bw*.45,h-bh-14-rnd()*20,2,20);}
        for(let wy=h-bh+6;wy<h-4;wy+=7)for(let wx=xx+3;wx<xx+bw-3;wx+=6)if(rnd()<lit){x.fillStyle=`rgba(${255},${200+rnd()*50|0},${120+rnd()*80|0},${.5+rnd()*.5})`;x.fillRect(wx,wy,2,3);x.fillStyle=col;}
        xx+=bw;}};
      layer(60,120,'#2a2140',.18,26);layer(30,90,'#1e1830',.25,34);layer(10,50,'#151022',.3,40);});
    const cityMat=M(new THREE.ShaderMaterial({uniforms:{uTime:T.time,uNight:{value:1},uMap:{value:cityTex},opacity:{value:0}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float uTime,uNight,opacity;uniform sampler2D uMap;varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        void main(){vec3 nightSky=mix(vec3(.13,.09,.2),vec3(.03,.03,.09),vUv.y);vec3 daySky=mix(vec3(1.,.86,.82),vec3(.62,.78,.95),vUv.y);
          vec3 sky=mix(daySky,nightSky,uNight);vec2 g=floor(vUv*vec2(240.,140.));float st=step(.992,h(g))*step(.45,vUv.y)*uNight;
          sky+=st*(.5+.5*sin(uTime*2.+h(g+3.)*40.));
          vec2 uv=vec2(vUv.x,vUv.y*1.9);vec4 c=texture2D(uMap,uv);if(uv.y>1.)c=vec4(0.);
          float lum=max(c.r,max(c.g,c.b));float isWin=step(.45,lum);
          vec2 cell=floor(uv*vec2(170.,73.));float tw=.6+.4*sin(uTime*(.6+h(cell)*2.)+h(cell+7.)*30.);
          vec3 bld=mix(mix(vec3(.55,.5,.6),c.rgb,isWin*0.),c.rgb,uNight);
          vec3 win=c.rgb*mix(.15,1.3*tw,uNight);
          vec3 col=mix(sky,isWin>.5?win:bld*mix(1.4,1.,uNight),c.a);
          gl_FragColor=vec4(col,opacity);
          #include <colorspace_fragment>
        }`}));
    const city=new THREE.Mesh(G(new THREE.PlaneGeometry(64,40)),cityMat);city.position.set(cxW,18,-34);g.add(city);
    // Curtains: soft folds, tied back on both sides; a brass rod.
    const curtGeo=G(new THREE.PlaneGeometry(2.4,9.6,28,1));{const a=curtGeo.attributes.position;for(let i=0;i<a.count;i++){const xx=a.getX(i),yy=a.getY(i);
      const pinch=1-.35*Math.exp(-Math.pow((yy+1.2)/1.2,2));a.setX(i,xx*pinch);a.setZ(i,Math.sin(xx*7.5)*.16+.18);}curtGeo.computeVertexNormals();}
    const curtMat=M(new THREE.MeshLambertMaterial({color:0xe2a9c0,side:THREE.DoubleSide}));
    [[WX0-.7,1],[WX1+.7,-1]].forEach(([x,f])=>{const c=new THREE.Mesh(curtGeo,curtMat);c.position.set(x,WY1-3.9,WZ+.25);c.scale.x=f;g.add(c);});
    const rod=new THREE.Mesh(G(new THREE.CylinderGeometry(.07,.07,WX1-WX0+4.4,10)),M(new THREE.MeshStandardMaterial({color:0xd8b27a,metalness:.8,roughness:.3})));rod.rotation.z=Math.PI/2;rod.position.set(cxW,WY1+.85,WZ+.4);g.add(rod);
    // Fairy-light garland: two swags over the window and one along the wall.
    const swags=[[-7.5,-2.3,10.2,1.3],[-2.3,4.6,10.2,1.6],[4.6,13,10.2,1.8]];const bulbs=[],wire=[];
    swags.forEach(([a,b,y,droop])=>{const n=18;for(let i=0;i<=n;i++){const k=i/n,x=a+(b-a)*k,yy=y-droop*4*k*(1-k);wire.push(new THREE.Vector3(x,yy,WZ+.18));if(i%2===1)bulbs.push(new THREE.Vector3(x,yy-.12,WZ+.3));}});
    const wireLine=new THREE.Line(G(new THREE.BufferGeometry().setFromPoints(wire)),M(new THREE.LineBasicMaterial({color:0x1f2a1e})));g.add(wireLine);
    const bGeo=G(new THREE.BufferGeometry().setFromPoints(bulbs));const bS=new Float32Array(bulbs.length);for(let i=0;i<bulbs.length;i++)bS[i]=Math.random();
    bGeo.setAttribute('aS',new THREE.BufferAttribute(bS,1));
    const bulbMat=M(additive({uniforms:{uTime:T.time,uScale:{value:600},opacity:{value:0}},
      vertexShader:`attribute float aS;uniform float uTime,uScale;varying float vA;varying vec3 vC;
        void main(){vA=.65+.35*sin(uTime*(1.2+aS*2.)+aS*40.);vC=aS<.33?vec3(1.,.78,.45):aS<.66?vec3(1.,.6,.75):vec3(1.,.9,.7);
          vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=1.1*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float opacity;varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord*2.-1.);float a=(exp(-d*d*60.)*1.5+exp(-d*d*7.)*.35)*vA*opacity;if(a<.004)discard;gl_FragColor=vec4(vC,a);}`}));
    const bulbPts=new THREE.Points(bGeo,bulbMat);bulbPts.frustumCulled=false;g.add(bulbPts);
    // A small framed photo and a potted plant to make the corner feel lived-in.
    const frame=new THREE.Mesh(G(new THREE.BoxGeometry(2.4,3,.12)),M(new THREE.MeshLambertMaterial({color:0xd8b27a})));frame.position.set(7.2,4.2,WZ+.08);g.add(frame);
    const photoTex=tex(128,160,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#f6dfe6');gr.addColorStop(1,'#c9a6d8');x.fillStyle=gr;x.fillRect(0,0,w,h);
      x.fillStyle='#e7a6c2';x.beginPath();const cx=w/2,cy=h*.52,s=26;x.moveTo(cx,cy+s);x.bezierCurveTo(cx-s*1.6,cy-s*.2,cx-s*.6,cy-s*1.3,cx,cy-s*.4);x.bezierCurveTo(cx+s*.6,cy-s*1.3,cx+s*1.6,cy-s*.2,cx,cy+s);x.fill();});
    const photo=new THREE.Mesh(G(new THREE.PlaneGeometry(2,2.6)),M(new THREE.MeshBasicMaterial({map:photoTex})));photo.position.set(7.2,4.2,WZ+.15);g.add(photo);
    const pot=new THREE.Mesh(G(new THREE.CylinderGeometry(1.2,.9,2.2,24)),M(new THREE.MeshLambertMaterial({color:0xe9d6cf})));pot.position.set(-6.4,Y0+1.1,-4.6);g.add(pot);
    const leafMat=M(new THREE.MeshLambertMaterial({color:0x5f8f6a,side:THREE.DoubleSide}));const leafGeo=G(new THREE.SphereGeometry(1,10,8).scale(.35,1.5,.12));
    for(let i=0;i<9;i++){const l=new THREE.Mesh(leafGeo,leafMat);const a=i/9*Math.PI*2;l.position.set(-6.4+Math.cos(a)*.5,Y0+3.3+Math.sin(i*2.3)*.4,-4.6+Math.sin(a)*.5);l.rotation.set(Math.sin(a)*.6,a,Math.cos(a)*.6);g.add(l);}
    root.add(g);
    return{group:g,wallMat,cityMat,bulbMat,floorM,
      pose(){const T0=new THREE.Vector3(-.5,-1.4,-1.4);const off=camera.position.clone().sub(controls.target);let az=Math.atan2(off.x,off.z);az=Math.max(-.2,Math.min(.5,az));
        const el=.2,dist=camera.aspect<.8?41:31;return{pos:T0.clone().add(new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(dist)),target:T0};}};
  }
  function setWorldK(k){worldK=k;if(!world)return;
    world.group.visible=k>.001;worldMats.forEach(m=>{if(m.uniforms&&m.uniforms.opacity)m.uniforms.opacity.value=k;else m.opacity=k;});
    const amb=scene.getObjectByName('ambient');if(amb)amb.visible=k<.6;
    // The stage's 14×14 shadow-catcher writes depth and would punch holes in the walls: not while the room shows.
    if(!floorMats)floorMats=scene.children.filter(o=>o.isMesh&&o.material&&o.material.isShadowMaterial).map(o=>({m:o.material,dw:o.material.depthWrite}));
    floorMats.forEach(f=>{f.m.depthWrite=k>.001?false:f.dw;});}
  let floorMats=null;
  let worldBusy=null;
  /** Pull far back to reveal the table, the room corner and the city outside. */
  async function zoomOut(){
    if(worldOut||worldBusy)return worldBusy;
    if(dolly)await dolly.promise;
    if(stage.inMacro){stage.exitMacro();await new Promise(r=>setTimeout(r,1150));}
    if(!world)world=buildWorld();
    savePose();
    const P=world.pose();
    worldBusy=driveTo(P,3.6,{arc:1.2,targetEase:t=>easeIO(Math.pow(clamp01(t),.8)),onStep:k=>setWorldK(smooth(k/.45))}).then(()=>{worldOut=true;worldBusy=null;hold={pos:P.pos.clone(),target:P.target.clone(),t:0};});
    return worldBusy;
  }
  /** Push back in to the bouquet and give the camera back to the user. */
  async function zoomIn(){
    if(worldBusy)await worldBusy;
    if(!worldOut)return;
    hold=null;
    const home={pos:saved.pos.clone(),target:saved.target.clone()};
    worldBusy=driveTo(home,3,{arc:.8,targetEase:t=>easeIO(Math.pow(clamp01(t),1.25)),onStep:k=>setWorldK(1-smooth((k-.55)/.45))}).then(()=>{setWorldK(0);worldOut=false;worldBusy=null;restorePose();});
    return worldBusy;
  }

  // ═════════════ per frame ═════════════
  let autoNameAt=-1,autoNameDone=false;
  const autoNight=(()=>{const d=new Date();const n=d.getFullYear()*372+d.getMonth()*31+d.getDate();return(n*2654435761>>>0)%3===0;})();
  function update(dt,t){
    T.time.value=t;
    const night=state.mood==='night';
    // Shafts.
    const sunTarget=night?0:({morning:.85,day:.6,golden:1}[state.mood]??.6)*(1-state.cloud*.85)*(1-state.wet);
    cur.sun=approach(cur.sun,worldK>.5?sunTarget*.5:sunTarget,dt,1.2);shaftU.uK.value=cur.sun;shaftGroup.visible=cur.sun>.01;
    if(state.mood==='golden')shaftU.uColor.value.setRGB(1,.7,.42);else if(state.mood==='morning')shaftU.uColor.value.setRGB(1,.86,.78);else shaftU.uColor.value.setRGB(1,.9,.7);
    const ps=pointScale(camera,dpr);moteMat.uniforms.uScale.value=ps;nameMat.uniforms.uScale.value=ps;sporeMat.uniforms.uScale.value=ps;
    // Caustics follow the wrap (auto) unless forced by setVase.
    const vaseOn=state.vase!=null?state.vase:stage.bouquet?.wrap==='vase';
    cur.vase=approach(cur.vase,vaseOn?(night?.55:1)*(1-state.cloud*.4):0,dt,1.5);caustMat.uniforms.uK.value=cur.vase;caustics.visible=cur.vase>.01;
    // Reflection.
    if(reflector){cur.refl=approach(cur.refl,night?.3:.2,dt,1);reflector.material.uniforms.uK.value=cur.refl;reflector.visible=cur.refl>.01;}
    // Full moon.
    const moonTarget=state.fullMoon!=null?state.fullMoon:(night&&moonIllumination()>.95?1:0);
    cur.moon=approach(cur.moon,moonTarget*(1-state.wet*.7),dt,.6);moonU.uK.value=cur.moon;spores.visible=groundGlow.visible=cur.moon>.01;
    if(Math.abs(cur.moon-glowSent)>.02||(cur.moon===0&&glowSent!==0)){glowSent=cur.moon<.005?0:cur.moon;stage.bouquet?.setGlow?.(glowSent);}
    // Name in the air.
    if(nameAnim)updateName(dt,t);
    else if(autoName&&!autoNameDone&&night&&autoNight&&state.wet<.1){if(autoNameAt<0)autoNameAt=t+25+Math.random()*30;else if(t>autoNameAt){autoNameDone=true;writeName();}}
    if(wishOrb)updateWish(dt,t);
    // Camera.
    if(drive)updateDrive(dt);
    else if(hold){hold.t+=dt;camera.position.copy(hold.pos);camera.position.x+=Math.sin(hold.t*.25)*.9;camera.position.y+=Math.sin(hold.t*.19)*.35;controls.target.copy(hold.target);camera.lookAt(hold.target);}
    if(world&&worldK>0){world.cityMat.uniforms.uNight.value=approach(world.cityMat.uniforms.uNight.value,night?1:0,dt,2);
      world.wallMat.color.setScalar(night?.78:1);world.bulbMat.uniforms.uScale.value=ps;}
  }

  stage.addExtension({name:'fx',update,tap:r=>{if(stage.ambient?.hitShoot?.(r,.11)&&catchWish())return 'wish';return false;}});

  return{
    /** Mood from stage.setTimeOfDay() and the live weather; drives shafts, caustic strength, reflection and the room's sky. */
    setSun({mood,cloud,rain,snow}={}){if(mood)state.mood=mood;if(cloud!=null)state.cloud=clamp01(cloud);if(rain!=null||snow!=null)state.wet=clamp01(Math.max(rain||0,snow||0)*1.5);},
    /** true/false forces the vase caustics; null (default) follows stage.bouquet.wrap==='vase'. */
    setVase(on){state.vase=on==null?null:!!on;},
    writeName,
    /** 0..1 forces the full-moon glow; null goes back to automatic (night + moon > 95% lit). */
    setFullMoon(k){state.fullMoon=k==null?null:clamp01(Number(k));},
    morningDolly,zoomOut,zoomIn,
    /** Fire a shooting star now (night only); slow ones are easy to tap. */
    shootingStar(slow=true){stage.ambient?.shootStar?.({slow});},
    get inWorld(){return worldOut||!!worldBusy;},
    update,
    quality:HQ?'high':'low',
    dispose(){scene.remove(root);disposables.forEach(d=>d&&d.dispose&&d.dispose());},
  };
}
