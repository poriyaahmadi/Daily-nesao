// The glass in front of the stage: a steamed-up window Nesa can draw on, or raindrops running down it.
// Everything is drawn into the stage's own WebGL canvas in the `after()` hook (right after render):
// the frame is copied to a texture on the GPU, blurred at low resolution, then composited back on top.
// So it covers exactly the stage, sits under all the DOM UI, and costs no extra canvases or readbacks.
//
// UX for drawing (decided so it never fights the orbit drag):
//   while fog is on, a small round "✍️" button shows on the stage's left rail. Tapping it enters
//   "draw on the glass" mode: the bouquet stops turning, every single-finger drag wipes the fog, and
//   "🌬️" (blow) appears to re-fog with her breath via the mic. Tap ✍️ again (or wait 25s idle) to go back.
import * as THREE from 'three';
import {createBlow} from './mic.js';

// ─── texts the giver may want to edit ───────────────────────────────────────
const TEXT={
  drawOn:'روی شیشه بنویس',                         // aria label of ✍️
  blow:'ها کن تا دوباره بخار بگیره',                 // aria label of 🌬️
  fogHint:'شیشه بخار گرفته! ✍️ رو بزن و با انگشتت روش نقاشی کن',
  drawHint:'بکش روی شیشه… بعدش 🌬️ رو بزن و ها کن',
  micDenied:'میکروفون در دسترس نیست؛ خودش کم‌کم دوباره بخار می‌گیره',
};

let cssDone=false;
/** Injects css/glass.css once (shared by glass, petals, snowglobe, musicbox, cake). */
export function ensureCss(){if(cssDone)return;cssDone=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/glass.css',import.meta.url).href;document.head.appendChild(l);}

/** A round glass button on the stage's left rail (shared by the v13 modules). Returns {el, show(on), active(on), remove()}. */
export function toolButton(stage,{icon,label='',onClick,order=5}){
  ensureCss();const host=stage.renderer.domElement.parentElement;
  let rail=host.querySelector(':scope > .gl-rail');
  if(!rail){rail=document.createElement('div');rail.className='gl-rail';host.appendChild(rail);}
  const b=document.createElement('button');b.type='button';b.className='gl-btn';if(/^<svg /.test(icon))b.innerHTML=icon;else b.textContent=icon;   // icons come from our own code only
  b.setAttribute('aria-label',label);b.title=label;b.style.order=order;
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{e.stopPropagation();onClick&&onClick(e);});
  rail.appendChild(b);
  return{el:b,show(on=true){b.classList.toggle('gl-hidden',!on);},active(on=true){b.classList.toggle('gl-on',on);},remove(){b.remove();}};
}

/** A soft hint bubble at the top of the stage. */
export function stageHint(stage,text,ms=3600){
  ensureCss();const host=stage.renderer.domElement.parentElement;
  let el=host.querySelector(':scope > .gl-hint');if(!el){el=document.createElement('div');el.className='gl-hint';host.appendChild(el);}
  el.textContent=text;el.classList.remove('gl-show');void el.offsetWidth;el.classList.add('gl-show');
  clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('gl-show'),ms);
}

