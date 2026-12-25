import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadPackedModel} from '../src/packed-loader.ts';
import {prepareDistant} from '../src/distant-detail.ts';
import {AssetBank} from '../src/assets-compatible.ts';
import {FrameGovernor,FrameWindow} from '../src/render-budget.ts';
import {interiorMask,integratedRenderer,softwareRenderer} from '../src/room-budget.ts';
import {rooms} from '../src/house.ts';

test('room culling keeps exteriors, current room, opened aligned sightlines and geometry at portal thresholds',()=>{
 const has=(n:number,r:number)=>!!(n&(1<<r));
 const porch=interiorMask(-2.21,7.22,0,0);
 assert.ok(has(porch,0)&&has(porch,4)&&has(porch,6));assert.ok(!has(porch,1)&&!has(porch,2)&&!has(porch,3)&&!has(porch,5));
 assert.ok(has(interiorMask(-2.21,7.22,0,1),1));
 assert.ok(has(interiorMask(0,3.7,0,0),1),'keep close seam view even if collision gate is shut');
 // From the guest room, a partly open side door can reveal the bedroom,
 // never the records room while its own door is shut.
 const guest=interiorMask(-4.4,0,1,1<<1);assert.ok(has(guest,2)&&!has(guest,3));
 for(const r of rooms)assert.ok(has(interiorMask(...r.spawn,r.id,0),r.id));
 assert.equal(interiorMask(0,3.5,null,0),(1<<rooms.length)-1);
});
test('auto responds to very slow frames within two short windows; single hitch does not drop quality; manual overrides remain intact',()=>{
 const g=new FrameGovernor();g.setQuality(0,'integrated');const start=g.scale;
 g.sample(1500,60);assert.equal(g.scale,start);
 for(let i=0;i<8;i++)g.sample(330,60);assert.ok(g.scale<start);
 g.setQuality(1.5,'integrated');for(let i=0;i<30;i++)assert.equal(g.sample(330,60),false);
 assert.equal(g.tier,2);assert.equal(g.scale,1);
 g.setQuality(0,'software');assert.equal(g.tier,0);assert.ok(g.scale<.8);
 assert.ok(integratedRenderer('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)'));
 assert.ok(!softwareRenderer('Intel Iris Xe'));assert.ok(softwareRenderer('Vulkan SwiftShader Device (Subzero)'));
});
test('compact GLBs retain full geometry/accessors, embedded maps and intact originals',()=>{
 const root=new URL('../public/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('assets-packed/manifest.json',root),'utf8'));
 const compact=manifest.filter((a:any)=>a.compactModel);assert.ok(compact.length>=18);
 const load=(path:string)=>{const b=readFileSync(new URL(path,root)),n=b.readUInt32LE(12);assert.equal(b.readUInt32LE(8),b.length);return {doc:JSON.parse(b.subarray(20,20+n).toString()),bin:b.subarray(28+n),bytes:b.length};};
 let sourceBytes=0,compactBytes=0;
 for(const a of compact){const full=load(a.model),lite=load(a.compactModel);sourceBytes+=full.bytes;compactBytes+=lite.bytes;
  assert.deepEqual(lite.doc.meshes,full.doc.meshes);assert.deepEqual(lite.doc.accessors,full.doc.accessors);assert.deepEqual(lite.doc.materials,full.doc.materials);
  assert.equal(lite.doc.images.length,full.doc.images.length);const imageViews=new Set(lite.doc.images.map((im:any)=>im.bufferView));
  for(let i=0;i<lite.doc.bufferViews.length;i++){const v=lite.doc.bufferViews[i],first=v.byteOffset||0;assert.ok(first+v.byteLength<=lite.bin.length);
   if(!imageViews.has(i)){assert.deepEqual(v,full.doc.bufferViews[i]);assert.ok(lite.bin.subarray(first,first+v.byteLength).equals(full.bin.subarray(first,first+v.byteLength)));}
  }
  for(const im of lite.doc.images){assert.ok(!im.uri);const v=lite.doc.bufferViews[im.bufferView],at=v.byteOffset;assert.ok(im.mimeType==='image/jpeg'?lite.bin[at]===255&&lite.bin[at+1]===216:lite.bin[at]===137&&lite.bin[at+1]===80);}
 }
 assert.ok(compactBytes<sourceBytes*.7);console.log('Packed static prop GLBs, full → compact bytes:',sourceBytes,compactBytes);
});
test('distance index sidecars are deterministic bounded LOD, not a replacement for original props or heroes',async()=>{
 const root=new URL('../public/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('assets-packed/manifest.json',root),'utf8'));
 const distant=manifest.filter((e:any)=>e.distant);assert.equal(distant.length,14);
 for(const a of distant){
  const fs=readFileSync(new URL(a.distant.path,root));assert.ok(!a.id.startsWith('stitch_'));
  for(const r of a.distant.ranges){assert.ok(r.first>=0&&r.count%3===0&&r.count>0&&r.count<r.source&&4*(r.first+r.count)<=fs.length);assert.ok(r.error<=.00181);}
 }
 const book=distant.find((a:any)=>a.id==='book_encyclopedia_set_01');
 const restore=(k:string,v:PropertyDescriptor|undefined)=>{if(v)Object.defineProperty(globalThis,k,v);else delete (globalThis as any)[k];};
 const keys=['self','createImageBitmap','ProgressEvent'],saved=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
 Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
 Object.defineProperty(globalThis,'createImageBitmap',{value:async()=>({width:1,height:1,close(){}}),configurable:true});
 if(!globalThis.ProgressEvent)Object.defineProperty(globalThis,'ProgressEvent',{value:class{},configurable:true});
 try{
  const file=await loadPackedModel(new GLTFLoader(),book.model,'minhhon://game/',(async()=>new Response(readFileSync(new URL(book.model,root)))) as typeof fetch);
  const b=readFileSync(new URL(book.distant.path,root)),buf=new Uint8Array(b).buffer;
  const bank=new AssetBank(),pairs:[T.BufferGeometry,T.BufferGeometry][]=[];
  prepareDistant(file,book.distant,buf,(full,low)=>{pairs.push([full,low]);(bank as any).farGeometry.set(full,low);(bank as any).fullGeometry.set(low,full);});
  assert.ok(pairs.length>0,'GLTF parser associations must actually map');
  for(const [f,l]of pairs){assert.equal(f.attributes.position,l.attributes.position);assert.equal(f.attributes.uv,l.attributes.uv);assert.ok(l.index!.count<f.index!.count);}
  const near=file.scene.clone(true),far=file.scene.clone(true);const counts=(root:T.Object3D)=>{let n=0;root.traverse(o=>{if(o instanceof T.Mesh)n+=o.geometry.index?.count||0});return n};
  const original=counts(near);bank.setDistant(far,true);assert.ok(counts(far)<original);assert.equal(counts(near),original);
  bank.setDistant(far,false);assert.equal(counts(far),original);
 }finally{keys.forEach((k,i)=>restore(k,saved[i]));}
});

test('F2 p95 reports long active-frame spikes and drops old samples after a pause',()=>{
 const w=new FrameWindow();for(let i=0;i<85;i++)w.add(16);for(let i=0;i<5;i++)w.add(58);assert.equal(w.p95(),58);
 for(let i=0;i<90;i++)w.add(17);assert.equal(w.p95(),17);w.clear();assert.equal(w.p95(),0);
});
