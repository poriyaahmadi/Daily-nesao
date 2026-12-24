// Ambient world around the bouquet: rain with floor ripples, drifting snow,
// a real-phase moon, twinkling stars, shooting stars, fireflies, soft clouds
// and storm flashes. The canvas is transparent (a CSS gradient sits behind it),
// so the sky is drawn with objects, never with scene.background.
import * as THREE from 'three';

const DOME_C=new THREE.Vector3(0,1.98,0),DOME_R=1.0;
const clamp01=t=>Math.max(0,Math.min(1,t));
const approach=(a,b,dt,rate)=>a+(b-a)*(1-Math.exp(-dt*rate));

function canvasTex(size,draw){
  const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const radial=(stops)=>canvasTex(256,(x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);stops.forEach(([o,c])=>g.addColorStop(o,c));x.fillStyle=g;x.fillRect(0,0,s,s);});

function moonSurface(){
  return canvasTex(256,(x,s)=>{
    const g=x.createRadialGradient(s*.45,s*.42,s*.05,s/2,s/2,s/2);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#e9e1d2');
    x.fillStyle=g;x.fillRect(0,0,s,s);
    // Maria: big soft grey-blue patches.
    const maria=[[.38,.36,.16],[.58,.3,.11],[.62,.55,.14],[.42,.62,.09],[.3,.52,.07],[.7,.42,.06]];
    for(const[mx,my,mr]of maria){const r=x.createRadialGradient(mx*s,my*s,0,mx*s,my*s,mr*s);r.addColorStop(0,'rgba(150,150,165,.42)');r.addColorStop(.7,'rgba(160,160,172,.25)');r.addColorStop(1,'rgba(160,160,172,0)');x.fillStyle=r;x.beginPath();x.arc(mx*s,my*s,mr*s,0,7);x.fill();}
    // Small craters with a bright rim.
    let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    for(let i=0;i<46;i++){const cx=rnd()*s,cy=rnd()*s,r=(1.5+rnd()*rnd()*9)*s/256;
      x.fillStyle='rgba(140,135,140,.28)';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();
      x.strokeStyle='rgba(255,255,250,.35)';x.lineWidth=r*.35;x.beginPath();x.arc(cx-r*.15,cy-r*.15,r,Math.PI*.9,Math.PI*1.9);x.stroke();}
  });
}

function cloudTex(){
  return canvasTex(256,(x,s)=>{
    let seed=3;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    for(let i=0;i<26;i++){const cx=s*(.2+rnd()*.6),cy=s*(.45+(rnd()-.5)*.22),r=s*(.08+rnd()*.14);
      const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();}
  });
}

/** Camera-space anchor: x,y are fractions of the half-frustum; returns a world point at `dist`. */
function anchorToCamera(camera,fx,fy,dist,out){
  const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),tanH=tanV*camera.aspect;
  out.set(fx*tanH,fy*tanV,-1).normalize().applyQuaternion(camera.quaternion).multiplyScalar(dist).add(camera.position);
  return out;
}

