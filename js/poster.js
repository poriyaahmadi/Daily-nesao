// The herbarium poster: thirty pressed flowers on aged cream paper, ready to print (A3/A4 at 300 dpi).
import * as THREE from 'three';
import {buildSingle} from './bouquet.js';
import {seeded} from './geometry.js';
import {POSTER_TEXT} from './texts-keepsake.js';
import {keepsakeCSS} from './record.js';

export const PAPER={a3:{w:3508,h:4961,pt:[841.89,1190.55]},a4:{w:2480,h:3508,pt:[595.28,841.89]}};
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);

/** Can this browser hold a w×h 2D canvas? (iOS caps canvases at ~16.7 M pixels.) */
function canAllocate(w,h){
  try{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(!x)return false;
    x.fillStyle='#000';x.fillRect(w-1,h-1,1,1);const ok=x.getImageData(w-1,h-1,1,1).data[3]===255;c.width=c.height=0;return ok;}
  catch{return false;}
}
/** 'a3' unless the device can't take it (iOS → 'a4'). */
export function pickPaper(pref='auto'){
  if(pref==='a4')return'a4';
  if(pref==='a3')return canAllocate(PAPER.a3.w,PAPER.a3.h)?'a3':'a4';
  if(isIOS())return'a4';
  return canAllocate(PAPER.a3.w,PAPER.a3.h)?'a3':'a4';
}

// ── high-resolution pressing (same look as herbarium.js, cached per id and size) ──
const pressCache=new Map();
export function pressedCanvas(stage,cfg,size=512){
  const key=cfg.id+'@'+size;if(pressCache.has(key))return pressCache.get(key);
  const scene=new THREE.Scene();scene.environment=stage.scene.environment;scene.environmentIntensity=.5;
  scene.add(new THREE.HemisphereLight(0xfffaf2,0xd8c8b8,1.6));
  const sun=new THREE.DirectionalLight(0xfff4e6,1.6);sun.position.set(1.5,6,2);scene.add(sun);
  const one=buildSingle(cfg,{scale:1,seed:11,open:1});
  const inner=one.group,raw=new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3());
  if(raw.y>.7*Math.max(raw.x,raw.z))inner.rotation.z=Math.PI/2;
  const turn=new THREE.Group();turn.rotation.y=.4;turn.add(inner);
  const g=new THREE.Group();g.add(turn);g.scale.set(1,.1,1);scene.add(g);
  const box=new THREE.Box3().setFromObject(g);const c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());
  const half=Math.max(s.x,s.z)*.56;
  const cam=new THREE.OrthographicCamera(-half,half,half,-half,.1,50);cam.position.set(c.x,c.y+10,c.z);cam.up.set(0,0,-1);cam.lookAt(c);
  const src=stage.renderOffscreen(scene,cam,size,size);
  const out=document.createElement('canvas');out.width=out.height=size;const x=out.getContext('2d');
  x.filter='saturate(.72) sepia(.22) contrast(1.04) brightness(1.03)';x.drawImage(src,0,0);x.filter='none';
  x.globalCompositeOperation='source-atop';x.fillStyle='rgba(150,110,70,.08)';x.fillRect(0,0,size,size);
  g.traverse(o=>{if(o.isMesh){o.geometry.dispose?.();}});
  pressCache.set(key,out);return out;
}

