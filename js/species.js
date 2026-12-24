// All 30 flowers. Each builder places real botanical parts (tepals, sepals, spathes,
// stamens, florets, sprays) into a FlowerSystem head.
import * as THREE from 'three';
import {petalGeometry,tint} from './geometry.js';
import {GOLDEN,lighten,darken,mix,peony,rose,rayFlower,sepals} from './flowers.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const Y=V(0,1,0);
const TAU=Math.PI*2;
const P=(sys,key,o)=>sys.geo(key,()=>petalGeometry(o));
const qDir=(dir,spin=0)=>new THREE.Quaternion().setFromUnitVectors(Y,dir.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Y,spin));
const qX=(a,spin=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(a,spin,0,'YXZ'));

function stem(sys,head,len,{r=.012,color='#56763f'}={}){
  const g=sys.geo('stem-'+r+color,()=>tint(new THREE.CylinderGeometry(r*.75,r,1,6).translate(0,.5,0),color));
  sys.part(g,'solid',{head,s:[1,len,1]});
}
function ball(sys,head,color,{az=0,r=0,h=0,s=.02,key='ball'}={}){
  const g=sys.geo(key,()=>tint(new THREE.IcosahedronGeometry(1,2),'#ffffff'));
  sys.part(g,'solid',{head,az,r,h,s,color:new THREE.Color(color).getHex()});
}
/** Thin filaments with anthers, radiating from the centre. */
function stamens(sys,head,rng,{n=12,len=.16,spread=.45,filament='#e7dcc0',anther='#b5562a',antherSize=.014,r=.01,h=.0}={}){
  const g=sys.geo('fil',()=>tint(new THREE.CylinderGeometry(.0035,.005,1,4).translate(0,.5,0),'#ffffff'));
  for(let i=0;i<n;i++){
    const az=i/n*TAU+rng()*.3,tilt=spread*(.6+rng()*.5),l=len*(.85+rng()*.3);
    sys.part(g,'solid',{head,az,r,h,tc:tilt,s:[1,l,1],color:new THREE.Color(filament).getHex()});
    ball(sys,head,anther,{az,r:r+Math.sin(tilt)*l,h:h+Math.cos(tilt)*l,s:[antherSize,antherSize*1.8,antherSize]});
  }
}
/** An arching stem made of child frames. Returns the frames from base to tip. */
function arch(sys,head,n,seg,bend,{r=.01,color='#5d7d45',twist=0}={}){
  const nodes=[];let parent=head;
  for(let i=0;i<n;i++){stem(sys,parent,seg*1.02,{r:r*(1-i/n*.5),color});parent=sys.sub(parent,V(0,seg,0),qX(bend,twist));nodes.push(parent);}
  return nodes;
}

// ─────────────────────────── lilies & tepal flowers ───────────────────────────

function lily(sys,cfg,head,rng){
  const o={length:.58,baseP:.45,tipP:.95,cup:.35,curl:1.25,curlP:2.2,ruffle:.025,ruffleFreq:5,base:mix(cfg.center,'#d9e3a0',.6),mid:cfg.petal,tip:cfg.light,edge:cfg.light,midribColor:mix(cfg.center,cfg.petal,.35),segU:8,segV:18};
  const gOut=P(sys,cfg.id+'-tepO',{...o,width:.2,seed:3});
  const gIn=P(sys,cfg.id+'-tepI',{...o,width:.27,ruffle:.04,seed:4});
  for(let i=0;i<3;i++){
    sys.part(gOut,'wax',{head,az:i/3*TAU,r:.02,tc:.15,to:.62+rng()*.1,roll:(rng()-.5)*.15});
    sys.part(gIn,'wax',{head,az:i/3*TAU+TAU/6,r:.02,h:.01,tc:.12,to:.55+rng()*.1,delay:.1,roll:(rng()-.5)*.15});
  }
  stamens(sys,head,rng,{n:6,len:.38,spread:.32,filament:'#e8e6c4',anther:'#9c4a26',antherSize:.018,h:.02});
  const gSt=sys.geo('pistil',()=>tint(new THREE.CylinderGeometry(.006,.009,1,5).translate(0,.5,0),'#c9d7a1'));
  sys.part(gSt,'solid',{head,h:.02,s:[1,.42,1]});ball(sys,head,'#7c9a4c',{h:.45,s:.022});
  // One closed bud beside the bloom.
  if(rng()<.5){const b=sys.sub(head,V(.16,-.1,0),qDir(V(.7,1,0)),1);stem(sys,b,.08);
    const gB=P(sys,cfg.id+'-bud',{length:.38,width:.17,baseP:.6,tipP:.7,cup:.9,curl:-.1,base:'#b7c98d',mid:mix('#b7c98d',cfg.petal,.5),tip:cfg.petal,segU:6,segV:10,seed:5});
    for(let i=0;i<3;i++)sys.part(gB,'wax',{head:b,az:i/3*TAU,h:.06,tc:.06});}
}

