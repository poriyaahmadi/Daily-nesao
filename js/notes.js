// Flower notes: every one of the 30 flowers owns one note of a C-major-pentatonic tune.
// Played in the canonical flower order (js/data.js) the 30 notes form one sweet little song,
// so the garden "sings" more of it as Nesa collects flowers (gardenSong).
// One shared AudioContext for every v13 module: import {audioCtx} from './notes.js'.
import {flowers} from './data.js';

// ── shared audio ─────────────────────────────────────────────────────────────
let ctx=null,bus=null;
/** The shared AudioContext (created lazily, resumed if suspended). Call it from a user gesture the first time. */
export function audioCtx(){
  if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return ctx;
}
// iOS: resume on the first gesture after the context was created outside one.
['pointerdown','touchend','keydown'].forEach(k=>window.addEventListener(k,()=>{if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});},{passive:true,capture:true}));

/** The app's sound switch (app.js stores 'off' in daily-nesa-sound). */
export function soundOn(){try{return localStorage.getItem('daily-nesa-sound')!=='off';}catch{return true;}}

/** Output bus: dry + a soft generated plate reverb. Returns {ctx,dry,wet,out}. */
export function audioBus(){
  const c=audioCtx();if(!c)return null;
  if(bus&&bus.ctx===c)return bus;
  const out=c.createGain();out.gain.value=.9;
  const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;comp.attack.value=.004;comp.release.value=.25;
  out.connect(comp).connect(c.destination);
  const dry=c.createGain();dry.gain.value=1;dry.connect(out);
  const conv=c.createConvolver();conv.buffer=impulse(c,2.6,2.4);
  const wet=c.createGain();wet.gain.value=.42;
  const pre=c.createBiquadFilter();pre.type='highpass';pre.frequency.value=280;
  wet.connect(pre).connect(conv).connect(out);
  bus={ctx:c,dry,wet,out};return bus;
}
function impulse(c,sec,decay){
  const len=Math.floor(c.sampleRate*sec),buf=c.createBuffer(2,len,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);let lp=0;
    for(let i=0;i<len;i++){const u=i/len;lp+=((Math.random()*2-1)-lp)*(.35+.5*(1-u));d[i]=lp*Math.pow(1-u,decay)*(i<c.sampleRate*.012?i/(c.sampleRate*.012):1);}}
  return buf;
}

// ── the scale and the tune ───────────────────────────────────────────────────
const midiHz=m=>440*Math.pow(2,(m-69)/12);
// C major pentatonic from C4 up: C D E G A C D E G A C
const PENTA=[60,62,64,67,69,72,74,76,79,81,84];
// The 30-note tune (indices into PENTA), in 4-note bars; bar chords below.
const TUNE=[2,3,4,5, 4,3,2,1, 2,3,4,5, 6,5,4,3, 4,5,6,7, 6,5,4,5, 3,4,2,1, 1,0];
const BAR_BASS=[48,45,41,43,45,41,43,48];               // C3 A2 F2 G2 A2 F2 G2 C3
const NOTE_NAMES=['C','D','E','G','A'];
const byId={};flowers.forEach((f,i)=>{byId[f.id]=i;});

/** {midi, hz, name, index} of a flower's note. Unknown ids fall back to C. */
export function noteFor(flowerId){
  const i=byId[flowerId]??-1;const k=i<0?0:TUNE[i];const midi=PENTA[k];
  return{midi,hz:midiHz(midi),name:NOTE_NAMES[k%5]+(4+Math.floor(k/5)),index:i,degree:k};
}

// ── instruments ──────────────────────────────────────────────────────────────
/** One synthesized note. instrument: 'box' (music-box comb tine), 'bell' (glass bell) or 'soft' (pad-ish bass). */
export function playNote(hz,{when=0,instrument='box',gain=.16,dur=null,pan=0}={}){
  const B=audioBus();if(!B||!soundOn())return;
  const c=B.ctx,t=Math.max(c.currentTime,when||c.currentTime)+.005;
  const g=c.createGain();g.gain.value=0;
  let node=g;
  if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);node=p;}
  node.connect(B.dry);node.connect(B.wet);
  const parts=instrument==='bell'?[[1,1,2.6],[2.76,.32,.9],[5.4,.12,.35],[8.93,.05,.18]]
    :instrument==='soft'?[[1,1,dur||1.8],[2,.18,.8]]
    :[[1,1,1.7],[3.01,.22,.45],[6.2,.09,.12],[.5,.0,0]];
  const len=Math.max(...parts.map(p=>p[2]))+.1;
  parts.forEach(([mul,amp,dec])=>{if(!amp)return;
    const o=c.createOscillator(),og=c.createGain();o.type='sine';o.frequency.value=hz*mul*(1+(Math.random()-.5)*.0015);
    og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(amp,t+(instrument==='soft'?.04:.003));og.gain.exponentialRampToValueAtTime(.0001,t+dec);
    o.connect(og).connect(g);o.start(t);o.stop(t+dec+.05);});
  g.gain.setValueAtTime(gain,t);
  if(instrument==='box'){// the tiny "tick" of the pin on the comb
    const n=c.createBufferSource(),len2=Math.floor(c.sampleRate*.012),b=c.createBuffer(1,len2,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<len2;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len2,3);
    n.buffer=b;const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=3500;const ng=c.createGain();ng.gain.value=gain*.35;
    n.connect(f).connect(ng).connect(B.dry);n.start(t);}
  setTimeout(()=>{try{g.disconnect();}catch{}},(t-c.currentTime+len+.3)*1000);
}