// ── paper ──
function agedPaper(x,W,H,rnd){
  x.fillStyle='#f3e9d4';x.fillRect(0,0,W,H);
  // Large soft blotches.
  for(let i=0;i<46;i++){const cx=rnd()*W,cy=rnd()*H,r=(.08+rnd()*.25)*W,a=.025+rnd()*.04;
    const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,`rgba(${170+rnd()*40|0},${130+rnd()*30|0},80,${a})`);g.addColorStop(1,'rgba(170,130,80,0)');
    x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);}
  // Fine grain from a small noise tile.
  const T=256,tile=document.createElement('canvas');tile.width=tile.height=T;const tx=tile.getContext('2d'),id=tx.createImageData(T,T);
  for(let i=0;i<T*T;i++){const v=200+rnd()*55|0;id.data[i*4]=v;id.data[i*4+1]=v-6;id.data[i*4+2]=v-18;id.data[i*4+3]=255;}
  tx.putImageData(id,0,0);
  x.save();x.globalCompositeOperation='multiply';x.globalAlpha=.16;x.fillStyle=x.createPattern(tile,'repeat');x.fillRect(0,0,W,H);x.restore();
  // Fibres.
  x.save();x.lineCap='round';
  for(let i=0;i<W*.6;i++){const px=rnd()*W,py=rnd()*H,l=(6+rnd()*26)*W/3508,a=rnd()*Math.PI;
    x.strokeStyle=rnd()<.5?'rgba(120,90,60,.07)':'rgba(255,255,250,.18)';x.lineWidth=(.8+rnd()*1.4)*W/3508;
    x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+Math.cos(a+.6)*l*.5,py+Math.sin(a+.6)*l*.5,px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke();}
  // Foxing spots.
  for(let i=0;i<70;i++){const cx=rnd()*W,cy=rnd()*H,r=(2+rnd()*10)*W/3508;x.fillStyle=`rgba(150,100,55,${.05+rnd()*.1})`;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();}
  x.restore();
  // Darker, older edges.
  const v=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.hypot(W,H)*.55);v.addColorStop(0,'rgba(140,95,50,0)');v.addColorStop(1,'rgba(140,95,50,.28)');
  x.fillStyle=v;x.fillRect(0,0,W,H);
}

// A little botanical sprig: a curved stem with paired leaves.
function sprig(x,px,py,ang,len,u,{leaves=6,color='rgba(92,104,66,.75)'}={}){
  x.save();x.translate(px,py);x.rotate(ang);x.strokeStyle=color;x.fillStyle=color.replace(/[\d.]+\)$/,'0.16)');x.lineWidth=2.2*u;x.lineCap='round';
  x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.5,-len*.12,len,0);x.stroke();
  for(let i=1;i<=leaves;i++){const t=i/(leaves+1),lx=len*t,ly=-len*.12*4*t*(1-t)*.5,sz=(1-t*.55)*len*.13;
    for(const side of[-1,1]){x.save();x.translate(lx,ly);x.rotate(side*(.75-t*.2));
      x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(sz*.5,-sz*.42*side,sz,0);x.quadraticCurveTo(sz*.5,sz*.42*side,0,0);x.fill();x.stroke();x.restore();}}
  x.beginPath();x.arc(len,0,3.4*u,0,7);x.fillStyle=color;x.fill();
  x.restore();
}
function frame(x,W,H,u){
  const M=150*u;x.save();x.strokeStyle='rgba(92,72,52,.55)';
  x.lineWidth=4*u;x.strokeRect(M,M,W-M*2,H-M*2);
  x.lineWidth=1.4*u;x.strokeRect(M+26*u,M+26*u,W-M*2-52*u,H-M*2-52*u);
  // Small corner squares.
  for(const [cx,cy] of[[M,M],[W-M,M],[M,H-M],[W-M,H-M]]){x.fillStyle='#efe3cb';x.fillRect(cx-16*u,cy-16*u,32*u,32*u);x.strokeRect(cx-16*u,cy-16*u,32*u,32*u);
    x.beginPath();x.arc(cx,cy,5*u,0,7);x.fillStyle='rgba(92,72,52,.6)';x.fill();}
  x.restore();
  const L=260*u,o=M+60*u;
  sprig(x,o,o,Math.PI*.25,L,u);sprig(x,W-o,o,Math.PI*.75,L,u);sprig(x,o,H-o,-Math.PI*.25,L,u);sprig(x,W-o,H-o,-Math.PI*.75,L,u);
}
function divider(x,cx,cy,w,u){
  x.save();x.strokeStyle='rgba(92,72,52,.5)';x.lineWidth=1.6*u;
  x.beginPath();x.moveTo(cx-w/2,cy);x.lineTo(cx-60*u,cy);x.moveTo(cx+60*u,cy);x.lineTo(cx+w/2,cy);x.stroke();x.restore();
  sprig(x,cx-50*u,cy,0,100*u,u*.8,{leaves:3});
}

const faDate=k=>{try{return new Date(k+'T12:00:00').toLocaleDateString('fa-IR',{day:'numeric',month:'long'});}catch{return'';}};
const fa=n=>Number(n).toLocaleString('fa-IR');
const tick=()=>new Promise(r=>setTimeout(r,16));   // yields so the progress card can paint (works in background tabs too)

function progressUI(){
  keepsakeCSS();const el=document.createElement('div');el.className='ks-prog';el.innerHTML='<span></span><i><b></b></i>';document.body.appendChild(el);
  void el.offsetWidth;el.classList.add('show');
  return{set(t,k){el.firstChild.textContent=t;el.querySelector('b').style.width=(k*100).toFixed(1)+'%';},close(){el.classList.remove('show');setTimeout(()=>el.remove(),450);}};
}

