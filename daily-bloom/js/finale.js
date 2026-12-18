// The end of a 30-day cycle: all thirty flowers stand together in a small meadow
// and the camera drifts past them like closing credits.
import * as THREE from 'three';
import {buildSingle} from './bouquet.js';
import {swayUniforms,backUniforms,glowTexture} from './geometry.js';

export function createFinale(stage,flowers,{duration=34}={}){
  const scene=new THREE.Scene();scene.environment=stage.scene.environment;scene.environmentIntensity=.6;
  scene.fog=new THREE.Fog(0x2a1830,9,26);
  scene.add(new THREE.HemisphereLight(0xffe8f0,0x3a2a33,.9));
  const sun=new THREE.DirectionalLight(0xffd2a8,2.6);sun.position.set(-6,5,-8);scene.add(sun);
  const key=new THREE.DirectionalLight(0xfff0e2,1.4);key.position.set(4,8,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:40});scene.add(key);

  // Ground: a soft round meadow with grass blades.
  const ground=new THREE.Mesh(new THREE.CircleGeometry(30,64),new THREE.MeshStandardMaterial({color:0x3f5a35,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute([-.02,0,0,.02,0,0,0,.32,0],3));blade.computeVertexNormals();
  const GN=stage.lowPower?2500:6000;
  const grass=new THREE.InstancedMesh(blade,new THREE.MeshStandardMaterial({color:0x6f9a50,roughness:.8,side:THREE.DoubleSide}),GN);
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sv=new THREE.Vector3(),P=new THREE.Vector3(),E=new THREE.Euler();const col=new THREE.Color();
  for(let i=0;i<GN;i++){const r=Math.sqrt(Math.random())*16,a=Math.random()*Math.PI*2;P.set(Math.cos(a)*r,0,Math.sin(a)*r-4);
    Q.setFromEuler(E.set((Math.random()-.5)*.5,Math.random()*Math.PI,(Math.random()-.5)*.5));Sv.setScalar(.6+Math.random()*1.1);M.compose(P,Q,Sv);grass.setMatrixAt(i,M);
    grass.setColorAt(i,col.setHSL(.26+Math.random()*.06,.4,.3+Math.random()*.2));}
  scene.add(grass);

  // Thirty flowers along a gentle S-shaped path.
  const path=[];const holders=[];
  flowers.forEach((f,i)=>{
    const t=i/(flowers.length-1),z=-t*22,x=Math.sin(t*Math.PI*2.2)*2.2+(i%2?1:-1)*.9;
    const one=buildSingle(f,{scale:1.05,seed:i+3,open:1});
    const h=new THREE.Group();h.position.set(x,0,z);scene.add(h);
    const stemH=1.2+((i*7)%5)*.12;
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.026,stemH,6).translate(0,stemH/2,0),new THREE.MeshStandardMaterial({color:0x56763f,roughness:.7}));stem.castShadow=true;h.add(stem);
    one.group.position.y=stemH;one.group.rotation.x=-.25;h.add(one.group);
    const leaf=new THREE.Mesh(new THREE.SphereGeometry(.14,10,6),new THREE.MeshStandardMaterial({color:0x4c7c40,roughness:.6}));leaf.scale.set(.5,.08,1.4);leaf.position.set(.06,stemH*.45,0);leaf.rotation.set(.5,0,.6);h.add(leaf);
    holders.push({h,ph:Math.random()*6,stemH,name:f.fa});path.push(new THREE.Vector3(x,stemH,z));
  });
  // Floating petals in the light.
  const PN=220,pg=new THREE.BufferGeometry(),pp=new Float32Array(PN*3);
  for(let i=0;i<PN;i++){pp[i*3]=(Math.random()-.5)*14;pp[i*3+1]=Math.random()*5;pp[i*3+2]=-Math.random()*26+3;}
  pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const motes=new THREE.Points(pg,new THREE.PointsMaterial({map:glowTexture('rgba(255,230,240,1)','rgba(255,200,220,0)'),size:.12,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(motes);

  const camera=new THREE.PerspectiveCamera(42,1,.1,80);
  const camCurve=new THREE.CatmullRomCurve3(path.filter((_,i)=>i%3===0).map((p,i)=>new THREE.Vector3(p.x+(i%2?3.2:-3.2),p.y+1.3,p.z+4.5)));
  const lookCurve=new THREE.CatmullRomCurve3(path.filter((_,i)=>i%3===0));
  let T=0,ended=false,onEnd=null,onFlower=null,lastIdx=-1;
  function update(dt,t){
    const {w,h}=stage.size;camera.aspect=w/h;camera.updateProjectionMatrix();
    swayUniforms.uTime.value=t;T+=dt;const k=Math.min(1,T/duration),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    camCurve.getPoint(e,camera.position);const L=lookCurve.getPoint(Math.min(1,e+.04));camera.lookAt(L);
    camera.updateMatrixWorld();backUniforms.uBackDir.value.copy(sun.position).normalize().transformDirection(camera.matrixWorldInverse);
    holders.forEach(H=>{H.h.rotation.z=Math.sin(t*1.1+H.ph)*.04;H.h.rotation.x=Math.cos(t*.9+H.ph)*.03;});
    const a=pg.attributes.position;for(let i=0;i<PN;i++){a.setY(i,(a.getY(i)+dt*.12)%5);a.setX(i,a.getX(i)+Math.sin(t+i)*.002);}a.needsUpdate=true;
    // Which flower are we passing?
    let best=0,bd=1e9;holders.forEach((H,i)=>{const d=H.h.position.distanceToSquared(L);if(d<bd){bd=d;best=i;}});
    if(best!==lastIdx){lastIdx=best;onFlower&&onFlower(best,holders[best].name);}
    if(k>=1&&!ended){ended=true;onEnd&&onEnd();}
  }
  return{scene,camera,update,
    start(cb){onEnd=cb.onEnd;onFlower=cb.onFlower;T=0;ended=false;stage.renderer.shadowMap.needsUpdate=true;stage.setOverride({scene,camera,update});},
    stop(){stage.setOverride(null);scene.traverse(o=>{if(o.isMesh||o.isPoints){o.geometry.dispose();}});},
  };
}
