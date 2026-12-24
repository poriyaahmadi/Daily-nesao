// The secret room: once every secret is found, a tiny glowing door appears beside the bouquet.
// Tapping it opens a small candle-lit room with floating paper lanterns, a desk with a letter,
// and walls papered with tiny pressed flowers.
import * as THREE from 'three';
import {glowTexture,seeded,swayUniforms} from './geometry.js';
import {buildSingle} from './bouquet.js';
import {flowers as ALL_FLOWERS} from './data.js';
import {SECRET_ROOM} from './texts-keepsake.js';
import {keepsakeCSS} from './record.js';

const canvasTex=(w,h,draw,{repeat=null,srgb=true}={})=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat[0],repeat[1]);}
  return t;
};
function archShape(w,h){const s=new THREE.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(-r,h-r);s.absarc(0,h-r,r,Math.PI,0,true);s.lineTo(r,0);s.lineTo(-r,0);return s;}

// ───────────────────────────── the door ─────────────────────────────
/**
 * Adds the tiny door to the stage scene (hidden until `allFound`).
 * Tapping it emits the stage event 'secretdoor'. If `autoOpen` (default), the door also registers
 * stage.on('secretdoor') and opens the room itself, passing `roomOptions` to openSecretRoom.
 */
export function createSecretDoor(stage,{allFound=false,autoOpen=true,roomOptions={},position=[1.72,0,1.25],rotationY=-.5}={}){
  const g=new THREE.Group();g.name='secret-door';g.position.set(...position);g.rotation.y=rotationY;g.scale.setScalar(.9);
  const W=.26,H=.38;
  const stone=new THREE.MeshStandardMaterial({color:0x8d7c86,roughness:.95});
  const wood=new THREE.MeshStandardMaterial({color:0x7a4a2e,roughness:.7});
  const brass=new THREE.MeshStandardMaterial({color:0xe3b45f,metalness:.9,roughness:.3});
  // Stone arch around the doorway.
  const R0=(W+.12)/2,H0=H+.07,r=W/2;const outer=new THREE.Shape();
  outer.moveTo(-R0,0);outer.lineTo(-R0,H0-R0);outer.absarc(0,H0-R0,R0,Math.PI,0,true);outer.lineTo(R0,0);outer.lineTo(r,0);
  outer.lineTo(r,H-r);outer.absarc(0,H-r,r,0,Math.PI,false);outer.lineTo(-r,0);outer.lineTo(-R0,0);
  const archGeo=new THREE.ExtrudeGeometry(outer,{depth:.07,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:16});
  const arch=new THREE.Mesh(archGeo,stone);arch.position.z=-.035;g.add(arch);
  // Warm light inside the doorway.
  const inside=new THREE.Mesh(new THREE.ShapeGeometry(archShape(W,H),16),new THREE.MeshBasicMaterial({color:0xffc477,toneMapped:false}));inside.position.z=-.02;g.add(inside);
  // The door, hinged on its left side and left a little ajar.
  const doorGeo=new THREE.ExtrudeGeometry(archShape(W-.01,H-.005),{depth:.018,bevelEnabled:false,curveSegments:16});doorGeo.translate((W-.01)/2,0,0);
  const hinge=new THREE.Group();hinge.position.set(-W/2+.005,0,0);g.add(hinge);
  const door=new THREE.Mesh(doorGeo,wood);hinge.add(door);hinge.rotation.y=-.42;
  for(let i=0;i<3;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(.004,H*.8,.004),new THREE.MeshStandardMaterial({color:0x4f2e1c,roughness:.8}));plank.position.set((W-.01)*(i+1)/4,H*.42,.02);hinge.add(plank);}
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.013,10,8),brass);knob.position.set(W*.82,H*.42,.03);hinge.add(knob);
  // Glow from the crack, a light fan on the floor and a few rising sparks.
  const glowMat=new THREE.SpriteMaterial({map:glowTexture('rgba(255,210,140,1)','rgba(255,170,90,0)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8});
  const glow=new THREE.Sprite(glowMat);glow.scale.set(.7,.7,1);glow.position.set(.05,H*.45,.06);g.add(glow);
  const fanTex=canvasTex(256,256,(x,w,h)=>{x.translate(w/2,0);const gr=x.createRadialGradient(0,0,0,0,0,h);gr.addColorStop(0,'rgba(255,205,130,.85)');gr.addColorStop(1,'rgba(255,180,100,0)');
    x.fillStyle=gr;x.beginPath();x.moveTo(-w*.08,0);x.lineTo(w*.06,0);x.lineTo(w*.48,h);x.lineTo(-w*.22,h);x.closePath();x.fill();});
  const fan=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:fanTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  fan.rotation.x=-Math.PI/2;fan.position.set(.02,.004,.45);g.add(fan);
  const SN=8,sg=new THREE.BufferGeometry(),sp=new Float32Array(SN*3),seeds=[];
  for(let i=0;i<SN;i++){seeds.push(Math.random()*10);sp[i*3]=0;sp[i*3+1]=0;sp[i*3+2]=.05;}
  sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const sparks=new THREE.Points(sg,new THREE.PointsMaterial({map:glowTexture('rgba(255,230,170,1)','rgba(255,200,120,0)'),size:.05,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));g.add(sparks);
  // Invisible, generous hit box (easy to tap on a phone).
  const hit=new THREE.Mesh(new THREE.BoxGeometry(.6,.6,.4),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}));hit.position.y=.22;g.add(hit);
  g.traverse(o=>{if(o.isMesh&&o!==hit&&o!==fan&&o!==inside)o.castShadow=true;});
  stage.scene.add(g);

  let on=!!allFound,appear=on?1:0;g.visible=on;
  stage.addExtension({name:'secretdoor',
    update(dt,t){
      if(!g.parent)return;
      appear+=((on?1:0)-appear)*Math.min(1,dt*2.2);g.visible=appear>.01;if(!g.visible)return;
      g.scale.setScalar(.9*(.6+.4*appear));
      const p=.75+.2*Math.sin(t*2.1)+.06*Math.sin(t*7.3);
      glowMat.opacity=p*appear;fan.material.opacity=(.65+.25*Math.sin(t*2.1))*appear;
      hinge.rotation.y=-.42+Math.sin(t*.8)*.04;
      const a=sg.attributes.position;
      for(let i=0;i<SN;i++){const k=((t*.35+seeds[i])%1);a.setXYZ(i,Math.sin(seeds[i]*9+t)*.08+.04,.05+k*.5,.08+Math.cos(seeds[i]*5)*.05);}a.needsUpdate=true;
      sparks.material.opacity=appear*.9;
    },
    tap(r){return on&&g.visible&&g.parent&&r.intersectObject(hit,false).length?'secretdoor':undefined;},
  });
  if(autoOpen)stage.on('secretdoor',()=>openSecretRoom(stage,roomOptions));
  return{
    group:g,
    setAllFound(v){on=!!v;},
    get visible(){return on;},
    dispose(){stage.scene.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});fanTex.dispose();},
  };
}