function tulip(sys,cfg,head,rng){
  const o={length:.46,baseP:.45,tipP:.5,cup:1.05,curl:-.18,ruffle:.01,base:mix(cfg.deep,'#e9d26a',.45),mid:cfg.petal,tip:cfg.light,edge:cfg.light,edgeAmt:.4,segU:10,segV:16};
  const gO=P(sys,cfg.id+'-tO',{...o,width:.42,seed:6}),gI=P(sys,cfg.id+'-tI',{...o,width:.46,cup:1.15,seed:7});
  for(let i=0;i<3;i++){
    sys.part(gO,'petal',{head,az:i/3*TAU,r:.03,tc:.1,to:.48+rng()*.08,roll:(rng()-.5)*.1});
    sys.part(gI,'petal',{head,az:i/3*TAU+TAU/6,r:.012,h:.005,tc:.04,to:.3+rng()*.06,delay:.15});
  }
  stamens(sys,head,rng,{n:6,len:.12,spread:.15,filament:'#3d3a36',anther:'#2b2524',antherSize:.012});
}

function magnolia(sys,cfg,head,rng){
  const g=[0,1].map(v=>P(sys,cfg.id+'-m'+v,{length:.56,width:.36+v*.04,baseP:.5,tipP:.45,cup:.85,curl:-.12+v*.2,ruffle:.01,base:cfg.deep,mid:mix(cfg.deep,cfg.petal,.6),tip:cfg.light,edge:cfg.light,segU:10,segV:16,seed:8+v}));
  for(let i=0;i<9;i++){const w=Math.floor(i/3);sys.part(g[w%2],'wax',{head,az:i/3*TAU+w*.55+rng()*.15,r:.035-w*.008,tc:.15,to:.95-w*.22+rng()*.1,delay:w*.1,s:1-w*.08});}
  const gC=sys.geo('mag-cone',()=>tint(new THREE.ConeGeometry(.045,.2,10).translate(0,.1,0),'#c8c58c'));
  sys.part(gC,'solid',{head,h:.03});
  stamens(sys,head,rng,{n:22,len:.06,spread:1.1,filament:'#c78d57',anther:'#a0523a',antherSize:.008,r:.04});
}

function spatheGeometry(cfg){
  const rows=20,cols=28,pos=[],col=[],idx=[];
  const cb=new THREE.Color('#b9c98f'),cm=new THREE.Color(cfg.petal),ct=new THREE.Color(cfg.light),c=new THREE.Color();
  for(let j=0;j<=rows;j++){const v=j/rows;
    for(let i=0;i<=cols;i++){const u=i/cols,th=.35+u*(TAU-.7);        // open seam at the front
      const back=Math.max(0,-Math.cos(th));                            // 1 at the back
      let r=.025+.13*Math.pow(v,1.5)+.1*Math.pow(v,4);                  // funnel that flares at the lip
      let y=v*.5+(.16*Math.pow(back,3)-.08*Math.pow(1-back,2))*Math.pow(v,3);  // slanted mouth, tall pointed back
      r+=.05*Math.pow(back,6)*Math.pow(v,5);                            // the tip curls outward
      pos.push(Math.sin(th)*r,y,Math.cos(th)*r);
      c.copy(cb).lerp(cm,Math.min(1,v*2.2)).lerp(ct,Math.max(0,v-.6));col.push(c.r,c.g,c.b);}}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const uv=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)uv.push(i/cols,j/rows);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
function calla(sys,cfg,head,rng){
  const g=sys.geo(cfg.id+'-spathe',()=>spatheGeometry(cfg));
  sys.part(g,'wax',{head,tc:.1,to:.25});
  const gS=sys.geo('spadix',()=>tint(new THREE.CapsuleGeometry(.018,.2,4,8).translate(0,.13,0),'#ffffff'));
  sys.part(gS,'solid',{head,h:.0,tc:.12,color:new THREE.Color(cfg.center).getHex()});
}

