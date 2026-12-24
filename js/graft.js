// Grafting: pick two flowers she has already received, watch them join, and get a hybrid whose
// petal shape, petal count and colours visibly blend both parents. The result is fixed for a pair.
import * as THREE from 'three';
import {FlowerSystem,GOLDEN,mix,lighten,darken,sepals} from './flowers.js';
import {petalGeometry,tint,seeded} from './geometry.js';
import {flowers} from './data.js';
import {buildSingle} from './bouquet.js';
import {miniViewer,graftCss} from './nesaflower.js';

// ───────────── Editable texts (the giver talking to Nesa) ─────────────
const TEXT={
  title:'پیوند زدن دو گل',
  hint:'دو تا از گلایی که تا حالا گرفتی رو انتخاب کن تا با هم پیوند بخورن.',
  first:'گل اول',second:'گل دوم',
  join:'پیوندشون بزن',
  name:'اسم گل جدید',
  defaultName:(a,b)=>`دورگه‌ی ${a} و ${b}`,
  inherit:(shape,count)=>`شکل گلبرگ از ${shape}، تعداد گلبرگ از ${count}، رنگش هم ترکیب هر دوتاست.`,
  save:'نگهش دار',
  saved:'ثبت شد! می‌تونی تو باغچه بکاریش',
  needTwo:'دو تا گل متفاوت انتخاب کن',
  locked:'هنوز گل کافی نگرفتی؛ چند روز دیگه دوباره بیا',
  close:'بستن',
};
const KEY='daily-nesa-hybrids',MAX=20,TAU=Math.PI*2;

// Petal "genes" by flower shape: count, length, width, profile, cup, curl, ruffle, notch, serrate, layers, disc.
const GENES={
  peony:{n:12,len:.48,w:.5,baseP:.45,tipP:.32,cup:.7,curl:-.3,ruffle:.05,layers:3,disc:0},
  rose:{n:10,len:.42,w:.46,baseP:.55,tipP:.45,cup:.9,curl:-.1,ruffle:.012,roll:.3,layers:3,disc:0},
  lily:{n:6,len:.56,w:.24,baseP:.45,tipP:.95,cup:.35,curl:1.1,ruffle:.03,layers:1,disc:0},
  tulip:{n:6,len:.46,w:.44,baseP:.45,tipP:.5,cup:1.05,curl:-.18,ruffle:.01,layers:2,disc:0},
  sunflower:{n:26,len:.44,w:.14,baseP:.35,tipP:.85,cup:.28,curl:.2,ruffle:.015,layers:2,disc:1},
  daisy:{n:22,len:.34,w:.1,baseP:.35,tipP:.85,cup:.28,curl:.22,ruffle:.015,layers:2,disc:1},
  orchid:{n:5,len:.24,w:.26,baseP:.6,tipP:.35,cup:.12,curl:.1,ruffle:.02,layers:1,disc:0},
  cluster:{n:5,len:.22,w:.2,baseP:.4,tipP:.38,cup:.2,curl:.12,ruffle:.01,layers:1,disc:0},
  spike:{n:6,len:.26,w:.18,baseP:.5,tipP:.45,cup:.55,curl:.45,ruffle:.05,layers:1,disc:0},
  iris:{n:6,len:.42,w:.27,baseP:.4,tipP:.4,cup:.3,curl:1.1,ruffle:.04,layers:2,disc:0},
  ruffle:{n:16,len:.3,w:.28,baseP:.5,tipP:.25,cup:.45,curl:.25,ruffle:.12,serrate:.22,layers:3,disc:0},
  calla:{n:5,len:.5,w:.42,baseP:.6,tipP:.6,cup:1.2,curl:.05,ruffle:0,layers:1,disc:0},
  bird:{n:5,len:.5,w:.11,baseP:.4,tipP:1.1,cup:.6,curl:-.2,ruffle:0,layers:1,disc:0},
};
const OVERRIDE={poppy:{n:4,w:.58,ruffle:.07,layers:1},anemone:{n:6,w:.3,layers:1,disc:1},cherry:{n:5,w:.3,len:.28,notch:.22,layers:1},
  gerbera:{n:30},chrysanthemum:{n:28,w:.08,cup:1.1,layers:3},dahlia:{n:20,w:.16,cup:1.3,layers:3},zinnia:{n:16,w:.15,layers:3,disc:1},
  magnolia:{n:9,w:.36,cup:.85,curl:-.1,layers:2},camellia:{n:9,w:.3,cup:.4},gardenia:{n:8,w:.24,cup:.3,curl:.15},ranunculus:{n:14,w:.26,cup:1,len:.26},
  forget:{n:5,w:.24,len:.2},hydrangea:{n:4,w:.26},hyacinth:{n:6,w:.12,curl:1.1},sweetpea:{n:5,w:.3,ruffle:.08},lavender:{n:6,w:.1,len:.2}};
