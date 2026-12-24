// Nesa's little house: a cosy cutaway dollhouse room that takes over the canvas (stage.setOverride).
// Furniture unlocks as flowers bloom; she can drag items to free spots, recolour them, and play with a few.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createNesaFigure,paintFlowerCanvas} from './character.js';
import {createCatFigure} from './critters.js';
import {flowers} from './data.js';
import {HOUSE_TEXT as T,ITEM_NAMES} from './texts-house.js';

const KEY='daily-nesa-house';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// ── room layout ──
const ROOM={w:4.6,d:3.3,h:2.7,back:-1.5,left:-2.25};
const SPOTS={
  f0:{kind:'floor',p:V(-1.55,0,-.95)},f1:{kind:'floor',p:V(-.55,0,-.95)},f2:{kind:'floor',p:V(.55,0,-.95)},f3:{kind:'floor',p:V(1.55,0,-.95)},
  f4:{kind:'floor',p:V(-1.55,0,.15)},f5:{kind:'floor',p:V(-.55,0,.15)},f6:{kind:'floor',p:V(.55,0,.15)},f7:{kind:'floor',p:V(1.55,0,.15)},
  f8:{kind:'floor',p:V(-1.55,0,1.1)},f9:{kind:'floor',p:V(-.55,0,1.1)},f10:{kind:'floor',p:V(.55,0,1.1)},f11:{kind:'floor',p:V(1.55,0,1.1)},
  w0:{kind:'wall',p:V(-1.38,1.5,ROOM.back+.06),ry:0},w1:{kind:'wall',p:V(1.45,1.55,ROOM.back+.06),ry:0},
  w2:{kind:'wall',p:V(ROOM.left+.06,1.5,-.35),ry:Math.PI/2},w3:{kind:'wall',p:V(ROOM.left+.06,1.5,.85),ry:Math.PI/2},
};

// ── builders ──
const geoCache=[];
function box(w,h,d,r,mat,par,pos,rot){const m=new THREE.Mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new THREE.BoxGeometry(w,h,d),mat);m.position.set(...pos);if(rot)m.rotation.set(...rot);par.add(m);return m;}
function cyl(rt,rb,h,mat,par,pos,seg=20,rot){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);m.position.set(...pos);if(rot)m.rotation.set(...rot);par.add(m);return m;}
function sph(r,mat,par,pos,sc,seg=16){const m=new THREE.Mesh(new THREE.SphereGeometry(r,seg,Math.max(8,seg*.6|0)),mat);m.position.set(...pos);if(sc)m.scale.set(...sc);par.add(m);return m;}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

