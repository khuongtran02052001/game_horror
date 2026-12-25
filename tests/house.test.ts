import test from 'node:test';
import assert from 'node:assert/strict';
import {rooms,doors,roomAt,houseWalk,safeDoorSet} from '../src/house.ts';
test('Stitch floorplan has all six chapters and side passage; spawn points accessible',()=>{
 assert.equal(rooms.filter(r=>r.id<6).length,6);
 for(const r of rooms){assert.equal(roomAt(...r.spawn),r.id);assert.equal(houseWalk(...r.spawn,[],safeDoorSet([0,1,2,3,4])),true);}
});
test('each door blocks before its chapter is solved and opens later',()=>{
 for(const d of doors){const m=(d.from+d.to)/2;const x=d.axis==='x'?d.line:m,z=d.axis==='z'?d.line:m;
 assert.equal(houseWalk(x,z,[],safeDoorSet([])),false);
 assert.equal(houseWalk(x,z,[],safeDoorSet([0,1,2,3,4])),true);
 }
 assert.equal(houseWalk(-4.5,2,[],safeDoorSet([0,1,2,3,4])),false);
 assert.equal(houseWalk(30,30,[],safeDoorSet([0,1,2,3,4])),false);
});
test('bedroom and file room connect through the guest room; courtyard bypasses locked shrine',()=>{
 assert.equal(houseWalk(-4.5,0,[],safeDoorSet([0,1])),true);
 assert.equal(houseWalk(4.5,0,[],safeDoorSet([0,1])),false);
 assert.equal(houseWalk(4.5,0,[],safeDoorSet([0,1,2])),true);
 assert.equal(houseWalk(5.8,-2.8,[],safeDoorSet([0,1,2,3])),true);
 assert.equal(houseWalk(4.5,-11.5,[],safeDoorSet([0,1,2,3])),true);
 assert.equal(houseWalk(0,-9.5,[],safeDoorSet([0,1,2,3])),false);
});