function genesOf(c){return{...GENES[c.shape]||GENES.peony,...OVERRIDE[c.id]||{}};}
const cfgById=id=>flowers.find(f=>f.id===id);

// ───────────── the hybrid ─────────────
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
/** Everything about a pair's hybrid, deterministic. Parents are ordered so (a,b) and (b,a) give the same flower. */
export function hybridDesign(aId,bId){
  const [x,y]=[aId,bId].sort(),A=cfgById(x),B=cfgById(y);if(!A||!B)return null;
  const r=seeded(hash(x+'×'+y)),ga=genesOf(A),gb=genesOf(B);
  const t=.38+r()*.24;                                    // how much of B is in the blend
  const lerp=(k,d=0)=>(ga[k]??d)+((gb[k]??d)-(ga[k]??d))*t;
  const shapeFrom=r()<.5?A:B,countFrom=r()<.5?A:B;         // the parent that leads each trait (shown to her)
  const gs=genesOf(shapeFrom);
  const n=Math.max(5,Math.min(24,Math.round(genesOf(countFrom).n*.7+(countFrom===A?gb.n:ga.n)*.3)));
  // Colours: the body blends both, the tips and edges come from the other parent so both are visible.
  const tipFrom=shapeFrom===A?B:A;
  const petal=mix(A.petal,B.petal,t),deep=mix(A.deep,B.deep,t);
  return{a:x,b:y,t,shapeFrom:shapeFrom.id,countFrom:countFrom.id,n,
    len:lerp('len'),w:gs.w*.6+lerp('w')*.4,baseP:gs.baseP,tipP:gs.tipP*.6+lerp('tipP')*.4,cup:lerp('cup'),curl:lerp('curl'),ruffle:lerp('ruffle'),
    notch:lerp('notch'),serrate:lerp('serrate'),roll:lerp('roll'),layers:Math.max(1,Math.round(lerp('layers',1))),disc:(ga.disc||gb.disc)?1:0,
    petal,deep,light:mix(tipFrom.light,petal,.25),edge:tipFrom.light,center:r()<.5?A.center:B.center,seed:hash(x+y)%997};
}
function hybridSpecies(d){
  const len=Math.max(.2,Math.min(.55,d.len)),w=Math.max(.08,Math.min(.6,d.w));
  return{diameter:Math.max(.55,len*2.3),vis:.66,gyp:4,euc:6,leaf:'lance',closesAtNight:0,nightTight:.35,tracksSun:d.disc?.2:0,
    build(sys,cfg,head,rng){
      const k='hyb-'+d.a+'-'+d.b;
      const geo=(v,sc)=>sys.geo(k+'-'+v,()=>petalGeometry({length:len*sc,width:w*(1+v*.06),baseP:d.baseP,tipP:d.tipP,cup:d.cup+v*.18,curl:d.curl-v*.12,curlP:2,
        ruffle:d.ruffle,ruffleFreq:6,notch:d.notch,serrate:d.serrate,serrateFreq:11,roll:d.roll,wobble:.025,
        base:d.deep,mid:d.petal,tip:d.light,edge:d.edge,edgeAmt:.45,segU:8,segV:14,seed:d.seed+v}));
      const L=Math.min(3,d.layers);
      for(let l=0;l<L;l++){const g=geo(l,1-l*.2),n=Math.max(4,Math.round(d.n*(1-l*.18)));
        for(let i=0;i<n;i++)sys.part(g,'petal',{head,az:(i+l*.5)/n*TAU+rng()*.05,r:d.disc?.07:.035-l*.008,h:l*.022,
          tc:.5-l*.15,to:(d.disc?1.42:1.25)-l*.3+(rng()-.5)*.08,delay:l*.1,roll:(rng()-.5)*.15,s:.95+rng()*.1});}
      const gFl=sys.geo('floret',()=>tint(new THREE.IcosahedronGeometry(1,1),'#ffffff'));
      const c0=new THREE.Color(d.center),c1=new THREE.Color(d.center).lerp(new THREE.Color(d.disc?'#5b3a1f':'#fff2c4'),.4),c=new THREE.Color();
      const nf=d.disc?110:40,R=d.disc?.075:.05;
      for(let i=0;i<nf;i++){const t=Math.sqrt((i+.5)/nf);c.copy(c0).lerp(c1,t);sys.part(gFl,'solid',{head,az:i*GOLDEN,r:R*t,h:.04+.03*(1-t*t),s:.011,color:c.getHex()});}
      sepals(sys,head,rng,{n:5,len:.15,tilt:2.1});
    }};
}
/** A cfg for a saved hybrid ({id,name,a,b,created}): works in buildBouquet, buildSingle and the garden. */
export function hybridCfg(data){
  const d=hybridDesign(data.a,data.b);if(!d)return null;
  return{id:'hybrid-'+d.a+'-'+d.b,fa:data.name||TEXT.defaultName(cfgById(d.a).fa,cfgById(d.b).fa),en:'Hybrid',shape:'hybrid',
    petal:d.petal,light:d.light,deep:d.deep,center:d.center,species:hybridSpecies(d),design:d,parents:[d.a,d.b]};
}
export function listHybrids(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(h=>h&&cfgById(h.a)&&cfgById(h.b)):[];}catch{return[];}}
function saveHybrid(h){const a=listHybrids().filter(x=>x.id!==h.id);a.push(h);while(a.length>MAX)a.shift();try{localStorage.setItem(KEY,JSON.stringify(a));}catch{}return a;}
export function deleteHybrid(id){const a=listHybrids().filter(x=>x.id!==id);try{localStorage.setItem(KEY,JSON.stringify(a));}catch{}return a;}
function singleOf(cfg,{open=1,scale=1}={}){
  if(cfg.species){const sp=cfg.species,rng=seeded(9),sys=new FlowerSystem();const h=sys.addHead(new THREE.Vector3(),new THREE.Vector3(0,1,0),scale*sp.vis/sp.diameter,0);
    sys.markFlower(h,sp.vis*.5,rng,sp);sp.build(sys,cfg,h,rng);const g=new THREE.Group();sys.build(g);sys.setOpen(open);sys.tick(0);return{group:g,system:sys};}
  return buildSingle(cfg,{scale,open});
}
function disposeSingle(s){if(!s)return;for(const x of s.system.geos.values())x.dispose();for(const m of s.system.mats.values())m.dispose();s.group.parent&&s.group.parent.remove(s.group);}

