// Renderer, camera, light rig and the render loop.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildBouquet} from './bouquet.js';
import {createNesa} from './character.js';
import {swayUniforms,glowTexture} from './geometry.js';

export function createStage(container,flower,{seed=1,bloom=0,intro=false}={}){
  const lowPower=(navigator.hardwareConcurrency||4)<=4&&/iPhone|Android/.test(navigator.userAgent);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.domElement.style.opacity=intro?'0':'1';renderer.domElement.style.transition='opacity 1.2s';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lowPower?1.6:2));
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

  // Warm key, cool-pink rim from behind (gives petals a backlit glow), soft sky fill.
  scene.add(new THREE.HemisphereLight(0xfff4ee,0x3a2a33,.75));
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

  const bouquet=buildBouquet(flower,{seed});scene.add(bouquet.group);
  const revealBloom=bloom;
  let bloomCurrent=intro?.05:bloom,bloomTarget=intro?.05:bloom;bouquet.setBloom(bloomCurrent);

  const nesa=createNesa(scene,controls,camera);

  function resize(){const w=container.clientWidth,h=container.clientHeight;camera.aspect=w/h;
    // Pull back a little on narrow screens so the whole bouquet fits.
    const aspect=w/h,fov=32,tan=Math.tan(THREE.MathUtils.degToRad(fov/2));
    const visH=Math.max(3.6/.66,4.0/aspect);           // fit height (leaving room for the UI) and width
    const dist=visH/2/tan;camera.fov=fov;
    controls.target.set(.3,1.62+visH*.06,0);
    const dir=camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(dir,dist);
    controls.minDistance=dist*.55;controls.maxDistance=dist*1.3;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  window.addEventListener('resize',resize);resize();

  // Opening shot: the camera drifts down from above while the bouquet unfurls.
  let reveal=null;const restPos=new THREE.Vector3();
  function startReveal(){
    restPos.copy(camera.position);const d=restPos.distanceTo(controls.target);
    reveal={t:0,from:controls.target.clone().add(new THREE.Vector3(-d*.35,d*.75,d*.35))};
    renderer.domElement.style.opacity='1';controls.enabled=false;controls.autoRotate=false;
  }
  if(intro){restPos.copy(camera.position);}

  // Light mood by time of day.
  function setTimeOfDay(h){
    const mood=h>=6&&h<11?'morning':h>=16&&h<20?'golden':(h>=20||h<6)?'night':'day';
    const L={morning:[0xfff6ee,2.5,0xffd2e0,1.7,.6],day:[0xfff0e2,2.4,0xffc6d6,1.9,.55],golden:[0xffc994,2.5,0xff9fb8,2.1,.5],night:[0xd8dcff,1.7,0xff9fc8,2.3,.4]}[mood];
    key.color.setHex(L[0]);key.intensity=L[1];rim.color.setHex(L[2]);rim.intensity=L[3];scene.environmentIntensity=L[4];
    bounce.color.setHex(mood==='night'?0xffb27a:0xffd7c4);bounce.intensity=mood==='night'?9:6;
    return mood;
  }

  const clock=new THREE.Clock();
  renderer.setAnimationLoop(()=>{
    const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
    swayUniforms.uTime.value=t;
    if(reveal){reveal.t+=dt/3.4;const k=1-Math.pow(1-Math.min(1,reveal.t),3);
      camera.position.lerpVectors(reveal.from,restPos,k);camera.lookAt(controls.target);
      if(reveal.t>.25)bloomTarget=revealBloom;
      if(reveal.t>=1){reveal=null;controls.enabled=true;controls.autoRotate=true;}}
    else controls.update(dt);
    nesa.update(dt,performance.now());
    if(Math.abs(bloomTarget-bloomCurrent)>.0015){bloomCurrent+=(bloomTarget-bloomCurrent)*(1-Math.exp(-dt*1.6));bouquet.setBloom(bloomCurrent);}
    renderer.render(scene,camera);
  });

  return{
    /** Runs the watering ritual; the bouquet opens to `bloom` as the water lands. */
    water(bloom,final){return nesa.start({final,onPour:()=>{bloomTarget=bloom;}});},
    setBloom(v){bloomTarget=v;},
    renderer,scene,camera,controls,setTimeOfDay,
    timing:{pourStart:3.6,pourEnd:5.7,total:9.3},
    reveal(){startReveal();},
    /** A still of the current view as a PNG data URL. */
    snapshot(){renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');},
  };
}
