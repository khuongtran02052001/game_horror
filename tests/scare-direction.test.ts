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
const roll=(director:EncounterDirector,room:number,x:number,z:number,yaw:number,n=20)=>{
 let fired:number|null=null;for(let i=0;i<n;i++){const v=director.advance(room,x,z,yaw,.25);if(v!==null)fired=v;}return fired;
};
test('Director uses a genuine physical step or turn and a plausible view, not a fixed modal-close delay',()=>{
 const director=new EncounterDirector(()=>.60),r=0,x=-1.96,z=6;
 director.arm(r,x,z,0);assert.ok(director.armed);
 assert.equal(roll(director,r,x,z,0),null,'standing still alone is not a trigger');
 assert.equal(roll(director,1,x,z-1,0),null,'wrong room');
 assert.equal(roll(director,r,x,z-1,Math.PI),null,'behind player');
 assert.equal(roll(director,r,x,3.85,0),null,'near plane/inside silhouette');
 assert.equal(roll(director,r,x,z-1,0),0);
 director.arm(r,x,z,0);assert.equal(director.armed,false,'spent once per run');
 director.restart();director.arm(r,x,z,Math.PI);assert.equal(roll(director,r,x,z,0),0,'turn in place');
});
test('Deferral can skip the first discovery; disabling cancels pending encounter without triggering on re-enable',()=>{
 const d=new EncounterDirector(()=>.1);d.arm(2,-6,-1,Math.PI/2);assert.equal(d.armed,false);
 d.arm(2,-6,-1,Math.PI/2);assert.ok(d.armed);d.cancel();assert.equal(d.armed,false);
 assert.equal(roll(d,2,-6.5,-1,Math.PI/2),null);d.restart();d.arm(2,-6,-1,Math.PI/2);assert.equal(d.armed,false);
});

test('Looking at floor/ceiling does not consume the glimpse; lifting eyes off the clue naturally can',()=>{
 const d=new EncounterDirector(()=>.6);d.arm(0,-1.96,6,0,-1.1);
 for(let i=0;i<24;i++)assert.equal(d.advance(0,-1.96,5.6,0,.1,-1.1),null);
 assert.equal(d.advance(0,-1.96,5.6,0,.1,1.1),null);
 assert.equal(d.advance(0,-1.96,5.6,0,.1,-.15),0);
});
