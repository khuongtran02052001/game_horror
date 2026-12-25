import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {propForPuzzle} from '../src/prop-viewer.ts';
import {chapters} from '../src/story.ts';
const manifest=JSON.parse(readFileSync(new URL('../public/assets/manifest.json',import.meta.url),'utf-8'));
test('Stitch models are actual GLB geometry, all buffer views in bounds, named animated pieces present',()=>{
 const byId=new Map(manifest.map((e:any)=>[e.id,e]));
 for(const chapter of chapters)assert.ok(byId.has(propForPuzzle(chapter.puzzle.kind)));
 const expected:Record<string,string[]>={stitch_ritual_lockbox:['Dial_0','Dial_1','Dial_2'],stitch_signal_box:['Switch_0','Switch_4','SignalGlow_0','SignalGlow_4'],stitch_carved_seal:['Seal_0','Seal_1','Seal_2'],stitch_mai_bride:['MaiBride']};
 for(const e of manifest.filter((e:any)=>e.model?.endsWith('.glb'))){const data=readFileSync(new URL('../public/'+e.model,import.meta.url));
  assert.equal(data.toString('ascii',0,4),'glTF');assert.equal(data.readUInt32LE(4),2);assert.equal(data.readUInt32LE(8),data.length);
  const n=data.readUInt32LE(12),j=JSON.parse(data.toString('utf8',20,20+n));const binLen=data.readUInt32LE(20+n);
  assert.ok(j.meshes.length>=1&&j.meshes.every((m:any)=>m.primitives.length),e.id);assert.ok(j.materials.length>=1,e.id);
  for(const view of j.bufferViews)assert.ok((view.byteOffset||0)+view.byteLength<=binLen,e.id);
  const names=new Set(j.nodes.map((t:any)=>t.name));for(const name of expected[e.id]||[])assert.ok(names.has(name),e.id+':'+name);
 }
});
