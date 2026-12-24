// Everything added in v13 is wired here, so app.js stays the core app. Every feature is isolated: if one fails, the rest still works.
// Light parts load with the page; heavy ones (house, sky, book, films…) load when they are opened.
import {registerTile,refreshTiles,maybeShowInstallGuide} from './ui.js';
import {createFx} from './fx.js';
import {recordVisit,createTalk} from './talk.js';
import {createGiver,createTogether} from './character.js';
import {initLink,maybeAskMood,giverSettings} from './link.js';
import {createPhotoWall} from './photowall.js';
import {createGlass,glassModeFor,toolButton} from './glass.js';
import {createPetals} from './petals.js';
import {createSnowGlobe,globeAllowed} from './snowglobe.js';
import {createMusicBox} from './musicbox.js';
import {pluck,gardenSong,audioCtx} from './notes.js';
import {createUnbox,unboxedToday} from './unbox.js';
import {BIRTH} from './texts.js';

// ───────────── editable ─────────────
const CAT_NAME='پشمک';
const T={polaroid:'با هم، روز',film:'فیلمت آماده‌ست 🎬',filmSub:'ذخیره‌ش کن یا برای هر کی خواستی بفرست',filmSave:'ذخیره یا ارسال',noFilm:'این مرورگر فیلم نمی‌گیره',
  poster:'پوستر باغت',posterSub:'برای چاپ، PDF بهتره. توی کامپیوتر اندازه‌ش بزرگ‌تر هم می‌شه.',posterEmpty:'هنوز گلی کامل شکوفا نشده',
  fail:'الان نشد، دوباره امتحان کن',wait:'یه لحظه صبر کن تا این یکی تموم شه',heart:'بچرخون تا یه چیز مخفی توی سایه‌ها پیدا کنی 🤍',message:'بچرخون تا گلبرگ‌ها حرف بزنن 🌸',found:'پیداش کردی!'};

const get=k=>{try{return localStorage.getItem(k);}catch{return null;}};
const set=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const G={garden:'باغ من',keep:'یادگاری‌ها',play:'بازی و جادو',us:'من و تو'};
const K={nesaSeen:'daily-nesa-nesaflower-seen',chapter:'daily-nesa-chapter-seen'};
const safe=(name,fn,fallback=null)=>{try{return fn();}catch(e){console.error('feature '+name,e);return fallback;}};

/** Plants for the garden around the scene (used before the stage exists). */
export async function gardenPlants(flowers,completed){
  const seen=new Set(),out=[];
  for(const c of [...completed].reverse()){const cfg=flowers.find(f=>f.id===c.flowerId);if(!cfg||seen.has(cfg.id))continue;seen.add(cfg.id);out.unshift({cfg,seed:flowers.indexOf(cfg)+1,age:1});if(out.length>=30)break;}
  try{if(get('daily-nesa-drawn')){const m=await import('./drawflower.js');m.listDrawn().slice(-4).forEach((d,i)=>out.push({drawn:d,seed:400+i,age:1}));}}catch(e){console.error(e);}
  try{if(get('daily-nesa-hybrids')){const m=await import('./graft.js');m.listHybrids().slice(-4).forEach((h,i)=>out.push({cfg:m.hybridCfg(h),seed:200+i,age:1}));}}catch(e){console.error(e);}
  try{if(get(K.nesaSeen)){const m=await import('./nesaflower.js');out.push({cfg:m.nesaFlowerCfg(),seed:915,age:1});}}catch(e){console.error(e);}
  return out;
}

/** A small sheet in the app's own style with a title, a line and some buttons. */
export function askSheet({title,text='',actions=[]}){
  const m=document.createElement('div');m.className='modal sheet-modal';m.setAttribute('aria-hidden','true');
  m.innerHTML='<button class="modal-backdrop" aria-label="بستن"></button><article class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div><h2></h2><p class="fx-sheet-p"></p></article>';
  m.querySelector('h2').textContent=title;m.querySelector('p').textContent=text;const art=m.querySelector('article');
  const close=()=>{m.classList.remove('open');m.setAttribute('aria-hidden','true');setTimeout(()=>m.remove(),450);};
  for(const [label,fn] of [...actions,['بستن',null]]){const b=document.createElement('button');b.type='button';b.className='chip-button wide '+(fn?'dark':'');if(!fn)b.style.color='#5b4560';b.textContent=label;
    b.addEventListener('click',()=>{close();fn&&fn();});art.appendChild(b);}
  m.querySelector('.modal-backdrop').addEventListener('click',close);document.body.appendChild(m);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{m.classList.add('open');m.setAttribute('aria-hidden','false');}));
}