/**
 * Builds the poster. Resolves to a canvas (3508×4961, or 2480×3508 where memory is tight).
 * entries: [{cfg, dateKey:'YYYY-MM-DD', dayNumber:1..30}] — placed by dayNumber, missing days stay as soft empty slots.
 */
export async function makePoster(stage,{entries=[],title=POSTER_TEXT.title,line=POSTER_TEXT.line,paper='auto',showProgress=true,onProgress=null,year=new Date().getFullYear()}={}){
  const ui=showProgress?progressUI():null;
  const report=(t,k)=>{ui&&ui.set(t,k);onProgress&&onProgress(k,t);};
  try{
    const P=PAPER[pickPaper(paper)],W=P.w,H=P.h,u=W/3508;
    await document.fonts.ready;
    await Promise.all([`400 100px "Noto Nastaliq Urdu"`,`600 40px Vazirmatn`,`400 30px Vazirmatn`].map(f=>document.fonts.load(f).catch(()=>{})));
    // 1) press every flower first (WebGL), so the big 2D canvas lives as briefly as possible.
    const slots=new Array(30).fill(null);
    entries.forEach((e,i)=>{const n=e.dayNumber>=1&&e.dayNumber<=30?e.dayNumber-1:i;if(n<30)slots[n]=e;});
    const list=slots.filter(Boolean);const pressSize=(stage.lowPower||W<3000)?384:512;
    const pressed=new Map();
    for(let i=0;i<list.length;i++){report(POSTER_TEXT.progress(i+1,list.length),i/list.length*.8);await tick();
      try{pressed.set(list[i],pressedCanvas(stage,list[i].cfg,pressSize));}catch(e){console.error(e);}}
    report(POSTER_TEXT.finishing,.85);await tick();

    // 2) compose.
    const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
    if(!x)throw new Error('canvas too large');
    const rnd=seeded(4242);
    agedPaper(x,W,H,rnd);frame(x,W,H,u);await tick();
    const M=150*u;
    x.textAlign='center';x.textBaseline='alphabetic';
    x.direction='ltr';x.fillStyle='rgba(92,72,52,.75)';x.font=`600 ${34*u}px "Cormorant Garamond",Georgia,"Times New Roman",serif`;
    if('letterSpacing' in x)x.letterSpacing=`${14*u}px`;x.fillText(POSTER_TEXT.kicker,W/2,M+170*u);if('letterSpacing' in x)x.letterSpacing='0px';
    x.direction='rtl';x.fillStyle='#4a3226';x.font=`400 ${132*u}px "Noto Nastaliq Urdu","Vazirmatn",serif`;x.fillText(title,W/2,M+430*u);
    divider(x,W/2,M+560*u,1100*u,u);

    const gx0=M+110*u,gx1=W-M-110*u,gy0=M+660*u,gy1=H-M-560*u,cw=(gx1-gx0)/5,ch=(gy1-gy0)/6;
    const img=Math.min(cw,ch)*.74;
    for(let n=0;n<30;n++){
      const col=n%5,row=(n/5)|0;const cx=gx1-cw*(col+.5),cy=gy0+ch*row;   // right to left, like the Persian page
      const e=slots[n],pc=e&&pressed.get(e);
      const iy=cy+ch*.06;
      if(pc){
        const rot=(rnd()-.5)*.24;
        x.save();x.translate(cx,iy+img/2);x.rotate(rot);
        x.shadowColor='rgba(80,50,25,.28)';x.shadowBlur=18*u;x.shadowOffsetY=6*u;
        x.drawImage(pc,-img/2,-img/2,img,img);x.restore();
        // A little strip of paper tape holding it down.
        x.save();x.translate(cx+(rnd()-.5)*img*.2,iy+img*.72);x.rotate((rnd()-.5)*.5);
        x.fillStyle='rgba(250,244,230,.72)';x.shadowColor='rgba(80,50,25,.15)';x.shadowBlur=6*u;x.fillRect(-img*.17,-11*u,img*.34,22*u);x.restore();
      }else{
        x.save();x.strokeStyle='rgba(120,90,60,.25)';x.setLineDash([10*u,12*u]);x.lineWidth=2*u;x.beginPath();x.arc(cx,iy+img/2,img*.34,0,7);x.stroke();x.restore();
      }
      const ty=iy+img+ch*.08;
      x.direction='rtl';x.textAlign='center';
      if(e){
        x.fillStyle='#3f2b22';x.font=`600 ${40*u}px Vazirmatn,sans-serif`;x.fillText(e.cfg.fa,cx,ty);
        x.direction='ltr';x.fillStyle='rgba(80,60,45,.8)';x.font=`italic 400 ${30*u}px "Cormorant Garamond",Georgia,"Times New Roman",serif`;x.fillText(e.cfg.en,cx,ty+44*u);
        x.direction='rtl';x.fillStyle='rgba(110,80,60,.7)';x.font=`400 ${24*u}px Vazirmatn,sans-serif`;
        x.fillText(POSTER_TEXT.dayLabel(n+1)+(e.dateKey?' · '+faDate(e.dateKey):''),cx,ty+84*u);
      }else{
        x.fillStyle='rgba(110,80,60,.45)';x.font=`400 ${26*u}px Vazirmatn,sans-serif`;x.fillText(POSTER_TEXT.dayLabel(n+1),cx,ty+20*u);
      }
      if(n%5===4){report(POSTER_TEXT.finishing,.85+.12*(row+1)/6);await tick();}
    }

    // Footer: the handwritten line and a small colophon.
    divider(x,W/2,H-M-470*u,900*u,u);
    x.direction='rtl';x.fillStyle='#5a3640';x.font=`400 ${86*u}px "Noto Nastaliq Urdu","Vazirmatn",serif`;
    x.fillText(line,W/2,H-M-250*u,W-M*2-200*u);
    x.direction='ltr';x.fillStyle='rgba(92,72,52,.6)';x.font=`400 ${26*u}px "Cormorant Garamond",Georgia,serif`;
    if('letterSpacing' in x)x.letterSpacing=`${8*u}px`;
    x.fillText(`DAILY NESA · KARAJ → ISTANBUL · ${year}`,W/2,H-M-110*u);if('letterSpacing' in x)x.letterSpacing='0px';
    report(POSTER_TEXT.finishing,1);
    return c;
  }finally{ui&&setTimeout(()=>ui.close(),300);}
}

