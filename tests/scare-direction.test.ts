import test from 'node:test';
import assert from 'node:assert/strict';
import {cues,scareFrame,EncounterDirector} from '../src/scare-direction.ts';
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
test('No shared lights-out warning: first visible change is Mai or the archive stamp',()=>{
 for(let room=0;room<6;room++){
  let found=false;
  for(let t=0;t<1;t+=.01){
   const f=scareFrame(room,t);
   assert.equal(f.lamp,1);assert.equal(f.torch,1);assert.equal(f.chair,0);assert.equal(f.secondChair,0);
   if((f.visible&&f.reveal>.008)||f.sign){found=true;break;}
  }
  assert.ok(found,'first event missing in '+room);
 }
 for(const room of [1,4,5])for(let t=0;t<=cues[room].duration;t+=.05)assert.equal(scareFrame(room,t).lamp,1);
});
test('Room 2 makes a single short lunge; archive stays stamped after recovery; chairs respond after departure',()=>{
 assert.ok(scareFrame(2,.70).impulse>.95);assert.equal(scareFrame(2,1.16).visible,false);
 assert.ok(scareFrame(3,1.6).lamp<.15);assert.ok(scareFrame(3,1.6).torch>.78);
 assert.equal(scareFrame(3,3.8).lamp,1);assert.equal(scareFrame(3,3.8).sign,true);
 assert.equal(scareFrame(5,1.48).visible,false);assert.equal(scareFrame(5,1.48).chair,0);
 assert.ok(scareFrame(5,2.06).chair>.99);assert.equal(scareFrame(5,2.06).secondChair,0);
 assert.ok(scareFrame(5,2.7).secondChair>.99);assert.equal(scareFrame(5,5.8).secondChair,0);
});
const tick=(d:EncounterDirector,r:number,x:number,z:number,yaw:number,n:number,pitch=0,sight=()=>true)=>{
 for(let i=0;i<n;i++){const offer=d.advance(r,x,z,yaw,.25,pitch,sight);if(offer)return offer;}return null;
};
test('Fresh porch reliably offers the physical memory without clues from a still or obstructed view',()=>{
 for(const chance of [0,.36,.99]){
  const d=new EncounterDirector(()=>chance);d.explore(0,-2.21,7.22,-.41);
  assert.equal(tick(d,0,-2.21,7.22,-.41,12),null);
  assert.deepEqual(tick(d,0,-2.21,7.22,-.41,72,1.15,()=>false),{room:0,delivery:'fragment'});
  assert.equal(d.present(0),true);d.arm(0,-2,7,0);assert.equal(d.armed,false);
  d.restart();d.arm(0,-2,7,0);assert.ok(d.armed);
 }
});
test('One new clue is sufficient; wrong-room time is ignored and a pause before decode does not spend a beat',()=>{
 const d=new EncounterDirector(()=>0);d.arm(2,-6,-1,Math.PI/2);
 assert.ok(d.armed);assert.equal(tick(d,1,-6,-1,Math.PI/2,50),null);
 assert.equal(tick(d,2,-6,-1,Math.PI/2,3),null);
 assert.deepEqual(tick(d,2,-6.3,-1,Math.PI/2,5),{room:2,delivery:'world'});
 d.decline(2);d.arm(2,-6,-1,Math.PI/2);assert.ok(d.armed);d.cancel();
 assert.equal(tick(d,2,-6,-1,Math.PI/2,60),null);
});
test('An otherwise eligible world reveal cannot be spent through scenery, behind the camera, or on the floor',()=>{
 for(const [yaw,pitch,blocked] of [[Math.PI/2,0,true],[-Math.PI/2,0,false],[Math.PI/2,-1.1,false]] as const){
  const d=new EncounterDirector(()=>.4);d.arm(2,-6,-1,yaw);
  assert.deepEqual(tick(d,2,-6.3,-1,yaw,25,pitch,()=>!blocked),{room:2,delivery:'fragment'});
 }
});
test('Assisted discovery shortens an existing free-exploration window without rerolling on each frame',()=>{
 const d=new EncounterDirector(()=>.99);d.explore(1,0,0,0);
 tick(d,1,0,0,0,8);
 d.arm(1,0,0,0);
 let offer=null;for(let i=0;i<32&&!offer;i++){d.explore(1,0,0,0);d.arm(1,0,0,0);offer=d.advance(1,0,0,0,.25);}
 assert.equal(offer?.room,1);
});
