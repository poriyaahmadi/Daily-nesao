// Pressed flowers: each bloomed flower is flattened between the pages and dried, sepia-soft.
import * as THREE from 'three';
import {buildSingle} from './bouquet.js';

const cache=new Map();

/** Returns a data URL of `cfg` as a pressed flower (rendered once, then cached). */
export function pressedFlower(stage,cfg,size=320){
  if(cache.has(cfg.id))return cache.get(cfg.id);
  const scene=new THREE.Scene();scene.environment=stage.scene.environment;scene.environmentIntensity=.5;
  scene.add(new THREE.HemisphereLight(0xfffaf2,0xd8c8b8,1.6));
  const sun=new THREE.DirectionalLight(0xfff4e6,1.6);sun.position.set(1.5,6,2);scene.add(sun);
  const one=buildSingle(cfg,{scale:1,seed:11,open:1});
  // Flatten it like a page press, slightly turned.
  // Tall flowers (spikes, trumpets, sprays) are laid on their side before pressing.
  const inner=one.group,raw=new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3());
  if(raw.y>.7*Math.max(raw.x,raw.z))inner.rotation.z=Math.PI/2;
  const turn=new THREE.Group();turn.rotation.y=.4;turn.add(inner);
  const g=new THREE.Group();g.add(turn);g.scale.set(1,.1,1);scene.add(g);
  const box=new THREE.Box3().setFromObject(g);const c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());
  const half=Math.max(s.x,s.z)*.56;
  const cam=new THREE.OrthographicCamera(-half,half,half,-half,.1,50);cam.position.set(c.x,c.y+10,c.z);cam.up.set(0,0,-1);cam.lookAt(c);
  const src=stage.renderOffscreen(scene,cam,size,size);
  // Dry it: soften saturation, warm it, a little translucent like an old petal.
  const out=document.createElement('canvas');out.width=out.height=size;const x=out.getContext('2d');
  x.filter='saturate(.72) sepia(.22) contrast(1.04) brightness(1.03)';x.drawImage(src,0,0);x.filter='none';
  x.globalCompositeOperation='source-atop';x.fillStyle='rgba(150,110,70,.08)';x.fillRect(0,0,size,size);
  const url=out.toDataURL('image/png');
  g.traverse(o=>{if(o.isMesh){o.geometry.dispose?.();}});
  cache.set(cfg.id,url);return url;
}
