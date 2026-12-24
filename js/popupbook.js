// The 3D pop-up book: one spread per day. Pages turn by dragging (the paper bends as it lifts),
// and on each spread a cut-paper scene of that day's flower rises out of the fold.
// The book reads right-to-left like a Persian book: drag the left page over to the right for the next day.
import * as THREE from 'three';
import {BOOK_TEXT} from './texts-worlds.js';

let cssDone=false;
export function worldsCSS(){
  if(cssDone)return;cssDone=true;
  const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/worlds.css',import.meta.url).href;document.head.appendChild(l);
}

const PW=1.3,PH=1.8;            // one page (x by z), in scene units
const SEG=28;                   // segments across the turning sheet
const fa=n=>Number(n).toLocaleString('fa-IR');
const faDate=k=>{try{return new Date(k+'T12:00:00').toLocaleDateString('fa-IR',{day:'numeric',month:'long',year:'numeric'});}catch{return'';}};
const clamp01=v=>v<0?0:v>1?1:v;
const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;

// ─────────────────────────── drawing helpers ───────────────────────────
function rnd(seed){let x=seed|0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return((x>>>0)%10000)/10000;};}
function wrapLines(x,text,maxW){
  const words=String(text).split(/\s+/);const lines=[];let cur='';
  for(const w of words){const t=cur?cur+' '+w:w;if(x.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;}else cur=t;}
  if(cur)lines.push(cur);return lines;
}
function paper(x,w,h,side,seed){
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fbf5ea');g.addColorStop(1,'#f1e6d4');x.fillStyle=g;x.fillRect(0,0,w,h);
  const r=rnd(seed);
  for(let i=0;i<w*1.2;i++){x.fillStyle=r()<.5?'rgba(120,90,60,.05)':'rgba(255,255,255,.25)';x.fillRect(r()*w,r()*h,1+r()*1.5,1+r()*1.5);}
  // Gutter shadow on the spine side, soft darkening at the outer edge.
  const sp=side==='left'?w:0;const gs=x.createLinearGradient(sp,0,side==='left'?w*.82:w*.18,0);
  gs.addColorStop(0,'rgba(90,60,40,.28)');gs.addColorStop(1,'rgba(90,60,40,0)');x.fillStyle=gs;x.fillRect(0,0,w,h);
  const op=side==='left'?0:w;const go=x.createLinearGradient(op,0,side==='left'?w*.06:w*.94,0);go.addColorStop(0,'rgba(120,85,50,.12)');go.addColorStop(1,'rgba(120,85,50,0)');
  x.fillStyle=go;x.fillRect(0,0,w,h);
}
function sprig(x,cx,cy,len,ang,col){
  x.save();x.translate(cx,cy);x.rotate(ang);x.strokeStyle=col;x.fillStyle=col;x.lineWidth=len*.03;x.lineCap='round';
  x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.5,-len*.1,len,0);x.stroke();
  for(let i=1;i<6;i++){const t=i/6,s=len*.12*(1-t*.5);for(const d of[-1,1]){x.save();x.translate(len*t,-len*.05*Math.sin(t*Math.PI));x.rotate(d*.8);
    x.beginPath();x.ellipse(s*.5,0,s*.5,s*.2,0,0,7);x.fill();x.restore();}}
  x.restore();
}
// Draws a cut-paper shape: a white paper edge first, then the colour.
function cut(x,path,fill,edge=6){
  x.save();path(x);x.lineJoin='round';x.lineWidth=edge;x.strokeStyle='#fffaf2';x.stroke();x.fillStyle=fill;x.fill();x.restore();
}
function shade(hex,k){const c=new THREE.Color(hex);if(k>0)c.lerp(new THREE.Color(1,1,1),k);else c.multiplyScalar(1+k);return'#'+c.getHexString();}

