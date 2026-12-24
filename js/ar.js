// AR Quick Look: turns today's bouquet into a real-size .usdz the iPhone can place on a table.
//
// AR Quick Look ignores vertex colours and custom shaders, so:
//  • every InstancedMesh is baked into plain triangles (one mesh per material bucket),
//  • petals whose colour runs base → tip are rasterised in UV space into a small texture
//    (vertex colour × vein map), so the gradients survive,
//  • flat-tinted parts (florets, stems, gypsophila) become simple coloured materials,
//  • double-sided petals get a mirrored back face, because Quick Look culls back faces.
// The USD text is written by hand (smaller numbers than three's exporter) and zipped
// with the 64-byte alignment USDZ requires.
import * as THREE from 'three';
import {zipSync,strToU8} from 'three/addons/libs/fflate.module.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

const _m=new THREE.Matrix4(),_inv=new THREE.Matrix4(),_nm=new THREE.Matrix3(),_v=new THREE.Vector3(),_n=new THREE.Vector3(),_c=new THREE.Color();
const q4=x=>{const r=Math.round(x*1e4)/1e4;return r===0?'0':String(r);};
const q2=x=>{const r=Math.round(x*100)/100;return r===0?'0':String(r);};
const lin2srgb=x=>x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055;

const CLOSED=/^(Icosahedron|Octahedron|Dodecahedron|Tetrahedron|Sphere|Capsule)Geometry$/;
/** Lower-detail, welded stand-ins for tiny solids; detects petal/leaf grids for decimation. */
function prepare(geo){
  let g=geo;const P=geo.parameters||{};
  // Tiny florets / gypsophila: an octahedron reads the same at a few millimetres.
  if(geo.type==='IcosahedronGeometry'){g=new THREE.OctahedronGeometry(P.radius,0);copyFlatColor(geo,g);}
  else if(geo.type==='SphereGeometry'&&(P.widthSegments>12||P.heightSegments>8)){g=new THREE.SphereGeometry(P.radius,12,8);copyFlatColor(geo,g);}
  // Polyhedra come unindexed with flat normals: weld them (far fewer vertices).
  if(!g.index&&(g.type.endsWith('hedronGeometry')||g.attributes.color&&!g.attributes.uv)){
    const w=new THREE.BufferGeometry();w.setAttribute('position',g.attributes.position);if(g.attributes.color)w.setAttribute('color',g.attributes.color);
    g=mergeVertices(w,1e-4);g.computeVertexNormals();
  }
  if(!g.attributes.normal)g.computeVertexNormals();
  const closed=CLOSED.test(geo.type)||geo.type==='CylinderGeometry'&&!P.openEnded;
  return{g,grid:gridDims(g),closed};
}
/**
 * Petals and leaves are regular (u × v) vertex grids, written row by row with uv.v constant per row.
 */
