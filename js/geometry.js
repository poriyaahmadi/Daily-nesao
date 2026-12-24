// Procedural organic geometry: petals, leaves, ribbons and the canvas textures they use.
import * as THREE from 'three';

export function seeded(seed){let x=seed|0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}

const tmpC=new THREE.Color();
function mixColor(a,b,t,out){return out.copy(a).lerp(b,Math.max(0,Math.min(1,t)));}

/**
 * A petal grows along local +Y; its outer face looks toward +Z.
 * The spine bends with `curl` (+ outward / reflexed, − inward / incurved),
 * `cup` folds the edges toward the flower centre, `roll` curls edges backward near the tip,
 * `ruffle` adds a wavy margin. Vertex colours run base → mid → tip, with an edge tint.
 */
/** Global level of detail for petal grids (the garden lowers it while it bakes small plants). */
export const geoLOD={petal:1};

export function petalGeometry(o={}){
  const p={length:1,width:.5,baseP:.6,tipP:.45,cup:.3,curl:0,curlP:2,roll:0,ruffle:0,ruffleFreq:6,
    notch:0,fold:0,serrate:0,serrateFreq:14,wobble:.02,midrib:0,segU:10,segV:16,seed:1,
    base:'#ffffff',mid:null,tip:null,edge:null,edgeAmt:.35,midribColor:null,spot:null,spotSize:.2,
    shape:null,...o};
  if(geoLOD.petal<1){p.segU=Math.max(1,Math.round(p.segU*geoLOD.petal));p.segV=Math.max(2,Math.round(p.segV*geoLOD.petal));}
  const rand=seeded(p.seed*977+13);
  const s1=rand()*6.28,s2=rand()*6.28,s3=rand()*6.28;
  const cBase=new THREE.Color(p.base),cMid=new THREE.Color(p.mid||p.base),cTip=new THREE.Color(p.tip||p.mid||p.base);
  const cEdge=p.edge?new THREE.Color(p.edge):null,cRib=p.midribColor?new THREE.Color(p.midribColor):null,cSpot=p.spot?new THREE.Color(p.spot):null;
  const prof=v=>Math.pow(Math.max(v,1e-4),p.baseP)*Math.pow(Math.max(1-v,1e-4),p.tipP);
  let maxw=0;for(let i=0;i<=200;i++)maxw=Math.max(maxw,prof(i/200));
  // Integrate the bent spine.
  const spine=[];let y=0,z=0;const dv=1/p.segV;
  for(let j=0;j<=p.segV;j++){const v=j/p.segV;const phi=p.curl*Math.pow(v,p.curlP);spine.push({y,z,phi});y+=Math.cos(phi)*dv*p.length;z+=Math.sin(phi)*dv*p.length;}
  const pos=[],col=[],uv=[],idx=[];const cols=p.segU*2;
  for(let j=0;j<=p.segV;j++){
    const v=j/p.segV,sp=spine[j];
    let half=p.width*.5*prof(v)/maxw,cx=0;
    // A free-hand outline: shape(v) gives [left,right] half-widths in units of the petal length.
    if(p.shape){const [l,r]=p.shape(v);half=(l+r)*.5*p.length;cx=(r-l)*.5*p.length;}
    if(p.serrate)half*=1-p.serrate*Math.pow(Math.abs(Math.sin(v*p.serrateFreq*Math.PI)),3)*Math.min(1,v*4);
    const ny=-Math.sin(sp.phi),nz=Math.cos(sp.phi),ty=Math.cos(sp.phi),tz=Math.sin(sp.phi);
    for(let i=0;i<=cols;i++){
      const u=i/cols*2-1,au=Math.abs(u);
      const x=cx+u*half;
      let d=-p.cup*u*u*half;                                   // cupped toward the centre
      d+=p.fold*au*half;                                        // V-fold (leaves)
      d+=p.roll*Math.pow(au,3)*Math.pow(v,2.5)*p.width*.6;      // edges roll backward near the tip
      d+=p.ruffle*Math.sin(v*p.ruffleFreq*Math.PI+u*2.3+s1)*Math.pow(au,1.4)*Math.pow(v,.7)*p.width;
      d+=p.wobble*Math.sin(u*2.7+s2)*Math.sin(v*4.1+s3)*p.width;
      let along=0;if(p.notch)along=-p.notch*Math.pow(1-au,4)*Math.pow(v,6)*p.length;
      pos.push(x,sp.y+ny*d+ty*along,sp.z+nz*d+tz*along);
      uv.push(u*.5+.5,v);
      const c=v<.5?mixColor(cBase,cMid,v/.5,tmpC):mixColor(cMid,cTip,(v-.5)/.5,tmpC);
      if(cEdge)c.lerp(cEdge,p.edgeAmt*Math.pow(au,2.2)*Math.min(1,v*1.6));
      if(cRib)c.lerp(cRib,Math.max(0,1-au/.12)*.8);
      if(cSpot)c.lerp(cSpot,Math.max(0,1-v/p.spotSize)*.95);
      col.push(c.r,c.g,c.b);
    }
  }
  for(let j=0;j<p.segV;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

/** Flat colour attribute for geometries that share a vertex-coloured material. */
export function tint(geo,color){const c=new THREE.Color(color),n=geo.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}geo.setAttribute('color',new THREE.BufferAttribute(a,3));return geo;}

/**
 * A satin strip following `points`. `widthDir(t)` gives the desired across-direction,
 * `width(t)` the width. The strip is gently domed across its width so it catches light like fabric.
 * `notch` cuts a dovetail into the end.
 */
export function ribbonGeometry(points,{width=()=>.15,widthDir=()=>new THREE.Vector3(0,1,0),samples=64,across=4,dome=.012,notch=0,closed=false}={}){
  const curve=new THREE.CatmullRomCurve3(points,closed,'centripetal');
  const pos=[],uv=[],idx=[];const T=new THREE.Vector3(),W=new THREE.Vector3(),N=new THREE.Vector3(),P=new THREE.Vector3();
  let len=0,prev=curve.getPoint(0);
  for(let s=0;s<=samples;s++){
    const t=s/samples;curve.getPoint(t,P);curve.getTangent(t,T);
    len+=P.distanceTo(prev);prev=P.clone();
    W.copy(widthDir(t));W.addScaledVector(T,-W.dot(T)).normalize();
    N.crossVectors(T,W).normalize();
    const w=width(t);
    for(let k=0;k<=across;k++){
      const a=k/across*2-1;
      const q=P.clone().addScaledVector(W,a*w*.5).addScaledVector(N,dome*(1-a*a));
      if(notch&&s===samples)q.addScaledVector(T,-notch*(1-Math.abs(a)));
      pos.push(q.x,q.y,q.z);uv.push(len*3,k/across);
    }
  }
  for(let s=0;s<samples;s++)for(let k=0;k<across;k++){const a=s*(across+1)+k,b=a+across+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}

function canvasTex(size,draw,{srgb=true,repeat=false}={}){
  const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');draw(ctx,size);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=4;return t;
}

/** Fine fan of veins from the petal base; multiplies the vertex colour. */
export function veinTexture(){
  return canvasTex(256,(ctx,S)=>{
    ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);
    const r=seeded(7);
    for(let i=0;i<46;i++){
      const a=(i/45-.5)*1.5+(r()-.5)*.05;
      ctx.strokeStyle=`rgba(90,40,60,${.05+r()*.06})`;ctx.lineWidth=.6+r()*1.1;
      ctx.beginPath();ctx.moveTo(S/2,S);
      const ex=S/2+Math.sin(a)*S*.75,ey=S-Math.cos(a)*S*1.05;
      ctx.quadraticCurveTo(S/2+Math.sin(a)*S*.25,S*.55,ex,ey);ctx.stroke();
    }
    const g=ctx.createLinearGradient(0,S,0,0);g.addColorStop(0,'rgba(80,30,50,.18)');g.addColorStop(.35,'rgba(80,30,50,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,S,S);
  });
}

/** Leaf veins: a midrib with alternating laterals. */
export function leafTexture(){
  return canvasTex(256,(ctx,S)=>{
    ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);
    ctx.strokeStyle='rgba(255,255,230,.55)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(S/2,S);ctx.lineTo(S/2,0);ctx.stroke();
    ctx.lineWidth=1.4;ctx.strokeStyle='rgba(255,255,220,.35)';
    for(let i=1;i<11;i++){const y=S-i*S/11;for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(S/2,y);ctx.quadraticCurveTo(S/2+s*S*.18,y-S*.03,S/2+s*S*.48,y-S*.12);ctx.stroke();}}
    ctx.fillStyle='rgba(0,30,0,.06)';for(let i=0;i<500;i++){ctx.fillRect(Math.random()*S,Math.random()*S,2,2);}
  });
}

