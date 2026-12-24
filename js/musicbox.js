// Music box: a little lacquered box with gold trim opens in front of the bouquet. Nesa winds the crank
// on its side by drawing circles around it; when she lets go it plays the garden song (flower notes,
// js/notes.js) on a synthesized comb, the bouquet turns slowly as if on the box's turntable, and the tune
// slows down as the spring unwinds.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {buildSingle} from './bouquet.js';
import {gardenSong,playSequence,tick,audioCtx} from './notes.js';
import {ensureCss,stageHint} from './glass.js';

// ─── texts the giver may want to edit ───
const TEXT={
  wind:'دسته‌ی کنار جعبه رو دور بچرخون تا کوک بشه 🎶',
  more:'یه کم دیگه بچرخون…',
  play:'گوش کن… این آهنگ گل‌های توئه ♪',
};

const MAX_TURNS=5;          // a full spring
const W=.62,H=.3,D=.42;

function noteTexture(ch,color){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.font='700 46px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor=color;x.shadowBlur=10;x.fillStyle='#fff';x.fillText(ch,32,34);x.shadowBlur=0;x.fillStyle=color;x.globalAlpha=.55;x.fillText(ch,32,34);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

/**
 * createMusicBox(stage,{cfg, getIds:()=>completedFlowerIds, position, onPlay, onStop})
 * → {show(), hide(), play(turns?), stop(), update(dt,t), on, playing, dispose()}
 * cfg: today's flower cfg (a tiny copy of it spins on the turntable). getIds(): flowers Nesa has
 * completed; they sing loudly, the others are soft "ghost" notes so the tune is always whole.
 */
export function createMusicBox(stage,{cfg=null,getIds=()=>[],position=new THREE.Vector3(-.92,0,1.2),scale=1.35,onPlay=null,onStop=null}={}){
  ensureCss();
  const low=!!stage.lowPower,canvas=stage.renderer.domElement,host=canvas.parentElement;
  const root=new THREE.Group();root.name='music-box';root.position.copy(position);root.rotation.y=.42;root.visible=false;stage.scene.add(root);
  const box=new THREE.Group();root.add(box);
  const disp=[];const keep=o=>(disp.push(o),o);
  const lacquer=keep(new THREE.MeshPhysicalMaterial({color:0x6e2a4e,roughness:.3,metalness:.05,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.1}));
  const gold=keep(new THREE.MeshStandardMaterial({color:0xe6bd6a,roughness:.25,metalness:1,envMapIntensity:1.5}));
  const velvet=keep(new THREE.MeshStandardMaterial({color:0xd77a9c,roughness:1,emissive:0x3a1022,emissiveIntensity:.3}));
  const mirror=keep(new THREE.MeshStandardMaterial({color:0xf4dde8,roughness:.06,metalness:1,envMapIntensity:1.6}));
  const add=(geo,mat,x,y,z,parent=box)=>{const m=new THREE.Mesh(keep(geo),mat);m.position.set(x,y,z);m.castShadow=!low;parent.add(m);return m;};
  add(new RoundedBoxGeometry(W+.07,.05,D+.07,2,.02),gold,0,.045,0);                     // plinth
  add(new RoundedBoxGeometry(W,H,D,3,.035),lacquer,0,.07+H/2,0);                         // body
  add(new RoundedBoxGeometry(W+.02,.025,D+.02,2,.01),gold,0,.07+H-.005,0);              // top rim
  add(new THREE.PlaneGeometry(W-.06,D-.06),velvet,0,.07+H+.012,0).rotation.x=-Math.PI/2;
  const footG=new THREE.SphereGeometry(.03,10,8);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>add(footG,gold,a*(W/2),.025,b*(D/2)));
  // little gold medallion on the front
  add(new THREE.TorusGeometry(.055,.01,8,28),gold,0,.07+H*.52,D/2+.006);
  add(new THREE.CircleGeometry(.045,24),gold,0,.07+H*.52,D/2+.004);
  // lid, hinged at the back
  const lidPivot=new THREE.Group();lidPivot.position.set(0,.07+H,-D/2);box.add(lidPivot);
  add(new RoundedBoxGeometry(W,.045,D,3,.02),lacquer,0,.022,D/2,lidPivot);
  add(new THREE.PlaneGeometry(W-.08,D-.08),mirror,0,-.002,D/2,lidPivot).rotation.x=Math.PI/2;
  // turntable with a tiny copy of today's flower
  const table=new THREE.Group();table.position.set(0,.07+H+.015,0);box.add(table);
  add(new THREE.CylinderGeometry(.11,.12,.02,28),gold,0,0,0,table);
  if(cfg){try{const s=buildSingle(cfg,{scale:.2,seed:7,open:1});const bb=new THREE.Box3().setFromObject(s.group);const sz=bb.getSize(new THREE.Vector3());
    const k=.2/Math.max(.001,Math.max(sz.x,sz.z));s.group.scale.setScalar(k);s.group.position.y=.012-bb.min.y*k;s.group.traverse(o=>{if(o.isMesh)o.castShadow=false;});table.add(s.group);
    disp.push({dispose(){s.group.traverse(o=>{o.geometry&&o.geometry.dispose();});}});}catch(e){}}
  // crank on the +x side
  const crank=new THREE.Group();crank.position.set(W/2+.012,.07+H*.5,0);box.add(crank);
  const shaft=add(new THREE.CylinderGeometry(.012,.012,.07,10),gold,.035,0,0,crank);shaft.rotation.z=Math.PI/2;
  const arm=add(new RoundedBoxGeometry(.02,.15,.03,2,.008),gold,.07,.06,0,crank);
  const knob=add(new THREE.CylinderGeometry(.018,.018,.07,12),keep(new THREE.MeshStandardMaterial({color:0xfbeef3,roughness:.35})),.105,.12,0,crank);knob.rotation.z=Math.PI/2;
  add(new THREE.SphereGeometry(.02,10,8),gold,.143,.12,0,crank);
  // floating notes
  const noteMats=['♪','♫','♩'].map((ch,i)=>keep(new THREE.SpriteMaterial({map:keep(noteTexture(ch,['#f1a6c6','#c7a6ee','#f3cf7a'][i])),transparent:true,depthWrite:false,opacity:0})));
  const notes=[];for(let i=0;i<(low?4:7);i++){const s=new THREE.Sprite(noteMats[i%3].clone());disp.push(s.material);s.scale.setScalar(.12);s.visible=false;root.add(s);notes.push({s,t:9,ph:0});}
  let noteAcc=0;

  // ── winding ring (DOM) ──
  const ringEl=document.createElement('div');ringEl.className='mb-ring';
  ringEl.innerHTML='<svg viewBox="-50 -50 100 100"><defs><linearGradient id="mb-grad" x1="0" x2="1"><stop offset="0" stop-color="#e7a6c2"/><stop offset="1" stop-color="#f3cf7a"/></linearGradient></defs><circle class="mb-track" r="40"/><circle class="mb-fill" r="40" transform="rotate(-90)" stroke-dasharray="251.3" stroke-dashoffset="251.3"/><text class="mb-arrow" x="34" y="-34">↻</text></svg>';
  ringEl.hidden=true;host.appendChild(ringEl);const fillEl=ringEl.querySelector('.mb-fill');

  let on=false,k=0,energy=0,playing=null,rate=0,winding=null,lidK=0,spinV=0,hinted=false;
  const pv=new THREE.Vector3();
  function crankScreen(){crank.getWorldPosition(pv);pv.project(stage.camera);const r=canvas.getBoundingClientRect();return{x:(pv.x*.5+.5)*r.width,y:(-pv.y*.5+.5)*r.height,ok:pv.z<1};}
  function setRing(){fillEl.setAttribute('stroke-dashoffset',(251.3*(1-Math.min(1,energy/MAX_TURNS))).toFixed(1));}

  // circular drag around the crank (capture phase, so the orbit never sees it)
  host.addEventListener('pointerdown',e=>{
    if(!on||k<.9||e.target!==canvas)return;
    const c=crankScreen(),r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(!c.ok||Math.hypot(x-c.x,y-c.y)>62)return;
    e.stopPropagation();e.preventDefault();audioCtx();
    winding={id:e.pointerId,a:Math.atan2(y-c.y,x-c.x),acc:0};try{host.setPointerCapture(e.pointerId);}catch{}
    if(playing){playing.stop();playing=null;}
    ringEl.hidden=false;ringEl.classList.add('mb-show');ringEl.classList.remove('mb-pulse');
  },{capture:true});
  host.addEventListener('pointermove',e=>{
    if(!winding||e.pointerId!==winding.id)return;e.stopPropagation();
    const c=crankScreen(),r=canvas.getBoundingClientRect(),a=Math.atan2(e.clientY-r.top-c.y,e.clientX-r.left-c.x);
    let d=a-winding.a;d=Math.atan2(Math.sin(d),Math.cos(d));winding.a=a;
    if(Math.abs(d)>1.2)return;                       // a jump, not a circle
    const turns=Math.abs(d)/(Math.PI*2);energy=Math.min(MAX_TURNS,energy+turns);crank.rotation.x-=Math.abs(d);
    winding.acc+=Math.abs(d);if(winding.acc>.42){winding.acc=0;tick(energy>=MAX_TURNS?.02:.05);}
    setRing();
  },{capture:true});
  const release=e=>{if(!winding||e.pointerId!==winding.id)return;e.stopPropagation();winding=null;
    if(energy>.35)play();else{stageHint(stage,TEXT.more,1800);ringEl.classList.add('mb-pulse');}};
  host.addEventListener('pointerup',release,{capture:true});host.addEventListener('pointercancel',release,{capture:true});

  function play(turns=null){
    if(turns!=null)energy=Math.min(MAX_TURNS,turns);if(energy<=0)return;
    playing&&playing.stop();
    const song=gardenSong(getIds()||[],{ghosts:true});
    const getRate=()=>energy>0?rate=Math.min(1,.3+energy*.42):0;
    getRate();
    playing=playSequence(song.steps,{tempo:116,instrument:'box',getRate,loop:true});
    const me=playing;playing.done.then(()=>{if(playing===me){playing=null;onStop&&onStop();}});
    stageHint(stage,TEXT.play,2600);onPlay&&onPlay();
  }
  function stop(){playing&&playing.stop();playing=null;energy=0;setRing();}

  const bq=stage.bouquet.group;
  function update(dt,t){
    const target=on?1:0;
    if(k!==target){k=Math.max(0,Math.min(1,k+(target>k?dt/.8:-dt/.45)));if(!on&&k===0){root.visible=false;ringEl.classList.remove('mb-show','mb-pulse');}}
    if(!root.visible)return;
    const e=k<1?1-Math.pow(1-k,3)+Math.sin(k*Math.PI)*.1:1;root.scale.setScalar(Math.max(.001,e*scale));
    lidK+=((on&&k>.6?1:0)-lidK)*(1-Math.exp(-dt*4));lidPivot.rotation.x=-lidK*1.95;
    // playing: the spring unwinds, the bouquet and the turntable turn
    if(playing&&!winding){energy=Math.max(0,energy-dt*rate*.16);setRing();}
    const want=playing&&!winding?rate*.55:0;spinV+=(want-spinV)*(1-Math.exp(-dt*2));
    if(spinV>.001){bq.rotation.y+=spinV*dt;table.rotation.y+=spinV*dt*2.2;}
    // notes float up while it plays
    noteAcc+=dt*(playing?rate*1.6:0);
    if(noteAcc>1){noteAcc=0;const n=notes.find(o=>o.t>2.4);if(n){n.t=0;n.ph=Math.random()*6.28;n.s.visible=true;}}
    for(const n of notes){if(n.t>2.4){n.s.visible=false;continue;}n.t+=dt;const u=n.t/2.4;
      n.s.position.set(Math.sin(n.ph+u*4)*.14,.48+u*.75,Math.cos(n.ph)*.08);n.s.material.opacity=Math.sin(u*Math.PI)*.95;n.s.scale.setScalar(.11+u*.06);}
    // ring follows the crank on screen
    if(ringEl.classList.contains('mb-show')){const c=crankScreen();ringEl.style.left=c.x+'px';ringEl.style.top=c.y+'px';}
  }
  stage.addExtension({name:'musicbox',update});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){playing.stop();playing=null;}});
  function show(){if(on)return;on=true;root.visible=true;
    setTimeout(()=>{if(!on)return;ringEl.hidden=false;void ringEl.offsetWidth;ringEl.classList.add('mb-show','mb-pulse');setRing();if(!hinted||energy<=0){hinted=true;stageHint(stage,TEXT.wind,3800);}},900);}
  function hide(){if(!on)return;on=false;winding=null;playing&&playing.stop();playing=null;ringEl.classList.remove('mb-show','mb-pulse');}
  return{show,hide,toggle(){on?hide():show();return on;},play,stop,update,get on(){return on;},get playing(){return!!playing;},get energy(){return energy;},group:root,
    dispose(){hide();stage.scene.remove(root);ringEl.remove();disp.forEach(d=>d.dispose&&d.dispose());}};
}
