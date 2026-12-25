import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadPackedModel} from '../src/packed-loader.ts';
const root=new URL('../public/',import.meta.url);
const entries=JSON.parse(readFileSync(new URL('assets-packed/manifest.json',root),'utf8'));
test('22 repacked models contain original binary geometry and images with no external .bin or image URI',()=>{
 const models=entries.filter((a:any)=>a.originalModel);assert.equal(models.length,22);
 for(const a of models){
  const glb=readFileSync(new URL(a.model,root));const n=glb.readUInt32LE(12);const doc=JSON.parse(glb.subarray(20,20+n).toString());const start=20+n+8;
  assert.equal(glb.readUInt32LE(8),glb.length);assert.equal(doc.buffers.length,1);assert.equal(doc.buffers[0].uri,undefined);assert.ok(doc.images.every((i:any)=>i.bufferView!==undefined&&!i.uri));
  const origUrl=new URL(a.originalModel,root),orig=JSON.parse(readFileSync(origUrl,'utf8'));
  const buf=readFileSync(new URL(orig.buffers[0].uri,origUrl));assert.ok(glb.subarray(start,start+buf.length).equals(buf),a.id+' geometry');
  for(const [i,im] of orig.images.entries()){const raw=readFileSync(new URL(im.uri,origUrl));const v=doc.bufferViews[doc.images[i].bufferView];assert.ok(glb.subarray(start+v.byteOffset,start+v.byteOffset+v.byteLength).equals(raw),a.id+' image');}
 }
});
test('Actual Three.GLTFLoader parses every packaged geometry with no external requests (bitmap decode stub, not GPU)',async()=>{
 const previous={fetch:globalThis.fetch,self:(globalThis as any).self,createImageBitmap:globalThis.createImageBitmap,ProgressEvent:globalThis.ProgressEvent};
 let blobs=0,external=0;
 (globalThis as any).self=globalThis;
 (globalThis as any).createImageBitmap=async(b:Blob)=>{assert.ok(b.size>0);return {width:16,height:16,close(){}}};
 if(!globalThis.ProgressEvent)(globalThis as any).ProgressEvent=class{constructor(type:string,data:any){Object.assign(this,{type,...data});}};
 globalThis.fetch=async(input:any,init?:RequestInit)=>{const url=typeof input==='string'?input:input.url;if(String(url).startsWith('blob:')){blobs++;return previous.fetch(input,init);}external++;throw Error('Unexpected external resource '+url);};
 try{
  const localFetch=async(input:RequestInfo|URL)=>{const u=new URL(String(input));assert.equal(u.protocol,'minhhon:');const bytes=readFileSync(new URL(u.pathname.slice(1),root));return new Response(bytes);};
  let loaded=0,triangles=0;
  for(const a of entries.filter((a:any)=>a.model)){const file=await loadPackedModel(new GLTFLoader(),a.model,'minhhon://game/',localFetch as typeof fetch);let meshes=0;
   file.scene.traverse(o=>{if(o instanceof T.Mesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});assert.ok(meshes>0,a.id);loaded++;
   file.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(mat))if(v instanceof T.Texture)v.dispose();mat.dispose();}}});
  }
  assert.equal(loaded,41);assert.equal(external,0);assert.ok(blobs>100);console.log('GLTFLoader parsed all '+loaded+' models, '+triangles+' triangles; '+blobs+' embedded texture accesses; zero external buffer URLs.');
 }finally{globalThis.fetch=previous.fetch;(globalThis as any).createImageBitmap=previous.createImageBitmap;(globalThis as any).self=previous.self;(globalThis as any).ProgressEvent=previous.ProgressEvent;}
});
test('Packed loader reports actual failure path and status instead of a vague buffer message',async()=>{
 await assert.rejects(loadPackedModel(new GLTFLoader(),'assets-packed/wooden_bookshelf_worn.glb','minhhon://game/',(async()=>new Response('missing',{status:404})) as typeof fetch),/wooden_bookshelf_worn.glb · HTTP 404/);
});
