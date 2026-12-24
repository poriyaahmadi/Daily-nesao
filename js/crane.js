// A folded-paper (origami) crane that flies in from off-screen, lands next to the bouquet
// and unfolds into a sheet of paper. Used by the live link for surprise drops from the giver.
//   flyCrane(stage,{onLand,color}) -> Promise (resolves after onLand)
import * as THREE from 'three';
import {paperTextures,glowTexture} from './geometry.js';

// ─── Tunables ───
const CFG={
  scale:.62,          // crane size in scene units (body ≈ 1 unit long before scaling)
  flight:4.8,         // seconds in the air
  settle:.9,          // seconds standing after landing
  unfold:1.5,         // seconds of the unfold into a sheet
  colors:['#f6c9d8','#f3dfc8','#d9cdf3','#cde6e0'], // paper colors, one per drop (cycled)
};

// ─── Geometry: built once, shared by every crane ───
let shared=null;
function tri(out,...pts){for(const p of pts)out.push(p[0],p[1],p[2]);}
function geo(arr){
  const g=new THREE.BufferGeometry();const pos=new Float32Array(arr);
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const uv=new Float32Array(pos.length/3*2);for(let i=0,j=0;i<pos.length;i+=3,j+=2){uv[j]=pos[i]+.5+pos[i+1]*.4;uv[j+1]=pos[i+2]+.5;}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
function buildShared(){
  // Body (a faceted diamond), neck with a folded head, tail. Forward is +z, up is +y.
  const b=[];
  const F=[0,0,.26],B=[0,0,-.26],T=[0,.13,0],K=[0,-.15,0],L=[-.075,0,0],R=[.075,0,0];
  tri(b,F,T,L);tri(b,F,L,K);tri(b,F,R,T);tri(b,F,K,R);tri(b,B,L,T);tri(b,B,K,L);tri(b,B,T,R);tri(b,B,R,K);
  // neck: a thin three-sided blade up and forward
  const nA=[-.022,-.05,.16],nB=[.022,-.05,.16],nC=[0,.04,.22],N=[0,.36,.47];
  tri(b,nA,nC,N);tri(b,nB,N,nC);tri(b,nA,N,nB);
  // head: the classic inside-reverse fold, a small beak bent down
  const h1=[-.014,.36,.47],h2=[.014,.36,.47],h3=[0,.325,.455],H=[0,.3,.585];
  tri(b,h1,H,h3);tri(b,h2,h3,H);tri(b,h1,h2,H);
  // tail
  const tA=[-.022,-.05,-.16],tB=[.022,-.05,-.16],tC=[0,.04,-.22],TT=[0,.33,-.52];
  tri(b,tA,TT,tC);tri(b,tB,tC,TT);tri(b,tA,tB,TT);
  // Wing (right side; the left one is mirrored). Pivot at the root; a valley crease runs root → tip.
  const w=[];
  const Rf=[0,0,.14],Rb=[0,0,-.14],Rm=[.02,.035,0],M=[.3,.05,-.02],W=[.6,.01,-.1];
  tri(w,Rf,Rm,M);tri(w,Rm,Rb,M);tri(w,Rf,M,W);tri(w,M,Rb,W);
  const tex=paperTextures();tex.map.repeat.set(1.5,1.5);tex.bump.repeat.set(1.5,1.5);
  const sheet=new THREE.PlaneGeometry(1,1,6,6);
  // a sheet that still remembers its creases: a soft diagonal ridge
  {const p=sheet.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,(Math.abs(x+y)<.18?.025:0)+(Math.abs(x-y)<.18?-.02:0));}sheet.computeVertexNormals();}
  shared={body:geo(b),wing:geo(w),sheet,tex,glow:glowTexture('rgba(30,18,32,.42)','rgba(30,18,32,0)')};
  return shared;
}

// ─── One extension per stage drives every crane in flight ───
const drivers=new WeakMap();
function driverFor(stage){
  let d=drivers.get(stage);if(d)return d;
  d={list:[]};
  stage.addExtension({name:'crane',update(dt){if(!d.list.length)return;for(let i=d.list.length-1;i>=0;i--){if(d.list[i].step(Math.min(dt,.05)))d.list.splice(i,1);}}});
  drivers.set(stage,d);return d;
}

let colorIx=0;
const _v=new THREE.Vector3(),_t=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_m=new THREE.Matrix4(),_up=new THREE.Vector3(0,1,0);
const ease=x=>1-Math.pow(1-x,3),smooth=x=>x*x*(3-2*x),clamp01=x=>Math.max(0,Math.min(1,x));

/**
 * Flies one paper crane in, lands it near the bouquet, unfolds it, then calls onLand().
 * Works without a stage too (onLand is called right away).
 */
