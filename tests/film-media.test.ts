import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {films,epilogues} from '../src/films.ts';
import {filmSource} from '../src/film-media.ts';

test('every canon film is a distinct local video with its own image and Foley tracks',()=>{
 const srcs=new Set<string>();
 for(const f of [...films,...Object.values(epilogues)]){
  const src=filmSource(f,true,false);assert.ok(src);srcs.add(src);
  const file=new URL('../public'+src,import.meta.url),data=readFileSync(file).subarray(0,8192);
  assert.ok(statSync(file).size>90000);assert.equal(data.readUInt32BE(0),0x1a45dfa3);
  assert.ok(data.includes(Buffer.from('V_VP8')));assert.ok(data.includes(Buffer.from('A_OPUS')));
 }
 assert.equal(srcs.size,10);
});
test('opt-outs cannot reveal encounter frames by seeking inside an ordinary video',()=>{
 for(const f of [...films,...Object.values(epilogues)]){
  assert.equal(filmSource(f,true,true),null);
  const src=filmSource(f,false,false);assert.ok(src);
  if(f.shots.some(s=>s.scare)){
   assert.notEqual(src,filmSource(f,true,false));assert.ok(statSync(new URL('../public'+src,import.meta.url)).size>90000);
  }else assert.equal(src,filmSource(f,true,false));
 }
});