const VERT=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const DOWN=`uniform sampler2D tSrc;uniform vec2 uTexel;varying vec2 vUv;
void main(){vec4 c=vec4(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){c+=texture2D(tSrc,vUv+(vec2(float(x),float(y))-1.5)*uTexel);}gl_FragColor=c/16.;}`;
const BLUR=`uniform sampler2D tSrc;uniform vec2 uDir;varying vec2 vUv;
void main(){vec4 c=texture2D(tSrc,vUv)*.2270270270;
c+=(texture2D(tSrc,vUv+uDir*1.3846153846)+texture2D(tSrc,vUv-uDir*1.3846153846))*.3162162162;
c+=(texture2D(tSrc,vUv+uDir*3.2307692308)+texture2D(tSrc,vUv-uDir*3.2307692308))*.0702702703;gl_FragColor=c;}`;
const COMMON=`uniform vec3 uBg;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 over(vec4 c){return c.rgb+uBg*(1.-c.a);}`;
const FOG=`${COMMON}uniform sampler2D tBlur,tMask;uniform float uDensity,uBreath;uniform vec2 uRes;varying vec2 vUv;
void main(){
  float m=texture2D(tMask,vUv).r;
  float f=smoothstep(.06,.78,m)*uDensity;
  if(f<.003){gl_FragColor=vec4(0.);return;}
  vec3 b=over(texture2D(tBlur,vUv));
  float l=dot(b,vec3(.3,.59,.11));
  vec3 frost=mix(b,vec3(l),.28)*.84+vec3(.19,.15,.19)+uBreath*.1;
  // tiny condensation beads: light on top, a touch darker underneath
  vec2 p=vUv*uRes/3.2;vec2 id=floor(p);vec2 fp=fract(p)-.5;float h=hash(id);vec2 o=vec2(hash(id+7.1),hash(id+3.3))-.5;
  vec2 q=fp-o*.45;float r=.14+.24*h;float d=length(q);float bead=smoothstep(r,r*.55,d)*step(.42,h);
  frost+=bead*(.05+q.y/r*.07);
  // water collects in a bright beaded rim along the wiped edges
  float rim=clamp(m*(1.-m)*4.,0.,1.);frost+=rim*rim*.07;
  vec2 c=vUv-.5;float vig=smoothstep(.12,.72,length(c*vec2(1.2,.85)));
  float A=f*(.74+.24*vig);gl_FragColor=vec4(frost*A,A);
}`;
const RAIN=`${COMMON}uniform sampler2D tScene,tWater,tBlur;uniform float uDensity,uAspect;varying vec2 vUv;
void main(){
  vec4 w=texture2D(tWater,vUv);
  float filmA=.16*uDensity;
  vec3 film=over(texture2D(tBlur,vUv))*.95+vec3(.05,.05,.07);
  float a=smoothstep(.05,.45,w.a)*uDensity;
  if(a<.004){gl_FragColor=vec4(film*filmA,filmA);return;}
  vec2 n=w.rg*2.-1.;float th=w.b;
  // a drop is a tiny lens: it shows an upside-down, shrunken view of what's behind it
  vec2 suv=clamp(vUv-n*vec2(.055/uAspect,.055)*(.6+th),.001,.999);
  vec3 col=over(texture2D(tScene,suv))*1.08+.035;
  float rd=length(n);
  col*=1.-smoothstep(.55,1.,rd)*.62;                                        // dark rim
  col+=smoothstep(.25,.95,-n.y)*(1.-smoothstep(.7,1.,rd))*.12;               // light gathers at the bottom
  float s=max(0.,1.-length(n-vec2(-.32,.42))*2.6);col+=pow(s,2.2)*.95;    // highlight
  col+=pow(max(0.,1.-length(n-vec2(.28,-.5))*4.),3.)*.18;                  // small back glint
  gl_FragColor=vec4(col*a+film*filmA*(1.-a),a+filmA*(1.-a));
}`;
const DROP_V=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`;
const DROP_F=`varying vec2 vUv;void main(){vec2 q=vUv*2.-1.;q.y=-q.y;float d=length(q);if(d>1.)discard;
  float th=sqrt(max(0.,1.-d*d));gl_FragColor=vec4(q*.5+.5,th,smoothstep(1.,.78,d));}`;

/**
 * createGlass(stage) → {setMode('off'|'fog'|'rain'), mode, update(dt), draw(on), wipe(x,y), breathe(s), dispose()}
 * Call update(dt) from nothing: the module registers its own stage extension. `update` is still exported for
 * tests. Pass {buttons:false} to hide the ✍️ / 🌬️ rail buttons (e.g. in a screenshot mode).
 */
export function createGlass(stage,{buttons=true,heart=true}={}){
  ensureCss();
  const R=stage.renderer,low=!!stage.lowPower,canvas=R.domElement,host=canvas.parentElement;
  let mode='off',density=0,target=0,breathFlash=0;
  const tmp=new THREE.Vector2();
  // ── GPU bits ──
  const qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qScene=new THREE.Scene(),quadGeo=new THREE.PlaneGeometry(2,2);
  const quad=new THREE.Mesh(quadGeo);quad.frustumCulled=false;qScene.add(quad);
  const bg={value:new THREE.Color(0x1d1420)};
  const mk=(frag,uniforms,blend=false)=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:frag,uniforms:{uBg:bg,...uniforms},depthTest:false,depthWrite:false,
    transparent:blend,blending:blend?THREE.CustomBlending:THREE.NoBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor});
  let fbTex=null,fbW=0,fbH=0;
  const rtOpt={depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
  const rtA=new THREE.WebGLRenderTarget(4,4,rtOpt),rtB=new THREE.WebGLRenderTarget(4,4,rtOpt);
  const downM=mk(DOWN,{tSrc:{value:null},uTexel:{value:new THREE.Vector2()}});
  const blurM=mk(BLUR,{tSrc:{value:null},uDir:{value:new THREE.Vector2()}});
  const fogM=mk(FOG,{tBlur:{value:rtA.texture},tMask:{value:null},uDensity:{value:0},uBreath:{value:0},uRes:{value:new THREE.Vector2(1,1)}},true);
  const rainM=mk(RAIN,{tScene:{value:null},tWater:{value:null},tBlur:{value:rtA.texture},uDensity:{value:0},uAspect:{value:1}},true);

  // ── fog field (1 = fogged, 0 = wiped), one cell per CELL css px ──
  const CELL=low?5:4;let GW=0,GH=0,field=null,rate=null,maskData=null,maskTex=null,cssW=1,cssH=1,fieldMin=1;
  function sizeField(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const gw=Math.ceil(w/CELL),gh=Math.ceil(h/CELL);cssW=w;cssH=h;
    if(gw===GW&&gh===GH)return;
    const old=field,ow=GW,oh=GH;GW=gw;GH=gh;field=new Float32Array(GW*GH).fill(1);rate=new Float32Array(GW*GH);
    for(let i=0;i<rate.length;i++)rate[i]=.75+Math.random()*.5;
    if(old)for(let y=0;y<Math.min(oh,GH);y++)for(let x=0;x<Math.min(ow,GW);x++)field[y*GW+x]=old[y*ow+x];
    maskData=new Uint8Array(GW*GH);maskTex&&maskTex.dispose();
    maskTex=new THREE.DataTexture(maskData,GW,GH,THREE.RedFormat,THREE.UnsignedByteType);
    maskTex.magFilter=maskTex.minFilter=THREE.LinearFilter;maskTex.unpackAlignment=1;maskTex.flipY=false;maskTex.needsUpdate=true;
    fogM.uniforms.tMask.value=maskTex;fieldMin=0;
  }
  function stamp(px,py,rad,amount=1){        // css px, soft round brush
    const cx=px/CELL,cy=py/CELL,r=rad/CELL,x0=Math.max(0,Math.floor(cx-r)),x1=Math.min(GW-1,Math.ceil(cx+r)),y0=Math.max(0,Math.floor(cy-r)),y1=Math.min(GH-1,Math.ceil(cy+r));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const d=Math.hypot(x+.5-cx,y+.5-cy)/r;if(d>=1)continue;
      const k=y*GW+x,v=1-amount*(1-Math.max(0,(d-.45)/.55)**2);if(v<field[k])field[k]=v;}
    fieldMin=0;
  }
  function fogAt(px,py,rad,amount){
    const cx=px/CELL,cy=py/CELL,r=rad/CELL,x0=Math.max(0,Math.floor(cx-r)),x1=Math.min(GW-1,Math.ceil(cx+r)),y0=Math.max(0,Math.floor(cy-r)),y1=Math.min(GH-1,Math.ceil(cy+r));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const d=Math.hypot(x+.5-cx,y+.5-cy)/r;if(d>=1)continue;const k=y*GW+x;field[k]=Math.min(1,field[k]+amount*Math.sqrt(1-d));}
  }
  // drips that run down from wiped areas
  const drips=[];
  function spawnDrip(x,y){if(drips.length>(low?8:16))return;drips.push({x,y,vol:30+Math.random()*110,v:0,stall:Math.random()*.6,w:Math.random()*6});}
  let last=null,strokeLen=0;
  function wipe(x,y){
    if(!field)sizeField();
    const r=low?13:15;
    if(last){const d=Math.hypot(x-last.x,y-last.y),n=Math.ceil(d/(CELL*.8));
      for(let i=1;i<=n;i++){const u=i/n,px=last.x+(x-last.x)*u,py=last.y+(y-last.y)*u;stamp(px,py,r);
        strokeLen+=d/n;if(strokeLen>38&&Math.random()<.5){strokeLen=0;spawnDrip(px+(Math.random()-.5)*r,py+r*.7);}}}
    else stamp(x,y,r);
    last={x,y};
  }
  function updateField(dt){
    if(!field)return;
    for(let i=drips.length-1;i>=0;i--){const d=drips[i];
      if(d.stall>0){d.stall-=dt;continue;}
      d.v+=(28-d.v)*dt*3;const step=d.v*dt;d.y+=step;d.vol-=step;d.w+=dt*3;d.x+=Math.sin(d.w)*.12;
      if(Math.random()<dt*.8)d.stall=.2+Math.random()*.9;
      stamp(d.x,d.y,CELL*.95,.95);
      if(d.vol<=0||d.y>cssH)drips.splice(i,1);}
    if(fieldMin<1){let mn=1;const k=dt/40;
      for(let i=0;i<field.length;i++){let v=field[i];if(v<1){v=Math.min(1,v+k*rate[i]);field[i]=v;}if(v<mn)mn=v;}
      // the field rows go top→bottom; the texture's v goes bottom→top: write flipped
      fieldMin=mn;flipUpload();}
  }
  function flipUpload(){
    for(let y=0;y<GH;y++){const src=y*GW,dst=(GH-1-y)*GW;for(let x=0;x<GW;x++)maskData[dst+x]=field[src+x]*255;}
    maskTex.needsUpdate=true;
  }
  function breathe(s=1){
    if(!field)return;fogAt(cssW*.5,cssH*.9,Math.max(cssW,cssH)*(.35+.5*s),.35+.6*s);fieldMin=0;breathFlash=Math.min(1,breathFlash+.5*s);
    flipUpload();
  }
  function heartAt(cx,cy,s){let pv=null;for(let i=0;i<=60;i++){const t=i/60*Math.PI*2;
    const x=cx+s*16*Math.pow(Math.sin(t),3)/16,y=cy-s*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16;
    if(pv){const d=Math.hypot(x-pv.x,y-pv.y),n=Math.ceil(d/2);for(let k=1;k<=n;k++)stamp(pv.x+(x-pv.x)*k/n,pv.y+(y-pv.y)*k/n,low?6:5.5,.92);}pv={x,y};}
    spawnDrip(cx,cy+s*1.05);}

  // ── raindrops (css px space) ──
  const MAXD=low?150:320;
  const dropGeo=new THREE.PlaneGeometry(1,1);
  const dropMat=new THREE.ShaderMaterial({vertexShader:DROP_V,fragmentShader:DROP_F,side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.NormalBlending});
  const drops=new THREE.InstancedMesh(dropGeo,dropMat,MAXD);drops.frustumCulled=false;drops.count=0;
  const dCam=new THREE.OrthographicCamera(0,1,0,1,-1,1),dScene=new THREE.Scene();dScene.add(drops);
  let rtW=null;
  const big=[],small=[];let spawnAcc=0;
  function newBig(y=null){return{x:Math.random()*cssW,y:y??Math.random()*cssH,r:2.2+Math.pow(Math.random(),2.2)*(low?6:7),v:0,stall:Math.random(),wob:Math.random()*6,trailAt:0};}
  function rainStep(dt){
    const raining=mode==='rain';
    spawnAcc+=dt*(raining?(low?5:9):0);
    while(spawnAcc>1){spawnAcc--;if(big.length<(low?40:70))big.push(newBig());}
    if(raining&&small.length<(low?90:220))for(let i=0;i<3;i++)small.push({x:Math.random()*cssW,y:Math.random()*cssH,r:.7+Math.random()*1.6});
    for(let i=big.length-1;i>=0;i--){const d=big[i];
      if(d.r>4.6){ if(d.stall>0)d.stall-=dt;else{d.v=Math.min(d.v+dt*(d.r*30),d.r*22);if(Math.random()<dt*.9)d.stall=.1+Math.random()*.5;}}
      else{d.v*=.9;d.r+=dt*.05*(raining?1:0);}
      if(d.stall>0)d.v*=.8;
      const dy=d.v*dt;d.y+=dy;d.wob+=dt*2;d.x+=Math.sin(d.wob)*dy*.12;
      if(dy>0){d.trailAt+=dy;
        // clear the small droplets it runs over, leave new ones behind
        for(let k=small.length-1;k>=0;k--){const s=small[k];if(Math.abs(s.y-d.y)<d.r+2&&Math.abs(s.x-d.x)<d.r+1)small.splice(k,1);}
        if(d.trailAt>d.r*1.6&&small.length<MAXD-big.length){d.trailAt=0;small.push({x:d.x+(Math.random()-.5)*d.r*.4,y:d.y-d.r*1.3,r:Math.max(.7,d.r*(.18+Math.random()*.16))});d.r*=.985;}}
      // merging
      for(let k=big.length-1;k>=0;k--){if(k===i)continue;const o=big[k];const dx=o.x-d.x,dyy=o.y-d.y;
        if(dx*dx+dyy*dyy<(d.r+o.r*.55)**2&&d.r>=o.r){d.r=Math.min(11,Math.sqrt(d.r*d.r+o.r*o.r));d.v=Math.max(d.v,o.v);big.splice(k,1);if(k<i)i--;break;}}
      if(d.y-d.r>cssH||(!raining&&d.v<1&&Math.random()<dt*.3))big.splice(i,1);
    }
    if(!raining&&small.length&&Math.random()<dt*20)small.splice(Math.floor(Math.random()*small.length),1);
    // instances
    const a=drops.instanceMatrix.array;let n=0;
    const put=(x,y,sx,sy)=>{if(n>=MAXD)return;const o=n*16;a[o]=sx;a[o+5]=sy;a[o+10]=1;a[o+12]=x;a[o+13]=y;a[o+15]=1;n++;};
    for(const s of small)put(s.x,s.y,s.r*2,s.r*2);
    for(const d of big){const st=1+Math.min(.35,d.v/(d.r*40));put(d.x,d.y-(st-1)*d.r,d.r*2/Math.sqrt(st),d.r*2*st);}
    drops.count=n;drops.instanceMatrix.needsUpdate=true;
  }
  {const a=drops.instanceMatrix.array;a.fill(0);}

  // ── DOM: drawing layer + buttons ──
  const layer=document.createElement('div');layer.className='gl-layer';host.appendChild(layer);
  let drawing=false,idle=0,mic=null,prevAuto=null;
  const drawBtn=buttons?toolButton(stage,{icon:'✍️',label:TEXT.drawOn,order:1,onClick:()=>draw(!drawing)}):null;
  const blowBtn=buttons?toolButton(stage,{icon:'🌬️',label:TEXT.blow,order:2,onClick:()=>startMic()}):null;
  drawBtn&&drawBtn.show(false);blowBtn&&blowBtn.show(false);
  function draw(on){
    on=!!on&&mode==='fog';if(on===drawing)return;drawing=on;idle=0;
    layer.classList.toggle('gl-drawing',on);drawBtn&&drawBtn.active(on);blowBtn&&blowBtn.show(on);
    if(on){prevAuto=stage.controls.autoRotate;stage.controls.autoRotate=false;stage.controls.enabled=false;stageHint(stage,TEXT.drawHint);}
    else{stage.controls.enabled=true;if(prevAuto!=null)stage.controls.autoRotate=prevAuto;mic&&mic.stop();blowBtn&&blowBtn.active(false);}
  }
  async function startMic(){
    if(!mic)mic=createBlow({onBlow:s=>{breathe(s*.6);idle=0;},onLevel:l=>{blowBtn&&blowBtn.el.style.setProperty('--lv',l.toFixed(2));},idleStop:15000});
    if(mic.active){mic.stop();blowBtn&&blowBtn.active(false);return;}
    const ok=await mic.start();blowBtn&&blowBtn.active(ok);if(!ok)stageHint(stage,TEXT.micDenied);
  }
  const local=e=>{const r=canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
  let down=null;
  layer.addEventListener('pointerdown',e=>{if(!drawing||down!=null)return;down=e.pointerId;layer.setPointerCapture(e.pointerId);last=null;const[x,y]=local(e);wipe(x,y);idle=0;});
  layer.addEventListener('pointermove',e=>{if(e.pointerId!==down)return;const[x,y]=local(e);wipe(x,y);idle=0;});
  const up=e=>{if(e.pointerId===down){down=null;last=null;}};
  layer.addEventListener('pointerup',up);layer.addEventListener('pointercancel',up);

  // ── per frame ──
  function ensureTargets(){
    R.getDrawingBufferSize(tmp);const w=tmp.x|0,h=tmp.y|0;
    if(w!==fbW||h!==fbH){fbW=w;fbH=h;fbTex&&fbTex.dispose();fbTex=new THREE.FramebufferTexture(w,h);fbTex.minFilter=fbTex.magFilter=THREE.LinearFilter;
      const div=low?10:8,bw=Math.max(8,Math.round(w/div)),bh=Math.max(8,Math.round(h/div));rtA.setSize(bw,bh);rtB.setSize(bw,bh);
      downM.uniforms.uTexel.value.set(div/4/w,div/4/h);}
    const cw=canvas.clientWidth||1,ch=canvas.clientHeight||1;
    if(mode==='rain'||big.length||small.length){const s=low?.6:1,ww=Math.round(cw*s),hh=Math.round(ch*s);
      if(!rtW){rtW=new THREE.WebGLRenderTarget(ww,hh,rtOpt);}else if(rtW.width!==ww||rtW.height!==hh)rtW.setSize(ww,hh);}
    dCam.right=cw;dCam.bottom=ch;dCam.updateProjectionMatrix();cssW=cw;cssH=ch;
  }
  function pass(mat,rt){quad.material=mat;R.setRenderTarget(rt);R.render(qScene,qCam);}
  function after(dt){
    if(density<.002&&target===0&&!big.length&&!small.length)return;
    ensureTargets();
    const auto=R.autoClear;R.autoClear=false;
    R.setRenderTarget(null);R.copyFramebufferToTexture(fbTex);
    downM.uniforms.tSrc.value=fbTex;pass(downM,rtA);
    const passes=mode==='rain'?1:2;
    for(let i=0;i<passes;i++){
      blurM.uniforms.tSrc.value=rtA.texture;blurM.uniforms.uDir.value.set(1/rtA.width,0);pass(blurM,rtB);
      blurM.uniforms.tSrc.value=rtB.texture;blurM.uniforms.uDir.value.set(0,1/rtA.height);pass(blurM,rtA);}
    if(fogM.uniforms.uDensity.value>.002){fogM.uniforms.uRes.value.set(cssW,cssH);pass(fogM,null);}
    if(rtW&&(big.length||small.length||rainM.uniforms.uDensity.value>.002)){
      R.setRenderTarget(rtW);R.setClearColor(0x000000,0);R.clear(true,false,false);R.render(dScene,dCam);
      rainM.uniforms.tScene.value=fbTex;rainM.uniforms.tWater.value=rtW.texture;rainM.uniforms.uAspect.value=cssW/cssH;pass(rainM,null);}
    R.setRenderTarget(null);R.autoClear=auto;
  }
  function update(dt){
    density+=(target-density)*(1-Math.exp(-dt*(target>density?.9:1.6)));
    breathFlash=Math.max(0,breathFlash-dt*.8);
    fogM.uniforms.uDensity.value=mode==='fog'?density:Math.max(0,fogM.uniforms.uDensity.value-dt);
    fogM.uniforms.uBreath.value=breathFlash;
    rainM.uniforms.uDensity.value=mode==='rain'?density:Math.max(0,rainM.uniforms.uDensity.value-dt*.5);
    if(mode==='fog'||fogM.uniforms.uDensity.value>0){if(!field||canvas.clientWidth!==cssW||canvas.clientHeight!==cssH)sizeField();updateField(dt);}
    if(mode==='rain'||big.length||small.length){if(!cssW||cssW<2)ensureTargets();rainStep(dt);}
    if(drawing){idle+=dt;if(idle>25&&down==null)draw(false);}
  }
  let heartDone=false;
  function setMode(m){
    if(m!=='fog'&&m!=='rain')m='off';
    if(m===mode)return;mode=m;target=m==='off'?0:1;
    if(m!=='fog')draw(false);
    drawBtn&&drawBtn.show(m==='fog');
    if(m==='fog'){sizeField();field.fill(1);fieldMin=0;
      if(heart&&!heartDone){heartDone=true;heartAt(cssW*.7,cssH*.24,Math.min(cssW,cssH)*.1);}
      flipUpload();setTimeout(()=>{if(mode==='fog'&&!drawing)stageHint(stage,TEXT.fogHint,4200);},2200);}
    if(m==='rain'){ensureTargets();for(let i=0;i<(low?18:32);i++)big.push(newBig());}
  }
  stage.addExtension({name:'glass',update:(dt)=>update(dt),after:(dt)=>after(dt)});
  return{setMode,get mode(){return mode;},update,draw,get drawing(){return drawing;},wipe:(x,y)=>{wipe(x,y);last=null;},breathe,
    dispose(){setMode('off');layer.remove();drawBtn&&drawBtn.remove();blowBtn&&blowBtn.remove();mic&&mic.stop();
      [rtA,rtB,rtW].forEach(r=>r&&r.dispose());fbTex&&fbTex.dispose();maskTex&&maskTex.dispose();[downM,blurM,fogM,rainM,dropMat].forEach(m=>m.dispose());quadGeo.dispose();dropGeo.dispose();}};
}

/** Which glass to use for Istanbul's weather now: rain → 'rain'; cold (<8°C) mornings and nights → 'fog'; else 'off'. */
export function glassModeFor({tempC=null,rain=0,hour=new Date().getHours()}={}){
  if(rain>.15)return'rain';
  if(tempC!=null&&tempC<8&&(hour<11||hour>=19))return'fog';
  return'off';
}
