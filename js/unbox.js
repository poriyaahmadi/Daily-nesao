// Morning unboxing: the day's bouquet waits inside a pastel gift box. Pull the satin ribbon
// (or tap the bow 3 times): the bow unties, the ribbon slides off, the lid pops and tumbles away,
// light and sparkles burst out, the sides fall open like petals and the bouquet rises out.
//   createUnbox(stage,{cfg,wrapColors,onSound,dateKey}) -> {prepare(), start():Promise, skip(), active}
//   unboxedToday(dateKey) -> boolean
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {satinTexture,glowTexture} from './geometry.js';
import {STORY} from './texts-story.js';

const KEY='daily-nesa-unboxed';
const todayKey=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
export function unboxedToday(dateKey=todayKey()){try{return localStorage.getItem(KEY)===dateKey;}catch{return false;}}
export function markUnboxed(dateKey=todayKey()){try{localStorage.setItem(KEY,dateKey);}catch{}}

let cssOn=false;
function css(){if(cssOn)return;cssOn=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/unbox.css',import.meta.url).href;document.head.appendChild(l);}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const easeOut=t=>1-Math.pow(1-clamp(t),3);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

// One extension per stage; it forwards frames to whichever unbox is running.
const hooks=new WeakMap();
function hook(stage){let h=hooks.get(stage);if(!h){h={run:null};stage.addExtension({name:'unbox',update:(dt,t)=>h.run&&h.run(dt,t)});hooks.set(stage,h);}return h;}

/** A satin strip whose centre line is rewritten in place (no per-frame allocation). */
function makeStrip(n){
  const g=new THREE.BufferGeometry(),pos=new Float32Array((n+1)*3*3),uv=new Float32Array((n+1)*3*2),idx=[];
  for(let i=0;i<=n;i++)for(let k=0;k<3;k++){uv[(i*3+k)*2]=i/n*4;uv[(i*3+k)*2+1]=k/2;}
  for(let i=0;i<n;i++)for(let k=0;k<2;k++){const a=i*3+k,b=a+3;idx.push(a,b,a+1,b,b+1,a+1);}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);
  g.computeVertexNormals();return{g,n,P:Array.from({length:n+1},()=>V())};
}
const _T=V(),_W=V(),_N=V(),_Q=V();
function writeStrip(S,width,hint,dome=.012){
  const a=S.g.attributes.position.array,P=S.P,n=S.n;
  for(let i=0;i<=n;i++){
    _T.copy(P[Math.min(n,i+1)]).sub(P[Math.max(0,i-1)]);if(_T.lengthSq()<1e-10)_T.set(1,0,0);_T.normalize();
    _W.copy(hint).addScaledVector(_T,-hint.dot(_T));if(_W.lengthSq()<1e-6)_W.set(0,1,0);_W.normalize();_N.crossVectors(_T,_W);
    const w=width(i/n)*.5;
    for(let k=0;k<3;k++){const s=k-1;_Q.copy(P[i]).addScaledVector(_W,s*w).addScaledVector(_N,dome*(1-s*s));a.set([_Q.x,_Q.y,_Q.z],(i*3+k)*3);}
  }
  S.g.attributes.position.needsUpdate=true;S.g.computeVertexNormals();
}

