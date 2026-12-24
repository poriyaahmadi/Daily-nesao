// Daily reminder notifications (Web Push). On iPhone this works only in the
// Home-Screen app (iOS 16.4+), so the state tells the UI when to ask for install.
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

export function pushSupported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;}

async function registration(){return navigator.serviceWorker.ready;}
async function currentSub(){try{return await (await registration()).pushManager.getSubscription();}catch{return null;}}

/** 'unsupported' | 'needs-install' | 'default' | 'granted' | 'denied' | 'subscribed' */
export async function pushState(){
  if(isIOS()&&!isStandalone())return 'needs-install';
  if(!pushSupported())return 'unsupported';
  if(Notification.permission==='denied')return 'denied';
  if(Notification.permission==='granted')return (await currentSub())?'subscribed':'granted';
  return 'default';
}

function keyBytes(b64){const pad='='.repeat((4-b64.length%4)%4);const s=atob((b64+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(s,c=>c.charCodeAt(0));}

/**
 * Call from a tap. Resolves to the new state; throws on network/server errors.
 * role 'giver' (v13) marks this phone as the giver's: it gets Nesa's hearts/replies instead of the daily reminder.
 * It needs adminKey (the ADMIN_KEY secret the giver pasted into the admin tab, sent as the x-admin header).
 */
export async function enablePush({hour=9,role='nesa',adminKey=null}={}){
  const st=await pushState();
  if(st==='unsupported'||st==='needs-install'||st==='denied')return st;
  const perm=await Notification.requestPermission();
  if(perm!=='granted')return perm==='denied'?'denied':'default';
  const reg=await registration();
  let sub=await reg.pushManager.getSubscription();
  if(!sub){
    const r=await fetch('/api/vapid');if(!r.ok)throw new Error('vapid '+r.status);
    const {key}=await r.json();
    sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)});
  }
  const headers={'Content-Type':'application/json'};if(role==='giver'&&adminKey)headers['x-admin']=adminKey;
  const res=await fetch('/api/subscribe',{method:'POST',headers,body:JSON.stringify({subscription:sub.toJSON(),tz:new Date().getTimezoneOffset(),hour,role})});
  if(!res.ok)throw new Error('subscribe '+res.status);
  return 'subscribed';
}

export async function disablePush(){
  const sub=await currentSub();if(!sub)return 'granted';
  try{await fetch('/api/unsubscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});}catch{}
  await sub.unsubscribe();return 'granted';
}

/** Asks the server to push a test notification to this device only. Returns true on success. */
export async function sendTestPush(){
  const sub=await currentSub();if(!sub)return false;
  const r=await fetch('/api/ping',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});
  return r.ok;
}
