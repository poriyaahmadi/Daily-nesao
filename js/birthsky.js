// "آسمون شب تولدت": the real sky over the birth place on the birth night, computed, not decorated.
// Stars: J2000 catalogue (js/stars-data.js) → local sidereal time → altitude/azimuth.
// Sun & Moon: low-precision Meeus series (Moon ~0.3°, with topocentric parallax).
// Planets: JPL "Approximate Positions of the Planets" Keplerian elements (valid 1800–2050, ~arcminutes).
import * as THREE from 'three';
import {STARS,FIGURES,bvToRgb} from './stars-data.js';

// ───────────── texts (edit freely) ─────────────
const BS_TEXT={
  title:'آسمون شب تولدت',
  hint:'بکش یا گوشی رو بچرخون تا دور و برت رو ببینی · روی صورت‌های فلکی بزن',
  time:'ساعت',
  moonSet:'ماهِ نازکِ اون شب، ساعت {t} غروب کرده بود. ساعت رو عقب ببر تا ببینیش 🌙',
  moonUp:'ماهِ اون شب یه هلالِ نازک بود، {p}٪ روشن 🌙',
  moonBelow:'ماه اون موقع هنوز بالا نیومده بود',
  close:'برگردیم',
  dirs:{n:'شمال',e:'شرق',s:'جنوب',w:'غرب'},
  moon:'ماه',
  planets:{mercury:'تیر (عطارد)',venus:'ناهید (زهره)',mars:'بهرام (مریخ)',jupiter:'هرمز (مشتری)',saturn:'کیوان (زحل)'},
  tower:'گنبد قابوس',
};

const D2R=Math.PI/180,R2D=180/Math.PI;
const norm360=a=>((a%360)+360)%360;

// ═════════════ astronomy core (pure, exported for checks) ═════════════
export function julianDay(ms){return ms/86400000+2440587.5;}
/** Local sidereal time in degrees. */
export function localSidereal(ms,lonDeg){const d=julianDay(ms)-2451545.0,T=d/36525;
  return norm360(280.46061837+360.98564736629*d+.000387933*T*T+lonDeg);}
/** RA (deg), Dec (deg) → {alt, az} in degrees; az from north through east. */
export function altAz(raDeg,decDeg,lstDeg,latDeg){
  const H=(lstDeg-raDeg)*D2R,d=decDeg*D2R,p=latDeg*D2R;
  const sa=Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(H);const alt=Math.asin(Math.max(-1,Math.min(1,sa)));
  const az=Math.atan2(-Math.cos(d)*Math.sin(H),Math.sin(d)*Math.cos(p)-Math.cos(d)*Math.sin(p)*Math.cos(H));
  return{alt:alt*R2D,az:norm360(az*R2D)};
}
const obliquity=T=>23.439291-.0130042*T;
function eclToEq(lonDeg,latDeg,T){const e=obliquity(T)*D2R,l=lonDeg*D2R,b=latDeg*D2R;
  const ra=Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l));
  const dec=Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l));
  return{ra:norm360(ra*R2D),dec:dec*R2D};}
export function sunPos(ms){const T=(julianDay(ms)-2451545)/36525;
  const L0=280.46646+36000.76983*T,M=(357.52911+35999.05029*T)*D2R;
  const C=(1.914602-.004817*T)*Math.sin(M)+.019993*Math.sin(2*M)+.000289*Math.sin(3*M);
  const lon=norm360(L0+C);return{lon,lat:0,...eclToEq(lon,0,T)};}
export function moonPos(ms){const T=(julianDay(ms)-2451545)/36525;
  const L=218.3164477+481267.88123421*T,D=(297.8501921+445267.1114034*T)*D2R,M=(357.5291092+35999.0502909*T)*D2R,
    Mp=(134.9633964+477198.8675055*T)*D2R,F=(93.2720950+483202.0175233*T)*D2R,s=Math.sin;
  const lon=L+6.288774*s(Mp)+1.274027*s(2*D-Mp)+.658314*s(2*D)+.213618*s(2*Mp)-.185116*s(M)-.114332*s(2*F)
    +.058793*s(2*D-2*Mp)+.057066*s(2*D-M-Mp)+.053322*s(2*D+Mp)+.045758*s(2*D-M)-.040923*s(M-Mp)-.03472*s(D)-.030383*s(M+Mp);
  const lat=5.128122*s(F)+.280602*s(Mp+F)+.277693*s(Mp-F)+.173237*s(2*D-F)+.055413*s(2*D+F-Mp)+.046271*s(2*D-F-Mp)+.032573*s(2*D+F);
  const distKm=385000.56-20905.355*Math.cos(Mp)-3699.111*Math.cos(2*D-Mp)-2955.968*Math.cos(2*D)-569.925*Math.cos(2*Mp);
  return{lon:norm360(lon),lat,distKm,...eclToEq(norm360(lon),lat,T)};}
