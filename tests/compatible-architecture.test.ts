import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CompatibleScene} from '../src/scene-compatible.ts';
import {triangleCount} from '../src/render-budget.ts';
import {rooms} from '../src/house.ts';
import {makeCurtainWave} from '../src/curtain-buffer.ts';
import {curtainOffset} from '../src/motion.ts';

test('default renderer batches only fixed architecture; materials, geometry, bounds and gate objects survive',()=>{
 const scene:any=Object.create(CompatibleScene.prototype),names=['wood','wall','floor','wet','facade','roofMetal','roofClay','moss','soil','dampWall','silk','floorWood','dark','iron','cloth','linen','masonry','water'];
 scene.house=new T.Group();scene.gates=[];scene.curtains=[];
 for(const name of names)scene[name]=new T.MeshStandardMaterial({name});
 // A pre-existing, wholly separate object must not be reparented or disposed.
 const prop=new T.Mesh(new T.BoxGeometry(1,2,1),scene.wood);scene.house.add(prop);
 const totals=()=>{
  const mats=new Map<string,number>();const bounds=new T.Box3();let total=0;
  scene.house.updateMatrixWorld(true);scene.house.traverse((m:T.Object3D)=>{
   if(!(m instanceof T.Mesh)||m===prop)return;
   total++;mats.set(m.material.uuid,(mats.get(m.material.uuid)||0)+triangleCount(m.geometry));
   assert.ok(m.geometry.attributes.uv);m.geometry.computeBoundingBox();
   bounds.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld));
  });
  return {mats,bounds,total};
 };
 let before:ReturnType<typeof totals>|undefined;
 const architecture=scene.architecture.bind(scene);
 scene.architecture=(r:typeof rooms[number])=>{architecture(r);if(r===rooms.at(-1))before=totals();};
 scene.buildArchitecture();
 assert.ok(before);const after=totals(),stats=scene.architectureBatch;
 assert.deepEqual(after.mats,before.mats);assert.ok(after.bounds.min.distanceTo(before.bounds.min)<.0001&&after.bounds.max.distanceTo(before.bounds.max)<.0001);
 assert.equal(stats.trianglesBefore,stats.trianglesAfter);assert.ok(stats.before>400&&stats.after<stats.before*.4);
 assert.equal(before.total-after.total,stats.before-stats.after);assert.equal(prop.parent,scene.house);
 assert.equal(scene.collectingArchitecture,false);
 const gate=scene.box(1,2,.2,0,1,0,scene.wood);assert.equal(gate.userData.staticBatch,undefined);
 console.log('Compatible architecture (real rooms, distinct surface materials):',JSON.stringify(stats));
});

test('gameplay picks invisible evidence and switches its cached candidate set between chapters',()=>{
 const s:any=Object.create(CompatibleScene.prototype);
 Object.assign(s,{house:new T.Group(),targets:[],camera:new T.PerspectiveCamera(75,1,.06,60),center:new T.Vector2(),ray:new T.Raycaster(),pickRoom:-1,pickList:[],hitBuffer:[],chapter:0});
 s.target(0,2,0,0,-2,.3,.3,.3);s.target(1,3,0,0,-1,.3,.3,.3);
 s.house.updateMatrixWorld(true);assert.ok(s.targets.every((m:T.Mesh)=>!m.visible));
 assert.equal(s.pick(),2);const list=s.pickList;assert.equal(s.pick(),2);assert.equal(s.pickList,list);
 s.chapter=1;assert.equal(s.pick(),3);s.chapter=2;assert.equal(s.pick(),null);
});

