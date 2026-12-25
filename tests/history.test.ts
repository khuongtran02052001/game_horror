import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {FerryStage,FERRY_ORIGIN} from '../src/history-stage.ts';
import {HistoricalCast,poseHistory} from '../src/history-actors.ts';
import {films,filmForPreferences} from '../src/films.ts';
import {evidenceArt} from '../src/evidence-art.ts';
const ids=['mai_living','lan','lan_elder','phuc'];
const bones=['Hips','Spine','Chest','Head','UpperArm_L','Forearm_L','Hand_L','UpperArm_R','Forearm_R','Hand_R','Thigh_L','Shin_L','Foot_L','Thigh_R','Shin_R','Foot_R'];
test('Four independently exported historical characters have actual glTF skinning and complete weighted joint primitives',()=>{
 for(const id of ids){
  const bin=readFileSync(new URL('../public/assets/stitch_props/'+id+'.glb',import.meta.url));const j=JSON.parse(bin.toString('utf8',20,20+bin.readUInt32LE(12)));
  assert.equal(j.skins.length,1);const skin=j.skins[0];assert.equal(skin.joints.length,bones.length);const list=skin.joints.map((i:number)=>j.nodes[i].name);for(const b of bones)assert.ok(list.includes(b),id+':'+b);
  const mesh=j.meshes[j.nodes.find((n:any)=>n.skin===0).mesh];for(const p of mesh.primitives){assert.ok(Number.isInteger(p.attributes.JOINTS_0),id);assert.ok(Number.isInteger(p.attributes.WEIGHTS_0),id);}
  assert.ok(Number.isInteger(skin.inverseBindMatrices));
 }
});
const mat=new T.MeshStandardMaterial();
const bank:any={material(id:string){const m=mat.clone();m.name=id;return m;},model(id:string,x:number,y:number,z:number,d:T.Vector3,yaw=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;g.add(new T.Mesh(new T.BoxGeometry(...d.toArray()),mat));if(ids.some(i=>id==='stitch_'+i))for(const n of bones){const b=new T.Bone();b.name=n;g.add(b);}return g;}};
test('Ferry geometry uses 6.4m dock, historical lighting and a moving sampan; abandoned version has three gaps',()=>{
 const f=new FerryStage(bank);assert.equal(f.root.position.x,FERRY_ORIGIN);assert.equal(f.root.visible,false);assert.equal(f.planks.length,28);
 const w=Math.max(...f.planks.map(p=>p.position.x))-Math.min(...f.planks.map(p=>p.position.x))+.215;assert.ok(Math.abs(w-6.4)<.03);
 f.set('ferry1968',1.2,1,0);assert.equal(f.root.visible,true);assert.equal(f.boat.visible,true);assert.equal(f.light.visible,true);assert.equal(f.planks.filter(p=>p.visible).length,28);
 const start=f.boat.position.x;f.set('ferry1968',1.2,2,1,true);assert.ok(f.boat.position.x>start+6);
 f.set('ferry1968',1.2,2,1,true,true);assert.equal(f.boat.position.x,start);
 f.set('ferryPresent',.85,2);assert.equal(f.boat.visible,false);assert.equal(f.light.visible,false);assert.equal(f.planks.filter(p=>p.visible).length,25);assert.equal(f.reflection.visible,false);
 f.set('present',1.2,2);assert.equal(f.root.visible,false);
});
test('Stitch-informed match cut uses identical camera poses; period actors and camera lens are in scripted scenes',()=>{
 const f=films.find(x=>x.id==='chapter-3')!,past=f.shots.find(s=>s.era==='ferry1968')!,now=f.shots.find(s=>s.era==='ferryPresent')!;
 assert.deepEqual(past.from,now.from);assert.deepEqual(past.to,now.to);assert.deepEqual(past.look,now.look);assert.equal(past.fov,now.fov);assert.ok(f.shots.some(s=>s.depart));
 assert.ok(films.find(x=>x.id==='chapter-1')!.shots.some(s=>s.actors?.some(a=>a.id==='phuc'&&a.pose==='sign')));
 assert.ok(films.find(x=>x.id==='chapter-2')!.shots.some(s=>s.actors?.some(a=>a.id==='mai_living'&&a.pose==='reach')));
 assert.equal(filmForPreferences(films[3],false,false).shots.filter(s=>s.scare).length,0);
});
test('Historical cast animation resets bones, keeps actor state local and can hide between shots',()=>{
 const cast=new HistoricalCast(bank);const a=cast.actors.get('phuc')!;
 cast.stage([{id:'phuc',from:[1,0,2],pose:'sign',yaw:0}],1,.6,false);
 assert.ok(a.object.visible);assert.ok(a.bones.get('UpperArm_R')!.quaternion.angleTo(a.rest.get('UpperArm_R')!)>.2);
 assert.ok(!cast.actors.get('lan')!.object.visible);cast.clear();assert.equal(a.object.visible,false);
 poseHistory(a,2,.5,'idle');assert.ok(a.bones.get('UpperArm_R')!.quaternion.angleTo(a.rest.get('UpperArm_R')!)<1e-7);
});
test('Evidence dimensions distinguish landscape ticket and official certificate',()=>{const t=evidenceArt('Cuống vé đò'),d=evidenceArt('Tờ chứng tử của Mai (hư cấu)');assert.equal(t.kind,'ticket');assert.ok(t.w>t.h);assert.equal(d.kind,'official');assert.ok(d.h>d.w);});
