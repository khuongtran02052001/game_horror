import test from 'node:test';
import assert from 'node:assert/strict';
import {scareFrame,cues} from '../src/scare-direction.ts';
test('Porch scare has a 9.8 second setup, moving memory and aftermath',()=>{
 assert.equal(cues[0].duration,9.8);
 assert.equal(scareFrame(0,1.8).visible,false);
 assert.equal(scareFrame(0,2.3).reveal,0);
 const pause=scareFrame(0,3.05),walk=scareFrame(0,4.75);
 assert.equal(pause.reveal,1);assert.equal(pause.gait,0);
 assert.ok(walk.travel>0&&walk.travel<4&&walk.gait>.9&&walk.lamp<.5);
 assert.ok(scareFrame(0,7).reveal<1);
 assert.equal(scareFrame(0,7.3).visible,false);
 assert.ok(scareFrame(0,7.3).lamp<1);
 assert.equal(scareFrame(0,9.8).lamp,1);
});
test('Porch walk does not reverse, teleport or leave the room',()=>{
 let last=-Infinity;
 for(let t=0;t<9.8;t+=.025){
  const f=scareFrame(0,t);assert.ok(f.position[0]>=last&&f.position[0]>=-4.5&&f.position[0]<=4.5);assert.ok(f.position[1]>3.5&&f.position[1]<8.2);last=f.position[0];
  assert.ok(f.reveal>=0&&f.reveal<=1&&f.gait>=0&&f.gait<=1);
 }
});

import * as T from 'three';
import {SliceActor} from '../src/slice-actor.ts';
test('Skinned porch copy animates independently, restores opacity and can be hidden',()=>{
 const source=new T.MeshStandardMaterial({color:0xffffff});
 const group=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(.5,1.6,.3),source);
 const head=new T.Bone(),thigh=new T.Bone();head.name='Head';thigh.name='Thigh_L';
 group.add(mesh,head,thigh);
 const actor=new SliceActor({model:()=>group});
 assert.equal(actor.root.visible,false);assert.notEqual(mesh.material,source);
 actor.update(2.6,scareFrame(0,2.6));assert.ok(actor.root.visible);
 const m=mesh.material as T.MeshStandardMaterial;assert.ok(m.opacity>0&&m.opacity<1&&!m.depthWrite);
 actor.update(4.75,scareFrame(0,4.75));assert.equal(m.opacity,1);assert.equal(m.depthWrite,true);
 assert.ok(thigh.quaternion.angleTo(new T.Quaternion())>0.01);
 assert.equal(source.opacity,1);assert.equal(source.transparent,false);
 actor.hide();assert.equal(actor.root.visible,false);
});