function gridDims(g){
  const uv=g.attributes.uv,pos=g.attributes.position;if(!uv||!g.index)return null;
  const n=pos.count,v0=uv.getY(0);let W=1;while(W<n&&Math.abs(uv.getY(W)-v0)<1e-6)W++;
  if(W<3||n%W)return null;const H=n/W;if(H<3)return null;
  for(let j=0;j<H;j++){const vj=uv.getY(j*W);for(let i=1;i<W;i++){if(Math.abs(uv.getY(j*W+i)-vj)>1e-6||uv.getX(j*W+i)<=uv.getX(j*W+i-1))return null;}}
  return{W,H};
}
const pick=(N,s)=>{const a=[];for(let k=0;k<N-1;k+=s)a.push(k);a.push(N-1);return a;};
function gridTris(grid,s){return(pick(grid.W,s).length-1)*(pick(grid.H,s).length-1)*2;}
/** Keep every s-th column and row (always the last ones), so the silhouette stays. */
function decimateGrid(g,{W,H},s){
  const cols=pick(W,s),rows=pick(H,s),w=cols.length;
  const attrs={};for(const name of['position','normal','uv','color']){const at=g.attributes[name];if(!at)continue;
    const it=at.itemSize,arr=new Float32Array(w*rows.length*it);let o=0;
    for(const j of rows)for(const i of cols){const src=(j*W+i)*it;for(let c=0;c<it;c++)arr[o++]=at.array[src+c];}
    attrs[name]=new THREE.BufferAttribute(arr,it);}
  // Keep the original winding: sample one source triangle to see which way it goes.
  const idx=[],I=g.index.array,flip=!(I[0]===0&&I[1]===W&&I[2]===1);
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i,b=a+w;
    if(flip)idx.push(a,a+1,b,b,a+1,b+1);else idx.push(a,b,a+1,b,b+1,a+1);}
  const out=new THREE.BufferGeometry();for(const k in attrs)out.setAttribute(k,attrs[k]);out.setIndex(idx);return out;
}
function makeInfo(prep,stride,dup){
  const info=analyse(prep.g);
  // Colours are baked from the full-detail mesh; the exported surface can be coarser.
  info.bakeGeo=prep.g;info.dup=dup;
  if(prep.grid&&stride>1){const d=decimateGrid(prep.g,prep.grid,stride);info.geo=d;info.index=d.index.array;info.triCount=d.index.count/3;}
  return info;
}
function copyFlatColor(src,dst){
  const c=src.attributes.color;if(!c)return;
  const n=dst.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.getX(0);a[i*3+1]=c.getY(0);a[i*3+2]=c.getZ(0);}
  dst.setAttribute('color',new THREE.BufferAttribute(a,3));
}
function analyse(g){
  const col=g.attributes.color;let uniform=true;const avg=[1,1,1];
  if(col){
    let r=0,gg=0,b=0;const r0=col.getX(0),g0=col.getY(0),b0=col.getZ(0);
    for(let i=0;i<col.count;i++){const x=col.getX(i),y=col.getY(i),z=col.getZ(i);r+=x;gg+=y;b+=z;
      if(uniform&&(Math.abs(x-r0)>.004||Math.abs(y-g0)>.004||Math.abs(z-b0)>.004))uniform=false;}
    avg[0]=r/col.count;avg[1]=gg/col.count;avg[2]=b/col.count;
  }
  const index=g.index?g.index.array:null;
  return{geo:g,uniform,avg,bake:!!(col&&!uniform&&g.attributes.uv),index,triCount:(index?index.length:g.attributes.position.count)/3};
}

