// Draw your own flower: Nesa draws one petal outline, picks colours, petal count and a name,
// and a real 3D flower is grown from her drawing (usable in the garden and in any bouquet).
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {FlowerSystem,GOLDEN,lighten,darken,sepals} from './flowers.js';
import {petalGeometry,seeded,swayUniforms} from './geometry.js';

// ───────────── Editable texts (Persian, the giver talking to Nesa) ─────────────
const TEXT={
  title:'گل خودتو بکش',
  hint:'با انگشتت دور یه گلبرگ رو بکش، از پایین شروع کن. بقیه‌ش با من!',
  again:'از نو',
  color:'رنگ گلبرگ',
  center:'رنگ وسط گل',
  count:'تعداد گلبرگ‌ها',
  name:'اسمش چی باشه؟',
  namePh:'مثلاً گلِ نسا',
  defaultName:'گلِ نسا',
  save:'بکارش توی باغچه',
  needPetal:'اول یه گلبرگ بکش، بعد بکارش 🌱',
  saved:'کاشته شد! برو تو باغچه ببینش',
  close:'بستن',
};
const PALETTE=['#f4a7c0','#f7c3a1','#f3dc8a','#b9dfae','#a9cdf0','#c7b2ec','#fbf2ee','#ec8f97'];
const CENTERS=['#f3c64f','#8a5a2e','#2f2833','#f6efe0','#e98aa8'];
const KEY='daily-nesa-drawn',MAX=20,NPTS=48;
const TAU=Math.PI*2;

// The faint guide: a classic petal, base at the bottom.
const GUIDE=(()=>{const p=[];for(let i=0;i<NPTS;i++){const t=i/NPTS*TAU;const y=(1-Math.cos(t))/2;const w=.34*Math.sin(t)*Math.pow(Math.sin(Math.PI*y),.55)*(1+.25*y);p.push([+w.toFixed(3),+y.toFixed(3)]);}return p;})();

// ───────────── storage ─────────────
export function listDrawn(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(d=>d&&Array.isArray(d.points)&&d.points.length>5):[];}catch{return[];}}
function saveDrawn(d){const a=listDrawn().filter(x=>x.id!==d.id);a.push(d);while(a.length>MAX)a.shift();try{localStorage.setItem(KEY,JSON.stringify(a));}catch{}return a;}
export function deleteDrawn(id){const a=listDrawn().filter(x=>x.id!==id);try{localStorage.setItem(KEY,JSON.stringify(a));}catch{}return a;}

// ───────────── outline → petal ─────────────
/** Resamples a free-hand stroke (canvas px) into NPTS evenly spaced points, normalised: base at y=0, top at y=1, x centred. */
function normalizeStroke(pts){
  if(pts.length<6)return null;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const [x,y] of pts){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  const h=maxY-minY,w=maxX-minX;if(h<30||w<12)return null;
  // Even spacing along the closed outline.
  const closed=pts.concat([pts[0]]),seg=[];let L=0;
  for(let i=1;i<closed.length;i++){const d=Math.hypot(closed[i][0]-closed[i-1][0],closed[i][1]-closed[i-1][1]);seg.push(d);L+=d;}
  const out=[];let i=0,acc=0;
  for(let k=0;k<NPTS;k++){const target=k/NPTS*L;
    while(i<seg.length-1&&acc+seg[i]<target){acc+=seg[i];i++;}
    const t=seg[i]?(target-acc)/seg[i]:0,a=closed[i],b=closed[i+1];
    out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  // Very wide drawings are narrowed a little so the flower still reads as a flower.
  const sx=w/h>1.3?1.3*h/w:1,cx=(minX+maxX)/2;
  return out.map(([x,y])=>[+((x-cx)/h*sx).toFixed(3),+((maxY-y)/h).toFixed(3)]);
}
/** Half-widths along the petal: returns v → [left,right] (in units of the petal length) for petalGeometry({shape}). */
export function petalProfile(points,N=32){
  const Ls=[],Rs=[],n=points.length;
  for(let j=0;j<=N;j++){const y=Math.min(.995,Math.max(.005,j/N));let lo=Infinity,hi=-Infinity;
    for(let i=0;i<n;i++){const a=points[i],b=points[(i+1)%n];
      if((a[1]-y)*(b[1]-y)<=0&&a[1]!==b[1]){const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);lo=Math.min(lo,x);hi=Math.max(hi,x);}}
    if(lo===Infinity){lo=0;hi=0;}
    Ls.push(-lo);Rs.push(hi);}
  // Smooth the hand wobble, pinch the base and the tip.
  const sm=a=>a.map((v,i)=>(a[Math.max(0,i-1)]+2*v+a[Math.min(a.length-1,i+1)])/4);
  const L=sm(sm(Ls)),R=sm(sm(Rs));
  for(let j=0;j<=N;j++){const v=j/N,pin=Math.min(1,v*6)*.85+.15,tip=Math.min(1,(1-v)*14);const f=pin*tip;
    const c=(R[j]-L[j])/2,h=(R[j]+L[j])/2*f;L[j]=h-c;R[j]=h+c;}
  return v=>{const x=Math.max(0,Math.min(1,v))*N,i=Math.min(N-1,Math.floor(x)),t=x-i;return[L[i]+(L[i+1]-L[i])*t,R[i]+(R[i+1]-R[i])*t];};
}

