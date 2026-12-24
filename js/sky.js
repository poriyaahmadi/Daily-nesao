// Real sky data: moon phase, season and the current weather (Open-Meteo, no key).

const SYNODIC=29.530588853;
const NEW_MOON_REF=Date.UTC(2000,0,6,18,14)/86400000; // a known new moon (days since epoch)

/** 0..1 through the lunar cycle: 0 new, .25 first quarter, .5 full, .75 last quarter. */
export function moonPhase(date=new Date()){
  const days=date.getTime()/86400000-NEW_MOON_REF;
  return ((days/SYNODIC)%1+1)%1;
}
/** Lit fraction of the disc, 0..1. */
export function moonIllumination(date=new Date()){return (1-Math.cos(moonPhase(date)*Math.PI*2))/2;}

/** Northern-hemisphere season, using the Persian-calendar boundaries (~21st of the month). */
export function seasonOf(date=new Date()){
  const m=date.getMonth()+1,d=date.getDate(),md=m*100+d;
  if(md>=1221||md<321)return 'winter';
  if(md<621)return 'spring';
  if(md<923)return 'summer';
  return 'autumn';
}

// WMO weather codes → intensities + a Persian label.
function mapCode(code,cloudPct){
  const r={rain:0,snow:0,cloud:Math.max(0,Math.min(1,(cloudPct??0)/100)),label:'آفتابی',fog:0,storm:false};
  if(code===0)r.label='آفتابی';
  else if(code<=2){r.label='نیمه‌ابری';r.cloud=Math.max(r.cloud,.35);}
  else if(code===3){r.label='ابری';r.cloud=Math.max(r.cloud,.8);}
  else if(code===45||code===48){r.label='مه‌آلود';r.cloud=Math.max(r.cloud,.7);r.fog=1;}
  else if(code>=51&&code<=57){r.label='نم‌نم بارون';r.rain=code>=55?.45:.25;r.cloud=Math.max(r.cloud,.7);}
  else if(code>=61&&code<=67){r.label='بارونی';r.rain=code===61||code===66?.5:code===63?.75:1;r.cloud=Math.max(r.cloud,.85);}
  else if(code>=71&&code<=77){r.label='برفی';r.snow=code===71||code===77?.45:code===73?.75:1;r.cloud=Math.max(r.cloud,.85);}
  else if(code>=80&&code<=82){r.label='رگبار بارون';r.rain=code===80?.55:code===81?.8:1;r.cloud=Math.max(r.cloud,.8);}
  else if(code===85||code===86){r.label='رگبار برف';r.snow=code===85?.6:1;r.cloud=Math.max(r.cloud,.85);}
  else if(code>=95){r.label='رعد و برق';r.rain=1;r.cloud=1;r.storm=true;}
  return r;
}

const CACHE_KEY='daily-nesa-weather',TTL=30*60*1000;

/**
 * Current weather at a place. Resolves to null on any failure (offline, timeout, blocked).
 * { code, temp, isDay, rain, snow, cloud, wind, label, storm, fog }
 */
export async function fetchWeather({lat=35.6892,lon=51.389}={}){
  const k=`${lat.toFixed(2)},${lon.toFixed(2)}`;
  try{const c=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');if(c&&c.k===k&&Date.now()-c.at<TTL)return c.data;}catch{}
  const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day,cloud_cover,wind_speed_10m,precipitation,rain,snowfall&timezone=auto`;
  const ctl=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=setTimeout(()=>ctl&&ctl.abort(),4000);
  try{
    const res=await fetch(url,{signal:ctl?.signal,cache:'no-store'});
    if(!res.ok)return null;
    const j=await res.json();const cur=j&&j.current;if(!cur)return null;
    const code=cur.weather_code|0,m=mapCode(code,cur.cloud_cover);
    // Measured precipitation can bump intensities a little when the code undersells it.
    if(cur.rain>0)m.rain=Math.max(m.rain,Math.min(1,.3+cur.rain/4));
    if(cur.snowfall>0)m.snow=Math.max(m.snow,Math.min(1,.3+cur.snowfall/2));
    const data={code,temp:cur.temperature_2m,isDay:!!cur.is_day,rain:m.rain,snow:m.snow,cloud:m.cloud,
      wind:Math.min(1,(cur.wind_speed_10m||0)/40),label:m.label,storm:m.storm,fog:m.fog};
    try{localStorage.setItem(CACHE_KEY,JSON.stringify({k,at:Date.now(),data}));}catch{}
    return data;
  }catch{return null;}
  finally{clearTimeout(timer);}
}

/** True on (nearly) full-moon nights: more than 95% of the disc lit. */
export function isFullMoon(date=new Date()){return moonIllumination(date)>0.95;}
