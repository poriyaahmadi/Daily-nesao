// Blow detection: blowing into the phone's mic is a loud, noisy burst that is strongest in the
// low frequencies (wind on the capsule). Voices are tonal and sit higher, so we look for
// low-band energy above a threshold, with a flat (noise-like) spectrum, held for 150ms+.
import {audioCtx} from './notes.js';

/**
 * createBlow({onBlow(strength 0..1), onLevel(level 0..1), onError(reason), idleStop=20000})
 * → {start():Promise<boolean>, stop(), active, denied}
 * start() must be called from a user gesture (tap). onBlow fires about every 90ms while she keeps blowing.
 * The mic stops by itself after `idleStop` ms without a blow, so it's never left open.
 */
export function createBlow({onBlow=()=>{},onLevel=null,onError=null,idleStop=20000,threshold=.2}={}){
  let stream=null,src=null,an=null,sink=null,raf=0,since=0,lastFire=0,lastBlow=0,denied=false,starting=null,noiseFloor=.02;
  let buf=null;

  async function start(){
    if(stream)return true;if(starting)return starting;
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){denied=true;onError&&onError('unsupported');return false;}
    const c=audioCtx();                          // created inside the gesture
    starting=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
      .then(s=>{stream=s;
        if(!c){stop();return false;}
        if(c.state!=='running')c.resume().catch(()=>{});
        src=c.createMediaStreamSource(s);an=c.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.2;
        sink=c.createGain();sink.gain.value=0;src.connect(an);an.connect(sink).connect(c.destination); // Safari only pulls connected graphs
        buf=new Float32Array(an.frequencyBinCount);since=0;lastBlow=performance.now();clearInterval(raf);raf=setInterval(loop,40);return true;})
      .catch(e=>{denied=true;onError&&onError(e&&e.name==='NotAllowedError'?'denied':'error');return false;})
      .finally(()=>{starting=null;});
    return starting;
  }

  function loop(){
    if(!an)return;
    an.getFloatFrequencyData(buf);
    const c=an.context,binHz=c.sampleRate/an.fftSize;
    let low=0,nl=0,high=0,nh=0,logSum=0,lin=0,nf=0;
    for(let i=1;i<buf.length;i++){const f=i*binHz,p=Math.pow(10,buf[i]/20);
      if(f<600){low+=p;nl++;}else if(f<4000){high+=p;nh++;}
      if(f>80&&f<2500){logSum+=Math.log(p+1e-9);lin+=p;nf++;}}
    low/=nl||1;high/=nh||1;
    const flat=nf?Math.exp(logSum/nf)/((lin/nf)+1e-9):0;   // 1 = white noise, ~0 = pure tone
    const lv=Math.min(1,Math.max(0,(10*Math.log10(low+1e-12)+70)/50));  // ≈ -70dB..-20dB → 0..1
    if(lv<.35)noiseFloor+=(lv-noiseFloor)*.02;               // adapt to the room
    const level=Math.max(0,(lv-noiseFloor-.08)/(1-noiseFloor));
    onLevel&&onLevel(level,flat);
    const now=performance.now();
    const isBlow=level>threshold&&flat>.3&&low>high*1.1;
    if(isBlow){if(!since)since=now;
      if(now-since>=150&&now-lastFire>90){lastFire=now;lastBlow=now;onBlow(Math.min(1,(level-threshold)/(1-threshold)*1.6+.15));}}
    else since=0;
    if(idleStop&&now-lastBlow>idleStop)stop();
  }

  function stop(){
    clearInterval(raf);raf=0;
    try{src&&src.disconnect();an&&an.disconnect();sink&&sink.disconnect();}catch{}
    if(stream)stream.getTracks().forEach(t=>t.stop());
    stream=src=an=sink=null;since=0;onLevel&&onLevel(0);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return{start,stop,get active(){return!!stream;},get denied(){return denied;}};
}
