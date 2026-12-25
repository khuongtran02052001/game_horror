import test from 'node:test';
import assert from 'node:assert/strict';
import {cues,scareFrame} from '../src/scare-direction.ts';
import {rooms} from '../src/house.ts';
test('All six directed scares have bounded timing and restore lights',()=>{
 assert.equal(cues.length,6);assert.equal(new Set(cues.map(c=>c.mode)).size,6);
 for(const [room,c] of cues.entries()){
  const r=rooms[room];
  for(let t=0;t<=c.duration+.5;t+=.025){
   const f=scareFrame(room,t);
   assert.ok(f.lamp>0&&f.lamp<=1&&f.torch>0&&f.torch<=1);
   if(f.visible)assert.ok(f.position[0]>r.minX&&f.position[0]<r.maxX&&f.position[1]>r.minZ&&f.position[1]<r.maxZ);
  }
  assert.equal(scareFrame(room,0).visible,false);
  assert.equal(scareFrame(room,c.duration).visible,false);
  assert.equal(scareFrame(room,c.duration).lamp,1);
  assert.equal(scareFrame(room,c.duration).torch,1);
  assert.equal(scareFrame(room,c.duration).chair,0);
 }
});
test('Room 2 lunge, room 3 blackout, room 5 chair motion differ',()=>{
 assert.ok(scareFrame(2,3.5).impulse>.5);
 assert.ok(scareFrame(3,2).lamp<.1);
 assert.equal(scareFrame(3,3.8).sign,true);
 assert.ok(scareFrame(5,2.3).chair>.8);
});