function orchid(sys,cfg,head,rng){
  // Phalaenopsis spray: 5 flat moth-like flowers along an arching stem.
  const nodes=arch(sys,head,6,.17,.26,{r:.009,color:'#4d6a3a'});
  const gSep=P(sys,cfg.id+'-sep',{length:.2,width:.11,baseP:.5,tipP:.6,cup:.15,curl:.15,base:mix(cfg.deep,cfg.petal,.3),mid:cfg.petal,tip:cfg.light,segU:6,segV:10,seed:11});
  const gPet=P(sys,cfg.id+'-pet',{length:.21,width:.26,baseP:.6,tipP:.35,cup:.1,curl:.1,base:cfg.deep,mid:cfg.petal,tip:cfg.light,edge:cfg.light,segU:8,segV:10,seed:12});
  const gLip=P(sys,cfg.id+'-lip',{length:.12,width:.11,baseP:.4,tipP:.6,cup:.9,curl:-.6,base:cfg.center,mid:cfg.deep,tip:darken(cfg.deep,.2),segU:6,segV:8,seed:13});
  nodes.slice(1).forEach((n,i)=>{
    const f=sys.sub(n,V(0,0,.03),qX(1.2,i%2?.55:-.55),i===4?.8:1.3);
    if(i===4){ball(sys,f,'#a8c27e',{s:.035});return;}
    for(let k=0;k<3;k++)sys.part(gSep,'petal',{head:f,az:Math.PI+k*TAU/3,tc:1.2,to:1.55,delay:i*.08});
    for(const sd of[-1,1])sys.part(gPet,'petal',{head:f,az:sd*1.15,h:.005,tc:1.15,to:1.5,delay:i*.08});
    sys.part(gLip,'petal',{head:f,az:0,h:.01,tc:1.0,to:1.2});
    ball(sys,f,'#f6f0d8',{h:.03,r:-.01,s:[.016,.03,.016]});
  });
}

function iris(sys,cfg,head,rng){
  const falls=P(sys,cfg.id+'-fall',{length:.42,width:.27,baseP:.4,tipP:.4,cup:.3,curl:1.4,curlP:1.6,ruffle:.04,base:'#f2e6b3',mid:cfg.petal,tip:cfg.deep,midribColor:cfg.center,spot:'#fbf4dc',spotSize:.18,segU:8,segV:16,seed:14});
  const stds=P(sys,cfg.id+'-std',{length:.38,width:.24,baseP:.4,tipP:.45,cup:.7,curl:-.35,ruffle:.06,ruffleFreq:5,base:cfg.deep,mid:cfg.petal,tip:cfg.light,segU:8,segV:14,seed:15});
  const style=P(sys,cfg.id+'-style',{length:.2,width:.08,baseP:.3,tipP:.4,cup:.5,curl:.6,base:cfg.light,mid:cfg.light,tip:cfg.petal,segU:4,segV:8,seed:16});
  for(let i=0;i<3;i++){
    sys.part(falls,'petal',{head,az:i/3*TAU,r:.02,tc:.5,to:1.25+rng()*.1});
    sys.part(stds,'petal',{head,az:i/3*TAU+TAU/6,r:.01,h:.03,tc:.08,to:.3,delay:.15});
    sys.part(style,'petal',{head,az:i/3*TAU,r:.01,h:.03,tc:.6,to:.95});
  }
}

function bluebell(sys,cfg,head,rng){
  const nodes=arch(sys,head,6,.1,.24,{r:.008,color:'#4f6d3e'});
  const g=P(sys,cfg.id+'-bell',{length:.13,width:.07,baseP:.3,tipP:.6,cup:.6,curl:1.6,curlP:4,base:cfg.deep,mid:cfg.petal,tip:cfg.light,segU:4,segV:10,seed:17});
  nodes.forEach((n,i)=>{
    const b=sys.sub(n,V(.05,0,0),qDir(V(.5,-1,.1)),1.6-i*.12);
    stem(sys,n,.05,{r:.004});
    for(let k=0;k<6;k++)sys.part(g,'petal',{head:b,az:k/6*TAU,r:.015,tc:.1,to:.18,delay:i*.07});
  });
}

function freesia(sys,cfg,head,rng){
  const nodes=arch(sys,head,6,.08,.28,{r:.008});
  const g=P(sys,cfg.id+'-fr',{length:.2,width:.15,baseP:.6,tipP:.4,cup:.7,curl:.5,curlP:3,base:mix(cfg.center,'#fff3c0',.3),mid:cfg.petal,tip:cfg.light,segU:6,segV:12,seed:18});
  const gB=P(sys,cfg.id+'-frb',{length:.13,width:.07,baseP:.6,tipP:.6,cup:1,base:'#b9c98a',mid:mix('#b9c98a',cfg.petal,.5),tip:cfg.petal,segU:4,segV:8,seed:19});
  nodes.forEach((n,i)=>{
    const f=sys.sub(n,V(0,0,.02),qDir(V(0,.55,1)),1.55-i*.12);
    if(i>3){for(let k=0;k<3;k++)sys.part(gB,'petal',{head:f,az:k/3*TAU,tc:.05});return;}
    for(let k=0;k<6;k++)sys.part(g,'petal',{head:f,az:k/6*TAU,r:.01,tc:.15,to:.55+(k%2)*.1,delay:i*.12});
  });
}

