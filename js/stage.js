// Renderer, camera, light rig, post effects, touch interaction and the render loop.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildBouquet,sunDirAt} from './bouquet.js';
import {createGarden} from './garden.js';
import {createNesa} from './character.js';
import {createYaldaProps} from './events.js';
import {createAmbient} from './ambient.js';
import {createCritters} from './critters.js';
import {moonPhase} from './sky.js';
import {swayUniforms,backUniforms,glowTexture} from './geometry.js';

export function createStage(container,flower,{seed=1,bloom=0,intro=false,golden=false,wrap='auto',event=null,note=null,look=null,mix=null,garden:gardenPlants=[]}={}){
  const lowPower=(navigator.hardwareConcurrency||4)<=4&&/iPhone|Android/.test(navigator.userAgent);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.domElement.style.opacity=intro?'0':'1';renderer.domElement.style.transition='opacity 1.2s';
  const DPR=Math.min(window.devicePixelRatio||1,lowPower?1.6:2);
  renderer.setPixelRatio(DPR);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene=new THREE.Scene();
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
  scene.environmentIntensity=.55;

  const camera=new THREE.PerspectiveCamera(30,1,.1,100);camera.position.set(0,3.3,9.6);
  const controls=new OrbitControls(camera,renderer.domElement);
  Object.assign(controls,{enableDamping:true,dampingFactor:.06,enablePan:false,minDistance:5.2,maxDistance:12.5,minPolarAngle:.45,maxPolarAngle:1.68,autoRotate:true,autoRotateSpeed:.55});
  controls.target.set(0,1.7,0);

  // Warm key, cool-pink rim from behind (shines through the petals), soft sky fill.
  const hemi=new THREE.HemisphereLight(0xfff4ee,0x3a2a33,.75);scene.add(hemi);
  const key=new THREE.DirectionalLight(0xfff0e2,2.4);key.position.set(3,7.5,5.5);key.castShadow=true;
  key.shadow.mapSize.set(lowPower?1024:2048,lowPower?1024:2048);Object.assign(key.shadow.camera,{left:-3.5,right:3.5,top:4.5,bottom:-1.5,near:1,far:20});
  key.shadow.bias=-.0002;key.shadow.normalBias=.025;key.shadow.radius=4;scene.add(key);
  const rim=new THREE.DirectionalLight(0xffc6d6,1.9);rim.position.set(-2,5,-6);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xe8ecff,.55);fill.position.set(-6,2.5,3);scene.add(fill);
  const bounce=new THREE.PointLight(0xffd7c4,6,6,2);bounce.position.set(0,.4,2.2);scene.add(bounce);

  // Shadow catcher and a soft pool of light on the floor.
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.ShadowMaterial({opacity:.42}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(6.5,6.5),new THREE.MeshBasicMaterial({map:glowTexture('rgba(255,214,226,.16)','rgba(255,214,226,0)'),transparent:true,depthWrite:false}));
  pool.rotation.x=-Math.PI/2;pool.position.y=.002;scene.add(pool);

  const bouquet=buildBouquet(flower,{seed,golden,wrap,event,note,mix,camera});scene.add(bouquet.group);
  const revealBloom=bloom;
  let bloomCurrent=intro?.05:bloom,bloomTarget=intro?.05:bloom;bouquet.setBloom(bloomCurrent);

  const nesa=createNesa(scene,controls,camera);
  if(look)nesa.setLook(look);
  let yalda=null;if(event==='yalda'){yalda=createYaldaProps();scene.add(yalda.group);}
  const extensions=[];

  // Weather, night sky, visitors on the flowers and Nesa's cat.
  const ambient=createAmbient(scene,camera,{lowPower});
  let spotsCache=null,spotsAt=-1;
  const critters=createCritters(scene,camera,{lowPower,
    getSpots:()=>{if(!spotsCache||performance.now()-spotsAt>3000){spotsCache=bouquet.spots();spotsAt=performance.now();}return spotsCache;},
    getNesa:()=>{const s=nesa.state();return{pos:s.pos,moving:s.moving,y:s.y,climbing:s.y>.05,lap:s.lap};}});
  extensions.push({name:'ambient',update:(dt,t)=>ambient.update(dt,t),tap:r=>ambient.hitMoon(r)?'moon':false});
  extensions.push({name:'critters',update:(dt,t)=>critters.update(dt,t),tap:r=>critters.tap(r)||false});

  // Every flower she brought to full bloom keeps growing around the scene; it glows with the bouquet at full moon.
  const garden=createGarden(scene,{plants:gardenPlants,lowPower});
  extensions.push({name:'garden',update:(dt,t)=>garden.update(dt,t)});
  {const glow=bouquet.setGlow;bouquet.setGlow=k=>{glow(k);garden.setGlow(k);};}

  // ── post effects: soft bloom always (when the device can), depth of field for close-ups ──
  let composer=null,bokeh=null,bloomPass=null,useComposer=true;
  function makeComposer(){
    const rt=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4});
    composer=new EffectComposer(renderer,rt);
    composer.addPass(new RenderPass(scene,camera));
    bokeh=new BokehPass(scene,camera,{focus:6,aperture:.03,maxblur:.012});
    bokeh.materialBokeh.fragmentShader=bokeh.materialBokeh.fragmentShader.replace('gl_FragColor.a = 1.0;','gl_FragColor.a = texture2D( tColor, vUv.xy ).a;');
    bokeh.enabled=false;composer.addPass(bokeh);
    bloomPass=new UnrealBloomPass(new THREE.Vector2(256,256),.32,.55,.86);bloomPass.enabled=!lowPower;composer.addPass(bloomPass);
    // The canvas is transparent over the CSS sky, so its colour is premultiplied: glow needs at least as much alpha as
    // brightness, otherwise browsers clip it and every halo gets a hard brown edge.
    const out=new OutputPass();out.material.fragmentShader=out.material.fragmentShader.replace(/\}\s*$/,'float gm=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));gl_FragColor.rgb*=mix(smoothstep(.12,.5,gm),1.,clamp(gl_FragColor.a,0.,1.));gl_FragColor.a=clamp(max(gl_FragColor.a,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))),0.,1.);}');
    composer.addPass(out);
  }
  makeComposer();

  let W=1,H=1;
  function frame(target,visH){controls.target.set(.3,1.62+visH*.06,0);}
  function resize(){const w=container.clientWidth,h=container.clientHeight;W=w;H=h;camera.aspect=w/h;
    // Pull back a little on narrow screens so the whole bouquet fits.
    const aspect=w/h,fov=32,tan=Math.tan(THREE.MathUtils.degToRad(fov/2));
    const visH=Math.max(3.6/.66,4.0/aspect);           // fit height (leaving room for the UI) and width
    const dist=visH/2/tan;camera.fov=fov;
    if(!macro){frame(null,visH);
      const dir=camera.position.clone().sub(controls.target).normalize();
      camera.position.copy(controls.target).addScaledVector(dir,dist);
      controls.minDistance=dist*.55;controls.maxDistance=dist*1.3;}
    home.dist=dist;home.visH=visH;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    composer&&composer.setSize(w,h);composer&&composer.setPixelRatio(DPR);}
  const home={dist:10,visH:5};
  let macro=null;
  window.addEventListener('resize',resize);resize();

  // Opening shot: the camera drifts down from above while the bouquet unfurls.
  let reveal=null;const restPos=new THREE.Vector3();
  function startReveal({cinematic=false}={}){
    restPos.copy(camera.position);const d=restPos.distanceTo(controls.target);
    reveal={t:0,dur:cinematic?6.5:3.4,from:controls.target.clone().add(cinematic?new THREE.Vector3(-d*.15,d*.05,d*.95):new THREE.Vector3(-d*.35,d*.75,d*.35)),cinematic};
    renderer.domElement.style.opacity='1';controls.enabled=false;controls.autoRotate=false;
    if(cinematic)renderer.toneMappingExposure=0;
  }
  if(intro){restPos.copy(camera.position);}

  // Light mood by time of day.
  let mood='day';
  function setTimeOfDay(h){
    mood=h>=6&&h<11?'morning':h>=16&&h<20?'golden':(h>=20||h<6)?'night':'day';
    const L={morning:[0xfff6ee,2.5,0xffd2e0,1.7,.6],day:[0xfff0e2,2.4,0xffc6d6,1.9,.55],golden:[0xffc994,2.5,0xff9fb8,2.1,.5],night:[0xd8dcff,1.7,0xff9fc8,2.3,.4]}[mood];
    key.color.setHex(L[0]);key.intensity=L[1];rim.color.setHex(L[2]);rim.intensity=L[3];scene.environmentIntensity=L[4];
    bounce.color.setHex(mood==='night'?0xffb27a:0xffd7c4);bounce.intensity=mood==='night'?9:6;
    if(event==='yalda'){bounce.color.setHex(0xff9a5a);hemi.color.setHex(0xffe0d0);}
    backUniforms.uBack.value=mood==='golden'?.95:mood==='morning'?.7:mood==='night'?.45:.55;
    // Morning dew; Nesa gets sleepy late in the evening and sleeps on her stool at night.
    bouquet.setWet(mood==='morning'?.9:0);
    bouquet.setSunDir(sunDirAt(h));bouquet.setNight(mood==='night'?1:0);
    nesa.setNight(h>=23||h<6?2:h>=21?1:0);
    ambient.setNight(mood==='night',moonPhase(new Date()));critters.setNight(mood==='night');
    return mood;
  }

  // ── touch: tap a flower, Nesa, the tag; hold a flower to look closely ──
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  const handlers={};const emit=(k,v)=>handlers[k]&&handlers[k](v);
  function rayAt(x,y){const r=renderer.domElement.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);return ray;}
  // One finger on the bouquet leans it, elsewhere it orbits. The orbit is only paused once a drag really starts,
  // so a second finger can still turn the gesture into a pinch.
  let press=null;
  const dropPress=()=>{if(!press)return null;clearTimeout(press.timer);const p=press;press=null;
    if(p.mode==='open')bouquet.pressEnd();
    if(p.mode==='drag'){bouquet.release();controls.enabled=true;}
    return p;};
  renderer.domElement.addEventListener('pointerdown',e=>{
    if(press){dropPress();return;}
    if(reveal||override||!e.isPrimary)return;
    press={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,t:performance.now(),moved:false,long:false,mode:null,id:e.pointerId,
      lean:!macro&&controls.enabled&&!nesa.busy&&bouquet.hit(rayAt(e.clientX,e.clientY).ray)};
    press.timer=setTimeout(()=>{if(press&&!press.moved){press.long=true;longPress(press.x,press.y);}},520);
  });
  renderer.domElement.addEventListener('pointermove',e=>{
    if(!press||e.pointerId!==press.id)return;
    if(!press.moved&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9){press.moved=true;clearTimeout(press.timer);
      if(press.lean&&!press.mode&&controls.enabled){press.mode='drag';controls.enabled=false;}}
    if(press.mode==='drag')bouquet.drag(e.clientX-press.lx,e.clientY-press.ly,camera);
    press.lx=e.clientX;press.ly=e.clientY;
  });
  renderer.domElement.addEventListener('pointerup',e=>{if(!press||e.pointerId!==press.id)return;
    const p=dropPress();if(!p.moved&&!p.long&&performance.now()-p.t<450)tap(p.x,p.y);});
  renderer.domElement.addEventListener('pointercancel',dropPress);

  function tap(x,y){
    const r=rayAt(x,y);
    for(const ext of extensions){const k=ext.tap&&ext.tap(r);if(k){emit(k,ext.name);return;}}
    const dN=nesa.hit(r.ray);
    const tagHit=r.intersectObject(bouquet.tag,true)[0];
    const fl=bouquet.pick(r.ray);
    const dF=fl?r.ray.origin.distanceTo(fl.world):Infinity;
    if(tagHit&&(!fl||tagHit.distance<dF)&&(dN==null||tagHit.distance<dN)){emit('tag');return;}
    if(dN!=null&&dN<dF){const k=nesa.tap();emit('nesa',k);return;}
    if(fl){bouquet.system.wiggle(fl.head,.9);dropPetal(fl.head);pollenBurst(fl.world);emit('flower',fl);return;}
    if(macro)exitMacro();
  }
  function longPress(x,y){
    const r=rayAt(x,y);
    const bowHit=bouquet.group.getObjectByName('note-tag')&&r.intersectObject(bouquet.group,true).find(h=>h.object.material&&h.object.material.anisotropy>0);
    if(bowHit){emit('bow');return;}
    if(!macro&&press&&bouquet.pressStart(r.ray)){press.mode='open';emit('opening',true);return;} // a bud opens under the finger
    const fl=bouquet.pick(r.ray);
    if(fl&&!macro&&!nesa.busy)enterMacro(fl);
  }

  // Close-up of one flower with a shallow depth of field.
  let camTween=null;
  function tweenCamera(toPos,toTarget,dur=1.1,done){camTween={t:0,dur,fromP:camera.position.clone(),fromT:controls.target.clone(),toP:toPos,toT:toTarget,done};}
  /** Swing around the bouquet to azimuth `az` (0 = front), keeping distance and height. */
  function orbitTo(az,dur=1.5){const T=controls.target,o=camera.position.clone().sub(T);const r=Math.hypot(o.x,o.z),a0=Math.atan2(o.x,o.z);
    let d=((az-a0+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;if(Math.abs(d)<.05)return;
    camTween={t:0,dur,orbit:{a0,d,r,y:o.y},fromT:T.clone(),toT:T.clone()};}
  function enterMacro(fl){
    const dirFromTarget=camera.position.clone().sub(fl.world).normalize().lerp(fl.worldUp,.35).normalize();
    macro={prevP:camera.position.clone(),prevT:controls.target.clone(),head:fl.head};
    controls.autoRotate=false;controls.minDistance=1.1;controls.maxDistance=4.2;
    const dist=Math.max(2.3,fl.radius*7)*Math.max(1,.75/camera.aspect*.6);
    tweenCamera(fl.world.clone().addScaledVector(dirFromTarget,dist),fl.world.clone(),1.2);
    if(bokeh){bokeh.enabled=true;}
    emit('macro',true);
  }
  function exitMacro(){
    if(!macro)return;const m=macro;macro=null;
    tweenCamera(m.prevP,m.prevT,1.0,()=>{controls.minDistance=home.dist*.55;controls.maxDistance=home.dist*1.3;controls.autoRotate=true;});
    if(bokeh)bokeh.enabled=false;
    emit('macro',false);
  }

  // A petal comes loose and flutters down; a puff of pollen sparkles.
  const falling=[];
  function dropPetal(head){
    if(falling.length>14)return;
    const s=bouquet.system.samplePetal(head);if(!s)return;
    const mat=s.material.clone();mat.onBeforeCompile=()=>{};mat.customProgramCacheKey=()=>'plain-petal';
    const g=new THREE.InstancedMesh(s.geometry,mat,1);g.setMatrixAt(0,new THREE.Matrix4());g.setColorAt(0,s.color);g.castShadow=true;
    bouquet.flowers.updateWorldMatrix(true,false);
    const m=s.matrix.clone().premultiply(bouquet.flowers.matrixWorld);
    const obj=new THREE.Group();m.decompose(obj.position,obj.quaternion,obj.scale);obj.add(g);scene.add(obj);
    falling.push({obj,mat,v:new THREE.Vector3((Math.random()-.5)*.3,.1,(Math.random()-.5)*.3),spin:new THREE.Vector3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1),t:0,ph:Math.random()*6});
  }
  const pollenTex=glowTexture('rgba(255,240,170,1)','rgba(255,220,120,0)');
  const pollen=[];
  function pollenBurst(at){
    const n=26,geo=new THREE.BufferGeometry(),p=new Float32Array(n*3),vel=[];
    for(let i=0;i<n;i++){p[i*3]=at.x;p[i*3+1]=at.y;p[i*3+2]=at.z;vel.push(new THREE.Vector3(Math.random()-.5,Math.random()*.9+.2,Math.random()-.5).multiplyScalar(.9));}
    geo.setAttribute('position',new THREE.BufferAttribute(p,3));
    const pts=new THREE.Points(geo,new THREE.PointsMaterial({map:pollenTex,size:.07,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xfff0b0}));
    scene.add(pts);pollen.push({pts,vel,t:0});
  }

  // ── phone tilt: gentle parallax, and pouring when Nesa is ready ──
  const tilt={x:0,y:0,tx:0,ty:0};
  function setTilt(beta,gamma){bouquet.setTilt(beta,gamma);tilt.tx=THREE.MathUtils.clamp((gamma||0)/30,-1,1);tilt.ty=THREE.MathUtils.clamp(((beta||45)-45)/30,-1,1);}

  let override=null;          // another scene (the finale) can take over the canvas
  let droop=0;
  const clock=new THREE.Clock();
  const perf={n:0,acc:0,checked:false};
  const tmpV=new THREE.Vector3(),savedPos=new THREE.Vector3();

  renderer.setAnimationLoop(()=>{
    const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
    if(override){const o=override;o.update(dt,t);if(override===o)renderer.render(o.scene,o.camera);return;} // update may close the override
    swayUniforms.uTime.value=t;
    if(reveal){reveal.t+=dt/reveal.dur;const k=1-Math.pow(1-Math.min(1,reveal.t),3);
      camera.position.lerpVectors(reveal.from,restPos,k);camera.lookAt(controls.target);
      if(reveal.cinematic)renderer.toneMappingExposure=1.08*Math.min(1,reveal.t*1.6);
      if(reveal.t>.25)bloomTarget=revealBloom;
      if(reveal.t>=1){reveal=null;renderer.toneMappingExposure=1.08;controls.enabled=true;controls.autoRotate=true;}}
    else if(camTween){camTween.t+=dt/camTween.dur;const k=1-Math.pow(1-Math.min(1,camTween.t),3);
      if(camTween.orbit){const O=camTween.orbit,a=O.a0+O.d*(camTween.t<1?(Math.min(1,camTween.t)<.5?4*Math.pow(camTween.t,3):1-Math.pow(-2*camTween.t+2,3)/2):1);camera.position.set(controls.target.x+Math.sin(a)*O.r,controls.target.y+O.y,controls.target.z+Math.cos(a)*O.r);}
      else camera.position.lerpVectors(camTween.fromP,camTween.toP,k);controls.target.lerpVectors(camTween.fromT,camTween.toT,k);camera.lookAt(controls.target);
      if(camTween.t>=1){const d=camTween.done;camTween=null;d&&d();}}
    else controls.update(dt);
    nesa.update(dt,performance.now());
    if(Math.abs(bloomTarget-bloomCurrent)>.0015){bloomCurrent+=(bloomTarget-bloomCurrent)*(1-Math.exp(-dt*1.6));bouquet.setBloom(bloomCurrent);}
    bouquet.tick(dt);
    if(yalda)yalda.update(t);
    for(const ext of extensions)ext.update&&ext.update(dt,t);

    for(let i=falling.length-1;i>=0;i--){const f=falling[i];f.t+=dt;
      if(f.obj.position.y>.02){f.v.y=Math.max(f.v.y-1.2*dt,-.42);f.obj.position.addScaledVector(f.v,dt);f.obj.position.x+=Math.sin(f.t*3+f.ph)*.25*dt;f.obj.rotation.x+=f.spin.x*dt*1.5;f.obj.rotation.z+=f.spin.z*dt*1.5;}
      else if(f.t>9){f.mat.transparent=true;f.mat.opacity=Math.max(0,f.mat.opacity-dt*.5);if(f.mat.opacity<=0){scene.remove(f.obj);f.mat.dispose();falling.splice(i,1);}}}
    for(let i=pollen.length-1;i>=0;i--){const P=pollen[i];P.t+=dt;const a=P.pts.geometry.attributes.position;
      P.vel.forEach((v,k)=>{v.y-=.6*dt;v.multiplyScalar(1-dt*1.5);a.setXYZ(k,a.getX(k)+v.x*dt,a.getY(k)+v.y*dt,a.getZ(k)+v.z*dt);});a.needsUpdate=true;
      P.pts.material.opacity=Math.max(0,1-P.t/1.4);if(P.t>1.4){scene.remove(P.pts);P.pts.geometry.dispose();P.pts.material.dispose();pollen.splice(i,1);}}

    // Light through the petals: direction of the rim light as seen from the camera.
    camera.updateMatrixWorld();
    backUniforms.uBackDir.value.copy(rim.position).sub(controls.target).normalize().transformDirection(camera.matrixWorldInverse);
    backUniforms.uBackColor.value.copy(rim.color).multiplyScalar(.9);

    // Parallax from the phone's tilt (applied only for this frame's render).
    tilt.x+=(tilt.tx-tilt.x)*.08;tilt.y+=(tilt.ty-tilt.y)*.08;
    const par=!reveal&&!camTween&&!macro&&(Math.abs(tilt.x)+Math.abs(tilt.y)>.01);
    if(par){savedPos.copy(camera.position);tmpV.set(tilt.x*.35,-tilt.y*.22,0).applyQuaternion(camera.quaternion);camera.position.add(tmpV);camera.lookAt(controls.target);}
    if(bokeh&&bokeh.enabled){bokeh.uniforms.focus.value=camera.position.distanceTo(controls.target);}
    composer.render(dt);   // always: the output pass keeps glows clean over the transparent canvas
    if(par){camera.position.copy(savedPos);camera.lookAt(controls.target);}
    for(const ext of extensions)ext.after&&ext.after(dt,t);

    // If the phone struggles, drop the bloom pass.
    if(!perf.checked&&!reveal){perf.n++;perf.acc+=dt;if(perf.n===150){perf.checked=true;if(perf.acc/perf.n>1/38){if(bloomPass&&bloomPass.enabled){bloomPass.enabled=false;perf.checked=false;perf.n=perf.acc=0;}   // still slow? next round lowers the resolution
        else{renderer.setPixelRatio(Math.min(DPR,1.25));composer.setPixelRatio(Math.min(DPR,1.25));}}}}
  });

  /** Renders `sc` with `cam` at w×h (CSS px = device px) and returns a canvas; restores the stage. */
  function renderOffscreen(sc,cam,w,h,{toneExposure=null}={}){
    const prevPR=renderer.getPixelRatio(),prevExp=renderer.toneMappingExposure;
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);if(toneExposure!=null)renderer.toneMappingExposure=toneExposure;
    renderer.render(sc,cam);
    const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(renderer.domElement,0,0,w,h);
    renderer.setPixelRatio(prevPR);renderer.toneMappingExposure=prevExp;renderer.setSize(W,H,false);
    return c;
  }

  return{
    /** The watering ritual. `interactive`: Nesa waits on the top step for a hold/tilt to pour. */
    water(bloomTo,final,{interactive=false,onReady,onProgress}={}){
      if(macro)exitMacro();
      // Swing round so Nesa, the stool and the bouquet are all in view.
      setTimeout(()=>{if(!macro&&!reveal)orbitTo(.18,1.6);},macro?1050:0);
      const from=bloomTarget;
      return nesa.start({final,interactive,onReady,
        onProgress:(f,level)=>{bloomTarget=from+(bloomTo-from)*f;onProgress&&onProgress(f,level);},
        onPour:()=>{bouquet.splash();bouquet.setDroop(0);droop=0;}}).then(()=>{bloomTarget=bloomTo;});
    },
    setPour(v){nesa.setPour(v);},
    get pourPhase(){return nesa.phase;},
    setBloom(v){bloomTarget=v;},
    setDroop(v){droop=v;bouquet.setDroop(v);},
    setWrap(id,animate=false){bouquet.setWrap(id,{animate});},
    get wrap(){return bouquet.wrap;},
    setOutfit(o){nesa.setOutfit(o);},
    /** Live weather {rain,snow,cloud,wind,storm}: drives the sky, the visitors and Nesa's umbrella. */
    setWeather(w){ambient.setWeather(w);const wet=(w.rain||0)>.05||(w.snow||0)>.05;critters.setEnabled({butterfly:!wet,bee:!wet});},
    ambient,critters,
    setLook(l){nesa.setLook(l);},
    setTilt,
    on(k,fn){handlers[k]=fn;},
    exitMacro,get inMacro(){return!!macro;},
    /** Close-up of the i-th flower head (admin panel). */
    macroAt(i=0){const sys=bouquet.system;const h=sys.heads[sys.flowers[i%sys.flowers.length]];bouquet.flowers.updateWorldMatrix(true,false);
      const w=h.position.clone().applyMatrix4(bouquet.flowers.matrixWorld);const fl=bouquet.pick(new THREE.Ray(camera.position.clone(),w.sub(camera.position).normalize()));if(fl&&!macro)enterMacro(fl);},get fx(){return{composer,bokeh,bloomPass,useComposer};},
    addExtension(ext){extensions.push(ext);return ext;},
    removeExtension(ext){const i=extensions.indexOf(ext);if(i>=0)extensions.splice(i,1);},
    garden,
    nesa,bouquet,
    renderer,scene,camera,controls,setTimeOfDay,lowPower,
    reveal(opts){startReveal(opts);},
    /** Swing the camera round to azimuth `az` (0 = front). */
    orbitTo(az,dur=1.5){if(!macro&&!reveal&&!override)orbitTo(az,dur);},
    /** A still of the current view as a PNG data URL. */
    snapshot(){renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');},
    /** Phone wallpaper: the bouquet low in a tall frame (the clock sits on top). Returns a canvas. */
    wallpaper(w=1179,h=2556){
      const cam=camera.clone();cam.aspect=w/h;
      const fov=32,tan=Math.tan(THREE.MathUtils.degToRad(fov/2));const visW=3.7,visH=visW/cam.aspect;const dist=visH/2/tan;
      const tgt=new THREE.Vector3(.3,1.55+visH*.17,0);const dir=camera.position.clone().sub(controls.target).normalize();dir.y=Math.max(dir.y,.12);dir.normalize();
      cam.position.copy(tgt).addScaledVector(dir,dist);cam.lookAt(tgt);cam.updateProjectionMatrix();
      return renderOffscreen(scene,cam,w,h);
    },
    renderOffscreen,
    /** Hand the canvas to another scene (or null to come back). */
    setOverride(o){override=o;if(!o){clock.getDelta();}},
    get size(){return{w:W,h:H};},
  };
}
