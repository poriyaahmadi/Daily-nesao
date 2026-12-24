// «گل نسا»: a one-of-a-kind flower designed from Nesa's name and birth date.
//   15 outer petals  → the 15th (day of birth)
//    9 middle petals → September, the 9th month
//    7 inner petals  → 2007
//    3 sepals        → the three letters of «نسا»
//   outer colours    → the thin waxing crescent moon of her birth night (silver-lilac on a dusk-violet base);
//                      every outer petal carries a crescent-shaped notch, as deep as that night's lit sliver
//   middle colours   → late-summer apricot and peach; centre → the gold of end-of-summer wheat
// It plugs in anywhere through cfg.species (bouquet, garden, buildSingle).
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {FlowerSystem,GOLDEN,mix,lighten} from './flowers.js';
import {petalGeometry,tint,seeded,glowTexture} from './geometry.js';
import {BIRTH} from './texts.js';
import {moonIllumination,moonPhase} from './sky.js';

// ───────────── Editable texts (the giver talking to Nesa) ─────────────
const fa=n=>Number(n).toLocaleString('fa-IR',{useGrouping:false});
const TEXT={
  title:'گل نسا',
  subtitle:'یه گل که توی دنیا فقط یه دونه‌ست',
  close:'مرسی',
};
/** The story lines; {day},{month},{year},{yearDigit},{letters},{moon} are filled from the design. */
const STORY_TEMPLATE=[
  'این گل رو هیچ‌جای دنیا پیدا نمی‌کنی؛ از روی اسم و تاریخ تولدت طراحیش کردم.',
  '{day} گلبرگ بیرونی برای روز {day}م، {month} گلبرگ وسط برای ماه {month}م (سپتامبر)، و {yearDigit} گلبرگ کوچیک اون تو برای سال {year}.',
  'رنگ گلبرگای بیرونی از هلال باریک ماهِ شب تولدته که فقط {moon}٪ش روشن بود؛ سر هر گلبرگ هم یه هلال کوچیک داره.',
  'وسطش رنگ هلو و طلایی آخرای تابستونه، و {letters} تا کاسبرگ زیرش برای {letters} حرف اسمت.',
];

const TAU=Math.PI*2;
const NAME='نسا';

/** The numbers behind the design, all derived from BIRTH and the name. */
export function nesaDesign({birth=BIRTH,name=NAME}={}){
  const [y,m,d]=String(birth.date).split('-').map(Number);
  const night=new Date(Date.UTC(y,m-1,d,18,30));                  // the evening of her birthday (Tehran)
  const lit=moonIllumination(night),phase=moonPhase(night);
  const letters=[...String(name).replace(/\s/g,'')].length||3;
  return{day:d,month:m,year:y,yearDigit:(y%10)||y%9||7,letters,lit,phase,
    outer:Math.max(5,Math.min(24,d)),middle:Math.max(3,Math.min(12,m)),inner:Math.max(3,Math.min(12,(y%10)||7)),sepals:Math.max(3,Math.min(6,letters))};
}
const D=nesaDesign();
export const NESA_FLOWER_STORY=STORY_TEMPLATE.map(l=>l.replace(/\{(\w+)\}/g,(_,k)=>k==='moon'?fa(Math.round(D.lit*100)):k in D?fa(D[k]):_));

const COL={
  dusk:'#6f58a0',moon:'#c6b6e6',silver:'#efe9fa',pearl:'#fffdf6',
  apricot:'#f2a77e',peach:'#ffd2b0',rose:'#e48f93',gold:'#f0c35a',wheat:'#e7c98d',sepal:'#5f7f62',
};

