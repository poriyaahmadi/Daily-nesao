// Paper wish lanterns that float up into the sky; two can meet from both sides of the sky.
import * as THREE from 'three';

// ───────────── editable ─────────────
const LN_TEXT={mine:'آرزوی من',theirs:'آرزوی تو'};

let cssDone=false;
function css(){if(cssDone)return;cssDone=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('../css/birthsky.css',import.meta.url).href;document.head.appendChild(l);}
const LIGHT={blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};

/**
 * createLanterns(stage) → {releaseLantern({side,text,label}), lanternsMeet({mine,theirs,labels}), clear()}
 * Tapping a lantern shows its wish in a small paper bubble; the stage emits 'lantern'.
 */
export function createLanterns(stage){
  css();
  const {scene,camera,renderer}=stage;
  const root=new THREE.Group();root.name='lanterns';scene.add(root);
  // Shared geometry/material: a rounded paper body (open at the bottom), glowing from a flame inside.
  const prof=[[.0,.72],[.16,.71],[.27,.66],[.32,.52],[.33,.3],[.3,.1],[.22,.0]].map(([r,y])=>new THREE.Vector2(r,y));
  const bodyGeo=new THREE.LatheGeometry(prof,22);
  const bodyMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:{value:0},uFade:{value:1}},
    vertexShader:`varying float vY;varying vec3 vN;varying vec3 vV;varying float vA;
      void main(){vY=position.y/.72;vA=atan(position.z,position.x);vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uTime,uFade;varying float vY;varying vec3 vN;varying vec3 vV;varying float vA;
      void main(){float rim=1.-abs(dot(vN,vV));float flick=.92+.08*sin(uTime*13.+vA*2.)*sin(uTime*7.3);
        vec3 hot=vec3(1.,.78,.42),warm=vec3(.98,.46,.32);vec3 col=mix(hot,warm,vY*.85+rim*.4)*flick*(1.25-vY*.55);
        float ribs=.9+.1*smoothstep(.6,1.,abs(sin(vA*4.)));col*=ribs;
        gl_FragColor=vec4(col,.92*uFade);}`});
  const flameTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,240,200,1)');g.addColorStop(.3,'rgba(255,190,110,.55)');g.addColorStop(1,'rgba(255,140,90,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const haloMat=new THREE.SpriteMaterial({map:flameTex,transparent:true,depthWrite:false,...LIGHT,opacity:.8});

  const items=[];   // {g, body, halo, text, label, path(t)->Vector3, t, dur, alive}
  function make(text,label){
    const g=new THREE.Group();const bm=bodyMat.clone();bm.uniforms.uTime=bodyMat.uniforms.uTime;const body=new THREE.Mesh(bodyGeo,bm);body.position.y=-.36;g.add(body);
    const halo=new THREE.Sprite(haloMat.clone());halo.scale.setScalar(2.4);g.add(halo);
    const flame=new THREE.Sprite(haloMat.clone());flame.material.opacity=1;flame.scale.setScalar(.35);flame.position.y=-.3;g.add(flame);
    g.scale.setScalar(.55);root.add(g);return{g,body,halo,flame,text:String(text||''),label,t:0,phase:Math.random()*6.28};}

  /** One lantern from the left or right of the bouquet, drifting up and away into the sky (~20 s). */
  function releaseLantern({side='left',text='',label=LN_TEXT.mine}={}){
    const s=side==='right'?1:-1,L=make(text,label);
    const start=new THREE.Vector3(1.4*s,.9,.9),drift=new THREE.Vector3(s*.6+(Math.random()-.5)*.8,0,-2.5-Math.random()*2);
    L.dur=21;L.path=(t,out)=>{const k=t/L.dur;const up=Math.pow(k,1.15)*15;
      return out.set(start.x+drift.x*k*3+Math.sin(t*.7+L.phase)*.25*k,start.y+up,start.z+drift.z*k*3+Math.cos(t*.5+L.phase)*.2*k);};
    L.fade=t=>Math.min(1,t/1.2)*(1-Math.max(0,(t-L.dur+4)/4));
    items.push(L);return L;
  }
  /** Two lanterns rise from both sides of the sky, meet above the bouquet, hover together, then float off as one. */
  function lanternsMeet({mine='',theirs='',labels=[LN_TEXT.mine,LN_TEXT.theirs]}={}){
    const M=new THREE.Vector3(.95,3.6,-1.2),dur=46;
    [[-1,mine,labels[0]],[1,theirs,labels[1]]].forEach(([s,text,label],i)=>{
      const L=make(text,label),start=new THREE.Vector3(5.5*s,.6,-3.2),ctrl=new THREE.Vector3(3*s,3.4,-1.2);L.dur=dur;
      L.path=(t,out)=>{
        if(t<8){const k=t/8,e=k*k*(3-2*k),ik=1-e;                           // rise along a curve to the meeting point
          out.set(ik*ik*start.x+2*ik*e*ctrl.x+e*e*M.x,ik*ik*start.y+2*ik*e*ctrl.y+e*e*M.y,ik*ik*start.z+2*ik*e*ctrl.z+e*e*M.z);
          out.x+=s*.42*e;return out;}
        const h=t-8,a=h*.35+(i?Math.PI:0),r=.42,lift=Math.max(0,h-28);         // circle each other gently, then rise together
        return out.set(M.x+Math.cos(a)*r,M.y+Math.sin(h*.8)*.08+lift*lift*.05,M.z+Math.sin(a)*r*.6-lift*.12);};
      L.fade=t=>Math.min(1,t/1.2)*(1-Math.max(0,(t-dur+5)/5));
      items.push(L);});
  }

  // ── tap: show the wish ──
  let bubble=null,bubbleT=0,bubbleFor=null;
  const v=new THREE.Vector3();
  function showBubble(L){
    if(!bubble){bubble=document.createElement('div');bubble.className='ln-bubble';bubble.dir='rtl';document.body.appendChild(bubble);}
    bubble.innerHTML='';const sm=document.createElement('small');sm.textContent=L.label||'';const p=document.createElement('div');p.textContent=L.text||'✨';
    bubble.append(sm,p);bubbleFor=L;bubbleT=4.5;requestAnimationFrame(()=>bubble.classList.add('ln-show'));
  }
  function tap(r){let best=null,bd=Infinity;
    for(const L of items){if(!L.g.visible)continue;L.g.getWorldPosition(v);const d=r.ray.distanceToPoint(v),hit=.75*Math.max(1,r.ray.origin.distanceTo(v)/10);
      if(d<hit&&d<bd){bd=d;best=L;}}
    if(best){showBubble(best);return 'lantern';}return false;}

  function update(dt,t){
    bodyMat.uniforms.uTime.value=t;
    for(let i=items.length-1;i>=0;i--){const L=items[i];L.t+=dt;L.path(L.t,L.g.position);
      L.g.rotation.y+=dt*.25;L.g.rotation.z=Math.sin(L.t*.9+L.phase)*.06;
      const f=Math.max(0,L.fade(L.t));L.body.material.uniforms.uFade.value=f;L.body.visible=f>.01;L.halo.material.opacity=.75*f*(.9+.1*Math.sin(t*9+L.phase));L.flame.material.opacity=f;
      L.g.visible=f>.01;
      if(L.t>=L.dur){root.remove(L.g);L.halo.material.dispose();L.flame.material.dispose();L.body.material.dispose();items.splice(i,1);if(bubbleFor===L)bubbleT=0;}}
    if(bubble){if(bubbleT>0&&bubbleFor){bubbleT-=dt;bubbleFor.g.getWorldPosition(v);v.project(camera);const rc=renderer.domElement.getBoundingClientRect();
        bubble.style.left=(rc.left+(v.x+1)/2*rc.width)+'px';bubble.style.top=(rc.top+(1-v.y)/2*rc.height)+'px';}
      if(bubbleT<=0&&bubble.classList.contains('ln-show')){bubble.classList.remove('ln-show');bubbleFor=null;}}
  }
  stage.addExtension({name:'lanterns',update,tap});
  return{releaseLantern,lanternsMeet,
    get count(){return items.length;},
    clear(){items.forEach(L=>{root.remove(L.g);});items.length=0;},
    dispose(){this.clear();scene.remove(root);bodyGeo.dispose();bodyMat.dispose();flameTex.dispose();haloMat.dispose();bubble?.remove();}};
}
