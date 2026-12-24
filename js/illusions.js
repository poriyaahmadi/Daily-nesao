// Two hidden-viewpoint illusions for the stage (only one runs at a time):
//  • heart: the bouquet's shadow on the floor resolves into a heart from one camera angle;
//  • message: petals scattered in the air read as a short Persian line from another angle.
// Both are true anamorphoses: built from a secret camera, so they line up only from there.
import * as THREE from 'three';

// ───────────── editable ─────────────
const IL_TEXT={
  message:'نسا، دوستت دارم',      // what the floating petals spell (keep it short)
  font:"800 96px Vazirmatn",
};
// Secret viewpoints around controls.target: azimuth (0 = front, + = to the right), polar angle from straight up.
const SECRET={heart:{az:-2.25,polar:.62},message:{az:2.35,polar:1.18}};
const FOUND_KEY='daily-nesa-illusions-found';

const clamp01=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,t)=>{t=clamp01((t-a)/(b-a));return t*t*(3-2*t);};

/**
 * createIllusions(stage, {onFound, message})
 * onFound(kind) fires once per start() when she lines the view up ('heart' | 'message').
 * Also dispatches window event 'nesa:illusion' with detail {kind}.
 */
export function createIllusions(stage,{onFound=null,message=IL_TEXT.message}={}){
  const {scene,camera,controls}=stage;
  const root=new THREE.Group();root.name='illusions';scene.add(root);
  const secretCam=new THREE.PerspectiveCamera();
  const secretDir=new THREE.Vector3(),tmp=new THREE.Vector3(),off=new THREE.Vector3();
  let active=null,align=0,show=0,foundThisRun=false,holdT=0,homeDist=0,aspectAt=0;

  function placeSecret(kind){
    const S=SECRET[kind],T=controls.target;homeDist=homeDist||camera.position.distanceTo(T);
    secretDir.set(Math.sin(S.polar)*Math.sin(S.az),Math.cos(S.polar),Math.sin(S.polar)*Math.cos(S.az));
    secretCam.fov=camera.fov;secretCam.aspect=camera.aspect;secretCam.near=.1;secretCam.far=100;
    secretCam.position.copy(T).addScaledVector(secretDir,homeDist);secretCam.lookAt(T);secretCam.updateProjectionMatrix();secretCam.updateMatrixWorld();
    aspectAt=camera.aspect;
  }

  // ═════════════ heart shadow ═════════════
  const SH_C=new THREE.Vector3(-.42,0,-.78);   // where the bouquet's real shadow falls (key light from the front right)
  const heartMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{uVP:{value:new THREE.Matrix4()},uC:{value:new THREE.Vector2()},uS:{value:.3},uAsp:{value:1},uK:{value:0},uShow:{value:0},uFound:{value:0}},
    vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform mat4 uVP;uniform vec2 uC;uniform float uS,uAsp,uK,uShow,uFound;varying vec3 vW;
      float dot2(vec2 v){return dot(v,v);}
      float sdHeart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.)return sqrt(dot2(p-vec2(.25,.75)))-sqrt(2.)/4.;
        return sqrt(min(dot2(p-vec2(0.,1.)),dot2(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
      void main(){vec4 c=uVP*vec4(vW,1.);if(c.w<=0.)discard;vec2 n=c.xy/c.w;vec2 p=(n-uC)/uS;p.x*=uAsp;p.y+=.55;
        float soft=mix(.2,.025,uK);float d=sdHeart(p);float a=1.-smoothstep(-soft,soft,d);
        float edgeFade=1.-smoothstep(2.6,3.4,length(vW.xz));a*=edgeFade*uShow;if(a<.003)discard;
        vec3 col=mix(vec3(.16,.08,.14),vec3(.55,.22,.36),uFound*(1.-smoothstep(-.06,0.,d))*.6);
        gl_FragColor=vec4(col,a*(.3+.14*uK));}`});
  const heart=new THREE.Mesh(new THREE.CircleGeometry(3.4,48),heartMat);heart.rotation.x=-Math.PI/2;heart.position.y=.004;heart.renderOrder=2;heart.visible=false;root.add(heart);
  function setupHeart(){placeSecret('heart');
    heartMat.uniforms.uVP.value.multiplyMatrices(secretCam.projectionMatrix,secretCam.matrixWorldInverse);
    tmp.copy(SH_C).project(secretCam);heartMat.uniforms.uC.value.set(tmp.x,tmp.y);
    const dist=secretCam.position.distanceTo(SH_C),half=Math.tan(THREE.MathUtils.degToRad(secretCam.fov/2))*dist;
    heartMat.uniforms.uS.value=.85/half;heartMat.uniforms.uAsp.value=secretCam.aspect;}

  // ═════════════ floating petal message ═════════════
  const MAXP=stage.lowPower?380:640;
  const pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(MAXP*3),pDir=new Float32Array(MAXP*3),pInfo=new Float32Array(MAXP*4);
  pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('aDir',new THREE.BufferAttribute(pDir,3));pGeo.setAttribute('aInfo',new THREE.BufferAttribute(pInfo,4));
  const petalMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uScale:{value:600},uShow:{value:0},uK:{value:0}},
    vertexShader:`attribute vec3 aDir;attribute vec4 aInfo;uniform float uTime,uScale;varying float vRot;varying float vTint;
      void main(){vec3 p=position+aDir*sin(uTime*.45+aInfo.z*6.283)*.18*aInfo.x;vRot=aInfo.w+sin(uTime*.6+aInfo.z*9.)*.5;vTint=aInfo.z;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=aInfo.y*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uShow,uK;varying float vRot;varying float vTint;
      void main(){vec2 q=gl_PointCoord*2.-1.;float c=cos(vRot),s=sin(vRot);q=mat2(c,-s,s,c)*q;q.y+=.15;
        float r=length(vec2(q.x*1.55,q.y*(q.y>0.?1.:.8)));float a=1.-smoothstep(.72,.95,r);if(a<.02)discard;
        vec3 col=mix(vec3(.98,.62,.76),vec3(1.,.86,.9),vTint);col*=.82+.18*(1.-r);col+=vec3(.12,.06,.08)*uK;
        gl_FragColor=vec4(col,a*uShow*(.88+.12*uK));}`});
  const petals=new THREE.Points(pGeo,petalMat);petals.frustumCulled=false;petals.visible=false;petals.renderOrder=9;root.add(petals);
  let petalCount=0;
  async function setupMessage(text){
    placeSecret('message');
    try{await document.fonts?.load(IL_TEXT.font,text);}catch{}
    const W=900,H=170,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
    x.fillStyle='#fff';x.font=IL_TEXT.font;x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillText(text,W/2,H/2);   // the canvas shapes the Persian letters
    const d=x.getImageData(0,0,W,H).data,pts=[];
    for(let y=0;y<H;y+=4)for(let xx=0;xx<W;xx+=4)if(d[(y*W+xx)*4+3]>150)pts.push([xx,y]);
    if(!pts.length)return;
    let minX=W,maxX=0;pts.forEach(([a])=>{minX=Math.min(minX,a);maxX=Math.max(maxX,a);});
    for(let i=pts.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pts[i],pts[j]]=[pts[j],pts[i]];}
    const n=Math.min(MAXP,pts.length);petalCount=n;
    const span=maxX-minX,wNdc=1.55,cy=.42;              // text width on screen (NDC) and height of its centre
    const dist=secretCam.position.distanceTo(controls.target),ang=Math.tan(THREE.MathUtils.degToRad(secretCam.fov/2))*2/ (window.innerHeight||800);
    const ray=new THREE.Vector3(),o=secretCam.position;
    for(let i=0;i<n;i++){const[px,py]=pts[i];
      const nx=((px-(minX+maxX)/2)/span)*wNdc,ny=cy-((py-H/2)/span)*wNdc*secretCam.aspect;
      ray.set(nx,ny,.5).unproject(secretCam).sub(o).normalize();
      const t=dist*(.5+Math.random()*.45);           // scattered in depth around the bouquet
      tmp.copy(o).addScaledVector(ray,t);pPos.set([tmp.x,tmp.y,tmp.z],i*3);pDir.set([ray.x,ray.y,ray.z],i*3);
      // aInfo: drift amount, size in world units (constant angular size from the secret view), tint, rotation.
      pInfo.set([.6+Math.random()*.8,t*ang*7.5*(.85+Math.random()*.35),Math.random(),Math.random()*6.283],i*4);}
    pGeo.setDrawRange(0,n);pGeo.attributes.position.needsUpdate=pGeo.attributes.aDir.needsUpdate=pGeo.attributes.aInfo.needsUpdate=true;
  }

  // ═════════════ per frame ═════════════
  function update(dt,t){
    const target=active?1:0;show+=(target-show)*(1-Math.exp(-dt*(active?1.2:2.5)));
    heart.visible=show>.005&&(active==='heart'||(!active&&heart.visible));petals.visible=show>.005&&(active==='message'||(!active&&petals.visible));
    if(!heart.visible&&!petals.visible){align=0;return;}
    if(active&&Math.abs(camera.aspect-aspectAt)>.01){if(active==='heart')setupHeart();else setupMessage(currentMessage);}
    off.copy(camera.position).sub(controls.target);const distK=1-smooth(.12,.45,Math.abs(off.length()/homeDist-1));
    const angle=off.normalize().angleTo(secretDir);
    align=active?(1-smooth(.02,.2,angle))*distK:0;
    heartMat.uniforms.uK.value=align;heartMat.uniforms.uShow.value=show;
    petalMat.uniforms.uTime.value=t;petalMat.uniforms.uShow.value=show;petalMat.uniforms.uK.value=align;
    petalMat.uniforms.uScale.value=(window.innerHeight*Math.min(devicePixelRatio||1,2))/2/Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    if(active&&!foundThisRun){if(align>.93){holdT+=dt;if(holdT>.45){foundThisRun=true;found(active);}}else holdT=0;}
    if(foundThisRun&&active==='heart')heartMat.uniforms.uFound.value=Math.min(1,heartMat.uniforms.uFound.value+dt*1.5);
  }
  function found(kind){
    try{const f=JSON.parse(localStorage.getItem(FOUND_KEY)||'{}');f[kind]=new Date().toISOString();localStorage.setItem(FOUND_KEY,JSON.stringify(f));}catch{}
    try{onFound&&onFound(kind);}catch(e){console.error(e);}
    window.dispatchEvent(new CustomEvent('nesa:illusion',{detail:{kind}}));
  }
  stage.addExtension({name:'illusions',update});

  let currentMessage=message;
  return{
    /** Start one illusion ('heart' | 'message'); the other one stops. */
    async start(kind){if(kind!=='heart'&&kind!=='message')return;if(active===kind)return;
      active=null;show=0;heart.visible=petals.visible=false;foundThisRun=false;holdT=0;heartMat.uniforms.uFound.value=0;homeDist=0;
      if(kind==='heart')setupHeart();else await setupMessage(currentMessage);active=kind;},
    stop(){active=null;},
    /** Change the floating text (applies now if the message is running). */
    async setMessage(text){currentMessage=String(text||IL_TEXT.message);if(active==='message')await setupMessage(currentMessage);},
    get active(){return active;},
    /** 0..1: how well the current view lines up with the running illusion. */
    get alignment(){return align;},
    /** Ever found, from localStorage: {heart?:isoDate, message?:isoDate}. */
    get found(){try{return JSON.parse(localStorage.getItem(FOUND_KEY)||'{}');}catch{return{};}},
    /** Fly the camera to the secret view (for testing / a hint button). Uses OrbitControls position only. */
    peek(){if(!active)return;placeSecret(active);camera.position.copy(secretCam.position);camera.lookAt(controls.target);},
    dispose(){scene.remove(root);heart.geometry.dispose();heartMat.dispose();pGeo.dispose();petalMat.dispose();},
  };
}