// The flower head, by shape, as layered cut paper.
function drawHead(x,cfg,cx,cy,R){
  const s=cfg.shape,P=cfg.petal,L=cfg.light,D=cfg.deep,C=cfg.center;
  const ring=(n,r,pw,ph,col,off=0)=>{for(let i=0;i<n;i++){const a=off+i/n*Math.PI*2;
    cut(x,c=>{c.beginPath();c.ellipse(cx+Math.cos(a)*r,cy+Math.sin(a)*r,ph,pw,a,0,7);},col,4);}};
  const disc=(r,col)=>cut(x,c=>{c.beginPath();c.arc(cx,cy,r,0,7);},col,4);
  if(s==='daisy'||s==='sunflower'){
    const n=s==='sunflower'?22:18;ring(n,R*.55,R*.1,R*.42,P);ring(n,R*.5,R*.07,R*.3,L,Math.PI/n);
    disc(s==='sunflower'?R*.38:R*.24,C);
    if(s==='sunflower'){x.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<60;i++){const a=i*2.4,r=Math.sqrt(i/60)*R*.34;x.beginPath();x.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r,R*.018,0,7);x.fill();}}
  }else if(s==='peony'||s==='rose'||s==='ruffle'){
    ring(7,R*.48,R*.34,R*.5,D);ring(7,R*.36,R*.3,R*.42,P,.4);ring(6,R*.22,R*.24,R*.3,L,.9);
    if(s==='rose'){x.strokeStyle=D;x.lineWidth=R*.04;x.beginPath();for(let a=0;a<12;a+=.2){const r=R*.02*a;x.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}x.stroke();}
    else disc(R*.12,s==='peony'?C:L);
  }else if(s==='tulip'||s==='calla'){
    const cup=(dx,w,h,col)=>cut(x,c=>{c.beginPath();c.moveTo(cx+dx-w,cy-h*.2);c.quadraticCurveTo(cx+dx-w*1.1,cy+h*.7,cx+dx,cy+h*.75);
      c.quadraticCurveTo(cx+dx+w*1.1,cy+h*.7,cx+dx+w,cy-h*.2);c.quadraticCurveTo(cx+dx+w*.4,cy-h*.75,cx+dx,cy-h*.55);c.quadraticCurveTo(cx+dx-w*.4,cy-h*.75,cx+dx-w,cy-h*.2);},col,5);
    if(s==='calla'){cup(0,R*.42,R*1.2,P);cut(x,c=>{c.beginPath();c.ellipse(cx,cy+R*.1,R*.06,R*.4,0,0,7);},C,3);}
    else{cup(-R*.28,R*.36,R,D);cup(R*.28,R*.36,R,D);cup(0,R*.42,R*1.1,P);}
  }else if(s==='lily'){
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/2;cut(x,c=>{c.beginPath();c.moveTo(cx,cy);
      c.quadraticCurveTo(cx+Math.cos(a-.35)*R*.6,cy+Math.sin(a-.35)*R*.6,cx+Math.cos(a)*R,cy+Math.sin(a)*R);
      c.quadraticCurveTo(cx+Math.cos(a+.35)*R*.6,cy+Math.sin(a+.35)*R*.6,cx,cy);},i%2?P:L,4);}
    x.strokeStyle=C;x.lineWidth=R*.025;for(let i=0;i<6;i++){const a=i/6*Math.PI*2;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*R*.45,cy+Math.sin(a)*R*.45);x.stroke();
      x.fillStyle=C;x.beginPath();x.arc(cx+Math.cos(a)*R*.45,cy+Math.sin(a)*R*.45,R*.05,0,7);x.fill();}
  }else if(s==='orchid'||s==='iris'){
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2-Math.PI/2;cut(x,c=>{c.beginPath();c.ellipse(cx+Math.cos(a)*R*.45,cy+Math.sin(a)*R*.45,R*.48,R*.3,a,0,7);},i===2?D:i%2?P:L,4);}
    cut(x,c=>{c.beginPath();c.ellipse(cx,cy+R*.32,R*.22,R*.3,0,0,7);},D,4);disc(R*.1,C);
  }else if(s==='cluster'){
    const r=rnd(cfg.id.length*31);for(let i=0;i<26;i++){const a=r()*Math.PI*2,d=Math.sqrt(r())*R*.75,px=cx+Math.cos(a)*d,py=cy+Math.sin(a)*d*.8;
      for(let k=0;k<4;k++){const b=k/4*Math.PI*2+a;cut(x,c=>{c.beginPath();c.ellipse(px+Math.cos(b)*R*.09,py+Math.sin(b)*R*.09,R*.1,R*.07,b,0,7);},i%3?P:L,3);}
      x.fillStyle=C;x.beginPath();x.arc(px,py,R*.03,0,7);x.fill();}
  }else if(s==='spike'){
    for(let i=0;i<11;i++){const t=i/10,py=cy+R*1.1-t*R*2.1,w=R*(.34-t*.2);for(const d of[-1,1])cut(x,c=>{c.beginPath();c.ellipse(cx+d*w*.55,py,w*.55,w*.42,d*.4,0,7);},i%2?P:L,3);}
  }else if(s==='bird'){
    for(let i=0;i<4;i++){const a=-Math.PI*.85+i*.22;cut(x,c=>{c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a-.08)*R*1.1,cy+Math.sin(a-.08)*R*1.1);c.lineTo(cx+Math.cos(a+.08)*R*1.15,cy+Math.sin(a+.08)*R*1.15);c.closePath();},i%2?P:L,4);}
    cut(x,c=>{c.beginPath();c.moveTo(cx-R*.9,cy+R*.1);c.quadraticCurveTo(cx,cy-R*.1,cx+R*.6,cy+R*.25);c.quadraticCurveTo(cx,cy+R*.3,cx-R*.9,cy+R*.1);},'#5b7a4a',4);
    cut(x,c=>{c.beginPath();c.moveTo(cx-R*.1,cy);c.lineTo(cx+R*.5,cy-R*.6);c.lineTo(cx+R*.2,cy+R*.05);c.closePath();},'#5c6ed6',3);
  }else{ring(12,R*.5,R*.16,R*.4,P);disc(R*.22,C);}
}