// a third / a fourth below in the pentatonic scale, for simple harmony
const below=k=>PENTA[Math.max(0,k-2)]-(k-2<0?12:0);

/**
 * A step sequencer with lookahead scheduling.
 * steps: array of {hz,degree,bass?,gain?} or null (rest). getRate(): tempo multiplier read before each step (0 stops).
 * Returns {stop(), done:Promise, get index}.
 */
export function playSequence(steps,{tempo=100,instrument='box',getRate=()=>1,loop=false,harmony=true,onStep=null}={}){
  const B=audioBus();let stopped=false,idx=0,timer=0,resolve;const done=new Promise(r=>resolve=r);
  if(!B){resolve();return{stop(){},done,get index(){return 0;}};}
  const c=B.ctx;let next=c.currentTime+.08;
  function tick(){
    if(stopped)return;
    while(next<c.currentTime+.18){
      if(idx>=steps.length){if(loop)idx=0;else{stopped=true;setTimeout(resolve,1200);return;}}
      const rate=getRate();if(!(rate>0)){stopped=true;resolve();return;}
      const s=steps[idx];const beat=60/tempo/rate;
      if(s){const pan=((s.degree??5)-5)*.06;
        playNote(s.hz,{when:next,instrument,gain:(s.gain??1)*.17,pan});
        if(harmony&&s.degree!=null&&idx%2===0)playNote(midiHz(below(s.degree)),{when:next+beat*.5,instrument,gain:(s.gain??1)*.06,pan:-pan});
        if(harmony&&s.bass)playNote(midiHz(s.bass),{when:next,instrument:'soft',gain:(s.gain??1)*.07,dur:beat*4});
        if(onStep){const at=next,i=idx;setTimeout(()=>!stopped&&onStep(i,s),Math.max(0,(at-c.currentTime)*1000));}}
      idx++;next+=beat;
    }
    timer=setTimeout(tick,30);
  }
  tick();
  return{stop(){stopped=true;clearTimeout(timer);resolve();},done,get index(){return idx;}};
}

function stepFor(id,i,{gain=1}={}){const n=noteFor(id);return{hz:n.hz,degree:n.degree,gain,bass:i%4===0?BAR_BASS[Math.floor(i/4)%BAR_BASS.length]:null};}

/** Plays the notes of the given flowers in order, with simple harmony. Returns the sequence controller. */
export function playMelody(ids,{tempo=104,instrument='box',getRate,loop=false,onStep}={}){
  return playSequence(ids.map((id,i)=>id?stepFor(id,i):null),{tempo,instrument,getRate,loop,onStep});
}

/**
 * The garden song: 30 steps in the canonical flower order. Flowers not in completedIds are rests
 * (or soft "ghost" notes with {ghosts:true}). With all 30 it's the full tune.
 * Returns {steps, count, play(opts)}.
 */
export function gardenSong(completedIds=[],{ghosts=false}={}){
  const have=new Set(completedIds);
  const steps=flowers.map((f,i)=>have.has(f.id)?stepFor(f.id,i):ghosts?stepFor(f.id,i,{gain:.28}):null);
  return{steps,count:flowers.filter(f=>have.has(f.id)).length,
    play(opts={}){return playSequence(steps,{tempo:112,instrument:'box',...opts});}};
}

/** Tapping a flower plays its note. `head` (any int) picks a chord tone above it so neighbouring heads arpeggiate. */
export function pluck(flowerId,{head=null,instrument='bell'}={}){
  audioCtx();const n=noteFor(flowerId);
  const k=head==null?n.degree:Math.min(PENTA.length-1,n.degree+[0,2,4,1,3][Math.abs(head)%5]);
  playNote(midiHz(PENTA[k]),{instrument,gain:.15,pan:(k-5)*.07});
  return n;
}

/** Happy Birthday (traditional), for the cake. Returns the sequence controller. */
export function birthdaySong({instrument='box',tempo=150}={}){
  // G G A G C B | G G A G D C | G G G' E C B A | F F E C D C   (in C, starting on G4)
  const M=[67,67,69,67,72,71,null,67,67,69,67,74,72,null,67,67,79,76,72,71,69,null,77,77,76,72,74,72];
  const D=[.75,.25,1,1,1,2,1,.75,.25,1,1,1,2,1,.75,.25,1,1,1,1,2,1,.75,.25,1,1,1,3];
  const steps=[];M.forEach((m,i)=>{const n=Math.round(D[i]*2);steps.push(m?{hz:midiHz(m),degree:5}:null);for(let k=1;k<n;k++)steps.push(null);});
  return playSequence(steps,{tempo:tempo*2,instrument,harmony:false});
}

/** Ratchet click (winding the music box). */
export function tick(gain=.05){
  const B=audioBus();if(!B||!soundOn())return;const c=B.ctx,t=c.currentTime;
  const o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.setValueAtTime(2400,t);o.frequency.exponentialRampToValueAtTime(900,t+.02);
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+.035);o.connect(g).connect(B.dry);o.start(t);o.stop(t+.04);
}
