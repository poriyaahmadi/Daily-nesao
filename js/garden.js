// The growing garden: every fully bloomed day leaves a seed that becomes a small plant on the floor,
// in an arc behind and around the bouquet and Nesa. All settled plants are baked into three merged
// meshes (petals, leaves, stems) so 30 plants cost 3 draw calls; a new plant animates live, then is baked in.
import * as THREE from 'three';
import {FlowerSystem} from './flowers.js';
import {speciesFor} from './species.js';
import {petalGeometry,tint,seeded,addSway,makeGlowUniforms,geoLOD,veinTexture,leafTexture} from './geometry.js';
import {drawnSpecies,drawnCfg} from './drawflower.js';

const TAU=Math.PI*2,UP=new THREE.Vector3(0,1,0);
const PETAL_MATS=new Set(['petal','velvet','wax','matte','gold']);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const backOut=t=>{const c=1.9;t-=1;return 1+(c+1)*t*t*t+c*t*t;};

// Small plants need less detail: low-poly florets/anthers, half the disc florets.
const LOW={
  floret:()=>tint(new THREE.IcosahedronGeometry(1,0),'#ffffff'),
  ball:()=>tint(new THREE.IcosahedronGeometry(1,0),'#ffffff'),
  fil:()=>tint(new THREE.CylinderGeometry(.0035,.005,1,3).translate(0,.5,0),'#ffffff'),
  gyp:()=>tint(new THREE.IcosahedronGeometry(1,0),'#ffffff'),
};
class GardenSystem extends FlowerSystem{
  geo(key,make){return super.geo(key,LOW[key]||make);}
  part(geoKey,matKey,spec){
    // Stamens (filament + anther), spike florets: keep one in three / one in two.
    if(geoKey==='fil'){this._st=(this._st||0)+1;this._drop=this._st%3!==1;if(this._drop)return;}
    else if(geoKey==='ball'&&this._drop){this._drop=false;return;}
    else this._drop=false;
    if(geoKey==='lav-fl'){this._lv=(this._lv||0)+1;if(this._lv%2)return;spec={...spec,s:spec.s.map(x=>x*1.25)};}
    if(geoKey==='floret'){this._fl=(this._fl||0)+1;if(this._fl%2)return;
      const k=1.3;spec={...spec,s:Array.isArray(spec.s)?spec.s.map(x=>x*k):(spec.s??1)*k};}
    super.part(geoKey,matKey,spec);
  }
}

/** Floor slots: three rows on an arc from the right side, round the back, to the left; the front stays open. */
function makeSlots(){
  const rows=[{r:2.35,n:11,o:0},{r:2.88,n:13,o:.5},{r:3.38,n:15,o:.25}],s=[];
  const A0=THREE.MathUtils.degToRad(84),A1=THREE.MathUtils.degToRad(288);
  rows.forEach((row,ri)=>{for(let i=0;i<row.n;i++){const a=A0+(A1-A0)*((i+row.o)/(row.n-1+row.o));
    s.push({a:Math.min(A1,a),r:row.r,score:Math.abs(Math.min(A1,a)-Math.PI)+ri*.32});}});
  s.sort((x,y)=>x.score-y.score);return s;
}
const SLOTS=makeSlots();

let sharedTex=null;const tex=()=>sharedTex||(sharedTex={vein:veinTexture(),leaf:leafTexture()});