/** Fibrous paper. Returned twice: colour map and bump map. */
export function paperTextures(){
  const draw=(ctx,S)=>{
    ctx.fillStyle='#f4f1ec';ctx.fillRect(0,0,S,S);
    const r=seeded(31);
    for(let i=0;i<2600;i++){const x=r()*S,y=r()*S,l=4+r()*18,a=r()*Math.PI;ctx.strokeStyle=`rgba(${r()<.5?'120,100,90':'255,255,255'},${.05+r()*.08})`;ctx.lineWidth=.5+r();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);ctx.stroke();}
    for(let i=0;i<9000;i++){ctx.fillStyle=`rgba(90,70,60,${r()*.05})`;ctx.fillRect(r()*S,r()*S,1.5,1.5);}
  };
  const map=canvasTex(512,draw,{repeat:true});
  const bump=canvasTex(512,draw,{srgb:false,repeat:true});
  return {map,bump};
}

/** Satin weave, used as a subtle map on the ribbon. */
export function satinTexture(){
  return canvasTex(256,(ctx,S)=>{
    ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);
    for(let y=0;y<S;y+=2){ctx.fillStyle=`rgba(0,0,0,${.025+Math.random()*.03})`;ctx.fillRect(0,y,S,1);}
    const g=ctx.createLinearGradient(0,0,0,S);g.addColorStop(0,'rgba(0,0,0,.14)');g.addColorStop(.12,'rgba(0,0,0,0)');g.addColorStop(.88,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.14)');
    ctx.fillStyle=g;ctx.fillRect(0,0,S,S);
  },{repeat:true});
}

