import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newState,load} from '../src/state.ts';

test('new players have audible defaults; v2 opt-out (even volume zero) is never overwritten',()=>{
 const clean=newState();assert.equal(clean.audio,true);assert.equal(clean.audioVolume,.8);
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const storage=new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>storage.get(k)??null}});
 try{
  storage.set('minh-hon-save-v2',JSON.stringify({...clean,audio:false,audioVolume:0,seen:['0:0']}));
  assert.equal(load().audio,false);assert.equal(load().audioVolume,0);assert.deepEqual(load().seen,['0:0']);
  const legacy={...clean,audio:false} as Partial<typeof clean>;delete legacy.audioVolume;
  storage.set('minh-hon-save-v2',JSON.stringify(legacy));assert.equal(load().audioVolume,.8);assert.equal(load().audio,false);
 }finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else Reflect.deleteProperty(globalThis,'localStorage');}
});

test('shipped rain, indoor air and all five original foley cues have finite, non-silent PCM with headroom',()=>{
 for(const name of ['courtyard','timber-room','ceramic','chair','shutter','paper','step']){
  const f=readFileSync(new URL('../public/audio/'+name+'.wav',import.meta.url)),bed=['courtyard','timber-room'].includes(name);
  assert.equal(f.toString('ascii',0,4),'RIFF');assert.equal(f.toString('ascii',8,12),'WAVE');assert.equal(f.readUInt16LE(20),1);
  const channels=f.readUInt16LE(22),rate=f.readUInt32LE(24),size=f.readUInt32LE(40);
  assert.equal(channels,bed?2:1);assert.equal(rate,22050);assert.equal(f.readUInt16LE(34),16);assert.equal(size,f.length-44);
  const dur=size/2/channels/rate;assert.ok(bed?dur>=12:dur>.25,name+' duration');
  let pow=0,peak=0,mid=0,lo=0,hi=0;
  // Approximate one-pole 250–3400 Hz band to catch a regression to the old 54 Hz hum.
  for(let i=0;i<size/2;i+=channels){const x=f.readInt16LE(44+i*2)/32768;pow+=x*x;peak=Math.max(peak,Math.abs(x));lo+=(x-lo)*.0688;hi+=(x-hi)*.621;mid+=(hi-lo)**2;}
  const n=size/2/channels;
  assert.ok(Math.sqrt(pow/n)>.012,name+' RMS');assert.ok(mid/pow>.045,name+' audible midband');assert.ok(peak>.09&&peak<.98,name+' peak');
 }
});
