importScripts('/push-sw.js');
const CACHE='daily-nesa-shell-v13';
const LIBS='daily-nesa-libs-v1';
const SHELL=['/','/styles.css','/app.js','/css/birthsky.css','/css/connect.css','/css/drawflower.css','/css/glass.css','/css/graft.css','/css/hands.css','/css/house.css','/css/keepsake.css','/css/link-extras.css','/css/memories.css','/css/photowall.css','/css/story.css','/css/studio.css','/css/talk.css','/css/ui13.css','/css/unbox.css','/css/wishes.css','/css/worlds.css','/js/admin-connect.js','/js/ambient.js','/js/ar.js','/js/birthsky.js','/js/bouquet.js','/js/cake.js','/js/capsule.js','/js/character.js','/js/colorcam.js','/js/connect-ui.js','/js/crane.js','/js/critters.js','/js/data.js','/js/drawflower.js','/js/events.js','/js/features.js','/js/finale.js','/js/flowers.js','/js/fx.js','/js/garden.js','/js/geometry.js','/js/glass.js','/js/graft.js','/js/hands.js','/js/herbarium.js','/js/house.js','/js/illusions.js','/js/innerworld.js','/js/lanterns.js','/js/lines.js','/js/link-extras.js','/js/link.js','/js/meanings.js','/js/memories.js','/js/mic.js','/js/moonflower.js','/js/musicbox.js','/js/nesaflower.js','/js/notes.js','/js/petals.js','/js/photowall.js','/js/popupbook.js','/js/poster.js','/js/push.js','/js/record.js','/js/season.js','/js/secretroom.js','/js/sky.js','/js/snowglobe.js','/js/species.js','/js/stage.js','/js/stars-data.js','/js/story.js','/js/studio.js','/js/talk.js','/js/texts-house.js','/js/texts-keepsake.js','/js/texts-link.js','/js/texts-story.js','/js/texts-worlds.js','/js/texts.js','/js/ui.js','/js/unbox.js','/js/wishes.js','/push-sw.js','/manifest.webmanifest','/logo.png','/favicon.svg','/icon-192.png','/icon-512.png'];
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
    .catch(()=>caches.match(req,{ignoreSearch:req.mode==='navigate'}).then(cached=>cached||(req.mode==='navigate'?caches.match('/'):Response.error()))));
});