function gladiolus(sys,cfg,head,rng){
  const g=P(sys,cfg.id+'-gl',{length:.24,width:.2,baseP:.5,tipP:.45,cup:.55,curl:.45,ruffle:.06,ruffleFreq:6,base:mix(cfg.light,'#fff8e8',.4),mid:cfg.petal,tip:cfg.petal,edge:cfg.deep,edgeAmt:.25,segU:8,segV:12,seed:20});
  const gB=P(sys,cfg.id+'-glb',{length:.14,width:.06,baseP:.5,tipP:.8,cup:.8,base:'#8faa6a',mid:'#a9bf80',tip:cfg.petal,segU:4,segV:8,seed:21});
  stem(sys,head,1.0,{r:.012});
  for(let i=0;i<9;i++){
    const side=i%2?1:-1,f=sys.sub(head,V(side*.02,.08+i*.1,.03),qDir(V(side*.35,.45,1)),1-i*.06);
    if(i>5){sys.part(gB,'petal',{head:f,tc:.1});continue;}
    for(let k=0;k<6;k++)sys.part(g,'petal',{head:f,az:k/6*TAU,r:.01,tc:.2,to:.85+(k%2)*.1,delay:i*.08});
  }
}

function hyacinth(sys,cfg,head,rng){
  const g=P(sys,cfg.id+'-hy',{length:.085,width:.04,baseP:.4,tipP:.6,cup:.4,curl:1.2,base:cfg.deep,mid:cfg.petal,tip:cfg.light,segU:2,segV:5,seed:22});
  stem(sys,head,.5,{r:.018});
  for(let i=0;i<46;i++){
    const t=i/46,az=i*GOLDEN,h=.08+t*.42,rr=.07*(1-t*.35);
    const f=sys.sub(head,V(Math.sin(az)*rr,h,Math.cos(az)*rr),qDir(V(Math.sin(az),.35,Math.cos(az))),1-t*.3);
    for(let k=0;k<6;k++)sys.part(g,'petal',{head:f,az:k/6*TAU,r:.008,tc:.3,to:1.0,delay:t*.4});
  }
}

function lavender(sys,cfg,head,rng){
  const gF=sys.geo('lav-fl',()=>tint(new THREE.IcosahedronGeometry(1,0),'#ffffff'));
  const c1=new THREE.Color(cfg.deep),c2=new THREE.Color(cfg.light);
  for(let s=0;s<3;s++){
    const sp=sys.sub(head,V((s-1)*.06,0,(s%2)*.04),qDir(V((s-1)*.12,1,(s-1)*.05)),1-.08*s);
    stem(sys,sp,.75,{r:.006,color:'#7c8f6a'});
    for(let w=0;w<15;w++){const t=w/14,h=.32+t*.42;
      for(let k=0;k<6;k++){const az=k/6*TAU+w*.5,s2=.017*(1-t*.4);
        sys.part(gF,'matte',{head:sp,az,r:.022*(1-t*.3),h,s:[s2,s2*1.5,s2],tc:.4,color:c1.clone().lerp(c2,rng()*.7).getHex()});}}
  }
}

// ─────────────────────────── clusters ───────────────────────────

function hydrangea(sys,cfg,head,rng){
  const g=P(sys,cfg.id+'-hyd',{length:.085,width:.085,baseP:.45,tipP:.4,cup:.2,curl:.1,base:cfg.deep,mid:cfg.petal,tip:cfg.light,edge:cfg.light,segU:5,segV:6,seed:23});
  const c=[cfg.petal,cfg.light,mix(cfg.petal,'#c9a7e8',.35)];
  for(let i=0;i<64;i++){
    const t=Math.sqrt((i+.5)/64)*1.35,az=i*GOLDEN;
    const dir=V(Math.sin(t)*Math.sin(az),Math.cos(t),Math.sin(t)*Math.cos(az));
    const f=sys.sub(head,dir.clone().multiplyScalar(.3).add(V(0,-.12,0)),qDir(dir,rng()*TAU),.9+rng()*.25);
    const tintC=new THREE.Color(c[i%3]).lerp(new THREE.Color('#ffffff'),rng()*.15).getHex();
    for(let k=0;k<4;k++)sys.part(g,'petal',{head:f,az:k/4*TAU,r:.006,tc:.6,to:1.35,delay:rng()*.3,color:tintC});
  }
}

