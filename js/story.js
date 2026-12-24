// «گل ماه» — the 30-day story arc.
//   storyState(day)                      -> {clue, chapterToday, mapPieces}
//   openMap({day, bloomedDays, onClose}) -> Promise (resolves when the map is closed)
//   playChapter(n, {onSound})            -> Promise (n = 1..4; resolves at the end or on skip)
//   playFinaleBloom({stage, onEnd, onSound, letter}) -> Promise (day 30: the moon flower blooms, then the letter)
// All copy is in js/texts-story.js.
import {STORY} from './texts-story.js';

export {STORY};
export const CHAPTER_DAYS=[7,14,21,28];
const fa=n=>Number(n).toLocaleString('fa-IR');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const easeOut=t=>1-Math.pow(1-clamp(t),3);
const lerp=(a,b,t)=>a+(b-a)*t;
function rngOf(seed){let x=seed|0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}

let cssOn=false;
function css(){if(cssOn)return;cssOn=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/story.css',import.meta.url).href;document.head.appendChild(l);}
const INK="'Noto Nastaliq Urdu',serif";
function fontsReady(){try{return Promise.race([Promise.all([document.fonts.load(`600 20px ${INK}`),document.fonts.load(`400 20px ${INK}`)]),new Promise(r=>setTimeout(r,1500))]);}catch{return Promise.resolve();}}
function el(tag,cls,parent,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e;}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/** Ink writing: each word fades in from a soft blur, right to left, like a pen. Returns the duration in ms. */
function inkWrite(node,text,{step=85,delay=0}={}){
  const words=String(text).split(/(\s+)/);let i=0;
  node.innerHTML=words.map(w=>/^\s+$/.test(w)?(w.includes('\n')?'<br>':' '):`<span class="st-w" style="animation-delay:${delay+(i++)*step}ms">${esc(w)}</span>`).join('');
  return delay+i*step+600;
}

// ═════════════════════════════ story state ═════════════════════════════
export function storyState(day){
  const d=clamp(Math.round(day)||1,1,30);
  return{clue:STORY.clues[d-1],chapterToday:CHAPTER_DAYS.indexOf(d)+1,mapPieces:d,finale:d===30};
}

// ═════════════════════════════ the treasure map ═════════════════════════════
// The map is 600×500 units: a 6×5 jigsaw. Day d's piece follows a snake path that starts
// at the top right (home) and ends bottom left (the moon), so the dotted trail grows day by day.
const MW=600,MH=500,CS=100,COLS=6,ROWS=5;
function cellOf(d){const i=d-1,r=Math.floor(i/COLS),k=i%COLS;return{c:r%2===0?COLS-1-k:k,r};}
const mrng=rngOf(4242);
const H_EDGE=[],V_EDGE=[];
for(let r=0;r<=ROWS;r++){H_EDGE[r]=[];for(let c=0;c<COLS;c++)H_EDGE[r][c]=(r===0||r===ROWS)?0:(mrng()<.5?1:-1);}
for(let r=0;r<ROWS;r++){V_EDGE[r]=[];for(let c=0;c<=COLS;c++)V_EDGE[r][c]=(c===0||c===COLS)?0:(mrng()<.5?1:-1);}
function addEdge(p,x0,y0,x1,y1,b,rev){
  if(!b){p.lineTo(rev?x0:x1,rev?y0:y1);return;}
  const dx=x1-x0,dy=y1-y0,nx=dy*b,ny=-dx*b;
  const P=(u,v)=>[x0+dx*u+nx*v,y0+dy*u+ny*v];
  const pts=[P(0,0),P(.36,0),P(.40,.12),P(.60,.12),P(.64,0),P(1,0)];
  const segs=[[null,null],[P(.42,0),P(.44,.06)],[P(.34,.24),P(.66,.24)],[P(.56,.06),P(.58,0)],[null,null]];
  if(!rev){for(let i=0;i<5;i++){const s=segs[i],e=pts[i+1];s[0]?p.bezierCurveTo(...s[0],...s[1],...e):p.lineTo(...e);}}
  else{for(let i=4;i>=0;i--){const s=segs[i],e=pts[i];s[0]?p.bezierCurveTo(...s[1],...s[0],...e):p.lineTo(...e);}}
}
const PIECES=[];
for(let d=1;d<=30;d++){const {c,r}=cellOf(d),x=c*CS,y=r*CS,p=new Path2D();p.moveTo(x,y);
  addEdge(p,x,y,x+CS,y,H_EDGE[r][c],false);addEdge(p,x+CS,y,x+CS,y+CS,V_EDGE[r][c+1],false);
  addEdge(p,x,y+CS,x+CS,y+CS,H_EDGE[r+1][c],true);addEdge(p,x,y,x,y+CS,V_EDGE[r][c],true);p.closePath();
  PIECES[d]={path:p,c,r,x,y,cx:x+CS/2,cy:y+CS/2};}
// Waypoints of the trail (one per day) and landmarks.
const WP=[];{const r=rngOf(77);for(let d=1;d<=30;d++){const P=PIECES[d];WP[d]={x:P.cx+(r()-.5)*34,y:P.cy+(r()-.5)*30};}}
WP[1]={x:548,y:62};WP[30]={x:56,y:446};
const LM={home:{x:548,y:46},hill:{x:58,y:150},lake:{x:470,y:222},lighthouse:{x:52,y:276},garden:{x:530,y:440},moon:{x:52,y:446}};
// The lake crossing: days 11..14 sit on the water.
for(const d of[11,12,13,14]){const a=(d-11)/3;WP[d]={x:lerp(395,545,a<.5?a*2:1-(a-.5)*2*.2),y:lerp(176,270,a)};}
WP[12]={x:540,y:196};WP[11]={x:430,y:170};WP[13]={x:520,y:262};WP[14]={x:420,y:268};

function inkLine(c,pts,{w=1.5,col='#5b3b2c',wob=1.2,seed=1}={}){const r=rngOf(seed);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();
  pts.forEach(([x,y],i)=>{const X=x+(r()-.5)*wob,Y=y+(r()-.5)*wob;i?c.lineTo(X,Y):c.moveTo(X,Y);});c.stroke();}
function crPoint(P,i,t){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[Math.min(P.length-1,i+1)],p3=P[Math.min(P.length-1,i+2)];const t2=t*t,t3=t2*t;
  const f=(a,b,c2,d)=>.5*((2*b)+(-a+c2)*t+(2*a-5*b+4*c2-d)*t2+(-a+3*b-3*c2+d)*t3);return{x:f(p0.x,p1.x,p2.x,p3.x),y:f(p0.y,p1.y,p2.y,p3.y)};}

function parchment(c,r){
  const g=c.createRadialGradient(MW*.5,MH*.45,40,MW*.5,MH*.5,MW*.72);g.addColorStop(0,'#f7ebcf');g.addColorStop(.65,'#efdcb4');g.addColorStop(1,'#d6b884');
  c.fillStyle=g;c.fillRect(0,0,MW,MH);
  for(let i=0;i<9;i++){const x=r()*MW,y=r()*MH,s=20+r()*60;const sg=c.createRadialGradient(x,y,0,x,y,s);sg.addColorStop(0,'rgba(150,100,50,.08)');sg.addColorStop(.8,'rgba(150,100,50,.03)');sg.addColorStop(1,'rgba(150,100,50,0)');c.fillStyle=sg;c.fillRect(x-s,y-s,s*2,s*2);}
  for(let i=0;i<1500;i++){c.fillStyle=`rgba(${r()<.5?'120,85,50':'255,250,235'},${r()*.09})`;c.fillRect(r()*MW,r()*MH,1+r()*1.4,1+r()*1.4);}
  for(let i=0;i<220;i++){const x=r()*MW,y=r()*MH,a=r()*Math.PI,l=3+r()*10;c.strokeStyle=`rgba(130,95,60,${.04+r()*.06})`;c.lineWidth=.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();}
}
function tree(c,x,y,s,r){c.fillStyle='rgba(120,160,105,.45)';c.beginPath();c.arc(x,y-10*s,8*s,0,7);c.fill();inkLine(c,[[x,y],[x,y-5*s]],{w:1.3,seed:r()*99|0});
  c.strokeStyle='#5b3b2c';c.lineWidth=1.1;c.beginPath();c.arc(x+(r()-.5),y-10*s,8*s,0,Math.PI*2);c.stroke();}
function willow(c,x,y,s){c.strokeStyle='#5b3b2c';c.lineWidth=1.2;c.fillStyle='rgba(130,170,110,.4)';c.beginPath();c.ellipse(x,y-16*s,13*s,11*s,0,Math.PI,0);c.fill();c.stroke();
  for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(x+i*3*s,y-16*s);c.quadraticCurveTo(x+i*4*s,y-8*s,x+i*3.5*s,y-2*s);c.stroke();}inkLine(c,[[x,y],[x,y-14*s]],{w:1.6});}
function mapLabel(c,t,x,y,size=15){c.save();c.font=`600 ${size}px ${INK}`;c.direction='rtl';c.textAlign='center';c.fillStyle='rgba(247,235,207,.75)';c.strokeStyle='rgba(247,235,207,.8)';c.lineWidth=4;c.strokeText(t,x,y);c.fillStyle='#5b3b2c';c.fillText(t,x,y);c.restore();}

