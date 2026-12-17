// The florist bouquet: a dome of the day's flowers, greenery and fillers,
// wrapped in layered paper and tied with a satin bow.
import * as THREE from 'three';
import {petalGeometry,tint,ribbonGeometry,paperTextures,satinTexture,addSway,seeded} from './geometry.js';
import {FlowerSystem,GOLDEN} from './flowers.js';
import {speciesFor} from './species.js';

const UP=new THREE.Vector3(0,1,0);
const DOME_C=new THREE.Vector3(0,1.98,0),DOME_R=1.04,DOME_MAX=1.02;

// Paper palettes: blush for soft colours, noir for deep reds, kraft for warm yellows.
const PALETTES={
  blush:{outer:'#f2e8df',middle:'#d8a1ae',sheer:'#fffaf6',ribbon:'#c98097',ribbonDark:'#8f4d63'},
  noir:{outer:'#1d1a1f',middle:'#3a2a33',sheer:'#f3ece8',ribbon:'#efe4de',ribbonDark:'#a59389'},
  kraft:{outer:'#c49a6c',middle:'#e9dcc6',sheer:'#fffaf0',ribbon:'#efe6d6',ribbonDark:'#b9a88a'},
  lilac:{outer:'#ece6f1',middle:'#c9b5dc',sheer:'#ffffff',ribbon:'#8e79b8',ribbonDark:'#5c4a85'},
  sky:{outer:'#eef1f5',middle:'#b8c8e6',sheer:'#ffffff',ribbon:'#f2f4f8',ribbonDark:'#aab3c4'},
};
const PALETTE_BY_FLOWER={rose:'noir',camellia:'noir',poppy:'noir',dahlia:'noir',sunflower:'kraft',gerbera:'kraft',chrysanthemum:'kraft',freesia:'kraft',bird:'kraft',ranunculus:'kraft',
  lavender:'lilac',orchid:'lilac',iris:'lilac',anemone:'lilac',hyacinth:'lilac',hydrangea:'sky',forget:'sky',bluebell:'sky',lily:'blush',calla:'blush'};


