import test from 'node:test';
import assert from 'node:assert/strict';
import {smoothstep,easeDoor,curtainOffset,rainY,ripple} from '../src/motion.ts';
test('door opening is bounded and frame-rate independent',()=>{
 let a=0,b=0;for(let i=0;i<60;i++)a=easeDoor(a,true,1/60);for(let i=0;i<30;i++)b=easeDoor(b,true,1/30);
 assert.equal(a,1);assert.equal(b,1);assert.equal(smoothstep(0),0);assert.equal(smoothstep(1),1);assert.equal(easeDoor(1,false,1),0);assert.equal(easeDoor(0,true,0,true),1);
});
test('curtain top remains anchored and bottom animates; reduced motion stable',()=>{
 assert.deepEqual(curtainOffset(.2,1,2,2,0,1),curtainOffset(.2,1,2,2,2,1));
 assert.notDeepEqual(curtainOffset(.2,-1,2,2,0,1),curtainOffset(.2,-1,2,2,2,1));
 assert.deepEqual(curtainOffset(.2,-1,2,2,0,1,true),curtainOffset(.2,-1,2,2,2,1,true));
});
test('rain wraps and ripples fade without sudden high-contrast motion',()=>{
 for(let t=0;t<20;t+=.1){const y=rainY(.2,9,t);assert.ok(y>=0&&y<4.1);}
 assert.ok(ripple(.1,1).opacity>ripple(.9,1).opacity);assert.equal(ripple(1,1).opacity,0);assert.equal(ripple(.2,1,true).opacity,0);
});