// ─────────────────────────── page & layer canvases ───────────────────────────
function pageCanvas(TW,TH){const c=document.createElement('canvas');c.width=TW;c.height=TH;return c;}

/** Day page (right-hand page in this RTL book): day number, date, journal line. */
function drawDayPage(c,e,{journal=null,locked=false}){
  const x=c.getContext('2d'),w=c.width,h=c.height,u=w/512;
  paper(x,w,h,'right',e.dayNumber*7+1);
  x.textAlign='center';x.direction='rtl';
  if(locked){
    x.save();x.setLineDash([10*u,10*u]);x.strokeStyle='rgba(120,90,60,.25)';x.lineWidth=3*u;x.beginPath();x.arc(w/2,h*.36,w*.22,0,7);x.stroke();x.restore();
    x.fillStyle='rgba(110,80,60,.35)';x.font=`600 ${44*u}px Vazirmatn,sans-serif`;x.fillText(BOOK_TEXT.day(e.dayNumber),w/2,h*.74);
    x.font=`400 ${22*u}px Vazirmatn,sans-serif`;x.fillText(BOOK_TEXT.locked,w/2,h*.82);return;
  }
  sprig(x,w*.12,h*.1,w*.3,.3,'rgba(110,130,80,.35)');sprig(x,w*.88,h*.12,w*.25,Math.PI-.3,'rgba(110,130,80,.3)');
  // Text lives on the near half of the page so the pop-up never hides it.
  x.fillStyle='#4a3226';x.font=`400 ${54*u}px "Noto Nastaliq Urdu",Vazirmatn,serif`;x.fillText(BOOK_TEXT.day(e.dayNumber),w/2,h*.7);
  x.fillStyle='rgba(110,80,60,.75)';x.font=`400 ${22*u}px Vazirmatn,sans-serif`;x.fillText(e.dateKey?faDate(e.dateKey):'',w/2,h*.755);
  x.strokeStyle='rgba(120,90,60,.3)';x.lineWidth=1.5*u;x.beginPath();x.moveTo(w*.3,h*.775);x.lineTo(w*.7,h*.775);x.stroke();
  const txt=journal||(e.bloomed===false?BOOK_TEXT.notBloomed:BOOK_TEXT.noJournal);
  x.fillStyle=journal?'#5a3640':'rgba(110,80,60,.55)';x.font=`400 ${(journal?26:21)*u}px "Noto Nastaliq Urdu",Vazirmatn,serif`;
  wrapLines(x,txt,w*.8).slice(0,2).forEach((l,i)=>x.fillText(l,w/2,h*.835+i*40*u));
}
/** Flower page (left-hand page): name, Latin name, a faint botanical study. */
function drawFlowerPage(c,e,{locked=false}){
  const x=c.getContext('2d'),w=c.width,h=c.height,u=w/512;
  paper(x,w,h,'left',e.dayNumber*13+5);
  x.textAlign='center';
  if(locked){x.save();x.setLineDash([10*u,10*u]);x.strokeStyle='rgba(120,90,60,.2)';x.lineWidth=3*u;x.strokeRect(w*.18,h*.62,w*.64,h*.22);x.restore();return;}
  x.globalAlpha=.16;drawHead(x,e.cfg,w*.5,h*.28,w*.24);x.globalAlpha=1;
  x.direction='rtl';x.fillStyle='#3f2b22';x.font=`600 ${40*u}px Vazirmatn,sans-serif`;x.fillText(e.cfg.fa,w/2,h*.7);
  x.direction='ltr';x.fillStyle='rgba(80,60,45,.8)';x.font=`italic 400 ${26*u}px Georgia,"Times New Roman",serif`;x.fillText(e.cfg.en,w/2,h*.76);
  x.fillStyle='rgba(110,80,60,.5)';x.font=`400 ${18*u}px Georgia,serif`;x.fillText('— '+'DAILY NESA · №'+String(e.dayNumber).padStart(2,'0')+' —',w/2,h*.83);
  for(let i=0;i<3;i++){x.fillStyle=e.cfg.petal;x.globalAlpha=.5;x.beginPath();x.arc(w/2+(i-1)*22*u,h*.88,5*u,0,7);x.fill();}x.globalAlpha=1;
}
function layerCanvas(S,draw){const c=document.createElement('canvas');c.width=c.height=S;draw(c.getContext('2d'),S);return c;}
function drawBackLayer(x,S,cfg){
  const r=rnd(cfg.id.length*97+3);
  cut(x,c=>{c.beginPath();c.arc(S*.5,S*.62,S*.36,Math.PI,0);c.lineTo(S*.86,S);c.lineTo(S*.14,S);c.closePath();},shade(cfg.light,.55),6);
  cut(x,c=>{c.beginPath();c.arc(S*(.3+r()*.4),S*.3,S*.07,0,7);},shade(cfg.center,.35),5);
  cut(x,c=>{c.beginPath();c.moveTo(0,S);c.quadraticCurveTo(S*.2,S*.62,S*.42,S*.8);c.quadraticCurveTo(S*.62,S*.55,S*.82,S*.74);c.quadraticCurveTo(S*.94,S*.66,S,S*.72);c.lineTo(S,S);c.closePath();},'#7f9d6a',6);
  cut(x,c=>{c.beginPath();c.moveTo(0,S);c.quadraticCurveTo(S*.3,S*.78,S*.55,S*.9);c.quadraticCurveTo(S*.8,S*.76,S,S*.86);c.lineTo(S,S);c.closePath();},'#5f7f4f',6);
}
function drawStemLayer(x,S,cfg){
  const spike=cfg.shape==='spike';
  cut(x,c=>{c.beginPath();c.moveTo(S*.48,S);c.quadraticCurveTo(S*.44,S*.6,S*.5,spike?S*.5:S*.36);c.lineTo(S*.53,spike?S*.5:S*.36);c.quadraticCurveTo(S*.49,S*.6,S*.53,S);c.closePath();},'#5f8a4a',5);
  for(const [px,py,a,l] of[[.5,.78,-.6,.24],[.5,.66,.7,.2],[.5,.88,.5,.16]])
    cut(x,c=>{c.save();c.translate(S*px,S*py);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(S*l*.5,-S*l*.28,S*l,0);c.quadraticCurveTo(S*l*.5,S*l*.28,0,0);c.restore();},a<0?'#6f9a55':'#7fae62',5);
}
function drawFrontLayer(x,S,cfg){
  const r=rnd(cfg.id.length*11+7);
  cut(x,c=>{c.beginPath();c.moveTo(0,S);for(let i=0;i<=24;i++){const px=i/24*S;c.lineTo(px,S*(i%2?.55+r()*.15:.78));}c.lineTo(S,S);c.closePath();},'#8db874',5);
  for(let i=0;i<7;i++){const px=S*(.08+r()*.84),py=S*(.62+r()*.12),rr=S*.025;
    for(let k=0;k<5;k++){const a=k/5*Math.PI*2;cut(x,c=>{c.beginPath();c.arc(px+Math.cos(a)*rr,py+Math.sin(a)*rr,rr*.8,0,7);},cfg.light,2);}
    x.fillStyle=cfg.center;x.beginPath();x.arc(px,py,rr*.6,0,7);x.fill();}
}
function drawPhotoLayer(x,S,img){
  x.save();x.translate(S/2,S/2);x.rotate(-.06);
  const w=S*.78,h=S*.9;cut(x,c=>{c.beginPath();c.rect(-w/2,-h/2,w,h);},'#fffdf8',4);
  const iw=w*.86,ih=h*.72;const k=Math.max(iw/img.width,ih/img.height);
  x.save();x.beginPath();x.rect(-iw/2,-h/2+w*.07,iw,ih);x.clip();x.drawImage(img,-img.width*k/2,-h/2+w*.07+ih/2-img.height*k/2,img.width*k,img.height*k);x.restore();
  x.fillStyle='rgba(250,240,220,.75)';x.fillRect(-w*.18,-h/2-S*.03,w*.36,S*.06);
  x.restore();
}