test('optimized curtain normals/positions match the authored fold under motion, reduced motion and resume',()=>{
 for(const dir of [-1,1]){
  const w=1.28,h=2.78,g=new T.PlaneGeometry(w,h,30,18),reference=g.clone();
  const p=g.attributes.position,b=reference.attributes.position,base=new Float32Array(p.array),wave=makeCurtainWave(g,w,h,dir);
  let lastReduced=false;
  for(const [t,reduced] of [[0,false],[1.23,false],[2.7,true],[11,true],[14.8,false]] as const){
   const version=p.version;wave(t,reduced);if(lastReduced&&reduced)assert.equal(p.version,version);
   for(let i=0;i<b.count;i++){const x=base[i*3],y=base[i*3+1],d=curtainOffset(x,y,w,h,t,dir,reduced);b.setXYZ(i,x+d.x,y,d.z);}
   reference.computeVertexNormals();
   for(const key of ['position','normal']){const a=g.attributes[key].array,expected=reference.attributes[key].array;for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-expected[i])<1e-6);}
   lastReduced=reduced;
  }
 }
});

test('compatible teardown releases lights, render targets and input only once, even on a failed boot',()=>{
 const s:any=Object.create(CompatibleScene.prototype),events:string[]=[],push=(v:string)=>()=>{events.push(v);};
 const world=new T.Scene(),light=new T.DirectionalLight(),projector=new T.SpotLight();projector.map=new T.Texture();
 projector.map.addEventListener('dispose',push('projection'));light.dispose=push('moon');projector.dispose=push('projector');world.add(light,projector);
 Object.assign(s,{disposed:false,ready:true,world,inputEvents:{abort:push('input')},closeProp:push('prop'),setActive:push('pause'),resizeObserver:{disconnect:push('resize')},bank:{dispose(o:T.Scene){assert.equal(o,world);events.push('assets');}},environmentTarget:{dispose:push('environment')},renderer:{dispose:push('renderer'),domElement:{remove:push('canvas')}}});
 s.dispose();s.dispose();
 assert.equal(s.ready,false);assert.equal(s.disposed,true);
 assert.deepEqual(events,['input','prop','pause','resize','assets','moon','projection','projector','environment','renderer','canvas']);
});

test('optional CPU benchmark: one full animated curtain update including vertex normals',{skip:!process.env.MINHHON_BENCH},()=>{
 const w=1.28,h=2.78,g=new T.PlaneGeometry(w,h,30,18),old=g.clone(),p=old.attributes.position,base=Float32Array.from(p.array),newWave=makeCurtainWave(g,w,h,-1);
 function original(t:number){for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],d=curtainOffset(x,y,w,h,t,-1);p.setXYZ(i,x+d.x,y,d.z);}p.needsUpdate=true;old.computeVertexNormals();}
 const measure=(fn:(time:number,reduced:boolean)=>void)=>{const start=performance.now();for(let i=0;i<350;i++)fn(i/30,false);return (performance.now()-start)/350;};
 measure(original);measure(newWave);const before:number[]=[],after:number[]=[];
 for(let run=0;run<9;run++){if(run%2){after.push(measure(newWave));before.push(measure(original));}else{before.push(measure(original));after.push(measure(newWave));}}
 console.log('CPU median ms/curtain update (9×350), original → optimized:',before.sort((a,b)=>a-b)[4].toFixed(4),after.sort((a,b)=>a-b)[4].toFixed(4));
});

test('a paused film freezes simulation and renders once per explicit camera/viewport change',()=>{
 let draws=0;const s:any=Object.create(CompatibleScene.prototype);
 Object.assign(s,{filmView:{},ready:true,world:new T.Scene(),camera:new T.PerspectiveCamera(),clock:5,renderer:{shadowMap:{needsUpdate:false},render(){draws++;}}});
 s.setFilmPaused(true);assert.equal(s.renderPausedFrame(100),true);
 for(let i=1;i<=60;i++)assert.equal(s.renderPausedFrame(100+i*16),true);
 assert.equal(draws,1);assert.equal(s.clock,5);assert.equal(s.lastRender,-Infinity);
 s.pausedFrameDirty=true;assert.equal(s.renderPausedFrame(1200),true);assert.equal(draws,2);
 s.setFilmPaused(false);assert.equal(s.renderPausedFrame(1300),false);assert.equal(draws,2);
});
