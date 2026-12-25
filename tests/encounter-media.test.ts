import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('the opening memory ships with local WebM and a genuinely animated, non-looping WebP fallback',()=>{
 const read=(ext:string)=>readFileSync(new URL('../public/encounters/mai-door.'+ext,import.meta.url));
 const webm=read('webm');
 assert.equal(webm.readUInt32BE(0),0x1a45dfa3);assert.ok(webm.includes(Buffer.from('V_VP9')));
 const wp=read('webp');assert.equal(wp.toString('ascii',0,4),'RIFF');assert.equal(wp.toString('ascii',8,12),'WEBP');
 let frames=0,duration=0,loop=-1;
 for(let at=12;at+8<=wp.length;){const id=wp.toString('ascii',at,at+4),len=wp.readUInt32LE(at+4),data=at+8;
  assert.ok(data+len<=wp.length,'complete RIFF chunk');
  if(id==='ANIM')loop=wp.readUInt16LE(data+4);
  if(id==='ANMF'){frames++;duration+=wp.readUIntLE(data+12,3);}
  at=data+len+(len&1);
 }
 assert.ok(frames>=30);assert.equal(loop,1);assert.ok(duration>=1400&&duration<=1600);
});