function drawMapArt(c){
  const r=rngOf(9);parchment(c,r);
  // Faint grid lines like an old chart.
  c.strokeStyle='rgba(110,80,50,.08)';c.lineWidth=1;for(let x=25;x<MW;x+=50){c.beginPath();c.moveTo(x,0);c.lineTo(x,MH);c.stroke();}for(let y=25;y<MH;y+=50){c.beginPath();c.moveTo(0,y);c.lineTo(MW,y);c.stroke();}
  // Lake.
  c.save();c.beginPath();c.ellipse(LM.lake.x,LM.lake.y,118,64,-.08,0,Math.PI*2);const lg=c.createRadialGradient(LM.lake.x,LM.lake.y,10,LM.lake.x,LM.lake.y,120);lg.addColorStop(0,'rgba(140,185,210,.7)');lg.addColorStop(1,'rgba(120,165,200,.45)');c.fillStyle=lg;c.fill();
  c.strokeStyle='#5b3b2c';c.lineWidth=1.6;c.stroke();c.restore();
  c.strokeStyle='rgba(60,90,120,.55)';c.lineWidth=1;for(let i=0;i<14;i++){const x=LM.lake.x-90+r()*170,y=LM.lake.y-40+r()*80;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y-3,x+8,y);c.quadraticCurveTo(x+12,y+3,x+16,y);c.stroke();}
  // Lily pads.
  for(let i=0;i<5;i++){const x=LM.lake.x-60+r()*120,y=LM.lake.y-25+r()*50;c.fillStyle='rgba(110,150,100,.6)';c.beginPath();c.arc(x,y,4,0.4,Math.PI*2);c.lineTo(x,y);c.fill();}
  // Hill with hatching.
  c.fillStyle='rgba(190,165,110,.45)';c.beginPath();c.moveTo(14,186);c.quadraticCurveTo(60,104,120,186);c.fill();
  inkLine(c,[[14,186],[30,160],[50,138],[66,132],[84,142],[104,164],[120,186]],{w:1.7,seed:3});
  for(let i=0;i<9;i++){const x=34+i*8;c.strokeStyle='rgba(91,59,44,.45)';c.beginPath();c.moveTo(x,186);c.lineTo(x+6,170-Math.sin(i/8*Math.PI)*22);c.stroke();}
  // Home: a tiny cottage with a heart window.
  {const {x,y}=LM.home;c.fillStyle='rgba(241,198,216,.7)';c.fillRect(x-14,y,28,20);c.fillStyle='rgba(200,120,110,.6)';c.beginPath();c.moveTo(x-18,y+1);c.lineTo(x,y-14);c.lineTo(x+18,y+1);c.fill();
    inkLine(c,[[x-18,y+1],[x,y-14],[x+18,y+1]],{w:1.5});inkLine(c,[[x-14,y+1],[x-14,y+20],[x+14,y+20],[x+14,y+1]],{w:1.4});c.fillStyle='#5b3b2c';c.fillRect(x+3,y+8,6,12);
    c.fillStyle='#c96a86';c.beginPath();c.arc(x-7,y+8,2,0,7);c.arc(x-4,y+8,2,0,7);c.fill();c.beginPath();c.moveTo(x-9,y+9);c.lineTo(x-5.5,y+13);c.lineTo(x-2,y+9);c.fill();}
  // Trees and the willow by the path.
  willow(c,380,60,1);willow(c,300,48,.8);
  [[470,90],[200,70],[150,120],[245,130],[110,240],[170,330],[300,330],[360,380],[250,420],[420,330],[580,330],[160,450]].forEach(([x,y])=>tree(c,x,y,.9+r()*.3,r));
  // Lighthouse on a little cape.
  {const {x,y}=LM.lighthouse;c.fillStyle='rgba(150,120,90,.35)';c.beginPath();c.ellipse(x,y+26,34,9,0,0,Math.PI*2);c.fill();
    c.fillStyle='#f6eadb';c.beginPath();c.moveTo(x-9,y+24);c.lineTo(x-6,y-14);c.lineTo(x+6,y-14);c.lineTo(x+9,y+24);c.fill();
    c.fillStyle='rgba(205,120,135,.75)';for(let k=0;k<3;k++){const y0=y+18-k*13;c.beginPath();c.moveTo(x-8.6+k*.8,y0);c.lineTo(x-8+k*.8,y0-5);c.lineTo(x+8-k*.8,y0-5);c.lineTo(x+8.6-k*.8,y0);c.fill();}
    inkLine(c,[[x-9,y+24],[x-6,y-14],[x+6,y-14],[x+9,y+24]],{w:1.5});
    c.fillStyle='rgba(255,215,120,.9)';c.fillRect(x-5,y-22,10,8);inkLine(c,[[x-7,y-14],[x,y-28],[x+7,y-14]],{w:1.4});
    c.strokeStyle='rgba(230,170,60,.7)';c.lineWidth=1;for(const a of[-.5,-.25,.25,.5]){c.beginPath();c.moveTo(x+Math.sign(a)*8,y-18);c.lineTo(x+Math.sign(a)*30,y-18+a*30);c.stroke();}}
  // Garden: a stone wall with a little arched gate, and flowers.
  {const {x,y}=LM.garden;c.strokeStyle='#5b3b2c';c.lineWidth=1.3;
    for(let i=0;i<7;i++){c.strokeRect(x-62+i*9,y+2,9,7);}c.strokeRect(x+18,y+2,40,7);
    c.beginPath();c.moveTo(x-1,y+10);c.lineTo(x-1,y-6);c.arc(x+8,y-6,9,Math.PI,0);c.lineTo(x+17,y+10);c.stroke();
    for(let i=0;i<4;i++){c.beginPath();c.moveTo(x+1+i*4.5,y+10);c.lineTo(x+1+i*4.5,y-8+Math.abs(i-1.5)*-1);c.stroke();}
    for(let i=0;i<16;i++){const fx=x-110+r()*100,fy=y-12+r()*28;c.fillStyle=['rgba(241,150,180,.8)','rgba(169,138,216,.8)','rgba(255,240,240,.9)'][i%3];c.beginPath();c.arc(fx,fy,2.4,0,7);c.fill();}}
  // Compass rose.
  {const x=250,y=200;c.save();c.translate(x,y);c.strokeStyle='#5b3b2c';c.fillStyle='rgba(91,59,44,.75)';c.lineWidth=1;
    c.beginPath();c.arc(0,0,17,0,7);c.stroke();for(let k=0;k<4;k++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,-24);c.lineTo(4,0);c.lineTo(-4,0);c.closePath();k%2?c.stroke():c.fill();}
    c.font='bold 9px serif';c.textAlign='center';c.fillText('N',0,-27);c.restore();}
  // The moon at the end of the trail, with stars and a dotted halo.
  {const {x,y}=LM.moon;const g=c.createRadialGradient(x,y,4,x,y,40);g.addColorStop(0,'rgba(255,240,190,.8)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(x-40,y-40,80,80);
    c.fillStyle='#fbf1cf';c.beginPath();c.arc(x,y,17,0,7);c.fill();inkLine(c,Array.from({length:25},(_,i)=>[x+Math.cos(i/24*6.283)*17,y+Math.sin(i/24*6.283)*17]),{w:1.6});
    c.setLineDash([2,4]);c.strokeStyle='rgba(91,59,44,.6)';c.beginPath();c.arc(x,y,27,0,7);c.stroke();c.setLineDash([]);
    // a tiny five-petal flower inside the moon
    c.fillStyle='rgba(150,170,230,.75)';for(let k=0;k<5;k++){const a=k/5*6.283-1.57;c.beginPath();c.ellipse(x+Math.cos(a)*6,y+Math.sin(a)*6,4.5,2.8,a,0,7);c.fill();}c.fillStyle='#f5cf54';c.beginPath();c.arc(x,y,2.6,0,7);c.fill();
    c.fillStyle='#5b3b2c';[[95,420],[110,470],[24,410],[88,478],[130,440]].forEach(([sx,sy])=>{c.save();c.translate(sx,sy);c.beginPath();for(let k=0;k<8;k++){const rr=k%2?1.4:4.2,a=k/8*6.283;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.fill();c.restore();});}
  // The trail: dots along a smooth curve, with a tiny boat on the lake.
  const P=WP.slice(1);c.fillStyle='rgba(120,50,60,.8)';let acc=0,prev=null;
  for(let i=0;i<P.length-1;i++)for(let k=0;k<=20;k++){const q=crPoint(P,i,k/20);if(prev){acc+=Math.hypot(q.x-prev.x,q.y-prev.y);if(acc>8){acc=0;c.beginPath();c.arc(q.x,q.y,1.7,0,7);c.fill();}}prev=q;}
  {const x=480,y=236;c.fillStyle='#fffaf0';c.beginPath();c.moveTo(x-11,y);c.lineTo(x+11,y);c.lineTo(x+6,y+6);c.lineTo(x-6,y+6);c.closePath();c.fill();inkLine(c,[[x-11,y],[x+11,y],[x+6,y+6],[x-6,y+6],[x-11,y]],{w:1.1});inkLine(c,[[x,y],[x,y-12],[x+6,y-1]],{w:1.1});}
  // Labels.
  mapLabel(c,STORY.map.home,LM.home.x-2,LM.home.y+40);mapLabel(c,STORY.map.hill,66,206);mapLabel(c,STORY.map.lake,LM.lake.x+40,LM.lake.y+52);
  mapLabel(c,STORY.map.lighthouse,LM.lighthouse.x+38,LM.lighthouse.y+48);mapLabel(c,STORY.map.garden,LM.garden.x-60,LM.garden.y+38);mapLabel(c,STORY.map.moon,LM.moon.x+56,LM.moon.y-22,16);
}
function drawBlank(c){parchment(c,rngOf(9));c.fillStyle='rgba(214,184,132,.28)';c.fillRect(0,0,MW,MH);}

let mapArt=null,blankArt=null;
function ensureArt(){
  if(mapArt)return;const S=2;
  mapArt=document.createElement('canvas');mapArt.width=MW*S;mapArt.height=MH*S;const a=mapArt.getContext('2d');a.scale(S,S);drawMapArt(a);
  blankArt=document.createElement('canvas');blankArt.width=MW*S;blankArt.height=MH*S;const b=blankArt.getContext('2d');b.scale(S,S);drawBlank(b);
}

export async function openMap({day=1,bloomedDays=null,onClose=null,animate=true,onSound=null}={}){
  css();day=clamp(Math.round(day)||1,1,30);
  const revealed=new Set((bloomedDays&&bloomedDays.length?bloomedDays:Array.from({length:day},(_,i)=>i+1)).filter(d=>d>=1&&d<=30));
  revealed.add(day);
  const root=el('div','st-map',document.body);root.setAttribute('role','dialog');
  root.innerHTML=`<div class="st-map-sheet"><div class="st-map-head"><div><div class="st-map-title">${esc(STORY.ui.mapTitle)}</div>
    <div class="st-map-sub">${esc(STORY.ui.mapProgress(revealed.size))}</div></div><button class="st-x" aria-label="${esc(STORY.ui.close)}">×</button></div>
    <div class="st-map-wrap"><canvas class="st-map-cv"></canvas><div class="st-pin"></div><div class="st-ring"></div></div>
    <div class="st-clue-day"></div><div class="st-clue"></div><div class="st-map-hint">${esc(STORY.ui.mapHint)}</div></div>`;
  const sheet=root.querySelector('.st-map-sheet'),wrap=root.querySelector('.st-map-wrap'),cv=root.querySelector('canvas');
  const clueEl=root.querySelector('.st-clue'),dayEl=root.querySelector('.st-clue-day'),pin=root.querySelector('.st-pin'),ring=root.querySelector('.st-ring');
  requestAnimationFrame(()=>root.classList.add('show'));
  await fontsReady();ensureArt();
  const cssW=Math.min(window.innerWidth-56,430),cssH=cssW*MH/MW,dpr=Math.min(2,window.devicePixelRatio||1);
  cv.style.width=cssW+'px';cv.style.height=cssH+'px';cv.width=Math.round(cssW*dpr);cv.height=Math.round(cssH*dpr);wrap.style.width=cssW+'px';wrap.style.height=cssH+'px';
  const k=cssW/MW,c=cv.getContext('2d');
  const flying=animate?day:0;
  function draw(skip=0){
    c.setTransform(dpr*k,0,0,dpr*k,0,0);c.clearRect(0,0,MW,MH);c.drawImage(blankArt,0,0,MW,MH);
    c.setLineDash([3,4]);c.strokeStyle='rgba(110,80,50,.22)';c.lineWidth=1;for(let d=1;d<=30;d++)if(!revealed.has(d)||d===skip)c.stroke(PIECES[d].path);c.setLineDash([]);
    c.font=`600 22px ${INK}`;c.textAlign='center';c.fillStyle='rgba(110,80,50,.18)';
    for(let d=1;d<=30;d++)if(!revealed.has(d))c.fillText('؟',PIECES[d].cx,PIECES[d].cy+8);
    for(let d=1;d<=30;d++){if(!revealed.has(d)||d===skip)continue;const P=PIECES[d];
      c.save();c.shadowColor='rgba(60,30,20,.25)';c.shadowBlur=4;c.shadowOffsetY=1;c.fillStyle='#000';c.fill(P.path);c.restore();
      c.save();c.clip(P.path);c.drawImage(mapArt,0,0,MW,MH);c.restore();
      c.strokeStyle='rgba(90,60,40,.28)';c.lineWidth=.8;c.stroke(P.path);}
  }
  draw(flying);
  const placePin=d=>{const w=WP[d];pin.style.left=(w.x*k)+'px';pin.style.top=(w.y*k)+'px';pin.classList.remove('on');void pin.offsetWidth;pin.classList.add('on');};
  const showClue=(d,delay=0)=>{dayEl.textContent=STORY.ui.mapDay(d);dayEl.classList.remove('on');void dayEl.offsetWidth;dayEl.classList.add('on');inkWrite(clueEl,STORY.clues[d-1],{delay});};
  let closed=false,resolveP;const done=new Promise(r=>resolveP=r);
  function close(){if(closed)return;closed=true;root.classList.remove('show');root.classList.add('hide');setTimeout(()=>{root.remove();onClose&&onClose();resolveP();},420);}
  root.querySelector('.st-x').addEventListener('click',close);
  root.addEventListener('click',e=>{if(e.target===root)close();});
  cv.addEventListener('click',e=>{const b=cv.getBoundingClientRect();const x=(e.clientX-b.left)/k,y=(e.clientY-b.top)/k;
    c.setTransform(1,0,0,1,0,0);
    for(let d=1;d<=30;d++){if(c.isPointInPath(PIECES[d].path,x,y)){if(revealed.has(d)){showClue(d);placePin(d);onSound&&onSound('paper');}else{dayEl.textContent=STORY.ui.mapDay(d);clueEl.innerHTML=`<span class="st-w st-dim">${esc(STORY.ui.mapLocked)}</span>`;}break;}}});
  if(!flying){placePin(day);showClue(day,200);return done;}
  // Today's piece flies in from below the sheet, spinning, and snaps into place.
  const P=PIECES[day],pad=26,pw=(CS+pad*2)*k,pc=document.createElement('canvas');pc.className='st-fly';
  pc.width=Math.round(pw*dpr);pc.height=Math.round(pw*dpr);pc.style.width=pc.style.height=pw+'px';
  const pctx=pc.getContext('2d');pctx.setTransform(dpr*k,0,0,dpr*k,(-P.x+pad)*k*dpr,(-P.y+pad)*k*dpr);
  pctx.save();pctx.clip(P.path);pctx.drawImage(mapArt,0,0,MW,MH);pctx.restore();pctx.strokeStyle='rgba(90,60,40,.4)';pctx.lineWidth=1;pctx.stroke(P.path);
  pc.style.left=((P.x-pad)*k)+'px';pc.style.top=((P.y-pad)*k)+'px';wrap.appendChild(pc);
  const wb=wrap.getBoundingClientRect(),fromX=window.innerWidth/2-(wb.left+(P.cx)*k),fromY=window.innerHeight+40-(wb.top+P.cy*k);
  pc.style.opacity='0';
  setTimeout(()=>{if(closed)return;pc.style.opacity='1';onSound&&onSound('whoosh');
    const anim=pc.animate([
      {transform:`translate(${fromX}px,${fromY}px) rotate(-38deg) scale(1.9)`,opacity:0,filter:'drop-shadow(0 30px 30px rgba(0,0,0,.35))'},
      {transform:`translate(${fromX*.35}px,${fromY*.25-60}px) rotate(14deg) scale(1.45)`,opacity:1,offset:.55,filter:'drop-shadow(0 26px 22px rgba(0,0,0,.3))'},
      {transform:'translate(0,-6px) rotate(-3deg) scale(1.08)',offset:.86,filter:'drop-shadow(0 8px 8px rgba(0,0,0,.25))'},
      {transform:'none',opacity:1,filter:'drop-shadow(0 0 0 rgba(0,0,0,0))'}],{duration:1500,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
    anim.onfinish=()=>{draw(0);pc.remove();onSound&&onSound('snap');
      ring.style.left=(P.cx*k)+'px';ring.style.top=(P.cy*k)+'px';ring.classList.add('on');sheet.classList.add('bump');
      placePin(day);showClue(day,250);};
  },550);
  return done;
}

// ═════════════════════════════ storybook painting kit ═════════════════════════════
// Everything is drawn in a virtual space 1000 units wide (height follows the screen).
const COL={skyTop:'#0e0a1a',sky:'#241834',skyLow:'#4a2d52',pink:'#f1c6d8',lav:'#a98ad8',moon:'#fff3da',ink:'#1a1222'};
function skyFill(c,W,H,a=COL.skyTop,b=COL.sky,d=COL.skyLow,hz=.7){const g=c.createLinearGradient(0,0,0,H*hz);g.addColorStop(0,a);g.addColorStop(.55,b);g.addColorStop(1,d);c.fillStyle=g;c.fillRect(-60,-60,W+120,H*1.6);}
const STARS=(()=>{const r=rngOf(5);return Array.from({length:140},()=>({x:r(),y:r(),s:.6+r()*1.8,p:r()*6,f:.6+r()*2}));})();
function stars(c,W,H,T,yMax=.6,a=1){c.fillStyle='#fff';for(const s of STARS){if(s.y>yMax)continue;c.globalAlpha=a*(.35+.65*(.5+.5*Math.sin(T*s.f+s.p)));c.beginPath();c.arc(s.x*W,s.y*H,s.s,0,7);c.fill();}c.globalAlpha=1;}
function glow(c,x,y,r,col,a=1){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function moon(c,x,y,r,T,{phase=1,halo=1}={}){
  glow(c,x,y,r*4.2,'rgba(255,236,200,.42)',halo);glow(c,x,y,r*1.8,'rgba(255,245,225,.6)',halo);
  c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();
  const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#f3dfc0');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  c.fillStyle='rgba(200,170,150,.22)';[[.3,-.2,.22],[-.25,.25,.16],[-.1,-.35,.1],[.15,.4,.12]].forEach(([a,b,s])=>{c.beginPath();c.arc(x+a*r,y+b*r,s*r,0,7);c.fill();});
  if(phase<1){c.globalCompositeOperation='destination-out';c.beginPath();c.arc(x+r*2*phase,y-r*.05,r*1.02,0,7);c.fill();}
  c.restore();}
function ridge(c,W,H,y,amp,col,seed,off=0,freq=1){const r=rngOf(seed);const ph=[r()*6,r()*6,r()*6];c.fillStyle=col;c.beginPath();c.moveTo(-80,H*1.5);
  for(let x=-80;x<=W+80;x+=20){const X=x+off;c.lineTo(x,y-amp*(.55*Math.sin(X*.004*freq+ph[0])+.3*Math.sin(X*.011*freq+ph[1])+.15*Math.sin(X*.027*freq+ph[2])));}c.lineTo(W+80,H*1.5);c.fill();}
function motes(c,W,H,T,n,col,seed,{y0=0,y1=1,speed=12,size=2.2,a=1}={}){const r=rngOf(seed);c.save();c.globalCompositeOperation='lighter';c.fillStyle=col;
  for(let i=0;i<n;i++){const bx=r()*W,by=r(),ph=r()*6,sp=.5+r();const y=y0*H+(((by*(y1-y0)*H)-T*speed*sp)%((y1-y0)*H)+(y1-y0)*H)%((y1-y0)*H);
    const x=bx+Math.sin(T*.6*sp+ph)*18;c.globalAlpha=a*(.3+.7*(.5+.5*Math.sin(T*2*sp+ph)));c.beginPath();c.arc(x,y,size*(.6+r()*.8),0,7);c.fill();}c.restore();}
function fireflies(c,W,H,T,n,seed,box=[0,0,1,1],a=1){const r=rngOf(seed);c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){const cx=(box[0]+r()*(box[2]-box[0]))*W,cy=(box[1]+r()*(box[3]-box[1]))*H,ph=r()*6,sp=.4+r()*.6;
    const x=cx+Math.sin(T*sp+ph)*40,y=cy+Math.cos(T*sp*1.3+ph)*26,al=a*(.4+.6*Math.max(0,Math.sin(T*2.2*sp+ph)));
    const g=c.createRadialGradient(x,y,0,x,y,16);g.addColorStop(0,`rgba(255,240,170,${al})`);g.addColorStop(1,'rgba(255,220,120,0)');c.fillStyle=g;c.fillRect(x-16,y-16,32,32);}c.restore();}
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);}

/** Nesa, a small chibi with a big head, dark hair and a pink dress. (x,y) = feet. */
function nesa(c,x,y,s,T,o={}){
  const f=o.face||1;c.save();c.translate(x,y);c.scale(s*f,s);
  const skin='#f7d3c1',hair='#3e262b',dress='#e79ab6',dressD='#c76f92',rim=o.rim||'rgba(210,200,255,.0)';
  c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,1,24,5,0,0,7);c.fill();
  const walk=o.walk!=null?Math.sin(o.walk)*.4:0;
  const leg=(lx,a)=>{c.save();c.translate(lx,-30);c.rotate(a);c.fillStyle=skin;rr(c,-3.6,0,7.2,24,3.5);c.fill();c.fillStyle='#fff6f2';c.fillRect(-3.6,16,7.2,7);c.fillStyle='#5a2f3f';c.beginPath();c.ellipse(1.5,27,6.5,4,0,0,7);c.fill();c.restore();};
  if(o.kneel){c.fillStyle='#5a2f3f';c.beginPath();c.ellipse(-14,-3,8,4.5,0,0,7);c.fill();c.fillStyle=skin;rr(c,-14,-12,24,9,4.5);c.fill();c.translate(0,14);}
  else if(o.sit){c.fillStyle=skin;rr(c,-2,-34,28,8,4);c.fill();rr(c,-6,-36,28,8,4);c.fill();c.fillStyle='#5a2f3f';c.beginPath();c.ellipse(27,-29,5,6.5,0,0,7);c.ellipse(23,-31,5,6.5,0,0,7);c.fill();}
  else{leg(-7,walk);leg(7,-walk);}
  // back hair
  c.fillStyle=hair;c.beginPath();c.ellipse(0,-84,33,36,0,0,7);c.fill();
  if(!o.back){rr(c,-31,-86,62,38,16);c.fill();}
  // dress
  const dg=c.createLinearGradient(0,-64,0,-26);dg.addColorStop(0,dress);dg.addColorStop(1,dressD);c.fillStyle=dg;
  c.beginPath();c.moveTo(-12,-63);c.quadraticCurveTo(-20,-44,-25,-28);c.quadraticCurveTo(0,-22,25,-28);c.quadraticCurveTo(20,-44,12,-63);c.closePath();c.fill();
  c.strokeStyle='rgba(255,230,240,.55)';c.lineWidth=2;c.beginPath();c.moveTo(-24,-30);c.quadraticCurveTo(0,-24,24,-30);c.stroke();
  if(!o.back){c.fillStyle='#fff8f4';c.beginPath();c.moveTo(-10,-63);c.quadraticCurveTo(-5,-56,0,-60);c.quadraticCurveTo(5,-56,10,-63);c.closePath();c.fill();}
  // arms: angle 0 = hanging, + = forward/up
  const hands={};
  const arm=(side,a)=>{const sx=side*12,sy=-59,L=24,ang=Math.PI/2-side*.2-(a||0);
    const ex=sx+Math.cos(ang)*L,ey=sy+Math.sin(ang)*L;
    c.strokeStyle=skin;c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo((sx+ex)/2+side*2,(sy+ey)/2+2,ex,ey);c.stroke();
    c.fillStyle=skin;c.beginPath();c.arc(ex,ey,4.6,0,7);c.fill();hands[side]={x:ex,y:ey};};
  arm(-1,o.armB||0);
  // head
  const hy=-92+(o.bob?Math.sin(T*2)*1.2:0),lk=o.look||0;
  c.fillStyle=skin;c.beginPath();c.ellipse(0,hy,29,28,0,0,7);c.fill();
  if(o.back){c.fillStyle=hair;c.beginPath();c.ellipse(0,hy-1,31,30,0,0,7);c.fill();c.fillStyle='#f1a7c0';c.beginPath();c.ellipse(-12,hy-24,7,4,-.4,0,7);c.ellipse(-4,hy-27,7,4,.4,0,7);c.fill();}
  else{
    // face
    const ex=6+lk*3,blink=((T+ (o.seed||0))%4.2)<.13;
    c.fillStyle='#2a1719';
    for(const sx of[-1,1]){const X=ex+sx*11-4,Y=hy+4-(o.up?3:0);if(blink){c.fillRect(X-4,Y,8,1.8);}else{c.beginPath();c.ellipse(X,Y,3.8,4.8,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(X+1.3,Y-1.8,1.4,0,7);c.fill();c.fillStyle='#2a1719';}}
    c.fillStyle='rgba(255,143,166,.45)';c.beginPath();c.ellipse(ex-19,hy+12,5.5,3.4,0,0,7);c.ellipse(ex+11,hy+12,5.5,3.4,0,0,7);c.fill();
    c.strokeStyle='#b4586b';c.lineWidth=1.6;c.beginPath();if(o.mouth==='o'){c.arc(ex-4,hy+14,2.2,0,7);}else c.arc(ex-4,hy+11,3.6,.25,Math.PI-.25);c.stroke();
    // bangs and side locks
    c.fillStyle=hair;c.beginPath();c.moveTo(-30,hy+4);c.quadraticCurveTo(-31,hy-30,0,hy-30);c.quadraticCurveTo(31,hy-30,30,hy+4);
    c.quadraticCurveTo(24,hy-12,14,hy-14);c.quadraticCurveTo(8,hy-6,2,hy-14);c.quadraticCurveTo(-8,hy-8,-14,hy-15);c.quadraticCurveTo(-24,hy-12,-30,hy+4);c.fill();
    c.beginPath();c.ellipse(-28,hy+8,6,20,.08,0,7);c.ellipse(28,hy+8,6,20,-.08,0,7);c.fill();
    c.fillStyle='#f1a7c0';c.beginPath();c.ellipse(19,hy-22,7,4,-.5,0,7);c.ellipse(26,hy-17,7,4,.4,0,7);c.fill();c.fillStyle='#e58aaa';c.beginPath();c.arc(22,hy-19.5,2.6,0,7);c.fill();
    c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.ellipse(-10,hy-22,10,3,-.3,0,7);c.fill();
  }
  arm(1,o.armF||0);
  if(o.hold)o.hold(c,hands[1].x,hands[1].y,hands[-1]);
  if(rim){c.strokeStyle=rim;c.lineWidth=2;c.beginPath();c.ellipse(0,hy,30.5,29.5,0,-1.2,.6);c.stroke();}
  c.restore();
}
function lantern(c,x,y,s,T,a=1){c.save();c.translate(x,y);c.scale(s,s);glow(c,0,12,70,'rgba(255,200,120,.55)',a*(.85+.15*Math.sin(T*7)));
  c.strokeStyle='#3a2a2a';c.lineWidth=2;c.beginPath();c.arc(0,-2,6,Math.PI,0);c.stroke();c.fillStyle='#3a2a2a';rr(c,-9,2,18,4,2);c.fill();rr(c,-9,24,18,4,2);c.fill();
  c.fillStyle='rgba(255,220,150,.9)';rr(c,-7,6,14,18,3);c.fill();c.fillStyle='#fff6d8';c.beginPath();c.ellipse(0,16,2.6,4.5+Math.sin(T*9)*.6,0,0,7);c.fill();c.restore();}
function owl(c,x,y,s,T,o={}){c.save();c.translate(x,y);c.scale(s,s);
  const body='#8b7166',belly='#e9d8c6',dark='#5d4640';
  c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,2,34,6,0,0,7);c.fill();
  c.fillStyle=body;c.beginPath();c.ellipse(0,-50,38,50,0,0,7);c.fill();
  c.beginPath();c.moveTo(-30,-86);c.lineTo(-24,-112);c.lineTo(-12,-92);c.fill();c.beginPath();c.moveTo(30,-86);c.lineTo(24,-112);c.lineTo(12,-92);c.fill();
  c.fillStyle=belly;c.beginPath();c.ellipse(0,-34,26,32,0,0,7);c.fill();
  c.strokeStyle='rgba(140,110,95,.6)';c.lineWidth=1.6;for(let r=0;r<4;r++)for(let k=-2;k<=2;k++){if(Math.abs(k)>3-r*.6)continue;c.beginPath();c.arc(k*9+(r%2)*4.5,-46+r*11,4,.2,Math.PI-.2);c.stroke();}
  // wings
  const wv=o.wave?Math.sin(T*6)*.5-.6:0;
  c.fillStyle=dark;c.save();c.translate(-32,-58);c.rotate(.25);c.beginPath();c.ellipse(0,18,11,28,0,0,7);c.fill();c.restore();
  c.save();c.translate(32,-58);c.rotate(-.25+wv);c.beginPath();c.ellipse(0,18,11,28,0,0,7);c.fill();c.restore();
  // face disc, eyes, spectacles
  c.fillStyle='#d6bfa8';c.beginPath();c.ellipse(-14,-74,17,16,0,0,7);c.ellipse(14,-74,17,16,0,0,7);c.fill();
  const blink=(T%3.6)<.14;
  for(const sx of[-1,1]){const X=sx*14,Y=-74;if(blink){c.strokeStyle='#2a1a16';c.lineWidth=2.2;c.beginPath();c.arc(X,Y-2,7,.3,Math.PI-.3);c.stroke();}
    else{c.fillStyle='#ffcf5a';c.beginPath();c.arc(X,Y,9,0,7);c.fill();c.fillStyle='#21140f';c.beginPath();c.arc(X+(o.lookX||0),Y,5,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(X+2,Y-2.5,1.8,0,7);c.fill();}
    c.strokeStyle='#c9a45c';c.lineWidth=2;c.beginPath();c.arc(X,Y,12,0,7);c.stroke();}
  c.strokeStyle='#c9a45c';c.beginPath();c.moveTo(-2,-76);c.lineTo(2,-76);c.stroke();
  c.fillStyle='#e8a04a';c.beginPath();c.moveTo(-4,-66);c.lineTo(4,-66);c.lineTo(0,-58);c.fill();
  c.fillStyle='#e8a04a';for(const sx of[-1,1]){c.beginPath();c.ellipse(sx*11,-1,7,3.5,0,0,7);c.fill();}
  c.restore();}
function seedGlow(c,x,y,s,T,a=1){glow(c,x,y,60*s,'rgba(200,220,255,.75)',a*(.8+.2*Math.sin(T*3)));glow(c,x,y,22*s,'rgba(255,255,255,.95)',a);
  c.save();c.globalAlpha=a;c.fillStyle='#f4f7ff';c.beginPath();c.ellipse(x,y,6*s,8*s,.3,0,7);c.fill();c.restore();}
function sparkles(c,x,y,R,T,n,seed,col='rgba(255,250,230,'){const r=rngOf(seed);c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){const a=r()*6.283,d=R*Math.sqrt(r()),ph=r()*6,tw=Math.max(0,Math.sin(T*3+ph));const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d,s=(2+r()*4)*tw;
    c.fillStyle=col+(.9*tw)+')';c.beginPath();c.moveTo(X,Y-s*2);c.lineTo(X+s*.4,Y);c.lineTo(X,Y+s*2);c.lineTo(X-s*.4,Y);c.closePath();c.fill();c.beginPath();c.moveTo(X-s*2,Y);c.lineTo(X,Y+s*.4);c.lineTo(X+s*2,Y);c.lineTo(X,Y-s*.4);c.fill();}c.restore();}
