importScripts('/push-sw.js');
const CACHE='daily-nesa-shell-v12e-admin-pin';
const LIBS='daily-nesa-libs-v1';
const SHELL=['/','/index.html','/styles.css','/app.js','/js/data.js','/js/geometry.js','/js/flowers.js','/js/species.js','/js/bouquet.js','/js/stage.js','/js/character.js','/js/events.js','/js/texts.js','/js/sky.js','/js/ambient.js','/js/critters.js','/js/push.js','/js/ar.js','/js/herbarium.js','/js/finale.js','/push-sw.js','/manifest.webmanifest','/logo.png','/favicon.svg','/icon-192.png','/icon-512.png'];
// Versioned library files from the CDN never change, so they are served cache-first (works offline after the first visit).
const IMMUTABLE=/^https:\/\/(cdn\.jsdelivr\.net\/npm\/three@|fonts\.gstatic\.com\/)/;

self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('daily-nesa-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const req=event.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(IMMUTABLE.test(req.url)){
    event.respondWith(caches.open(LIBS).then(async cache=>{const hit=await cache.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok||res.type==='opaque')cache.put(req,res.clone());return res;}));
    return;
  }
  if(url.origin!==location.origin)return;
  if(url.pathname.startsWith('/api/'))return;   // push API: always live, never cached
  // App files: always revalidate with the server, fall back to the cache offline.
  event.respondWith(fetch(req,{cache:'no-cache'}).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy));}return response;})
    .catch(()=>caches.match(req).then(cached=>cached||caches.match('/index.html'))));
});