export function buildBouquet(cfg,{seed=1}={}){
  const rng=seeded(seed*131+7);
  const root=new THREE.Group();
  const sys=new FlowerSystem();
  const sp=speciesFor(cfg);
  const lay=sp;
  const pal=PALETTES[PALETTE_BY_FLOWER[cfg.id]||'blush'];

  // ── flower heads on a spherical cap ──
  const capArea=2*Math.PI*DOME_R*DOME_R*(1-Math.cos(DOME_MAX));
  const n=Math.max(4,Math.round(capArea*1.45/(Math.PI*(lay.vis/2)**2)));
  const scale=lay.vis/sp.diameter;
  const dirs=[];
  for(let k=0;k<n;k++){
    const th=(DOME_MAX+.1)*Math.sqrt((k+.3)/n)+(rng()-.5)*.05,ph=k*GOLDEN+rng()*.2;
    const dir=new THREE.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));dirs.push(dir);
    const pos=DOME_C.clone().addScaledVector(dir,DOME_R+(rng()-.5)*.08);
    const up=dir.clone().lerp(UP,.28).normalize();
    const h=sys.addHead(pos,up,scale*(.9+rng()*.18)*(k===0?1.06:1));
    sp.build(sys,cfg,h,rng);
  }

  // ── greenery: a collar of leaves at the paper opening plus leaves tucked between heads ──
  const LEAVES={
    lance:{length:.42,width:.16,tipP:1.05,fold:.18,curl:.35},
    serr:{length:.36,width:.22,tipP:.8,fold:.15,curl:.3,serrate:.12,serrateFreq:9},
    strap:{length:.75,width:.11,tipP:1.3,fold:.25,curl:.6,curlP:1.6},
    glossy:{length:.4,width:.2,tipP:.75,fold:.12,curl:.3,base:'#1f3d22',mid:'#2c5530',tip:'#356236'},
    paddle:{length:.55,width:.2,tipP:.7,fold:.2,curl:.4},
  };
  const lt=sp.leaf||'lance';
  const gLeaf=sys.geo('leaf-'+lt,()=>petalGeometry({baseP:.5,cup:.05,wobble:.03,base:'#2e5230',mid:'#3f6e3a',tip:'#4c7c40',edge:'#2a4a2b',edgeAmt:.3,midribColor:'#6f9a5a',segU:6,segV:16,seed:90,...LEAVES[lt]}));
  const leafMat=lt==='glossy'?'wax':'leaf';
  for(let i=0;i<34;i++){
    const a=i*GOLDEN,r=.95+rng()*.16,y=2.12+rng()*.22;
    const dir=new THREE.Vector3(Math.cos(a),.75+rng()*.4,Math.sin(a)).normalize();
    const h=sys.addHead(new THREE.Vector3(Math.cos(a)*r*.82,y,Math.sin(a)*r*.82),dir,1);
    sys.part(gLeaf,leafMat,{head:h,tc:.15+rng()*.25,roll:(rng()-.5)*.6,s:.85+rng()*.4});
  }
  for(let i=0;i<110;i++){
    const th=DOME_MAX*Math.sqrt(rng())*.95,ph=rng()*Math.PI*2;
    const dir=new THREE.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
    const h=sys.addHead(DOME_C.clone().addScaledVector(dir,DOME_R-.12),dir.clone().lerp(UP,.1),1);
    sys.part(gLeaf,leafMat,{head:h,tc:.25+rng()*.3,s:.7+rng()*.3});
  }

  // ── eucalyptus sprigs reaching out from the rim ──
  const gEuc=sys.geo('euc',()=>petalGeometry({length:.13,width:.12,baseP:.45,tipP:.45,cup:.12,curl:.1,base:'#7d998a',mid:'#93ad9f',tip:'#a8c0b2',edge:'#c3d4c9',edgeAmt:.4,segU:6,segV:8,seed:95}));
  const gTwig=sys.geo('twig',()=>tint(new THREE.CylinderGeometry(.007,.011,.62,5).translate(0,.31,0),'#6d7d62'));
  for(let i=0;i<lay.euc;i++){
    const a=i/lay.euc*Math.PI*2+rng()*.4;
    const dir=new THREE.Vector3(Math.cos(a),.5+rng()*.5,Math.sin(a)).normalize();
    const h=sys.addHead(new THREE.Vector3(Math.cos(a)*.8,2.2+rng()*.2,Math.sin(a)*.8),dir,.9+rng()*.3);
    sys.part(gTwig,'solid',{head:h});
    for(let j=0;j<9;j++){const t=j/8;for(const side of[0,Math.PI])sys.part(gEuc,'leaf',{head:h,az:side+j*.5,h:.06+t*.54,r:.008,tc:.9-t*.3,roll:(rng()-.5)*.3,s:1.15-t*.55});}
  }

  // ── gypsophila (baby's breath) clouds ──
  if(lay.gyp){
    const gFl=sys.geo('gyp',()=>tint(new THREE.IcosahedronGeometry(1,0),'#ffffff'));
    const gSt=sys.geo('gyp-stem',()=>tint(new THREE.CylinderGeometry(.004,.006,1,4).translate(0,.5,0),'#7b8f68'));
    for(let i=0;i<lay.gyp;i++){
      const th=DOME_MAX*(.35+.7*rng()),ph=rng()*Math.PI*2;
      const dir=new THREE.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
      const h=sys.addHead(DOME_C.clone().addScaledVector(dir,DOME_R+.04),dir,1);
      for(let k=0;k<11;k++){const az=rng()*Math.PI*2,tilt=rng()*.9,len=.08+rng()*.12;
        sys.part(gSt,'solid',{head:h,az,tc:tilt,s:[1,len,1]});
        for(let f=0;f<4;f++){const s=.011+rng()*.008;
          sys.part(gFl,'matte',{head:h,az:az+(rng()-.5)*.4,r:Math.sin(tilt)*len+(rng()-.5)*.05,h:Math.cos(tilt)*len+(rng()-.5)*.04,s,color:rng()<.2?0xf3efe4:0xffffff});}
      }
    }
  }

  sys.build(root);

  // Dark, deep foliage behind everything hides gaps between heads.
  const innerDome=new THREE.Mesh(new THREE.SphereGeometry(DOME_R-.1,40,20,0,Math.PI*2,0,DOME_MAX+.2),new THREE.MeshStandardMaterial({color:0x243a22,roughness:1}));
  innerDome.position.copy(DOME_C);root.add(innerDome);

  root.add(buildWrap(pal,rng));
  root.add(buildBow(pal));
  return {group:root,setBloom:v=>sys.setOpen(v),system:sys};
}

// ─────────────────────────── paper wrap ───────────────────────────

function wrapRadius(y){return y<.75?.31+(.75-y)*.07:.31+.98*Math.pow((y-.75)/1.5,1.3);}