// ── export ──
const toBlob=(c,type,q)=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('toBlob failed')),type,q));

/** A valid one-page PDF that embeds the poster as a JPEG (DCTDecode). No libraries. */
export async function posterPDF(canvas,{quality=.92}={}){
  const jpg=new Uint8Array(await (await toBlob(canvas,'image/jpeg',quality)).arrayBuffer());
  const pt=canvas.width>=3000?PAPER.a3.pt:canvas.width===PAPER.a4.w?PAPER.a4.pt:[canvas.width*72/300,canvas.height*72/300];
  const [pw,ph]=pt.map(v=>v.toFixed(2));
  const enc=new TextEncoder();const parts=[];let len=0;const offs=[];
  const put=d=>{const b=typeof d==='string'?enc.encode(d):d;parts.push(b);len+=b.length;};
  put('%PDF-1.4\n');put(new Uint8Array([0x25,0xE2,0xE3,0xCF,0xD3,0x0A]));
  const obj=(n,body)=>{offs[n]=len;put(`${n} 0 obj\n`);body();put('\nendobj\n');};
  obj(1,()=>put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,()=>put('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3,()=>put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>`));
  obj(4,()=>{put(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);put(jpg);put('\nendstream');});
  const content=`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  obj(5,()=>put(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
  obj(6,()=>put('<< /Title (Daily Nesa Herbarium) /Producer (Daily Nesa) >>'));
  const xref=len;
  put(`xref\n0 7\n0000000000 65535 f \n${offs.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}`);
  put(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts,{type:'application/pdf'});
}

async function shareOrDownload(blob,name){
  const file=new File([blob],name,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:'Daily Nesa'});return'shared';}catch(e){if(e&&e.name==='AbortError')return'cancelled';}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);return'downloaded';
}

/** Saves the poster: format 'png' (default) or 'pdf' (better for print shops). Resolves to 'shared'|'downloaded'|'cancelled'. */
export async function downloadPoster(canvas,{format='png',name='nesa-herbarium'}={}){
  const blob=format==='pdf'?await posterPDF(canvas):await toBlob(canvas,'image/png');
  return shareOrDownload(blob,`${name}.${format==='pdf'?'pdf':'png'}`);
}