/** The species: same contract as js/species.js entries. */
export function nesaSpecies(design=D){
  const dd=design,notch=.07+dd.lit*.55;
  return{diameter:1.05,vis:.82,gyp:5,euc:8,leaf:'lance',closesAtNight:.35,nightTight:.3,tracksSun:.12,
    build(sys,cfg,head,rng){
      // Outer: wide moon petals, lightly reflexed, each tip cut by a small crescent.
      const gO=[0,1].map(v=>sys.geo('nesa-o'+v,()=>petalGeometry({length:.5-v*.05,width:.27+v*.02,baseP:.5,tipP:.55,cup:.42,curl:.32+v*.12,curlP:2.4,
        ruffle:.018,ruffleFreq:5,notch,wobble:.025,base:COL.dusk,mid:COL.moon,tip:COL.silver,edge:COL.pearl,edgeAmt:.55,midribColor:mix(COL.dusk,COL.moon,.5),segU:10,segV:16,seed:150+v})));
      for(let i=0;i<dd.outer;i++)sys.part(gO[i%2],'petal',{head,az:i/dd.outer*TAU,r:.04,h:-(i%2)*.006,tc:.55,to:1.38+(i%2)*.1+(rng()-.5)*.05,roll:(rng()-.5)*.08,s:i%2?.95:1.02});
      // Middle: late-summer apricot, cupped.
      const gM=sys.geo('nesa-m',()=>petalGeometry({length:.29,width:.22,baseP:.45,tipP:.38,cup:.85,curl:-.05,ruffle:.03,ruffleFreq:6,base:COL.rose,mid:COL.apricot,tip:COL.peach,edge:COL.pearl,edgeAmt:.35,segU:8,segV:12,seed:160}));
      for(let i=0;i<dd.middle;i++)sys.part(gM,'petal',{head,az:(i+.5)/dd.middle*TAU,r:.03,h:.022,tc:.25,to:.95+(rng()-.5)*.06,delay:.12,roll:(rng()-.5)*.1});
      // Inner: a small rose-gold crown.
      const gI=sys.geo('nesa-i',()=>petalGeometry({length:.2,width:.16,baseP:.45,tipP:.35,cup:1.1,curl:-.25,base:COL.rose,mid:mix(COL.rose,COL.peach,.5),tip:COL.peach,segU:6,segV:10,seed:170}));
      for(let i=0;i<dd.inner;i++)sys.part(gI,'petal',{head,az:i/dd.inner*TAU+.2,r:.018,h:.045,tc:.08,to:.42,delay:.25});
      // Centre: a dome of wheat-gold florets with pearl anthers around it.
      const gFl=sys.geo('floret',()=>tint(new THREE.IcosahedronGeometry(1,1),'#ffffff'));
      const c0=new THREE.Color(COL.gold),c1=new THREE.Color(COL.wheat),c=new THREE.Color();
      for(let k=0;k<54;k++){const t=Math.sqrt((k+.5)/54);c.copy(c0).lerp(c1,t);if(t>.75&&k%3===0)c.set(COL.pearl);
        sys.part(gFl,'solid',{head,az:k*GOLDEN,r:.05*t,h:.07+.028*(1-t*t),s:.0105,color:c.getHex()});}
      const gFil=sys.geo('fil',()=>tint(new THREE.CylinderGeometry(.0035,.005,1,4).translate(0,.5,0),'#ffffff'));
      const gB=sys.geo('ball',()=>tint(new THREE.IcosahedronGeometry(1,2),'#ffffff'));
      for(let k=0;k<dd.outer;k++){const az=k/dd.outer*TAU+.1,tilt=.55;
        sys.part(gFil,'solid',{head,az,r:.05,h:.05,tc:tilt,s:[1,.09,1],color:new THREE.Color(COL.wheat).getHex()});
        sys.part(gB,'solid',{head,az,r:.05+Math.sin(tilt)*.09,h:.05+Math.cos(tilt)*.09,s:.009,color:new THREE.Color(COL.pearl).getHex()});}
      // Sepals: one per letter of her name.
      const gS=sys.geo('nesa-sepal',()=>petalGeometry({length:.2,width:.09,baseP:.4,tipP:1,cup:.3,curl:.5,base:'#3f6b42',mid:COL.sepal,tip:lighten(COL.sepal,.15),segU:4,segV:8,seed:180}));
      for(let i=0;i<dd.sepals;i++)sys.part(gS,'leaf',{head,az:i/dd.sepals*TAU+.5,h:-.02,r:.02,tc:2.05,s:1});
    }};
}

/** A flower cfg (like data.js entries) for «گل نسا». */
export function nesaFlowerCfg(opts={}){
  const design=opts.birth||opts.name?nesaDesign(opts):D;
  return{id:'nesa',fa:TEXT.title,en:'Nesa Flower',shape:'nesa',petal:COL.moon,light:COL.silver,deep:COL.dusk,center:COL.gold,species:nesaSpecies(design),design};
}

/** One «گل نسا», open, pointing up at the origin. Returns a THREE.Group (userData.system, userData.dispose). */
export function buildNesaFlower({scale=1,open=1,seed=15}={}){
  const cfg=nesaFlowerCfg(),sp=cfg.species,rng=seeded(seed);
  const sys=new FlowerSystem();
  const h=sys.addHead(new THREE.Vector3(),new THREE.Vector3(0,1,0),scale*sp.vis/sp.diameter,0);
  sys.markFlower(h,sp.vis*.5*scale,rng,sp);sp.build(sys,cfg,h,rng);
  const g=new THREE.Group();sys.build(g);sys.setOpen(open);sys.tick(0);
  g.userData.system=sys;g.userData.cfg=cfg;
  g.userData.dispose=()=>{for(const x of sys.geos.values())x.dispose();for(const m of sys.mats.values())m.dispose();};
  return g;
}