/** Soft radial glow for the floor and light pools. */
export function glowTexture(inner='rgba(255,220,230,.55)',outer='rgba(255,220,230,0)'){
  return canvasTex(256,(ctx,S)=>{const g=ctx.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);g.addColorStop(0,inner);g.addColorStop(1,outer);ctx.fillStyle=g;ctx.fillRect(0,0,S,S);});
}

/**
 * Gentle wind: vertices sway in world space, more the higher they sit above `base`.
 * Shared uniforms let one clock drive every material.
 */
export const swayUniforms={uTime:{value:0},uSway:{value:.016},uSwayBase:{value:1.6}};
/** Light passing through thin petals: direction (view space) and colour of the light behind them. */
export const backUniforms={uBackDir:{value:new THREE.Vector3(0,0,-1)},uBackColor:{value:new THREE.Color(1,.8,.85)},uBack:{value:.55}};
/**
 * Night glow and the warm "opening under the finger" glow. One object per FlowerSystem / garden,
 * handed to addSway({glow}). uGlow 0..1 lights petals in their own colour with a slow pulse;
 * uPress lights a sphere (uPressPos, radius uPressR, world space) in a warm colour.
 */
export function makeGlowUniforms(){return{uGlow:{value:0},uPress:{value:0},uPressR:{value:.4},uPressPos:{value:new THREE.Vector3(0,-99,0)},
  // Recolour (colour-from-the-world): petals keep their shading but take uTint, relative to the original petal colour uTintFrom.
  uTint:{value:new THREE.Color(1,1,1)},uTintFrom:{value:new THREE.Color(1,1,1)},uTintK:{value:0}};}
