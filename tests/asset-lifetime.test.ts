import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AssetBank} from '../src/assets-compatible.ts';
import {AssetLifetime} from '../src/asset-lifetime.ts';
import {loadPackedModel} from '../src/packed-loader.ts';

const root=new URL('../public/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('assets-packed/manifest.json',root),'utf8'));
function globals(values:Record<string,unknown>){
 const prev=new Map(Object.keys(values).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,value] of Object.entries(values))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value});
 return ()=>{for(const [k,desc] of prev){if(desc)Object.defineProperty(globalThis,k,desc);else delete (globalThis as any)[k];}};
}
function meshList(root:T.Object3D){const meshes:T.Mesh[]=[];root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)});return meshes;}

// Same placement as the shipped v0.7.3 compatible branch, used as visual baseline.
function before(scene:T.Group,dimensions:T.Vector3){
 const obj=cloneSkeleton(scene),box=new T.Box3().setFromObject(obj);
 const mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());obj.position.set(-mid.x,-box.min.y,-mid.z);
 const group=new T.Group();group.add(obj);group.scale.set(dimensions.x/Math.max(size.x,.001),dimensions.y/Math.max(size.y,.001),dimensions.z/Math.max(size.z,.001));
 const place=new T.Group();place.add(group);place.position.set(1,2,3);place.rotation.y=.31;return place;
}
test('real static props and skinned actor: unchanged placement, independent bones and preview materials; only one fit per template',async()=>{
 const ids=['stitch_signal_box','stitch_carved_seal','stitch_lan'];
 const entries=manifest.filter((a:any)=>ids.includes(a.id)),fetchBlob=globalThis.fetch;
 let bounds=0,closed=0;
 class Bitmap{width=16;height=16;close(){closed++;}}
 const revert=globals({self:globalThis,location:{href:'minhhon://game/'},ImageBitmap:Bitmap,createImageBitmap:async()=>new Bitmap(),
  ProgressEvent:globalThis.ProgressEvent??class{constructor(type:string,data:object){Object.assign(this,{type,...data});}},
  fetch:async(input:any,init:RequestInit)=>{
   const u=String(input.url??input);if(u.startsWith('blob:'))return fetchBlob(input,init);
   if(u==='/assets-packed/manifest.json')return Response.json(entries);
   const url=new URL(u);assert.equal(url.protocol,'minhhon:');return new Response(readFileSync(new URL(url.pathname.slice(1),root)));
  }});
 const real=T.Box3.prototype.setFromObject;
 T.Box3.prototype.setFromObject=function(...args){bounds++;return real.apply(this,args);};
 const bank=new AssetBank();
 try{
  const progress:number[]=[];await bank.load(n=>progress.push(n));assert.deepEqual(progress,[0,1,2,3]);assert.equal(bounds,3);
  const dimensions=new T.Vector3(1.3,.85,1.2);
  for(const id of ids){
   const source=(bank as any).models.get(id).scene as T.Group;
   const baseline=before(source,dimensions),count=bounds;
   const single=bank.model(id,1,2,3,dimensions,.31),again=bank.model(id,1,2,3,dimensions,.31);
   const p=bank.preview(id);
   assert.equal(bounds,count);
   baseline.updateMatrixWorld(true);single.updateMatrixWorld(true);
   const bm=meshList(baseline),sm=meshList(single),am=meshList(again),pm=meshList(p);
   assert.deepEqual(sm.map(m=>m.name),bm.map(m=>m.name));
   for(let i=0;i<sm.length;i++){
    assert.deepEqual(sm[i].matrixWorld.elements,bm[i].matrixWorld.elements,id);
    assert.equal(sm[i].geometry,bm[i].geometry);assert.equal(sm[i].material,am[i].material);
    assert.notEqual(sm[i].material,pm[i].material);assert.notEqual(sm[i],am[i]);
    if(sm[i] instanceof T.SkinnedMesh){
     const a=sm[i] as T.SkinnedMesh,b=am[i] as T.SkinnedMesh;
     assert.notEqual(a.skeleton,b.skeleton);assert.notEqual(a.skeleton.bones[0],b.skeleton.bones[0]);
    }
    for(const m of Array.isArray(pm[i].material)?pm[i].material:[pm[i].material])m.dispose();
   }
  }
  if(process.env.MINH_HON_ASSET_BENCH){
   const ids2=ids.slice(0,2),sources=ids2.map(id=>(bank as any).models.get(id).scene as T.Group);
   function run(optimized:boolean){const start=performance.now();let count=0;for(let j=0;j<120;j++){
    const v=optimized?bank.model(ids2[j%2],1,2,3,dimensions,.31):before(sources[j%2],dimensions);
    count+=v.children[0].children[0].children.length;
   }assert.ok(count>0);return performance.now()-start;}
   // Warm both paths, alternate order, report medians; timing is not a CI assertion.
   run(true);run(false);const old:number[]=[],updated:number[]=[];
   for(let i=0;i<11;i++){if(i%2){updated.push(run(true));old.push(run(false));}else{old.push(run(false));updated.push(run(true));}}
   const median=(a:number[])=>a.sort((x,y)=>x-y)[5].toFixed(1);
   console.log('Asset CPU benchmark: 120 placements (2 real props), median of 11; old='+median(old)+'ms, cached='+median(updated)+'ms. No GPU or bitmap decode timing.');
  }
  const scene=new T.Scene(),prop=bank.model(ids[0],0,0,0,dimensions),owned=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
  scene.add(prop,owned);let templateFreed=0,instanceFreed=0;
  meshList(prop)[0].geometry.addEventListener('dispose',()=>templateFreed++);owned.addEventListener('dispose',()=>instanceFreed++);
  bank.dispose(scene);const once=closed;bank.dispose(scene);assert.equal(templateFreed,1);assert.equal(instanceFreed,1);assert.equal(once,closed);assert.ok(once>0);await assert.rejects(bank.load(),/Đã đóng/);
 }finally{bank.dispose();T.Box3.prototype.setFromObject=real;revert();}
});
test('bank resource teardown frees shared map/geometry/material once and releases late decode results',()=>{
 class Bitmap{closed=0;close(){this.closed++;}}
 const revert=globals({ImageBitmap:Bitmap});
 try{
  const lifetime=new AssetLifetime(),bitmap=new Bitmap(),t=new T.Texture(bitmap as any),t2=t.clone();
  const m=new T.MeshStandardMaterial({map:t,roughnessMap:t2});const geo=new T.BoxGeometry(),scene=new T.Group();scene.add(new T.Mesh(geo,m),new T.Mesh(geo,m));
  const counts=[geo,m,t,t2].map(obj=>{const v={n:0};obj.addEventListener('dispose',()=>v.n++);return v;});
  lifetime.model(scene);lifetime.dispose();lifetime.dispose();lifetime.model(scene);assert.deepEqual(counts.map(x=>x.n),[1,1,1,1]);assert.equal(bitmap.closed,1);
  const late=new T.Texture(),c={n:0};late.addEventListener('dispose',()=>c.n++);lifetime.own(late);lifetime.own(late);assert.equal(c.n,1);
 }finally{revert();}
});
test('failed boot preserves exact model path, aborts sibling fetches, stops progress and never starts queued models',async()=>{
 const entries=Array.from({length:8},(_,i)=>({id:'model'+i,model:'assets-packed/m'+i+'.glb'}));
 const requested:string[]=[];let stopped=0;
 const revert=globals({location:{href:'minhhon://game/'},fetch:async(url:string,init:RequestInit)=>{
  if(url==='/assets-packed/manifest.json')return Response.json(entries);
  const path=new URL(url).pathname;requested.push(path);if(path.endsWith('m0.glb'))return new Response('missing',{status:404});
  return new Promise<Response>((_,reject)=>init.signal!.addEventListener('abort',()=>{stopped++;reject(Error('aborted'));},{once:true}));
 }});
 try{const bank=new AssetBank(),progress:number[]=[];
  await assert.rejects(bank.load(n=>progress.push(n)),/model0.*m0.glb · HTTP 404/);assert.equal(requested.length,4);assert.equal(stopped,3);assert.deepEqual(progress,[0]);
 }finally{revert();}
});
test('an interrupted local GLB body names the exact missing file; truncated bytes are not parsed',async()=>{
 const failed=new Response(new ReadableStream({start(c){c.error(Error('I\/O interrupted'));}}));
 await assert.rejects(loadPackedModel(new GLTFLoader(),'assets-packed/a.glb','minhhon://game/',async()=>failed),/a.glb.*I\/O interrupted/);
 await assert.rejects(loadPackedModel(new GLTFLoader(),'assets-packed/b.glb','minhhon://game/',async()=>new Response(new Uint8Array(7))),/b.glb · 7 byte/);
});
