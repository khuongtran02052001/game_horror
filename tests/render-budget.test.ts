import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {FrameGovernor,profiles,renderRatio,batchStaticMeshes} from '../src/render-budget.ts';
import {readFileSync,existsSync,statSync} from 'node:fs';
test('Adaptive resolution respects pixel budget, low FPS drops quality and fixed quality stays fixed',()=>{
 for(const [tier,p]of profiles.entries())for(const [w,h,dpr]of [[1920,1080,2],[3840,2160,1],[1280,720,1]]){const ratio=renderRatio(w,h,dpr,tier as 0|1|2);assert.ok(w*h*ratio*ratio<=p.maxPixels+1);}
 const g=new FrameGovernor();g.setQuality(0);for(let i=0;i<500;i++)g.sample(32,60);assert.ok(g.scale<1||g.tier===0);const old=g.tier;g.setQuality(1.5);for(let i=0;i<500;i++)g.sample(45,60);assert.equal(g.tier,2);assert.equal(g.scale,1);assert.ok(old<2);
});
test('Static geometry batches preserve world bounds, shadow flags, dynamic pivot and triangles',()=>{
 const world=new T.Group(),pivot=new T.Group();pivot.position.set(3,0,2);world.add(pivot);const mat=new T.MeshStandardMaterial();
 for(let i=0;i<6;i++){const m=new T.Mesh(new T.BoxGeometry(.2,1,.2),mat);m.position.set(.4*i,0,.5);m.userData.staticBatch=true;m.castShadow=true;m.receiveShadow=true;pivot.add(m);}
 const target=new T.Mesh(new T.BoxGeometry(.1,.1,.1),mat);target.position.set(2,.65,.5);pivot.add(target);
 const initial=new T.Box3().setFromObject(world);const stats=batchStaticMeshes(world);const after=new T.Box3().setFromObject(world);
 assert.equal(stats.before,6);assert.equal(stats.after,1);assert.equal(stats.trianglesBefore,stats.trianglesAfter);
 assert.ok(initial.min.distanceTo(after.min)<1e-7&&initial.max.distanceTo(after.max)<1e-7);assert.equal(target.parent,pivot);
 pivot.rotation.y=Math.PI/2;const batch=pivot.children.find(o=>o.userData.batched===6);assert.ok(batch instanceof T.Mesh&&batch.castShadow&&batch.receiveShadow);
});
test('Optimized texture routing has 118 local files and original textures retained',()=>{
 const root=new URL('../public/',import.meta.url);const m=JSON.parse(readFileSync(new URL('assets-performance/manifest.json',root),'utf8'));const values=Object.values(m.mapping) as string[];assert.equal(values.length,118);assert.equal(new Set(values).size,118);assert.ok(m.stats.afterBytes<m.stats.beforeBytes*.35);assert.ok(m.stats.afterTexels<m.stats.beforeTexels*.65);
 let original=0,optimized=0;for(const [key,path] of Object.entries(m.mapping)){assert.ok(existsSync(new URL(key,root)));assert.ok(existsSync(new URL(path as string,root)));original+=statSync(new URL(key,root)).size;optimized+=statSync(new URL(path as string,root)).size;}
 assert.ok(optimized<original*.35);
});