function water(c,W,H,y,T,mx,{a=1}={}){
  const g=c.createLinearGradient(0,y,0,H);g.addColorStop(0,'#3c2c58');g.addColorStop(.4,'#241a3a');g.addColorStop(1,'#120c20');c.fillStyle=g;c.fillRect(-60,y,W+120,H*1.5-y);
  // moon path
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<46;i++){const k=i/46,yy=y+6+k*k*(H-y)*1.0,w=(18+k*170)*(.6+.4*Math.sin(T*1.7+i*1.3)),x=mx+Math.sin(T*.8+i*2.1)*k*30;
    c.fillStyle=`rgba(255,236,205,${a*(.5-k*.3)*(.6+.4*Math.sin(T*2.4+i))})`;c.fillRect(x-w/2,yy,w,2+k*5);}
  c.restore();
  c.strokeStyle='rgba(200,180,255,.12)';c.lineWidth=1.4;for(let i=0;i<20;i++){const k=(i/20+(T*.02))%1,yy=y+10+k*k*(H-y);c.beginPath();c.moveTo(-20,yy);c.lineTo(W+20,yy+Math.sin(i)*4);c.stroke();}
}
function boat(c,x,y,s,T,rock=1){c.save();c.translate(x,y+Math.sin(T*1.6)*3*rock);c.rotate(Math.sin(T*1.2)*.04*rock);c.scale(s,s);
  c.fillStyle='#f7f2ea';c.beginPath();c.moveTo(-70,-18);c.lineTo(70,-18);c.lineTo(44,8);c.lineTo(-44,8);c.closePath();c.fill();
  c.fillStyle='#ddd3c6';c.beginPath();c.moveTo(-70,-18);c.lineTo(-20,-18);c.lineTo(-44,8);c.closePath();c.fill();c.beginPath();c.moveTo(70,-18);c.lineTo(20,-18);c.lineTo(44,8);c.closePath();c.fill();
  c.fillStyle='#efe7dc';c.beginPath();c.moveTo(-20,-18);c.lineTo(0,-64);c.lineTo(20,-18);c.closePath();c.fill();c.fillStyle='#d8cdbf';c.beginPath();c.moveTo(0,-64);c.lineTo(20,-18);c.lineTo(6,-18);c.closePath();c.fill();
  c.strokeStyle='rgba(120,100,90,.35)';c.lineWidth=1;c.beginPath();c.moveTo(-70,-18);c.lineTo(70,-18);c.stroke();
  c.restore();}
