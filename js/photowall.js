// Photo wall: a little string of polaroids pinned with clothespins behind-left of the bouquet.
// Photos persist as small JPEGs (≤320px) in localStorage; adding one plays a "developing polaroid" card.
import * as THREE from 'three';

// ── Texts the giver may want to edit ──
const TEXT={
  title:'عکس‌های ما',
  empty:'هنوز عکسی اینجا نیست… از نسا بخواه یه عکس بگیره 📸',
  close:'بستن',
  count:n=>`${Number(n).toLocaleString('fa-IR')} عکس`,
  tapHint:'برای دیدن بزرگ‌ترش بزن',
};

const KEY='daily-nesa-polaroids',MAX=8,JPEG_W=320;
const CELL_W=160,CELL_H=196,COLS=4,ROWS=2;   // texture atlas: 4×2 polaroids

function injectCss(){
  if(document.querySelector('link[data-pw-css]'))return;
  const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/photowall.css',import.meta.url).href;l.dataset.pwCss='1';document.head.appendChild(l);
}
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(p=>p&&typeof p.src==='string').slice(-MAX):[];}catch(e){return[];}}
function save(list){
  // Drop the oldest until it fits (quota on iOS can be tight).
  let l=list.slice(-MAX);
  while(l.length){try{localStorage.setItem(KEY,JSON.stringify(l));return l;}catch(e){l=l.slice(1);}}
  try{localStorage.removeItem(KEY);}catch(e){}return l;
}
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
/** Any image dataURL → a square-ish JPEG dataURL at most 320px wide (centre crop to 1:1). */
async function compress(dataURL){
  const img=await loadImg(dataURL);
  const s=Math.min(img.width,img.height),w=Math.min(JPEG_W,s);
  const c=document.createElement('canvas');c.width=c.height=w;const x=c.getContext('2d');
  const bg=x.createLinearGradient(0,0,0,w);bg.addColorStop(0,'#3a2440');bg.addColorStop(1,'#1a1020');x.fillStyle=bg;x.fillRect(0,0,w,w);   // the scene canvas is transparent
  x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,w,w);
  return c.toDataURL('image/jpeg',.82);
}
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

