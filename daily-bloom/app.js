import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const flowers = [
  {id:'peony',fa:'پیونی صورتی',en:'Pink Peony',shape:'peony',petal:'#f18eb4',light:'#ffc0d5',deep:'#cf638f',center:'#f5cf54'},
  {id:'lily',fa:'لیلیوم',en:'Lily',shape:'lily',petal:'#f5e9d8',light:'#fff8eb',deep:'#d8c6b5',center:'#e8a63e'},
  {id:'rose',fa:'رز قرمز',en:'Red Rose',shape:'rose',petal:'#c92148',light:'#f04e69',deep:'#85162f',center:'#f5b24a'},
  {id:'tulip',fa:'لاله',en:'Tulip',shape:'tulip',petal:'#ee6d87',light:'#ff9db1',deep:'#ba3c5a',center:'#e8c15d'},
  {id:'sunflower',fa:'آفتابگردان',en:'Sunflower',shape:'sunflower',petal:'#f5b72d',light:'#ffdb64',deep:'#d88916',center:'#49301f'},
  {id:'orchid',fa:'ارکیده',en:'Orchid',shape:'orchid',petal:'#b77acb',light:'#e5b7ed',deep:'#80539f',center:'#f4d36c'},
  {id:'daisy',fa:'بابونه',en:'Daisy',shape:'daisy',petal:'#fff6e8',light:'#ffffff',deep:'#d9d4ca',center:'#f3c64f'},
  {id:'hydrangea',fa:'هورتانسیا',en:'Hydrangea',shape:'cluster',petal:'#8da7e9',light:'#c4d2ff',deep:'#6179c6',center:'#f3e7d0'},
  {id:'lavender',fa:'اسطوخودوس',en:'Lavender',shape:'spike',petal:'#9c79d0',light:'#c6a9ed',deep:'#7352a8',center:'#d9c6f4'},
  {id:'cherry',fa:'شکوفه گیلاس',en:'Cherry Blossom',shape:'daisy',petal:'#f4b7c8',light:'#ffe0e8',deep:'#d78aa6',center:'#e9bf55'},
  {id:'iris',fa:'زنبق',en:'Iris',shape:'iris',petal:'#6558c8',light:'#a39af4',deep:'#413a91',center:'#f1cf68'},
  {id:'carnation',fa:'میخک',en:'Carnation',shape:'ruffle',petal:'#e979a0',light:'#ffb4cc',deep:'#b94e78',center:'#f7d4a0'},
  {id:'gerbera',fa:'ژربرا',en:'Gerbera',shape:'daisy',petal:'#f07842',light:'#ffb06e',deep:'#c84d31',center:'#54352a'},
  {id:'magnolia',fa:'ماگنولیا',en:'Magnolia',shape:'lily',petal:'#f2dce0',light:'#fff4f3',deep:'#d3aab6',center:'#c78d57'},
  {id:'ranunculus',fa:'آلاله',en:'Ranunculus',shape:'peony',petal:'#f5a45d',light:'#ffd09a',deep:'#d36e49',center:'#e6c45a'},
  {id:'gardenia',fa:'گاردنیا',en:'Gardenia',shape:'rose',petal:'#f5f0e5',light:'#ffffff',deep:'#d9d0c0',center:'#e4c47b'},
  {id:'dahlia',fa:'کوکب',en:'Dahlia',shape:'peony',petal:'#c75a85',light:'#ed91b0',deep:'#8f315d',center:'#edc45c'},
  {id:'poppy',fa:'شقایق',en:'Poppy',shape:'daisy',petal:'#e8463e',light:'#ff7967',deep:'#ae282c',center:'#292329'},
  {id:'freesia',fa:'فریزیا',en:'Freesia',shape:'spike',petal:'#f1d45a',light:'#fff0a0',deep:'#c5a63b',center:'#e8a84b'},
  {id:'anemone',fa:'آنمون',en:'Anemone',shape:'daisy',petal:'#7957ad',light:'#b69be3',deep:'#4a3479',center:'#25202d'},
  {id:'calla',fa:'شیپوری',en:'Calla Lily',shape:'calla',petal:'#f0e8d8',light:'#fff9ed',deep:'#c9bba5',center:'#e6c14e'},
  {id:'gladiolus',fa:'گلایل',en:'Gladiolus',shape:'spike',petal:'#e58ca8',light:'#ffc0d2',deep:'#b65a7c',center:'#e9cf75'},
  {id:'hyacinth',fa:'سنبل',en:'Hyacinth',shape:'cluster',petal:'#9d80d6',light:'#c9b4f1',deep:'#7053a8',center:'#e7d8f3'},
  {id:'sweetpea',fa:'گل نخود شیرین',en:'Sweet Pea',shape:'orchid',petal:'#e99fca',light:'#ffd1e7',deep:'#c16d9f',center:'#e7c56e'},
  {id:'camellia',fa:'کاملیا',en:'Camellia',shape:'rose',petal:'#e34e66',light:'#ff9baa',deep:'#a92e4b',center:'#e9c36c'},
  {id:'zinnia',fa:'زینیا',en:'Zinnia',shape:'daisy',petal:'#e66d9c',light:'#ffb0ca',deep:'#b94777',center:'#eacb58'},
  {id:'forget',fa:'فراموشم مکن',en:'Forget-me-not',shape:'cluster',petal:'#78a9e8',light:'#b7d4ff',deep:'#527dc1',center:'#f1d16b'},
  {id:'chrysanthemum',fa:'داوودی',en:'Chrysanthemum',shape:'ruffle',petal:'#e9b64e',light:'#ffdc80',deep:'#c28c2d',center:'#9d6c28'},
  {id:'bird',fa:'استرلیتزیا',en:'Bird of Paradise',shape:'bird',petal:'#ed8a32',light:'#ffc45c',deep:'#bc4f29',center:'#354e36'},
  {id:'bluebell',fa:'گل زنگوله‌ای',en:'Bluebell',shape:'spike',petal:'#8c91dc',light:'#c1c5ff',deep:'#5a61a8',center:'#e9e3f6'}
];