// Every item: unlock threshold (flowers), kind, default spot, colour choices, optional reaction.
const ITEMS=[
  {id:'rug',need:1,kind:'fixed',at:V(0,0,.25),colors:['#e7a6c2','#b9a0dc','#9fd6bf','#f1e3cf'],build(P,g){
    P.main.map=canvasTex(128,128,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.strokeStyle='rgba(0,0,0,.16)';x.lineWidth=5;for(let r=14;r<64;r+=13){x.beginPath();x.arc(64,64,r,0,7);x.stroke();}
      x.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<12;i++){const a=i/12*Math.PI*2;x.beginPath();x.arc(64+Math.cos(a)*46,64+Math.sin(a)*46,3,0,7);x.fill();}});
    const m=cyl(1,1,.025,P.main,g,[0,.013,0],40);m.scale.z=.78;}},
  {id:'bed',need:2,kind:'floor',spot:'f0',colors:['#f1c6d8','#c9b6ea','#a9d6c5','#ffd9a8'],build(P,g){
    box(1.0,.2,.7,.03,P.wood,g,[0,.18,0]);for(const x of[-.45,.45])for(const z of[-.3,.3])cyl(.035,.035,.1,P.wood,g,[x,.05,z],8);
    box(1.0,.55,.08,.03,P.wood,g,[0,.45,-.33]);box(.94,.1,.64,.04,P.white,g,[0,.32,0]);
    box(.96,.07,.44,.03,P.main,g,[0,.39,.1]);box(.34,.09,.18,.04,P.white,g,[0,.41,-.19]);}},
  {id:'lamp',need:3,kind:'floor',spot:'f1',react:'lamp',colors:['#ffd6a5','#f4a8c4','#bfe3d0','#cdb8f0'],build(P,g){
    cyl(.12,.14,.03,P.dark,g,[0,.015,0]);cyl(.014,.014,1.1,P.brass,g,[0,.57,0],8);
    const shade=new THREE.Mesh(new THREE.CylinderGeometry(.11,.2,.22,24,1,true),P.mainDS);shade.position.y=1.2;g.add(shade);
    g.userData.bulb=sph(.05,P.glow,g,[0,1.14,0]);g.userData.lightAt=V(0,1.12,0);}},
  {id:'plant',need:5,kind:'floor',spot:'f2',colors:['#e9a17f','#f1c6d8','#9cc4ee','#f3e9dc'],build(P,g){
    cyl(.15,.11,.24,P.main,g,[0,.12,0]);cyl(.135,.135,.02,P.soil,g,[0,.235,0]);
    [[0,.5,0,.13],[.1,.4,.05,.1],[-.1,.42,-.03,.1],[.05,.62,-.04,.09],[-.06,.58,.06,.09],[.13,.55,-.06,.08],[-.13,.52,-.08,.08]].forEach(([x,y,z,r])=>sph(r,P.green,g,[x,y,z],[1,1.25,1],10));}},
  {id:'lights',need:7,kind:'fixed',at:V(0,2.32,ROOM.back+.07),colors:['#ffd9a0','#ff9fc4','#bfe1ff','#d8ffb5'],build(P,g){
    const pts=[];for(let i=0;i<=24;i++){const x=-2.0+i*4/24;pts.push(V(x,-Math.abs(Math.sin(i/24*Math.PI*3))*.16,0));}
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.006,4),P.dark));
    const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.035,8,6),P.glowMain,18);const m4=new THREE.Matrix4();
    for(let i=0;i<18;i++){const x=-1.9+i*3.8/17;m4.makeTranslation(x,-Math.abs(Math.sin((x+2)/4*Math.PI*3))*.16-.04,.01);im.setMatrixAt(i,m4);}g.add(im);}},
  {id:'bookshelf',need:9,kind:'floor',spot:'f3',colors:['#f3e9dc','#c9b6ea','#9fd6bf','#e7a6c2'],build(P,g){
    box(.8,.04,.3,0,P.main,g,[0,1.2,0]);box(.8,.04,.3,0,P.main,g,[0,.04,0]);for(const x of[-.38,.38])box(.04,1.22,.3,0,P.main,g,[x,.61,0]);
    box(.76,1.16,.02,0,P.mainDark,g,[0,.61,-.14]);for(const y of[.42,.8])box(.76,.03,.28,0,P.main,g,[0,y,0]);
    const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.24,.2),P.book,18);const m4=new THREE.Matrix4(),c=new THREE.Color(),q=new THREE.Quaternion(),s=V(1,1,1);
    const cols=['#e7a6c2','#a98ad8','#9fd6bf','#f5cf54','#9cc4ee','#f18eb4','#c97a5a'];let k=0;
    for(const y of[.06,.44,.82])for(let i=0;i<6;i++){const h=.75+((k*37)%5)*.08;s.set(1,h,1);q.setFromAxisAngle(V(0,0,1),i===5?.25:0);
      m4.compose(V(-.3+i*.065+(i===5?.03:0),y+.12*h,.0),q,s);im.setMatrixAt(k,m4);im.setColorAt(k,c.set(cols[k%cols.length]));k++;}
    g.add(im);}},
  {id:'armchair',need:11,kind:'floor',spot:'f7',seat:.4,colors:['#e79ab6','#b9a0dc','#9fd6bf','#f1e3cf'],build(P,g){
    box(.66,.2,.56,.06,P.main,g,[0,.3,0]);box(.66,.55,.16,.07,P.main,g,[0,.6,-.22]);for(const x of[-.33,.33])box(.14,.32,.56,.06,P.main,g,[x,.42,0]);
    for(const x of[-.26,.26])for(const z of[-.2,.2])cyl(.03,.025,.2,P.wood,g,[x,.1,z],8);box(.5,.06,.4,.03,P.white,g,[0,.42,.04]);}},
  {id:'catbed',need:13,kind:'floor',spot:'f4',colors:['#f4a8c4','#a9c8f0','#ffd6a5','#c9e8b8'],build(P,g){
    const t=new THREE.Mesh(new THREE.TorusGeometry(.22,.075,10,28),P.main);t.rotation.x=Math.PI/2;t.position.y=.08;g.add(t);
    cyl(.23,.23,.05,P.cream,g,[0,.04,0],24);}},
  {id:'cushion',need:15,kind:'floor',spot:'f5',seat:.2,colors:['#f6b8cf','#cdb8f0','#ffe08a','#a8dcc7'],build(P,g){
    sph(.28,P.main,g,[0,.13,0],[1,.48,1],24);sph(.03,P.mainDark,g,[0,.265,0]);}},
  {id:'painting',need:17,kind:'wall',spot:'w0',colors:['#d6b07a','#f3e9dc','#e7a6c2','#6d5a7a'],build(P,g,ctx){
    box(.6,.74,.05,.015,P.main,g,[0,0,.025]);
    const tex=new THREE.CanvasTexture(paintFlowerCanvas(ctx.flower||{},192,240,7));tex.colorSpace=THREE.SRGBColorSpace;
    const art=new THREE.Mesh(new THREE.PlaneGeometry(.5,.63),new THREE.MeshStandardMaterial({map:tex,roughness:.9}));art.position.z=.052;g.add(art);}},
  {id:'gramophone',need:19,kind:'floor',spot:'f10',react:'music',colors:['#d6b07a','#e7a6c2','#9fd6bf','#b9a0dc'],build(P,g){
    box(.5,.44,.4,.03,P.wood,g,[0,.22,0]);box(.42,.16,.36,.03,P.woodDark,g,[0,.52,0]);
    g.userData.disk=cyl(.15,.15,.012,P.dark,g,[0,.606,0],24);cyl(.02,.02,.02,P.brass,g,[0,.62,0],8);
    const prof=[];for(let i=0;i<=10;i++){const t=i/10;prof.push(new THREE.Vector2(.01+Math.pow(t,3)*.13,t*.3));}
    const horn=new THREE.Mesh(new THREE.LatheGeometry(prof,24),P.mainDS);horn.position.set(.14,.6,-.1);horn.rotation.set(-.35,0,-.3);g.add(horn);}},
  {id:'table',need:21,kind:'floor',spot:'f6',colors:['#f3e9dc','#e7a6c2','#9fd6bf','#d6b07a'],build(P,g){
    cyl(.26,.26,.04,P.main,g,[0,.55,0],28);cyl(.025,.03,.52,P.wood,g,[0,.28,0],8);cyl(.14,.16,.03,P.wood,g,[0,.015,0],20);
    cyl(.07,.07,.008,P.white,g,[.05,.575,.04],16);cyl(.035,.03,.05,P.white,g,[.05,.6,.04],14);
    const h=new THREE.Mesh(new THREE.TorusGeometry(.016,.004,6,12),P.white);h.position.set(.09,.6,.04);g.add(h);}},
  {id:'clock',need:24,kind:'wall',spot:'w1',react:'chime',colors:['#e7a6c2','#9fd6bf','#f5cf54','#b9a0dc'],build(P,g){
    cyl(.22,.22,.05,P.main,g,[0,0,.025],32,[Math.PI/2,0,0]);cyl(.18,.18,.01,P.white,g,[0,0,.052],32,[Math.PI/2,0,0]);
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2;box(.012,.03,.004,0,P.dark,g,[Math.sin(a)*.155,Math.cos(a)*.155,.058],[0,0,-a]);}
    const hh=new THREE.Group();hh.position.z=.062;g.add(hh);box(.016,.09,.004,0,P.dark,hh,[0,.04,0]);
    const mh=new THREE.Group();mh.position.z=.066;g.add(mh);box(.01,.14,.004,0,P.dark,mh,[0,.065,0]);
    sph(.012,P.brass,g,[0,0,.07]);g.userData.hands=[hh,mh];}},
  {id:'mirror',need:27,kind:'wall',spot:'w2',colors:['#d6b07a','#f1c6d8','#f3e9dc','#9fd6bf'],build(P,g){
    box(.5,.72,.04,.06,P.main,g,[0,0,.02]);
    const glass=new THREE.Mesh(new THREE.PlaneGeometry(.4,.62),new THREE.MeshBasicMaterial({map:canvasTex(64,96,(x,w,h)=>{const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#e9f1ff');gr.addColorStop(1,'#a9b6d8');x.fillStyle=gr;x.fillRect(0,0,w,h);
      x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=6;x.beginPath();x.moveTo(8,40);x.lineTo(40,8);x.stroke();x.lineWidth=3;x.beginPath();x.moveTo(14,60);x.lineTo(56,18);x.stroke();})}));
    glass.position.z=.042;g.add(glass);}},
  {id:'teddy',need:30,kind:'floor',spot:'f8',react:'hug',colors:['#c9946a','#f4c4d6','#e9dcc8','#b9a0dc'],build(P,g){
    sph(.16,P.main,g,[0,.17,0],[1,1.05,.9]);sph(.12,P.main,g,[0,.4,.01]);for(const s of[-1,1]){sph(.045,P.main,g,[s*.09,.5,0]);sph(.055,P.main,g,[s*.15,.22,.05]);sph(.06,P.main,g,[s*.09,.05,.08],[1,.8,1.2]);}
    sph(.05,P.cream,g,[0,.37,.1],[1,.8,.8]);sph(.016,P.dark,g,[0,.39,.145]);for(const s of[-1,1])sph(.014,P.dark,g,[s*.045,.43,.105]);
    const bow=new THREE.Group();bow.position.set(0,.3,.09);g.add(bow);for(const s of[-1,1])sph(.035,P.bow,bow,[s*.035,0,0],[1,.6,.5]);}},
];