export function createPhotoWall(stage,{position=new THREE.Vector3(-1.12,0,-.95),rotationY=.3}={}){
  injectCss();
  const {scene,camera}=stage;
  let photos=load();

  // ── 3D: two posts, a sagging string with fairy lights, 8 card slots sharing one atlas texture ──
  const group=new THREE.Group();group.name='photowall';group.position.copy(position);group.rotation.y=rotationY;scene.add(group);
  const wood=new THREE.MeshStandardMaterial({color:0xc99a6c,roughness:.75});
  const HW=.72,TOP=1.24;
  const postGeo=new THREE.CylinderGeometry(.016,.02,TOP+.06,6);
  for(const x of[-HW,HW]){const p=new THREE.Mesh(postGeo,wood);p.position.set(x,(TOP+.06)/2,0);p.castShadow=true;group.add(p);}
  const sagY=x=>TOP-.1*(1-(x/HW)**2);
  const curve=new THREE.CatmullRomCurve3(Array.from({length:9},(_,i)=>{const x=-HW+i*HW/4;return new THREE.Vector3(x,sagY(x),0);}));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,.0045,4),new THREE.MeshStandardMaterial({color:0xf3e3cf,roughness:.9})));
  // Fairy lights: one instanced mesh.
  const NL=11,lights=new THREE.InstancedMesh(new THREE.SphereGeometry(.014,6,5),new THREE.MeshBasicMaterial({color:0xffe2b0}),NL);
  {const m=new THREE.Matrix4();for(let i=0;i<NL;i++){const x=-HW+.06+i*(HW*2-.12)/(NL-1);m.makeTranslation(x,sagY(x)-.018,.004);lights.setMatrixAt(i,m);}}
  group.add(lights);

  const atlas=document.createElement('canvas');atlas.width=CELL_W*COLS;atlas.height=CELL_H*ROWS;const ax=atlas.getContext('2d');
  const tex=new THREE.CanvasTexture(atlas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const cardMat=new THREE.MeshStandardMaterial({map:tex,roughness:.85,side:THREE.DoubleSide});
  const pinGeo=new THREE.BoxGeometry(.016,.05,.012),pinMat=new THREE.MeshStandardMaterial({color:0xe7a6c2,roughness:.6});
  const CW=.16,CH=CW*CELL_H/CELL_W;
  const slots=[];
  for(let i=0;i<MAX;i++){
    const col=i%COLS,row=Math.floor(i/COLS);
    const geo=new THREE.PlaneGeometry(CW,CH).translate(0,-CH/2,0);
    const uv=geo.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(col+uv.getX(k))/COLS,1-(row+1-uv.getY(k))/ROWS);
    const x=-HW+.09+i*((HW-.09)*2/(MAX-1));
    const piv=new THREE.Group();piv.position.set(x,sagY(x)+.005,.006);group.add(piv);
    const card=new THREE.Mesh(geo,cardMat);card.castShadow=true;card.position.y=-.012;piv.add(card);
    const pin=new THREE.Mesh(pinGeo,pinMat);pin.position.set(0,0,.008);piv.add(pin);
    piv.visible=false;slots.push({piv,base:(i%2?1:-1)*.06+(((i*37)%7)-3)*.012,ph:i*1.7,pop:1});
  }
  const hit=new THREE.Mesh(new THREE.BoxGeometry(HW*2+.1,.5,.15),new THREE.MeshBasicMaterial());hit.visible=false;hit.position.set(0,TOP-.18,0);group.add(hit);

  // Newest photo in slot 0 (the far left, away from the bouquet).
  const cells=new Map();   // src → Image
  function drawCell(i,img,caption){
    const col=i%COLS,row=Math.floor(i/COLS),X=col*CELL_W,Y=row*CELL_H;
    ax.fillStyle='#fffdf8';ax.fillRect(X,Y,CELL_W,CELL_H);
    ax.fillStyle='rgba(0,0,0,.05)';ax.fillRect(X,Y+CELL_H-3,CELL_W,3);
    const m=12,s=CELL_W-m*2;
    if(img)ax.drawImage(img,X+m,Y+m,s,s);else{ax.fillStyle='#ddd';ax.fillRect(X+m,Y+m,s,s);}
    ax.fillStyle='#e58fb0';ax.font='20px "Noto Nastaliq Urdu", serif';ax.textAlign='center';ax.direction='rtl';
    ax.fillText(caption?String(caption).slice(0,16):'♡',X+CELL_W/2,Y+s+m+34);
  }
  async function refresh(){
    const list=photos.slice().reverse();
    await Promise.all(list.map(async p=>{if(!cells.has(p.src)){try{cells.set(p.src,await loadImg(p.src));}catch(e){cells.set(p.src,null);}}}));
    ax.clearRect(0,0,atlas.width,atlas.height);
    slots.forEach((s,i)=>{const p=list[i];s.piv.visible=!!p;if(p)drawCell(i,cells.get(p.src),p.caption);});
    tex.needsUpdate=true;
  }
  refresh();

  // Gentle sway, a pop for the newest card, warm twinkle at night (cheap: 8 rotations).
  const ext=stage.addExtension({name:'photowall',
    update(dt,t){if(!group.visible)return;
      for(const s of slots){if(!s.piv.visible)continue;if(s.pop<1)s.pop=Math.min(1,s.pop+dt/.7);
        const p=s.pop<1?Math.sin(s.pop*Math.PI*3)*(1-s.pop)*.5:0;s.piv.rotation.z=s.base+Math.sin(t*1.1+s.ph)*.035+p;s.piv.rotation.x=Math.sin(t*.8+s.ph)*.05;}
      lights.material.color.setHSL(.1,1,.78+.08*Math.sin(t*2.2));},
    tap(ray){if(!group.visible)return;group.updateMatrixWorld();return ray.intersectObject(hit,false).length?'photowall':undefined;}});
  stage.on('photowall',()=>openGallery());

  // ── DOM: the developing polaroid ──
  function slotScreen(i){
    const w=new THREE.Vector3();slots[i].piv.getWorldPosition(w);w.y-=CH/2;w.project(camera);
    const r=stage.renderer.domElement.getBoundingClientRect();
    return{x:r.left+(w.x+1)/2*r.width,y:r.top+(1-w.y)/2*r.height,ok:w.z<1&&Math.abs(w.x)<1.1&&Math.abs(w.y)<1.1};
  }
  function developCard(src,caption){
    return new Promise(res=>{
      const wrap=document.createElement('div');wrap.className='pw-dev';
      wrap.innerHTML=`<div class="pw-card"><div class="pw-img"><img alt="" src="${src}"><i class="pw-fog"></i></div><div class="pw-cap">${esc(caption)}</div></div>`;
      document.body.appendChild(wrap);
      const card=wrap.querySelector('.pw-card');
      requestAnimationFrame(()=>wrap.classList.add('pw-in'));
      let done=false;
      const fly=()=>{if(done)return;done=true;clearTimeout(timer);
        const tgt=slotScreen(0),r=card.getBoundingClientRect();
        if(tgt.ok){card.style.transition='transform .9s cubic-bezier(.2,.8,.2,1),opacity .9s';
          const dx=tgt.x-(r.left+r.width/2),dy=tgt.y-(r.top+r.height/2),k=Math.max(.08,Math.min(.3,60/r.width));
          card.style.transform=`translate(${dx}px,${dy}px) scale(${k}) rotate(-8deg)`;card.style.opacity='.2';}
        wrap.classList.add('pw-out');
        setTimeout(()=>{wrap.remove();res();},900);};
      const timer=setTimeout(fly,4300);
      wrap.addEventListener('click',fly);
    });
  }

  // ── DOM: gallery sheet ──
  let sheet=null;
  function closeGallery(){if(!sheet)return;const s=sheet;sheet=null;s.classList.remove('pw-in');setTimeout(()=>s.remove(),350);}
  function openGallery(){
    if(sheet)return;
    const list=photos.slice().reverse();
    sheet=document.createElement('div');sheet.className='pw-sheet-wrap';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label',TEXT.title);
    const fmt=ts=>{try{return new Date(ts).toLocaleDateString('fa-IR',{month:'long',day:'numeric'});}catch(e){return'';}};
    sheet.innerHTML=`<div class="pw-sheet" dir="rtl"><div class="pw-grab"></div>
      <div class="pw-head"><b>${TEXT.title}</b><span>${list.length?TEXT.count(list.length):''}</span><button class="pw-x" aria-label="${TEXT.close}">✕</button></div>
      ${list.length?`<div class="pw-grid">${list.map((p,i)=>`<figure class="pw-pol" data-i="${i}" style="--r:${((i*37)%9-4)*.7}deg"><img alt="" src="${p.src}"><figcaption>${esc(p.caption)||'♡'}</figcaption><small>${fmt(p.ts)}</small></figure>`).join('')}</div>`
        :`<p class="pw-empty">${TEXT.empty}</p>`}</div>`;
    document.body.appendChild(sheet);
    requestAnimationFrame(()=>sheet&&sheet.classList.add('pw-in'));
    sheet.addEventListener('click',e=>{
      if(e.target===sheet||e.target.closest('.pw-x')){closeGallery();return;}
      const f=e.target.closest('.pw-pol');if(f){const p=list[+f.dataset.i];const lb=document.createElement('div');lb.className='pw-lightbox';
        lb.innerHTML=`<figure class="pw-pol pw-big"><img alt="" src="${p.src}"><figcaption>${esc(p.caption)||'♡'}</figcaption></figure>`;
        lb.addEventListener('click',()=>lb.remove());sheet.appendChild(lb);}
    });
  }

  return{
    group,
    /** Adds a photo: compress → save → developing card animation → pinned on the string. Resolves with the saved entry. */
    async addPhoto(dataURL,{caption='',animate=true}={}){
      let src;try{src=await compress(dataURL);}catch(e){return null;}
      const entry={src,caption:String(caption||'').slice(0,40),ts:Date.now()};
      photos=save([...photos,entry]);
      if(animate)await developCard(src,entry.caption);
      await refresh();slots[0].pop=0;
      return entry;
    },
    openGallery,closeGallery,
    /** Saved photos, oldest first: [{src,caption,ts}]. */
    list(){return photos.slice();},
    remove(i){photos.splice(i,1);photos=save(photos);refresh();},
    clear(){photos=[];try{localStorage.removeItem(KEY);}catch(e){}refresh();},
    setVisible(v){group.visible=!!v;},
    dispose(){scene.remove(group);closeGallery();group.traverse(o=>{o.geometry&&o.geometry.dispose();});tex.dispose();cardMat.dispose();wood.dispose();pinMat.dispose();},
  };
}
