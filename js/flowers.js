// Flower heads built from individually placed, instanced petals.
// Every petal knows its closed and open tilt, so watering visibly opens the bloom.
import * as THREE from 'three';
import {petalGeometry,tint,veinTexture,leafTexture,addSway,makeGlowUniforms} from './geometry.js';

const GOLDEN=2.399963229728653;
const _m=new THREE.Matrix4(),_h=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3(),_one=new THREE.Vector3(1,1,1);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

let sharedTex=null;
function textures(){return sharedTex||(sharedTex={vein:veinTexture(),leaf:leafTexture()});}

const PETAL_MATS=new Set(['petal','velvet','wax','matte']);
const _axis=new THREE.Vector3(),_up=new THREE.Vector3(),_dq=new THREE.Quaternion(),_wq=new THREE.Quaternion(),_inv=new THREE.Matrix4(),_ray=new THREE.Ray(),_c=new THREE.Vector3();
const _sq=new THREE.Quaternion(),_ID=new THREE.Quaternion();

export class FlowerSystem{
  constructor(){this.geos=new Map();this.mats=new Map();this.parts=new Map();this.heads=[];this.open=.5;this.meshes=[];
    this.flowers=[];this.droop=0;this.droopTarget=0;this.goldRoot=null;this.dirty=false;this.onApply=null;
    // Living behaviour: night closing, sun tracking, opening under a finger, moonlight glow.
    this.night=0;this.nightTarget=0;this.sun=null;this.slowT=0;this.dirtyRoots=new Set();
    this.glow=makeGlowUniforms();}
  geo(key,make){if(!this.geos.has(key))this.geos.set(key,make());return key;}
  mat(key){
    if(this.mats.has(key))return this.mats.get(key);
    const t=textures();let m,back=false;
    if(key==='petal'){m=new THREE.MeshPhysicalMaterial({vertexColors:true,map:t.vein,roughness:.56,metalness:0,sheen:.7,sheenRoughness:.45,sheenColor:new THREE.Color(0xffffff),side:THREE.DoubleSide});back=true;}
    else if(key==='velvet'){m=new THREE.MeshPhysicalMaterial({vertexColors:true,map:t.vein,roughness:.66,metalness:0,sheen:.55,sheenRoughness:.4,sheenColor:new THREE.Color(0xc0303f),side:THREE.DoubleSide});back=true;}
    else if(key==='leaf')m=new THREE.MeshPhysicalMaterial({vertexColors:true,map:t.leaf,roughness:.5,metalness:0,clearcoat:.25,clearcoatRoughness:.5,side:THREE.DoubleSide});
    else if(key==='wax'){m=new THREE.MeshPhysicalMaterial({vertexColors:true,map:t.vein,roughness:.42,metalness:0,clearcoat:.55,clearcoatRoughness:.35,sheen:.4,sheenColor:new THREE.Color(0xffffff),side:THREE.DoubleSide});back=true;}
    else if(key==='gold')m=new THREE.MeshPhysicalMaterial({color:0xf3c76a,map:t.vein,roughness:.26,metalness:.92,clearcoat:.6,clearcoatRoughness:.15,sheen:.3,sheenColor:new THREE.Color(0xfff1c4),side:THREE.DoubleSide,emissive:0x5a3a08,emissiveIntensity:.25});
    else if(key==='matte')m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,side:THREE.DoubleSide});
    else m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});
    addSway(m,{back,glow:PETAL_MATS.has(key)?this.glow:null});this.mats.set(key,m);return m;
  }
  addHead(position,up,scale,spin=Math.random()*Math.PI*2){
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),up.clone().normalize());
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),spin));
    this.heads.push({parent:null,position:position.clone(),quat:q,scale});return this.heads.length-1;
  }
  /**
   * Marks a root head as a real flower: it can be tapped, droops when thirsty and wiggles.
   * traits (from species.js): closesAtNight (0..1 how far it closes), nightTight (how tight the closed petals sit),
   * tracksSun (max turn toward the sun, radians).
   */
  markFlower(h,radius,rnd=Math.random,traits=null){
    const hd=this.heads[h],up=_up.set(0,1,0).applyQuaternion(hd.quat);
    const ax=new THREE.Vector3(0,1,0).cross(up);if(ax.lengthSq()<1e-4)ax.set(1,0,0);ax.normalize();
    hd.flower={axis:ax,radius,up:up.clone(),k:.75+rnd()*.5,wig:0,wigT:0,wigAx:new THREE.Vector3(rnd()-.5,0,rnd()-.5).normalize(),
      close:+(traits?.closesAtNight||0),tight:traits?.nightTight??.35,track:+(traits?.tracksSun||0),
      sq:new THREE.Quaternion(),sqT:new THREE.Quaternion(),boost:0};
    this.flowers.push(h);
  }
  /** Effective openness of a root flower head (bloom, finger boost and night closing). */
  openOf(h){const f=this.heads[h].flower;if(!f)return this.open;const o=this.open+(1-this.open)*f.boost;return o*(1-this.night*f.close*(1-f.boost)*.85);}
  /** Night 0..1: species that close at night fold their petals in. */
  setNight(k){this.nightTarget=Math.max(0,Math.min(1,k));}
  /** Sun direction in this system's local space (or null to rest). Tracking heads turn toward it, eased. */
  setSun(dir){
    this.sun=dir?dir.clone().normalize():null;
    for(const h of this.flowers){const f=this.heads[h].flower;if(!f.track)continue;
      if(!this.sun||this.sun.y<.04){f.sqT.identity();continue;}
      const a=f.up.angleTo(this.sun);if(a<1e-3){f.sqT.identity();continue;}
      _axis.crossVectors(f.up,this.sun);if(_axis.lengthSq()<1e-6){f.sqT.identity();continue;}
      f.sqT.setFromAxisAngle(_axis.normalize(),Math.min(f.track,a*.7)*f.k);}
  }
  /** Opens one head a little more (finger held on it). Returns the new openness. */
  boost(h,amount){const f=this.heads[h]?.flower;if(!f)return 1;f.boost=Math.min(1,f.boost+amount);this.dirtyRoots.add(h);return this.openOf(h);}
  rootOf(h){while(this.heads[h].parent!=null)h=this.heads[h].parent;return h;}
  /** A child frame inside another head (sprays, spikes, florets). `quat` is local. */
  sub(parent,position,quat,scale=1){this.heads.push({parent,position:position.clone(),quat:quat.clone(),scale});return this.heads.length-1;}
  /** spec: head, az, h, r, tc (closed tilt), to (open tilt), delay, roll, s (scale number or [x,y,z]), color, yaw */
  part(geoKey,matKey,spec){
    if(this.goldRoot!=null&&this.rootOf(spec.head)===this.goldRoot&&(PETAL_MATS.has(matKey)||(matKey==='solid'&&!geoKey.startsWith('stem'))))matKey='gold';
    const k=geoKey+'|'+matKey;if(!this.parts.has(k))this.parts.set(k,{geoKey,matKey,list:[]});
    this.parts.get(k).list.push({az:0,h:0,r:0,tc:0,to:null,delay:0,roll:0,yaw:0,s:1,...spec});
  }
  build(parent){
    for(let i=0;i<this.heads.length;i++)this.heads[i].root=this.rootOf(i);
    for(const p of this.parts.values()){
      const mesh=new THREE.InstancedMesh(this.geos.get(p.geoKey),this.mat(p.matKey),p.list.length);
      mesh.castShadow=!/^(gyp|floret|lav-fl|fil|ball|stem)/.test(p.geoKey);mesh.receiveShadow=true;mesh.frustumCulled=false;
      const c=new THREE.Color();
      p.byRoot=new Map();
      p.list.forEach((it,i)=>{mesh.setColorAt(i,c.set(p.matKey==='gold'?0xffffff:(it.color??0xffffff)));it.root=this.rootOf(it.head);
        let l=p.byRoot.get(it.root);if(!l)p.byRoot.set(it.root,l=[]);l.push(i);});
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      mesh.userData.part=p;p.mesh=mesh;parent.add(mesh);this.meshes.push(mesh);
    }
    this.apply();
  }
  setOpen(v){if(v!==this.open){this.open=v;this.dirty=true;}}
  setDroop(v){this.droopTarget=v;}
  wiggle(h,amp=1){const f=this.heads[h].flower;if(!f)return;f.wig=Math.min(1.4,f.wig+amp);f.wigT=0;this.dirtyRoots.add(h);}
  /** Call every frame; re-poses only when something moved (whole system, or just the heads that changed). */
  tick(dt){
    if(Math.abs(this.droopTarget-this.droop)>.002){this.droop+=(this.droopTarget-this.droop)*(1-Math.exp(-dt*1.2));this.dirty=true;}
    for(const h of this.flowers){const f=this.heads[h].flower;if(f.wig>.004){f.wigT+=dt;f.wig*=Math.exp(-dt*2.6);this.dirtyRoots.add(h);}else if(f.wig){f.wig=0;this.dirtyRoots.add(h);}}
    // Slow motions (night closing, sun turning) are re-posed ~12 times a second: invisible steps, a fraction of the cost.
    this.slowT+=dt;
    if(this.slowT>.083){const sdt=this.slowT;this.slowT=0;
      if(Math.abs(this.nightTarget-this.night)>.002){this.night+=(this.nightTarget-this.night)*(1-Math.exp(-sdt*.9));
        if(Math.abs(this.nightTarget-this.night)<=.002)this.night=this.nightTarget;
        // Only heads that close at night move: re-pose just those.
        for(const h of this.flowers)if(this.heads[h].flower.close)this.dirtyRoots.add(h);}
      const k=1-Math.exp(-sdt*.45);
      for(const h of this.flowers){const f=this.heads[h].flower;if(!f.track)continue;
        if(1-Math.abs(f.sq.dot(f.sqT))>1e-7){f.sq.slerp(f.sqT,k);this.dirtyRoots.add(h);}}}
    if(this.dirty){this.dirty=false;this.dirtyRoots.clear();this.apply();return true;}
    if(this.dirtyRoots.size){for(const h of this.dirtyRoots)this.apply(h);this.dirtyRoots.clear();return true;}
    return false;
  }
  /** Ray (in the parent's local space) against tap spheres around each flower. */
  pick(ray){
    let best=null,bd=Infinity;
    for(const h of this.flowers){const hd=this.heads[h],f=hd.flower;
      _c.copy(hd.position).addScaledVector(f.up,f.radius*.25);
      const d=_ray.copy(ray).distanceSqToPoint(_c);
      if(d<f.radius*f.radius*.36){const t=ray.origin.distanceTo(_c);if(t<bd){bd=t;best={head:h,center:_c.clone(),up:f.up.clone(),radius:f.radius};}}}
    return best;
  }
  /** A petal instance of a head: geometry, material and its local matrix (for a falling petal). */
  samplePetal(h,rnd=Math.random){
    const c=[];for(const p of this.parts.values()){if(!(PETAL_MATS.has(p.matKey)||p.matKey==='gold'))continue;p.list.forEach((it,i)=>{if(it.root===h)c.push([p,i]);});}
    if(!c.length)return null;const [p,i]=c[Math.floor(rnd()*c.length)];
    const m=new THREE.Matrix4();p.mesh.getMatrixAt(i,m);
    const col=new THREE.Color(1,1,1);if(p.mesh.instanceColor)p.mesh.getColorAt(i,col);
    return{geometry:p.mesh.geometry,material:p.mesh.material,matrix:m,color:col};
  }
  /** Random points on petal surfaces (for dew drops). Returns live samplers. */
  surfaceSites(n,rnd){
    const pool=[];for(const p of this.parts.values()){if(!(PETAL_MATS.has(p.matKey)||p.matKey==='gold'))continue;p.list.forEach((it,i)=>{if(this.heads[it.root].flower)pool.push([p,i]);});}
    if(!pool.length)return[];
    const out=[];
    for(let k=0;k<n;k++){const [p,i]=pool[Math.floor(rnd()*pool.length)];const g=p.mesh.geometry,uv=g.attributes.uv;
      let vi=0;for(let tries=0;tries<12;tries++){vi=Math.floor(rnd()*uv.count);const u=uv.getX(vi),v=uv.getY(vi);if(v>.3&&v<.85&&Math.abs(u-.5)<.32)break;}
      out.push({p,i,vi});}
    return out;
  }
  /** Re-poses every instance, or only those of root head `only`. */
  apply(only=null){
    const open=this.open,HM=this._hm||(this._hm=[]),droop=this.droop,OP=this._op||(this._op=[]),NK=this._nk||(this._nk=[]),TT=this._tt||(this._tt=[]);
    for(let i=0;i<this.heads.length;i++){
      const hd=this.heads[i];
      if(only!=null&&hd.root!==only)continue;
      const m=HM[i]||(HM[i]=new THREE.Matrix4());
      if(hd.parent==null){
        let q=hd.quat;const f=hd.flower;
        let o=open,nk=0;
        if(f){o=open+(1-open)*f.boost;nk=this.night*f.close*(1-f.boost);o*=1-nk*.85;}
        OP[i]=o;NK[i]=nk;TT[i]=f?f.tight:0;
        const turned=f&&f.track&&(1-Math.abs(f.sq.w))>1e-7;
        if(f&&(droop>.001||f.wig>.004||turned)){
          q=_wq.copy(hd.quat);
          if(turned)q.premultiply(f.sq);
          if(droop>.001)q.premultiply(_dq.setFromAxisAngle(f.axis,droop*.42*f.k));
          if(f.wig>.004)q.premultiply(_dq.setFromAxisAngle(f.wigAx,Math.sin(f.wigT*17)*f.wig*.16));
        }
        m.compose(hd.position,q,_s.setScalar(hd.scale*(.86+.16*o)*(f&&f.wig>.004?1+Math.sin(f.wigT*17+1)*f.wig*.03:1)));
      }
      else{m.compose(hd.position,hd.quat,_s.setScalar(hd.scale));m.premultiply(HM[hd.parent]);}
    }
    for(const p of this.parts.values()){
      const mesh=p.mesh;
      const ids=only!=null?p.byRoot.get(only):null;
      if(only!=null&&!ids)continue;
      const n=ids?ids.length:p.list.length;
      for(let j=0;j<n;j++){
        const i=ids?ids[j]:j,it=p.list[i];
        const o=OP[it.root]??open,nk=NK[it.root]||0;
        _h.copy(HM[it.head]);
        const k=it.to==null?1:smooth((o-it.delay)/Math.max(.05,1-it.delay));
        let tilt=it.to==null?it.tc:it.tc+(it.to-it.tc)*k;
        // Closed for the night: moving petals fold in past their bud pose.
        if(nk>0&&it.to!=null)tilt+=(it.tc*(1-TT[it.root])-tilt)*nk;
        _q.setFromEuler(_e.set(0,it.az,0,'YXZ'));
        _m.compose(_v.set(Math.sin(it.az)*it.r,it.h,Math.cos(it.az)*it.r),_q,_one);
        _h.multiply(_m);
        _q.setFromEuler(_e.set(tilt,it.yaw,it.roll,'YXZ'));
        const sc=Array.isArray(it.s)?_s.set(...it.s):_s.set(it.s,it.s,it.s);
        _m.compose(_v.set(0,0,0),_q,sc);
        _h.multiply(_m);
        mesh.setMatrixAt(i,_h);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    if(this.onApply)this.onApply();
  }
}

const C=c=>new THREE.Color(c);
const hex=c=>'#'+c.getHexString();
const lighten=(c,t)=>hex(C(c).lerp(C('#ffffff'),t));
const darken=(c,t)=>hex(C(c).lerp(C('#000000'),t));
const mix=(a,b,t)=>hex(C(a).lerp(C(b),t));

function sepals(sys,head,rng,{n=5,len=.16,color='#4f7d43',tilt=1.95,r=.02,key='sepal'}={}){
  const g=sys.geo(key,()=>petalGeometry({length:len,width:len*.32,baseP:.4,tipP:1.1,cup:.2,curl:.4,base:'#3f6b37',mid:color,tip:lighten(color,.1),segU:4,segV:8,seed:5}));
  for(let i=0;i<n;i++)sys.part(g,'leaf',{head,az:i/n*Math.PI*2+rng()*.3,h:-.02,r,tc:tilt+rng()*.2,s:.9+rng()*.25});
}

// ─────────────────────────── species ───────────────────────────

/** Full double peony: broad guard petals, ruffled middle whorls, a crumpled heart. */
function peony(sys,cfg,head,rng){
  const base=cfg.deep,mid=cfg.petal,tip=cfg.light,cream=mix(cfg.light,'#fff6f0',.35);
  const gGuard=sys.geo(cfg.id+'-guard',()=>petalGeometry({length:.6,width:.6,baseP:.45,tipP:.32,cup:.55,curl:-.25,ruffle:.035,ruffleFreq:5,base,mid,tip,edge:tip,seed:2,segU:12,segV:16}));
  const gMid=[0,1,2].map(v=>sys.geo(cfg.id+'-mid'+v,()=>petalGeometry({length:.48-v*.04,width:.46,baseP:.5,tipP:.3,cup:.75+v*.1,curl:-.55-v*.12,ruffle:.06+v*.02,ruffleFreq:7,base,mid:mix(mid,tip,.3),tip,edge:cream,seed:10+v,segU:10,segV:14})));
  const gIn=[0,1].map(v=>sys.geo(cfg.id+'-in'+v,()=>petalGeometry({length:.28,width:.4,baseP:.4,tipP:.22,cup:.85,curl:-.45,ruffle:.07,ruffleFreq:6,wobble:.03,base:mix(base,tip,.4),mid:tip,tip:cream,edge:cream,seed:20+v,segU:8,segV:12})));
  for(let i=0;i<8;i++)sys.part(gGuard,'petal',{head,az:i/8*Math.PI*2+rng()*.25,h:0,r:.05,tc:.55,to:1.3+rng()*.15,roll:(rng()-.5)*.2,s:.95+rng()*.15});
  for(let w=0;w<3;w++){const n=12-w;for(let i=0;i<n;i++)sys.part(gMid[w],'petal',{head,az:i/n*Math.PI*2+w*.5+rng()*.2,h:.02+w*.025,r:.045-w*.008,tc:.22,to:1.0-w*.18+rng()*.08,delay:.08+w*.12,roll:(rng()-.5)*.3,s:.9+rng()*.2});}
  for(let i=0;i<34;i++){const t=i/34;sys.part(gIn[i%2],'petal',{head,az:i*GOLDEN,h:.07+(1-t)*.04,r:.012+t*.05,tc:.04,to:.22+t*.45,delay:.35+(1-t)*.25,roll:(rng()-.5)*.35,yaw:(rng()-.5)*.25,s:.8+t*.35});}
  sepals(sys,head,rng,{n:5,len:.2,tilt:2.2});
}

/** Hybrid-tea rose: a golden-angle spiral from a tight high centre to reflexed outer petals. */
function rose(sys,cfg,head,rng){
  const base=cfg.deep,mid=cfg.petal,tip=cfg.light;
  const variants=[
    {cup:1.15,curl:-.35,roll:0,tipP:.4,width:.42},
    {cup:.9,curl:-.12,roll:.25,tipP:.45,width:.48},
    {cup:.6,curl:.18,roll:.65,tipP:.55,width:.52},
  ].map((v,k)=>sys.geo(cfg.id+'-r'+k,()=>petalGeometry({length:.42,baseP:.55,ruffle:.012,ruffleFreq:4,base,mid,tip:mix(mid,tip,.25),edge:k===2?tip:darken(mid,.12),edgeAmt:.4,seed:40+k,segU:10,segV:16,...v})));
  const N=30;
  for(let i=0;i<N;i++){
    const t=i/(N-1),k=t<.35?0:t<.7?1:2;
    const len=.42+.58*Math.pow(t,.7);
    sys.part(variants[k],'velvet',{head,az:i*GOLDEN+rng()*.12,h:.1*(1-t),r:.004+.045*t,
      tc:.02+.45*Math.pow(t,1.3),to:.06+1.3*Math.pow(t,1.5),delay:.2*(1-t),roll:(rng()-.5)*.12,s:[len*(.85+.3*t),len,len]});
  }
  sepals(sys,head,rng,{n:5,len:.17,tilt:2.25,key:'rose-sepal'});
}

/** Ray flower (sunflower, daisy, gerbera…): ray petals around a phyllotaxis disc. */
function rayFlower(sys,cfg,head,rng,o={}){
  const p={rays:34,rayLen:.48,rayWidth:.15,disc:.2,dome:.05,florets:260,discInner:'#5b4a1f',discMid:cfg.center,discOuter:'#7a4a12',pollen:'#d9a326',rings:2,bracts:true,...o};
  const gRay=[0,1].map(v=>sys.geo(cfg.id+'-ray'+v,()=>petalGeometry({length:p.rayLen,width:p.rayWidth,baseP:.35,tipP:.85,cup:.28,curl:.18+v*.1,ruffle:.015,ruffleFreq:3,wobble:.04,base:cfg.deep,mid:cfg.petal,tip:cfg.light,edge:cfg.light,seed:60+v,segU:6,segV:14})));
  const per=Math.round(p.rays/p.rings);
  for(let ring=0;ring<p.rings;ring++)for(let i=0;i<per;i++)
    sys.part(gRay[(i+ring)%2],'petal',{head,az:(i+ring*.5)/per*Math.PI*2+rng()*.06,h:-.005-ring*.01,r:p.disc*.92,tc:.7,to:1.42+ring*.08+(rng()-.5)*.12,delay:.05*ring,roll:(rng()-.5)*.25,yaw:(rng()-.5)*.15,s:.9+rng()*.2});
  if(p.bracts){const gB=sys.geo('bract',()=>petalGeometry({length:.2,width:.09,baseP:.35,tipP:1.2,cup:.25,curl:.35,base:'#3b5f2f',mid:'#4f7d3d',tip:'#6f9a55',segU:4,segV:8,seed:70}));
    for(let i=0;i<22;i++)sys.part(gB,'leaf',{head,az:i/22*Math.PI*2+rng()*.2,h:-.04,r:p.disc*.85,tc:1.75+rng()*.2,s:.9+rng()*.3});}
  // Receptacle disc under the florets.
  const gDisc=sys.geo(cfg.id+'-disc',()=>tint(new THREE.CylinderGeometry(p.disc,p.disc*.9,.05,48),darken(cfg.center,.25)));
  sys.part(gDisc,'solid',{head,h:-.01});
  const gFl=sys.geo('floret',()=>tint(new THREE.IcosahedronGeometry(1,1),'#ffffff'));
  const ci=C(p.discInner),cm=C(p.discMid),co=C(p.discOuter),cp=C(p.pollen);
  for(let k=0;k<p.florets;k++){
    const t=Math.sqrt((k+.5)/p.florets),r=p.disc*.96*t,h=.02+p.dome*(1-t*t);
    const c=t<.35?ci.clone().lerp(cm,t/.35):t<.8?cm.clone():cm.clone().lerp(co,(t-.8)/.2);
    if(t>.62&&t<.86&&rng()<.55)c.lerp(cp,.7);
    const sz=.011+.009*t;
    sys.part(gFl,'solid',{head,az:k*GOLDEN,r,h,tc:t*.5,s:[sz,sz*(t>.6?1.4:.9),sz],color:c.getHex()});
  }
}

export {GOLDEN,lighten,darken,mix,peony,rose,rayFlower,sepals};