// ───────────────────────────── the room ─────────────────────────────
function wallpaperTexture(list){
  return canvasTex(1024,1024,(x,w,h)=>{
    const rnd=seeded(77);
    x.fillStyle='#cfae9c';x.fillRect(0,0,w,h);
    // faint stripes
    for(let i=0;i<w;i+=64){x.fillStyle='rgba(180,120,110,.06)';x.fillRect(i,0,26,h);}
    const N=7;const cs=w/N;
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){
      const f=list[(r*N+c)%list.length];const cx=(c+.5+(r%2)*.5)%N*cs+(rnd()-.5)*cs*.2,cy=(r+.5)*cs+(rnd()-.5)*cs*.2;
      x.save();x.translate(cx,cy);x.rotate((rnd()-.5)*1.2);
      // stem and leaf
      x.strokeStyle='rgba(95,110,70,.7)';x.lineWidth=3;x.beginPath();x.moveTo(0,8);x.quadraticCurveTo(6,40,-2,62);x.stroke();
      x.fillStyle='rgba(110,130,80,.55)';x.beginPath();x.ellipse(8,40,12,5,.6,0,7);x.fill();
      // petals
      const n=5+((rnd()*3)|0),pr=14+rnd()*8;x.globalAlpha=.82;
      for(let i=0;i<n;i++){x.save();x.rotate(i/n*Math.PI*2);x.fillStyle=i%2?f.petal:f.light;x.beginPath();x.ellipse(0,-pr*.6,pr*.42,pr*.7,0,0,7);x.fill();x.restore();}
      x.globalAlpha=1;x.fillStyle=f.center;x.beginPath();x.arc(0,0,pr*.28,0,7);x.fill();
      // a strip of tape
      x.fillStyle='rgba(255,250,236,.6)';x.fillRect(-12,44,24,8);
      x.restore();
    }
    // age it
    const v=x.createRadialGradient(w/2,h/2,w*.2,w/2,h/2,w*.75);v.addColorStop(0,'rgba(120,70,40,0)');v.addColorStop(1,'rgba(120,70,40,.18)');x.fillStyle=v;x.fillRect(0,0,w,h);
  },{repeat:[2,1]});
}
const woodTexture=()=>canvasTex(512,512,(x,w,h)=>{
  const rnd=seeded(9);for(let i=0;i<8;i++){const y=i*h/8;x.fillStyle=`hsl(${22+rnd()*6},${38+rnd()*10}%,${22+rnd()*8}%)`;x.fillRect(0,y,w,h/8);
    x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=2;x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();
    for(let k=0;k<30;k++){x.strokeStyle=`rgba(${rnd()<.5?'255,220,180':'40,20,10'},.06)`;x.lineWidth=1;const yy=y+rnd()*h/8;x.beginPath();x.moveTo(0,yy);x.bezierCurveTo(w*.3,yy+rnd()*6-3,w*.6,yy+rnd()*6-3,w,yy);x.stroke();}}
},{repeat:[3,3]});
const letterTexture=()=>canvasTex(512,360,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#fbf4e9');g.addColorStop(1,'#efe1cc');x.fillStyle=g;x.fillRect(0,0,w,h);
  const rnd=seeded(3);x.strokeStyle='rgba(70,45,60,.55)';x.lineWidth=2.2;x.lineCap='round';
  for(let l=0;l<9;l++){const y=50+l*30;let px=w-50;x.beginPath();x.moveTo(px,y);
    const end=l===8?w*.55:60;while(px>end){const nx=px-8-rnd()*14;x.quadraticCurveTo((px+nx)/2,y-6+rnd()*12,nx,y+rnd()*3);px=nx;if(rnd()<.12){px-=14;x.moveTo(px,y);}}x.stroke();}
  x.fillStyle='#a3233a';x.beginPath();x.arc(80,h-60,30,0,7);x.fill();x.fillStyle='rgba(255,200,200,.35)';x.font='bold 30px serif';x.textAlign='center';x.fillText('♡',80,h-50);
});
const windowTexture=()=>canvasTex(256,320,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0c0f2a');g.addColorStop(1,'#3a2346');x.fillStyle=g;x.fillRect(0,0,w,h);
  const rnd=seeded(5);for(let i=0;i<70;i++){x.fillStyle=`rgba(255,255,240,${.3+rnd()*.7})`;x.beginPath();x.arc(rnd()*w,rnd()*h*.8,rnd()*1.4+.3,0,7);x.fill();}
  const mg=x.createRadialGradient(w*.68,h*.28,0,w*.68,h*.28,60);mg.addColorStop(0,'rgba(255,240,210,.5)');mg.addColorStop(1,'rgba(255,240,210,0)');x.fillStyle=mg;x.fillRect(0,0,w,h);
  x.fillStyle='#fff3d6';x.beginPath();x.arc(w*.68,h*.28,22,0,7);x.fill();x.fillStyle='#2a1d3d';x.beginPath();x.arc(w*.68+9,h*.28-5,19,0,7);x.fill();
  x.fillStyle='#1a1222';x.beginPath();x.moveTo(0,h);for(let i=0;i<=8;i++)x.lineTo(i*w/8,h-30-rnd()*40);x.lineTo(w,h);x.fill();
});