export function createAmbient(scene,camera,{lowPower=false}={}){
  const root=new THREE.Group();root.name='ambient';scene.add(root);
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const target={rain:0,snow:0,cloud:0,wind:0,storm:false,night:0,phase:.5};
  const cur={rain:0,snow:0,cloud:0,wind:0,night:0};
  let fireflyOn=true;

  // ─────────── rain ───────────
  const RAIN_N=lowPower?420:950;
  const rainMat=new THREE.MeshBasicMaterial({color:0xd6e9ff,transparent:true,opacity:.38,depthWrite:false});
  const rain=new THREE.InstancedMesh(new THREE.BoxGeometry(.006,.3,.006),rainMat,RAIN_N);
  rain.frustumCulled=false;rain.count=0;root.add(rain);
  const rp=new Float32Array(RAIN_N*3),rv=new Float32Array(RAIN_N);
  const spawnRain=(i,anyY)=>{const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*4.2;
    rp[i*3]=Math.cos(a)*r;rp[i*3+1]=anyY?Math.random()*7.5:7+Math.random()*1.5;rp[i*3+2]=Math.sin(a)*r;rv[i]=8.5+Math.random()*3;};
  for(let i=0;i<RAIN_N;i++)spawnRain(i,true);
  // Floor ripples (additive; fading via per-instance colour).
  const RIP_N=lowPower?40:90;
  const ripMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false});
  const ripples=new THREE.InstancedMesh(new THREE.RingGeometry(.82,1,24).rotateX(-Math.PI/2),ripMat,RIP_N);
  ripples.frustumCulled=false;root.add(ripples);
  const rip=Array.from({length:RIP_N},()=>({x:0,y:-9,z:0,t:1}));let ripHead=0;
  const spawnRipple=(x,y,z)=>{const r=rip[ripHead];ripHead=(ripHead+1)%RIP_N;r.x=x;r.y=y;r.z=z;r.t=0;};
  // Tiny bounce droplets.
  const SPL_N=lowPower?60:140;
  const splash=new THREE.InstancedMesh(new THREE.SphereGeometry(.009,5,4),rainMat,SPL_N);splash.frustumCulled=false;root.add(splash);
  const spl=Array.from({length:SPL_N},()=>({p:new THREE.Vector3(0,-9,0),v:new THREE.Vector3(),life:1}));let splHead=0;

  // ─────────── snow ───────────
  const SNOW_N=lowPower?320:700;
  const snowGeo=new THREE.BufferGeometry();const sp=new Float32Array(SNOW_N*3),sPh=new Float32Array(SNOW_N),sV=new Float32Array(SNOW_N);
  const spawnSnow=(i,anyY)=>{const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*4.5;sp[i*3]=Math.cos(a)*r;sp[i*3+1]=anyY?Math.random()*7:6.5+Math.random();sp[i*3+2]=Math.sin(a)*r;sPh[i]=Math.random()*10;sV[i]=.32+Math.random()*.3;};
  for(let i=0;i<SNOW_N;i++)spawnSnow(i,true);
  snowGeo.setAttribute('position',new THREE.BufferAttribute(sp,3));snowGeo.setDrawRange(0,0);
  const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({size:.075,map:radial([[0,'rgba(255,255,255,1)'],[.35,'rgba(255,255,255,.85)'],[1,'rgba(255,255,255,0)']]),transparent:true,depthWrite:false,color:0xffffff,sizeAttenuation:true}));
  snow.frustumCulled=false;root.add(snow);
  // A soft white dusting on the floor that builds up while it snows.
  const dust=new THREE.Mesh(new THREE.CircleGeometry(3.6,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:radial([[0,'rgba(255,255,255,.75)'],[.6,'rgba(250,250,255,.45)'],[1,'rgba(250,250,255,0)']]),transparent:true,opacity:0,depthWrite:false}));
  dust.position.y=.004;root.add(dust);let dustK=0;

  // ─────────── stars (world-fixed dome around the camera) ───────────
  const STAR_N=lowPower?500:900;
  const stGeo=new THREE.BufferGeometry();const stP=new Float32Array(STAR_N*3),stA=new Float32Array(STAR_N*3),stC=new Float32Array(STAR_N*3);
  for(let i=0;i<STAR_N;i++){
    const az=Math.random()*Math.PI*2,el=THREE.MathUtils.degToRad(-22+Math.pow(Math.random(),1.6)*62);
    stP[i*3]=Math.cos(el)*Math.sin(az)*45;stP[i*3+1]=Math.sin(el)*45;stP[i*3+2]=Math.cos(el)*Math.cos(az)*45;
    const big=Math.random()<.06;stA[i*3]=Math.random()*20;stA[i*3+1]=(big?5.5:1.6+Math.random()*2.2);stA[i*3+2]=clamp01((el+.42)/.55);
    const warm=Math.random();const c=warm<.2?[1,.86,.75]:warm<.4?[.8,.88,1]:[1,.97,.95];stC.set(c,i*3);
  }
  stGeo.setAttribute('position',new THREE.BufferAttribute(stP,3));stGeo.setAttribute('aInfo',new THREE.BufferAttribute(stA,3));stGeo.setAttribute('color',new THREE.BufferAttribute(stC,3));
  const starMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,
    uniforms:{uTime:{value:0},uNight:{value:0},uDpr:{value:dpr},uCloud:{value:0}},
    vertexShader:`attribute vec3 aInfo;uniform float uTime;uniform float uDpr;varying float vA;varying vec3 vC;varying float vBig;
      void main(){vC=color;float tw=.55+.45*sin(uTime*(1.3+fract(aInfo.x*.37)*2.2)+aInfo.x*6.28);vA=tw*(.35+.65*aInfo.z);vBig=step(4.,aInfo.y);
      gl_PointSize=aInfo.y*uDpr*(.8+.35*tw);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uNight;uniform float uCloud;varying float vA;varying vec3 vC;varying float vBig;
      void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);float core=smoothstep(1.,0.,d);core*=core;
        float glint=vBig*(max(0.,1.-abs(p.x)*9.)*max(0.,1.-abs(p.y))+max(0.,1.-abs(p.y)*9.)*max(0.,1.-abs(p.x)))*.6;
        float a=(core+glint)*vA*uNight*(1.-uCloud*.85);if(a<.003)discard;gl_FragColor=vec4(vC*a,a);}`});
  const stars=new THREE.Points(stGeo,starMat);stars.frustumCulled=false;stars.renderOrder=-10;root.add(stars);

  // ─────────── moon ───────────
  const moonMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{uTex:{value:moonSurface()},uPhase:{value:.5},uOpacity:{value:0}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D uTex;uniform float uPhase;uniform float uOpacity;varying vec2 vUv;
      void main(){vec2 p=vUv*2.-1.;float r2=dot(p,p);float edge=1.-smoothstep(.96,1.,r2);if(edge<=0.)discard;
        vec3 n=vec3(p,sqrt(max(0.,1.-r2)));float th=uPhase*6.2831853;vec3 L=normalize(vec3(sin(th),0.,-cos(th)));
        float lit=smoothstep(-.08,.1,dot(n,L));vec3 base=texture2D(uTex,vUv).rgb;
        vec3 col=base*(.82+.18*n.z)*lit*vec3(1.,.98,.93)+base*vec3(.16,.17,.24)*(1.-lit);
        float a=edge*uOpacity*(lit+.55*(1.-lit));gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`});
  const moon=new THREE.Mesh(new THREE.PlaneGeometry(1,1),moonMat);moon.frustumCulled=false;moon.renderOrder=-9;root.add(moon);
  const moonGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:radial([[0,'rgba(255,240,215,.8)'],[.12,'rgba(255,232,215,.42)'],[.3,'rgba(245,215,225,.16)'],[.5,'rgba(230,200,230,.06)'],[.75,'rgba(225,195,230,.015)'],[1,'rgba(220,190,230,0)']]),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
  moonGlow.frustumCulled=false;moonGlow.renderOrder=-11;root.add(moonGlow);
  const MOON_D=30,MOON_SIZE=2.0;
  // Additive light that leaves the canvas alpha alone: on the transparent canvas, adding alpha too
  // makes a hard ring where it rounds to zero.
  const lightBlend=m=>Object.assign(m,{blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
  lightBlend(moonGlow.material);
  // ─────────── sun (daytime) ───────────
  const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:radial([[0,'rgba(255,255,246,1)'],[.3,'rgba(255,240,190,1)'],[.42,'rgba(255,214,130,1)'],[.5,'rgba(255,190,110,.5)'],[.64,'rgba(255,170,110,.12)'],[1,'rgba(255,160,110,0)']]),transparent:true,depthWrite:false,opacity:0}));
  sun.frustumCulled=false;sun.renderOrder=-9;root.add(sun);
  const sunGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:radial([[0,'rgba(255,226,160,.9)'],[.15,'rgba(255,200,130,.45)'],[.4,'rgba(255,170,120,.14)'],[1,'rgba(255,160,120,0)']]),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
  lightBlend(sunGlow.material);sunGlow.frustumCulled=false;sunGlow.renderOrder=-11;root.add(sunGlow);

  // Shooting star: a short additive streak in camera space.
  const shootTex=canvasTex(256,(x,s)=>{const g=x.createLinearGradient(0,0,s,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.85,'rgba(255,240,250,.7)');g.addColorStop(1,'rgba(255,255,255,1)');x.fillStyle=g;x.fillRect(0,s*.44,s,s*.12);});
  const shoot=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.06),new THREE.MeshBasicMaterial({map:shootTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
  shoot.frustumCulled=false;root.add(shoot);let shootT=-1,shootNext=8+Math.random()*14,shootFrom={x:0,y:0},shootAng=0,shootDur=1.2,shootSlowChance=.35;
  const shootHead=new THREE.Vector3(),shootDir=new THREE.Vector3();
  const startShoot=slow=>{shootT=0;shootDur=slow?3.2:1.2;shootFrom.x=-.2+Math.random()*1.1;shootFrom.y=.55+Math.random()*.35;shootAng=-.35-Math.random()*.35;};

  // ─────────── clouds ───────────
  const cTex=cloudTex();
  const clouds=[[-.7,.72,1.15],[.35,.84,.9],[.95,.6,1.0],[-.15,.5,.7],[.6,.95,.75]].map(([fx,fy,s],i)=>{
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cTex,transparent:true,depthWrite:false,opacity:0,color:0xffffff}));
    sp.frustumCulled=false;sp.renderOrder=-8;root.add(sp);return{sp,fx,fy,s,speed:.006+i*.002};});

  // ─────────── fireflies ───────────
  const FF_N=lowPower?10:18;
  const ffGeo=new THREE.BufferGeometry();const ffP=new Float32Array(FF_N*3),ffB=new Float32Array(FF_N),ffSeed=[];
  for(let i=0;i<FF_N;i++)ffSeed.push({a:Math.random()*Math.PI*2,r:1.35+Math.random()*1.5,y:.4+Math.random()*2.6,sa:.05+Math.random()*.12,sy:.3+Math.random()*.5,ph:Math.random()*10,blink:.5+Math.random()*1.2});
  ffGeo.setAttribute('position',new THREE.BufferAttribute(ffP,3));ffGeo.setAttribute('aB',new THREE.BufferAttribute(ffB,1));
  const ffMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{uScale:{value:600},uNight:{value:0}},
    vertexShader:`attribute float aB;uniform float uScale;varying float vB;void main(){vB=aB;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=.11*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uNight;varying float vB;void main(){float d=length(gl_PointCoord*2.-1.);float core=exp(-d*d*14.);float halo=exp(-d*d*3.5)*.35;
      float a=(core+halo)*vB*uNight;if(a<.004)discard;gl_FragColor=vec4(vec3(1.,.86,.42)*a+vec3(.3,.25,0.)*core*a,a);}`});
  const fireflies=new THREE.Points(ffGeo,ffMat);fireflies.frustumCulled=false;root.add(fireflies);

  // Storm flash.
  const flash=new THREE.HemisphereLight(0xe6ecff,0x8890b0,0);root.add(flash);let flashT=-1,flashNext=4;

  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),s3=new THREE.Vector3(),col=new THREE.Color(),tmp=new THREE.Vector3();

  function update(dt,t){
    cur.rain=approach(cur.rain,target.rain,dt,.8);cur.snow=approach(cur.snow,target.snow,dt,.6);
    cur.cloud=approach(cur.cloud,target.cloud,dt,.5);cur.wind=approach(cur.wind,target.wind,dt,.5);
    cur.night=approach(cur.night,target.night,dt,1.2);
    const wind=cur.wind;

    // Rain.
    const rn=Math.round(cur.rain*RAIN_N);rain.count=rn;rain.visible=rn>0;
    if(rn>0){
      const tilt=-.08-wind*.35;q.setFromEuler(e.set(0,0,tilt));
      for(let i=0;i<rn;i++){
        rp[i*3+1]-=rv[i]*dt;rp[i*3]+=-tilt*rv[i]*dt;
        const x=rp[i*3],y=rp[i*3+1],z=rp[i*3+2];
        const dx=x-DOME_C.x,dy=y-DOME_C.y,dz=z-DOME_C.z;
        const inDome=y>1.2&&dx*dx+dy*dy+dz*dz<DOME_R*DOME_R;
        if(y<0||inDome){
          if(!inDome){if(Math.random()<.35)spawnRipple(x,.006,z);
            if(Math.random()<.25){const s=spl[splHead];splHead=(splHead+1)%SPL_N;s.p.set(x,.01,z);s.v.set((Math.random()-.5)*.6,.6+Math.random()*.7,(Math.random()-.5)*.6);s.life=0;}}
          else if(Math.random()<.3){const s=spl[splHead];splHead=(splHead+1)%SPL_N;s.p.set(x,y,z);s.v.set(dx*.8+(Math.random()-.5)*.4,.5+Math.random()*.6,dz*.8+(Math.random()-.5)*.4);s.life=0;}
          spawnRain(i,false);}
        m4.compose(v.set(x,y,z),q,s3.set(1,1,1));rain.setMatrixAt(i,m4);
      }
      rain.instanceMatrix.needsUpdate=true;rainMat.opacity=.2+.22*cur.rain;
    }
    let anyRip=false;
    for(let i=0;i<RIP_N;i++){const r=rip[i];if(r.t<1){r.t+=dt/.55;anyRip=true;}
      const k=clamp01(r.t),sc=r.t<1?.02+.11*k:0;m4.compose(v.set(r.x,r.y,r.z),q.identity(),s3.set(sc,1,sc));ripples.setMatrixAt(i,m4);
      ripples.setColorAt(i,col.setScalar((1-k)*(1-k)));}
    ripples.visible=anyRip||rn>0;ripples.instanceMatrix.needsUpdate=true;if(ripples.instanceColor)ripples.instanceColor.needsUpdate=true;
    let anySpl=false;
    for(let i=0;i<SPL_N;i++){const s=spl[i];if(s.life<1){s.life+=dt/.45;s.v.y-=6*dt;s.p.addScaledVector(s.v,dt);anySpl=true;}
      const sc=s.life<1?1-s.life*.5:0;m4.compose(s.life<1?s.p:v.set(0,-9,0),q.identity(),s3.setScalar(sc));splash.setMatrixAt(i,m4);}
    splash.visible=anySpl;splash.instanceMatrix.needsUpdate=true;

    // Snow.
    const sn=Math.round(cur.snow*SNOW_N);snowGeo.setDrawRange(0,sn);snow.visible=sn>0;
    if(sn>0){for(let i=0;i<sn;i++){
      sp[i*3+1]-=sV[i]*dt;sp[i*3]+=(Math.sin(t*.7+sPh[i])*.22+wind*.9)*dt;sp[i*3+2]+=Math.cos(t*.53+sPh[i]*1.3)*.16*dt;
      const x=sp[i*3],y=sp[i*3+1],z=sp[i*3+2],dx=x,dy=y-DOME_C.y,dz=z;
      if(y<0||(y>1.2&&dx*dx+dy*dy+dz*dz<(DOME_R+.02)**2)||x*x+z*z>30)spawnSnow(i,false);}
      snowGeo.attributes.position.needsUpdate=true;}
    dustK=approach(dustK,cur.snow>.05?Math.min(1,.35+cur.snow):0,dt,cur.snow>.05?.05:.3);
    dust.material.opacity=dustK*.55;dust.visible=dustK>.01;

    // Sky objects anchored to the view.
    const N=cur.night;
    starMat.uniforms.uTime.value=t;starMat.uniforms.uNight.value=N;starMat.uniforms.uCloud.value=cur.cloud;
    stars.position.copy(camera.position);stars.visible=N>.01;
    anchorToCamera(camera,-.5,.66,MOON_D,moon.position);moon.quaternion.copy(camera.quaternion);
    const moonS=MOON_SIZE*Math.max(.8,Math.min(1.15,.9/Math.max(.45,camera.aspect)*.55+.5));moon.scale.setScalar(moonS);
    moonMat.uniforms.uPhase.value=target.phase;moonMat.uniforms.uOpacity.value=N*(1-cur.cloud*.55);moon.visible=N>.01;
    const illum=(1-Math.cos(target.phase*Math.PI*2))/2;
    moonGlow.position.copy(moon.position).addScaledVector(tmp.copy(moon.position).sub(camera.position).normalize(),.5);
    moonGlow.scale.setScalar(moonS*(3.2+2.4*illum));moonGlow.material.opacity=N*(.15+.5*illum)*(1-cur.cloud*.5);moonGlow.visible=moon.visible;
    // Sun by day: softened by clouds, hidden in rain and snow.
    const D=(1-N)*(1-cur.cloud*.6)*(1-Math.max(cur.rain,cur.snow)*.85);
    anchorToCamera(camera,-.5,.66,MOON_D,sun.position);sun.scale.setScalar(moonS*1.15);
    sun.material.opacity=D;sun.visible=D>.01;
    sunGlow.position.copy(sun.position).addScaledVector(tmp.copy(sun.position).sub(camera.position).normalize(),.5);
    sunGlow.scale.setScalar(moonS*7);sunGlow.material.opacity=D*.85;sunGlow.visible=sun.visible;
    // Shooting stars.
    if(N>.6&&cur.cloud<.6){shootNext-=dt;if(shootNext<0&&shootT<0){shootNext=14+Math.random()*26;startShoot(Math.random()<shootSlowChance);}}
    if(shootT>=0){shootT+=dt/shootDur;const k=shootT;
      anchorToCamera(camera,shootFrom.x-k*.9,shootFrom.y+Math.tan(shootAng)*k*.9*camera.aspect,MOON_D-1,shoot.position);
      shoot.quaternion.copy(camera.quaternion);shoot.rotateZ(Math.PI+shootAng);
      shoot.material.opacity=Math.sin(Math.min(1,k)*Math.PI)*N;shoot.visible=true;shoot.updateMatrixWorld();shootHead.set(1.45,0,0).applyMatrix4(shoot.matrixWorld);if(k>=1){shootT=-1;shoot.visible=false;}}
    else shoot.visible=false;
    // Clouds.
    clouds.forEach((c,i)=>{c.fx+=c.speed*dt*(1+wind*3);if(c.fx>1.6)c.fx=-1.6;
      anchorToCamera(camera,c.fx,c.fy,MOON_D-2-i*.6,c.sp.position);
      const w=c.s*14;c.sp.scale.set(w,w*.5,1);
      c.sp.material.opacity=cur.cloud*(.1+.06*(i%2))*(1-N*.35);c.sp.material.color.setHex(N>.5?0x6d6480:0xfff6f8);c.sp.visible=false;});

    // Fireflies.
    const ffK=fireflyOn?N*(1-cur.rain)*(1-cur.snow*.7):0;ffMat.uniforms.uNight.value=ffK;fireflies.visible=ffK>.01;
    if(fireflies.visible){
      const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));ffMat.uniforms.uScale.value=(window.innerHeight*dpr)/2/tanV;
      ffSeed.forEach((f,i)=>{const a=f.a+t*f.sa+Math.sin(t*.4+f.ph)*.3,r=f.r+Math.sin(t*.31+f.ph*2)*.25;
        ffP[i*3]=Math.cos(a)*r;ffP[i*3+1]=f.y+Math.sin(t*f.sy+f.ph)*.35;ffP[i*3+2]=Math.sin(a)*r;
        const b=Math.sin(t*f.blink+f.ph);ffB[i]=Math.pow(Math.max(0,b),2.5)*.95+.05;});
      ffGeo.attributes.position.needsUpdate=true;ffGeo.attributes.aB.needsUpdate=true;}

    // Lightning.
    if(target.storm){flashNext-=dt;if(flashNext<0){flashT=0;flashNext=5+Math.random()*12;}}
    if(flashT>=0){flashT+=dt;const k=flashT;flash.intensity=(k<.08?3:k<.16?0:k<.26?2.2:Math.max(0,2.2-(k-.26)*9));if(k>.6){flashT=-1;flash.intensity=0;}}
  }

  return{
    /** rain, snow, cloud, wind: 0..1 (missing keys keep their value); storm: occasional lightning. */
    setWeather({rain,snow,cloud,wind,storm}={}){
      if(rain!=null)target.rain=clamp01(rain);if(snow!=null)target.snow=clamp01(snow);
      if(cloud!=null)target.cloud=clamp01(cloud);if(wind!=null)target.wind=clamp01(wind);if(storm!=null)target.storm=!!storm;
    },
    /** Night sky on/off; moonPhase 0..1 (0 new, .5 full). */
    setNight(isNight,moonPhase=target.phase){target.night=isNight?1:0;target.phase=((moonPhase%1)+1)%1;},
    /** Optional: turn fireflies off (e.g. on a special scene). */
    setFireflies(on){fireflyOn=!!on;},
    /** Fire a shooting star now (at night). `slow`: a long, easy-to-tap one. `slowChance` 0..1 sets how often random ones are slow. */
    shootStar({slow=false,slowChance}={}){if(slowChance!=null)shootSlowChance=clamp01(slowChance);if(target.night>.5)startShoot(slow);},
    /** True when a ray passes near the bright head of a visible shooting star (`slack`: angular radius in radians). */
    hitShoot(r,slack=.1){if(shootT<0||!shoot.visible||shoot.material.opacity<.15)return false;
      shootDir.copy(shootHead).sub(r.ray.origin).normalize();return shootDir.angleTo(r.ray.direction)<slack;},
    /** Stops the current shooting star and returns its head's world position (a new Vector3), or null. */
    catchShoot(){if(shootT<0)return null;shootT=-1;shoot.visible=false;return shootHead.clone();},
    /** Live firefly positions (Float32Array xyz) and their count, e.g. to start an effect from them. */
    get fireflies(){return{positions:ffP,count:FF_N,visible:fireflies.visible};},
    /** True when a ray hits the visible moon. */
    hitMoon(r){if(!moon.visible)return false;moon.updateMatrixWorld();return r.intersectObject(moon,false).length>0;},
    update,
    get state(){return{...cur};},
    dispose(){scene.remove(root);root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});},
  };
}