// ───────────── a small self-contained 3D viewer (also used by graft.js and colorcam.js) ─────────────
/** Renders into `canvas` with its own WebGL context. Call dispose() to release it. */
export function miniViewer(canvas,{camPos=[0,1.02,.72],look=[0,.04,0],fov=30,spin=.5,exposure=1.1}={}){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:false});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=exposure;
  const scene=new THREE.Scene();const pm=new THREE.PMREMGenerator(renderer);const env=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environment=env;scene.environmentIntensity=.6;
  scene.add(new THREE.HemisphereLight(0xfff4ee,0x6a5060,.9));const key=new THREE.DirectionalLight(0xfff0e2,2.2);key.position.set(2,5,4);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffc6d6,1.4);rim.position.set(-2,3,-4);scene.add(rim);
  const camera=new THREE.PerspectiveCamera(fov,2,.05,30);camera.position.set(...camPos);camera.lookAt(...look);
  const holder=new THREE.Group();scene.add(holder);
  const clock=new THREE.Clock();let onFrame=null,alive=true;
  function resize(){const r=canvas.getBoundingClientRect();const w=r.width||300,h=r.height||150;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  renderer.setAnimationLoop(()=>{if(!alive)return;const dt=Math.min(.05,clock.getDelta());holder.rotation.y+=dt*spin;onFrame&&onFrame(dt,clock.elapsedTime);renderer.render(scene,camera);});
  requestAnimationFrame(resize);window.addEventListener('resize',resize);
  return{renderer,scene,camera,holder,resize,set onFrame(f){onFrame=f;},
    dispose(){alive=false;window.removeEventListener('resize',resize);renderer.setAnimationLoop(null);env.dispose();pm.dispose();renderer.dispose();renderer.forceContextLoss();}};
}

let cssDone=false;
export function graftCss(){if(cssDone||document.querySelector('link[data-graft-css]')){cssDone=true;return;}cssDone=true;
  const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/graft.css',import.meta.url).href;l.dataset.graftCss='1';document.head.appendChild(l);}

/**
 * The first showing: a dark glass card, a crescent moon rising behind a bud that unfolds into «گل نسا»,
 * then the story lines one by one. Returns {close}.
 */
export function revealNesaFlower({onClose}={}){
  graftCss();
  const back=document.createElement('div');back.className='nf-back';
  back.innerHTML=`<div class="nf-card" dir="rtl" role="dialog" aria-label="${TEXT.title}">
    <div class="nf-view"><canvas></canvas></div>
    <h2 class="nf-title">${TEXT.title}</h2><p class="nf-sub">${TEXT.subtitle}</p>
    <div class="nf-story">${NESA_FLOWER_STORY.map(l=>`<p>${l}</p>`).join('')}</div>
    <button class="nf-close">${TEXT.close}</button></div>`;
  document.body.appendChild(back);
  requestAnimationFrame(()=>back.classList.add('nf-in'));
  const v=miniViewer(back.querySelector('canvas'),{camPos:[0,1.45,1.6],look:[0,.1,0],spin:.35,exposure:1.05});
  // A thin crescent behind the flower.
  const moonTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
    const gr=x.createRadialGradient(128,128,40,128,128,128);gr.addColorStop(0,'rgba(220,210,255,.35)');gr.addColorStop(1,'rgba(220,210,255,0)');x.fillStyle=gr;x.fillRect(0,0,256,256);
    x.fillStyle='#fbf6ff';x.beginPath();x.arc(128,128,62,0,TAU);x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(128-62*(.35+D.lit*1.3),128,62,0,TAU);x.fill();
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex,transparent:true,depthWrite:false,opacity:0}));moon.scale.setScalar(.42);moon.position.set(.5,.2,-.7);v.scene.add(moon);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture('rgba(255,230,240,.5)','rgba(255,230,240,0)'),transparent:true,depthWrite:false,opacity:0}));halo.scale.setScalar(1.4);halo.position.set(0,.1,-.2);v.scene.add(halo);
  const flower=buildNesaFlower({open:.02,scale:1.05});v.holder.add(flower);
  const sys=flower.userData.system;let t=0;
  const lines=[...back.querySelectorAll('.nf-story p')];
  v.onFrame=dt=>{t+=dt;
    moon.material.opacity=Math.min(1,t/1.5);moon.position.y=.05+Math.min(1,t/3)*.3;
    halo.material.opacity=Math.min(.9,Math.max(0,(t-1)/2));
    const k=Math.min(1,Math.max(0,(t-.8)/4.2)),e=1-Math.pow(1-k,3);
    if(k<1||sys.open<1){sys.setOpen(.02+.98*e);sys.tick(0);}
    sys.glow.uGlow.value=.25+.1*Math.sin(t*1.3);
    lines.forEach((p,i)=>p.classList.toggle('on',t>4.2+i*1.6));};
  let closed=false;
  function close(){if(closed)return;closed=true;back.classList.remove('nf-in');
    setTimeout(()=>{v.dispose();flower.userData.dispose();moonTex.dispose();moon.material.dispose();halo.material.map.dispose();halo.material.dispose();back.remove();onClose&&onClose();},420);}
  back.querySelector('.nf-close').onclick=close;
  return{close};
}