const messages = [
  'کاش می‌تونستی خودت رو از چشم آدمایی ببینی که واقعاً دوستت دارن. احتمالاً خیلی بیشتر از چیزی که فکر می‌کنی به خودت افتخار می‌کردی.',
  'یه نسخه خیلی قشنگ‌تر از زندگی هنوز منتظرته. عجله نکن، ولی دست از ساختنش هم برندار.',
  'گزارش امروز: یک گل زیبا به دستت رسید. دلیلش؟ چون ظاهراً بعضیا زیادی خاصن و باید روزانه بهشون یادآوری بشه! 😂',
  'بعضی چیزا رو نمی‌شه با کلمه توضیح داد؛ مثل ارزش حضور بعضی آدما. این گل هم یکی از همون توضیح‌های کوچیکه.',
  'امیدوارم زندگی برات پر از گل‌هایی باشه که هیچ‌وقت پژمرده نمی‌شن؛ از اون خوشحالی‌هایی که حتی بعد از گذشت زمان هم قشنگی‌شون باقی می‌مونه.',
  'امیدوارم امروز یه اتفاق کوچیک بیفته که بی‌دلیل لبخند بیاد روی لبت. از اون اتفاقایی که کل روزتو قشنگ‌تر می‌کنه.',
  'لازم نیست هر روز فوق‌العاده باشی. همین که با وجود همه‌چیز ادامه می‌دی، خودش خیلی ارزشمنده.',
  'تو از اون آدمایی هستی که حتی وقتی خودشون حواسشون نیست، می‌تونن حال یه نفر دیگه رو خوب کنن. امیدوارم دنیا هم همین‌قدر باهات مهربون باشه.',
  'یه روزایی فقط باید به خودت افتخار کنی؛ نه به خاطر کاری که کردی، فقط به خاطر آدمی که هستی.',
  'امیدوارم هیچ‌وقت اون قسمت قشنگ و پرانرژی وجودت رو به خاطر سختی‌های زندگی خاموش نکنی.',
  'اگه امروز کسی بهت نگفت چقدر دوست‌داشتنی‌ای، بدون حداقل یه نفر هست که اینو می‌دونه. :)',
  'امیدوارم امروزت به اندازه خودت قشنگ باشه. البته استاندارد بالایی گذاشتی! 😂',
  'این گل رو بهونه کردم که بگم حواسم هست که یه آدم فوق‌العاده توی این دنیا وجود داره. همین.',
  'امیدوارم هیچ‌وقت برای دوست‌داشتنی بودن، خودت رو شبیه چیزی که نیستی نکنی. همون خود واقعی‌ات کافیه.',
  'امیدوارم هیچ‌وقت خودت رو با سرعت زندگی بقیه مقایسه نکنی. مسیر تو مال خودته و قرار نیست شبیه هیچ‌کس دیگه‌ای باشه.',
  'حتی روزایی که خودت رو دوست نداری، باز هم لایق محبت، آرامش و اتفاقای خوبی.',
  'امیدوارم یه روز به عقب نگاه کنی و ببینی چقدر از چیزایی که یه زمانی فقط آرزوشون رو داشتی، واقعی شدن.',
  'نذار ترس از اشتباه کردن جلوی تجربه‌کردن چیزای جدید رو بگیره. زندگی برای امتحان کردن هم هست.',
  'امیدوارم همیشه جرئت انتخاب چیزایی رو داشته باشی که واقعاً خوشحالت می‌کنن، نه فقط چیزایی که ازت انتظار دارن.',
  'یه روزی می‌رسه که بابت همین روزایی که الان داری پشت سر می‌ذاری، به خودت افتخار می‌کنی.',
  'لطفاً امروز به اندازه کافی آب بخور، غذا بخور و به خودت سخت نگیر. این دستور رسمی مدیریت گل‌هاست! 🌷',
  'این گل هیچ انتظاری ازت نداره؛ نه جواب می‌خواد، نه توضیح، نه حتی تشکر. فقط اومده خوشحالت کنه.',
  'اگه امروز روز خوبی نبود، اشکال نداره. فردا دوباره امتحان می‌کنیم. ما که عجله‌ای نداریم!',
  'یه یادآوری کوچیک: تو اجازه داری خوشحال باشی، استراحت کنی، بخندی و گاهی هم کلاً هیچ کاری نکنی!',
  'امیدوارم امروز انقدر اتفاقای خوب برات بیفته که آخر شب ندونی کدومش رو اول تعریف کنی.',
  'امیدوارم همیشه توی زندگیت جایی برای چیزای کوچیک و قشنگ داشته باشی؛ یه آهنگ خوب، یه قهوه دلچسب، یه غروب قشنگ و یه عالمه لبخند.',
  'امیدوارم همیشه آدمایی دور و برت باشن که لازم نباشه پیششون وانمود کنی حالت خوبه.',
  'یه وقتایی به خودت یادآوری کن که تو هم به اندازه تمام آدمایی که دوستشون داری، ارزش توجه و مراقبت داری.',
  'امیدوارم یه روز معمولی، یه اتفاق غیرمنتظره بیفته و تبدیل بشه به یکی از قشنگ‌ترین خاطراتت.',
  'زندگی رو فقط برای رسیدن به مقصد زندگی نکن؛ وسط مسیر هم کلی چیز قشنگ هست که ارزش دیدن دارن.'
];