export function createGarden(scene,{plants=[],lowPower=false}={}){
  const group=new THREE.Group();group.name='garden';scene.add(group);
  const glow=makeGlowUniforms();
  const sw={base:0,amp:.07};
  const mats={
    petal:addSway(new THREE.MeshPhysicalMaterial({vertexColors:true,map:tex().vein,roughness:.56,metalness:0,sheen:.6,sheenRoughness:.45,sheenColor:new THREE.Color(0xffffff),side:THREE.DoubleSide}),{back:true,glow,...sw}),
    leaf:addSway(new THREE.MeshStandardMaterial({vertexColors:true,map:tex().leaf,roughness:.55,metalness:0,side:THREE.DoubleSide}),sw),
    solid:addSway(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0}),sw),
  };
  const merged={};
  for(const k of ['petal','leaf','solid']){const m=new THREE.Mesh(new THREE.BufferGeometry(),mats[k]);m.frustumCulled=false;m.castShadow=!lowPower&&k!=='petal';m.receiveShadow=!lowPower;m.visible=false;group.add(m);merged[k]=m;}
  const baked=[];        // {key, data:{petal,leaf,solid}}
  const live=[];         // animating plants
  // Shared bits for the sprouting animation.
  const seedGeo=new THREE.SphereGeometry(.035,10,8).scale(1,.7,1),seedMat=new THREE.MeshStandardMaterial({color:0x6b4a32,roughness:.7});
  const sproutGeo=petalGeometry({length:.09,width:.06,baseP:.4,tipP:.6,cup:.5,curl:.6,base:'#6f9a4a',mid:'#8cbc5c',tip:'#a6d070',segU:4,segV:6,seed:3});
  const sproutMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide});
  const soilGeo=tint(new THREE.CylinderGeometry(.1,.13,.025,12),'#3b2b23');
  const stemGeoKey='g-stem',leafGeoKey='g-leaf';

  function slotFor(index,seed){const s=SLOTS[index%SLOTS.length],ring=Math.floor(index/SLOTS.length),rng=seeded(seed*31+index);
    const a=s.a+(rng()-.5)*.09+ring*.12,r=s.r+ring*.42+(rng()-.5)*.12;return new THREE.Vector3(Math.sin(a)*r,0,Math.cos(a)*r);}

  /** Builds one plant into its own FlowerSystem. size/open in 0..1. */
  function plantSystem(plant,pos){
    const sp=plant.drawn?drawnSpecies(plant.drawn):speciesFor(plant.cfg);
    const cfg=plant.drawn?drawnCfg(plant.drawn):plant.cfg;
    const rng=seeded((plant.seed||1)*97+11);
    const sys=new GardenSystem();
    const root=sys.addHead(pos,UP,1,0);
    sys.part(sys.geo('g-soil',()=>soilGeo.clone()),'solid',{head:root,h:.012,yaw:rng()*TAU});
    const L=.36+rng()*.2;
    sys.part(sys.geo(stemGeoKey,()=>tint(new THREE.CylinderGeometry(.009,.014,1,5).translate(0,.5,0),'#5b8446')),'solid',{head:root,s:[1,L,1]});
    const gLeaf=sys.geo(leafGeoKey,()=>petalGeometry({length:.2,width:.08,baseP:.5,tipP:1,cup:.05,fold:.2,curl:.4,base:'#2e5230',mid:'#3f6e3a',tip:'#4c7c40',midribColor:'#6f9a5a',segU:4,segV:8,seed:91}));
    const nl=2+Math.floor(rng()*2);
    for(let i=0;i<nl;i++)sys.part(gLeaf,'leaf',{head:root,az:i*2.4+rng(),h:.04+i*L*.22,r:.008,tc:1.0+rng()*.3,roll:(rng()-.5)*.4,s:.85+rng()*.4});
    // The bloom looks out toward the front of the scene, a little upward.
    const toFront=new THREE.Vector3(-pos.x,0,6-pos.z).normalize();
    const face=UP.clone().addScaledVector(toFront,.6).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(UP,face).multiply(new THREE.Quaternion().setFromAxisAngle(UP,rng()*TAU));
    const fh=sys.sub(root,new THREE.Vector3(0,L,0),q,.36*sp.vis/sp.diameter);
    sp.build(sys,cfg,fh,rng);
    return{sys,root};
  }
  function poseSystem(sys,root,size,open){sys.heads[root].scale=Math.max(.001,size);sys.setOpen(open);sys.dirty=true;sys.tick(0);}
  const sizeOf=age=>.5+.5*Math.max(0,Math.min(1,age??1)),openOf=age=>.45+.55*Math.max(0,Math.min(1,age??1));

  /** Instance matrices × geometry → plain arrays, grouped by material class. */
  function bake(sys){
    const out={petal:acc(),leaf:acc(),solid:acc()};
    const M=new THREE.Matrix4(),NM=new THREE.Matrix3(),P=new THREE.Vector3(),N=new THREE.Vector3(),C=new THREE.Color();
    for(const p of sys.parts.values()){
      const cls=PETAL_MATS.has(p.matKey)?'petal':p.matKey==='leaf'?'leaf':'solid',o=out[cls];
      const g=p.mesh.geometry;if(!g.attributes.normal)g.computeVertexNormals();
      const pa=g.attributes.position,na=g.attributes.normal,ca=g.attributes.color,ua=g.attributes.uv,ix=g.index;
      for(let i=0;i<p.list.length;i++){
        p.mesh.getMatrixAt(i,M);NM.getNormalMatrix(M);C.setRGB(1,1,1);if(p.mesh.instanceColor)p.mesh.getColorAt(i,C);
        const base=o.n;
        for(let v=0;v<pa.count;v++){
          P.fromBufferAttribute(pa,v).applyMatrix4(M);N.fromBufferAttribute(na,v).applyMatrix3(NM).normalize();
          o.pos.push(P.x,P.y,P.z);o.nor.push(N.x,N.y,N.z);
          if(ca)o.col.push(ca.getX(v)*C.r,ca.getY(v)*C.g,ca.getZ(v)*C.b);else o.col.push(C.r,C.g,C.b);
          if(ua)o.uv.push(ua.getX(v),ua.getY(v));else o.uv.push(.5,.5);
        }
        if(ix)for(let k=0;k<ix.count;k++)o.idx.push(base+ix.getX(k));else for(let k=0;k<pa.count;k++)o.idx.push(base+k);
        o.n+=pa.count;
      }
    }
    for(const k in out){const o=out[k];out[k]={n:o.n,pos:new Float32Array(o.pos),nor:new Float32Array(o.nor),col:new Float32Array(o.col),uv:new Float32Array(o.uv),idx:new Uint32Array(o.idx)};}
    return out;
    function acc(){return{n:0,pos:[],nor:[],col:[],uv:[],idx:[]};}
  }
  function disposeSystem(sys,keepMats=false){for(const g of sys.geos.values())g.dispose();if(!keepMats)for(const m of sys.mats.values())m.dispose();
    for(const m of sys.meshes){m.parent&&m.parent.remove(m);m.dispose?.();}}
  function bakePlant(plant,index){
    const pos=slotFor(index,plant.seed||1);
    const prev=geoLOD.petal;geoLOD.petal=lowPower?.22:.3;
    let data;
    try{const {sys,root}=plantSystem(plant,pos);const tmp=new THREE.Group();sys.build(tmp);poseSystem(sys,root,sizeOf(plant.age),openOf(plant.age));data=bake(sys);disposeSystem(sys);}
    finally{geoLOD.petal=prev;}
    return data;
  }
  function rebuildMerged(){
    for(const k of ['petal','leaf','solid']){
      let n=0,ni=0;for(const b of baked){n+=b.data[k].n;ni+=b.data[k].idx.length;}
      const mesh=merged[k];mesh.geometry.dispose();
      if(!n){mesh.geometry=new THREE.BufferGeometry();mesh.visible=false;continue;}
      const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2),idx=new Uint32Array(ni);
      let vo=0,io=0;
      for(const b of baked){const d=b.data[k];pos.set(d.pos,vo*3);nor.set(d.nor,vo*3);col.set(d.col,vo*3);uv.set(d.uv,vo*2);
        for(let i=0;i<d.idx.length;i++)idx[io+i]=d.idx[i]+vo;vo+=d.n;io+=d.idx.length;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
      g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));
      g.computeBoundingSphere();mesh.geometry=g;mesh.visible=true;
    }
  }
  const keyOf=p=>(p.drawn?'d:'+p.drawn.id:'c:'+(p.cfg&&p.cfg.id))+':'+(p.seed||1)+':'+Math.round((p.age??1)*10);

  /** Replace the whole garden (no animation). plants: [{cfg|drawn, seed, age}]. */
  function setPlants(list){
    for(const l of live)endLive(l,false);live.length=0;
    const old=new Map(baked.map((b,i)=>[b.key+'#'+i,b.data]));baked.length=0;
    (list||[]).forEach((p,i)=>{if(!p||(!p.cfg&&!p.drawn))return;const key=keyOf(p);const data=old.get(key+'#'+i)||bakePlant(p,i);baked.push({key,data,plant:p});});
    rebuildMerged();
  }

  /** Adds a plant at the next free slot. animate: the seed drops, a sprout pops, then it grows. */
  function add(plant,{animate=true}={}){
    if(!plant||(!plant.cfg&&!plant.drawn))return;
    const index=baked.length+live.length;
    if(!animate){baked.push({key:keyOf(plant),data:bakePlant(plant,index),plant});rebuildMerged();return;}
    const pos=slotFor(index,plant.seed||1);
    const prev=geoLOD.petal;geoLOD.petal=lowPower?.22:.3;
    let ps;try{ps=plantSystem(plant,pos);}finally{geoLOD.petal=prev;}
    const holder=new THREE.Group();group.add(holder);
    ps.sys.build(holder);
    for(const m of ps.sys.meshes){const k=PETAL_MATS.has(m.userData.part.matKey)?'petal':m.userData.part.matKey==='leaf'?'leaf':'solid';m.material=mats[k];m.castShadow=false;}
    poseSystem(ps.sys,ps.root,.001,.1);holder.visible=false;
    const seed=new THREE.Mesh(seedGeo,seedMat);seed.position.copy(pos).setY(1.5);seed.castShadow=true;group.add(seed);
    const sprout=new THREE.Group();sprout.position.copy(pos);
    for(const s of[-1,1]){const m=new THREE.Mesh(sproutGeo,sproutMat);m.rotation.set(0,s>0?Math.PI/2:-Math.PI/2,0);const w=new THREE.Group();w.add(m);m.rotation.x=.9;w.rotation.y=s>0?0:Math.PI;sprout.add(w);}
    const stalk=new THREE.Mesh(new THREE.CylinderGeometry(.006,.008,.06,5).translate(0,.03,0),new THREE.MeshStandardMaterial({color:0x7aa851,roughness:.6}));sprout.add(stalk);
    sprout.children.slice(0,2).forEach(w=>w.position.y=.06);
    sprout.scale.setScalar(.001);group.add(sprout);
    const soil=new THREE.Mesh(soilGeo,mats.solid);soil.position.copy(pos).setY(.012);soil.scale.setScalar(.001);group.add(soil);
    live.push({plant,index,ps,holder,seed,sprout,stalk,soil,t:0,size:sizeOf(plant.age),open:openOf(plant.age)});
  }
  function endLive(l,bakeIt=true){
    group.remove(l.holder);group.remove(l.seed);group.remove(l.sprout);group.remove(l.soil);
    l.stalk.geometry.dispose();l.stalk.material.dispose();
    if(bakeIt){poseSystem(l.ps.sys,l.ps.root,l.size,l.open);baked.push({key:keyOf(l.plant),data:bake(l.ps.sys),plant:l.plant});}
    disposeSystem(l.ps.sys);
  }

  function update(dt){
    if(!live.length)return;
    let done=false;
    for(let i=live.length-1;i>=0;i--){const l=live[i];l.t+=dt;const t=l.t;
      // 0–0.75 s: the seed falls and bounces into the soil.
      if(t<.75){const k=t/.75;l.seed.position.y=.02+1.48*(1-k*k);}
      else if(t<1.05){const k=(t-.75)/.3;l.seed.position.y=.02+Math.sin(k*Math.PI)*.07;}
      else l.seed.scale.setScalar(Math.max(.001,1-(t-1.05)/.35));
      l.soil.scale.setScalar(Math.max(.001,Math.min(1,backOut(Math.min(1,Math.max(0,(t-.7)/.5))))));
      // 1.0–1.6 s: a sprout pops out.
      const sp=Math.min(1,Math.max(0,(t-1)/.55));
      l.sprout.scale.setScalar(Math.max(.001,backOut(sp)*(1-smooth((t-2.1)/.9))*1.4));
      // 1.6–5 s: the plant grows and opens.
      const g=smooth((t-1.6)/3.4);
      if(t>1.6){l.holder.visible=true;poseSystem(l.ps.sys,l.ps.root,l.size*(.05+.95*backOut(g)),.08+(l.open-.08)*smooth((t-2.6)/2.6));}
      if(t>5.3){endLive(l,true);live.splice(i,1);done=true;}
    }
    if(done)rebuildMerged();
  }

  if(plants&&plants.length)setPlants(plants);

  return{group,update,add,setPlants,
    /** Floor position of plant slot i (the next new plant goes to slot count). */
    slotPosition(i,seed=1){return slotFor(i,seed);},
    /** 0..1 moonlight glow, same as the bouquet's. */
    setGlow(k){glow.uGlow.value=Math.max(0,Math.min(1.5,k));},
    get count(){return baked.length+live.length;},
    /** Triangle count of the merged garden (for checks). */
    get triangles(){let n=0;for(const k in merged)n+=(merged[k].geometry.index?.count||0)/3;return n;},
    dispose(){for(const l of live)endLive(l,false);live.length=0;for(const k in merged)merged[k].geometry.dispose();
      for(const k in mats)mats[k].dispose();seedGeo.dispose();seedMat.dispose();sproutGeo.dispose();sproutMat.dispose();soilGeo.dispose();scene.remove(group);},
  };
}