function buildRoom(stage,{flower,wallFlowers}){
  const low=stage.lowPower;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x120a0c);scene.fog=new THREE.Fog(0x120a0c,6,13);
  scene.add(new THREE.HemisphereLight(0x8a6070,0x1a0e10,.16));
  const disposables=[];const keep=o=>{disposables.push(o);return o;};
  const RW=6,RD=6,RH=3.4;
  // Floor, walls, ceiling.
  const woodT=keep(woodTexture());
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(RW,RD),new THREE.MeshStandardMaterial({map:woodT,roughness:.75}));floor.rotation.x=-Math.PI/2;scene.add(floor);
  const wallT=keep(wallpaperTexture(wallFlowers));
  const wallMat=new THREE.MeshStandardMaterial({map:wallT,roughness:.95});
  const back=new THREE.Mesh(new THREE.PlaneGeometry(RW,RH),wallMat);back.position.set(0,RH/2,-RD/2);scene.add(back);
  const left=new THREE.Mesh(new THREE.PlaneGeometry(RD,RH),wallMat);left.rotation.y=Math.PI/2;left.position.set(-RW/2,RH/2,0);scene.add(left);
  const right=new THREE.Mesh(new THREE.PlaneGeometry(RD,RH),wallMat);right.rotation.y=-Math.PI/2;right.position.set(RW/2,RH/2,0);scene.add(right);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(RW,RD),new THREE.MeshStandardMaterial({color:0x2a1a1c,roughness:1}));ceil.rotation.x=Math.PI/2;ceil.position.y=RH;scene.add(ceil);
  // Skirting board.
  const skirtMat=new THREE.MeshStandardMaterial({color:0x5a3424,roughness:.7});
  for(const [px,pz,ry,len] of[[0,-RD/2+.02,0,RW],[-RW/2+.02,0,Math.PI/2,RD],[RW/2-.02,0,-Math.PI/2,RD]]){const s=new THREE.Mesh(new THREE.BoxGeometry(len,.14,.03),skirtMat);s.position.set(px,.07,pz);s.rotation.y=ry;scene.add(s);}
  // Window with a night sky.
  const win=new THREE.Group();win.position.set(-.45,2.05,-RD/2+.01);scene.add(win);
  const winT=keep(windowTexture());
  win.add(new THREE.Mesh(new THREE.PlaneGeometry(.8,1),new THREE.MeshBasicMaterial({map:winT,toneMapped:false})));
  const frameMat=new THREE.MeshStandardMaterial({color:0xf1e2cf,roughness:.6});
  for(const [w,h,x,y] of[[.9,.06,0,.53],[.9,.06,0,-.53],[.06,1.1,-.45,0],[.06,1.1,.45,0],[.04,1,0,0],[.8,.04,0,.05]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.06),frameMat);b.position.set(x,y,.02);win.add(b);}
  const sill=new THREE.Mesh(new THREE.BoxGeometry(1.05,.05,.18),frameMat);sill.position.set(0,-.58,.08);win.add(sill);
  // Rug.
  const rugT=keep(canvasTex(256,256,(x,w)=>{x.translate(w/2,w/2);[['#5a2433',128],['#a8794e',116],['#6d2c40',108],['#b8946e',70],['#5a2433',60],['#9a6a46',24]].forEach(([c,r])=>{x.fillStyle=c;x.beginPath();x.arc(0,0,r,0,7);x.fill();});
    x.strokeStyle='rgba(255,230,200,.5)';x.setLineDash([4,6]);x.lineWidth=3;x.beginPath();x.arc(0,0,90,0,7);x.stroke();}));
  const rug=new THREE.Mesh(new THREE.CircleGeometry(1.25,40),new THREE.MeshStandardMaterial({map:rugT,roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.set(0,.005,-.9);rug.scale.set(1.3,1,1);scene.add(rug);
  // Desk.
  const deskMat=new THREE.MeshStandardMaterial({color:0x6b3d27,roughness:.55});
  const desk=new THREE.Group();desk.position.set(.35,0,-2.25);scene.add(desk);
  const top=new THREE.Mesh(new THREE.BoxGeometry(1.7,.07,.8),deskMat);top.position.y=.82;desk.add(top);
  for(const [x,z] of[[-.78,-.33],[.78,-.33],[-.78,.33],[.78,.33]]){const l=new THREE.Mesh(new THREE.BoxGeometry(.07,.82,.07),deskMat);l.position.set(x,.41,z);desk.add(l);}
  const drawer=new THREE.Mesh(new THREE.BoxGeometry(.7,.14,.04),new THREE.MeshStandardMaterial({color:0x7d4a30,roughness:.5}));drawer.position.set(0,.71,.39);desk.add(drawer);
  const pull=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),new THREE.MeshStandardMaterial({color:0xe3b45f,metalness:.9,roughness:.3}));pull.position.set(0,.71,.42);desk.add(pull);
  // The letter, an envelope and a pen.
  const letT=keep(letterTexture());
  const letter=new THREE.Mesh(new THREE.PlaneGeometry(.5,.35),new THREE.MeshStandardMaterial({map:letT,roughness:.9}));letter.rotation.x=-Math.PI/2;letter.rotation.z=.12;letter.position.set(-.05,.858,.08);desk.add(letter);
  const env=new THREE.Mesh(new THREE.BoxGeometry(.34,.006,.22),new THREE.MeshStandardMaterial({color:0xf0d9c8,roughness:.9}));env.position.set(-.5,.86,-.12);env.rotation.y=-.3;desk.add(env);
  const pen=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.32,6),new THREE.MeshStandardMaterial({color:0x2a1a2a,roughness:.4}));pen.rotation.set(Math.PI/2,0,.9);pen.position.set(.28,.865,.1);desk.add(pen);
  // Today's flower in a little bud vase.
  let one=null;
  if(flower){try{one=buildSingle(flower,{scale:.42,seed:7,open:1});
    const vase=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,.2,16),new THREE.MeshPhysicalMaterial({color:0xcfe8f0,roughness:.08,transmission:.6,thickness:.2,transparent:true,opacity:.85}));
    vase.position.set(.55,.955,-.18);desk.add(vase);
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.006,.007,.32,5),new THREE.MeshStandardMaterial({color:0x56763f}));stem.position.set(.55,1.07,-.18);desk.add(stem);
    one.group.position.set(.55,1.23,-.18);one.group.rotation.x=-.3;desk.add(one.group);}catch(e){console.warn(e);}}
  // Candles.
  const flameTex=glowTexture('rgba(255,220,150,1)','rgba(255,140,60,0)');
  const waxMat=new THREE.MeshStandardMaterial({color:0xf6e8d6,roughness:.6,emissive:0x3a2008,emissiveIntensity:.4});
  const flameCore=new THREE.MeshBasicMaterial({color:0xffe2a0,toneMapped:false});
  const candles=[];
  const candleAt=(parent,x,y,z,h)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.038,h,14),waxMat);c.position.set(x,y+h/2,z);parent.add(c);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),flameCore);core.scale.set(1,2.2,1);core.position.set(x,y+h+.03,z);parent.add(core);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:flameTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.setScalar(.34);halo.position.copy(core.position);parent.add(halo);
    candles.push({core,halo,ph:Math.random()*10});};
  candleAt(desk,-.62,.855,.12,.16);candleAt(desk,-.72,.855,-.05,.24);candleAt(desk,.15,.855,-.25,.12);
  candleAt(scene,-.75,1.445,-RD/2+.1,.1);candleAt(scene,-.55,1.445,-RD/2+.1,.16);   // on the window sill
  candleAt(scene,1.9,0,-1.9,.3);candleAt(scene,2.05,0,-1.7,.2);                      // on the floor
  const warm1=new THREE.PointLight(0xffa866,low?5:6,5,1.7);warm1.position.set(-.35,1.25,-2.1);scene.add(warm1);
  const warm2=new THREE.PointLight(0xff9a5a,4,5,1.6);warm2.position.set(1.9,.6,-1.6);scene.add(warm2);
  const fill=new THREE.PointLight(0xffc6d6,.9,8,1.5);fill.position.set(0,2.6,1.2);scene.add(fill);
  // Floating paper lanterns.
  const lanterns=[];const LN=low?6:9;const lanGeo=new THREE.SphereGeometry(.13,16,12);const capGeo=new THREE.CylinderGeometry(.05,.05,.03,10);
  const capMat=new THREE.MeshStandardMaterial({color:0x3a2418,roughness:.6});const lanGlow=glowTexture('rgba(255,190,120,.9)','rgba(255,160,90,0)');
  const lanColors=[0xffb38a,0xffc9a3,0xf7a6b8,0xffd59a];
  for(let i=0;i<LN;i++){const grp=new THREE.Group();const col=lanColors[i%lanColors.length];
    const body=new THREE.Mesh(lanGeo,new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.1,roughness:.9,transparent:true,opacity:.95}));body.scale.set(1,1.25,1);grp.add(body);
    const c1=new THREE.Mesh(capGeo,capMat);c1.position.y=.165;grp.add(c1);const c2=c1.clone();c2.position.y=-.165;grp.add(c2);
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:lanGlow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.7}));s.scale.setScalar(.8);grp.add(s);
    const a=i/LN*Math.PI*2,r=.9+(i%3)*.55;grp.position.set(Math.cos(a)*r*.9,1.45+(i%4)*.22,-1.2+Math.sin(a)*r*.55);
    grp.scale.setScalar(.75+((i*37)%10)/25);scene.add(grp);lanterns.push({grp,base:grp.position.clone(),ph:i*1.7});}
  // Dust in the candlelight.
  const DN=low?60:140,dg=new THREE.BufferGeometry(),dp=new Float32Array(DN*3);
  for(let i=0;i<DN;i++){dp[i*3]=(Math.random()-.5)*4;dp[i*3+1]=Math.random()*3;dp[i*3+2]=-Math.random()*3.5+.5;}
  dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({map:glowTexture('rgba(255,225,190,1)','rgba(255,200,160,0)'),size:.03,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.6}));scene.add(dust);

  const camera=new THREE.PerspectiveCamera(50,1,.05,40);
  const from=new THREE.Vector3(0,1.6,2.9),to=new THREE.Vector3(.25,1.75,1.0),lookFrom=new THREE.Vector3(0,1.5,-2),lookTo=new THREE.Vector3(.2,.45,-2.0);
  const L=new THREE.Vector3();let T=0;
  function update(dt,t){
    const {w,h}=stage.size;camera.aspect=w/h;camera.fov=w/h<.7?62:50;camera.updateProjectionMatrix();
    swayUniforms.uTime.value=t;T+=dt;
    const k=Math.min(1,T/7),e=1-Math.pow(1-k,3);
    camera.position.lerpVectors(from,to,e);camera.position.x+=Math.sin(t*.25)*.06;camera.position.y+=Math.sin(t*.33)*.03;
    L.lerpVectors(lookFrom,lookTo,e);camera.lookAt(L);
    let fl=0;for(const c of candles){const f=1+Math.sin(t*9+c.ph)*.08+Math.sin(t*23+c.ph*2)*.05;c.core.scale.set(f,2.2*f,f);c.halo.material.opacity=.75+.25*Math.sin(t*7+c.ph);fl+=f;}
    warm1.intensity=(low?5:6)*(fl/candles.length);warm2.intensity=4*(1+Math.sin(t*11)*.06);
    for(const l of lanterns){l.grp.position.set(l.base.x+Math.sin(t*.3+l.ph)*.08,l.base.y+Math.sin(t*.6+l.ph)*.1,l.base.z);l.grp.rotation.y=t*.2+l.ph;}
    const a=dg.attributes.position;for(let i=0;i<DN;i++){let y=a.getY(i)+dt*.04;if(y>3)y=0;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(t*.5+i)*.0008);}a.needsUpdate=true;
  }
  function dispose(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m){(Array.isArray(m)?m:[m]).forEach(mm=>mm.dispose());}});disposables.forEach(t=>t.dispose());}
  return{scene,camera,update,dispose};
}