/** Illuminated fraction (0..1) and elongation (deg) of the Moon. */
export function moonPhase(ms){const m=moonPos(ms),sn=sunPos(ms);
  const psi=Math.acos(Math.cos(m.lat*D2R)*Math.cos((m.lon-sn.lon)*D2R));
  const i=Math.atan2(149598000*Math.sin(psi),m.distKm-149598000*Math.cos(psi));
  return{illum:(1+Math.cos(i))/2,elong:psi*R2D,waxing:norm360(m.lon-sn.lon)<180};}
/** Moon alt/az including topocentric parallax (lowers it by up to ~1°). */
export function moonAltAz(ms,lat,lon){const m=moonPos(ms),a=altAz(m.ra,m.dec,localSidereal(ms,lon),lat);
  const hp=Math.asin(6378.14/m.distKm)*R2D;a.alt-=hp*Math.cos(a.alt*D2R);return a;}

// JPL approximate Keplerian elements (J2000, per-century rates): a e I L ϖ Ω.
const ELEM={
  mercury:[[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593],[3.7e-7,1.906e-5,-.00594749,149472.67411175,.16047689,-.12534081],-.2],
  venus:[[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255],[3.9e-6,-4.107e-5,-.0007889,58517.81538729,.00268329,-.27769418],-4.2],
  earth:[[1.00000261,.01671123,-1.531e-5,100.46457166,102.93768193,0],[5.62e-6,-4.392e-5,-.01294668,35999.37244981,.32327364,0],0],
  mars:[[1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891],[1.847e-5,7.882e-5,-.00813131,19140.30268499,.44441088,-.29257343],.8],
  jupiter:[[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909],[-1.1607e-4,-1.3253e-4,-.00183714,3034.74612775,.21252668,.20469106],-2.2],
  saturn:[[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448],[-.0012506,-5.0991e-4,.00193609,1222.49362201,-.41897216,-.28867794],.6],
};
function helio(name,T){const[e0,r]=ELEM[name];const[a,e,I,L,w,O]=e0.map((v,i)=>v+r[i]*T);
  const M=norm360(L-w)*D2R,om=(w-O)*D2R,Ir=I*D2R,Or=O*D2R;let E=M+e*Math.sin(M);
  for(let k=0;k<8;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
  const xp=a*(Math.cos(E)-e),yp=a*Math.sqrt(1-e*e)*Math.sin(E);
  const co=Math.cos(om),so=Math.sin(om),cO=Math.cos(Or),sO=Math.sin(Or),cI=Math.cos(Ir),sI=Math.sin(Ir);
  return[(co*cO-so*sO*cI)*xp+(-so*cO-co*sO*cI)*yp,(co*sO+so*cO*cI)*xp+(-so*sO+co*cO*cI)*yp,(so*sI)*xp+(co*sI)*yp];}
/** Geocentric RA/Dec of a planet. */
export function planetPos(name,ms){const T=(julianDay(ms)-2451545)/36525;const p=helio(name,T),g=helio('earth',T);
  const x=p[0]-g[0],y=p[1]-g[1],z=p[2]-g[2];const lon=norm360(Math.atan2(y,x)*R2D),lat=Math.atan2(z,Math.hypot(x,y))*R2D;
  return{...eclToEq(lon,lat,T),mag:ELEM[name][2]};}
export const PLANETS=['mercury','venus','mars','jupiter','saturn'];

/** UTC milliseconds of a local wall-clock time. tz like '+03:30'. */
export function localToUtc(date,minutes,tz='+03:30'){const[y,m,d]=date.split('-').map(Number);
  const sg=tz[0]==='-'?-1:1,[th,tm]=tz.slice(1).split(':').map(Number);return Date.UTC(y,m-1,d)+minutes*60000-sg*(th*60+tm)*60000;}

// ═════════════ the view ═════════════
let cssDone=false;
function css(){if(cssDone)return;cssDone=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/birthsky.css',import.meta.url).href;document.head.appendChild(l);}
const fa=n=>Number(n).toLocaleString('fa-IR');
const faTime=min=>{const h=Math.floor(min/60)%24,m=Math.round(min%60);return `${fa(h)}:${m<10?'۰':''}${fa(m)}`;};
const R=100;   // sky sphere radius
function dirOf(alt,az,out=new THREE.Vector3()){const a=alt*D2R,z=az*D2R;return out.set(Math.cos(a)*Math.sin(z),Math.sin(a),-Math.cos(a)*Math.cos(z));}

function towerTexture(){
  // Gonbad-e Qabus: a tall brick shaft with ten triangular flanges, two inscription bands and a conical roof, on a low mound.
  const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
  const cx=128,base=470,top=118,w0=46,w1=40;
  x.fillStyle='#030207';
  x.beginPath();x.ellipse(cx,base+22,118,30,0,Math.PI,0);x.lineTo(256,512);x.lineTo(0,512);x.closePath();x.fill();   // mound
  x.beginPath();x.moveTo(cx-w0,base);x.lineTo(cx-w1,top);x.lineTo(cx+w1,top);x.lineTo(cx+w0,base);x.closePath();x.fill();
  x.beginPath();x.moveTo(cx-w1-5,top+2);x.lineTo(cx,22);x.lineTo(cx+w1+5,top+2);x.closePath();x.fill();               // cone
  // Flanges: faint vertical ridges catching a little sky light.
  x.strokeStyle='rgba(120,110,160,.22)';x.lineWidth=2;
  for(let i=-2;i<=2;i++){const k=i/2.6;x.beginPath();x.moveTo(cx+k*w0,base-2);x.lineTo(cx+k*w1,top+6);x.stroke();}
  x.strokeStyle='rgba(150,140,190,.28)';x.lineWidth=3;
  [[top+14],[base-40]].forEach(([y])=>{x.beginPath();x.moveTo(cx-w1-2,y);x.lineTo(cx+w1+2,y);x.stroke();});
  x.strokeStyle='rgba(170,160,210,.25)';x.lineWidth=1.5;x.beginPath();x.moveTo(cx-w1-5,top+2);x.lineTo(cx,22);x.lineTo(cx+w1+5,top+2);x.stroke();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

/**
 * openBirthSky(stage, {birth, onClose}) — full-screen sky of the birth night. Returns {close}.
 * birth: {date:'YYYY-MM-DD', hour, hourKnown, tz:'+03:30', city, lat, lon, confirmed}
 */
export function openBirthSky(stage,{birth,onClose}={}){
  css();
  const B={hour:22,tz:'+03:30',...birth};
  // ── DOM ──
  const root=document.createElement('div');root.className='bs-root';root.dir='rtl';
  root.innerHTML=`<div class="bs-cv"></div>
    <div class="bs-top"><h2 class="bs-title"></h2><p class="bs-sub"></p></div>
    <div class="bs-chip" aria-live="polite"></div>
    <div class="bs-bottom"><p class="bs-moon"></p>
      <label class="bs-slider"><span class="bs-tl"></span><input type="range" min="1110" max="1439" step="5"><b class="bs-tv"></b></label>
      <p class="bs-hint"></p><button type="button" class="bs-close"></button></div>`;
  document.body.appendChild(root);
  const $=s=>root.querySelector(s);
  $('.bs-title').textContent=BS_TEXT.title;
  let dateFa=B.dateFa||'';if(!dateFa)try{const[y,m,d]=B.date.split('-').map(Number);dateFa=new Date(Date.UTC(y,m-1,d,12)).toLocaleDateString('fa-IR-u-ca-persian',{day:'numeric',month:'long',year:'numeric'});}catch{}
  $('.bs-sub').textContent=[dateFa,B.confirmed&&B.city?`آسمونِ ${B.city}`:''].filter(Boolean).join(' · ');
  $('.bs-tl').textContent=BS_TEXT.time;$('.bs-hint').textContent=BS_TEXT.hint;$('.bs-close').textContent=BS_TEXT.close;
  const slider=$('.bs-slider input');slider.value=String(Math.round((B.hour??22)*60));
  requestAnimationFrame(()=>root.classList.add('bs-show'));

  // ── own renderer (the stage is paused behind us with an empty override) ──
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(dpr);renderer.outputColorSpace=THREE.SRGBColorSpace;
  $('.bs-cv').appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x070611);
  const camera=new THREE.PerspectiveCamera(70,1,.1,500);camera.rotation.order='YXZ';
  const idle=new THREE.Scene();
  const paused=!!stage?.setOverride;if(paused)stage.setOverride({scene:idle,camera:new THREE.PerspectiveCamera(),update(){}});
  const ctlWas=stage?.controls?.enabled;if(stage?.controls)stage.controls.enabled=false;

  // Stars: one Points draw; positions rewritten when the time changes.
  const ids=Object.keys(STARS),N=ids.length,index=Object.fromEntries(ids.map((k,i)=>[k,i]));
  const sGeo=new THREE.BufferGeometry(),sP=new Float32Array(N*3),sC=new Float32Array(N*3),sS=new Float32Array(N),sA=new Float32Array(N);
  ids.forEach((k,i)=>{const[, ,mag,bv]=STARS[k];sC.set(bvToRgb(bv),i*3);sS[i]=Math.max(3.4,(5.4-mag)*2.5);});
  sGeo.setAttribute('position',new THREE.BufferAttribute(sP,3));sGeo.setAttribute('color',new THREE.BufferAttribute(sC,3));
  sGeo.setAttribute('aSize',new THREE.BufferAttribute(sS,1));sGeo.setAttribute('aAlpha',new THREE.BufferAttribute(sA,1));
  const starMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,uniforms:{uDpr:{value:dpr},uTime:{value:0}},
    vertexShader:`attribute float aSize;attribute float aAlpha;uniform float uDpr,uTime;varying vec3 vC;varying float vA;
      void main(){vC=color;vA=aAlpha*(.85+.15*sin(uTime*2.3+position.x*.7));gl_PointSize=aSize*uDpr;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord*2.-1.);float a=(exp(-d*d*5.)*1.2+exp(-d*d*1.8)*.3)*vA;if(a<.01)discard;gl_FragColor=vec4(vC,a);}`});
  const stars=new THREE.Points(sGeo,starMat);stars.frustumCulled=false;scene.add(stars);

  // Milky Way: faint points along the galactic plane (galactic → equatorial, J2000 pole).
  const MW=2600,mwRaDec=new Float32Array(MW*2),mwB=new Float32Array(MW);{
    const aG=192.85948*D2R,dG=27.12825*D2R,lN=122.93192*D2R;
    for(let i=0;i<MW;i++){const l=Math.random()*Math.PI*2;const g=(Math.random()+Math.random()+Math.random()-1.5)*.16;const b=g*(1+.6*Math.cos(l));
      const sd=Math.sin(b)*Math.sin(dG)+Math.cos(b)*Math.cos(dG)*Math.cos(lN-l);
      const ra=aG+Math.atan2(Math.cos(b)*Math.sin(lN-l),Math.sin(b)*Math.cos(dG)-Math.cos(b)*Math.sin(dG)*Math.cos(lN-l));
      mwRaDec[i*2]=norm360(ra*R2D);mwRaDec[i*2+1]=Math.asin(sd)*R2D;mwB[i]=(.35+.65*Math.pow(Math.max(0,Math.cos(l*.5)),2)+.35*Math.max(0,Math.cos(l-1.4)))*(1-Math.abs(g)*3)*(.5+Math.random()*.5);}}
  const mwGeo=new THREE.BufferGeometry(),mwP=new Float32Array(MW*3),mwA=new Float32Array(MW);
  mwGeo.setAttribute('position',new THREE.BufferAttribute(mwP,3));mwGeo.setAttribute('aA',new THREE.BufferAttribute(mwA,1));
  const mw=new THREE.Points(mwGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uDpr:{value:dpr}},
    vertexShader:`attribute float aA;uniform float uDpr;varying float vA;void main(){vA=aA;gl_PointSize=7.*uDpr;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord*2.-1.);float a=exp(-d*d*3.)*vA*.09;if(a<.003)discard;gl_FragColor=vec4(.78,.8,1.,a);}`}));
  mw.frustumCulled=false;mw.renderOrder=-1;scene.add(mw);

  // Constellation lines (one LineSegments; highlighted figure drawn on top).
  const segs=[];FIGURES.forEach((f,fi)=>f.lines.forEach(ch=>{for(let i=1;i<ch.length;i++)if(index[ch[i-1]]!=null&&index[ch[i]]!=null)segs.push([index[ch[i-1]],index[ch[i]],fi]);}));
  const lGeo=new THREE.BufferGeometry(),lP=new Float32Array(segs.length*6),lA=new Float32Array(segs.length*2);
  lGeo.setAttribute('position',new THREE.BufferAttribute(lP,3));lGeo.setAttribute('aA',new THREE.BufferAttribute(lA,1));
  const lineMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float aA;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float vA;void main(){if(vA<.01)discard;gl_FragColor=vec4(.95,.78,.88,vA);}`});
  const lines=new THREE.LineSegments(lGeo,lineMat);lines.frustumCulled=false;scene.add(lines);
  let selected=-1,selT=0;

  // Moon: a crescent shader on a camera-facing quad, lit from the Sun's real direction.
  const moonMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uL:{value:new THREE.Vector3()}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 uL;varying vec2 vUv;void main(){vec2 p=vUv*2.-1.;float r=dot(p,p);
      float glow=exp(-max(0.,r-.18)*4.)*.18;if(r>1.){if(glow<.01)discard;gl_FragColor=vec4(1.,.95,.85,glow*.0);return;}
      float disc=smoothstep(.2,.17,r);vec3 n=vec3(p*2.2360,sqrt(max(0.,1.-r*5.)));float lit=smoothstep(-.06,.12,dot(normalize(n),uL));
      vec3 c=mix(vec3(.13,.13,.18)*.6,vec3(1.,.97,.9),lit);float a=disc*(.18+.82*lit)+glow*lit;gl_FragColor=vec4(c*a+vec3(1.,.9,.75)*glow*.6,a);}`});
  const moon=new THREE.Mesh(new THREE.PlaneGeometry(14,14),moonMat);moon.frustumCulled=false;scene.add(moon);

  // Planets: soft coloured discs.
  const pColor={mercury:0xd9cbb8,venus:0xfff6dc,mars:0xffa27a,jupiter:0xfff0d4,saturn:0xf1ddaa};
  const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.8)');g.addColorStop(.45,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const planets=PLANETS.map(n=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:pColor[n],transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    s.frustumCulled=false;scene.add(s);return{n,s,alt:-90,az:0};});

  // Ground: a dark lower dome, a horizon glow, cardinal labels and the tower.
  const ground=new THREE.Mesh(new THREE.SphereGeometry(R*1.2,32,12,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.MeshBasicMaterial({color:0x07050b,side:THREE.BackSide}));
  ground.position.y=-.8;scene.add(ground);
  const hz=new THREE.Mesh(new THREE.CylinderGeometry(R*1.1,R*1.1,R*.32,48,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,
    vertexShader:`varying float vY;void main(){vY=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float vY;void main(){float a=pow(1.-vY,2.2)*.85;gl_FragColor=vec4(.42,.25,.42,a);}`}));
  hz.position.y=R*.16-1;hz.renderOrder=-2;scene.add(hz);
  const label=(text,size=30,color='rgba(241,198,216,.85)')=>{const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
    x.font=`600 ${size}px Vazirmatn, sans-serif`;x.fillStyle=color;x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillText(text,128,32);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(16,4,1);return s;};
  [['n',0],['e',90],['s',180],['w',270]].forEach(([k,az])=>{const s=label(BS_TEXT.dirs[k]);dirOf(2.2,az,s.position).multiplyScalar(R*.9);scene.add(s);});
  const TOWER_AZ=190;
  const tower=new THREE.Mesh(new THREE.PlaneGeometry(8,16),new THREE.MeshBasicMaterial({map:towerTexture(),transparent:true,depthWrite:false}));
  dirOf(2.4,TOWER_AZ,tower.position).multiplyScalar(R*.78);tower.position.y=R*.78*Math.sin(2.4*D2R)+1.5;tower.lookAt(0,tower.position.y,0);tower.renderOrder=3;scene.add(tower);
  const towerLabel=label(BS_TEXT.tower,24,'rgba(241,198,216,.55)');towerLabel.scale.set(12,3,1);towerLabel.position.copy(tower.position).add(new THREE.Vector3(0,-9.5,0));scene.add(towerLabel);

  // ── compute for a local time ──
  const v=new THREE.Vector3();let moonState=null,setAt=null;
  function compute(minutes){
    const ms=localToUtc(B.date,minutes,B.tz),lst=localSidereal(ms,B.lon);
    ids.forEach((k,i)=>{const[ra,dec,mag]=STARS[k];const a=altAz(ra*15,dec,lst,B.lat);dirOf(a.alt,a.az,v).multiplyScalar(R);sP.set([v.x,v.y,v.z],i*3);
      // Only what was above the horizon; dim near it (extinction).
      sA[i]=a.alt<0?0:Math.min(1,.25+.75*Math.min(1,a.alt/12))*Math.min(1,Math.max(.6,(5.5-mag)/3.5));});
    sGeo.attributes.position.needsUpdate=true;sGeo.attributes.aAlpha.needsUpdate=true;
    for(let i=0;i<MW;i++){const a=altAz(mwRaDec[i*2],mwRaDec[i*2+1],lst,B.lat);dirOf(a.alt,a.az,v).multiplyScalar(R*1.05);mwP.set([v.x,v.y,v.z],i*3);mwA[i]=a.alt<2?0:mwB[i]*Math.min(1,a.alt/20);}
    mwGeo.attributes.position.needsUpdate=true;mwGeo.attributes.aA.needsUpdate=true;
    segs.forEach(([a,b,fi],s)=>{lP.set(sP.subarray(a*3,a*3+3),s*6);lP.set(sP.subarray(b*3,b*3+3),s*6+3);
      const vis=Math.min(sA[a],sA[b])>0?1:0;const k=fi===selected?.85:.16;lA[s*2]=lA[s*2+1]=vis*k;});
    lGeo.attributes.position.needsUpdate=true;lGeo.attributes.aA.needsUpdate=true;
    const ma=moonAltAz(ms,B.lat,B.lon),ph=moonPhase(ms),sn=sunPos(ms),sa=altAz(sn.ra,sn.dec,lst,B.lat);
    dirOf(ma.alt,ma.az,moon.position).multiplyScalar(R*.9);moon.visible=ma.alt>-.3;
    moonState={alt:ma.alt,az:ma.az,illum:ph.illum,sunDir:dirOf(sa.alt,sa.az,new THREE.Vector3())};
    // Twilight: the sky brightens and faint stars fade while the Sun is less than 18° below the horizon.
    const tw=Math.max(0,Math.min(1,(sa.alt+18)/16));scene.background.setRGB(.027+.16*tw*tw,.024+.2*tw*tw,.067+.33*tw*tw,THREE.SRGBColorSpace);
    if(tw>0){for(let i=0;i<N;i++){const mag=STARS[ids[i]][2];sA[i]*=Math.max(0,1-tw*Math.min(1,.4+(mag+1)*.3));}sGeo.attributes.aAlpha.needsUpdate=true;
      for(let i=0;i<MW;i++)mwA[i]*=1-tw;mwGeo.attributes.aA.needsUpdate=true;}
    planets.forEach(p=>{const q=planetPos(p.n,ms),a=altAz(q.ra,q.dec,lst,B.lat);p.alt=a.alt;p.az=a.az;
      dirOf(a.alt,a.az,p.s.position).multiplyScalar(R*.95);const sz=Math.max(1.6,(2-q.mag)*1.1);p.s.scale.setScalar(sz);p.s.visible=a.alt>0&&sa.alt<-8;});
    // When does the Moon set this evening? (for the gentle note)
    if(setAt==null){setAt=-1;for(let m=17*60;m<24*60+180;m+=5){if(moonAltAz(localToUtc(B.date,m,B.tz),B.lat,B.lon).alt<0){setAt=m;break;}}}
    $('.bs-tv').textContent=faTime(minutes);
    const pct=fa(Math.round(ph.illum*100));
    $('.bs-moon').textContent=ma.alt>0?BS_TEXT.moonUp.replace('{p}',pct):(setAt>0&&minutes>=setAt?BS_TEXT.moonSet.replace('{t}',faTime(setAt)):BS_TEXT.moonBelow);
    return{lst,moon:ma,illum:ph.illum};
  }
  compute(Number(slider.value));
  slider.addEventListener('input',()=>compute(Number(slider.value)));

  // ── look around: drag, or tilt the phone ──
  let yaw=Math.PI,pitch=12*D2R;           // face south, a little up (yaw: azimuth of view)
  const look=()=>{camera.rotation.set(pitch,-yaw,0);};
  const cv=renderer.domElement;let drag=null,lastDrag=0;
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()};cv.setPointerCapture?.(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const k=camera.fov*D2R/cv.clientHeight;
    yaw-=(e.clientX-drag.x)*k;pitch=Math.max(-10*D2R,Math.min(89*D2R,pitch+(e.clientY-drag.y)*k));drag.x=e.clientX;drag.y=e.clientY;lastDrag=performance.now();});
  cv.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;if(Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<8&&performance.now()-d.t<500)tapAt(e.clientX,e.clientY);});
  let ori0=null;
  const onOri=e=>{if(e.alpha==null||performance.now()-lastDrag<2500)return;
    const a=(e.webkitCompassHeading!=null?e.webkitCompassHeading:360-e.alpha)*D2R,b=(e.beta||0)*D2R;
    if(!ori0){ori0={a,yaw};}yaw=ori0.yaw+(a-ori0.a);pitch=Math.max(-10*D2R,Math.min(89*D2R,b-Math.PI/2+.0));};
  window.addEventListener('deviceorientation',onOri);

  // ── tap: nearest constellation line (or the Moon / a planet) on screen ──
  const pa=new THREE.Vector3(),pb=new THREE.Vector3();
  function toScreen(p,out){out.copy(p).project(camera);return out.z<1&&out.z>-1;}
  function tapAt(cx,cy){const r=cv.getBoundingClientRect(),x=(cx-r.left)/r.width*2-1,y=-(cy-r.top)/r.height*2+1,W=r.width/2,H=r.height/2;
    let best=-1,bd=34,name=null;
    const near=(obj,txt)=>{if(!obj.visible)return;if(toScreen(obj.position,pa)){const d=Math.hypot((pa.x-x)*W,(pa.y-y)*H);if(d<28&&d<bd){bd=d;name=txt;best=-1;}}};
    segs.forEach(([a,b,fi],s)=>{if(lA[s*2]<=0)return;if(!toScreen(v.fromArray(sP,a*3),pa)||!toScreen(v.fromArray(sP,b*3),pb))return;
      const ax=pa.x*W,ay=pa.y*H,bx=pb.x*W,by=pb.y*H,px=x*W,py=y*H;const dx=bx-ax,dy=by-ay;const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(px-ax-dx*t,py-ay-dy*t);if(d<bd){bd=d;best=fi;name=null;}});
    near(moon,BS_TEXT.moon);planets.forEach(p=>near(p.s,BS_TEXT.planets[p.n]));
    selected=best;const chip=$('.bs-chip');
    if(best>=0||name){chip.textContent=name||FIGURES[best].fa;chip.classList.add('bs-on');selT=performance.now();}else chip.classList.remove('bs-on');
    compute(Number(slider.value));}

  // ── loop ──
  function resize(){const w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?72:55;camera.updateProjectionMatrix();}
  resize();window.addEventListener('resize',resize);
  const clock=new THREE.Clock();
  renderer.setAnimationLoop(()=>{const t=clock.getElapsedTime();starMat.uniforms.uTime.value=t;look();camera.updateMatrixWorld();
    moon.quaternion.copy(camera.quaternion);
    if(moonState){v.copy(moonState.sunDir).transformDirection(camera.matrixWorldInverse);moonMat.uniforms.uL.value.copy(v);}
    if(selected>=0&&performance.now()-selT>5000){selected=-1;$('.bs-chip').classList.remove('bs-on');compute(Number(slider.value));}
    renderer.render(scene,camera);});

  let closed=false;
  function close(){if(closed)return;closed=true;renderer.setAnimationLoop(null);window.removeEventListener('resize',resize);window.removeEventListener('deviceorientation',onOri);
    root.classList.remove('bs-show');setTimeout(()=>{root.remove();scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});renderer.dispose();renderer.forceContextLoss?.();},450);
    if(paused)stage.setOverride(null);if(stage?.controls)stage.controls.enabled=ctlWas??true;onClose&&onClose();}
  $('.bs-close').addEventListener('click',close);
  return{close,
    /** For checks: the computed sky at a local time (minutes after midnight). */
    sample:m=>compute(m),
    get selected(){return selected>=0?FIGURES[selected].fa:null;}};
}
