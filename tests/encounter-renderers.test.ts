import test from 'node:test';
import assert from 'node:assert/strict';
import {HorrorScene} from '../src/scene.ts';
import {CompatibleScene} from '../src/scene-compatible.ts';
import {EncounterDirector} from '../src/scare-direction.ts';
for(const [name,Scene] of [['compatible',CompatibleScene],['optimized',HorrorScene]] as const){
 test(name+' exploration respects reading, silence, accessibility, replay and restart',()=>{
  // Run the real renderer orchestration; no browser, GPU or loaded assets are
  // required to check state transitions, clocks, and light restoration.
  const scene:any=Object.create(Scene.prototype);
  Object.assign(scene,{director:new EncounterDirector(()=>.6),chapter:0,scaresEnabled:true,ready:true,reduced:false,active:false,previewMode:false,beat:null,
   camera:{position:{x:-1.96,z:6}},yaw:0,torch:{intensity:66},renderer:{toneMappingExposure:1},brightness:1,chairs:[]});
  const frames=(n:number,reduced=false)=>{for(let i=0;i<n;i++)scene.animateBeat(.1,reduced);};
  scene.scareBeat(0);scene.camera.position.z=5;frames(30);
  assert.equal(scene.beat,null);assert.ok(scene.director.armed,'document overlay held');
  scene.active=true;frames(16);assert.equal(scene.beat.room,0);
  scene.active=false;const t=scene.beat.time;frames(20);assert.equal(scene.beat.time,t,'modal cannot spend event');
  scene.setScaresEnabled(false);assert.equal(scene.beat,null);assert.equal(scene.scareLamp,1);
  scene.resetScareSession();scene.active=true;scene.scareBeat(0);assert.equal(scene.director.armed,false);
  scene.setScaresEnabled(true);scene.scareBeat(0);assert.ok(scene.director.armed);
  scene.setReducedMotion(true);assert.equal(scene.director.armed,false);
  scene.setReducedMotion(false);scene.scareBeat(0);frames(1,true);assert.equal(scene.director.armed,false,'OS opt-out while armed');
  scene.active=false;scene.previewMode=true;scene.previewTrigger(0);frames(4);assert.ok(scene.beat.time>=.4,'explicit gallery replay');
  scene.setReducedMotion(true);assert.equal(scene.beat,null);
 });
}