export function initFeatures(c){
  const {stage,flowers,flower,day,today,now,event,preview,sound,showToast}=c;
  const F={};let opened=false,immersive=0,weather=null,cake=null;
  const doneIds=()=>[...new Set(c.careStore.completed.map(x=>x.flowerId))];
  const received=()=>[...new Set([...c.cycleCells().filter(x=>x.st!=='locked').map(x=>x.f.id),...doneIds(),flower.id])];
  const care=()=>({water:c.todayCare().water,completed:c.todayCare().completed});
  const toastFail=e=>{console.error(e);showToast(T.fail,'⚠️');};

  // ── always-on parts ──
  const fx=safe('fx',()=>createFx(stage,{onWish:w=>{if(w)sound.chime([1318.5,1568,2093,2637],.04);}}));
  fx&&fx.setSun({mood:c.mood});
  const visit=safe('visit',()=>preview?{daysAway:0,streak:1,visitsToday:1,firstEver:false}:recordVisit(),{daysAway:0,streak:1,visitsToday:1});
  const talk=safe('talk',()=>createTalk(stage));
  const say=(kind,extra={})=>{if(talk&&!immersive&&opened)talk.react(kind,{hour:c.hour,weather,visit,care:care(),event,golden:c.isGolden,...extra});};
  safe('nesa',()=>{stage.nesa.setTodayFlower(flower);stage.nesa.setChaseTarget(()=>stage.critters.getButterflyPos());});
  safe('cat',()=>stage.critters.setCat({name:CAT_NAME,age:Math.min(1,(day-1)/29+(c.cycle?1:0))}));
  const giver=safe('giver',()=>{const g=createGiver(stage.scene,{look:giverSettings().avatar||{}});stage.giver=g;stage.addExtension({name:'giver',update:(dt,t)=>g.update(dt,t)});return g;});
  const together=giver&&safe('together',()=>{const g=createTogether(stage.nesa,giver,{cameraPos:stage.camera.position});stage.addExtension({name:'together',update:(dt,t)=>g.update(dt,t)});return g;});
  // In portrait the string hangs behind Nesa's stool side, above her head height, where the wrap does not hide it.
  const wall=safe('photowall',()=>createPhotoWall(stage));
  const glass=safe('glass',()=>createGlass(stage));
  const globe=safe('globe',()=>createSnowGlobe(stage));
  const petals=safe('petals',()=>createPetals(stage,{cfg:flower,suppressShake:()=>!!(globe&&globe.on)||immersive>0}));
  const music=safe('music',()=>createMusicBox(stage,{cfg:flower,getIds:()=>[...new Set([...doneIds(),flower.id])]}));
  const props=()=>[music,globe,cake].filter(Boolean);
  const putAway=except=>props().forEach(p=>{if(p!==except&&p.on)p.hide();});
  const toggleProp=p=>{if(!p||immersive)return;audioCtx();if(fx&&fx.inWorld)return;const on=p.on;putAway(p);if(on)p.hide();else{if(p!==globe)stage.orbitTo(-.25,1.2);p.show();}};
  let globeBtn=null;
  safe('rail',()=>{toolButton(stage,{icon:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fbe3ef" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg>',label:'جعبه موسیقی',order:4,onClick:()=>toggleProp(music)});
    globeBtn=toolButton(stage,{icon:'🔮',label:'گوی برفی',order:3,onClick:()=>toggleProp(globe)});globeBtn.show(globeAllowed({date:now}));});

  // Nesa's eyes follow the finger.
  safe('gaze',()=>{const cv=stage.renderer.domElement;let off=0;
    cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();clearTimeout(off);stage.nesa.gaze((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);if(e.pointerType!=='mouse')off=setTimeout(()=>stage.nesa.gaze(null),1500);});
    cv.addEventListener('pointerleave',()=>{clearTimeout(off);off=setTimeout(()=>stage.nesa.gaze(null),600);});});

  // ── full-screen parts: one at a time, props put away, Nesa quiet ──
  async function dive(fn){
    if(immersive){showToast(T.wait,'✨');return;}
    if(stage.pourPhase==='pour'||document.body.classList.contains('pouring'))return;
    immersive++;document.body.classList.add('immersive');talk&&talk.mute(true);putAway(null);stage.exitMacro();
    try{if(hands&&hands.active)hands.stop();if(fx&&fx.inWorld)await fx.zoomIn();await fn();}
    catch(e){toastFail(e);}
    finally{immersive--;document.body.classList.remove('immersive');talk&&talk.mute(false);refreshTiles();}
  }
  /** Wraps open(opts with onClose) APIs into a promise. */
  const until=open=>new Promise((res,rej)=>{try{const r=open(res);if(r&&r.catch)r.catch(rej);}catch(e){rej(e);}});

  /** Same, on the whole screen: the app's bars slide away and the canvas fills the phone. */
  const diveFull=fn=>dive(async()=>{const fit=on=>{document.body.classList.toggle('finale-on',on);window.dispatchEvent(new Event('resize'));};
    fit(true);await new Promise(r=>setTimeout(r,60));try{await fn();}finally{fit(false);}});

  /** For sheets without a close callback: resolves when the sheet has left the page. */
  const gone=async sel=>{await wait(700);while(document.querySelector(sel))await wait(250);};

  let hands=null,illus=null,lanterns=null;
  const lamps=async()=>lanterns||(lanterns=(await import('./lanterns.js')).createLanterns(stage));
  F.showNesaFlower=()=>dive(async()=>{const m=await import('./nesaflower.js');await until(done=>m.revealNesaFlower({onClose:done}));
    if(!preview&&!get(K.nesaSeen)){set(K.nesaSeen,today);stage.garden&&stage.garden.add({cfg:m.nesaFlowerCfg(),seed:915,age:1},{animate:true});}});
  F.moonFlower=()=>diveFull(async()=>{const m=await import('./story.js');
    await m.playFinaleBloom({stage,onSound:n=>n==='sparkle'?sound.chime([784,987.8,1318.5,1568]):n==='paper'?sound.paper():sound.wind(4)});});
  F.map=()=>dive(async()=>{const m=await import('./story.js');await m.openMap({day,bloomedDays:c.cycleCells().filter(x=>x.st==='bloomed').map(x=>x.n),onSound:n=>n==='paper'?sound.paper():sound.chime([1046.5],.03)});});
  F.chapter=n=>dive(async()=>{const m=await import('./story.js');await m.playChapter(n,{onSound:()=>sound.paper()});});
  F.house=()=>diveFull(async()=>{const m=await import('./house.js');await until(done=>m.openHouse(stage,{completed:doneIds(),look:c.look(),flower,onClose:done}));});
  F.birthSky=()=>dive(async()=>{const m=await import('./birthsky.js');await until(done=>m.openBirthSky(stage,{birth:BIRTH,onClose:done}));});
  F.book=()=>diveFull(async()=>{const [m,mem]=await Promise.all([import('./popupbook.js'),import('./memories.js')]);
    const entries=c.cycleCells().map(x=>({cfg:x.f,dayNumber:x.n,dateKey:x.date,bloomed:x.st==='bloomed',locked:x.st==='locked'}));
    await until(done=>m.openPopupBook(stage,{entries,day,startDay:day,photoFor:mem.photoFor,journalFor:mem.journalFor,onClose:done}));});
  F.inner=()=>diveFull(async()=>{const m=await import('./innerworld.js');const sys=stage.bouquet.system,h=sys.heads[sys.flowers[0]];stage.bouquet.flowers.updateWorldMatrix(true,false);
    const worldPos=h.position.clone().applyMatrix4(stage.bouquet.flowers.matrixWorld);await until(done=>m.enterFlower(stage,{cfg:flower,worldPos,onClose:done}));});
  F.room=()=>diveFull(async()=>{const m=await import('./secretroom.js');await m.openSecretRoom(stage,{flower});});
  F.season=n=>dive(async()=>{const m=await import('./season.js');await m.seasonIntro(n);});
  F.studio=()=>dive(async()=>{const m=await import('./studio.js');const THREE=await import('three');
    stage.setOverride({update(){},scene:new THREE.Scene(),camera:stage.camera});       // rest the big scene while the studio draws
    try{await until(done=>m.openStudio({flowerIds:received(),main:flower.id,toast:showToast,onClose:done}));}finally{stage.setOverride(null);}});
  F.graft=()=>dive(async()=>{const m=await import('./graft.js');await until(done=>m.openGraft({unlocked:received(),onClose:done,
    onSave:h=>{stage.garden&&stage.garden.add({cfg:m.hybridCfg(h),seed:200+m.listHybrids().length,age:1},{animate:true});}}));});
  F.draw=()=>dive(async()=>{const m=await import('./drawflower.js');await until(done=>m.openDrawFlower({onClose:done,onSave:d=>stage.garden&&stage.garden.add({drawn:d,seed:400+m.listDrawn().length,age:1},{animate:true})}));});
  F.color=()=>dive(async()=>{const m=await import('./colorcam.js');const re=x=>m.recolorBouquet(stage.bouquet,flower,x);await until(done=>m.openColorCam({cfg:flower,onPreview:re,onPick:re,onClose:done}));});
  F.capsule=()=>dive(async()=>{const m=await import('./capsule.js');m.openCapsule({day,today});await gone('.cp-modal');});
  F.notebook=()=>dive(async()=>{const m=await import('./memories.js');m.openMemorySheet({dateKey:today,flowerCfg:flower,dayNumber:day,stage});await gone('.mm-modal');});
  F.memory=(dateKey,cfg,n)=>import('./memories.js').then(m=>m.openMemorySheet({dateKey,flowerCfg:cfg,dayNumber:n,stage})).catch(toastFail);
  F.wishes=()=>import('./wishes.js').then(m=>m.showWishes()).catch(toastFail);
  F.world=()=>{if(!fx||immersive)return;if(fx.inWorld)fx.zoomIn();else{putAway(null);stage.exitMacro();fx.zoomOut();}};
  F.selfie=async()=>{if(!wall||immersive||stage.nesa.busy)return;try{await stage.nesa.polaroid();if(immersive)return;await wall.addPhoto(stage.snapshot(),{caption:`${T.polaroid} ${Number(day).toLocaleString('fa-IR')}`});}catch(e){toastFail(e);}};
  F.song=()=>{audioCtx();safe('song',()=>gardenSong([...new Set([...doneIds(),flower.id])]).play());};
  F.illusion=async()=>{try{const m=await import('./illusions.js');illus=illus||m.createIllusions(stage,{onFound:()=>{sound.chime([1046.5,1318.5,1568,2093],.05);showToast(T.found,'🤍');setTimeout(()=>illus.stop(),7000);}});
    const kind=illus.found.heart&&illus.active!=='message'?'message':'heart';putAway(null);await illus.start(kind);showToast(T[kind],'🫧',5200);}catch(e){toastFail(e);}};
  F.hands=async()=>{try{const m=await import('./hands.js');hands=hands||m.createHands(stage,{petals,getBloom:()=>c.bloomNow()});if(hands.active){hands.stop();return;}putAway(null);await hands.start();}catch(e){toastFail(e);}};
  F.cake=async()=>{try{if(!cake){const m=await import('./cake.js');cake=m.createCake(stage,{age:m.ageOn(event==='birthday'&&today.slice(5)!==BIRTH.date.slice(5)?new Date(now.getFullYear(),+BIRTH.date.slice(5,7)-1,+BIRTH.date.slice(8)):now,BIRTH.date)});}toggleProp(cake);}catch(e){toastFail(e);}};
  F.lanterns=async(d={mine:'یه آرزوی قشنگ',theirs:'همیشه بخندی'})=>{try{(await lamps()).lanternsMeet(d);sound.chime([523.3,659.3,784,1046.5],.05);}catch(e){toastFail(e);}};

  // ── films and poster ──
  const filmReady=(blob,name,m)=>askSheet({title:T.film,text:T.filmSub,actions:[[T.filmSave,()=>m.shareVideo(blob,name).catch(toastFail)]]});  // sharing needs a fresh tap on iPhone
  F.film=()=>dive(async()=>{const m=await import('./record.js');if(!m.canRecord()){showToast(T.noFilm,'⚠️');return;}
    const blob=await m.recordBloom(stage,{seconds:8,day,restoreBloom:c.bloomNow()});if(blob)filmReady(blob,`daily-nesa-day-${day}`,m);});
  F.finaleFilm=()=>dive(async()=>{const m=await import('./record.js');if(!m.canRecord()){showToast(T.noFilm,'⚠️');return;}
    const blob=await m.recordFinale(stage,()=>c.playFinale(),{caption:()=>document.getElementById('finale-name').textContent});c.stopFinale();if(blob)filmReady(blob,'daily-nesa-30-days',m);});
  F.poster=()=>{const entries=c.cycleCells().filter(x=>x.st==='bloomed').map(x=>({cfg:x.f,dayNumber:x.n,dateKey:x.date}));
    if(!entries.length){showToast(T.posterEmpty,'🌱');return;}
    dive(async()=>{const m=await import('./poster.js');const canvas=await m.makePoster(stage,{entries});
      const save=format=>()=>m.downloadPoster(canvas,{format}).catch(toastFail);askSheet({title:T.poster,text:T.posterSub,actions:[['عکس (PNG)',save('png')],['برای چاپ (PDF)',save('pdf')]]});});};

  // ── the giver: hearts, cranes, watering, presence ──
  F.link=safe('link',()=>initLink({stage,today,flowers,toast:showToast,
    isBusy:()=>!opened||immersive>0||document.body.classList.contains('pouring')||(cake&&cake.on)||(fx&&fx.inWorld),
    onShowFlower:id=>{location.href='/?flower='+encodeURIComponent(id);},
    onGiverWater:()=>{if(giver)giver.visit({water:true,cameraPos:stage.camera.position,nesaPos:stage.nesa.root&&stage.nesa.root.position,onWave:()=>stage.nesa.wave&&stage.nesa.wave(),onPour:()=>stage.bouquet.splash()});},
    onHeart:()=>stage.critters.spawn('butterfly'),onPing:()=>{},
    onSettings:s=>{if(giver&&s.avatar)giver.setLook(s.avatar);refreshTiles();},
    onMood:m=>say('mood',{mood:m}),onTogether:on=>{if(!together)return;together.set(on);if(on&&opened&&!immersive)stage.orbitTo(-.2,2);},onLanternsMeet:d=>F.lanterns(d)}));

  // ── unboxing: the box is already in place under the welcome card ──
  let unbox=null;
  if(c.showBox)unbox=safe('unbox',()=>{const u=createUnbox(stage,{cfg:flower,dateKey:today,onSound:n=>n==='pop'?sound.pop():n==='sparkle'?sound.chime([1318.5,1568,2093],.04):sound.paper()});u.prepare();return u;});
  F.hasBox=()=>!!unbox;

  /** Runs once, after the welcome card (or right away if it was already seen today). One camera move at a time. */
  F.open=async({fresh=false,cinematic=false}={})=>{
    if(F.open.done)return;F.open.done=true;
    try{
      if(unbox){await unbox.start();unbox=null;stage.setBloom(c.bloomNow());if(fx)await fx.morningDolly();}
      else if(fresh){stage.reveal({cinematic});await wait(cinematic?6700:3600);}
    }catch(e){console.error(e);stage.renderer.domElement.style.opacity='1';stage.controls.enabled=true;}
    opened=true;
    if(c.secondSeason&&!preview){try{const m=await import('./season.js');if(m.shouldShowSeasonIntro(c.cycle)){m.markSeasonIntroSeen(c.cycle);await m.seasonIntro(c.cycle+1);}}catch(e){console.error(e);}}
    if(visit.daysAway>=2&&stage.nesa.welcome)safe('welcome',()=>stage.nesa.welcome());
    setTimeout(()=>say('open'),visit.daysAway>=2?1600:700);
    if(event==='birthday'){setTimeout(F.cake,5200);return;}
    if(!preview)setTimeout(()=>{if(immersive||document.querySelector('.modal.open'))return;if(!maybeAskMood())maybeShowInstallGuide();},9000);
  };

  // ── hooks called by app.js ──
  F.onWeather=w=>{weather=w;fx&&fx.setSun({cloud:w.cloud,rain:w.rain,snow:w.snow});glass&&glass.setMode(glassModeFor({tempC:w.temp,rain:w.rain,hour:c.hour}));globeBtn&&globeBtn.show(globeAllowed({date:now,snow:w.snow}));};
  F.onFlower=fl=>safe('pluck',()=>pluck(flower.id,{head:fl.head}));
  F.onNesa=()=>say('tap');
  F.onWatered=final=>{say(final?'bloomed':'watered');if(final&&!preview)safe('grow',()=>stage.garden.add({cfg:flower,seed:flowers.indexOf(flower)+1,age:.4},{animate:true}));refreshTiles();};
  let bubble=null,bubbleT=0;
  F.onCat=()=>safe('catname',()=>{if(!bubble){bubble=document.createElement('div');bubble.className='cat-name';document.body.appendChild(bubble);}
    const p=stage.critters.catHeadPosition().clone().project(stage.camera),r=stage.renderer.domElement.getBoundingClientRect();bubble.textContent=stage.critters.catName+' 🐾';
    bubble.style.left=r.left+(p.x+1)/2*r.width+'px';bubble.style.top=r.top+(1-p.y)/2*r.height+'px';bubble.classList.add('on');clearTimeout(bubbleT);bubbleT=setTimeout(()=>bubble.classList.remove('on'),1900);});
  /** After the reward card of the day's full bloom: a story chapter, or on day 30 the whole ending, one after another. */
  F.afterReward=async()=>{
    if(preview)return;
    const m=await import('./story.js').catch(()=>null);if(!m)return;const st=m.storyState(day);
    if(st.chapterToday&&get(K.chapter)!==today){set(K.chapter,today);await F.chapter(st.chapterToday);}
    if(day===30){await F.moonFlower();await wait(500);await F.showNesaFlower();await wait(500);c.playFinale();F.afterFinale=()=>setTimeout(F.wishes,700);}
  };
  F.afterFinale=null;

  // ── the secret door ──
  let door=null;
  F.syncDoor=()=>{const all=c.allFound();if(door){door.setAllFound(all);return;}if(!all)return;
    import('./secretroom.js').then(m=>{door=m.createSecretDoor(stage,{allFound:true,autoOpen:false});stage.on('secretdoor',F.room);}).catch(e=>console.error(e));};
  F.syncDoor();
  safe('tint',()=>{if(get('daily-nesa-tint'))import('./colorcam.js').then(m=>{const t=m.loadTint(today);if(t&&t.flowerId===flower.id)m.recolorBouquet(stage.bouquet,flower,t.color);});});

  // ── the menu ──
  const tile=(id,group,icon,label,onClick,extra={})=>registerTile({id,group,icon,label,onClick,...extra});
  tile('map',G.garden,'🗺️','نقشه‌ی گل ماه',F.map);tile('studio',G.garden,'💐','دسته‌گل خودم',F.studio);tile('graft',G.garden,'🌿','پیوند گل‌ها',F.graft);
  tile('draw',G.garden,'✏️','یه گل بکش',F.draw);tile('nesaflower',G.garden,'🌙','گل نسا',F.showNesaFlower,{visible:()=>!!get(K.nesaSeen)});
  tile('notebook',G.keep,'📝','دفترچه‌ی امروز',F.notebook);tile('capsule',G.keep,'⏳','کپسول زمان',F.capsule);tile('book',G.keep,'📚','کتاب سه‌بعدی',F.book);
  tile('film',G.keep,'🎬','فیلم شکوفه',F.film);tile('poster',G.keep,'🖼️','پوستر باغ',F.poster);tile('selfie',G.keep,'🤳','عکس با نسا کوچولو',F.selfie);tile('wishes',G.keep,'🌠','آرزوهام',F.wishes);
  tile('house',G.play,'🏠','خونه‌ی نسا',F.house);tile('inner',G.play,'🌸','سفر به داخل گل',F.inner);tile('world',G.play,'🪟','دور و بر میز',F.world);
  tile('hands',G.play,'🖐️','جادوی دست',F.hands);tile('color',G.play,'🎨','رنگ از دنیای واقعی',F.color);tile('illusion',G.play,'🫧','راز سایه‌ها',F.illusion);tile('song',G.play,'🎵','آهنگ باغم',F.song);
  tile('birthsky',G.us,'✨','آسمون شب تولدت',F.birthSky);

  // ── admin panel: every feature can be opened directly ──
  F.adminButtons=[['x:map','نقشه‌ی گل ماه'],...[1,2,3,4].map(n=>['x:chapter:'+n,`داستان، فصل ${n.toLocaleString('fa-IR')}`]),['x:moonFlower','شکفتن گل ماه (روز ۳۰)'],['x:showNesaFlower','گل نسا'],['x:birthSky','آسمون شب تولد'],
    ['x:cake','کیک تولد'],['x:house','خونه‌ی نسا'],['x:book','کتاب سه‌بعدی'],['x:inner','داخل گل'],['x:room','اتاق مخفی'],['x:season:2','فصل جدید'],['x:studio','استودیوی دسته‌گل'],['x:graft','پیوند گل‌ها'],['x:draw','کشیدن گل'],
    ['x:color','رنگ با دوربین'],['x:hands','کنترل با دست'],['x:illusion','راز سایه‌ها'],['x:lanterns','فانوس‌ها'],['x:world','اتاق دور میز'],['x:film','فیلم شکوفه'],['x:finaleFilm','فیلم پایان ۳۰ روز (ویدیو)'],['x:poster','پوستر'],
    ['x:selfie','عکس با نسا کوچولو'],['x:capsule','کپسول زمان'],['x:notebook','دفترچه'],['x:wishes','آرزوها'],['x:shootingStar','شهاب (شب)'],['x:giverVisit','آب دادن تو'],['x:togetherOn','دست تو دست (۲۰ ثانیه)'],['x:fog','بخار روی شیشه'],['x:rainGlass','بارون روی شیشه'],['x:unbox','باز کردن جعبه']];
  F.shootingStar=()=>fx&&fx.shootingStar(true);
  F.giverVisit=()=>giver&&giver.visit({water:true,cameraPos:stage.camera.position,onWave:()=>stage.nesa.wave&&stage.nesa.wave(),onPour:()=>stage.bouquet.splash()});
  F.togetherOn=()=>{if(!together)return;stage.orbitTo(-.2,2);together.force(true);setTimeout(()=>together.force(false),20000);};
  F.fog=()=>glass&&glass.setMode('fog');F.rainGlass=()=>glass&&glass.setMode('rain');
  F.unbox=()=>dive(async()=>{const seen=get('daily-nesa-unboxed');const u=createUnbox(stage,{cfg:flower,dateKey:today,onSound:()=>sound.pop()});u.prepare();await u.start();if(preview&&seen==null)localStorage.removeItem('daily-nesa-unboxed');});
  F.run=a=>{const [,name,arg]=a.split(':');const fn=F[name];if(typeof fn==='function')arg?fn(Number(arg)):fn();};
  Object.assign(F,{fx,talk,giver,together,wall,glass,globe,petals,music});
  Object.defineProperties(F,{cake2:{get:()=>cake},immersive:{get:()=>immersive},opened:{get:()=>opened}});
  return F;
}
