import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {HorrorScene} from '../src/scene.ts';
import {CompatibleScene} from '../src/scene-compatible.ts';
import {EncounterDirector} from '../src/scare-direction.ts';
import {EncounterSight} from '../src/encounter-sight.ts';
test('real geometry rejects a cupboard hiding Mai, but not an invisible interaction target',()=>{
 const house=new T.Group(),wall=new T.Mesh(new T.BoxGeometry(.9,2,.15),new T.MeshBasicMaterial());
 const c=new T.PerspectiveCamera(75,1.5,.06,60);c.position.set(.68,1.65,0);c.lookAt(.68,1.38,-2.96);c.updateMatrixWorld();
 wall.position.set(.68,1.38,-1.1);house.add(wall);house.updateMatrixWorld(true);const sight=new EncounterSight();
 assert.equal(sight.has(1,c,house),false);wall.visible=false;assert.equal(sight.has(1,c,house),true);
 wall.visible=true;wall.userData.id=1;assert.equal(sight.has(1,c,house),true);
 c.lookAt(1.68,1.65,0);c.updateMatrixWorld();assert.equal(sight.has(1,c,house),false);
});
for(const [name,Scene] of [['compatible',CompatibleScene],['optimized',HorrorScene]] as const){
 test(name+' pauses pending encounters during reading and delivers a visible world cue only once',()=>{
  const scene:any=Object.create(Scene.prototype),fired:number[]=[];
  const saved=Object.getOwnPropertyDescriptor(globalThis,'window');
  const win=new EventTarget();
  win.addEventListener('mh:encounter-reveal',e=>fired.push((e as CustomEvent).detail.room));
  Object.defineProperty(globalThis,'window',{configurable:true,value:win});
  try{
   Object.assign(scene,{director:new EncounterDirector(()=>.2),chapter:1,scaresEnabled:true,ready:true,reduced:false,active:false,previewMode:false,beat:null,solved:new Set(),
    camera:{position:{x:.68,z:0}},yaw:0,pitch:0,encounterSight:{has:()=>true},torch:{intensity:66},renderer:{toneMappingExposure:1},brightness:1,chairs:[]});
   const frames=(n:number,reduced=false)=>{for(let i=0;i<n;i++)scene.animateBeat(.1,reduced);};
   scene.scareBeat(1);scene.camera.position.z=-.35;frames(35);assert.ok(scene.director.armed);assert.equal(scene.beat,null);
   scene.active=true;frames(20);assert.equal(scene.beat.room,1);assert.deepEqual(fired,[1]);
   scene.active=false;const t=scene.beat.time;frames(20);assert.equal(scene.beat.time,t);
   scene.active=true;frames(80);assert.equal(scene.beat,null);assert.deepEqual(fired,[1]);
   scene.setScaresEnabled(false);scene.resetScareSession();frames(25);assert.equal(scene.director.armed,false);
   scene.setScaresEnabled(true);scene.scareBeat(1);assert.ok(scene.director.armed);scene.setReducedMotion(true);assert.equal(scene.director.armed,false);
   scene.setReducedMotion(false);scene.scareBeat(1);frames(1,true);assert.equal(scene.director.armed,false);
   scene.active=false;scene.previewMode=true;scene.previewTrigger(1);frames(4);assert.deepEqual(fired,[1,1]);scene.setReducedMotion(true);assert.equal(scene.beat,null);
  }finally{if(saved)Object.defineProperty(globalThis,'window',saved);else delete (globalThis as any).window;}
 });
}
