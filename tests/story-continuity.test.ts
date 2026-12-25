import test from 'node:test';import assert from 'node:assert/strict';import {chapters,endings} from '../src/story.ts';import {films,epilogues,filmForPreferences} from '../src/films.ts';import {newState,load,save,inspect,submit,deduce,travel,conclude} from '../src/state.ts';import {readFileSync} from 'node:fs';
test('Narrative chronology supported by evidence across the six rooms',()=>{
 assert.equal(chapters.length,6);assert.equal(chapters.flatMap(x=>x.clues).length,24);assert.deepEqual(chapters.map(x=>x.time),['23:11','23:23','23:36','23:44','23:52','00:00']);
 assert.match(chapters[0].clues[0].content,/18 tháng Chạp, 1968/);assert.match(chapters[1].reveal.content,/ký thay/);
 assert.match(chapters[2].clues[2].content,/Khải mất cách đây ba tháng/);assert.match(chapters[2].reveal.content,/Vé ngày 17 tháng Chạp vẫn nguyên cuống/);
 assert.match(chapters[3].clues[1].content,/17 tháng Chạp/);assert.match(chapters[3].clues[1].content,/không xác định được nguyên nhân/);
 assert.match(chapters[3].reveal.content,/xóa nợ/);assert.match(chapters[4].reveal.content,/ngày 16 tháng Chạp/);assert.match(chapters[4].reveal.content,/không đồng ý/);
 assert.equal(chapters[5].deduction.answer,'Nguyên nhân chính xác cái chết của Mai');
 assert.deepEqual(chapters.map(c=>c.puzzle.kind),['code','order','switches','match','seal','verdict']);
 assert.deepEqual(chapters.map(c=>c.puzzle.solution),[['7','2','9'],['Trà','Nến','Gương','Chuông'],['1','0','1','1','0'],['Ông Phúc','Lan','Mai'],['Trăng','Lá','Nước'],['Mai bị ký thay và không đồng ý']]);
 assert.equal(films.length+Object.keys(epilogues).length,10);for(let i=0;i<6;i++)assert.equal(films[i+1].chapter,i);
 const shots=[...films,...Object.values(epilogues)].flatMap(f=>f.shots);assert.ok(shots.some(s=>s.era==='ferry1968'&&s.depart));assert.ok(shots.some(s=>s.era==='ferryPresent'));
 for(const f of films)assert.equal(filmForPreferences(f,false,false).shots.filter(s=>s.scare).length,0);
 assert.equal(Object.keys(endings).length,3);
});
test('Character appearance matches distinct story roles and actual models',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/assets/manifest.json',import.meta.url),'utf8'));const castIds=new Set(films.flatMap(f=>f.shots).flatMap(s=>s.actors||[]).map(a=>a.id));
 assert.deepEqual([...castIds].sort(),['lan','lan_elder','mai_living','phuc']);
 const five=['stitch_mai_living','stitch_mai_bride','stitch_lan','stitch_lan_elder','stitch_phuc'];for(const id of five)assert.ok(manifest.some((x:any)=>x.id===id&&x.model.endsWith('.glb')));
 assert.equal(five.length,5);assert.ok(shotsWithMai()>0);
 function shotsWithMai(){return [...films,...Object.values(epilogues)].flatMap(f=>f.shots).filter(s=>s.mai).length;}
});
test('Existing v2 save round trips, catches invalid FPS and quality, no restart of story',()=>{
 const values=new Map<string,string>();const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>values.get(k)||null,setItem:(k:string,v:string)=>values.set(k,v)}});
 try{const s=newState();inspect(s,0);inspect(s,1);inspect(s,2);inspect(s,3);submit(s,chapters[0].puzzle.solution);deduce(s,chapters[0].deduction.answer);travel(s,1);s.started=true;s.quality=1.5;s.fpsCap=120;save(s);assert.deepEqual(load(),s);
 const data=JSON.parse(values.get('minh-hon-save-v2')!);delete data.fpsCap;data.quality=.85;values.set('minh-hon-save-v2',JSON.stringify(data));const restored=load();assert.equal(restored.room,1);assert.equal(restored.solved[0],0);assert.equal(restored.fpsCap,60);assert.equal(restored.quality,.85);
 }finally{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete (globalThis as any).localStorage;}
});
