// Bouquet studio: Nesa arranges her own bouquet from the flowers she has received and sends it as a link.
// The whole bouquet lives in the link's #fragment, which browsers never send to a server. bouquet.html opens it.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildBouquet,WRAP_STYLES,sunDirAt} from './bouquet.js';
import {flowers} from './data.js';

// ───────────── editable ─────────────
export const STUDIO_TEXT={title:'دسته‌گل خودت رو بچین',main:'گل اصلی',side:'گل‌های کنارش (تا ۶ تا)',wrap:'کاغذش',to:'برای کی؟',from:'از طرف',msg:'یه جمله براش بنویس…',
  send:'بفرستش 💐',need:'هنوز فقط یه گل داری. هر روز که گل تازه بیاد، این‌جا هم اضافه می‌شه.',copied:'لینکش کپی شد، برای هر کی خواستی بفرست',share:'یه دسته‌گل برات چیدم 💐',
  bad:'این دسته‌گل پیدا نشد 🥀',open:'بچرخونش ♡',close:'بستن'};

const MAX_SIDE=6,LIM={to:24,from:24,msg:140};
const byId=id=>flowers.find(f=>f.id===id);
const WRAPS=WRAP_STYLES.filter(w=>w.id!=='auto');
const clip=(s,n)=>Array.from(String(s??'').replace(/[\u0000-\u001f]/g,' ')).slice(0,n).join('').trim();
const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));

export function encodeBouquet(b){return b64(JSON.stringify([1,b.main,b.side,b.wrap,b.to||'',b.from||'',b.msg||'']));}
/** Returns a clean bouquet or null. Everything from a link is checked: unknown flowers are dropped, text is clipped. */
export function decodeBouquet(code){
  try{
    if(!code||code.length>2400)return null;
    const [v,main,side,wrap,to,from,msg]=JSON.parse(unb64(code));
    if(v!==1||!byId(main))return null;
    return{main,side:[...new Set(Array.isArray(side)?side:[])].filter(id=>id!==main&&byId(id)).slice(0,MAX_SIDE),
      wrap:WRAPS.some(w=>w.id===wrap)?wrap:'kraft',to:clip(to,LIM.to),from:clip(from,LIM.from),msg:clip(msg,LIM.msg)};
  }catch{return null;}
}

let cssDone=false;
export function studioCss(){if(cssDone)return;cssDone=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/studio.css',import.meta.url).href;document.head.appendChild(l);}

/** A small self-contained 3D view of one bouquet. set(b) rebuilds it; dispose() frees everything. */
export function bouquetView(host){
  const low=(navigator.hardwareConcurrency||4)<=4;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1.5:2));
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.08;host.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),pm=new THREE.PMREMGenerator(renderer);const env=pm.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;scene.environmentIntensity=.55;pm.dispose();
  scene.add(new THREE.HemisphereLight(0xfff4ee,0x3a2a33,.75));
  const key=new THREE.DirectionalLight(0xfff0e2,2.4);key.position.set(3,7.5,5.5);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffc6d6,1.7);rim.position.set(-2,5,-6);scene.add(rim);
  const camera=new THREE.PerspectiveCamera(30,1,.1,60);camera.position.set(0,3,9);
  const controls=new OrbitControls(camera,renderer.domElement);Object.assign(controls,{enableDamping:true,enablePan:false,minDistance:6,maxDistance:16,minPolarAngle:.5,maxPolarAngle:1.6,autoRotate:true,autoRotateSpeed:.9});
  controls.target.set(0,1.72,0);
  let bouquet=null,open=0;
  const free=o=>o.traverse(m=>{if(m.geometry)m.geometry.dispose();for(const mt of [].concat(m.material||[]))mt.dispose();});
  function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;
    const d=Math.max(2.75/Math.tan(THREE.MathUtils.degToRad(15)),1.95/Math.tan(THREE.MathUtils.degToRad(15))/camera.aspect);controls.maxDistance=Math.max(14,d*1.2);
    camera.position.sub(controls.target).setLength(d).add(controls.target);camera.updateProjectionMatrix();}
  const ro=new ResizeObserver(size);ro.observe(host);size();
  const clock=new THREE.Clock();
  renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.05);controls.update();
    if(bouquet){open+=(1-open)*Math.min(1,dt*1.3);bouquet.setBloom(open);bouquet.tick(dt);}
    renderer.render(scene,camera);});
  return{renderer,
    set(b,{fromBud=false}={}){const nb=buildBouquet(byId(b.main),{seed:7,wrap:b.wrap,mix:b.side.map(byId).filter(Boolean),camera});
      nb.setSunDir(sunDirAt(13));if(bouquet){scene.remove(bouquet.group);free(bouquet.group);}bouquet=nb;scene.add(nb.group);if(fromBud)open=.05;nb.setBloom(open);},
    dispose(){renderer.setAnimationLoop(null);ro.disconnect();controls.dispose();if(bouquet)free(bouquet.group);env.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}};
}

const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e;};
const swatch=f=>`radial-gradient(circle at 38% 32%,${f.light} 0%,${f.petal} 45%,${f.deep} 100%)`;