// ── persistence ──
function loadLayout(){try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');return{pos:o.pos||{},col:o.col||{},lamp:o.lamp!==false,seen:Array.isArray(o.seen)?o.seen:[]};}catch(e){return{pos:{},col:{},lamp:true,seen:[]};}}
function saveLayout(L){try{localStorage.setItem(KEY,JSON.stringify(L));}catch(e){}}

function injectCss(){
  if(document.querySelector('link[data-hs-css]'))return;
  const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/house.css',import.meta.url).href;l.dataset.hsCss='1';document.head.appendChild(l);
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/**
 * Opens the house. completed: number of bloomed flowers, or an array of completed flower ids / days.
 * opts: {onClose(layout), look (Nesa's look), sound (bool), flower (cfg for the painting)}
 * Returns {close()}.
 */
export function openHouse(stage,{completed=0,onClose=null,look=null,sound=null,flower=null}={}){
  injectCss();
  const count=Array.isArray(completed)?completed.length:Math.max(0,Number(completed)||0);
  const lastCfg=flower||(Array.isArray(completed)&&completed.length?flowers.find(f=>f.id===completed[completed.length-1]):null)||flowers[Math.max(0,Math.min(29,count-1))];
  const lowPower=!!stage.lowPower;
  let muted=sound===false;if(sound==null){try{const v=localStorage.getItem('daily-nesa-sound');muted=v==='0'||v==='off'||v==='false';}catch(e){}}
  const L=loadLayout();

  const scene=new THREE.Scene();scene.background=new THREE.Color(0x1b1220);
  const camera=new THREE.PerspectiveCamera(36,1,.1,50);

  // Lights: dim violet night, a warm key, the lamp, the string lights.
  scene.add(new THREE.HemisphereLight(0xa89be0,0x2a1b2c,.7));
  const key=new THREE.DirectionalLight(0xffe2d0,.85);key.position.set(2.5,4,5);scene.add(key);
  const moon=new THREE.DirectionalLight(0x9fb4ff,.35);moon.position.set(-1,3,-4);scene.add(moon);
  const lampLight=new THREE.PointLight(0xffb46b,0,4.5,1.6);scene.add(lampLight);
  const fairy=lowPower?null:new THREE.PointLight(0xffc8a0,0,5,1.5);if(fairy){fairy.position.set(0,2.1,-.9);scene.add(fairy);}

  // Shared materials.
  const S=o=>new THREE.MeshStandardMaterial(o);
  const P0={
    wood:S({color:0xc99a6c,roughness:.75}),woodDark:S({color:0x9b6b4a,roughness:.7}),white:S({color:0xfff7f2,roughness:.8}),cream:S({color:0xfff0e0,roughness:.85}),
    dark:S({color:0x3a2a30,roughness:.5}),green:S({color:0x7fb86e,roughness:.7}),brass:S({color:0xd6b07a,roughness:.3,metalness:.8}),soil:S({color:0x5a3e30,roughness:1}),
    glow:new THREE.MeshBasicMaterial({color:0xfff1c8}),book:S({color:0xffffff,roughness:.7}),bow:S({color:0xe2525e,roughness:.5}),
  };
  const ghostFill=new THREE.MeshBasicMaterial({color:0xffe6f0,transparent:true,opacity:.07,depthWrite:false});
  const ghostLine=new THREE.LineBasicMaterial({color:0xffd6e6,transparent:true,opacity:.45});

  // ── the room (cutaway: back and left walls) ──
  const room=new THREE.Group();scene.add(room);
  const floorTex=canvasTex(256,256,(x,w)=>{x.fillStyle='#c79a72';x.fillRect(0,0,w,w);for(let i=0;i<8;i++){x.fillStyle=i%2?'#bf9169':'#cda27b';x.fillRect(0,i*32,w,31);x.fillStyle='rgba(0,0,0,.12)';x.fillRect(((i*97)%200)+20,i*32,2,32);}});
  floorTex.wrapS=floorTex.wrapT=THREE.RepeatWrapping;floorTex.repeat.set(2,1.5);
  box(ROOM.w,.14,ROOM.d,.03,S({map:floorTex,roughness:.8}),room,[0,-.07,0]);
  const wallTex=canvasTex(128,128,(x,w)=>{x.fillStyle='#f4dde6';x.fillRect(0,0,w,w);x.fillStyle='rgba(231,166,194,.55)';for(let i=0;i<4;i++)for(let j=0;j<4;j++){const cx=i*32+(j%2)*16+8,cy=j*32+8;x.beginPath();x.moveTo(cx,cy+5);x.bezierCurveTo(cx-6,cy,cx-3,cy-5,cx,cy-2);x.bezierCurveTo(cx+3,cy-5,cx+6,cy,cx,cy+5);x.fill();}});
  wallTex.wrapS=wallTex.wrapT=THREE.RepeatWrapping;wallTex.repeat.set(5,3);
  const wallMat=S({map:wallTex,roughness:.95});
  box(ROOM.w,ROOM.h,.1,0,wallMat,room,[0,ROOM.h/2,ROOM.back-.05]);
  const lw=box(ROOM.d,ROOM.h,.1,0,wallMat,room,[ROOM.left-.05,ROOM.h/2,0],[0,Math.PI/2,0]);lw.material=wallMat;
  const trim=S({color:0xfff3f6,roughness:.7});
  box(ROOM.w,.12,.04,0,trim,room,[0,.06,ROOM.back+.02]);box(.04,.12,ROOM.d,0,trim,room,[ROOM.left+.02,.06,0]);
  box(ROOM.w+.1,.06,.16,0,trim,room,[0,ROOM.h,ROOM.back-.05]);box(.16,.06,ROOM.d,0,trim,room,[ROOM.left-.05,ROOM.h,0]);
  // Window with the night sky (moon and stars) and little curtains.
  const sky=canvasTex(128,128,(x,w)=>{const gr=x.createLinearGradient(0,0,0,w);gr.addColorStop(0,'#1d1a44');gr.addColorStop(1,'#4b3266');x.fillStyle=gr;x.fillRect(0,0,w,w);
    x.fillStyle='#fff';for(let i=0;i<40;i++){x.globalAlpha=.4+Math.random()*.6;x.beginPath();x.arc(Math.random()*w,Math.random()*w*.85,Math.random()*1.3+.3,0,7);x.fill();}
    x.globalAlpha=1;x.fillStyle='#fff6d8';x.shadowColor='#fff3c0';x.shadowBlur=14;x.beginPath();x.arc(88,36,13,0,7);x.fill();x.shadowBlur=0;x.fillStyle='#2a2454';x.beginPath();x.arc(94,32,11,0,7);x.fill();});
  const win=new THREE.Group();win.position.set(.05,1.55,ROOM.back+.01);room.add(win);
  const skyM=new THREE.Mesh(new THREE.PlaneGeometry(1.0,.9),new THREE.MeshBasicMaterial({map:sky}));skyM.position.z=.005;win.add(skyM);
  const frameM=S({color:0xfff6f0,roughness:.6});
  box(1.12,.06,.06,0,frameM,win,[0,.48,.03]);box(1.12,.06,.06,0,frameM,win,[0,-.48,.03]);box(.06,.96,.06,0,frameM,win,[-.53,0,.03]);box(.06,.96,.06,0,frameM,win,[.53,0,.03]);
  box(.04,.9,.04,0,frameM,win,[0,0,.03]);box(1.0,.04,.04,0,frameM,win,[0,.05,.03]);box(1.3,.05,.16,0,frameM,win,[0,-.52,.08]);
  const curtainM=S({color:0xe7a6c2,roughness:.9,side:THREE.DoubleSide});
  for(const s of[-1,1]){const c=box(.22,1.05,.05,.02,curtainM,win,[s*.66,.02,.07]);c.scale.x=1;}

  // ── items ──
  const items=new Map();          // id → {def,group,unlocked,spot,mat,hit,...}
  const occupied=new Map();       // spotKey → id
  const ctx={flower:lastCfg};
  const hitBoxes=[];
  function buildItem(def){
    const unlocked=count>=def.need;
    const ci=clamp(L.col[def.id]|0,0,def.colors.length-1);
    const main=S({color:def.colors[ci],roughness:.7});
    const mainDS=S({color:def.colors[ci],roughness:.6,side:THREE.DoubleSide});
    const mainDark=S({color:new THREE.Color(def.colors[ci]).multiplyScalar(.8),roughness:.8});
    const glowMain=new THREE.MeshBasicMaterial({color:def.colors[ci]});
    const P={...P0,main,mainDS,mainDark,glowMain};
    const g=new THREE.Group();g.name='item-'+def.id;def.build(P,g,ctx);
    const it={def,group:g,unlocked,mats:[main,mainDS,mainDark,glowMain],ci,spot:null,bounce:0,lift:0,pos:V(),target:V()};
    if(!unlocked){
      // Soft outline: merge every mesh into one faint fill + one edge outline, plus a "N more flowers" label.
      g.updateMatrixWorld(true);const geos=[];
      g.traverse(o=>{if(o.isMesh){let ge=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(ge.attributes))if(k!=='position')ge.deleteAttribute(k);ge.applyMatrix4(o.matrixWorld);geos.push(ge);}});
      const merged=geos.length?mergeGeometries(geos,false):null;geos.forEach(x=>x.dispose());
      g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});while(g.children.length)g.remove(g.children[0]);
      it.mats.forEach(m=>{m.map&&m.map.dispose();m.dispose();});it.mats=[];
      if(merged){g.add(new THREE.Mesh(merged,ghostFill));const e=new THREE.EdgesGeometry(merged,28);g.add(new THREE.LineSegments(e,ghostLine));}
      const lab=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(256,80,(x,w,h)=>{x.fillStyle='rgba(42,27,44,.78)';x.beginPath();x.roundRect(4,8,w-8,h-16,30);x.fill();
        x.fillStyle='#ffe0ec';x.font='600 30px Vazirmatn, system-ui, sans-serif';x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillText('🌸 '+T.need(def.need-count),w/2,h/2+2);}),transparent:true,depthTest:false}));
      lab.scale.set(.5,.16,1);lab.renderOrder=10;it.label=lab;g.add(lab);
    }
    // Invisible hit box from the bounds.
    const bb=new THREE.Box3().setFromObject(g);const sz=bb.getSize(V()),c=bb.getCenter(V());
    if(it.label){it.label.position.set(c.x,bb.max.y+.15,c.z+.05);}
    const hit=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.25,sz.x+.06),Math.max(.25,sz.y+.06),Math.max(.12,sz.z+.06)),new THREE.MeshBasicMaterial({visible:false}));
    hit.position.copy(c);hit.userData.id=def.id;g.add(hit);hitBoxes.push(hit);it.hit=hit;it.height=sz.y;
    scene.add(g);items.set(def.id,it);return it;
  }
  function placeAt(it,key,instant){
    if(it.spot)occupied.delete(it.spot);it.spot=key;occupied.set(key,it.def.id);
    const sp=SPOTS[key];it.target.copy(sp.p);it.group.rotation.y=sp.ry||0;if(instant)it.pos.copy(sp.p);
  }
  ITEMS.forEach(buildItem);
  // Fixed items first, then saved spots (validated), then defaults, then any free spot.
  for(const it of items.values()){if(it.def.kind==='fixed'){it.group.position.copy(it.def.at);it.pos.copy(it.def.at);it.target.copy(it.def.at);}}
  const pending=[];
  for(const it of items.values()){if(it.def.kind==='fixed')continue;const k=it.unlocked?L.pos[it.def.id]:null;
    if(k&&SPOTS[k]&&SPOTS[k].kind===it.def.kind&&!occupied.has(k))placeAt(it,k,true);else pending.push(it);}
  for(const it of pending){let k=it.def.spot;if(occupied.has(k))k=Object.keys(SPOTS).find(s=>SPOTS[s].kind===it.def.kind&&!occupied.has(s));if(k)placeAt(it,k,true);}
  for(const it of items.values())it.group.position.copy(it.pos);
  // Newly unlocked since last visit: a little bounce and hearts.
  const fresh=[...items.values()].filter(it=>it.unlocked&&!L.seen.includes(it.def.id));
  L.seen=[...items.values()].filter(it=>it.unlocked).map(it=>it.def.id);saveLayout(L);

  // ── Nesa and the cat ──
  const nesa=createNesaFigure({look:look||{}});nesa.root.scale.setScalar(.88*.8);scene.add(nesa.root);
  const cat=createCatFigure({age:1});cat.root.scale.multiplyScalar(.85);scene.add(cat.root);
  function seatNesa(){
    const arm=items.get('armchair'),cu=items.get('cushion');
    const s=arm.unlocked?arm:cu.unlocked?cu:null;
    if(s){const G=s.group.position;nesa.root.position.set(G.x,G.y+s.def.seat+.07-.4*nesa.root.scale.y,G.z+.04);nesa.root.rotation.y=0;nesa.set({sit:1});}
    else{nesa.root.position.set(-.15,0,.55);nesa.set({sit:0});nesa.root.rotation.y=Math.atan2(camera.position.x-nesa.root.position.x,camera.position.z-nesa.root.position.z)*.6;}
    const cb=items.get('catbed');
    if(cb.unlocked){const G=cb.group.position;cat.root.position.set(G.x,G.y+.06,G.z);cat.root.rotation.y=.6;cat.set({sleep:true});}
    else{cat.root.position.set(.55,0,.7);cat.root.rotation.y=-.5;}
  }

  // ── little effects: hearts / notes ──
  const heartTex=canvasTex(64,64,x=>{x.fillStyle='#ff8fb0';x.beginPath();x.moveTo(32,54);x.bezierCurveTo(4,34,10,8,32,20);x.bezierCurveTo(54,8,60,34,32,54);x.fill();});
  const noteTex=canvasTex(64,64,x=>{x.fillStyle='#ffe2ee';x.font='bold 46px serif';x.textAlign='center';x.textBaseline='middle';x.fillText('♪',32,34);});
  const fx=Array.from({length:lowPower?4:8},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:heartTex,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);return{s,t:0,v:V()};});
  function puff(tex,at,n=1){let c=0;for(const p of fx){if(c>=n)break;if(p.s.visible)continue;c++;p.s.material.map=tex;p.s.visible=true;p.t=-c*.15;p.s.position.copy(at).add(V((Math.random()-.5)*.2,0,(Math.random()-.5)*.1));p.v.set((Math.random()-.5)*.1,.35,0);p.s.material.opacity=0;}}

  // ── spot markers while dragging ──
  const markFloorGeo=new THREE.RingGeometry(.2,.26,32).rotateX(-Math.PI/2),markWallGeo=new THREE.PlaneGeometry(.5,.5);
  const markMat=new THREE.MeshBasicMaterial({color:0xffd6e6,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
  const markHot=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide});
  const markers={};for(const k in SPOTS){const sp=SPOTS[k];const m=new THREE.Mesh(sp.kind==='floor'?markFloorGeo:markWallGeo,markMat);m.position.copy(sp.p);if(sp.kind==='floor')m.position.y=.012;else{m.rotation.y=sp.ry;m.position.x+=sp.ry?.01:0;m.position.z+=sp.ry?0:.01;}m.visible=false;scene.add(m);markers[k]=m;}

  // ── camera: fits the room height; on narrow screens you slide left/right ──
  const cam={pan:0,panT:0,range:0,dist:6,tgt:V()};
  const canvas=stage.renderer.domElement;
  function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;camera.aspect=w/h;
    const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));const distH=2.0/tan,distW=2.55/(tan*camera.aspect);
    cam.dist=Math.max(distH,Math.min(distW,distH*1.45));cam.range=Math.max(0,2.45-cam.dist*tan*camera.aspect);cam.panT=clamp(cam.panT,-cam.range,cam.range);
    camera.updateProjectionMatrix();}
  addEventListener('resize',resize);resize();
  const camDir=V(.12,.46,1).normalize();
  function applyCam(dt){cam.pan+=(cam.panT-cam.pan)*(1-Math.exp(-dt*8));cam.tgt.set(cam.pan,1.12,.15);camera.position.copy(cam.tgt).addScaledVector(camDir,cam.dist);camera.lookAt(cam.tgt);}
  cam.panT=0;cam.pan=cam.panT;applyCam(1);seatNesa();

  // ── audio (gramophone, clock) ──
  let ac=null;
  function tune(notes,step=.28,type='triangle',vol=.07){if(muted)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume&&ac.resume();
    notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;const t0=ac.currentTime+i*step;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.02);g.gain.exponentialRampToValueAtTime(.001,t0+step*1.8);o.connect(g).connect(ac.destination);o.start(t0);o.stop(t0+step*2);});}catch(e){}}

  // ── DOM ──
  const ui=document.createElement('div');ui.className='hs-ui';ui.dir='rtl';
  const unlockedN=[...items.values()].filter(i=>i.unlocked).length;
  ui.innerHTML=`<div class="hs-top"><div class="hs-title"><b>${esc(T.title)}</b><span>${esc(T.unlocked(unlockedN,ITEMS.length))}</span></div><button class="hs-x" aria-label="${esc(T.close)}">✕</button></div>
    <div class="hs-hint">${esc(T.hint)}</div><div class="hs-bubble" hidden></div><div class="hs-bar" hidden></div>`;
  document.body.appendChild(ui);requestAnimationFrame(()=>ui.classList.add('hs-in'));
  const bar=ui.querySelector('.hs-bar'),bubble=ui.querySelector('.hs-bubble'),hint=ui.querySelector('.hs-hint');
  setTimeout(()=>hint.classList.add('hs-fade'),5200);
  let bubbleT=null;function say(msg){bubble.textContent=msg;bubble.hidden=false;bubble.classList.remove('hs-pop');void bubble.offsetWidth;bubble.classList.add('hs-pop');clearTimeout(bubbleT);bubbleT=setTimeout(()=>bubble.hidden=true,2600);}
  let selected=null;
  function select(it){selected=it;
    if(!it){bar.hidden=true;return;}
    if(!it.unlocked){bar.hidden=true;say(T.lockedMsg(it.def.need-count));return;}
    const actLabel={lamp:lampOn?T.lampOff:T.lampOn,music:T.play,hug:T.hug,chime:T.chime}[it.def.react];
    bar.innerHTML=`<b>${esc(ITEM_NAMES[it.def.id]||it.def.id)}</b><div class="hs-sw" role="group" aria-label="${esc(T.colour)}">${it.def.colors.map((c,i)=>`<button data-c="${i}" class="${i===it.ci?'hs-on':''}" style="--c:${c}" aria-label="${esc(T.colour)} ${i+1}"></button>`).join('')}</div>${actLabel?`<button class="hs-act">${esc(actLabel)}</button>`:''}${it.def.kind==='fixed'?`<small>${esc(T.fixed)}</small>`:''}`;
    bar.hidden=false;it.bounce=1;}
  bar.addEventListener('click',e=>{const it=selected;if(!it)return;const b=e.target.closest('button');if(!b)return;
    if(b.dataset.c!=null){it.ci=+b.dataset.c;const c=it.def.colors[it.ci];it.mats[0].color.set(c);it.mats[1].color.set(c);it.mats[2].color.set(c).multiplyScalar(.8);it.mats[3].color.set(c);
      L.col[it.def.id]=it.ci;saveLayout(L);it.bounce=1;bar.querySelectorAll('.hs-sw button').forEach(x=>x.classList.toggle('hs-on',x===b));}
    else if(b.classList.contains('hs-act')){react(it);select(it);}});
  ui.querySelector('.hs-x').addEventListener('click',()=>close());

  // ── reactions ──
  let lampOn=L.lamp,lampK=lampOn?1:0,spin=0,teddyHop=-1;
  function react(it){const id=it.def.id;
    if(id==='lamp'){lampOn=!lampOn;L.lamp=lampOn;saveLayout(L);tune([lampOn?880:660],.12,'sine',.04);}
    else if(id==='gramophone'){spin=3.4;tune([523.25,659.25,783.99,659.25,698.46,587.33,523.25,392,523.25]);const p=it.pos.clone();p.y+=.9;puff(noteTex,p,3);setTimeout(()=>puff(noteTex,p,2),900);}
    else if(id==='teddy'){teddyHop=0;const p=it.pos.clone();p.y+=.6;puff(heartTex,p,2);}
    else if(id==='clock'){tune([659.25,523.25,587.33,392],.4,'sine',.05);it.bounce=1;}
  }

  // ── pointer: tap / drag items, tap Nesa or the cat, slide the room ──
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),tv=V();
  function setRay(e){const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);return r;}
  function screenOf(p,r){tv.copy(p).project(camera);return{x:r.left+(tv.x+1)/2*r.width,y:r.top+(1-tv.y)/2*r.height};}
  let press=null;
  function onDown(e){
    if(e.button>0)return;setRay(e);
    const h=ray.intersectObjects(hitBoxes,false)[0];const it=h?items.get(h.object.userData.id):null;
    const dN=nesa.hit(ray.ray),dC=cat.hit(ray.ray);
    let who=it?'item':null,best=h?h.distance:Infinity;
    if(dN!=null&&dN<best){who='nesa';best=dN;}if(dC!=null&&dC<best){who='cat';best=dC;}
    press={x:e.clientX,y:e.clientY,t:performance.now(),who,it,moved:false,drag:false,pan0:cam.panT,id:e.pointerId};
    try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  }
  function onMove(e){if(!press)return;const dx=e.clientX-press.x,dy=e.clientY-press.y;
    if(!press.moved&&Math.hypot(dx,dy)>9){press.moved=true;
      if(press.who==='item'&&press.it.unlocked&&press.it.def.kind!=='fixed'){press.drag=true;press.it.lift=1;press.from=press.it.spot;press.hot=null;select(null);
        for(const k in SPOTS)markers[k].visible=SPOTS[k].kind===press.it.def.kind&&(!occupied.has(k)||k===press.it.spot);}}
    if(press.drag){const r=canvas.getBoundingClientRect();let best=null,bd=1e9;
      for(const k in SPOTS){if(!markers[k].visible)continue;const s=screenOf(SPOTS[k].p,r);const d=Math.hypot(s.x-e.clientX,s.y-e.clientY);if(d<bd){bd=d;best=k;}}
      if(best&&bd<110&&best!==press.hot){if(press.hot)markers[press.hot].material=markMat;press.hot=best;markers[best].material=markHot;
        const sp=SPOTS[best];press.it.target.copy(sp.p);press.it.group.rotation.y=sp.ry||0;}}
    else if(press.moved&&press.who!=='item'||press.moved&&press.it&&(!press.it.unlocked||press.it.def.kind==='fixed')){
      const r=canvas.getBoundingClientRect();const k=2*cam.dist*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect/r.width;
      cam.panT=clamp(press.pan0-dx*k,-cam.range,cam.range);}}
  function onUp(e){if(!press)return;const p=press;press=null;
    if(p.drag){const it=p.it;it.lift=0;for(const k in SPOTS){markers[k].visible=false;markers[k].material=markMat;}
      if(p.hot&&p.hot!==p.from){placeAt(it,p.hot);L.pos[it.def.id]=p.hot;saveLayout(L);it.bounce=1;}
      else{const sp=SPOTS[it.spot];it.target.copy(sp.p);it.group.rotation.y=sp.ry||0;}
      return;}
    if(p.moved||performance.now()-p.t>600)return;
    if(p.who==='item')select(p.it);
    else if(p.who==='nesa'){select(null);Math.random()<.5?nesa.wave():nesa.giggle();tv.copy(nesa.root.position);tv.y+=.9;puff(heartTex,tv,2);say(T.nesaTap[Math.floor(Math.random()*T.nesaTap.length)]);}
    else if(p.who==='cat'){select(null);cat.hop();tv.copy(cat.root.position);tv.y+=.4;puff(heartTex,tv,1);say(T.catTap);
      if(items.get('catbed').unlocked)setTimeout(()=>{if(!closed)cat.set({sleep:true});},4000);}
    else select(null);}
  canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointermove',onMove);
  canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);

  // ── frame ──
  const now=new Date();let clockT=now.getHours()*3600+now.getMinutes()*60+now.getSeconds();let freshT=0;
  function update(dt,t){
    dt=Math.min(dt,.05);applyCam(dt);
    for(const it of items.values()){
      if(it.def.kind!=='fixed'){it.pos.lerp(it.target,1-Math.exp(-dt*(press&&press.drag&&press.it===it?14:9)));}
      const ly=press&&press.drag&&press.it===it?.18+Math.sin(t*8)*.02:0;
      it.bounce=Math.max(0,it.bounce-dt*2.2);const b=it.bounce>0?Math.sin(it.bounce*Math.PI*3)*it.bounce*.12:0;
      it.group.position.set(it.pos.x,it.pos.y+ly,it.pos.z);it.group.scale.set(1-b*.5,1+b,1-b*.5);
      if(it.label)it.label.material.opacity=.75+.25*Math.sin(t*2+it.def.need);}
    if(freshT<3&&fresh.length){freshT+=dt;if(freshT>.6&&!fresh._done){fresh._done=true;fresh.forEach(it=>{it.bounce=1;tv.copy(it.pos);tv.y+=(it.height||.5)+.2;puff(heartTex,tv,1);});if(fresh.length)say(fresh.length>3?T.newMany(fresh.length):T.newItem+' '+fresh.map(i=>ITEM_NAMES[i.def.id]).join('، '));}}
    // Lamp light follows the lamp.
    const lamp=items.get('lamp');lampK+=((lampOn&&lamp.unlocked?1:0)-lampK)*(1-Math.exp(-dt*6));
    lampLight.intensity=lampK*(lowPower?2.2:3.2);lampLight.position.copy(lamp.group.position).add(lamp.group.userData.lightAt||tv.set(0,1.1,0));
    if(lamp.group.userData.bulb)lamp.group.userData.bulb.material.color.setRGB(.55+.45*lampK,.5+.45*lampK,.45+.33*lampK);
    if(fairy)fairy.intensity=items.get('lights').unlocked?.9+.15*Math.sin(t*2.3):0;
    // Gramophone, clock, teddy.
    const gr=items.get('gramophone');if(spin>0&&gr.group.userData.disk){spin-=dt;gr.group.userData.disk.rotation.y+=dt*5;}
    clockT+=dt;const ck=items.get('clock').group.userData.hands;if(ck){ck[0].rotation.z=-(clockT/43200)*Math.PI*2;ck[1].rotation.z=-(clockT/3600)*Math.PI*2;}
    if(teddyHop>=0){teddyHop+=dt/.6;const td=items.get('teddy');td.group.position.y+=Math.sin(Math.min(1,teddyHop)*Math.PI)*.2;if(teddyHop>=1)teddyHop=-1;}
    seatNesa();nesa.update(dt,t);cat.update(dt,t);
    for(const p of fx){if(!p.s.visible)continue;p.t+=dt;if(p.t<0)continue;const k=p.t/1.5;p.s.position.addScaledVector(p.v,dt);p.s.material.opacity=k<.15?k/.15:Math.max(0,1-(k-.15)/.85);p.s.scale.setScalar(.12*(.6+.4*Math.min(1,k*4)));if(k>=1)p.s.visible=false;}
  }

  // ── take over the canvas ──
  const prevControls=stage.controls?stage.controls.enabled:true;if(stage.controls)stage.controls.enabled=false;
  stage.setOverride({scene,camera,update});
  let closed=false;
  function close(){
    if(closed)return;closed=true;
    stage.setOverride(null);if(stage.controls)stage.controls.enabled=prevControls;
    canvas.removeEventListener('pointerdown',onDown);canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);
    removeEventListener('resize',resize);clearTimeout(bubbleT);
    ui.classList.remove('hs-in');setTimeout(()=>ui.remove(),350);
    if(ac){try{ac.close();}catch(e){}ac=null;}
    // Release everything this room made.
    const mats=new Set(),texs=new Set();
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>mats.add(x));});
    [...Object.values(P0),ghostFill,ghostLine,markMat,markHot].forEach(m=>mats.add(m));
    markFloorGeo.dispose();markWallGeo.dispose();
    mats.forEach(m=>{for(const k of['map','emissiveMap','alphaMap'])if(m[k])texs.add(m[k]);m.dispose();});
    [heartTex,noteTex,...texs].forEach(t=>t.dispose());
    scene.clear();
    onClose&&onClose({pos:{...L.pos},col:{...L.col},lamp:L.lamp});
  }
  return{close,get layout(){return JSON.parse(JSON.stringify(L));},_debug:{items,occupied,scene,camera,cam,select,react,nesa,cat,update}};
}