function forget(sys,cfg,head,rng){
  const g=P(sys,cfg.id+'-fmn',{length:.05,width:.05,baseP:.35,tipP:.35,cup:.15,base:'#ffffff',mid:cfg.petal,tip:cfg.petal,segU:3,segV:4,seed:24});
  for(let i=0;i<34;i++){
    const t=Math.sqrt((i+.5)/34)*1.2,az=i*GOLDEN;
    const dir=V(Math.sin(t)*Math.sin(az),Math.cos(t),Math.sin(t)*Math.cos(az));
    const f=sys.sub(head,dir.clone().multiplyScalar(.2),qDir(dir,rng()*TAU),.85+rng()*.3);
    if(rng()<.15){ball(sys,f,'#d4a3c8',{s:.014});continue;}
    for(let k=0;k<5;k++)sys.part(g,'petal',{head:f,az:k/5*TAU,tc:.8,to:1.45,delay:rng()*.3});
    ball(sys,f,cfg.center,{h:.008,s:.009});
  }
}

function cherry(sys,cfg,head,rng){
  const twig='#5b3a2d';
  const g=P(sys,cfg.id+'-ch',{length:.11,width:.1,baseP:.4,tipP:.35,cup:.25,curl:.1,notch:.22,base:mix(cfg.deep,'#ffffff',.2),mid:cfg.petal,tip:cfg.light,edge:'#ffffff',edgeAmt:.4,segU:6,segV:8,seed:25});
  const blossom=(n,k)=>{
    const dir=V(Math.cos(k*2.4),.55+rng()*.4,Math.sin(k*2.4));
    const f=sys.sub(n,V(0,0,0),qDir(dir,rng()*TAU),.95+rng()*.3);
    stem(sys,f,.035,{r:.003,color:'#7a4d3a'});
    const fl=sys.sub(f,V(0,.035,0),qX(0),1);
    for(let p=0;p<5;p++)sys.part(g,'petal',{head:fl,az:p/5*TAU,tc:.6,to:1.35,delay:rng()*.4});
    stamens(sys,fl,rng,{n:10,len:.05,spread:.55,filament:'#fff0f4',anther:'#e0b64a',antherSize:.005});
  };
  for(let br=0;br<2;br++){
    const base=sys.sub(head,V(0,0,0),qX(br?.55:-.35,br*2.2),1);
    const nodes=arch(sys,base,5,.12,.22*(br?1:-1),{r:.013-br*.003,color:twig,twist:.25});
    nodes.forEach((n,i)=>{const k=1+Math.floor(rng()*2);for(let j=0;j<k;j++)blossom(n,i*3+j+br);});
  }
}

function sweetpea(sys,cfg,head,rng){
  const nodes=arch(sys,head,5,.1,.2,{r:.008});
  const gStd=P(sys,cfg.id+'-std',{length:.18,width:.26,baseP:.45,tipP:.3,cup:-.15,curl:.3,ruffle:.08,ruffleFreq:5,base:mix(cfg.light,'#ffffff',.3),mid:cfg.petal,tip:cfg.petal,edge:cfg.deep,edgeAmt:.3,segU:8,segV:10,seed:26});
  const gW=P(sys,cfg.id+'-wing',{length:.12,width:.12,baseP:.5,tipP:.4,cup:.5,curl:.2,ruffle:.05,base:cfg.light,mid:cfg.petal,tip:cfg.petal,segU:6,segV:8,seed:27});
  const gK=P(sys,cfg.id+'-keel',{length:.08,width:.07,baseP:.5,tipP:.6,cup:1.1,curl:-.3,base:cfg.light,mid:mix(cfg.light,'#ffffff',.3),tip:cfg.light,segU:4,segV:6,seed:28});
  nodes.forEach((n,i)=>{
    const f=sys.sub(n,V(0,0,.02),qDir(V(i%2?.4:-.4,.4,1)),1.6-i*.12);
    sys.part(gStd,'petal',{head:f,az:Math.PI,r:.005,tc:-.2,to:.15,delay:i*.1});
    for(const sd of[-1,1])sys.part(gW,'petal',{head:f,az:sd*.9,h:.01,tc:.6,to:.95});
    sys.part(gK,'petal',{head:f,az:0,h:.012,tc:.9,to:1.15});
  });
}

// ─────────────────────────── many-petalled heads ───────────────────────────