// ───────────── the sheet ─────────────
/**
 * unlocked: flower cfgs or ids she has received. onSave(data) gets {id,name,a,b,created}.
 * Returns {close}.
 */
export function openGraft({unlocked=[],onSave,onClose}={}){
  graftCss();
  const list=[...new Set(unlocked.map(u=>typeof u==='string'?u:u&&u.id))].map(cfgById).filter(Boolean);
  const st={a:null,b:null,name:'',design:null};
  const back=document.createElement('div');back.className='gf-back';
  const chips=row=>list.map(c=>`<button data-row="${row}" data-id="${c.id}" style="--c:${c.petal}"><i></i>${c.fa}</button>`).join('');
  back.innerHTML=`<div class="gf-sheet" dir="rtl" role="dialog" aria-label="${TEXT.title}">
    <div class="gf-head"><h3>${TEXT.title}</h3><button class="gf-x" aria-label="${TEXT.close}">✕</button></div>
    <div class="gf-view"><canvas></canvas><p class="gf-inherit"></p></div>
    <p class="gf-hint">${list.length<2?TEXT.locked:TEXT.hint}</p>
    <div class="gf-lab">${TEXT.first}</div><div class="gf-chips">${chips('a')}</div>
    <div class="gf-lab">${TEXT.second}</div><div class="gf-chips">${chips('b')}</div>
    <button class="gf-join" disabled>${TEXT.join}</button>
    <div class="gf-done"><input class="gf-name" maxlength="28" aria-label="${TEXT.name}" placeholder="${TEXT.name}"><button class="gf-save">${TEXT.save}</button></div>
    <div class="gf-toast" aria-live="polite"></div></div>`;
  document.body.appendChild(back);requestAnimationFrame(()=>back.classList.add('gf-in'));
  const $=s=>back.querySelector(s);
  const v=miniViewer($('.gf-view canvas'),{camPos:[0,1.25,1.7],look:[0,.05,0],spin:0});
  let A=null,B=null,H=null,anim=null;
  function show(){
    disposeSingle(A);disposeSingle(B);disposeSingle(H);A=B=H=null;anim=null;$('.gf-inherit').textContent='';
    if(st.a){A=singleOf(cfgById(st.a),{scale:.85});A.group.position.x=st.b?-.42:0;v.holder.add(A.group);}
    if(st.b){B=singleOf(cfgById(st.b),{scale:.85});B.group.position.x=st.a?.42:0;v.holder.add(B.group);}
    $('.gf-join').disabled=!(st.a&&st.b&&st.a!==st.b);back.classList.remove('gf-joined');
  }
  back.querySelectorAll('.gf-chips button').forEach(b=>b.onclick=()=>{const row=b.dataset.row;st[row]=b.dataset.id;
    back.querySelectorAll(`.gf-chips button[data-row="${row}"]`).forEach(x=>x.classList.toggle('on',x===b));show();});
  $('.gf-join').onclick=()=>{
    if(!(st.a&&st.b&&st.a!==st.b)){toast(TEXT.needTwo);return;}
    const d=hybridDesign(st.a,st.b);st.design=d;
    const exist=listHybrids().find(h=>h.a===d.a&&h.b===d.b);
    const cfg=hybridCfg({a:d.a,b:d.b,name:exist?.name});
    H=singleOf(cfg,{open:.05,scale:.95});H.group.scale.setScalar(.001);v.holder.add(H.group);
    anim={t:0};$('.gf-join').disabled=true;
    $('.gf-name').value=exist?.name||TEXT.defaultName(cfgById(d.a).fa,cfgById(d.b).fa);
  };
  v.onFrame=dt=>{if(!anim)return;anim.t+=dt;const t=anim.t;
    // Parents lean in and meet, a spark of light, they shrink away as the hybrid grows and opens.
    const m=Math.min(1,t/1.4),e=m*m*(3-2*m);
    if(A){A.group.position.x=-.42*(1-e);A.group.rotation.z=-.35*e;A.group.scale.setScalar(Math.max(.001,1-Math.max(0,(t-1.1)/.7)));}
    if(B){B.group.position.x=.42*(1-e);B.group.rotation.z=.35*e;B.group.scale.setScalar(Math.max(.001,1-Math.max(0,(t-1.1)/.7)));}
    if(t>1.2){const g=Math.min(1,(t-1.2)/1.6),s=1+Math.sin(g*Math.PI)*.12-(1-g)**3;H.group.scale.setScalar(Math.max(.001,s));
      H.system.setOpen(.05+.95*Math.min(1,(t-1.5)/2.2));H.system.tick(0);H.system.glow.uPress.value=Math.max(0,1-(t-1.2)/1.5);
      H.system.glow.uPressPos.value.set(0,.1,0);H.system.glow.uPressR.value=.6;}
    v.holder.rotation.y+=t>2?dt*.45:0;
    if(t>3.4&&!back.classList.contains('gf-joined')){back.classList.add('gf-joined');const d=st.design;
      $('.gf-inherit').textContent=TEXT.inherit(cfgById(d.shapeFrom).fa,cfgById(d.countFrom).fa);}
  };
  $('.gf-save').onclick=()=>{const d=st.design;if(!d)return;
    const data={id:'h-'+d.a+'-'+d.b,name:($('.gf-name').value||'').trim()||TEXT.defaultName(cfgById(d.a).fa,cfgById(d.b).fa),a:d.a,b:d.b,created:new Date().toISOString()};
    saveHybrid(data);toast(TEXT.saved);$('.gf-save').disabled=true;try{onSave&&onSave(data);}catch(e){console.error(e);}setTimeout(close,1200);};
  let tt=0;function toast(m){const t=$('.gf-toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2200);}
  $('.gf-x').onclick=()=>close();back.addEventListener('pointerdown',e=>{if(e.target===back)close();});
  let closed=false;
  function close(){if(closed)return;closed=true;back.classList.remove('gf-in');
    setTimeout(()=>{disposeSingle(A);disposeSingle(B);disposeSingle(H);v.dispose();back.remove();onClose&&onClose();},400);}
  return{close};
}