const STORAGE_KEY = 'daily-bloom-cycle-v1';
const pad = n => String(n).padStart(2,'0');
function dateKey(d=new Date()){ return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function dayNumber(key){ const [y,m,d]=key.split('-').map(Number); return Math.floor(Date.UTC(y,m-1,d)/86400000); }
function seeded(seed){let x=seed|0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffled(arr,rand){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function getToday(){
  const today=dateKey(); let state;
  try{state=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');}catch{}
  if(!state || !state.startDate){state={startDate:today,cycle:0,flowerOrder:[],messageOrder:[]};}
  const elapsed=Math.max(0,dayNumber(today)-dayNumber(state.startDate));
  const cycle=Math.floor(elapsed/30);
  if(cycle!==state.cycle || !state.flowerOrder?.length){
    const rng=seeded(dayNumber(today)+cycle*991);
    const rest=shuffled(flowers.slice(2).map(f=>f.id),rng);
    state.cycle=cycle; state.flowerOrder=['peony','lily',...rest];
    state.messageOrder=shuffled(messages.map((_,i)=>i),seeded(dayNumber(today)+cycle*1777));
    // Day one always opens with the first approved message; the rest are shuffled.
    state.messageOrder=[0,...state.messageOrder.filter(i=>i!==0)];
  }
  localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  const day=(elapsed%30)+1;
  const flower=flowers.find(f=>f.id===state.flowerOrder[day-1])||flowers[0];
  const messageIndex=state.messageOrder[day-1]??(day-1);
  return {day,flower,message:messages[messageIndex],today};
}

const {day,flower,message,today}=getToday();
document.getElementById('day-count').textContent=`DAY ${pad(day)} / 30`;
document.getElementById('flower-number').textContent=pad(day);
document.getElementById('flower-name').textContent=flower.fa;
document.getElementById('date-label').textContent='یه گل برای امروز، یه گل برای نسا';
document.getElementById('letter-day').textContent=pad(day);
document.getElementById('letter-message').textContent=message;

const sceneEl=document.getElementById('scene');
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(31,1,.1,100);camera.position.set(0,3.05,9.3);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;sceneEl.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.065;controls.enablePan=false;controls.minDistance=5.8;controls.maxDistance=13;controls.minPolarAngle=.48;controls.maxPolarAngle=2.15;controls.target.set(0,1.55,0);controls.autoRotate=true;controls.autoRotateSpeed=.65;
// Neutral studio rig: broad ambient fill plus balanced front, side and rim lights.
scene.add(new THREE.AmbientLight(0xffffff,1.35));
scene.add(new THREE.HemisphereLight(0xffffff,0x65705d,1.15));
const key=new THREE.DirectionalLight(0xffffff,2.0);key.position.set(2.5,7,6);key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.camera.left=-4;key.shadow.camera.right=4;key.shadow.camera.top=5;key.shadow.camera.bottom=-2;key.shadow.bias=-0.00015;key.shadow.normalBias=0.02;scene.add(key);
const fill=new THREE.DirectionalLight(0xfff1f5,1.35);fill.position.set(-5,3,4);scene.add(fill);
const sideFill=new THREE.DirectionalLight(0xffffff,1.15);sideFill.position.set(5,3,-1);scene.add(sideFill);
const frontFill=new THREE.DirectionalLight(0xffffff,1.05);frontFill.position.set(0,3,8);scene.add(frontFill);
const rim=new THREE.DirectionalLight(0xffe8f0,1.05);rim.position.set(0,5,-5);scene.add(rim);
const bouquet=new THREE.Group();scene.add(bouquet);
const cubeGeo=new THREE.BoxGeometry(1,1,1);
// InstancedMesh instanceColor supplies per-voxel color; vertexColors must stay off (no vertex color attribute exists on the cube).
const voxelMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:0,vertexColors:false});
const voxels=[];
function addVoxel(x,y,z,s,color,rot=0,elongation=1){const m=new THREE.Matrix4();const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rot,0));m.compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(s*elongation,s,s*.82));voxels.push({m,color:new THREE.Color(color)});}
function addStem(x,z,height){const g=new THREE.CylinderGeometry(.035,.05,height,7);const m=new THREE.MeshStandardMaterial({color:0x426b42,roughness:.85});const stem=new THREE.Mesh(g,m);stem.position.set(x,height/2-.12,z);bouquet.add(stem);}
function petalColor(cfg,layer){return layer%2===0?cfg.petal:cfg.light;}
function makeHead(cx,cy,cz,cfg,scale=1,seed=1){
 const rand=seeded(seed*73+Math.round(cx*100)+Math.round(cz*300));
 const shape=cfg.shape; const petalCount=shape==='lily'||shape==='iris'||shape==='calla'?6:shape==='sunflower'?18:shape==='daisy'?14:shape==='orchid'?7:shape==='spike'?9:shape==='bird'?5:shape==='cluster'?12:shape==='tulip'?7:shape==='ruffle'?18:22;
 const layers=shape==='peony'?4:shape==='rose'?5:shape==='ruffle'?3:shape==='tulip'?3:shape==='cluster'?2:2;
 const size=scale;
 for(let layer=0;layer<layers;layer++){
   const n=shape==='peony'?Math.max(9,petalCount-layer*2):shape==='rose'?Math.max(7,petalCount-layer*3):petalCount;
   const radius=(shape==='lily'||shape==='iris'||shape==='calla'?0.55:shape==='sunflower'||shape==='daisy'?0.58:shape==='spike'?0.32:0.42)*(1-layer*.13)*size;
   for(let i=0;i<n;i++){
     const a=(i/n)*Math.PI*2+layer*.37+(rand()-.5)*.12;
     const r=radius+(rand()-.5)*.07;
     let x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r;
     let y=cy+(shape==='lily'||shape==='iris'?Math.sin(i/n*Math.PI*2)*.08:shape==='tulip'?-.06*layer:shape==='peony'?layer*.045:0)+(rand()-.5)*.06;
     const elongated=(shape==='lily'||shape==='iris'||shape==='calla'||shape==='bird')?1.55:shape==='spike'?.9:1.05;
     const s=(shape==='cluster'?.12:shape==='spike'?.105:shape==='sunflower'?.16:.17)*(1-layer*.12)*size;
     const color=petalColor(cfg,layer+(rand()>.5?1:0));
     addVoxel(x,y,z,s,color,-a,elongated);
     if(shape==='lily'||shape==='iris') addVoxel(x+Math.cos(a)*.11*size,y+.035,z+Math.sin(a)*.11*size,s*.68,cfg.light,-a);
   }
 }
 if(shape==='tulip'){
   for(let i=0;i<7;i++){const a=i/7*Math.PI*2;addVoxel(cx+Math.cos(a)*.22*size,cy+.18*size,cz+Math.sin(a)*.22*size,.19*size,cfg.light,-a);}
 }
 if(shape==='calla'){for(let i=0;i<7;i++){const t=i/6;addVoxel(cx+Math.sin(t*2.4)*.23*size,cy+(t-.3)*.35*size,cz+.08*size,.19*size,i%2?cfg.light:cfg.petal,-.45,.65);}}
 if(shape==='bird'){for(let i=0;i<4;i++){addVoxel(cx+(i-1.5)*.16*size,cy+.32*size,cz-.12*size,.16*size,i%2?cfg.light:cfg.petal,-.55,.55);}addVoxel(cx,cy+.12*size,cz,.2*size,0x3f8a59,0,1.8); }
 if(shape==='cluster'||shape==='spike'){
   const count=shape==='cluster'?25:15;
   for(let i=0;i<count;i++){const a=rand()*Math.PI*2,r=rand()*.28*size;addVoxel(cx+Math.cos(a)*r,cy+(rand()-.5)*.36*size,cz+Math.sin(a)*r,.105*size,i%3?cfg.light:cfg.petal,0);}
 }
 const centerColor=cfg.center;
 const cN=shape==='sunflower'?24:shape==='lily'?3:shape==='spike'?4:shape==='bird'?2:12;
 for(let i=0;i<cN;i++){const a=i/cN*Math.PI*2;const r=shape==='sunflower'?.17:.12;addVoxel(cx+Math.cos(a)*r*size,cy+.07*size,cz+Math.sin(a)*r*size,shape==='sunflower'?.12*size:.105*size,centerColor,0);}
 addVoxel(cx,cy+.1*size,cz,.16*size,centerColor,0);
}
function makeLeaf(x,y,z,angle,size=1){for(let i=0;i<5;i++){const t=i/4;const r=t*.38*size;addVoxel(x+Math.cos(angle)*r,y+t*.12*size,z+Math.sin(angle)*r,.14*size*(1-t*.55),i%2?0x4e8a4c:0x376c3d,-angle);}}
function makeBouquet(cfg){
 // A fuller florist dome: staggered front, middle and rear rows overlap naturally,
 // so the bouquet reads as one generous arrangement rather than isolated flower heads.
 const headPositions=[
   [-1.02,2.56,.20],[-.54,2.91,-.20],[.02,3.02,-.28],[.59,2.91,-.16],[1.04,2.57,.18],
   [-.83,2.28,.56],[-.27,2.47,.62],[.36,2.48,.60],[.84,2.29,.53],
   [-.58,2.72,-.48],[.53,2.72,-.46],[-.02,2.58,.12],[-1.12,2.37,-.12],[1.12,2.38,-.10]
 ];
 headPositions.forEach((p,i)=>{
   const [x,y,z]=p;
   const s=[.78,.88,.82,.88,.78,.76,.82,.82,.76,.72,.72,.84,.68,.68][i];
   addStem(x*.58,z*.55,y-.12);
   makeHead(x,y,z,cfg,s,i+day*19);
 });
 // Small secondary blooms and buds soften the silhouette and close the tiny gaps between heads.
 const budPositions=[[-.78,2.48,.02],[.78,2.49,.02],[-.35,2.22,.73],[.38,2.22,.72],[-.12,2.78,.42],[.16,2.78,.42]];
 budPositions.forEach((p,i)=>makeHead(p[0],p[1],p[2],cfg,.38+(i%2)*.035,i+day*47+31));
 // Layered greenery forms a dense collar directly above the paper opening.
 // The outer leaves angle outward; inner leaves overlap to hide the stems and the dark cavity.
 for(let i=0;i<84;i++){
   const a=i*2.399963;
   const ring=i%4;
   const r=.28+ring*.145+(i%5)*.012;
   const y=1.55+(i%9)*.075;
   makeLeaf(Math.cos(a)*r,y,Math.sin(a)*r,a,.98+(i%4)*.13);
 }
 // A second, tighter layer fills the centre when the bouquet is viewed from above or rotated.
 for(let i=0;i<46;i++){
   const a=i*2.399963+.31;
   const r=.08+(i%4)*.105;
   const y=1.78+(i%7)*.072;
   makeLeaf(Math.cos(a)*r,y,Math.sin(a)*r,a,.78+(i%3)*.12);
 }
 // Broad foliage around the lower silhouette gives the arrangement a lush, florist-finished edge.
 for(let i=0;i<34;i++){
   const a=i*2.399963+.17, r=.68+(i%3)*.10;
   makeLeaf(Math.cos(a)*r,1.82+(i%4)*.10,Math.sin(a)*r,a,1.02+(i%3)*.12);
 }
 // Small overlapping leaf clusters conceal the remaining sightlines into the wrap.
 for(let i=0;i<48;i++){
   const a=i*2.399963, r=.12+(i%5)*.065;
   addVoxel(Math.cos(a)*r,1.78+(i%8)*.065,Math.sin(a)*r,.125+(i%3)*.012,i%4===0?0x679b5c:i%3===0?0x4e874b:0x376f45,-a,1.45);
 }
 // Premium florist wrap: layered matte paper, softly folded edges and a gathered base.
 const wrapGroup=new THREE.Group();bouquet.add(wrapGroup);
 const outerPaper=new THREE.MeshPhysicalMaterial({color:0x59404e,roughness:.91,metalness:0,clearcoat:.06,clearcoatRoughness:.82,side:THREE.DoubleSide});
 const innerPaper=new THREE.MeshStandardMaterial({color:0xa47b8e,roughness:.94,metalness:0,side:THREE.DoubleSide});
 const profile=[new THREE.Vector2(.34,0),new THREE.Vector2(.39,.07),new THREE.Vector2(.57,.30),new THREE.Vector2(.82,.66),new THREE.Vector2(1.08,1.02),new THREE.Vector2(1.25,1.39),new THREE.Vector2(1.28,1.47)];
 const sleeve=new THREE.Mesh(new THREE.LatheGeometry(profile,64),outerPaper);sleeve.position.y=.34;sleeve.castShadow=true;sleeve.receiveShadow=true;wrapGroup.add(sleeve);
 const liningProfile=[new THREE.Vector2(.31,.035),new THREE.Vector2(.37,.13),new THREE.Vector2(.53,.36),new THREE.Vector2(.77,.70),new THREE.Vector2(1.02,1.05),new THREE.Vector2(1.20,1.40)];
 const lining=new THREE.Mesh(new THREE.LatheGeometry(liningProfile,64),innerPaper);lining.position.y=.34;wrapGroup.add(lining);
 // Overlapping front folds give the paper a tailored, hand-wrapped silhouette.
 function paperFlap(angle,width,color,offset=0){
   const verts=[],indices=[],rows=14,cols=8;
   for(let j=0;j<=rows;j++){const t=j/rows,y=.40+t*1.30,r=.43+t*.80;for(let i=0;i<=cols;i++){const u=(i/cols-.5)*width*(.72+.48*t);const a=angle+u;const rr=r+Math.sin(t*Math.PI)*.025+offset;verts.push(Math.sin(a)*rr,y,Math.cos(a)*rr);}}
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
   const mat=new THREE.MeshPhysicalMaterial({color,roughness:.9,metalness:0,clearcoat:.035,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;wrapGroup.add(mesh);
 }
 paperFlap(-.56,.94,0x604454,.018);paperFlap(.02,.88,0x513b4b,.027);paperFlap(.58,.94,0x654958,.018);
 // Fine stitched-looking fold lines, deliberately subtle rather than metallic.
 const seamMat=new THREE.MeshStandardMaterial({color:0x987887,roughness:.9});
 for(const a of [-.98,-.28,.42,1.02]){const pts=[];for(let j=0;j<=12;j++){const t=j/12,r=.45+t*.82;pts.push(new THREE.Vector3(Math.sin(a)*r,.43+t*1.28,Math.cos(a)*r));}const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x987887,transparent:true,opacity:.36}));wrapGroup.add(line);}
 // Soft inner lip and a restrained champagne edge around the opening.
 const rimMat=new THREE.MeshStandardMaterial({color:0xb28c91,roughness:.72,metalness:.08});
 const rimMesh=new THREE.Mesh(new THREE.TorusGeometry(1.265,.022,8,72),rimMat);rimMesh.position.y=1.81;rimMesh.rotation.x=Math.PI/2;wrapGroup.add(rimMesh);
 // Tailored satin ribbon fitted tightly around the gathered neck of the wrapper.
 // A woven procedural texture gives the ribbon a subtle fabric grain without external assets.
 const ribbonCanvas=document.createElement('canvas');ribbonCanvas.width=256;ribbonCanvas.height=256;
 const ribbonCtx=ribbonCanvas.getContext('2d');
 const ribbonGradient=ribbonCtx.createLinearGradient(0,0,256,256);
 ribbonGradient.addColorStop(0,'#d99aab');ribbonGradient.addColorStop(.28,'#b96d85');ribbonGradient.addColorStop(.52,'#edb7c2');ribbonGradient.addColorStop(.76,'#a95773');ribbonGradient.addColorStop(1,'#d28da2');
 ribbonCtx.fillStyle=ribbonGradient;ribbonCtx.fillRect(0,0,256,256);
 ribbonCtx.globalAlpha=.16;ribbonCtx.strokeStyle='#fff0f2';ribbonCtx.lineWidth=1;
 for(let i=-256;i<512;i+=7){ribbonCtx.beginPath();ribbonCtx.moveTo(i,0);ribbonCtx.lineTo(i+256,256);ribbonCtx.stroke();}
 ribbonCtx.globalAlpha=.08;ribbonCtx.strokeStyle='#57283f';
 for(let y=2;y<256;y+=5){ribbonCtx.beginPath();ribbonCtx.moveTo(0,y);ribbonCtx.lineTo(256,y);ribbonCtx.stroke();}
 const ribbonTexture=new THREE.CanvasTexture(ribbonCanvas);ribbonTexture.colorSpace=THREE.SRGBColorSpace;ribbonTexture.wrapS=THREE.RepeatWrapping;ribbonTexture.wrapT=THREE.RepeatWrapping;ribbonTexture.repeat.set(2,1);ribbonTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();
 const bandMat=new THREE.MeshPhysicalMaterial({map:ribbonTexture,color:0xffffff,roughness:.34,metalness:.025,clearcoat:.42,clearcoatRoughness:.28,sheen:.55,sheenColor:new THREE.Color(0xffd9e2),side:THREE.DoubleSide});
 const ribbonGroup=new THREE.Group();wrapGroup.add(ribbonGroup);
 // Radius follows the wrapper's taper, so the band sits on the paper instead of hovering inside it.
 const bandSegments=128,bandRows=8,bandY=.73,bandHeight=.22,bandRadius=.615;
 const bandVerts=[],bandUvs=[],bandIndices=[];
 for(let j=0;j<=bandRows;j++){
   const v=j/bandRows,y=bandY+(v-.5)*bandHeight;
   const radius=bandRadius+(v-.5)*.035;
   for(let i=0;i<=bandSegments;i++){
     const u=i/bandSegments,a=u*Math.PI*2;
     const wave=Math.sin(a*6+.4)*.008+Math.sin(a*13)*.003;
     const r=radius+wave;
     bandVerts.push(Math.sin(a)*r,y,Math.cos(a)*r);
     bandUvs.push(u*3,v);
   }
 }
 for(let j=0;j<bandRows;j++)for(let i=0;i<bandSegments;i++){
   const a=j*(bandSegments+1)+i,b=a+bandSegments+1;
   bandIndices.push(a,a+1,b,b,a+1,b+1);
 }
 const bandGeo=new THREE.BufferGeometry();bandGeo.setAttribute('position',new THREE.Float32BufferAttribute(bandVerts,3));bandGeo.setAttribute('uv',new THREE.Float32BufferAttribute(bandUvs,2));bandGeo.setIndex(bandIndices);bandGeo.computeVertexNormals();
 const bandMesh=new THREE.Mesh(bandGeo,bandMat);bandMesh.castShadow=true;bandMesh.receiveShadow=true;ribbonGroup.add(bandMesh);
 // Fine raised piping makes both edges read as finished satin, not a flat polygon strip.
 const pipingMat=new THREE.MeshStandardMaterial({color:0xf0c3cc,roughness:.48,metalness:.08});
 for(const edgeY of [bandY-bandHeight/2,bandY+bandHeight/2]){
   const pts=[];for(let i=0;i<=128;i++){const a=i/128*Math.PI*2,r=bandRadius+Math.sin(a*6+.4)*.008+.012;pts.push(new THREE.Vector3(Math.sin(a)*r,edgeY,Math.cos(a)*r));}
   const edge=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),192,.009,6,false),pipingMat);ribbonGroup.add(edge);
 }
 // A fully three-dimensional bow, positioned clearly in front of the wrapper.
 // The loops are closed, broad satin bands (not flat strokes), with visible depth,
 // raised piping and a gathered centre knot so the bow cannot disappear into the bouquet.
 const bowGroup=new THREE.Group();bowGroup.position.set(0,.82,.72);wrapGroup.add(bowGroup);
 const edgeMat=new THREE.MeshStandardMaterial({color:0xf4cbd4,roughness:.42,metalness:.04});
 const shadowMat=new THREE.MeshBasicMaterial({color:0x71384f,transparent:true,opacity:.36});
 function makeBowLoop(sideSign){
   const steps=96, across=8, verts=[],uvs=[],indices=[],edgeA=[],edgeB=[],crease=[];
   const cx=sideSign*.325, cy=.065, rx=.315, ry=.185, width=.145;
   for(let i=0;i<=steps;i++){
     const a=i/steps*Math.PI*2;
     const x=cx+Math.cos(a)*rx, y=cy+Math.sin(a)*ry;
     const tx=-Math.sin(a)*rx, ty=Math.cos(a)*ry, len=Math.hypot(tx,ty)||1;
     const nx=-ty/len, ny=tx/len;
     const depth=.16+.075*Math.sin(a*2+sideSign*.45)+.025*Math.cos(a*3);
     edgeA.push(new THREE.Vector3(x+nx*width/2,y+ny*width/2,depth));
     edgeB.push(new THREE.Vector3(x-nx*width/2,y-ny*width/2,depth));
     crease.push(new THREE.Vector3(x,y,depth+.009));
     for(let j=0;j<=across;j++){
       const v=j/across,off=(v-.5)*width;
       const pleat=Math.sin(v*Math.PI*4+a*1.4)*.009;
       verts.push(x+nx*(off+pleat),y+ny*(off+pleat),depth+.012*Math.sin(v*Math.PI));
       uvs.push(v,i/steps*2.5);
     }
   }
   for(let i=0;i<steps;i++)for(let j=0;j<across;j++){
     const a=i*(across+1)+j,b=a+across+1;
     indices.push(a,b,a+1,b,b+1,a+1);
   }
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
   const mesh=new THREE.Mesh(geo,bandMat);mesh.material.side=THREE.DoubleSide;mesh.castShadow=true;mesh.receiveShadow=true;bowGroup.add(mesh);
   for(const pts of [edgeA,edgeB]){const piping=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true,'catmullrom',.35),160,.008,6,true),edgeMat);piping.castShadow=true;bowGroup.add(piping);}
   const fold=new THREE.Line(new THREE.BufferGeometry().setFromPoints(crease),new THREE.LineBasicMaterial({color:0xffe8ed,transparent:true,opacity:.34}));bowGroup.add(fold);
 }
 makeBowLoop(-1);makeBowLoop(1);
 // Broad, softly folded tails drape down over the front face of the wrapping.
 function makeTail(points,width,flip=1){
   const curve=new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)),false,'catmullrom',.42);
   const steps=64,verts=[],uvs=[],indices=[],left=[],right=[];
   for(let i=0;i<=steps;i++){
     const t=i/steps,pt=curve.getPoint(t),tan=curve.getTangent(t).normalize();
     const side=new THREE.Vector3(-tan.y,tan.x,0).normalize();
     const w=width*(.78+.22*Math.sin(Math.PI*t));
     const l=pt.clone().addScaledVector(side,w/2),r=pt.clone().addScaledVector(side,-w/2);
     l.z+=.012*Math.sin(t*Math.PI*3);r.z+=.012*Math.sin(t*Math.PI*3);
     left.push(l.clone());right.push(r.clone());
     verts.push(l.x,l.y,l.z,r.x,r.y,r.z);uvs.push(0,t*2.2,1,t*2.2);
   }
   for(let i=0;i<steps;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
   const mesh=new THREE.Mesh(geo,bandMat);mesh.material.side=THREE.DoubleSide;mesh.castShadow=true;mesh.receiveShadow=true;bowGroup.add(mesh);
   for(const pts of [left,right])bowGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),96,.007,5,false),edgeMat));
 }
 makeTail([[-.055,-.015,.13],[-.17,-.18,.10],[-.25,-.39,.075],[-.30,-.56,.10],[-.22,-.64,.13]],.205);
 makeTail([[.055,-.015,.13],[.17,-.17,.105],[.25,-.36,.075],[.31,-.53,.10],[.24,-.62,.13]],.205);
 // The gathered knot overlaps the inner ends of both loops and the tails.
 const knotMat=new THREE.MeshPhysicalMaterial({color:0xc77b91,roughness:.29,metalness:.025,clearcoat:.68,clearcoatRoughness:.2,sheen:.65,sheenColor:new THREE.Color(0xffd9e2)});
 const bowCenter=new THREE.Mesh(new THREE.SphereGeometry(.125,32,20),knotMat);bowCenter.scale.set(1.12,.88,.72);bowCenter.position.set(0,.055,.285);bowCenter.castShadow=true;bowGroup.add(bowCenter);
 const knotBand=new THREE.Mesh(new THREE.TorusGeometry(.105,.018,10,36),edgeMat);knotBand.scale.set(1,.82,.7);knotBand.position.set(0,.055,.292);bowGroup.add(knotBand);
 const knotHighlight=new THREE.Mesh(new THREE.SphereGeometry(.027,16,10),new THREE.MeshBasicMaterial({color:0xfff0f3,transparent:true,opacity:.72}));knotHighlight.position.set(-.035,.09,.365);bowGroup.add(knotHighlight);
 // No hanging tag on the bouquet: the daily letter is a separate UI element.
 const inst=new THREE.InstancedMesh(cubeGeo,voxelMat,voxels.length);const dummy=new THREE.Object3D();voxels.forEach((v,i)=>{dummy.matrix.copy(v.m);inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,v.color);});inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;inst.castShadow=true;inst.receiveShadow=true;bouquet.add(inst);
}
makeBouquet(flower);
const floor=new THREE.Mesh(new THREE.CircleGeometry(3.2,64),new THREE.MeshStandardMaterial({color:0x17131a,roughness:1,metalness:0,transparent:true,opacity:.55}));floor.rotation.x=-Math.PI/2;floor.position.y=-.08;floor.receiveShadow=true;scene.add(floor);
function resize(){const w=sceneEl.clientWidth,h=sceneEl.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
window.addEventListener('resize',resize);resize();
let last=0;function animate(t){requestAnimationFrame(animate);const dt=Math.min((t-last)/1000,.05);last=t;controls.update(dt);renderer.render(scene,camera);}requestAnimationFrame(animate);

const modal=document.getElementById('letter-modal');function openLetter(){modal.classList.add('open');modal.setAttribute('aria-hidden','false');}function closeLetter(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');}
document.getElementById('letter-button').addEventListener('click',openLetter);document.getElementById('close-letter').addEventListener('click',closeLetter);modal.addEventListener('click',e=>{if(e.target.dataset.close)closeLetter();});window.addEventListener('keydown',e=>{if(e.key==='Escape')closeLetter();});
window.addEventListener('load',()=>setTimeout(()=>document.getElementById('loading').classList.add('done'),450));
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));}