function spiralHead(sys,cfg,head,rng,o){
  const p={n:60,len:.3,width:.22,cup:.8,curl:-.2,tipP:.4,baseP:.5,ruffle:.01,ruffleFreq:5,serrate:0,tilt0:.05,tilt1:1.4,open0:.15,open1:1.5,r0:.005,r1:.05,size0:.35,size1:1,mat:'petal',centerCol:null,variants:2,...o};
  const g=[];for(let v=0;v<p.variants;v++)g.push(P(sys,cfg.id+'-sp'+v,{length:p.len,width:p.width*(1+v*.08),baseP:p.baseP,tipP:p.tipP,cup:p.cup-v*.15,curl:p.curl+v*.15,ruffle:p.ruffle,ruffleFreq:p.ruffleFreq,serrate:p.serrate,serrateFreq:p.serrateFreq||10,wobble:.03,base:p.base||cfg.deep,mid:cfg.petal,tip:cfg.light,edge:p.edge||cfg.light,edgeAmt:.3,segU:8,segV:12,seed:30+v}));
  for(let i=0;i<p.n;i++){
    const t=i/(p.n-1),v=Math.min(p.variants-1,Math.floor(t*p.variants));
    const sz=p.size0+(p.size1-p.size0)*Math.pow(t,.6);
    sys.part(g[v],p.mat,{head,az:i*GOLDEN+rng()*.08,r:p.r0+(p.r1-p.r0)*t,h:.05*(1-t),
      tc:p.tilt0+(p.tilt1-p.tilt0)*Math.pow(t,1.4),to:p.open0+(p.open1-p.open0)*Math.pow(t,1.2),delay:.25*(1-t),roll:(rng()-.5)*.15,s:sz});
  }
  if(p.centerCol)ball(sys,head,p.centerCol,{h:.05,s:[.04,.03,.04]});
}

const carnation=(s,c,h,r)=>{spiralHead(s,c,h,r,{n:48,len:.3,width:.3,cup:.45,curl:.25,tipP:.25,ruffle:.12,ruffleFreq:11,serrate:.22,serrateFreq:12,tilt0:.2,tilt1:1.0,open0:.35,open1:1.4,r1:.03,size0:.6});
  const g=s.geo('calyx',()=>tint(new THREE.CylinderGeometry(.075,.05,.22,12,1,true).translate(0,-.1,0),'#6f9a66'));s.part(g,'leaf',{head:h});};
const ranunculus=(s,c,h,r)=>spiralHead(s,c,h,r,{n:70,len:.2,width:.24,cup:1.05,curl:-.15,tipP:.3,tilt0:.08,tilt1:1.05,open0:.2,open1:1.35,r1:.06,size0:.45,centerCol:'#5f7f3a'});
const gardenia=(s,c,h,r)=>spiralHead(s,c,h,r,{n:20,len:.32,width:.22,cup:.25,curl:.15,tipP:.55,tilt0:.15,tilt1:.9,open0:.3,open1:1.5,r1:.04,size0:.5,mat:'wax',variants:1});
const dahlia=(s,c,h,r)=>spiralHead(s,c,h,r,{n:96,len:.34,width:.15,cup:1.45,curl:.08,tipP:.55,tilt0:.08,tilt1:1.35,open0:.12,open1:1.6,r1:.06,size0:.3,base:c.deep});
const camellia=(s,c,h,r)=>{spiralHead(s,c,h,r,{n:44,len:.3,width:.26,cup:.4,curl:.05,tipP:.3,tilt0:.15,tilt1:1.2,open0:.25,open1:1.5,r1:.05,size0:.4,mat:'wax'});};
const chrysanthemum=(s,c,h,r)=>spiralHead(s,c,h,r,{n:120,len:.3,width:.08,cup:1.2,curl:-.6,tipP:.45,tilt0:.05,tilt1:1.3,open0:.1,open1:1.75,r1:.05,size0:.35});

function zinnia(sys,cfg,head,rng){
  const g=[0,1].map(v=>P(sys,cfg.id+'-z'+v,{length:.24,width:.15,baseP:.35,tipP:.25,cup:.25,curl:.15,ruffle:.02,base:cfg.deep,mid:cfg.petal,tip:cfg.light,segU:6,segV:8,seed:50+v}));
  for(let row=0;row<5;row++){const n=16-row;for(let i=0;i<n;i++)sys.part(g[row%2],'petal',{head,az:i/n*TAU+row*.3,r:.08-row*.012,h:row*.025,tc:.5,to:1.5-row*.18,delay:row*.08,s:1-row*.1});}
  rayFlowerCenter(sys,head,rng,{disc:.06,dome:.03,n:60,inner:'#6b3b22',outer:cfg.center,star:'#f4d23e'});
}
function rayFlowerCenter(sys,head,rng,{disc,dome,n,inner,outer,star}){
  const gFl=sys.geo('floret',()=>tint(new THREE.IcosahedronGeometry(1,1),'#ffffff'));
  for(let k=0;k<n;k++){const t=Math.sqrt((k+.5)/n),c=new THREE.Color(inner).lerp(new THREE.Color(outer),t);if(t>.7&&rng()<.5)c.set(star);
    sys.part(gFl,'solid',{head,az:k*GOLDEN,r:disc*t,h:.06+dome*(1-t*t),s:.011,color:c.getHex()});}
}