export function flyCrane(stage,{onLand,color}={}){
  if(!stage||!stage.scene||!stage.camera)return Promise.resolve().then(()=>onLand&&onLand());
  const S=shared||buildShared();
  const tint=new THREE.Color(color||CFG.colors[colorIx++%CFG.colors.length]);
  const mat=new THREE.MeshStandardMaterial({color:tint,map:S.tex.map,bumpMap:S.tex.bump,bumpScale:.6,roughness:.86,metalness:0,side:THREE.DoubleSide,flatShading:true});
  const wingMat=mat.clone();wingMat.color.copy(tint).offsetHSL(0,-.04,.05);

  const root=new THREE.Group();root.name='paper-crane';
  const bird=new THREE.Group();root.add(bird);bird.scale.setScalar(CFG.scale);
  const body=new THREE.Mesh(S.body,mat);bird.add(body);
  const wR=new THREE.Group(),wL=new THREE.Group();wR.position.set(.03,.06,0);wL.position.set(-.03,.06,0);
  const meshR=new THREE.Mesh(S.wing,wingMat),meshL=new THREE.Mesh(S.wing,wingMat);meshL.scale.x=-1;
  wR.add(meshR);wL.add(meshL);bird.add(wR,wL);
  const cast=!stage.lowPower;for(const m of [body,meshR,meshL])m.castShadow=cast;
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:S.glow,transparent:true,depthWrite:false,opacity:0}));
  blob.rotation.x=-Math.PI/2;blob.position.y=.004;
  const sheetMat=new THREE.MeshStandardMaterial({color:'#fbf4f7',map:S.tex.map,roughness:.9,side:THREE.DoubleSide,transparent:true,opacity:0});
  const sheet=new THREE.Mesh(S.sheet,sheetMat);sheet.visible=false;
  stage.scene.add(root,blob,sheet);

  // Path in world space, relative to where the camera looks from right now (the user may have orbited).
  const cam=stage.camera;
  const toCam=_v.copy(cam.position).setY(0);if(toCam.lengthSq()<1e-4)toCam.set(0,0,1);toCam.normalize();
  const fwd=toCam.clone(),right=new THREE.Vector3().crossVectors(_up,fwd).normalize(); // right on screen
  const P=(r,u,f)=>new THREE.Vector3().addScaledVector(right,r).addScaledVector(_up,u).addScaledVector(fwd,f);
  const land=P(-.85,0,1.05);
  const curve=new THREE.CatmullRomCurve3([P(-6,4,1.4),P(-2.6,2.9,2.2),P(.6,2.5,2.4),P(.9,1.5,1.7),P(-.4,.7,1.5),land.clone().add(_t.set(0,.04,0))],false,'centripetal',.5);

  return new Promise(resolve=>{
    let t=0,phase='fly',landed=0,done=false;
    const landYaw=Math.atan2(fwd.x,fwd.z)-.9; // stands three-quarter to the camera
    const step=dt=>{
      if(done)return true;
      t+=dt;
      if(phase==='fly'){
        const k=clamp01(t/CFG.flight),u=Math.min(1,ease(k)*.55+smooth(k)*.45);
        curve.getPointAt(Math.min(u,1),root.position);
        curve.getTangentAt(Math.min(u+.002,1),_t);
        _v.copy(root.position).add(_t);root.lookAt(_v);
        // bank into the turns, flap fast in flight, flare before touching down
        const bank=Math.sin(t*1.3)*.25*(1-k);root.rotateZ(bank);
        const flare=smooth(clamp01((k-.8)/.2));
        const flap=Math.sin(t*(13-6*k))*(.75*(1-flare))+(-.1+1.1*flare);
        wR.rotation.z=flap;wL.rotation.z=-flap;
        blob.material.opacity=.55*smooth(clamp01(1-root.position.y/1.6));blob.position.x=root.position.x;blob.position.z=root.position.z;
        if(k>=1){phase='land';landed=t;root.position.copy(land);}
      }else if(phase==='land'){
        const k=clamp01((t-landed)/CFG.settle);
        // level out and turn to face the bouquet, wings fold up over the back
        _e.set(0,landYaw,0);_q.setFromEuler(_e);root.quaternion.slerp(_q,1-Math.pow(.001,dt));
        root.position.y=land.y+Math.abs(Math.sin(k*Math.PI))*.05*(1-k);
        const fold=1.1-.25*Math.sin(k*Math.PI*2)*(1-k);wR.rotation.z=fold;wL.rotation.z=-fold;
        if(k>=1){phase='unfold';landed=t;mat.transparent=wingMat.transparent=true;sheet.visible=true;sheet.position.copy(root.position);}
      }else{
        const k=clamp01((t-landed)/CFG.unfold),a=smooth(clamp01(k/.45)),b=smooth(clamp01((k-.3)/.7));
        // the crane opens its wings flat, flattens and fades…
        wR.rotation.z=1.1*(1-a);wL.rotation.z=-wR.rotation.z;
        bird.scale.set(CFG.scale*(1+.4*a),CFG.scale*(1-.85*a),CFG.scale*(1+.2*a));
        mat.opacity=wingMat.opacity=1-a;blob.material.opacity=.5*(1-b);
        // …while a paper sheet unfolds out of it, rises and turns to the camera
        sheet.position.set(root.position.x,land.y+.08+b*.75,root.position.z);
        _m.lookAt(cam.position,sheet.position,_up);_q.setFromRotationMatrix(_m);
        _e.set(-Math.PI/2*(1-b),0,0);sheet.quaternion.setFromEuler(_e).premultiply(_q);
        sheet.scale.set(.15+.55*smooth(a),.15+.6*b,1);
        sheetMat.opacity=Math.min(1,a*2)*(1-smooth(clamp01((k-.82)/.18)));
        if(k>=1){
          done=true;
          stage.scene.remove(root,blob,sheet);
          mat.dispose();wingMat.dispose();sheetMat.dispose();blob.geometry.dispose();blob.material.dispose();
          try{onLand&&onLand();}finally{resolve();}
          return true;
        }
      }
      return false;
    };
    driverFor(stage).list.push({step});
  });
}
