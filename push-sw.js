// Push handlers, loaded into the service worker with importScripts('/push-sw.js').
self.addEventListener('push',event=>{
  let d={};try{d=event.data?event.data.json():{};}catch{d={body:event.data&&event.data.text()};}
  const title=d.title||'دیلی نسا 🌸';
  event.waitUntil((async()=>{
    // v13: tell any open window so the live link can fetch right away (cranes, hearts, water).
    try{const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
      for(const w of wins)w.postMessage({type:'daily-nesa-push',tag:d.tag||'daily-nesa'});}catch{}
    await self.registration.showNotification(title,{
      body:d.body||'نسا، گل امروزت رسید 🌸',icon:'/icon-192.png',badge:'/icon-192.png',
      tag:d.tag||'daily-nesa',renotify:true,lang:'fa',dir:'rtl',data:{url:d.url||'/'},
    });
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const url=new URL((event.notification.data&&event.notification.data.url)||'/',self.location.origin).href;
  event.waitUntil((async()=>{
    const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const w of wins){if(new URL(w.url).origin===self.location.origin){await w.focus();try{await w.navigate(url);}catch{}return;}}
    await self.clients.openWindow(url);
  })());
});
