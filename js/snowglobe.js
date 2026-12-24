// Snow globe: a glass dome on a little wooden base closes over the bouquet and Nesa, like a
// miniature diorama. Shake the phone hard (or drag sideways) and the snow swirls, then settles.
// The glass is a cheap fake (fresnel rim + reflected "window" streaks, no transmission pass).
import * as THREE from 'three';
import {listenShake} from './petals.js';
import {seasonOf} from './sky.js';
import {glowTexture} from './geometry.js';

// ─── text the giver may want to edit ───
const PLAQUE='Nesa ♡';

const R=2.42,CY=1.25,FLOOR=.045;   // dome radius / centre height / snow floor height
const THETA=Math.acos((FLOOR-CY)/R);   // where the sphere meets the base
const RING=R*Math.sin(THETA);

/** The globe is offered in winter, or when it's snowing in Istanbul. */
export function globeAllowed({date=new Date(),snow=0}={}){return seasonOf(date)==='winter'||snow>.05;}

function woodTexture(){
  const c=document.createElement('canvas');c.width=512;c.height=64;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#7a4a33');g.addColorStop(1,'#5b3424');x.fillStyle=g;x.fillRect(0,0,512,64);
  for(let i=0;i<70;i++){x.strokeStyle=`rgba(${40+Math.random()*40},${20+Math.random()*20},10,${.15+Math.random()*.25})`;x.lineWidth=.6+Math.random()*1.6;
    x.beginPath();const y=Math.random()*64;x.moveTo(0,y);for(let k=0;k<=8;k++)x.lineTo(k*64,y+Math.sin(k*1.3+i)*2.5);x.stroke();}
  const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.repeat.set(3,1);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function plaqueTexture(){
  const c=document.createElement('canvas');c.width=256;c.height=80;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,256,80);g.addColorStop(0,'#f6dc9a');g.addColorStop(.5,'#c9973f');g.addColorStop(1,'#f3d48a');
  x.fillStyle=g;x.beginPath();x.roundRect(4,4,248,72,20);x.fill();x.strokeStyle='rgba(90,55,20,.5)';x.lineWidth=3;x.beginPath();x.roundRect(12,12,232,56,14);x.stroke();
  x.fillStyle='#5a3414';x.font='600 34px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText(PLAQUE,128,42);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}

const GLASS_V=`varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const GLASS_F=`uniform float uOpacity,uBack;uniform vec3 uTint;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float nv=abs(dot(n,vV));
  float fr=pow(1.-nv,2.6);
  vec3 r=reflect(-vV,n);
  // two soft "windows" reflected in the glass, and a thin rim of light
  float w1=smoothstep(.93,.975,dot(r,normalize(vec3(-.55,.55,.62))))*smoothstep(.0,.25,r.y+.1);
  float w2=smoothstep(.96,.99,dot(r,normalize(vec3(.7,.35,.6))));
  float streak=smoothstep(.975,.995,dot(r,normalize(vec3(-.2,.9,.35))));
  vec3 col=mix(uTint,vec3(1.),fr*.6)+vec3(1.)*(w1*.3+w2*.25+streak*.6);
  float a=(.02+fr*.45+w1*.1+w2*.09+streak*.35)*uOpacity*(gl_FrontFacing?1.:uBack);
  gl_FragColor=vec4(col,a);}`;
const SNOW_V=`attribute float aSize;attribute float aTw;uniform float uTime,uScale,uOpacity;varying float vA;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*uScale/-mv.z;vA=uOpacity*(.7+.3*sin(uTime*2.+aTw));}`;
const SNOW_F=`uniform sampler2D uMap;varying float vA;void main(){vec4 t=texture2D(uMap,gl_PointCoord);gl_FragColor=vec4(vec3(1.),t.a*vA);}`;

/**
 * createSnowGlobe(stage) → {toggle(), show(), hide(), on, update(dt,t), shake(strength), dispose()}
 * Shake handling: strong shakes (SHAKE.STRONG in petals.js) swirl hard, moderate ones swirl gently.
 */
export function createSnowGlobe(stage,{onChange=null}={}){
  const low=!!stage.lowPower;
  const group=new THREE.Group();group.visible=false;group.name='snow-globe';stage.scene.add(group);
  const disposables=[];const keep=o=>(disposables.push(o),o);
  // ── base ──
  const prof=[[0,FLOOR-.005],[RING+.02,FLOOR-.005],[RING+.07,-.02],[RING+.14,-.1],[RING+.2,-.24],[RING+.14,-.36],[RING+.26,-.46],[RING+.28,-.62],[RING+.2,-.66],[0,-.66]].map(([r,y])=>new THREE.Vector2(r,y));
  const wood=keep(woodTexture());
  const base=new THREE.Mesh(keep(new THREE.LatheGeometry(prof,low?48:72)),keep(new THREE.MeshStandardMaterial({map:wood,roughness:.5,metalness:.05,envMapIntensity:.9})));
  base.receiveShadow=true;group.add(base);
  const goldM=keep(new THREE.MeshStandardMaterial({color:0xe2b866,roughness:.28,metalness:1,envMapIntensity:1.4}));
  const ring=new THREE.Mesh(keep(new THREE.TorusGeometry(RING+.03,.04,10,low?64:96)),goldM);ring.rotation.x=Math.PI/2;ring.position.y=FLOOR;group.add(ring);
  const ring2=new THREE.Mesh(keep(new THREE.TorusGeometry(RING+.22,.025,8,low?64:96)),goldM);ring2.rotation.x=Math.PI/2;ring2.position.y=-.4;group.add(ring2);
  const plaque=new THREE.Mesh(keep(new THREE.PlaneGeometry(.78,.24)),keep(new THREE.MeshStandardMaterial({map:keep(plaqueTexture()),roughness:.35,metalness:.6,transparent:true})));
  plaque.position.set(0,-.27,RING+.205);plaque.rotation.x=-.42;group.add(plaque);
  // ── snowy ground with a few soft drifts ──
  const groundGeo=keep(new THREE.CircleGeometry(RING+.01,low?40:64));groundGeo.rotateX(-Math.PI/2);
  {const p=groundGeo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)/RING;p.setY(i,.035*Math.pow(r,3)+.012*Math.sin(x*3.1)*Math.cos(z*2.7));}groundGeo.computeVertexNormals();}
  const snowM=keep(new THREE.MeshStandardMaterial({color:0xc9cbdc,roughness:1,metalness:0}));
  const ground=new THREE.Mesh(groundGeo,snowM);ground.position.y=FLOOR;ground.receiveShadow=true;group.add(ground);
  const driftG=keep(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2));
  [[-1.4,.6,.5],[1.55,-.7,.42],[-.6,-1.5,.38],[.9,1.45,.32],[-1.7,-.6,.3]].forEach(([x,z,s])=>{const d=new THREE.Mesh(driftG,snowM);d.scale.set(s,s*.32,s*.9);d.position.set(x,FLOOR,z);group.add(d);});
  // ── glass ──
  const domeGeo=keep(new THREE.SphereGeometry(R,low?40:64,low?24:40,0,Math.PI*2,0,THETA));
  const glassU={uOpacity:{value:0},uBack:{value:.45},uTint:{value:new THREE.Color(0xe9e2f4)}};
  const glassM=keep(new THREE.ShaderMaterial({vertexShader:GLASS_V,fragmentShader:GLASS_F,uniforms:glassU,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  const dome=new THREE.Mesh(domeGeo,glassM);dome.position.y=CY;dome.renderOrder=20;group.add(dome);
  // ── snow ──
  const N=low?220:460;
  const pos=new Float32Array(N*3),vel=new Float32Array(N*3),size=new Float32Array(N),tw=new Float32Array(N);
  function seed(i){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*(RING-.15),y=FLOOR+.02+Math.random()*(CY+R*.85-FLOOR);
    pos[i*3]=Math.cos(a)*r;pos[i*3+1]=y;pos[i*3+2]=Math.sin(a)*r;}
  for(let i=0;i<N;i++){seed(i);size[i]=(.04+Math.random()*.06)*(Math.random()<.08?1.8:1);tw[i]=Math.random()*6.28;}
  const sg=keep(new THREE.BufferGeometry());sg.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('aSize',new THREE.BufferAttribute(size,1));sg.setAttribute('aTw',new THREE.BufferAttribute(tw,1));
  const snowU={uTime:{value:0},uScale:{value:600},uOpacity:{value:0},uMap:{value:keep(glowTexture('rgba(255,255,255,1)','rgba(255,255,255,0)'))}};
  const flakes=new THREE.Points(sg,keep(new THREE.ShaderMaterial({vertexShader:SNOW_V,fragmentShader:SNOW_F,uniforms:snowU,transparent:true,depthWrite:false})));
  flakes.frustumCulled=false;flakes.renderOrder=19;group.add(flakes);

  let on=false,k=0,energy=0,dir=1;   // k: 0..1 appear animation
  function shake(s=1,d=null){if(!on)return;energy=Math.min(1.6,energy+s);if(d)dir=d;
    if(s>.3)for(let i=0;i<N;i++){vel[i*3+1]+=s*(.6+Math.random()*2.2);vel[i*3]+=(Math.random()-.5)*s*1.4;vel[i*3+2]+=(Math.random()-.5)*s*1.4;}}
  const off=listenShake(ev=>shake(ev.level==='strong'?1.4:.55));
  // drag sideways on the stage → swirl
  let lastX=null;const cv=stage.renderer.domElement;
  cv.addEventListener('pointerdown',e=>{lastX=e.clientX;},{passive:true});
  cv.addEventListener('pointermove',e=>{if(!on||lastX==null||!(e.buttons||e.pointerType==='touch'))return;const dx=e.clientX-lastX;lastX=e.clientX;if(Math.abs(dx)>1)shake(Math.min(.12,Math.abs(dx)*.004),Math.sign(dx));},{passive:true});
  cv.addEventListener('pointerup',()=>{lastX=null;},{passive:true});

  function update(dt,t){
    const target=on?1:0;
    if(k!==target){k+=(target>k?1:-1)*dt/(on?1.1:.7);k=Math.max(0,Math.min(1,k));if(!on&&k===0){group.visible=false;}}
    if(!group.visible)return;
    // springy grow from the floor
    const e=k<1?1-Math.pow(1-k,3)+Math.sin(k*Math.PI)*.08:1;
    group.scale.set(Math.max(.001,e),Math.max(.001,e),Math.max(.001,e));
    glassU.uOpacity.value=Math.min(1,k*1.3);snowU.uOpacity.value=Math.max(0,k*1.4-.4);
    snowU.uTime.value=t;snowU.uScale.value=stage.renderer.domElement.height*1.1*(stage.camera.fov>0?32/stage.camera.fov:1);
    energy*=Math.exp(-dt*.32);
    const sw=energy*2.2*dir,lift=energy*2.4,g=.28;
    for(let i=0;i<N;i++){const o=i*3;let x=pos[o],y=pos[o+1],z=pos[o+2];let vx=vel[o],vy=vel[o+1],vz=vel[o+2];
      const r=Math.hypot(x,z)+1e-4;
      if(y<=FLOOR+.03&&energy<.08&&vy<=0){vel[o]=vel[o+1]=vel[o+2]=0;continue;}       // resting on the snow
      vx+=(-z/r*sw - x*.25*energy + Math.sin(t*1.7+i)*.4*energy)*dt;vz+=(x/r*sw - z*.25*energy + Math.cos(t*1.3+i*.7)*.4*energy)*dt;
      vy+=(-g+lift*(1.15-y/(CY+R))*(.5+.5*Math.sin(i*12.9+t)))*dt;
      const drag=Math.exp(-dt*(1.6+size[i]*8));vx*=drag;vy*=drag;vz*=drag;
      vy=Math.max(vy,-.32-size[i]*2);                                          // terminal velocity: flakes drift
      x+=vx*dt;y+=vy*dt;z+=vz*dt;
      if(y<FLOOR+.03){y=FLOOR+.03;vy=0;vx*=.5;vz*=.5;}
      const dx=x,dy=y-CY,dz=z,d=Math.hypot(dx,dy,dz),lim=R-.1;
      if(d>lim){const s=lim/d;x=dx*s;y=CY+dy*s;z=dz*s;const nx=dx/d,ny=dy/d,nz=dz/d,vn=vx*nx+vy*ny+vz*nz;if(vn>0){vx-=vn*nx*1.5;vy-=vn*ny*1.5;vz-=vn*nz*1.5;}}
      const rr=Math.hypot(x,z);if(rr>RING-.05&&y<CY){const s=(RING-.05)/rr;x*=s;z*=s;}
      pos[o]=x;pos[o+1]=y;pos[o+2]=z;vel[o]=vx;vel[o+1]=vy;vel[o+2]=vz;}
    sg.attributes.position.needsUpdate=true;
  }
  // pull the camera back a little so the whole globe fits, and put it back afterwards
  const C=stage.controls;let dolly=null,saved=null;
  function dollyTo(f){const off=stage.camera.position.clone().sub(C.target);dolly={t:0,from:off.length(),to:(saved?saved.dist:off.length())*f};}
  function stepDolly(dt){if(!dolly)return;dolly.t=Math.min(1,dolly.t+dt/1.2);const u=1-Math.pow(1-dolly.t,3),d=dolly.from+(dolly.to-dolly.from)*u;
    const off=stage.camera.position.clone().sub(C.target).setLength(d);stage.camera.position.copy(C.target).add(off);if(dolly.t>=1)dolly=null;}
  stage.addExtension({name:'snowglobe',update:(dt,t)=>{stepDolly(dt);update(dt,t);}});
  function show(){if(on)return;on=true;group.visible=true;
    if(!saved){const d=stage.camera.position.distanceTo(C.target);saved={dist:d,min:C.minDistance,max:C.maxDistance};C.maxDistance=Math.max(C.maxDistance,d*1.3);}dollyTo(1.24);energy=1.1;dir=Math.random()<.5?-1:1;onChange&&onChange(true);}
  function hide(){if(!on)return;on=false;
    if(saved){dollyTo(1);const sv=saved;setTimeout(()=>{if(!on){C.minDistance=sv.min;C.maxDistance=sv.max;saved=null;}},1300);}onChange&&onChange(false);}
  return{show,hide,toggle(){on?hide():show();return on;},get on(){return on;},update,shake,group,
    dispose(){off();stage.scene.remove(group);disposables.forEach(d=>d.dispose&&d.dispose());}};
}