function lighthouse(c,x,y,s,T,{beam=1}={}){c.save();c.translate(x,y);c.scale(s,s);
  if(beam){const a=Math.sin(T*.7)*1.1;c.save();c.translate(0,-232);c.rotate(a);c.globalCompositeOperation='lighter';
    for(const d of[-1,1]){const g=c.createLinearGradient(0,0,d*900,0);g.addColorStop(0,`rgba(255,225,160,${.45*beam})`);g.addColorStop(1,'rgba(255,225,160,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(d*900,-110);c.lineTo(d*900,110);c.closePath();c.fill();}c.restore();}
  c.fillStyle='#efe2d4';c.beginPath();c.moveTo(-42,0);c.lineTo(-28,-200);c.lineTo(28,-200);c.lineTo(42,0);c.closePath();c.fill();
  c.fillStyle='#d98ea3';for(let k=0;k<3;k++){const y0=-24-k*62;const w0=42-(-y0)/200*14,w1=42-(-y0+26)/200*14;c.beginPath();c.moveTo(-w0,y0);c.lineTo(-w1,y0-26);c.lineTo(w1,y0-26);c.lineTo(w0,y0);c.fill();}
  c.fillStyle='rgba(30,20,40,.35)';c.beginPath();c.moveTo(10,0);c.lineTo(18,-200);c.lineTo(28,-200);c.lineTo(42,0);c.fill();
  c.fillStyle='#3a2a36';rr(c,-36,-206,72,10,4);c.fill();
  glow(c,0,-232,90,'rgba(255,220,150,.7)');c.fillStyle='#ffe7a8';rr(c,-22,-252,44,42,6);c.fill();c.strokeStyle='#3a2a36';c.lineWidth=3;c.strokeRect(-22,-252,44,42);c.beginPath();c.moveTo(0,-252);c.lineTo(0,-210);c.stroke();
  c.fillStyle='#3a2a36';c.beginPath();c.moveTo(-28,-252);c.lineTo(0,-282);c.lineTo(28,-252);c.fill();
  c.fillStyle='#ffd27a';rr(c,-7,-90,14,20,7);c.fill();rr(c,-7,-150,14,20,7);c.fill();c.fillStyle='#3a2a36';rr(c,-11,-34,22,34,10);c.fill();
  c.restore();}
function book(c,x,y,s,T,k){c.save();c.translate(x,y);c.scale(s,s);
  glow(c,0,-20,220*k,'rgba(255,225,170,.55)',k);
  c.fillStyle='#6b3a4a';rr(c,-150,-6,300,22,8);c.fill();
  const page=(d)=>{c.save();c.scale(d,1);const g=c.createLinearGradient(0,0,140,0);g.addColorStop(0,'#d9c8a8');g.addColorStop(.15,'#f4e8cf');g.addColorStop(1,'#efe0c2');c.fillStyle=g;
    c.beginPath();c.moveTo(0,4);c.quadraticCurveTo(70,-14,140,-4);c.lineTo(140,-4-90*k);c.quadraticCurveTo(70,-104*k-6,0,4-96*k);c.closePath();c.fill();
    c.strokeStyle='rgba(120,90,60,.25)';c.lineWidth=1.4;for(let i=1;i<6;i++){const yy=-i*15*k;c.beginPath();c.moveTo(16,yy);c.quadraticCurveTo(70,yy-12,128,yy-4);c.stroke();}c.restore();};
  page(1);page(-1);c.restore();}
function foldedMap(c,x,y,s,T,k){c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.06);
  const w=lerp(60,300,easeOut(k)),h=lerp(80,220,easeOut(k*1.2));
  c.fillStyle='#ecd9b1';c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=18;c.fillRect(-w/2,-h/2,w,h);c.shadowBlur=0;
  c.strokeStyle='rgba(120,90,60,.3)';c.lineWidth=1.5;for(let i=1;i<3;i++){c.beginPath();c.moveTo(-w/2+w*i/3,-h/2);c.lineTo(-w/2+w*i/3,h/2);c.stroke();}c.beginPath();c.moveTo(-w/2,0);c.lineTo(w/2,0);c.stroke();
  if(k>.5){const a=clamp((k-.5)*2.5);c.globalAlpha=a;c.fillStyle='rgba(120,50,60,.8)';const N=26;
    for(let i=0;i<N*a;i++){const t=i/N;c.beginPath();c.arc(-w*.4+t*w*.75,Math.sin(t*9)*h*.22+h*.08-t*h*.15,2.6,0,7);c.fill();}
    c.fillStyle='rgba(140,180,210,.6)';c.beginPath();c.ellipse(w*.05,h*.1,w*.12,h*.1,0,0,7);c.fill();
    c.fillStyle='#fff3d0';c.beginPath();c.arc(w*.38,-h*.22,12,0,7);c.fill();glow(c,w*.38,-h*.22,40,'rgba(255,240,190,.7)',a);
    c.strokeStyle='#5b3b2c';c.lineWidth=2;c.beginPath();c.moveTo(-w*.4-8,h*.12);c.lineTo(-w*.4+8,h*.28);c.moveTo(-w*.4+8,h*.12);c.lineTo(-w*.4-8,h*.28);c.stroke();c.globalAlpha=1;}
  c.restore();}
function gate(c,x,y,s,T,open){c.save();c.translate(x,y);c.scale(s,s);
  c.fillStyle='#3a3040';c.fillRect(-420,-150,300,150);c.fillRect(120,-150,300,150);
  c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=2;for(let r=0;r<6;r++)for(let k=0;k<6;k++){c.strokeRect(-420+k*50+(r%2)*25,-150+r*25,50,25);c.strokeRect(120+k*50+(r%2)*25,-150+r*25,50,25);}
  // vines with white blossoms
  c.strokeStyle='#4f6b5a';c.lineWidth=3;for(const sx of[-1,1]){c.beginPath();c.moveTo(sx*130,-150);for(let i=0;i<8;i++)c.quadraticCurveTo(sx*(160+i*30),-150+((i%2)?20:-10),sx*(175+i*30),-150+((i%2)?-5:18));c.stroke();}
  for(let i=0;i<16;i++){const sx=i%2?1:-1,X=sx*(150+((i*37)%260)),Y=-150+((i*23)%40)-10;c.fillStyle='rgba(255,250,255,.9)';c.beginPath();c.arc(X,Y,4,0,7);c.fill();glow(c,X,Y,12,'rgba(220,220,255,.35)');}
  // pillars and arch
  c.fillStyle='#4a3e50';c.fillRect(-128,-210,26,210);c.fillRect(102,-210,26,210);
  c.strokeStyle='#2a2230';c.lineWidth=8;c.beginPath();c.arc(0,-200,115,Math.PI,0);c.stroke();
  // two gate leaves swinging in (scaleX shrinks as they open)
  for(const sx of[-1,1]){c.save();c.translate(sx*102,0);c.scale(-sx*Math.max(.08,1-open*.92),1);c.strokeStyle='#211b26';c.lineWidth=5;
    c.strokeRect(0,-190,102,190);for(let i=1;i<6;i++){c.beginPath();c.moveTo(i*17,-190);c.lineTo(i*17,0);c.stroke();}
    c.beginPath();c.arc(51,-120,22,0,7);c.stroke();c.restore();}
  c.restore();}
function sprout(c,x,y,s,T,g){if(g<=0)return;c.save();c.translate(x,y);c.scale(s,s);
  glow(c,0,-30*g,80*g,'rgba(190,215,255,.55)',g);
  const h=70*g;c.strokeStyle='#8fc0a6';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(6+Math.sin(T)*2,-h*.5,0,-h);c.stroke();
  const leaf=(sx,a)=>{c.save();c.translate(0,-h*.55);c.rotate(sx*(.9+Math.sin(T*1.3)*.05));c.fillStyle='#a8d8be';c.beginPath();c.ellipse(0,-16*a,8*a,17*a,0,0,7);c.fill();c.restore();};
  leaf(-1,clamp(g*1.4));leaf(1,clamp(g*1.4-.2));
  if(g>.75){const b=clamp((g-.75)*4);glow(c,0,-h-8,40,'rgba(220,235,255,.8)',b);c.fillStyle='#eef4ff';c.beginPath();c.ellipse(0,-h-8*b,7*b,12*b,0,0,7);c.fill();}
  c.restore();}
function wateringCan(c,x,y,s,tilt){c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s);c.fillStyle='#9fcfc0';rr(c,-18,-16,36,30,8);c.fill();
  c.strokeStyle='#9fcfc0';c.lineWidth=5;c.beginPath();c.moveTo(16,-6);c.lineTo(40,-22);c.stroke();c.beginPath();c.arc(-2,-18,12,Math.PI,0);c.stroke();c.fillStyle='#c6e9de';c.beginPath();c.ellipse(41,-23,5,3,-.6,0,7);c.fill();c.restore();}
function shelf(c,W,H,off){const y0=H*.22;c.fillStyle='#2b1c2a';c.fillRect(-60+off,y0-40,W*.78,H*.62);
  const r=rngOf(13);const cols=['#7a4b63','#4f5d86','#8a6a48','#5f7a64','#9a5a6a','#6b4f8a','#c9a35a'];
  for(let s=0;s<4;s++){const yy=y0+s*H*.15;c.fillStyle='#3d2834';c.fillRect(-60+off,yy+H*.12,W*.78,12);let x=-40+off;
    while(x<W*.7+off-40){const w=18+r()*22,h=H*.09+r()*H*.03;c.fillStyle=cols[(r()*cols.length)|0];c.fillRect(x,yy+H*.12-h,w,h);c.fillStyle='rgba(255,230,180,.25)';c.fillRect(x+3,yy+H*.12-h*.75,w-6,3);x+=w+2;if(r()<.12)x+=20;}}}
function windowFrame(c,x,y,w,h,T){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();skyFill(c,w,h,'#140f26','#2b2147','#4b3463',1);c.translate(x,y);stars(c,w,h,T,1);moon(c,w*.6,h*.35,46,T);c.restore();
  c.strokeStyle='#4a3444';c.lineWidth=14;c.strokeRect(x,y,w,h);c.lineWidth=8;c.beginPath();c.moveTo(x+w/2,y);c.lineTo(x+w/2,y+h);c.moveTo(x,y+h/2);c.lineTo(x+w,y+h/2);c.stroke();}

// ── the panels: (c, W, H, p 0..1, T seconds, pan) ──
const CH=[
 [ // Ch1: she finds an old map in a book
  (c,W,H,p,T)=>{const o=(p-.5)*40;skyFill(c,W,H,'#1b1220','#2a1b2c','#3a2535',1);windowFrame(c,W*.55-o*.3,H*.12,W*.38,H*.26,T);shelf(c,W,H,-o*.6);
    c.fillStyle='#24172a';c.fillRect(-60,H*.74,W+120,H*.4);lantern(c,W*.82-o,H*.72,1.6,T);motes(c,W,H,T,40,'#ffe6c8',3,{y0:.1,y1:.8,speed:6,size:1.6,a:.7});
    nesa(c,W*.48-o*1.1,H*.76,2.1,T,{face:-1,armF:2.6+Math.sin(T*1.5)*.12,up:1,bob:1});},
  (c,W,H,p,T)=>{const o=(p-.5)*30;c.fillStyle='#1f1524';c.fillRect(-60,-60,W+120,H*1.6);glow(c,W/2,H*.5,W*.7,'rgba(120,70,110,.4)');
    const k=easeOut(clamp((p-.15)*2.2));const fall=easeOut(clamp(p*4));
    c.fillStyle='#2a1c2c';c.fillRect(-60,H*.62,W+120,H);
    book(c,W/2+o*.5,lerp(H*.2,H*.6,fall),2.2,T,k);
    sparkles(c,W/2,H*.5,300,T,26*k,7);motes(c,W,H,T,30,'#fff0d0',8,{y0:.2,y1:.7,speed:10,size:2,a:k});},
  (c,W,H,p,T)=>{const o=(p-.5)*30;c.fillStyle='#1a1220';c.fillRect(-60,-60,W+120,H*1.6);glow(c,W/2,H*.46,W*.8,'rgba(255,210,160,.22)');
    foldedMap(c,W/2+o,H*.46,2.4,T,clamp(p*1.4));sparkles(c,W/2+o,H*.46,330,T,18,9);},
  (c,W,H,p,T)=>{const o=(p-.5)*50;skyFill(c,W,H);stars(c,W,H,T,.7);moon(c,W*.66+o*.3,H*.24,74,T);
    ridge(c,W,H,H*.62,30,'#2c1d38',3,o*.5);c.fillStyle='#2a1b2c';c.fillRect(-60,H*.66,W+120,H);
    c.strokeStyle='#4a3444';c.lineWidth=26;c.strokeRect(W*.1,H*.06,W*.8,H*.62);
    nesa(c,W*.4-o,H*.78,2.4,T,{back:1,armF:1.7,armB:1.6,hold:(cc,x,y)=>{cc.save();cc.translate(x-6,y-12);cc.fillStyle='#ecd9b1';cc.fillRect(-22,-18,40,30);cc.restore();}});
    motes(c,W,H,T,24,'#ffe7c0',11,{y0:.1,y1:.7,speed:5,a:.8});},
  (c,W,H,p,T)=>{const o=(p-.5)*80;skyFill(c,W,H);stars(c,W,H,T,.6);moon(c,W*.78+o*.2,H*.16,48,T);
    ridge(c,W,H,H*.6,70,'#2d1f3d',21,o*.3);ridge(c,W,H,H*.68,40,'#22172e',22,o*.7);
    c.fillStyle='#2a1b2c';c.fillRect(W*.04-o,H*.5,W*.28,H*.24);c.fillStyle='#3a2535';c.beginPath();c.moveTo(W*.0-o,H*.5);c.lineTo(W*.18-o,H*.4);c.lineTo(W*.36-o,H*.5);c.fill();
    c.fillStyle='#ffd8a0';c.fillRect(W*.2-o,H*.6,W*.07,H*.14);glow(c,W*.235-o,H*.66,140,'rgba(255,200,130,.4)');
    const wx=lerp(W*.38,W*.62,p);nesa(c,wx-o*1.2,H*.79,2,T,{face:1,walk:T*6,hold:(cc,x,y)=>lantern(cc,x+2,y+2,.9,T)});
    fireflies(c,W,H,T,10,4,[.1,.4,.9,.75]);}
 ],
 [ // Ch2: across the lake by moonlight in a paper boat
  (c,W,H,p,T)=>{const o=(p-.5)*60;skyFill(c,W,H);stars(c,W,H,T,.55);moon(c,W*.5+o*.2,H*.2,70,T);ridge(c,W,H,H*.5,40,'#2b1e40',31,o*.2);
    water(c,W,H,H*.52,T,W*.5+o*.2);c.fillStyle='#1b1426';c.beginPath();c.moveTo(-60,H);c.lineTo(-60,H*.78);c.quadraticCurveTo(W*.5,H*.72,W+60,H*.86);c.lineTo(W+60,H);c.fill();
    for(let i=0;i<7;i++){c.strokeStyle='#2f2a3a';c.lineWidth=4;const x=W*.08+i*30-o;c.beginPath();c.moveTo(x,H*.84);c.quadraticCurveTo(x+6,H*.74,x+14,H*.7);c.stroke();}
    nesa(c,W*.62-o*1.3,H*.82,2.1,T,{face:-1,up:1,bob:1});},
  (c,W,H,p,T)=>{const o=(p-.5)*30;c.fillStyle='#1d1528';c.fillRect(-60,-60,W+120,H*1.6);glow(c,W/2,H*.45,W*.7,'rgba(160,140,220,.25)');
    const f=clamp(p*1.3);c.save();c.translate(W/2+o,H*.48);
    if(f<.55){const k=f/.55;c.fillStyle='#f7f2ea';c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=20;c.beginPath();c.moveTo(-170*(1-k*.4),-120*(1-k));c.lineTo(170*(1-k*.4),-120*(1-k));c.lineTo(170*(1-k*.2),120*(1-k*.6));c.lineTo(-170*(1-k*.2),120*(1-k*.6));c.closePath();c.fill();c.shadowBlur=0;
      c.strokeStyle='rgba(150,130,120,.4)';c.beginPath();c.moveTo(0,-120*(1-k));c.lineTo(0,120*(1-k*.6));c.stroke();}
    else{const k=easeOut((f-.55)/.45);c.scale(lerp(.6,1.8,k),lerp(.6,1.8,k));boat(c,0,20,1,T,.2);sparkles(c,0,-10,120,T,10*k,3);}
    c.restore();
    nesa(c,W*.2-o*.6,H*.86,1.6,T,{face:1,armF:.9,armB:.9,mouth:'o'});},
  (c,W,H,p,T)=>{const o=(p-.5)*70;skyFill(c,W,H,'#0d0a1c','#20183a','#3f2c5c',.6);stars(c,W,H,T,.5);moon(c,W*.5+o*.1,H*.17,58,T);
    ridge(c,W,H,H*.43,26,'#251a38',41,o*.2);water(c,W,H,H*.45,T,W*.5+o*.1);
    const bx=lerp(W*.3,W*.7,p);boat(c,bx-o*.6,H*.66,1.25,T);nesa(c,bx-o*.6,H*.64,.9,T,{face:1,sit:1});
    fireflies(c,W,H,T,6,7,[.2,.45,.8,.7],.7);},
  (c,W,H,p,T)=>{const o=(p-.5)*50;skyFill(c,W,H,'#0d0a1c','#1d1634','#33244e',.5);stars(c,W,H,T,.45);
    water(c,W,H,H*.3,T,W*.65+o*.2,{a:.7});
    for(let i=0;i<6;i++){const x=W*(.1+i*.17)-o*(.4+i%3*.2),y=H*(.62+(i%3)*.08);c.fillStyle='#3b5b4c';c.beginPath();c.ellipse(x,y,46,13,0,.3,Math.PI*2);c.lineTo(x,y);c.fill();
      if(i%2){c.fillStyle='#f6d6e4';for(let k=0;k<6;k++){c.beginPath();c.ellipse(x+Math.cos(k)*7,y-8+Math.sin(k)*3,6,11,k,0,7);c.fill();}glow(c,x,y-8,40,'rgba(255,200,230,.35)');}}
    boat(c,W*.5-o*.8,H*.5,2.3,T);nesa(c,W*.5-o*.8,H*.47,1.65,T,{face:-1,sit:1,up:1,armF:2.2});
    fireflies(c,W,H,T,18,9,[.05,.2,.95,.7]);},
  (c,W,H,p,T)=>{const o=(p-.5)*60;skyFill(c,W,H);stars(c,W,H,T,.5);moon(c,W*.2+o*.1,H*.14,40,T,{halo:.7});
    ridge(c,W,H,H*.52,60,'#251a36',51,o*.4);lighthouse(c,W*.74-o*.5,H*.5,.85,T);water(c,W,H,H*.53,T,W*.2+o*.1,{a:.6});
    boat(c,W*.36-o*1.2,H*.76,1.6,T);nesa(c,W*.36-o*1.2,H*.735,1.15,T,{face:1,sit:1,armF:2.4,up:1});
    fireflies(c,W,H,T,8,12,[.1,.55,.6,.8]);}
 ],
 [ // Ch3: the lighthouse keeper (an owl) gives her a seed
  (c,W,H,p,T)=>{const o=(p-.5)*60;skyFill(c,W,H);stars(c,W,H,T,.6);moon(c,W*.2,H*.12,36,T,{halo:.6});
    c.fillStyle='#231830';c.beginPath();c.moveTo(-60,H);c.lineTo(-60,H*.62);c.quadraticCurveTo(W*.35-o,H*.5,W*.6-o,H*.58);c.lineTo(W*.75-o,H*.56);c.lineTo(W+60,H*.66);c.lineTo(W+60,H);c.fill();
    lighthouse(c,W*.6-o*.6,H*.575,1.25,T);water(c,W,H,H*.8,T,W*.2,{a:.4});
    const k=p;nesa(c,lerp(W*.15,W*.4,k)-o*1.1,lerp(H*.66,H*.58,k),1.1,T,{face:1,walk:T*6,hold:(cc,x,y)=>lantern(cc,x,y,.8,T)});},
  (c,W,H,p,T)=>{const o=(p-.5)*40;c.fillStyle='#2a1c2c';c.fillRect(-60,-60,W+120,H*1.6);
    glow(c,W*.5,H*.3,W*.9,'rgba(255,210,140,.35)');c.fillStyle='#3a2734';c.fillRect(-60,H*.7,W+120,H);
    c.strokeStyle='#4a3444';c.lineWidth=10;for(let i=0;i<5;i++){c.beginPath();c.moveTo(W*.1+i*W*.2-o*.4,-60);c.lineTo(W*.1+i*W*.2-o*.4,H*.7);c.stroke();}
    lantern(c,W*.7-o,H*.52,1.8,T);owl(c,W*.56-o,H*.71,1.9,T,{lookX:-3});
    nesa(c,W*.22-o*1.3,H*.78,1.9,T,{face:1,up:1,mouth:'o'});motes(c,W,H,T,24,'#ffe3b0',17,{y0:.1,y1:.7,speed:6,a:.7});},
  (c,W,H,p,T)=>{const o=(p-.5)*40;c.fillStyle='#2a1c2c';c.fillRect(-60,-60,W+120,H*1.6);glow(c,W*.55,H*.38,W*.8,'rgba(255,200,140,.3)');
    c.fillStyle='#3a2734';c.fillRect(-60,H*.72,W+120,H);owl(c,W*.55-o*.8,H*.76,3,T,{lookX:-2,wave:p>.4});
    lantern(c,W*.86-o,H*.55,1.6,T);motes(c,W,H,T,20,'#ffe3b0',18,{y0:.15,y1:.75,speed:6,a:.6});},
  (c,W,H,p,T)=>{const o=(p-.5)*24;c.fillStyle='#16101f';c.fillRect(-60,-60,W+120,H*1.6);glow(c,W/2,H*.46,W*.8,'rgba(170,190,255,.25)');
    const k=easeOut(clamp(p*1.6));c.save();c.translate(W/2+o,H*.5);
    c.fillStyle='#f7d3c1';c.beginPath();c.ellipse(0,40,150,70,0,0,7);c.fill();c.beginPath();for(let i=0;i<4;i++){c.ellipse(-110+i*60,-20,24,58,(i-1.5)*.12,0,7);}c.fill();
    c.fillStyle='rgba(220,150,140,.3)';c.beginPath();c.ellipse(0,40,100,36,0,0,7);c.fill();c.restore();
    seedGlow(c,W/2+o,H*.5+lerp(-200,20,k),2.4,T,k);sparkles(c,W/2+o,H*.48,240,T,24*k,23,'rgba(220,235,255,');},
  (c,W,H,p,T)=>{const o=(p-.5)*70;skyFill(c,W,H);stars(c,W,H,T,.6);
    lighthouse(c,W*.78-o*.4,H*.5,.95,T);c.fillStyle='#231830';c.beginPath();c.moveTo(-60,H);c.lineTo(-60,H*.64);c.quadraticCurveTo(W*.4,H*.56,W*.7,H*.52);c.lineTo(W+60,H*.5);c.lineTo(W+60,H);c.fill();
    owl(c,W*.73-o*.4,H*.31,.45,T,{wave:1});
    nesa(c,lerp(W*.48,W*.22,p)-o,H*.76,1.6,T,{face:-1,walk:T*6,hold:(cc,x,y)=>seedGlow(cc,x+4,y-4,.5,T)});
    fireflies(c,W,H,T,10,31,[.05,.5,.6,.8]);}
 ],
 [ // Ch4: she plants it in the garden and waits for the full moon
  (c,W,H,p,T)=>{const o=(p-.5)*50;skyFill(c,W,H);stars(c,W,H,T,.5);moon(c,W*.5+o*.1,H*.16,52,T,{phase:.82});
    c.fillStyle='#1e2230';c.fillRect(-60,H*.66,W+120,H);glow(c,W/2,H*.6,W*.5,'rgba(200,210,255,.2)',ease(p*2));
    gate(c,W/2-o*.6,H*.66,1.05,T,ease(clamp(p*1.5)));
    nesa(c,W*.5-o*1.2,H*.86,1.7,T,{back:1});motes(c,W,H,T,24,'#e8ecff',27,{y0:.3,y1:.8,speed:5,a:.6});},
  (c,W,H,p,T)=>{const o=(p-.5)*40;skyFill(c,W,H,'#120d22','#232040','#2f3350',.6);stars(c,W,H,T,.4);
    c.fillStyle='#1c2130';c.fillRect(-60,H*.6,W+120,H);
    for(let i=0;i<14;i++){const x=(i/14)*W*1.2-W*.1-o*(i%2?.9:.5),y=H*(.6+(i%3)*.03);c.fillStyle=['#e8b8c6','#b9a8e0','#f4f0ff'][i%3];c.globalAlpha=.6;c.beginPath();c.arc(x,y-20,9,0,7);c.fill();c.globalAlpha=1;c.strokeStyle='#3d5246';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-14);c.stroke();}
    c.fillStyle='#3a2a2a';c.beginPath();c.ellipse(W*.55-o,H*.78,90,22,0,0,7);c.fill();
    seedGlow(c,W*.55-o,lerp(H*.7,H*.775,ease(clamp(p*1.5))),1,T,1-ease(clamp((p-.6)*3))*.6);
    nesa(c,W*.34-o*1.2,H*.82,1.9,T,{face:1,kneel:1,armF:1.2+Math.sin(T*3)*.1,armB:1});},
  (c,W,H,p,T)=>{const o=(p-.5)*40;skyFill(c,W,H,'#120d22','#232040','#2f3350',.6);stars(c,W,H,T,.4);moon(c,W*.75,H*.15,40,T,{phase:.88});
    c.fillStyle='#1c2130';c.fillRect(-60,H*.62,W+120,H);c.fillStyle='#3a2a2a';c.beginPath();c.ellipse(W*.56-o,H*.78,90,20,0,0,7);c.fill();
    const g=ease(clamp((p-.3)*1.6))*.55;sprout(c,W*.56-o,H*.77,1.6,T,g);
    if(p<.8){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(200,225,255,.7)';for(let i=0;i<14;i++){const k=((T*1.4+i/14)%1);c.fillRect(W*.47-o+Math.sin(i*3)*14-k*10,H*.6+k*H*.17,2.5,9);}c.restore();}
    nesa(c,W*.3-o*1.2,H*.84,1.9,T,{face:1,armF:1.7,hold:(cc,x,y)=>wateringCan(cc,x+16,y-6,1.1,.5)});},
  (c,W,H,p,T)=>{const o=(p-.5)*30;skyFill(c,W,H,'#0d0a1c','#1d1634','#2c2a4c',.6);stars(c,W,H,T,.6);
    // the moon waxes from a crescent to almost full while it sweeps across the sky
    const k=p;moon(c,lerp(W*.15,W*.82,k),H*.22-Math.sin(k*Math.PI)*H*.08,lerp(40,58,k),T,{phase:lerp(.25,.94,k)});
    c.fillStyle='#1a1f2c';c.fillRect(-60,H*.66,W+120,H);c.fillStyle='#33262c';c.beginPath();c.ellipse(W*.6-o,H*.78,80,18,0,0,7);c.fill();
    sprout(c,W*.6-o,H*.775,1.6,T,lerp(.55,.85,k));nesa(c,W*.32-o*1.2,H*.84,1.8,T,{face:1,sit:1,up:1});
    fireflies(c,W,H,T,10,41,[.1,.5,.9,.8]);},
  (c,W,H,p,T)=>{const o=(p-.5)*24;skyFill(c,W,H,'#0d0a1c','#1d1634','#2c2a4c',.6);stars(c,W,H,T,.6);moon(c,W*.5+o*.2,H*.16,64,T,{phase:.96});
    c.fillStyle='#1a1f2c';c.fillRect(-60,H*.6,W+120,H);
    const bx=W*.5-o,by=H*.72;c.fillStyle='#33262c';c.beginPath();c.ellipse(bx,by+4,120,24,0,0,7);c.fill();
    sprout(c,bx,by,3.2,T,.92+Math.sin(T*1.5)*.02);sparkles(c,bx,by-280,200,T,22,43,'rgba(220,235,255,');
    motes(c,W,H,T,30,'#dfe8ff',44,{y0:.2,y1:.8,speed:8,a:.7});}
 ],
];

export function playChapter(n,{onSound=null,startAt=0}={}){
  css();n=clamp(Math.round(n)||1,1,4);const ch=STORY.chapters[n-1],panels=CH[n-1];
  const root=el('div','st-cine',document.body);
  root.innerHTML=`<canvas class="st-cine-cv"></canvas><div class="st-vig"></div>
    <div class="st-card"><div class="st-card-orn">✦ ☾ ✦</div><div class="st-card-label">${esc(ch.label)}</div><div class="st-card-title">${esc(ch.title)}</div><div class="st-card-story">${esc(STORY.title)}</div></div>
    <div class="st-cap"></div><div class="st-dots">${panels.map(()=>'<i></i>').join('')}</div>
    <button class="st-skip">${esc(STORY.ui.skip)}</button><div class="st-end">${esc(STORY.ui.chapterEnd)}</div>`;
  const cv=root.querySelector('canvas'),c=cv.getContext('2d'),cap=root.querySelector('.st-cap'),card=root.querySelector('.st-card'),dots=[...root.querySelectorAll('.st-dots i')],endEl=root.querySelector('.st-end');
  let W=1000,H=2000,dpr=1,scale=1;
  function resize(){const w=window.innerWidth,h=window.innerHeight;dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    // portrait phones get a narrower virtual stage, so the characters read bigger
    W=clamp(1000*(w/h)/.75,680,1000);
    // the picture is composed above the caption card; the ground simply continues underneath it
    const capTop=w<h?Math.min(h*.8,h-170):h*.86;H=capTop/w*W;scale=w*dpr/W;}
  resize();window.addEventListener('resize',resize);
  requestAnimationFrame(()=>root.classList.add('show'));
  const TITLE=3.4,PD=6.6,FADE=1.2,N=panels.length,T0=TITLE-.2,TOTAL=T0+N*PD+.6;
  let buf=null,bc=null,start=performance.now()-startAt*1000,raf=0,capIdx=-1,ended=false,resolveP;const done=new Promise(r=>resolveP=r);
  fontsReady();
  function finish(){if(ended)return;ended=true;cancelAnimationFrame(raf);root.classList.add('out');window.removeEventListener('resize',resize);setTimeout(()=>{root.remove();resolveP();},700);}
  root.querySelector('.st-skip').addEventListener('click',e=>{e.stopPropagation();finish();});
  function paint(i,p,T){if(i<0||i>=N)return;c.save();
    // slow Ken Burns push on every panel
    const z=1+p*.06;c.setTransform(scale*z,0,0,scale*z,-(z-1)*cv.width/2,-(z-1)*cv.height*.45);
    panels[i](c,W,H,p,T);c.restore();}
  function frame(now){const T=(now-start)/1000;
    c.setTransform(1,0,0,1,0,0);c.fillStyle='#0c0812';c.fillRect(0,0,cv.width,cv.height);
    const rel=T-T0,i=Math.floor(rel/PD),p=clamp((rel-i*PD)/PD);
    if(rel>=0&&i<N){
      paint(i,p,T);
      // crossfade into the next panel: draw it on a second pass with fading alpha
      const into=rel-i*PD-(PD-FADE);
      if(into>0&&i+1<N){const a=ease(into/FADE);if(!buf){buf=document.createElement('canvas');bc=buf.getContext('2d');}
        if(buf.width!==cv.width||buf.height!==cv.height){buf.width=cv.width;buf.height=cv.height;}
        bc.setTransform(1,0,0,1,0,0);bc.clearRect(0,0,buf.width,buf.height);bc.setTransform(scale,0,0,scale,0,0);panels[i+1](bc,W,H,0,T);
        c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=a;c.drawImage(buf,0,0);c.restore();}
      if(i===0&&rel<1.2){c.setTransform(1,0,0,1,0,0);c.fillStyle=`rgba(12,8,18,${1-ease(rel/1.2)})`;c.fillRect(0,0,cv.width,cv.height);}
      if(i!==capIdx){capIdx=i;cap.classList.remove('on');void cap.offsetWidth;cap.classList.add('on');inkWrite(cap,ch.panels[i],{step:70,delay:350});dots.forEach((d,k)=>d.classList.toggle('on',k<=i));onSound&&onSound('page');}
      if(into>FADE*.2&&i+1<N)cap.classList.add('fadeout');else cap.classList.remove('fadeout');
    }
    if(T>.3&&T<TITLE-.6)card.classList.add('on');else card.classList.remove('on');
    if(rel>=N*PD-2.2){endEl.classList.add('on');cap.classList.add('fadeout');}
    if(rel>=N*PD-.4){c.setTransform(1,0,0,1,0,0);c.fillStyle=`rgba(12,8,18,${ease((rel-(N*PD-.4))/1)})`;c.fillRect(0,0,cv.width,cv.height);}
    if(T>=TOTAL+.5){finish();return;}
    raf=requestAnimationFrame(frame);}
  raf=requestAnimationFrame(frame);
  return done;
}

// ═════════════════════════════ day 30: the moon flower blooms ═════════════════════════════
export async function playFinaleBloom({stage,onEnd=null,onSound=null,letter=STORY.finalLetter,sign=STORY.finalSign}={}){
  css();
  const THREE=await import('three');const {buildMoonFlower}=await import('./moonflower.js');const {glowTexture}=await import('./geometry.js');
  const lowPower=!!stage.lowPower;
  const scene=new THREE.Scene();scene.environment=stage.scene.environment;scene.environmentIntensity=.45;
  const bgc=document.createElement('canvas');bgc.width=4;bgc.height=256;{const g=bgc.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#07061a');gr.addColorStop(.5,'#171233');gr.addColorStop(.78,'#2c2047');gr.addColorStop(1,'#3e2a4d');g.fillStyle=gr;g.fillRect(0,0,4,256);}
  const bgTex=new THREE.CanvasTexture(bgc);bgTex.colorSpace=THREE.SRGBColorSpace;scene.background=bgTex;
  scene.fog=new THREE.Fog(0x1d1634,8,30);
  scene.add(new THREE.HemisphereLight(0xa8b8ff,0x1a1022,.75));
  const moonL=new THREE.DirectionalLight(0xd8e2ff,2.2);moonL.position.set(-4,9,-10);scene.add(moonL);
  const pinkL=new THREE.DirectionalLight(0xffc6e0,.7);pinkL.position.set(5,3,6);scene.add(pinkL);
  const disposables=[bgTex];const K=o=>{disposables.push(o);return o;};
  // Ground: a dark meadow with blue-tipped grass.
  const ground=new THREE.Mesh(K(new THREE.CircleGeometry(26,48)),K(new THREE.MeshStandardMaterial({color:0x161a28,roughness:1})));ground.rotation.x=-Math.PI/2;scene.add(ground);
  const blade=K(new THREE.BufferGeometry());blade.setAttribute('position',new THREE.Float32BufferAttribute([-.018,0,0,.018,0,0,0,.3,0],3));blade.computeVertexNormals();
  const GN=lowPower?1400:3200,grass=new THREE.InstancedMesh(blade,K(new THREE.MeshStandardMaterial({color:0x4a6a78,roughness:.8,side:THREE.DoubleSide})),GN);
  {const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3(),E=new THREE.Euler(),C=new THREE.Color();
    for(let i=0;i<GN;i++){const r=.45+Math.sqrt(Math.random())*12,a=Math.random()*Math.PI*2;P.set(Math.cos(a)*r,0,Math.sin(a)*r);Q.setFromEuler(E.set((Math.random()-.5)*.5,Math.random()*Math.PI,(Math.random()-.5)*.5));S.setScalar(.4+Math.random()*.8);M.compose(P,Q,S);grass.setMatrixAt(i,M);grass.setColorAt(i,C.setHSL(.6+Math.random()*.08,.3,.32+Math.random()*.22));}}
  scene.add(grass);
  // Stars and the full moon.
  const SN=lowPower?400:900,sp=new Float32Array(SN*3);for(let i=0;i<SN;i++){const th=Math.random()*Math.PI*2,ph=Math.random()*1.25,R=40;sp[i*3]=Math.cos(th)*Math.sin(ph)*R;sp[i*3+1]=Math.cos(ph)*R*.8+2;sp[i*3+2]=Math.sin(th)*Math.sin(ph)*R;}
  const sg=K(new THREE.BufferGeometry());sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const starTex=K(glowTexture('rgba(255,255,255,1)','rgba(255,255,255,0)'));
  const starsP=new THREE.Points(sg,K(new THREE.PointsMaterial({map:starTex,size:.35,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,color:0xe8ecff})));scene.add(starsP);
  const mc=document.createElement('canvas');mc.width=mc.height=256;{const g=mc.getContext('2d');const gr=g.createRadialGradient(100,100,10,128,128,120);gr.addColorStop(0,'#fffdf6');gr.addColorStop(1,'#efe1c8');g.fillStyle=gr;g.beginPath();g.arc(128,128,120,0,7);g.fill();
    g.fillStyle='rgba(190,170,150,.25)';[[160,100,26],[90,150,20],[120,190,14],[170,170,12],[80,90,10]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,7);g.fill();});}
  const moonTex=K(new THREE.CanvasTexture(mc));moonTex.colorSpace=THREE.SRGBColorSpace;
  const moonS=new THREE.Sprite(K(new THREE.SpriteMaterial({map:moonTex,fog:false,depthWrite:false})));moonS.scale.setScalar(2.3);moonS.position.set(-4.5,8.5,-24);scene.add(moonS);
  const moonG=new THREE.Sprite(K(new THREE.SpriteMaterial({map:K(glowTexture('rgba(255,240,210,.7)','rgba(200,200,255,0)')),fog:false,depthWrite:false,blending:THREE.AdditiveBlending})));moonG.scale.setScalar(11);moonG.position.copy(moonS.position).add(new THREE.Vector3(0,0,-.5));scene.add(moonG);
  // A ring of light on the ground where the flower will rise.
  const ringTex=K(glowTexture('rgba(190,215,255,.9)','rgba(150,180,255,0)'));
  const groundGlow=new THREE.Mesh(K(new THREE.PlaneGeometry(1,1)),K(new THREE.MeshBasicMaterial({map:ringTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})));groundGlow.rotation.x=-Math.PI/2;groundGlow.position.y=.01;scene.add(groundGlow);
  // Fireflies drifting in the meadow.
  const FN=lowPower?40:90,fp=new Float32Array(FN*3),fs=[];for(let i=0;i<FN;i++){const r=1.5+Math.random()*7,a=Math.random()*6.28;fs.push({r,a,y:.2+Math.random()*2,s:.1+Math.random()*.3,p:Math.random()*6});}
  const fg=K(new THREE.BufferGeometry());fg.setAttribute('position',new THREE.BufferAttribute(fp,3));
  const ffMat=K(new THREE.PointsMaterial({map:starTex,size:.13,color:0xfff0b8,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(new THREE.Points(fg,ffMat));
  // Burst of light at the moment of bloom.
  const BN=lowPower?60:140,bp=new Float32Array(BN*3),bv=[];for(let i=0;i<BN;i++){const v=new THREE.Vector3(Math.random()-.5,Math.random()*.8+.1,Math.random()-.5).normalize().multiplyScalar(.6+Math.random()*1.6);bv.push(v);}
  const bg=K(new THREE.BufferGeometry());bg.setAttribute('position',new THREE.BufferAttribute(bp,3));
  const burstMat=K(new THREE.PointsMaterial({map:starTex,size:.09,color:0xdfe8ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  const burst=new THREE.Points(bg,burstMat);scene.add(burst);
  const flash=new THREE.Sprite(K(new THREE.SpriteMaterial({map:ringTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})));scene.add(flash);

  const flower=buildMoonFlower({lowPower,scale:1.25});scene.add(flower);
  const FH=1.55*1.25;flower.position.y=-FH-.6;
  burst.position.set(0,FH,0);flash.position.set(0,FH,0);

  const camera=new THREE.PerspectiveCamera(36,1,.1,120);
  const look=new THREE.Vector3();
  // ── overlay: title, skip, letter ──
  const ui=el('div','st-bloom',document.body);
  ui.innerHTML=`<div class="st-bloom-title"><div>${esc(STORY.ui.bloomTitle)}</div><small>${esc(STORY.ui.bloomSub)}</small></div>
    <button class="st-skip">${esc(STORY.ui.skip)}</button>
    <div class="st-letter"><div class="st-letter-body"></div><div class="st-letter-sign">${esc(sign)}</div><button class="st-keep">${esc(STORY.ui.letterKeep)}</button></div>`;
  const titleEl=ui.querySelector('.st-bloom-title'),letterEl=ui.querySelector('.st-letter'),bodyEl=ui.querySelector('.st-letter-body'),skipBtn=ui.querySelector('.st-skip');
  requestAnimationFrame(()=>ui.classList.add('show'));
  const renderer=stage.renderer,prevExp=renderer.toneMappingExposure;
  let T=0,phase=0,letterShown=false,burstT=-1,ended=false,resolveP;const done=new Promise(r=>resolveP=r);
  const BLOOM_START=4.2,BLOOM_END=12.2,LETTER_AT=14.2;
  function showLetter(){if(letterShown)return;letterShown=true;skipBtn.classList.add('gone');letterEl.classList.add('on');
    bodyEl.innerHTML=letter.split(/\n\s*\n/).map(()=>'<p></p>').join('');
    let delay=500;[...bodyEl.children].forEach((p,i)=>{delay=inkWrite(p,letter.split(/\n\s*\n/)[i].trim(),{step:55,delay});});
    onSound&&onSound('paper');}
  let last=0;
  function update(){
    // real time (the stage clamps dt, which would stretch the bloom on slow phones); long gaps = tab was hidden
    const now=performance.now();let dt=last?(now-last)/1000:0;last=now;if(dt>.25)dt=.05;
    T+=dt;const {w,h}=stage.size;camera.aspect=w/h;
    // Camera: a slow push-in and quarter orbit; the flower sits in the upper half once the letter rises.
    const k=ease(T/16),az=lerp(-.5,.35,k)+Math.sin(T*.15)*.05,dist=lerp(8.5,4.6,k)*(camera.aspect<.7?1.25:1);
    const lk=letterShown?ease((T-LETTER_AT)/2.5):0;
    look.set(0,lerp(1.1,FH*.92,ease(T/10))-lk*.5,0);
    camera.position.set(Math.sin(az)*dist,lerp(.8,3.2,k)+lk*.2,Math.cos(az)*dist);camera.lookAt(look);camera.updateProjectionMatrix();
    renderer.toneMappingExposure=1.08*Math.min(1,T/1.6);
    // Rise from the ground (with a soft overshoot), then bloom.
    const r=clamp((T-1.4)/3.2),ro=r<1?1-Math.pow(1-r,3)+Math.sin(r*Math.PI)*.04:1;
    flower.position.y=lerp(-FH-.6,0,ro);
    groundGlow.material.opacity=Math.min(1,T/1.5)*(.9-.4*ease((T-5)/4));groundGlow.scale.setScalar(1.2+2.6*ease(T/5)+Math.sin(T*2)*.08);
    const b=ease((T-BLOOM_START)/(BLOOM_END-BLOOM_START));flower.setOpen(b);flower.update(T);
    if(phase===0&&T>1.4){phase=1;onSound&&onSound('rise');}
    if(phase===1&&T>BLOOM_START){phase=2;onSound&&onSound('bloom');}
    if(phase===2&&T>BLOOM_END-.6){phase=3;burstT=0;onSound&&onSound('sparkle');}
    if(burstT>=0){burstT+=dt;const a=bg.attributes.position.array;for(let i=0;i<BN;i++){const v=bv[i];const s=burstT;a[i*3]=v.x*s*1.6;a[i*3+1]=v.y*s*1.6-.12*s*s;a[i*3+2]=v.z*s*1.6;}bg.attributes.position.needsUpdate=true;
      burstMat.opacity=Math.max(0,1-burstT/3.2);flash.material.opacity=Math.max(0,.9-burstT*.8);flash.scale.setScalar(1+burstT*7);}
    if(T>BLOOM_END+.4)titleEl.classList.add('on');if(T>LETTER_AT-.6)titleEl.classList.add('up');
    if(T>LETTER_AT)showLetter();
    const fa2=fg.attributes.position.array;for(let i=0;i<FN;i++){const f=fs[i],a=f.a+T*f.s*.3;fa2[i*3]=Math.cos(a)*f.r;fa2[i*3+1]=f.y+Math.sin(T*f.s*3+f.p)*.3;fa2[i*3+2]=Math.sin(a)*f.r;}fg.attributes.position.needsUpdate=true;
    ffMat.opacity=.5+.3*Math.sin(T*2);starsP.rotation.y=T*.004;
  }
  function stop(){if(ended)return;ended=true;ui.classList.add('out');
    setTimeout(()=>{stage.setOverride(null);renderer.toneMappingExposure=prevExp;ui.remove();
      flower.dispose();scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isSprite){o.geometry&&o.geometry.dispose();}});disposables.forEach(d=>d.dispose&&d.dispose());
      onEnd&&onEnd();resolveP();},650);}
  skipBtn.addEventListener('click',()=>{if(T<LETTER_AT){T=Math.max(T,BLOOM_END-.7);}});
  ui.querySelector('.st-keep').addEventListener('click',stop);
  // compile every shader before taking over, so the rise doesn't start with a hitch
  camera.aspect=stage.size.w/stage.size.h;camera.position.set(0,1,8);camera.lookAt(0,1,0);camera.updateProjectionMatrix();
  try{flower.position.y=0;if(renderer.compileAsync)await renderer.compileAsync(scene,camera);}catch{}flower.position.y=-FH-.6;
  renderer.toneMappingExposure=0;last=0;
  stage.setOverride({scene,camera,update});
  return Object.assign(done,{stop});
}
