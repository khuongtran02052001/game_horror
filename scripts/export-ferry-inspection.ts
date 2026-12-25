/** Exports actual modular ferry geometry/asset transforms for CPU art-QA, never a WebGL screenshot. */
import * as T from 'three';
import {FerryStage,FERRY_ORIGIN} from '../src/history-stage.ts';
import {films} from '../src/films.ts';
import {writeFileSync} from 'node:fs';
const placements:{id:string,group:T.Group,dimensions:number[]}[]=[];
const bank:any={material(id:string,_x:number,_y:number,color:number){return new T.MeshStandardMaterial({name:id,color,roughness:.75});},model(id:string,x:number,y:number,z:number,d:T.Vector3,yaw=0){const group=new T.Group();group.position.set(x,y,z);group.rotation.y=yaw;placements.push({id,group,dimensions:d.toArray()});return group;}};
const stage=new FerryStage(bank);const vec=new T.Vector3(),mx=new T.Matrix4();
const modelVisible=(o:T.Object3D)=>{let n:T.Object3D|null=o;while(n){if(!n.visible)return false;n=n.parent;}return true;};
const results=[];
for(const era of ['ferry1968','ferryPresent'] as const){
 stage.set(era,.85,0);stage.root.updateMatrixWorld(true);const meshes:any[]=[],lights:any[]=[];
 stage.root.traverse(o=>{
  if(!modelVisible(o))return;
  if(o instanceof T.Mesh){
   const mat=Array.isArray(o.material)?o.material[0]:o.material;
   if(mat instanceof T.MeshBasicMaterial||mat instanceof T.ShaderMaterial)return;
   const g=o.geometry,p=g.attributes.position,u=g.attributes.uv;if(!p)return;
   const m=mat as T.MeshStandardMaterial,indices=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);
   let co:number[]=[],idx:number[]=[],uv:number[]=[];
   const instanceCount=o instanceof T.InstancedMesh?o.count:1;
   for(let k=0;k<instanceCount;k++){
    if(o instanceof T.InstancedMesh){o.getMatrixAt(k,mx);if(mx.elements[0]===0&&mx.elements[5]===0&&mx.elements[10]===0)continue;mx.premultiply(o.matrixWorld);}else mx.copy(o.matrixWorld);
    const offset=co.length/3;for(let i=0;i<p.count;i++){vec.fromBufferAttribute(p,i).applyMatrix4(mx);co.push(vec.x-FERRY_ORIGIN,vec.y,vec.z);}for(const i of indices)idx.push(i+offset);if(u)uv.push(...Array.from(u.array));
   }
   meshes.push({name:o.name,type:g.type,positions:co,indices:idx,uv:u?uv:null,material:m.name||('material_'+m.color.getHexString()),color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness});
  }else if(o instanceof T.PointLight){const p=o.getWorldPosition(new T.Vector3());lights.push({pos:[p.x-FERRY_ORIGIN,p.y,p.z],power:o.intensity,color:o.color.toArray()});}
 });
 const models=placements.filter(x=>modelVisible(x.group)).map(x=>{const p=x.group.getWorldPosition(new T.Vector3());return {id:x.id,pos:[p.x-FERRY_ORIGIN,p.y,p.z],dimensions:x.dimensions,yaw:x.group.rotation.y};});
 const shot=films.find(x=>x.id==='chapter-3')!.shots.find(s=>s.era===era)!;
 for(const a of shot.actors||[]){models.push({id:'stitch_'+a.id,pos:[a.from[0]-FERRY_ORIGIN,a.from[1],a.from[2]],dimensions:[.55,1.57,.30],yaw:a.yaw});}
 const camera={from:[shot.from[0]-FERRY_ORIGIN,shot.from[1],shot.from[2]],look:[shot.look[0]-FERRY_ORIGIN,shot.look[1],shot.look[2]],fov:shot.fov};
 results.push({era,meshes,lights,models,camera});
}
writeFileSync(process.argv[2]||'/tmp/minh-hon-ferry-qa.json',JSON.stringify(results));
console.log(results.map(x=>[x.era,x.meshes.length,x.models.length]));