function poppy(sys,cfg,head,rng){
  const g=[0,1].map(v=>P(sys,cfg.id+'-pp'+v,{length:.44,width:.58,baseP:.4,tipP:.3,cup:.6,curl:-.05,ruffle:.07,ruffleFreq:8,wobble:.07,base:cfg.deep,mid:cfg.petal,tip:cfg.light,spot:cfg.center,spotSize:.2,segU:12,segV:14,seed:52+v}));
  for(let i=0;i<4;i++)sys.part(g[i%2],'petal',{head,az:i/4*TAU+(i%2)*.15,r:.02,h:i%2*.01,tc:.35,to:1.0+rng()*.12,delay:i%2*.1});
  ball(sys,head,'#8ea86a',{h:.08,s:[.06,.055,.06]});
  const gStar=sys.geo('pp-cap',()=>tint(new THREE.CylinderGeometry(.065,.06,.015,8),'#3e3a2e'));sys.part(gStar,'solid',{head,h:.135});
  stamens(sys,head,rng,{n:40,len:.1,spread:.8,filament:'#1d1a1c',anther:'#2b2633',antherSize:.008,r:.04,h:.02});
}

function anemone(sys,cfg,head,rng){
  const g=[0,1].map(v=>P(sys,cfg.id+'-an'+v,{length:.33,width:.3,baseP:.4,tipP:.3,cup:.3,curl:.05,ruffle:.02,base:mix(cfg.deep,'#ffffff',.15),mid:cfg.petal,tip:cfg.light,segU:10,segV:12,seed:54+v}));
  for(let i=0;i<6;i++)sys.part(g[i%2],'petal',{head,az:i/6*TAU+rng()*.1,r:.02,h:(i%2)*.01,tc:.5,to:1.25+rng()*.1,delay:(i%2)*.1});
  ball(sys,head,cfg.center,{h:.03,s:[.055,.04,.055]});
  stamens(sys,head,rng,{n:44,len:.075,spread:.95,filament:'#2a2230',anther:'#16121a',antherSize:.007,r:.05,h:.01});
}

function bird(sys,cfg,head,rng){
  const f=sys.sub(head,V(0,0,0),qX(1.25),1.35);
  const gS=P(sys,'bop-spathe',{length:.66,width:.16,baseP:.4,tipP:1.2,cup:1.5,curl:.18,base:'#3d5b3c',mid:'#4f6b53',tip:'#7e5a62',edge:'#b0475a',edgeAmt:.5,segU:8,segV:18,seed:56});
  sys.part(gS,'leaf',{head:f,tc:-.05});
  const gO=P(sys,cfg.id+'-or',{length:.5,width:.1,baseP:.4,tipP:1.1,cup:.6,curl:-.2,base:cfg.deep,mid:cfg.petal,tip:cfg.light,segU:6,segV:14,seed:57});
  const gB=P(sys,'bop-blue',{length:.4,width:.06,baseP:.3,tipP:1.2,cup:.9,curl:-.1,base:'#2d3f9a',mid:'#3f58c4',tip:'#6f86e6',segU:4,segV:12,seed:58});
  for(let i=0;i<3;i++)sys.part(gO,'petal',{head:f,h:.4,r:.0,az:0,tc:-.9-i*.28,to:-1.05-i*.32,yaw:(i-1)*.3,s:1-i*.08,delay:i*.15});
  sys.part(gB,'petal',{head:f,h:.4,az:0,tc:-1.05,to:-1.25,yaw:.1});
}

// ─────────────────────────── registry ───────────────────────────

const daisyCfg=(o)=>(s,c,h,r)=>rayFlower(s,c,h,r,o);

