import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {rigMai,poseMai} from '../src/actor.ts';
import {films,filmForPreferences} from '../src/films.ts';
test('Mai articulated pivots retain mesh world position, animate and honor reduced motion',()=>{
 const actor=new T.Group(),root=new T.Group();root.name='MaiBride';actor.add(root);
 const head=new T.Mesh(new T.BoxGeometry(.15,.2,.15));head.name='Mai head';head.position.set(0,1.5,0);
 const left=new T.Mesh(new T.BoxGeometry(.1,.4,.1));left.name='long sleeve';left.position.set(-.2,1.1,0);
 const foot=new T.Mesh(new T.BoxGeometry(.1,.2,.1));foot.name='cloth shoe';foot.position.set(.083,.10,0);root.add(head,left,foot);
 actor.updateMatrixWorld(true);const before=head.getWorldPosition(new T.Vector3());const r=rigMai(actor)!;assert.ok(r);actor.updateMatrixWorld(true);
 assert.ok(head.getWorldPosition(new T.Vector3()).distanceTo(before)<1e-8);assert.equal(head.parent,r.head);assert.equal(left.parent,r.arms[0]);assert.equal(foot.parent,r.feet[1]);
 poseMai(r,1,.7,.5);assert.notEqual(r.head.rotation.x,0);assert.notEqual(r.arms[0].rotation.x,0);
 poseMai(r,1,.7,.5,true);assert.equal(r.head.rotation.x,0);assert.equal(r.arms[0].rotation.x,0);
});
test('Optional jump shot omitted for reduced motion and disabled scares',()=>{const film=films.find(f=>f.id==='chapter-2')!;assert.ok(film.shots.some(s=>s.scare));for(const opts of [[false,false],[true,true]] as const)assert.ok(!filmForPreferences(film,...opts).shots.some(s=>s.scare));});