/** A species-like description for a drawn flower: plugs into FlowerSystem, the garden and buildBouquet (via drawnCfg). */
export function drawnSpecies(data){
  const prof=petalProfile(data.points);
  const count=Math.max(5,Math.min(12,data.count|0||6));
  const petal=data.color||PALETTE[0],light=lighten(petal,.42),deep=darken(petal,.2),center=data.center||CENTERS[0];
  // Wider petals sit flatter; many petals overlap more, so they cup a little more.
  let maxW=0;for(let j=0;j<=20;j++){const [l,r]=prof(j/20);maxW=Math.max(maxW,l+r);}
  const cup=.25+Math.min(.5,maxW*.45)+count*.015;
  return{diameter:.95,vis:.62,gyp:4,euc:6,closesAtNight:0,nightTight:.35,tracksSun:0,
    build(sys,cfg,head,rng){
      const k='drawn-'+data.id;
      const gO=sys.geo(k+'-o',()=>petalGeometry({length:.42,shape:prof,cup,curl:.28,curlP:2.2,ruffle:.008,wobble:.025,base:deep,mid:petal,tip:light,edge:light,edgeAmt:.3,segU:8,segV:16,seed:61}));
      const gI=sys.geo(k+'-i',()=>petalGeometry({length:.32,shape:prof,cup:cup+.3,curl:-.12,wobble:.02,base:deep,mid:petal,tip:lighten(petal,.25),segU:6,segV:12,seed:62}));
      for(let i=0;i<count;i++)sys.part(gO,'petal',{head,az:i/count*TAU+rng()*.05,r:.03,tc:.4,to:1.28+(rng()-.5)*.12,roll:(rng()-.5)*.12,s:.95+rng()*.1});
      for(let i=0;i<count;i++)sys.part(gI,'petal',{head,az:(i+.5)/count*TAU+rng()*.05,r:.02,h:.016,tc:.16,to:.78+(rng()-.5)*.1,delay:.15,roll:(rng()-.5)*.15,s:.92+rng()*.1});
      // A domed centre of tiny florets.
      const gFl=sys.geo('floret',()=>{const g=new THREE.IcosahedronGeometry(1,1);const n=g.attributes.position.count,a=new Float32Array(n*3).fill(1);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;});
      const c0=new THREE.Color(center),c1=new THREE.Color(center).lerp(new THREE.Color('#fff4c8'),.35),c=new THREE.Color();
      for(let i=0;i<46;i++){const t=Math.sqrt((i+.5)/46);c.copy(c0).lerp(c1,t>.7&&rng()<.5?1:t*.4);
        sys.part(gFl,'solid',{head,az:i*GOLDEN,r:.065*t,h:.035+.03*(1-t*t),s:.012,color:c.getHex()});}
      sepals(sys,head,rng,{n:5,len:.15,tilt:2.1});
    }};
}
/** A flower cfg (like data.js entries) for a drawn flower; buildBouquet(drawnCfg(d)) works too. */
export function drawnCfg(data){
  const petal=data.color||PALETTE[0];
  return{id:'drawn-'+data.id,fa:data.name||TEXT.defaultName,en:data.name||'Drawn',shape:'drawn',petal,light:lighten(petal,.42),deep:darken(petal,.2),center:data.center||CENTERS[0],species:drawnSpecies(data)};
}
/** A single drawn flower, open, pointing up at the origin. Returns a THREE.Group (userData.system = its FlowerSystem). */
export function buildDrawnFlower(data,{scale=1,open=1,seed=7}={}){
  const sp=drawnSpecies(data),cfg=drawnCfg(data),rng=seeded(seed);
  const sys=new FlowerSystem();
  const h=sys.addHead(new THREE.Vector3(),new THREE.Vector3(0,1,0),scale*sp.vis/sp.diameter,0);
  sys.markFlower(h,sp.vis*.5*scale,rng,sp);sp.build(sys,cfg,h,rng);
  const g=new THREE.Group();sys.build(g);sys.setOpen(open);sys.tick(0);
  g.userData.system=sys;g.userData.dispose=()=>{for(const x of sys.geos.values())x.dispose();for(const m of sys.mats.values())m.dispose();};
  return g;
}