/** openStudio({flowerIds, today, from, toast, onClose}): the editor sheet. */
export function openStudio({flowerIds=[],main=null,from='نسا',toast=()=>{},onClose=null}={}){
  studioCss();
  const have=[...new Set([main,...[...flowerIds].reverse()])].map(byId).filter(Boolean);   // today's flower first, then the newest
  const b={main:byId(main)?main:have[0]?.id||flowers[0].id,side:[],wrap:'kraft',to:'',from,msg:''};
  b.side=have.filter(f=>f.id!==b.main).slice(0,3).map(f=>f.id);
  const root=el('div','sd-root');root.dir='rtl';root.setAttribute('role','dialog');root.setAttribute('aria-label',STUDIO_TEXT.title);
  const view=el('div','sd-view'),panel=el('div','sd-panel'),x=el('button','sd-x','✕');x.setAttribute('aria-label',STUDIO_TEXT.close);
  root.append(view,x,panel);document.body.appendChild(root);
  panel.append(el('h2','',STUDIO_TEXT.title));
  const row=label=>{panel.append(el('h3','',label));const r=el('div','sd-row');panel.append(r);return r;};
  const rMain=row(STUDIO_TEXT.main);let rSide=null;
  if(have.length>1)rSide=row(STUDIO_TEXT.side);else panel.append(el('p','sd-note',STUDIO_TEXT.need));
  const rWrap=row(STUDIO_TEXT.wrap);
  const names=el('div','sd-names');const input=(k,ph,tag='input')=>{const i=el(tag);i.placeholder=ph;i.maxLength=LIM[k];i.value=b[k];i.addEventListener('input',()=>b[k]=clip(i.value,LIM[k]));return i;};
  names.append(input('to',STUDIO_TEXT.to),input('from',STUDIO_TEXT.from));const msg=input('msg',STUDIO_TEXT.msg,'textarea');msg.rows=1;
  const send=el('button','sd-send',STUDIO_TEXT.send);panel.append(names,msg,send);
  const V=bouquetView(view);let timer=0;const rebuild=()=>{clearTimeout(timer);timer=setTimeout(()=>V.set(b),180);};
  const chip=(f,on,fn)=>{const c=el('button','sd-chip'+(on?' on':''));const i=el('i');i.style.background=swatch(f);c.append(i,el('span','',f.fa));c.setAttribute('aria-pressed',String(on));c.addEventListener('click',fn);return c;};
  function draw(){
    const keep=[rMain.scrollLeft,rSide&&rSide.scrollLeft,rWrap.scrollLeft];
    rMain.replaceChildren(...have.map(f=>chip(f,f.id===b.main,()=>{b.main=f.id;b.side=b.side.filter(i=>i!==f.id);draw();rebuild();})));
    rSide?.replaceChildren(...have.filter(f=>f.id!==b.main).map(f=>chip(f,b.side.includes(f.id),()=>{
      if(b.side.includes(f.id))b.side=b.side.filter(i=>i!==f.id);else if(b.side.length<MAX_SIDE)b.side.push(f.id);else return;draw();rebuild();})));
    rWrap.replaceChildren(...WRAPS.map(w=>{const c=el('button','sd-chip txt'+(w.id===b.wrap?' on':''),w.fa);c.addEventListener('click',()=>{b.wrap=w.id;draw();rebuild();});return c;}));
    rMain.scrollLeft=keep[0];if(rSide)rSide.scrollLeft=keep[1];rWrap.scrollLeft=keep[2];
  }
  draw();V.set(b,{fromBud:true});requestAnimationFrame(()=>root.classList.add('on'));
  function close(){if(!root.isConnected||root.dataset.out)return;root.dataset.out='1';clearTimeout(timer);removeEventListener('keydown',esc);root.classList.remove('on');setTimeout(()=>{V.dispose();root.remove();onClose&&onClose();},320);}
  const esc=e=>{if(e.key==='Escape')close();};addEventListener('keydown',esc);x.addEventListener('click',close);
  send.addEventListener('click',async()=>{const url=new URL('/bouquet.html',location.origin);url.hash=encodeBouquet(b);
    if(navigator.share){try{await navigator.share({title:STUDIO_TEXT.share,url:url.href});return;}catch(e){if(e&&e.name==='AbortError')return;}}
    try{await navigator.clipboard.writeText(url.href);toast(STUDIO_TEXT.copied,'🔗');}catch{prompt(STUDIO_TEXT.copied,url.href);}});
  return{close,get bouquet(){return{...b};}};
}

/** The page behind a shared link. */
export function showShared(root){
  studioCss();
  const b=decodeBouquet(location.hash.slice(1));
  if(!b){root.append(el('p','sd-bad',STUDIO_TEXT.bad));return null;}
  const view=el('div','sd-view full'),card=el('div','sd-card');root.append(view,card);
  if(b.to)card.append(el('small','',`برای ${b.to}`));if(b.msg)card.append(el('p','',b.msg));if(b.from)card.append(el('b','',`از طرف ${b.from}`));
  card.append(el('span','',STUDIO_TEXT.open));
  const V=bouquetView(view);V.set(b,{fromBud:true});return V;
}
