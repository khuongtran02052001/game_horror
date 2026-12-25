import * as T from 'three';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
export type DistantAsset={path:string;ranges:{mesh:number;primitive:number;first:number;count:number;source:number;error:number}[]};
// Share all vertex buffers with the source; an instance selects its own index
// view without altering previews, other placements or the original geometry.
export function makeDistantGeometry(g:T.BufferGeometry,index:Uint32Array){
 if(!g.index||!g.attributes.position||index.length%3!==0||index.length===0||index.length>=g.index.count)return null;
 const n=g.attributes.position.count;
 for(const i of index)if(i>=n)return null;
 const copy=new T.BufferGeometry();
 for(const [name,attr] of Object.entries(g.attributes))copy.setAttribute(name,attr);
 copy.setIndex(new T.Uint32BufferAttribute(index,1));
 copy.boundingBox=g.boundingBox;copy.boundingSphere=g.boundingSphere;
 return copy;
}
export function prepareDistant(file:GLTF,asset:DistantAsset,buffer:ArrayBuffer,install:(full:T.BufferGeometry,simple:T.BufferGeometry)=>void){
 if(buffer.byteLength%4)return;
 const indices=new Uint32Array(buffer),ranges=new Map(asset.ranges.map(r=>[r.mesh+':'+r.primitive,r]));
 const seen=new Set<T.BufferGeometry>();
 file.scene.traverse(o=>{
  if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||o.geometry.groups.length||seen.has(o.geometry))return;
  const ref=file.parser.associations.get(o) as {meshes?:number;primitives?:number}|undefined;
  if(!ref)return;const r=ranges.get(ref.meshes+':'+ref.primitives);
  if(!r||r.first<0||r.count<=0||r.first+r.count>indices.length||r.source!==o.geometry.index?.count)return;
  const simple=makeDistantGeometry(o.geometry,indices.subarray(r.first,r.first+r.count));if(!simple)return;
  seen.add(o.geometry);install(o.geometry,simple);
 });
}
