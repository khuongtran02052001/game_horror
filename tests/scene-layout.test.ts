import {batchStaticMeshes} from '../src/render-budget.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {HorrorScene} from '../src/scene.ts';
import {CompatibleScene} from '../src/scene-compatible.ts';
import {rooms,doors,houseWalk,safeDoorSet,roomAt} from '../src/house.ts';
import type {Block} from '../src/fpv.ts';

for(const [mode,Class] of [['optimized',HorrorScene],['compatible',CompatibleScene]] as const)test(mode+' house geometry assembly builds all evidence targets and gated routes are navigable',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/assets/manifest.json',import.meta.url),'utf-8'));
 const modelIds=new Set(manifest.filter((a:{model?:string})=>a.model).map((a:{id:string})=>a.id));
 const mockContext={fillRect(){},strokeRect(){},fillText(){},translate(){},rotate(){},measureText(s:string){return {width:s.length*12};},createRadialGradient(){return {addColorStop(){}}}};
 const previous=globalThis.document;
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement(){return {width:0,height:0,getContext(){return mockContext;}};}}});
 try{
  // Real Three.js scene geometry, with the GPU renderer and glTF assets stubbed only for this headless layout test.
  const scene:any=Object.create(Class.prototype),mat=new T.MeshStandardMaterial();
  const placements:{id:string;x:number;y:number;z:number;size:T.Vector3}[]=[];
  Object.assign(scene,{built:false,house:new T.Group(),bank:{model(id:string,x:number,y:number,z:number,w:T.Vector3,yaw:number){assert.ok(modelIds.has(id),'Missing '+id);placements.push({id,x,y,z,size:w.clone()});const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;g.add(new T.Mesh(new T.BoxGeometry(w.x,w.y,w.z),mat));return g;}},wood:mat,wall:mat,floor:mat,wet:mat,facade:mat,roofMetal:mat,roofClay:mat,moss:mat,soil:mat,dampWall:mat,silk:mat,floorWood:mat,reflectors:[],lockedModels:new Map(),dark:mat,iron:mat,cloth:mat,linen:mat,masonry:mat,water:mat,shadowTex:new T.Texture(),gates:[],curtains:[],rains:[],ripples:[],lamps:[],blocks:[],targets:[],chairs:[]});
  scene.build();
  const invite=placements.find(p=>p.id==='stitch_red_invitation')!,entry=doors.find(d=>d.a===0&&d.b===1)!;
  assert.ok(invite.x+invite.size.x/2<entry.from && Math.abs(invite.z-entry.line)<.22,'invitation must be mounted outside the entry door opening');
  const vase=placements.find(p=>p.id==='ceramic_vase_01' && roomAt(p.x,p.z)===1)!;
  const onConsole=placements.some(p=>p.id==='chinese_console_table'
    && Math.abs(p.x-vase.x)<(p.size.x-vase.size.x)/2 && Math.abs(p.z-vase.z)<(p.size.z-vase.size.z)/2
    && Math.abs((p.y+p.size.y)-vase.y)<.012);
  assert.ok(onConsole,'dining-room vase must sit on its support, not hang beside the cabinet');
  const beforeTargets=scene.targets.map((t:T.Mesh)=>t.position.clone());
  const pivots=scene.gates.flatMap((g:any)=>g.pivots);
  const pivotParents=pivots.map((p:T.Group)=>p.parent);
  if(mode==='optimized'){const stats=batchStaticMeshes(scene.house);console.log('Actual static house batch',JSON.stringify(stats));assert.ok(stats.before>500&&stats.after<stats.before*.34);assert.equal(stats.trianglesBefore,stats.trianglesAfter);}
  assert.deepEqual(scene.targets.map((t:T.Mesh)=>t.position),beforeTargets);
  assert.deepEqual(pivots.map((p:T.Group)=>p.parent),pivotParents);
  assert.equal(scene.gates.length,doors.length);assert.equal(scene.targets.length,30);assert.ok(scene.house.children.length>150);
  for(const r of rooms)assert.ok(houseWalk(...r.spawn,scene.blocks,safeDoorSet([0,1,2,3,4])),'blocked spawn '+r.name);
  function reachable(start:[number,number],endRoom:number,finished:number[]){
   const open=safeDoorSet(finished),step=.16;
   const [sx,sz]=start;const q:[[number,number]]|[number,number][]=[[0,0]],seen=new Set(['0,0']);
   for(let i=0;i<q.length;i++){const [a,b]=q[i];const x=sx+a*step,z=sz+b*step;if(roomAt(x,z)===endRoom)return true;
    for(const [da,db]of [[1,0],[-1,0],[0,1],[0,-1]]){const aa=a+da,bb=b+db,k=aa+','+bb;if(seen.has(k))continue;seen.add(k);if(houseWalk(sx+aa*step,sz+bb*step,scene.blocks as Block[],open))q.push([aa,bb]);}
   }return false;
  }
  scene.house.updateMatrixWorld(true);
  for(const target of scene.targets as T.Mesh[]){
   const r=rooms[target.userData.room];let possible=false;
   const others=scene.targets.filter((t:T.Mesh)=>t.userData.room===r.id);
   for(let x=r.minX+.31;x<r.maxX-.31&&!possible;x+=.20)for(let z=r.minZ+.31;z<r.maxZ-.31&&!possible;z+=.20){
    if(!houseWalk(x,z,scene.blocks,safeDoorSet([0,1,2,3,4])))continue;
    const origin=new T.Vector3(x,1.65,z),delta=target.position.clone().sub(origin);
    if(delta.length()>2.7)continue;const ray=new T.Raycaster(origin,delta.normalize(),0,2.75);
    if(ray.intersectObjects(others,false)[0]?.object===target)possible=true;
   }
   assert.ok(possible,'target not reachable '+r.name+' id '+target.userData.id);
  }
  for(let i=0;i<5;i++){const done=Array.from({length:i+1},(_,j)=>j);assert.ok(reachable(rooms[i].spawn,i+1,done),'blocked route '+i+'→'+(i+1));}
 }finally{if(previous===undefined)delete (globalThis as any).document;else Object.defineProperty(globalThis,'document',{configurable:true,value:previous});}
});