const TINT_FRAG=`#include <color_fragment>
        if(uTintK>0.0){
          const vec3 tL=vec3(.2126,.7152,.0722);
          float tr=min(dot(diffuseColor.rgb,tL)/max(dot(uTintFrom,tL),.02),3.0);
          float tl=max(dot(uTint,tL),.02);
          vec3 tc=tr<=1.0?uTint*tr:mix(uTint,vec3(1.0),clamp((tr-1.0)*tl/max(1.0-tl,.05),0.0,1.0));
          diffuseColor.rgb=mix(diffuseColor.rgb,tc,uTintK);
        }`;
const GLOW_FRAG=`
        {
          vec3 gC=diffuseColor.rgb/max(.2,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
          float gP=.68+.32*sin(uTime*1.55+vGlowW.x*3.1+vGlowW.y*2.3+vGlowW.z*2.7);
          outgoingLight+=gC*uGlow*.38*gP;
          float gD=1.0-smoothstep(0.0,uPressR,distance(vGlowW,uPressPos));
          outgoingLight+=vec3(1.0,.7,.42)*uPress*gD*(.5+.5*sin(uTime*6.5))*.55;
        }
        #include <opaque_fragment>`;
export function addSway(mat,{back=false,glow=null,base=null,amp=null}={}){
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,swayUniforms);
    // A custom sway (the garden on the floor) uses its own base height and strength.
    const B=base==null?'uSwayBase':base.toFixed(3),A=amp==null?'uSway':amp.toFixed(4);
    sh.vertexShader='uniform float uTime;uniform float uSway;uniform float uSwayBase;\n'+(glow?'varying vec3 vGlowW;\n':'')+sh.vertexShader.replace('#include <project_vertex>',`
      vec4 swPos=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        swPos=instanceMatrix*swPos;
      #endif
      swPos=modelMatrix*swPos;
      float swH=max(0.0,swPos.y-${B});
      swPos.x+=sin(uTime*1.15+swPos.y*1.9+swPos.z*.8)*${A}*swH*swH;
      swPos.z+=cos(uTime*.93+swPos.x*1.6)*${A}*.7*swH*swH;
      ${glow?'vGlowW=swPos.xyz;':''}
      vec4 mvPosition=viewMatrix*swPos;
      gl_Position=projectionMatrix*mvPosition;`);
    if(glow){
      Object.assign(sh.uniforms,glow);
      sh.fragmentShader='uniform float uTime;uniform float uGlow;uniform float uPress;uniform float uPressR;uniform vec3 uPressPos;varying vec3 vGlowW;uniform vec3 uTint;uniform vec3 uTintFrom;uniform float uTintK;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',GLOW_FRAG).replace('#include <color_fragment>',TINT_FRAG);
    }
    if(back){
      Object.assign(sh.uniforms,backUniforms);
      sh.fragmentShader='uniform vec3 uBackDir;uniform vec3 uBackColor;uniform float uBack;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
        {
          vec3 bV=normalize(vViewPosition);
          float through=pow(clamp(dot(-bV,uBackDir),0.0,1.0),2.0);
          float thin=1.0-abs(dot(normalize(vNormal),-bV));
          outgoingLight+=diffuseColor.rgb*uBackColor*uBack*(through*(0.55+0.45*thin)+0.12*thin);
        }
        #include <opaque_fragment>`);
    }
  };
  const ck=(back?'sway-back':'sway')+(glow?'-glow':'')+(base!=null?'-b'+base:'')+(amp!=null?'-a'+amp:'');
  mat.customProgramCacheKey=()=>ck;
  return mat;
}