/** Rasterise vertex colour × diffuse map into the geometry's own UV square. */
function makeBaker(renderer){
  const size=128;
  const rt=new THREE.WebGLRenderTarget(size,size,{depthBuffer:false});
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const mat=new THREE.ShaderMaterial({
    uniforms:{map:{value:null},useMap:{value:0},mapXf:{value:new THREE.Matrix3()}},
    vertexColors:true,side:THREE.DoubleSide,depthTest:false,depthWrite:false,
    vertexShader:`varying vec3 vC;varying vec2 vUv;void main(){vC=color;vUv=uv;gl_Position=vec4(uv*2.0-1.0,0.0,1.0);}`,
    fragmentShader:`uniform sampler2D map;uniform float useMap;uniform mat3 mapXf;varying vec3 vC;varying vec2 vUv;
      vec3 toSRGB(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));}
      void main(){vec3 c=vC;if(useMap>0.5)c*=texture2D(map,(mapXf*vec3(vUv,1.0)).xy).rgb;gl_FragColor=vec4(toSRGB(clamp(c,0.0,1.0)),1.0);}`,
  });
  const scene=new THREE.Scene();const mesh=new THREE.Mesh(new THREE.BufferGeometry(),mat);mesh.frustumCulled=false;scene.add(mesh);
  const px=new Uint8Array(size*size*4);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');
  return{
    async bake(geo,avg,map){
      mesh.geometry=geo;
      mat.uniforms.map.value=map||null;mat.uniforms.useMap.value=map?1:0;
      if(map){map.updateMatrix();mat.uniforms.mapXf.value.copy(map.matrix);}
      const prevRT=renderer.getRenderTarget(),prevClear=renderer.getClearColor(new THREE.Color()),prevAlpha=renderer.getClearAlpha(),prevTM=renderer.toneMapping;
      renderer.toneMapping=THREE.NoToneMapping;
      // Clear to the average colour so filtering at the UV border never pulls in black.
      const a=avg;renderer.setRenderTarget(rt);renderer.setClearColor(new THREE.Color(lin2srgb(a[0]),lin2srgb(a[1]),lin2srgb(a[2])),1);renderer.clear();
      renderer.render(scene,cam);
      renderer.readRenderTargetPixels(rt,0,0,size,size,px);
      renderer.setRenderTarget(prevRT);renderer.setClearColor(prevClear,prevAlpha);renderer.toneMapping=prevTM;
      // Flip rows: GL reads bottom-up, PNG is top-down (USD's v=0 is the bottom row).
      const img=ctx.createImageData(size,size);
      for(let y=0;y<size;y++)img.data.set(px.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4);
      ctx.putImageData(img,0,0);
      return pngBytes(canvas);
    },
    dispose(){rt.dispose();mat.dispose();},
  };
}
async function pngBytes(canvas){const b=await new Promise(r=>canvas.toBlob(r,'image/png'));return new Uint8Array(await b.arrayBuffer());}
function imageCanvas(image,max=512){
  const s=Math.min(1,max/Math.max(image.width,image.height));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*s));c.height=Math.max(1,Math.round(image.height*s));
  c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c;
}

/**
 * Exports `group` (the bouquet) as a USDZ Blob, real-world size, standing on the floor.
 * opts.renderer: reuse an existing WebGLRenderer for texture baking (recommended: stage.renderer).
 * opts.height: real height in metres (default .45). opts.backfaces: mirror double-sided parts (default true).
 * opts.budget: rough triangle budget; petals/leaves are simplified (and, last, made one-sided) until it fits.
 */
