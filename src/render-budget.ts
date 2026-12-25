import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export type Tier=0|1|2;
export type FpsCap=30|60|120;
export const profiles=[
 {name:'Thấp',maxPixels:1_100_000,maxRatio:.88,shadow:768,shadowMs:300,lights:4,rain:.45,decorDistance:11,reflection:false},
 {name:'Trung bình',maxPixels:2_040_000,maxRatio:1.2,shadow:1024,shadowMs:160,lights:7,rain:.7,decorDistance:13,reflection:false},
 {name:'Cao',maxPixels:3_650_000,maxRatio:1.5,shadow:2048,shadowMs:80,lights:12,rain:1,decorDistance:16,reflection:true},
] as const;
export const selectedTier=(quality:number):Tier=>quality<=.85&&quality!==0?0:quality>=1.5?2:1;
export function renderRatio(w:number,h:number,dpr:number,tier:Tier,scale=1){
 const p=profiles[tier];return Math.min(dpr,p.maxRatio,Math.sqrt(p.maxPixels/Math.max(1,w*h)))*Math.min(1,Math.max(.62,scale));
}
export class FrameGovernor{
 tier:Tier=1;scale=1;auto=true;private slow=0;private stable=0;private samples=0;private sum=0;
 setQuality(q:number){this.auto=q===0;this.tier=selectedTier(q);this.scale=1;this.slow=this.stable=this.samples=this.sum=0;}
 sample(ms:number,cap:FpsCap){if(!this.auto||ms>250||ms<=0)return false;
  this.samples++;this.sum+=ms;if(this.samples<Math.max(12,Math.round(cap*.75)))return false;
  const avg=this.sum/this.samples;this.sum=this.samples=0;const target=1000/cap;
  if(avg>target*1.22){this.slow++;this.stable=0;}else if(avg<target*1.09){this.stable++;this.slow=0;}else this.slow=this.stable=0;
  if(this.slow>=2){this.slow=0;if(this.scale>.71){this.scale=Math.max(.62,this.scale-.12);return true;}if(this.tier>0){this.tier=(this.tier-1) as Tier;this.scale=.88;return true;}}
  if(this.stable>=10){this.stable=0;if(this.scale<.99){this.scale=Math.min(1,this.scale+.06);return true;}if(this.tier<1){this.tier=1;this.scale=.85;return true;}}
  return false;
 }
}
export const frameDue=(now:number,last:number,cap:number)=>now-last>=1000/cap-1.4;
export const triangleCount=(g:T.BufferGeometry)=>(g.index?.count??g.attributes.position.count)/3;
export type BatchStats={before:number;after:number;trianglesBefore:number;trianglesAfter:number};
/** Only explicitly tagged boxes, grouped by parent and local 4m cell, same material,
 * geometry format and shadow flags. Door leaf pivots stay independent. */
export function batchStaticMeshes(root:T.Object3D):BatchStats{
 const groups=new Map<string,T.Mesh[]>();let before=0,trianglesBefore=0;
 root.traverse(o=>{
  if(!(o instanceof T.Mesh)||!o.userData.staticBatch||Array.isArray(o.material)||o.material.transparent||!o.parent||o.children.length)return;
  before++;trianglesBefore+=triangleCount(o.geometry);
  const g=o.geometry,attrs=Object.entries(g.attributes as Record<string,T.BufferAttribute|T.InterleavedBufferAttribute>).map(([n,a])=>n+':'+a.itemSize+':'+a.normalized).sort().join(',');
  const p=o.position,cell=[Math.floor(p.x/4),Math.floor(p.z/4)].join(',');
  const key=[o.parent.uuid,o.material.uuid,cell,!!g.index,attrs,o.castShadow,o.receiveShadow].join('|');
  const a=groups.get(key)||[];a.push(o);groups.set(key,a);
 });
 let after=before,trianglesAfter=trianglesBefore;
 for(const meshes of groups.values()){if(meshes.length<2)continue;
  const parent=meshes[0].parent!,geos=meshes.map(m=>{m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix);});
  const merged=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());if(!merged)continue;
  merged.computeBoundingBox();merged.computeBoundingSphere();const out=new T.Mesh(merged,meshes[0].material);
  out.castShadow=meshes[0].castShadow;out.receiveShadow=meshes[0].receiveShadow;out.name='Static timber/masonry batch';out.userData.batched=meshes.length;
  parent.add(out);for(const m of meshes){parent.remove(m);m.geometry.dispose();}
  after-=meshes.length-1;trianglesAfter+=triangleCount(merged)-meshes.reduce((a,m)=>a+triangleCount(m.geometry),0);
 }
 return {before,after,trianglesBefore,trianglesAfter};
}
export function throttleReflection(reflector:T.Mesh,minMs=75){
 const original=reflector.onBeforeRender;let last=-Infinity;
 reflector.onBeforeRender=function(...args){const now=performance.now();if(now-last<minMs)return;last=now;original.apply(this,args);};
}