/** vis: on-screen head size; gyp/euc: filler counts; leaf: foliage type. */
export const SPECIES={
  peony:{build:peony,diameter:1.15,vis:.9,gyp:4,euc:8},
  rose:{build:rose,diameter:.78,vis:.62,gyp:9,euc:6,leaf:'serr'},
  sunflower:{build:daisyCfg({}),diameter:1.35,vis:1.0,gyp:0,euc:9},
  lily:{build:lily,diameter:1.1,vis:.78,gyp:3,euc:8},
  tulip:{build:tulip,diameter:.55,vis:.55,gyp:0,euc:4,leaf:'strap'},
  orchid:{build:orchid,diameter:1.0,vis:.72,gyp:2,euc:6},
  daisy:{build:daisyCfg({rays:28,rayLen:.3,rayWidth:.075,disc:.09,dome:.04,florets:150,discInner:'#d9a92a',discMid:'#f3c64f',discOuter:'#e6b23a',pollen:'#f7dc6b',rings:2,bracts:false}),diameter:.75,vis:.55,gyp:6,euc:6},
  hydrangea:{build:hydrangea,diameter:.95,vis:.95,gyp:0,euc:7},
  lavender:{build:lavender,diameter:.4,vis:.34,gyp:0,euc:5},
  cherry:{build:cherry,diameter:.75,vis:.75,gyp:0,euc:0},
  iris:{build:iris,diameter:.85,vis:.75,gyp:3,euc:6,leaf:'strap'},
  carnation:{build:carnation,diameter:.62,vis:.55,gyp:7,euc:5},
  gerbera:{build:daisyCfg({rays:34,rayLen:.36,rayWidth:.1,disc:.11,dome:.025,florets:160,discInner:'#2f241e',discMid:'#54352a',discOuter:'#7a4a12',pollen:'#f2c544',rings:2,bracts:false}),diameter:.95,vis:.72,gyp:3,euc:7},
  magnolia:{build:magnolia,diameter:.9,vis:.7,gyp:0,euc:8,leaf:'glossy'},
  ranunculus:{build:ranunculus,diameter:.62,vis:.6,gyp:5,euc:6},
  gardenia:{build:gardenia,diameter:.75,vis:.65,gyp:0,euc:4,leaf:'glossy'},
  dahlia:{build:dahlia,diameter:.95,vis:.8,gyp:3,euc:7},
  poppy:{build:poppy,diameter:.95,vis:.8,gyp:3,euc:6},
  freesia:{build:freesia,diameter:.7,vis:.6,gyp:4,euc:6},
  anemone:{build:anemone,diameter:.75,vis:.68,gyp:3,euc:7},
  calla:{build:calla,diameter:.5,vis:.5,gyp:0,euc:4,leaf:'strap'},
  gladiolus:{build:gladiolus,diameter:.6,vis:.6,gyp:0,euc:5,leaf:'strap'},
  hyacinth:{build:hyacinth,diameter:.45,vis:.45,gyp:0,euc:5,leaf:'strap'},
  sweetpea:{build:sweetpea,diameter:.6,vis:.55,gyp:5,euc:5},
  camellia:{build:camellia,diameter:.85,vis:.72,gyp:0,euc:6,leaf:'glossy'},
  zinnia:{build:zinnia,diameter:.75,vis:.66,gyp:3,euc:6},
  forget:{build:forget,diameter:.5,vis:.48,gyp:0,euc:5},
  chrysanthemum:{build:chrysanthemum,diameter:.85,vis:.7,gyp:3,euc:6},
  bird:{build:bird,diameter:.7,vis:.8,gyp:0,euc:4,leaf:'paddle'},
  bluebell:{build:bluebell,diameter:.6,vis:.42,gyp:4,euc:5},
};

// ─────────────────────────── living behaviour ───────────────────────────
// closesAtNight: how far the bloom folds shut after dark (0 = stays open, 1 = fully).
// nightTight: how far past the bud pose the closed petals tuck in (daisy rays fold right up over the disc).
// tracksSun: the largest turn (radians) the head makes toward the sun (heliotropic heads).
const TRAITS={
  tulip:{closesAtNight:1,nightTight:.55},
  poppy:{closesAtNight:.9,nightTight:.6},
  daisy:{closesAtNight:1,nightTight:.7,tracksSun:.22},
  anemone:{closesAtNight:1,nightTight:.6,tracksSun:.15},
  magnolia:{closesAtNight:.7,nightTight:.35},
  sunflower:{tracksSun:.5},
  gerbera:{tracksSun:.3},
  zinnia:{tracksSun:.16},
};
for(const id in SPECIES)Object.assign(SPECIES[id],{closesAtNight:0,nightTight:.35,tracksSun:0},TRAITS[id]||{});

export function speciesFor(cfg){return cfg&&cfg.species||SPECIES[cfg.id]||SPECIES.peony;}