let openRoom=null;
/**
 * Takes over the canvas with the secret room and shows the long letter in an ink-writing scroll.
 * Resolves when closed. Options: {letter, title, sub, flower (today's cfg, for the vase), wallFlowers (cfgs), onClose}.
 */
export function openSecretRoom(stage,{letter=SECRET_ROOM.letter,title=SECRET_ROOM.title,sub=SECRET_ROOM.sub,flower=null,wallFlowers=ALL_FLOWERS,onClose=null}={}){
  if(openRoom)return openRoom;
  keepsakeCSS();
  const ui=document.createElement('div');ui.className='ks-room';
  ui.innerHTML=`<div class="ks-fade"></div><div class="ks-head">${title}<small>${sub}</small></div>
    <button class="ks-x" type="button" aria-label="${SECRET_ROOM.close}">✕</button>
    <div class="ks-scroll"><div class="ks-rod"></div><div class="ks-paper"><div class="ks-in"></div></div><div class="ks-rod"></div></div>`;
  document.body.appendChild(ui);
  const inEl=ui.querySelector('.ks-in');
  const words=[];
  letter.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){inEl.appendChild(document.createTextNode(w));return;}
    const s=document.createElement('span');s.className='w';s.textContent=w;inEl.appendChild(s);words.push(s);});
  const sign=document.createElement('span');sign.className='ks-sign';sign.textContent=SECRET_ROOM.sign;inEl.appendChild(sign);
  const C=stage.controls,prevEnabled=C.enabled;
  let room=null,timers=[],closed=false,resolveFn;const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
  let wi=0,inkTimer=null;
  function ink(){inkTimer=setInterval(()=>{if(wi>=words.length){clearInterval(inkTimer);sign.classList.add('on');return;}
    const w=words[wi++];w.classList.add('on');if(!userScrolled){const want=w.offsetTop-inEl.clientHeight*.62;if(want>inEl.scrollTop)inEl.scrollTo({top:want,behavior:'smooth'});}},95);}
  let userScrolled=false;inEl.addEventListener('touchstart',()=>userScrolled=true,{passive:true});inEl.addEventListener('wheel',()=>userScrolled=true,{passive:true});
  // Tap the paper to reveal the rest at once.
  inEl.addEventListener('click',()=>{if(wi<words.length){words.forEach(w=>w.classList.add('on'));wi=words.length;sign.classList.add('on');}});

  void ui.offsetWidth;ui.classList.add('dark');
  later(()=>{room=buildRoom(stage,{flower,wallFlowers});C.enabled=false;stage.setOverride(room);ui.classList.remove('dark');ui.classList.add('title','ready');},900);
  later(()=>ui.classList.remove('title'),5200);
  later(()=>{ui.classList.add('letter');},5600);
  later(()=>{ui.classList.add('unrolled');},6100);
  later(ink,7000);

  function close(){
    if(closed)return;closed=true;timers.forEach(clearTimeout);clearInterval(inkTimer);
    ui.classList.remove('letter','unrolled','title');ui.classList.add('dark');
    setTimeout(()=>{stage.setOverride(null);room&&room.dispose();C.enabled=prevEnabled;ui.classList.remove('dark');
      setTimeout(()=>{ui.remove();openRoom=null;onClose&&onClose();resolveFn();},900);},900);
  }
  ui.querySelector('.ks-x').addEventListener('click',close);
  const onKey=e=>{if(e.key==='Escape'){close();window.removeEventListener('keydown',onKey);}};window.addEventListener('keydown',onKey);
  openRoom=new Promise(r=>resolveFn=r);openRoom.close=close;
  return openRoom;
}
