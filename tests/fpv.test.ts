import test from 'node:test';
import assert from 'node:assert/strict';
import {aim,walkVector,canWalk} from '../src/fpv.ts';
test('Mouse-look uses movement deltas without a button and clamps pitch',()=>{assert.deepEqual(aim(0,0,100,-200,.002),{yaw:-.2,pitch:.4});assert.equal(aim(0,0,0,-1e4,.002).pitch,1.15);});
test('WASD follows yaw, and diagonal speed stays normalized',()=>{const f=walkVector(0,0,1,1);assert.equal(f.dz,-1);const q=walkVector(Math.PI/2,0,1,1);assert.ok(Math.abs(q.dx+1)<1e-8);const d=walkVector(0,1,1,2);assert.ok(Math.abs(Math.hypot(d.dx,d.dz)-2)<1e-8);});
test('Room boundaries and furniture block collisions',()=>{const props=[{x:0,z:-3.24,w:1.9,d:.98}];assert.equal(canWalk(0,-3.24,props),false);assert.equal(canWalk(4.4,0,props),false);assert.equal(canWalk(0,3.8,props),true);});