function boxTexture(base,dots){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,256,256);
  for(let i=0;i<2200;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'120,80,100'},${Math.random()*.05})`;x.fillRect(Math.random()*256,Math.random()*256,1.5,1.5);}
  // tiny hearts and dots in a half-drop pattern
  x.fillStyle=dots;
  for(let r=0;r<6;r++)for(let k=0;k<6;k++){const cx=k*44+(r%2)*22+10,cy=r*44+12;
    if((r+k)%3===0){x.save();x.translate(cx,cy);x.scale(.5,.5);x.beginPath();x.moveTo(0,6);x.bezierCurveTo(-14,-4,-6,-14,0,-6);x.bezierCurveTo(6,-14,14,-4,0,6);x.fill();x.restore();}
    else{x.beginPath();x.arc(cx,cy,2.6,0,7);x.fill();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}

export function createUnbox(stage,{cfg=null,wrapColors=null,onSound=null,dateKey=todayKey(),hintText=STORY.ui.unboxHint,tapText=STORY.ui.unboxTapHint}={}){
  const snd=n=>{try{onSound&&onSound(n);}catch{}};
  const {camera,controls,renderer}=stage;const bq=stage.bouquet.group;
  const lc=new THREE.Color(cfg?.light||'#ffc0d5');
  const col={box:'#'+lc.clone().lerp(new THREE.Color('#ffffff'),.3).getHexString(),lid:'#'+lc.clone().lerp(new THREE.Color('#ffffff'),.15).getHexString(),
    ribbon:cfg?.deep||'#c98097',dots:'rgba(255,255,255,.85)',...(wrapColors||{})};
  const W=1.5,H=1.3,TH=.035,LH=.24;
  let built=null,state='idle',resolveP=null,promise=null;

  function build(){
    if(built)return built;
    const disp=[];const K=o=>{disp.push(o);return o;};
    const root=new THREE.Group();root.name='unbox';root.position.copy(bq.position);
    const tex=K(boxTexture(col.box,col.dots));
    const boxMat=K(new THREE.MeshPhysicalMaterial({map:tex,roughness:.62,sheen:.25,sheenColor:new THREE.Color(0xffffff),clearcoat:.25,clearcoatRoughness:.4,transparent:true}));
    const inMat=K(new THREE.MeshStandardMaterial({color:new THREE.Color(col.box).multiplyScalar(.82),roughness:.8,transparent:true}));
    const lidTex=K(boxTexture(col.lid,col.dots));lidTex.repeat.set(1.6,.3);
    const lidMat=K(new THREE.MeshPhysicalMaterial({map:lidTex,roughness:.55,sheen:.25,sheenColor:new THREE.Color(0xffffff),clearcoat:.35,clearcoatRoughness:.35,transparent:true}));
    const satin=K(satinTexture());
    const ribMat=K(new THREE.MeshPhysicalMaterial({color:col.ribbon,map:satin,roughness:.3,anisotropy:.85,clearcoat:.4,clearcoatRoughness:.3,sheen:.7,sheenRoughness:.35,
      sheenColor:new THREE.Color(col.ribbon).lerp(new THREE.Color(0xffffff),.5),side:THREE.DoubleSide,transparent:true}));
    const mesh=(geo,mat,parent,pos)=>{const m=new THREE.Mesh(K(geo),mat);if(pos)m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
    // Base and four hinged sides (pivots on the bottom edges).
    mesh(new THREE.BoxGeometry(W,.03,W),inMat,root,[0,.015,0]);
    const sides=[];
    [[0,W/2],[Math.PI,W/2],[Math.PI/2,W/2],[-Math.PI/2,W/2]].forEach(([yaw,off],i)=>{
      const pv=new THREE.Group();pv.rotation.order='YXZ';pv.rotation.y=yaw;pv.position.set(Math.sin(yaw)*off,TH/2,Math.cos(yaw)*off);root.add(pv);
      const w=i<2?W:W-TH*2;
      mesh(new THREE.BoxGeometry(w,H,TH),[boxMat,boxMat,boxMat,boxMat,boxMat,inMat],pv,[0,H/2,-TH/2]);
      sides.push({pv,a:0,v:0,delay:i*.07});
    });
    // Inner glow that spills out when the lid opens.
    const glowTex=K(glowTexture('rgba(255,246,220,1)','rgba(255,220,240,0)'));
    const inGlow=new THREE.Mesh(K(new THREE.PlaneGeometry(W*1.6,W*1.6)),K(new THREE.MeshBasicMaterial({map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})));
    inGlow.rotation.x=-Math.PI/2;inGlow.position.y=H*.55;root.add(inGlow);
    // A soft column of light (vertical gradient on an open cone).
    const bc=document.createElement('canvas');bc.width=8;bc.height=128;{const x=bc.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,240,250,0)');g.addColorStop(.6,'rgba(255,235,220,.55)');g.addColorStop(1,'rgba(255,250,235,.95)');x.fillStyle=g;x.fillRect(0,0,8,128);}
    const beamTex=K(new THREE.CanvasTexture(bc));
    const beam=new THREE.Mesh(K(new THREE.CylinderGeometry(1.15,.62,3.4,32,1,true).translate(0,1.7,0)),K(new THREE.MeshBasicMaterial({map:beamTex,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})));
    beam.position.y=H*.8;beam.scale.y=.01;root.add(beam);
    // Sparkles.
    const SN=stage.lowPower?70:150,sp=new Float32Array(SN*3),sv=[];for(let i=0;i<SN;i++){const a=Math.random()*Math.PI*2,r=Math.random()*.5;sv.push(V(Math.cos(a)*r*1.6,2+Math.random()*3.2,Math.sin(a)*r*1.6));}
    const sg=K(new THREE.BufferGeometry());sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const sparkMat=K(new THREE.PointsMaterial({map:K(glowTexture('rgba(255,255,255,1)','rgba(255,220,240,0)')),color:0xfff2dc,size:.11,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
    const spark=new THREE.Points(sg,sparkMat);spark.position.y=H*.8;spark.visible=false;spark.frustumCulled=false;root.add(spark);
    // Lid with its own ribbon band.
    const lid=new THREE.Group();lid.position.y=H;root.add(lid);
    mesh(new RoundedBoxGeometry(W+.09,LH,W+.09,3,.035),lidMat,lid,[0,LH/2,0]);
    // Ribbon: a cross over the lid and down every side (it all slides off together).
    const rib=new THREE.Group();root.add(rib);const RW=.17;
    mesh(new THREE.BoxGeometry(W+.11,.012,RW),ribMat,rib,[0,H+LH+.004,0]);mesh(new THREE.BoxGeometry(RW,.012,W+.11),ribMat,rib,[0,H+LH+.004,0]);
    for(const [x,z,rx,rz] of[[0,1,0,0],[0,-1,0,0],[1,0,0,0],[-1,0,0,0]]){
      const g=x?new THREE.BoxGeometry(.012,H+LH,RW):new THREE.BoxGeometry(RW,H+LH,.012);mesh(g,ribMat,rib,[x*(W/2+.05),(H+LH)/2,z*(W/2+.05)]);void rx;void rz;}
    // The bow: two loops, a knot and two tails, rewritten every frame from the untie amount.
    const bow=new THREE.Group();bow.position.y=H+LH+.05;bow.scale.setScalar(1.3);rib.add(bow);
    const loopL=makeStrip(30),loopR=makeStrip(30),tailL=makeStrip(18),tailR=makeStrip(18);
    [loopL,loopR,tailL,tailR].forEach(S=>{disp.push(S.g);const m=new THREE.Mesh(S.g,ribMat);m.castShadow=true;m.frustumCulled=false;bow.add(m);S.mesh=m;});
    const knot=mesh(new THREE.SphereGeometry(.075,16,12),ribMat,bow,[0,.01,.02]);knot.scale.set(1,.75,.9);
    // invisible, generous tap target around the bow
    const hit=new THREE.Mesh(K(new THREE.SphereGeometry(.55,8,6)),K(new THREE.MeshBasicMaterial({visible:false})));hit.position.copy(bow.position);root.add(hit);
    built={root,disp,sides,lid,rib,bow,loopL,loopR,tailL,tailR,knot,hit,inGlow,beam,spark,sg,sv,sparkMat,boxMat,inMat,lidMat,ribMat,beamMat:beam.material,glowMat:inGlow.material};
    return built;
  }

  // ── bow shape for an untie amount u (0 tied … 1 loose) and the pulled tail end E (bow space) ──
  const REST_R=V(.3,-.04,.4),REST_L=V(-.27,-.04,.42),hintZ=V(0,0,1),hintY=V(0,1,0);
  const tailEnd=REST_R.clone(),tailGoal=REST_R.clone();
  let u=0,uGoal=0,T=0;
  function shapeBow(t){
    const B=built;
    const loop=(S,s,L)=>{S.mesh.visible=L>.015;if(!S.mesh.visible)return;
      for(let i=0;i<=S.n;i++){const th=i/S.n*Math.PI*2,a=(1-Math.cos(th))/2;
        S.P[i].set(s*L*a*1.15,L*(.34*Math.sin(th)*(1-u*.5)+.42*a*(1-u*.6))+Math.sin(t*4+i*.5)*.006*u,L*.14*Math.sin(th)+.02);}
      writeStrip(S,k=>.07+.07*Math.sin(Math.PI*k),hintZ,.014);};
    loop(B.loopL,-1,.36*(1-ease(u/.7)));loop(B.loopR,1,.34*(1-ease((u-.2)/.7)));
    const tail=(S,E,sag)=>{for(let i=0;i<=S.n;i++){const k=i/S.n,m=1-k;
        // quadratic curve from the knot, sagging in the middle, a little wave along it
        S.P[i].set(m*m*0+2*m*k*E.x*.45+k*k*E.x,m*m*.01+2*m*k*(.07-sag)+k*k*E.y,m*m*.03+2*m*k*E.z*.5+k*k*E.z);
        S.P[i].y+=Math.sin(k*Math.PI*2+t*3)*.012*(1-u*.5);}
      writeStrip(S,k=>.12-.02*k,hintY,.008);};
    tail(B.tailL,REST_L,0);tail(B.tailR,tailEnd,.05*u);
    const ks=1+u*.6;B.knot.scale.set(ks*(1-ease((u-.75)/.25)*.9),.75*(1-u*.5),.9*ks);B.knot.visible=u<.98;
  }

  // ── DOM layer: catches the drag (so OrbitControls and stage taps stay out of it) and shows the hint ──
  let layer=null,hint=null;
  const host=()=>renderer.domElement.parentElement||document.body;
  function makeLayer(){
    css();layer=document.createElement('div');layer.className='ub-layer';
    layer.innerHTML=`<div class="ub-hint"><div class="ub-dot"></div><div class="ub-pill">${hintText}<small>${tapText}</small></div></div>`;
    hint=layer.querySelector('.ub-hint');host().appendChild(layer);
    let down=null;
    layer.addEventListener('pointerdown',e=>{if(state!=='wait')return;layer.setPointerCapture?.(e.pointerId);down={x:e.clientX,y:e.clientY,t:performance.now(),moved:false};});
    layer.addEventListener('pointermove',e=>{if(!down||state!=='wait')return;const dx=e.clientX-down.x,dy=e.clientY-down.y;
      if(!down.moved&&Math.hypot(dx,dy)>8){down.moved=true;hint.classList.add('hide');dragging=true;}
      if(down.moved)drag(dx,dy);});
    const up=e=>{if(!down)return;const d=down;down=null;dragging=false;if(state!=='wait')return;
      if(!d.moved&&performance.now()-d.t<500)tapAt(e.clientX,e.clientY);
      else if(d.moved){if(u>.5||uGoal>.5)untieDone();else{uGoal=taps/3;tailGoal.copy(REST_R).lerp(TAP_DIR,taps/3);}}};
    layer.addEventListener('pointerup',up);layer.addEventListener('pointercancel',up);
  }
  // Screen drag -> world offset on the plane facing the camera at the bow.
  const camR=V(),camU=V(),bowW=V();let dragging=false,lastSnd=0;
  function drag(dx,dy){
    const B=built;B.bow.getWorldPosition(bowW);const dist=camera.position.distanceTo(bowW);const {h}=stage.size;
    const wpp=2*dist*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/Math.max(1,h)/1.3;
    camR.setFromMatrixColumn(camera.matrixWorld,0);camU.setFromMatrixColumn(camera.matrixWorld,1);
    tailGoal.copy(REST_R).addScaledVector(camR,dx*wpp).addScaledVector(camU,-dy*wpp);
    uGoal=Math.max(taps/3,clamp(Math.hypot(dx,dy)/(Math.min(stage.size.w,h)*.42)));
    const step=Math.floor(uGoal*3);if(step>lastSnd){lastSnd=step;snd('untie');}
    if(uGoal>=1)untieDone();
  }
  let taps=0;const TAP_DIR=V(.9,.25,.75);
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  function tapAt(x,y){
    const r=renderer.domElement.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);
    if(!ray.intersectObjects([built.hit,built.root],true).length)return;
    taps++;snd('untie');hint.classList.add('hide');
    uGoal=taps/3;tailGoal.copy(REST_R).lerp(TAP_DIR,taps/3);
    if(taps>=3)setTimeout(untieDone,260);
  }

  // ── camera: frame the box on start, glide home while the bouquet rises ──
  const saved={pos:V(),target:V(),enabled:true,auto:true};
  let cam=null;
  function camTo(pos,target,dur){cam={t:0,dur,fp:camera.position.clone(),ft:controls.target.clone(),tp:pos.clone(),tt:target.clone()};}
  function framePose(){
    const off=saved.pos.clone().sub(saved.target),d=off.length(),az=Math.atan2(off.x,off.z);
    const dist=d*.86,el=.26,tgt=V(bq.position.x,bq.position.y+1.0,bq.position.z);
    return{pos:tgt.clone().add(V(Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist,Math.cos(az)*Math.cos(el)*dist)),target:tgt};
  }

  // ── after the ribbon: the reveal timeline ──
  let seq=-1;const lidV=V(),lidW=V();let bqFrom={pos:V(),scale:V()},bqY={x:0,v:0},bqS={x:0,v:0};
  function untieDone(){
    if(state!=='wait')return;state='open';seq=0;uGoal=1;snd('untie');
    if(hint)hint.classList.add('hide');if(layer)layer.style.pointerEvents='none';
  }
  const hp=V();
  function frame(dt,t){
    if(!built)return;const B=built;T+=dt;
    // camera tween (we own the camera while active)
    if(cam){cam.t+=dt/cam.dur;const k=ease(cam.t);camera.position.lerpVectors(cam.fp,cam.tp,k);controls.target.lerpVectors(cam.ft,cam.tt,k);camera.lookAt(controls.target);if(cam.t>=1){cam=null;}}
    else if(state==='wait'||state==='open'){camera.lookAt(controls.target);}
    // untie follows the finger with a soft spring
    u+=(uGoal-u)*(1-Math.exp(-dt*(dragging?14:7)));tailEnd.lerp(tailGoal,1-Math.exp(-dt*(dragging?18:6)));
    if(state==='wait'||state==='prep'||(state==='open'&&seq<.9))shapeBow(T);
    // idle invitation: the box breathes and the bow wiggles a little
    if(state==='wait'||state==='prep'){const b=Math.sin(T*2.2);B.root.scale.set(1+b*.006,1-b*.006,1+b*.006);B.bow.rotation.z=Math.sin(T*3.1)*.04*(1-u);
      if(hint&&!hint.classList.contains('hide')){B.bow.getWorldPosition(hp);hp.y+=.15;hp.project(camera);const {w,h}=stage.size;hint.style.transform=`translate(${(hp.x*.5+.5)*w}px,${(-hp.y*.5+.5)*h}px)`;}}
    if(state!=='open')return;
    seq+=dt;const s=seq;
    // 0.0 ribbon and bow slide up and off toward where they were pulled, fading
    {const k=easeOut(s/1.1);B.rib.position.set(tailEnd.x*.5*k,k*1.1,tailEnd.z*.4*k);B.rib.rotation.z=-k*.25;B.ribMat.opacity=1-ease((s-.05)/.6);B.rib.visible=s<.8;}
    // 0.55 the lid pops with a spring and tumbles aside
    if(s>=.55&&!B.lidLaunched){B.lidLaunched=true;lidV.set(-1.35,3.6,.5);lidW.set(1.8,0,2.6);snd('pop');}
    if(B.lidLaunched&&B.lid.visible){lidV.y-=9.5*dt;B.lid.position.addScaledVector(lidV,dt);B.lid.rotation.x+=lidW.x*dt;B.lid.rotation.z+=lidW.z*dt;
      if(B.lid.position.y<.12&&lidV.y<0){B.lid.position.y=.12;lidV.y*=-.32;lidV.x*=.6;lidW.multiplyScalar(.5);}
      B.lidMat.opacity=1-ease((s-1.6)/.7);if(s>2.4)B.lid.visible=false;}
    // 0.6 light and sparkles burst out
    if(s>=.6){const k=s-.6;
      B.beam.scale.y=easeOut(k/.5)*(1-ease((k-1.6)/1))+.001;B.beamMat.opacity=.42*Math.min(1,k/.25)*(1-ease((k-1.2)/1.3));B.beam.rotation.y+=dt*.4;
      B.glowMat.opacity=.6*Math.min(1,k/.2)*(1-ease((k-1.5)/1.2));B.inGlow.scale.setScalar(1+k*.5);
      if(!B.spark.visible){B.spark.visible=true;snd('sparkle');}
      const a=B.sg.attributes.position.array;for(let i=0;i<B.sv.length;i++){const v=B.sv[i];a[i*3]=v.x*k*(1+k*.2);a[i*3+1]=v.y*k-1.5*k*k;a[i*3+2]=v.z*k*(1+k*.2);}
      B.sg.attributes.position.needsUpdate=true;B.sparkMat.opacity=Math.min(1,k*4)*(1-ease((k-1)/1.4));B.sparkMat.size=.11*(1+.3*Math.sin(t*20));}
    // 0.85 the sides fall open like petals (spring with a soft overshoot)
    if(s>=.85)for(const sd of B.sides){if(s<.85+sd.delay)continue;const target=Math.PI/2-.02;sd.v+=((target-sd.a)*55-sd.v*6.5)*dt;sd.a+=sd.v*dt;if(sd.a>Math.PI/2+.1){sd.a=Math.PI/2+.1;sd.v*=-.3;}sd.pv.rotation.x=sd.a;}
    // 1.15 the bouquet rises out
    if(s>=1.15){if(!bq.visible){bq.visible=true;bqY.x=-1.0;bqY.v=0;bqS.x=.35;bqS.v=0;camTo(saved.pos,saved.target,2.2);}
      bqY.v+=((0-bqY.x)*48-bqY.v*7.5)*dt;bqY.x+=bqY.v*dt;bqS.v+=((1-bqS.x)*60-bqS.v*7)*dt;bqS.x+=bqS.v*dt;
      bq.position.set(bqFrom.pos.x,bqFrom.pos.y+bqY.x,bqFrom.pos.z);bq.scale.copy(bqFrom.scale).multiplyScalar(Math.max(.05,bqS.x));}
    // 2.6 the open box melts away
    if(s>=2.6){const k=ease((s-2.6)/.9);B.boxMat.opacity=B.inMat.opacity=1-k;}
    if(s>=3.55&&!cam)finish();
  }

  function cleanup(){
    const B=built;if(!B)return;stage.scene.remove(B.root);B.disp.forEach(d=>d.dispose&&d.dispose());built=null;
    if(layer){layer.remove();layer=null;hint=null;}
  }
  function release(){
    // Hand the camera back exactly as it was and give the controls back.
    camera.position.copy(saved.pos);controls.target.copy(saved.target);camera.lookAt(controls.target);
    if(controls._sphericalDelta)controls._sphericalDelta.set(0,0,0);if(controls._panOffset)controls._panOffset.set(0,0,0);if(controls._scale!=null)controls._scale=1;
    controls.enabled=saved.enabled;controls.autoRotate=saved.auto;controls.update();
  }
  function finish(){
    if(state==='done')return;state='done';
    bq.visible=true;bq.position.copy(bqFrom.pos);bq.scale.copy(bqFrom.scale);
    cleanup();release();hook(stage).run=null;markUnboxed(dateKey);
    const r=resolveP;resolveP=null;promise=null;r&&r();
  }

  return{
    /** Put the wrapped box in place of the bouquet now (e.g. under the intro card). */
    prepare(){if(built||state==='done')return;build();stage.scene.add(built.root);bqFrom.pos.copy(bq.position);bqFrom.scale.copy(bq.scale);bq.visible=false;
      state='prep';T=0;shapeBow(0);hook(stage).run=frame;},
    /** Let Nesa untie the ribbon. Resolves after the camera and controls are fully handed back. */
    start(){
      if(promise)return promise;
      if(state==='done')return Promise.resolve();
      promise=new Promise(res=>{resolveP=res;});
      this.prepare();renderer.domElement.style.opacity='1';
      if(stage.inMacro)stage.exitMacro();
      saved.pos.copy(camera.position);saved.target.copy(controls.target);saved.enabled=controls.enabled;saved.auto=controls.autoRotate;
      if(!saved.enabled)saved.enabled=true;   // a finished reveal leaves them on; never hand back a locked camera
      controls.enabled=false;controls.autoRotate=false;
      const f=framePose();camTo(f.pos,f.target,1.1);
      makeLayer();state='wait';taps=0;u=uGoal=0;lastSnd=0;
      return promise;
    },
    /** Jump to the end: bouquet in place, box gone, camera and controls restored. */
    skip(){if(state==='done'||state==='idle'){if(state==='idle')markUnboxed(dateKey);return;}if(state==='prep'&&!promise){bq.visible=true;cleanup();hook(stage).run=null;state='idle';markUnboxed(dateKey);return;}cam=null;finish();},
    get active(){return state!=='idle'&&state!=='done';},
  };
}