function paperSheet(center,span,top,color,mat,offset,rng){
  const rows=22,cols=16,pos=[],uv=[],idx=[];
  const s1=rng()*6.28,s2=rng()*6.28,pleats=2+Math.floor(rng()*2);
  for(let j=0;j<=rows;j++){
    const t=j/rows;
    for(let i=0;i<=cols;i++){
      const u=i/cols;
      const yTop=top+.13*Math.sin(u*Math.PI)-.05;
      const y=.03+(yTop-.03)*t;
      const gather=.42+.58*Math.min(1,Math.max(0,(y-.75)/1.1));
      const a=center+(u-.5)*span*(y<.75?.75:gather);
      let r=wrapRadius(y)+offset;
      r+=Math.sin(t*Math.PI)*.04*(y>.75?1:0);
      r+=.035*Math.sin(u*Math.PI*pleats*2+s1)*Math.max(0,(y-.8))*.6;      // soft pleats
      r+=.012*Math.sin(u*23+t*17+s2)*t;                                        // crinkle
      if(t>.92)r+=(t-.92)*.9;                                                  // the top edge turns outward
      pos.push(Math.sin(a)*r,y,Math.cos(a)*r);uv.push(u*span*1.2,y*.8);
    }
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=mat.clone();m.color.set(color);
  const mesh=new THREE.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}

function buildWrap(pal,rng){
  const g=new THREE.Group();const tex=paperTextures();
  const paper=new THREE.MeshStandardMaterial({map:tex.map,bumpMap:tex.bump,bumpScale:1.2,roughness:.9,metalness:0,side:THREE.DoubleSide});
  const sheer=new THREE.MeshPhysicalMaterial({map:tex.map,roughness:.55,metalness:0,transmission:0,transparent:true,opacity:.5,side:THREE.DoubleSide,sheen:.6,sheenColor:new THREE.Color(0xffffff),depthWrite:false});
  // Inner sheer layer, a tinted middle layer and the outer wrap, staggered so their edges show.
  for(let i=0;i<6;i++)g.add(paperSheet(i/6*Math.PI*2+.3,1.25,2.22+rng()*.08,pal.sheer,sheer,-.05,rng));
  for(let i=0;i<5;i++)g.add(paperSheet(i/5*Math.PI*2+.75,1.7,2.08+rng()*.08,pal.middle,paper,-.022,rng));
  for(let i=0;i<5;i++)g.add(paperSheet(i/5*Math.PI*2+Math.PI/5,1.85,1.9+rng()*.1,pal.outer,paper,.02+i*.004,rng));
  const cap=new THREE.Mesh(new THREE.CircleGeometry(.36,32),paper.clone());cap.material.color.set(pal.outer);cap.rotation.x=Math.PI/2;cap.position.y=.03;g.add(cap);
  return g;
}

// ─────────────────────────── satin bow ───────────────────────────

function buildBow(pal){
  const g=new THREE.Group();
  const satin=satinTexture();
  const mat=new THREE.MeshPhysicalMaterial({color:pal.ribbon,map:satin,roughness:.3,metalness:0,anisotropy:.85,clearcoat:.35,clearcoatRoughness:.35,sheen:.6,sheenRoughness:.35,sheenColor:new THREE.Color(pal.ribbon).lerp(new THREE.Color(0xffffff),.5),side:THREE.DoubleSide});
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  // Band around the gathered neck.
  const bandY=.75,bandR=wrapRadius(bandY)+.035;const pts=[];
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;pts.push(V(Math.sin(a)*bandR,bandY,Math.cos(a)*bandR));}
  g.add(new THREE.Mesh(ribbonGeometry(pts,{closed:true,width:()=>.15,widthDir:()=>V(0,1,0),samples:96,dome:.004}),mat));
  const bow=new THREE.Group();bow.position.set(0,bandY,bandR+.02);g.add(bow);
  // Two loops: the strip leaves the knot, sweeps out and back, and returns behind itself.
  for(const s of[-1,1]){
    const loop=[V(s*.03,0,.05),V(s*.16,.04,.13),V(s*.34,.09,.13),V(s*.47,.08,.04),V(s*.46,.03,-.07),V(s*.3,-.01,-.08),V(s*.12,-.01,-.02),V(s*.03,0,.02)];
    const geo=ribbonGeometry(loop,{width:t=>.12+.11*Math.sin(t*Math.PI),widthDir:t=>V(-s*.18*Math.sin(t*Math.PI),1,.15).normalize(),samples:72,dome:.018});
    const m=new THREE.Mesh(geo,mat);m.rotation.z=s*.32;m.castShadow=true;bow.add(m);
    // Tail hanging down with a dovetail cut.
    const tail=[V(s*.02,-.02,.07),V(s*.09,-.16,.1),V(s*.15,-.33,.09),V(s*.17,-.5,.11),V(s*.23,-.64,.12)];
    const tg=ribbonGeometry(tail,{width:()=>.13,widthDir:t=>V(1,0,s*.5*t).normalize(),samples:40,dome:.01,notch:.07});
    const tm=new THREE.Mesh(tg,mat);tm.castShadow=true;bow.add(tm);
  }
  // The knot: a short band wrapped around the centre.
  const knot=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2;knot.push(V(Math.sin(a)*.055,0,Math.cos(a)*.035+.06));}
  bow.add(new THREE.Mesh(ribbonGeometry(knot,{closed:true,width:()=>.13,widthDir:()=>V(0,1,0),samples:40,dome:.01}),mat));
  return g;
}