export async function bouquetToUSDZ(group,{renderer=null,height=.45,backfaces=true,budget=170000}={}){
  const t0=performance.now();
  const ownRenderer=!renderer;
  if(ownRenderer)renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:false});
  const baker=makeBaker(renderer);
  group.updateMatrixWorld(true);_inv.copy(group.matrixWorld).invert();

  const buckets=new Map();      // material key → {mat, parts:[{info,matrix}]}
  const bakedTex=new Map();     // geometry+map → texture id
  const texFiles={};let texId=0;
  const mapTex=new Map();       // map texture → texture id (plain maps: paper, satin, leaf)

  const matProps=m=>({
    roughness:m.roughness??.6,metalness:m.metalness??0,
    clearcoat:m.clearcoat||0,clearcoatRoughness:m.clearcoatRoughness??.3,
    // Glass (transmission) has no USD preview equivalent: make it a faint clear surface.
    opacity:m.transmission>0?Math.min(m.transparent?m.opacity:1,.28):m.transparent?m.opacity:1,
    double:m.side===THREE.DoubleSide,
  });
  const quant=(x,l=24)=>Math.round(Math.min(1,Math.max(0,x))*l)/l;

  async function texForMap(map){
    if(mapTex.has(map))return mapTex.get(map);
    const id='tex'+(texId++);
    texFiles[id]=await pngBytes(imageCanvas(map.image,512));
    const t={id,wrapS:map.wrapS,wrapT:map.wrapT,repeat:map.repeat.clone(),offset:map.offset.clone()};
    mapTex.set(map,t);return t;
  }
  async function texForBake(info,map){
    const k=info.bakeGeo.uuid+'|'+(map?map.uuid:'');
    if(bakedTex.has(k))return bakedTex.get(k);
    const id='tex'+(texId++);
    texFiles[id]=await baker.bake(info.bakeGeo,info.avg,map);
    const t={id,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping,repeat:new THREE.Vector2(1,1),offset:new THREE.Vector2()};
    bakedTex.set(k,t);return t;
  }
  async function add(mesh,info,matrix,instColor){
    const m=mesh.material,props=matProps(m);
    let tex=null;const col=[m.color?m.color.r:1,m.color?m.color.g:1,m.color?m.color.b:1];
    if(instColor){col[0]*=instColor.r;col[1]*=instColor.g;col[2]*=instColor.b;}
    if(info.bake){tex=await texForBake(info,m.map);}
    else{
      if(info.geo.attributes.color){col[0]*=info.avg[0];col[1]*=info.avg[1];col[2]*=info.avg[2];}
      if(m.map&&m.map.image)tex=await texForMap(m.map);
    }
    const c=col.map(x=>quant(x));
    const key=[tex?tex.id:'-',info.dup?'d':'s',c.join(','),props.roughness.toFixed(2),props.metalness.toFixed(2),props.clearcoat.toFixed(2),props.opacity.toFixed(2),props.double].join('|');
    if(!buckets.has(key))buckets.set(key,{tex,color:c,props,parts:[]});
    buckets.get(key).parts.push({info,matrix:matrix.clone()});
  }

  const meshes=[];group.traverseVisible(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.material&&!Array.isArray(o.material))meshes.push(o);});
  // ── plan: how much detail each source geometry can keep within the triangle budget ──
  const usage=new Map();const im=new THREE.Matrix4();
  const live=(mesh,i)=>{mesh.getMatrixAt(i,im);return Math.abs(im.determinant())>1e-15;};
  for(const mesh of meshes){
    let u=usage.get(mesh.geometry);
    if(!u){u={prep:prepare(mesh.geometry),inst:0,double:false};usage.set(mesh.geometry,u);}
    const pr=matProps(mesh.material);u.double=u.double||pr.double&&pr.opacity>=1;
    if(mesh.isInstancedMesh){for(let i=0;i<mesh.count;i++)if(live(mesh,i))u.inst++;}else u.inst++;
  }
  const baseTris=u=>u.prep.g.index?u.prep.g.index.count/3:u.prep.g.attributes.position.count/3;
  const cost=u=>u.inst*(u.prep.grid?gridTris(u.prep.grid,u.stride):baseTris(u))*(u.dup?2:1);
  for(const u of usage.values()){u.stride=u.prep.grid?2:1;u.dup=backfaces&&u.double&&!u.prep.closed;u.fixed=false;}
  for(let guard=0;guard<200;guard++){
    let total=0,worst=null;
    for(const u of usage.values()){const c=cost(u);total+=c;if(!u.fixed&&(!worst||c>cost(worst)))worst=u;}
    if(total<=budget||!worst)break;
    const g=worst.prep.grid;
    if(g&&worst.stride<4&&gridTris(g,worst.stride+1)<gridTris(g,worst.stride))worst.stride++;
    else if(worst.dup)worst.dup=false;
    else worst.fixed=true;
  }
  for(const u of usage.values())u.info=makeInfo(u.prep,u.stride,u.dup);

  for(const mesh of meshes){
    const info=usage.get(mesh.geometry).info;
    const base=_m.copy(_inv).multiply(mesh.matrixWorld).clone();
    if(mesh.isInstancedMesh){
      for(let i=0;i<mesh.count;i++){
        if(!live(mesh,i))continue;                                  // hidden (zero-scaled) instance
        const full=base.clone().multiply(im);
        let ic=null;if(mesh.instanceColor){mesh.getColorAt(i,_c);ic=_c.clone();}
        await add(mesh,info,full,ic);
      }
    }else await add(mesh,info,base,null);
  }

  // Bounds → real-world scale, feet on the floor.
  const box=new THREE.Box3();
  for(const b of buckets.values())for(const p of b.parts){const pos=p.info.geo.attributes.position;
    // Sample a few vertices per part; cheap and good enough for the bounds.
    const step=Math.max(1,Math.floor(pos.count/12));
    for(let i=0;i<pos.count;i+=step)box.expandByPoint(_v.fromBufferAttribute(pos,i).applyMatrix4(p.matrix));}
  const S=height/Math.max(1e-6,box.max.y-box.min.y),Y0=box.min.y;

  // ── write USDA ──
  const out=[];
  out.push(`#usda 1.0
(
	customLayerData = {
		string creator = "Daily Nesa"
	}
	defaultPrim = "Root"
	metersPerUnit = 1
	upAxis = "Y"
)

def Xform "Root"
{
	def Scope "Scenes" (
		kind = "sceneLibrary"
	)
	{
		def Xform "Scene" (
			customData = {
				bool preliminary_collidesWithEnvironment = 0
				string sceneName = "Scene"
			}
			sceneName = "Scene"
		)
		{
		token preliminary:anchoring:type = "plane"
		token preliminary:planeAnchoring:alignment = "horizontal"
`);
  const mats=[];let objN=0,triTotal=0;const detail=[];
  for(const b of buckets.values()){
    const mid=mats.length;mats.push(b);
    const P=[],N=[],U=[],I=[];let vBase=0;
    const hasUV=!!b.tex;
    const passes=b.props.double&&b.props.opacity>=1&&b.parts[0].info.dup?[1,-1]:[1];
    for(const side of passes){
      for(const p of b.parts){
        const g=p.info.geo,pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv;
        _nm.getNormalMatrix(p.matrix);
        const flip=(p.matrix.determinant()<0)!==(side<0);
        for(let i=0;i<pos.count;i++){
          _v.fromBufferAttribute(pos,i).applyMatrix4(p.matrix);
          P.push(`(${q4(_v.x*S)},${q4((_v.y-Y0)*S)},${q4(_v.z*S)})`);
          _n.fromBufferAttribute(nor,i).applyMatrix3(_nm).normalize().multiplyScalar(side);
          N.push(`(${q2(_n.x)},${q2(_n.y)},${q2(_n.z)})`);
          if(hasUV)U.push(uv?`(${q4(uv.getX(i))},${q4(uv.getY(i))})`:'(0,0)');
        }
        const idx=p.info.index,cnt=idx?idx.length:pos.count;
        for(let k=0;k<cnt;k+=3){
          const a=vBase+(idx?idx[k]:k),bb=vBase+(idx?idx[k+1]:k+1),c=vBase+(idx?idx[k+2]:k+2);
          if(flip)I.push(a,c,bb);else I.push(a,bb,c);
        }
        vBase+=pos.count;
      }
    }
    const tris=I.length/3;triTotal+=tris;detail.push([tris,b.parts.length,b.tex?b.tex.id:b.color.join(',')]);
    out.push(`
		def Xform "Object_${objN}" (
			prepend apiSchemas = ["MaterialBindingAPI"]
		)
		{
			rel material:binding = </Materials/Material_${mid}>

			def Mesh "Geometry"
			{
				int[] faceVertexCounts = [${new Array(tris).fill(3).join(',')}]
				int[] faceVertexIndices = [${I.join(',')}]
				normal3f[] normals = [${N.join(',')}] (
					interpolation = "vertex"
				)
				point3f[] points = [${P.join(',')}]
${hasUV?`				texCoord2f[] primvars:st = [${U.join(',')}] (
					interpolation = "vertex"
				)
`:''}				uniform token subdivisionScheme = "none"
${b.props.double&&passes.length===1?`				uniform bool doubleSided = 1
`:''}			}
		}
`);
    objN++;
  }
  out.push(`
		}
	}
}

def "Materials"
{
`);
  const wrap=w=>w===THREE.RepeatWrapping?'repeat':w===THREE.MirroredRepeatWrapping?'mirror':'clamp';
  mats.forEach((b,i)=>{
    const n=`Material_${i}`,c=`(${b.color.join(', ')})`,pr=b.props;
    const diffuse=b.tex?`color3f inputs:diffuseColor.connect = </Materials/${n}/Texture_${i}_diffuse.outputs:rgb>`:`color3f inputs:diffuseColor = ${c}`;
    out.push(`
	def Material "${n}"
	{
		def Shader "PreviewSurface"
		{
			uniform token info:id = "UsdPreviewSurface"
			${diffuse}
			float inputs:roughness = ${pr.roughness}
			float inputs:metallic = ${pr.metalness}
			float inputs:opacity = ${pr.opacity}
			float inputs:clearcoat = ${pr.clearcoat}
			float inputs:clearcoatRoughness = ${pr.clearcoatRoughness}
			int inputs:useSpecularWorkflow = 0
			token outputs:surface
		}

		token outputs:surface.connect = </Materials/${n}/PreviewSurface.outputs:surface>
${b.tex?`
		def Shader "PrimvarReader_diffuse"
		{
			uniform token info:id = "UsdPrimvarReader_float2"
			float2 inputs:fallback = (0.0, 0.0)
			token inputs:varname = "st"
			float2 outputs:result
		}

		def Shader "Transform2d_diffuse"
		{
			uniform token info:id = "UsdTransform2d"
			token inputs:in.connect = </Materials/${n}/PrimvarReader_diffuse.outputs:result>
			float inputs:rotation = 0
			float2 inputs:scale = (${b.tex.repeat.x}, ${b.tex.repeat.y})
			float2 inputs:translation = (${b.tex.offset.x}, ${b.tex.offset.y})
			float2 outputs:result
		}

		def Shader "Texture_${i}_diffuse"
		{
			uniform token info:id = "UsdUVTexture"
			asset inputs:file = @textures/${b.tex.id}.png@
			float2 inputs:st.connect = </Materials/${n}/Transform2d_diffuse.outputs:result>
			float4 inputs:scale = (${b.color.join(', ')}, 1.0)
			token inputs:sourceColorSpace = "sRGB"
			token inputs:wrapS = "${wrap(b.tex.wrapS)}"
			token inputs:wrapT = "${wrap(b.tex.wrapT)}"
			float outputs:r
			float outputs:g
			float outputs:b
			float3 outputs:rgb
		}
`:''}
	}
`);
  });
  out.push(`}
`);

  const files={'model.usda':strToU8(out.join(''))};
  out.length=0;
  for(const id in texFiles)files[`textures/${id}.png`]=texFiles[id];
  // USDZ: stored (no compression), every file's data 64-byte aligned.
  let offset=0;
  for(const name in files){
    const file=files[name];offset+=30+name.length;
    const mod=offset&63;let pad=0;
    if(mod!==0){pad=64-mod;if(pad<4)pad+=64;}       // extra field needs ≥4 bytes (2 id + 2 len)
    if(pad){files[name]=[file,{extra:{12345:new Uint8Array(pad-4)}}];offset+=pad;}
    offset+=file.length;
  }
  const zip=zipSync(files,{level:0});

  baker.dispose();
  if(ownRenderer){renderer.dispose();renderer.forceContextLoss?.();}
  const blob=new Blob([zip],{type:'model/vnd.usdz+zip'});
  blob.stats={ms:Math.round(performance.now()-t0),bytes:zip.length,tris:triTotal,objects:objN,textures:Object.keys(texFiles).length,detail:detail.sort((a,b)=>b[0]-a[0])};
  return blob;
}

export function arSupported(){
  try{return document.createElement('a').relList.supports('ar');}catch{return false;}
}

/** Opens the model in AR Quick Look on iPhone/iPad; elsewhere downloads the .usdz. */
export function openARQuickLook(blob,name='daily-nesa.usdz'){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  if(arSupported()){
    a.rel='ar';
    a.appendChild(document.createElement('img'));     // Quick Look requires an <img> child
  }else a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(()=>{a.remove();URL.revokeObjectURL(url);},60000);
}