// ─────────────────────────── the book ───────────────────────────
/**
 * Opens the pop-up book. entries: [{cfg, dateKey, dayNumber, bloomed, locked?}] (one per day, any order).
 * photoFor(dateKey) → url | HTMLImageElement | Promise | null; journalFor(dateKey) → string | Promise | null.
 * `day`: days after this one are blank (not reached yet). `startDay`: the spread to open on (default: last reached day).
 * Resolves when closed.
 */
export function openPopupBook(stage,{entries=[],photoFor=null,journalFor=null,onClose=null,day=null,startDay=null}={}){
  worldsCSS();
  const low=!!stage.lowPower,TW=low?384:512,TH=Math.round(TW*PH/PW),LS=low?384:512;
  const list=[...entries].sort((a,b)=>a.dayNumber-b.dayNumber);const N=list.length||1;
  const reached=day??Math.max(1,...list.filter(e=>!e.locked).map(e=>e.dayNumber));
  const isLocked=e=>!!e.locked||e.dayNumber>reached;
  // Internal spread index i ↔ entry N-1-i (RTL: higher days lie to the left).
  const entryAt=i=>list[N-1-i];
  const C=stage.controls,saved={enabled:C.enabled,auto:C.autoRotate};
  const bag=[];const own=o=>{bag.push(o);return o;};

  // ── scene ──
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x1a1016);scene.fog=new THREE.Fog(0x1a1016,9,22);
  scene.environment=stage.scene.environment;scene.environmentIntensity=.35;
  scene.add(new THREE.HemisphereLight(0xffeef4,0x2a1820,.75));
  const key=new THREE.DirectionalLight(0xfff0e0,2.1);key.position.set(-2.2,5.5,3.2);scene.add(key);
  if(!low){key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:1,far:14});key.shadow.bias=-.0005;key.shadow.normalBias=.02;}
  const warm=new THREE.PointLight(0xffb27a,5,8,1.6);warm.position.set(2.4,1.6,-1.2);scene.add(warm);
  // Table.
  const tableTex=own(new THREE.CanvasTexture((()=>{const c=pageCanvas(256,256),x=c.getContext('2d');const r=rnd(5);
    for(let i=0;i<8;i++){x.fillStyle=`hsl(${18+r()*8},${30+r()*10}%,${16+r()*6}%)`;x.fillRect(0,i*32,256,32);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(0,i*32,256,1.5);
      for(let k=0;k<20;k++){x.fillStyle='rgba(255,220,180,.04)';x.fillRect(0,i*32+r()*32,256,1);}}return c;})()));
  tableTex.colorSpace=THREE.SRGBColorSpace;tableTex.wrapS=tableTex.wrapT=THREE.RepeatWrapping;tableTex.repeat.set(4,4);
  const table=new THREE.Mesh(own(new THREE.PlaneGeometry(24,24)),own(new THREE.MeshStandardMaterial({map:tableTex,roughness:.7})));table.rotation.x=-Math.PI/2;table.receiveShadow=true;scene.add(table);
  const glowTex=own(new THREE.CanvasTexture((()=>{const c=pageCanvas(128,128),x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,210,170,.35)');g.addColorStop(1,'rgba(255,210,170,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return c;})()));
  const pool=new THREE.Mesh(own(new THREE.PlaneGeometry(7,7)),own(new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false})));pool.rotation.x=-Math.PI/2;pool.position.y=.003;scene.add(pool);

  // Covers and page blocks.
  const book=new THREE.Group();scene.add(book);
  const coverMat=own(new THREE.MeshStandardMaterial({color:0x6a2f47,roughness:.75}));
  const coverGeo=own(new THREE.BoxGeometry(PW+.1,.04,PH+.12));
  for(const s of[-1,1]){const cv=new THREE.Mesh(coverGeo,coverMat);cv.position.set(s*(PW+.1)/2,.02,0);cv.receiveShadow=cv.castShadow=true;book.add(cv);}
  const spine=new THREE.Mesh(own(new THREE.CylinderGeometry(.05,.05,PH+.12,12,1,false,Math.PI/2,Math.PI)),coverMat);spine.rotation.x=Math.PI/2;spine.position.y=.02;book.add(spine);
  const edgeTex=own(new THREE.CanvasTexture((()=>{const c=pageCanvas(64,64),x=c.getContext('2d');x.fillStyle='#f3e8d6';x.fillRect(0,0,64,64);x.fillStyle='rgba(120,90,60,.18)';for(let i=0;i<64;i+=3)x.fillRect(0,i,64,1);return c;})()));
  edgeTex.colorSpace=THREE.SRGBColorSpace;
  const blockMat=own(new THREE.MeshStandardMaterial({map:edgeTex,roughness:.9}));const blockGeo=own(new THREE.BoxGeometry(1,1,1));
  const blockL=new THREE.Mesh(blockGeo,blockMat),blockR=new THREE.Mesh(blockGeo,blockMat);blockL.receiveShadow=blockR.receiveShadow=true;book.add(blockL,blockR);
  const pageMatL=own(new THREE.MeshStandardMaterial({roughness:.92})),pageMatR=own(new THREE.MeshStandardMaterial({roughness:.92}));
  const pageGeoL=own(new THREE.PlaneGeometry(PW,PH).rotateX(-Math.PI/2).translate(-PW/2,0,0)),pageGeoR=own(new THREE.PlaneGeometry(PW,PH).rotateX(-Math.PI/2).translate(PW/2,0,0));
  const pageL=new THREE.Mesh(pageGeoL,pageMatL),pageR=new THREE.Mesh(pageGeoR,pageMatR);pageL.receiveShadow=pageR.receiveShadow=true;book.add(pageL,pageR);
  function setBlocks(i){
    const f=N>1?i/(N-1):0;const tL=.015+.08*f,tR=.015+.08*(1-f);
    blockL.scale.set(PW-.02,tL,PH-.02);blockL.position.set(-PW/2,.04+tL/2,0);blockR.scale.set(PW-.02,tR,PH-.02);blockR.position.set(PW/2,.04+tR/2,0);
    pageL.position.y=.04+tL+.001;pageR.position.y=.04+tR+.001;
  }

  // The turning sheet: two faces sharing one bendable geometry.
  const sheetGeo=own(new THREE.PlaneGeometry(PW,PH,SEG,1).rotateX(-Math.PI/2).translate(PW/2,0,0));
  const sheetA=own(new THREE.MeshStandardMaterial({roughness:.92,side:THREE.FrontSide})),sheetB=own(new THREE.MeshStandardMaterial({roughness:.92,side:THREE.BackSide}));
  const sheet=new THREE.Group();const sA=new THREE.Mesh(sheetGeo,sheetA),sB=new THREE.Mesh(sheetGeo,sheetB);sA.castShadow=!low;sheet.add(sA,sB);sheet.visible=false;book.add(sheet);
  const cx=new Float32Array(SEG+1),cy=new Float32Array(SEG+1);
  function bendSheet(th,dirSign,y0,y1){
    const bend=-.95*Math.sin(th)*dirSign,du=PW/SEG;cx[0]=0;cy[0]=0;
    for(let j=1;j<=SEG;j++){const t=j/SEG,phi=th+bend*Math.pow(t,1.35);cx[j]=cx[j-1]+Math.cos(phi)*du;cy[j]=cy[j-1]+Math.sin(phi)*du;}
    const p=sheetGeo.attributes.position,base=y0+(y1-y0)*(th/Math.PI)+.004;
    for(let i=0;i<p.count;i++){const j=i%(SEG+1);p.setX(i,cx[j]);p.setY(i,base+cy[j]);}
    p.needsUpdate=true;sheetGeo.computeVertexNormals();
  }

  // ── spreads (only the current one and its neighbours are kept) ──
  const spreads=new Map();
  function texFrom(canvas){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
  function layerMesh(canvas,w,h,z,xo=0){
    const t=texFrom(canvas);const g=new THREE.PlaneGeometry(w,h).translate(0,h/2,0);
    const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide,roughness:.85});
    const mesh=new THREE.Mesh(g,m);mesh.position.set(xo,0,z);
    if(!low){mesh.castShadow=true;mesh.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.5});}
    return mesh;
  }
  function buildSpread(i){
    const e=entryAt(i);const locked=isLocked(e);
    const dayC=pageCanvas(TW,TH),flC=pageCanvas(TW,TH);
    drawDayPage(dayC,e,{locked});drawFlowerPage(flC,e,{locked});
    const right=texFrom(dayC),left=texFrom(flC);
    const leftFlip=left.clone();leftFlip.wrapS=THREE.RepeatWrapping;leftFlip.repeat.x=-1;leftFlip.offset.x=1;leftFlip.needsUpdate=true;
    const pop=new THREE.Group();pop.visible=false;book.add(pop);const layers=[];
    const S={i,e,locked,left,right,leftFlip,pop,layers,dead:false};
    if(!locked){
      const add=(c,w,h,z,xo)=>{const m=layerMesh(c,w,h,z,xo);pop.add(m);layers.push(m);return m;};
      add(layerCanvas(LS,(x,s)=>drawBackLayer(x,s,e.cfg)),2.3,1.6,-.6);
      add(layerCanvas(LS,(x,s)=>drawStemLayer(x,s,e.cfg)),1.8,1.8,-.36);
      add(layerCanvas(LS,(x,s)=>drawHead(x,e.cfg,s/2,s/2,s*.36)),1.25,1.25,-.2);
      add(layerCanvas(LS,(x,s)=>drawFrontLayer(x,s,e.cfg)),2.1,.42,.06);
      layers[2].userData.lift=.53;   // the head sits on top of its stem
      // Journal and photo arrive later (they may be async).
      const key=e.dateKey;
      if(journalFor&&key)Promise.resolve(journalFor(key)).then(j=>{if(S.dead||!j)return;const x=dayC.getContext('2d');x.clearRect(0,0,TW,TH);drawDayPage(dayC,e,{journal:j});right.needsUpdate=true;}).catch(()=>{});
      if(photoFor&&key)Promise.resolve(photoFor(key)).then(src=>{if(S.dead||!src)return;
        const img=src instanceof HTMLImageElement||src instanceof HTMLCanvasElement?src:Object.assign(new Image(),{src});
        const go=()=>{if(S.dead)return;const m=add(layerCanvas(LS,(x,s)=>drawPhotoLayer(x,s,img)),.6,.6,-.12,.8);m.rotation.y=-.2;};
        if(img.complete===false)img.onload=go;else go();}).catch(()=>{});
    }
    spreads.set(i,S);return S;
  }
  const spread=i=>spreads.get(i)||buildSpread(i);
  function disposeSpread(S){
    S.dead=true;book.remove(S.pop);S.left.dispose();S.right.dispose();S.leftFlip.dispose();
    S.layers.forEach(m=>{m.geometry.dispose();m.material.map.dispose();m.material.dispose();m.customDepthMaterial?.dispose();});spreads.delete(S.i);
  }
  function keepOnly(lo,hi){for(const S of[...spreads.values()])if(S.i<lo||S.i>hi)disposeSpread(S);}
  function setPop(S,o,side){
    // o: 0 = folded flat, 1 = standing. Layers rise one after another.
    if(!S)return;S.pop.visible=o>.002;if(!S.pop.visible)return;S.pop.position.y=Math.max(pageL.position.y,pageR.position.y);
    S.layers.forEach((m,k)=>{const ok=ease(clamp01((o-k*.07)/(1-.21)));m.rotation.x=-(1-ok)*Math.PI/2;
      m.position.y=(m.userData.lift||0)*ok;});
    // While folding, the whole scene leans toward the page that's closing over it.
    S.pop.rotation.z=(1-o)*side*.35;
  }

  // ── state ──
  let idx=Math.max(0,Math.min(N-1,N-1-((startDay??reached)-1)));
  let turn=null;                                   // {k, th, target, from, drag}
  function show(){
    keepOnly(idx-1,idx+1);
    for(const S of spreads.values())S.pop.visible=false;
    if(!turn){
      const S=spread(idx);pageMatL.map=S.left;pageMatR.map=S.right;pageMatL.needsUpdate=pageMatR.needsUpdate=true;
      setBlocks(idx);sheet.visible=false;setPop(S,1,0);
      if(idx>0)spread(idx-1);if(idx<N-1)spread(idx+1);
    }
  }
  function startTurn(dir){            // dir +1: to spread idx+1 (earlier day), -1: to idx-1 (later day)
    if(turn)return null;const k=dir>0?idx:idx-1;if(k<0||k+1>N-1)return null;
    const A=spread(k),B=spread(k+1);
    pageMatL.map=A.left;pageMatR.map=B.right;pageMatL.needsUpdate=pageMatR.needsUpdate=true;
    sheetA.map=A.right;sheetB.map=B.leftFlip;sheetA.needsUpdate=sheetB.needsUpdate=true;
    sheet.visible=true;turn={k,dir,th:dir>0?0:Math.PI,target:null,drag:false,yL:pageL.position.y,yR:pageR.position.y};
    return turn;
  }
  function finishTurn(){
    const t=turn;turn=null;idx=t.th>Math.PI/2?t.k+1:t.k;show();updateUI();
  }

  // ── camera & loop ──
  const camera=new THREE.PerspectiveCamera(40,1,.1,60);
  const target=new THREE.Vector3(0,.62,.05),dir=new THREE.Vector3(0,1.25,1).normalize();
  let T=0,intro=0;
  function update(dt){
    T+=dt;intro=Math.min(1,intro+dt/1.6);
    const {w,h}=stage.size,asp=w/h;camera.aspect=asp;
    const tan=Math.tan(THREE.MathUtils.degToRad(20));
    const dist=Math.max(1.42/(tan*asp),2.1/tan)*(1.12-.12*ease(intro));
    camera.position.copy(target).addScaledVector(dir,dist);camera.position.x+=Math.sin(T*.3)*.05;camera.lookAt(target);camera.updateProjectionMatrix();
    if(turn){
      if(!turn.drag&&turn.target!=null){turn.th+=(turn.target-turn.th)*(1-Math.exp(-dt*9));
        if(Math.abs(turn.th-turn.target)<.004){turn.th=turn.target;bendSheet(turn.th,turn.dir,turn.yR,turn.yL);finishTurn();return;}}
      const th=turn.th;bendSheet(th,turn.dir,turn.yR,turn.yL);
      setPop(spreads.get(turn.k),1-th/Math.PI,1);setPop(spreads.get(turn.k+1),th/Math.PI,-1);
    }else{
      // The first spread pops up when the book opens.
      const S=spreads.get(idx);if(S)setPop(S,ease(clamp01((intro-.3)/.7)),0);
    }
  }

  // ── input: drag to turn ──
  const el=stage.renderer.domElement;let press=null;
  function onDown(e){if(turn&&!turn.drag&&turn.target!=null)return;press={x:e.clientX,t:performance.now(),lx:e.clientX,lt:performance.now(),v:0};try{el.setPointerCapture(e.pointerId);}catch{}}
  function onMove(e){
    if(!press)return;const dx=e.clientX-press.x;const now=performance.now();
    press.v=(e.clientX-press.lx)/Math.max(1,now-press.lt);press.lx=e.clientX;press.lt=now;
    if(!turn&&Math.abs(dx)>8){
      // Dragging right lifts the left page (next day); dragging left lifts the right page (previous day).
      const t=dx>0?startTurn(-1):startTurn(1);if(!t){press=null;return;}t.drag=true;t.th0=t.th;
    }
    if(turn&&turn.drag){const W=el.clientWidth||375;turn.th=Math.max(0,Math.min(Math.PI,turn.th0-dx/(W*.75)*Math.PI));}
  }
  function onUp(){
    if(!press)return;const v=press.v;press=null;
    if(turn&&turn.drag){turn.drag=false;
      if(v>.45)turn.target=0;else if(v<-.45)turn.target=Math.PI;else turn.target=turn.th>Math.PI/2?Math.PI:0;}
  }
  el.addEventListener('pointerdown',onDown);el.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);window.addEventListener('pointercancel',onUp);

  // ── UI ──
  const ui=document.createElement('div');ui.className='wd-ui';
  ui.innerHTML=`<div class="wd-fade"></div>
    <div class="wd-top"><div class="wd-title">${BOOK_TEXT.title}</div><button class="wd-x" type="button" aria-label="${BOOK_TEXT.close}">✕</button></div>
    <div class="wd-hint">${BOOK_TEXT.hint}</div>
    <div class="wd-bottom"><button class="wd-arrow" data-d="prev" type="button" aria-label="قبلی">›</button>
      <label class="wd-range"><span></span><input type="range" min="1" max="${N}" step="1"></label>
      <button class="wd-arrow" data-d="next" type="button" aria-label="بعدی">‹</button></div>`;
  document.body.appendChild(ui);
  const range=ui.querySelector('input'),label=ui.querySelector('.wd-range span');
  const dayOf=i=>entryAt(i).dayNumber;
  function updateUI(){range.value=String(N-idx);label.textContent=BOOK_TEXT.slider(dayOf(idx));}
  range.addEventListener('input',()=>{if(turn)return;const n=Number(range.value);idx=N-n;show();updateUI();});
  function flip(d){if(turn)return;const t=startTurn(d);if(t)t.target=d>0?Math.PI:0;}
  ui.querySelector('[data-d="next"]').addEventListener('click',()=>flip(-1));
  ui.querySelector('[data-d="prev"]').addEventListener('click',()=>flip(1));

  // ── open / close ──
  let resolveFn,closed=false;const done=new Promise(r=>resolveFn=r);
  void ui.offsetWidth;ui.classList.add('dark');
  const tOpen=setTimeout(()=>{
    C.enabled=false;C.autoRotate=false;show();updateUI();stage.setOverride({scene,camera,update});
    ui.classList.remove('dark');ui.classList.add('ready','hint');setTimeout(()=>ui.classList.remove('hint'),4200);
  },700);
  function close(){
    if(closed)return;closed=true;clearTimeout(tOpen);ui.classList.remove('ready','hint');ui.classList.add('dark');
    setTimeout(()=>{   // never from inside the override's own update
      stage.setOverride(null);C.enabled=saved.enabled;C.autoRotate=saved.auto;
      el.removeEventListener('pointerdown',onDown);el.removeEventListener('pointermove',onMove);window.removeEventListener('pointerup',onUp);window.removeEventListener('pointercancel',onUp);
      window.removeEventListener('keydown',onKey);
      for(const S of[...spreads.values()])disposeSpread(S);
      bag.forEach(o=>o.dispose());
      ui.classList.remove('dark');setTimeout(()=>{ui.remove();onClose&&onClose();resolveFn();},800);
    },750);
  }
  ui.querySelector('.wd-x').addEventListener('click',close);
  const onKey=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowLeft')flip(-1);else if(e.key==='ArrowRight')flip(1);};window.addEventListener('keydown',onKey);
  done.close=close;
  done.debug={get idx(){return idx;},get turn(){return turn;},get loaded(){return[...spreads.keys()];},flip,jump:n=>{range.value=String(n);range.dispatchEvent(new Event('input'));}};
  return done;
}