// ───────────── the sheet ─────────────
let cssDone=false;
function css(){if(cssDone)return;cssDone=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/drawflower.css',import.meta.url).href;document.head.appendChild(l);}
const fa=n=>Number(n).toLocaleString('fa-IR');

/** Opens the drawing sheet. onSave(data) is called with the saved {id,name,points,color,center,count,created}. Returns {close}. */
export function openDrawFlower({onSave,onClose}={}){
  css();
  const state={points:null,color:PALETTE[0],center:CENTERS[0],count:6,name:''};
  const back=document.createElement('div');back.className='df-back';
  back.innerHTML=`<div class="df-sheet" role="dialog" aria-label="${TEXT.title}" dir="rtl">
    <div class="df-head"><h3>${TEXT.title}</h3><button class="df-x" aria-label="${TEXT.close}">✕</button></div>
    <div class="df-preview"><canvas></canvas></div>
    <div class="df-pad"><canvas></canvas><p class="df-hint">${TEXT.hint}</p><button class="df-again">${TEXT.again}</button></div>
    <div class="df-row"><span class="df-lab">${TEXT.color}</span><div class="df-sw df-petal"></div></div>
    <div class="df-row"><span class="df-lab">${TEXT.center}</span><div class="df-sw df-center"></div></div>
    <div class="df-row"><span class="df-lab">${TEXT.count}</span><input type="range" min="5" max="12" step="1" value="6" class="df-count"><b class="df-num">${fa(6)}</b></div>
    <div class="df-row df-namerow"><input class="df-name" maxlength="24" placeholder="${TEXT.namePh}" aria-label="${TEXT.name}"></div>
    <button class="df-save">${TEXT.save}</button>
    <div class="df-toast" aria-live="polite"></div>
  </div>`;
  document.body.appendChild(back);
  const $=s=>back.querySelector(s);
  requestAnimationFrame(()=>back.classList.add('df-in'));

  // Swatches.
  const sw=(box,list,key)=>{list.forEach(c=>{const b=document.createElement('button');b.style.setProperty('--c',c);b.setAttribute('aria-label',c);if(state[key]===c)b.classList.add('on');
    b.onclick=()=>{state[key]=c;box.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));redrawPad();rebuild();};box.appendChild(b);});};
  sw($('.df-petal'),PALETTE,'color');sw($('.df-center'),CENTERS,'center');
  $('.df-count').oninput=e=>{state.count=+e.target.value;$('.df-num').textContent=fa(state.count);rebuild();};
  $('.df-name').oninput=e=>{state.name=e.target.value;};

  // ── drawing pad ──
  const pad=$('.df-pad canvas'),pctx=pad.getContext('2d');let PW=300,PH=240,dpr=Math.min(2,devicePixelRatio||1);
  function sizePad(){const r=pad.getBoundingClientRect();PW=r.width||300;PH=r.height||240;pad.width=PW*dpr;pad.height=PH*dpr;pctx.setTransform(dpr,0,0,dpr,0,0);redrawPad();}
  let stroke=null;
  const toPad=(pts)=>{const s=PH*.82;return pts.map(([x,y])=>[PW/2+x*s,PH*.92-y*s]);};
  function path(pts){pctx.beginPath();pts.forEach(([x,y],i)=>i?pctx.lineTo(x,y):pctx.moveTo(x,y));}
  function redrawPad(){
    pctx.clearRect(0,0,PW,PH);
    // Guide, base dot.
    pctx.save();pctx.setLineDash([5,7]);pctx.strokeStyle='rgba(51,38,58,.18)';pctx.lineWidth=1.5;path(toPad(GUIDE));pctx.closePath();pctx.stroke();pctx.restore();
    pctx.fillStyle='rgba(51,38,58,.25)';pctx.beginPath();pctx.arc(PW/2,PH*.92,3.5,0,TAU);pctx.fill();
    const pts=stroke||(state.points&&toPad(state.points));
    if(pts&&pts.length>1){path(pts);if(!stroke){pctx.closePath();pctx.fillStyle=state.color+'aa';pctx.fill();}
      pctx.strokeStyle='#b0577c';pctx.lineWidth=2.6;pctx.lineJoin=pctx.lineCap='round';pctx.stroke();}
  }
  pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);const r=pad.getBoundingClientRect();stroke=[[e.clientX-r.left,e.clientY-r.top]];redrawPad();});
  pad.addEventListener('pointermove',e=>{if(!stroke)return;const r=pad.getBoundingClientRect();const p=[e.clientX-r.left,e.clientY-r.top],q=stroke[stroke.length-1];
    if(Math.hypot(p[0]-q[0],p[1]-q[1])>2.5){stroke.push(p);redrawPad();}});
  const up=()=>{if(!stroke)return;const s=stroke;stroke=null;const n=normalizeStroke(s.map(([x,y])=>[x,y]));
    if(n){state.points=n;rebuild();}else toast(TEXT.hint);redrawPad();};
  pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);
  $('.df-again').onclick=()=>{state.points=null;stroke=null;redrawPad();rebuild();};

  // ── live 3D preview (its own small renderer, released on close) ──
  const pc=$('.df-preview canvas');
  const renderer=new THREE.WebGLRenderer({canvas:pc,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.1;
  const scene=new THREE.Scene();const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.6;
  scene.add(new THREE.HemisphereLight(0xfff4ee,0x6a5060,.9));const key=new THREE.DirectionalLight(0xfff0e2,2.2);key.position.set(2,5,4);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffc6d6,1.4);rim.position.set(-2,3,-4);scene.add(rim);
  const cam=new THREE.PerspectiveCamera(30,2,.05,20);cam.position.set(0,1.02,.72);cam.lookAt(0,.04,0);
  const holder=new THREE.Group();scene.add(holder);
  let flower=null,timer=0,bloomT=0;
  function rebuild(){clearTimeout(timer);timer=setTimeout(()=>{
    if(flower){holder.remove(flower);flower.userData.dispose();}
    flower=buildDrawnFlower({id:'preview',points:state.points||GUIDE,color:state.color,center:state.center,count:state.count},{open:.3,scale:1.35});
    holder.add(flower);bloomT=0;},60);}
  function sizePreview(){const r=pc.getBoundingClientRect();renderer.setSize(r.width||300,r.height||150,false);cam.aspect=(r.width||300)/(r.height||150);cam.updateProjectionMatrix();}
  const clock=new THREE.Clock();let alive=true;
  renderer.setAnimationLoop(()=>{if(!alive)return;const dt=Math.min(.05,clock.getDelta());holder.rotation.y+=dt*.5;
    if(flower&&bloomT<1){bloomT=Math.min(1,bloomT+dt*.8);const s=flower.userData.system;s.setOpen(.3+.7*(1-Math.pow(1-bloomT,3)));s.tick(0);}
    renderer.render(scene,cam);});
  const onResize=()=>{sizePad();sizePreview();};
  window.addEventListener('resize',onResize);
  requestAnimationFrame(()=>{onResize();rebuild();});

  // ── toast, save, close ──
  let tt=0;function toast(m){const t=$('.df-toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2200);}
  $('.df-save').onclick=()=>{
    if(!state.points){toast(TEXT.needPetal);return;}
    const d={id:Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),name:(state.name||'').trim()||TEXT.defaultName,
      points:state.points,color:state.color,center:state.center,count:state.count,created:new Date().toISOString()};
    saveDrawn(d);toast(TEXT.saved);$('.df-save').disabled=true;
    try{onSave&&onSave(d);}catch(e){console.error(e);}
    setTimeout(close,1100);
  };
  const onKey=e=>{if(e.key==='Escape')close();};
  document.addEventListener('keydown',onKey);
  $('.df-x').onclick=()=>close();
  back.addEventListener('pointerdown',e=>{if(e.target===back)close();});
  let closed=false;
  function close(){if(closed)return;closed=true;alive=false;
    window.removeEventListener('resize',onResize);document.removeEventListener('keydown',onKey);clearTimeout(timer);
    back.classList.remove('df-in');
    setTimeout(()=>{renderer.setAnimationLoop(null);if(flower)flower.userData.dispose();scene.environment?.dispose();pm.dispose();renderer.dispose();renderer.forceContextLoss();back.remove();onClose&&onClose();},380);}
  return{close};
}
