import test from 'node:test';import assert from 'node:assert/strict';
import {bootRenderer,type RendererMode} from '../src/renderer-boot.ts';
test('Compatible is the default; only a successful first-frame initialization unlocks the game',async()=>{
 const modes:RendererMode[]=[];const scene={dispose(){throw Error('Unexpected dispose')}};
 const out=await bootRenderer('compatible',m=>{modes.push(m);return scene},async()=>{});
 assert.deepEqual(modes,['compatible']);assert.equal(out.scene,scene);assert.equal(out.mode,'compatible');assert.deepEqual(out.issues,[]);
});
test('Experimental failure disposes its renderer and returns to original compatibility path',async()=>{
 const disposed:string[]=[];const modes:RendererMode[]=[];
 const out=await bootRenderer('optimized',mode=>{modes.push(mode);return{mode,dispose(){disposed.push(mode)}}},async(scene)=>{if(scene.mode==='optimized')throw Error('Texture decode failed');});
 assert.deepEqual(modes,['optimized','compatible']);assert.deepEqual(disposed,['optimized']);assert.equal(out.scene?.mode,'compatible');assert.match(out.issues[0].message,/Texture decode/);
});
test('WebGL context unavailable does not silently enter the concept-image fallback',async()=>{
 const out=await bootRenderer('optimized',()=>{throw Error('Error creating WebGL context.')},async()=>{});
 assert.equal(out.scene,null);assert.equal(out.mode,null);assert.equal(out.issues.length,2);assert.match(out.issues[1].message,/WebGL/);
});
