/** Export the real Three.js geometry transforms/layout, for independent Blender CPU art QA.
 * This is not a WebGL screenshot. GPU shading and live motion still require a browser playtest.
 */
import * as T from 'three';
import {HorrorScene} from '../src/scene.ts';
import {rooms} from '../src/house.ts';
import {writeFileSync} from 'node:fs';
const mockContext={fillRect(){},strokeRect(){},fillText(){},measureText(s:string){return {width:s.length*12};},createRadialGradient(){return {addColorStop(){}}}};
Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement(){return {width:0,height:0,getContext(){return mockContext;}};}}});
const s:any=Object.create(HorrorScene.prototype);const placements:{id:string,group:T.Group,dimensions:number[],yaw:number}[]=[];
const mk=(name:string,color:number,roughness=1,metalness=0)=>new T.MeshStandardMaterial({name,color,roughness,metalness});
Object.assign(s,{built:false,house:new T.Group(),bank:{model(id:string,x:number,y:number,z:number,d:T.Vector3,yaw:number){const group=new T.Group();group.position.set(x,y,z);group.rotation.y=yaw;placements.push({id,group,dimensions:d.toArray(),yaw});return group;}},
 wood:mk('old_planks_02',0x957b65),wall:mk('worn_mossy_plasterwall',0xe0d4bd),floor:mk('stitch_cement_flower',0xc5b79e),wet:mk('worn_tile_floor',0x9ba5a6,.44,.19),facade:mk('dark_wooden_planks',0x9b8770),roofMetal:mk('rusty_corrugated_iron',0xa0a3a5,.7,.55),roofClay:mk('clay_roof_tiles_02',0xb09070),moss:mk('mossy_brick',0x929c7b),soil:mk('brown_mud_leaves_01',0x8f9984),dampWall:mk('worn_mossy_plasterwall',0xc2c2b3),silk:mk('stitch_wedding_silk',0xa56c66,.86),floorWood:mk('dark_wooden_planks',0xb2a18c,.7),
 dark:mk('dark',0x211c19),iron:mk('iron',0x504330,.51,.78),cloth:mk('stitch_wedding_silk',0xa56c66),linen:mk('stitch_linen_old',0xb6a58e),masonry:mk('mossy_brick',0x6f7060),water:mk('water',0x182a2f,.15,.42),shadowTex:new T.Texture(),gates:[],curtains:[],rains:[],ripples:[],lamps:[],blocks:[],targets:[],chairs:[],reflectors:[],lockedModels:new Map()});
s.build();s.house.updateMatrixWorld(true);
const meshes:any[]=[],lights:any[]=[];
s.house.traverse((o:T.Object3D)=>{
 if(!o.visible)return;
 if(o instanceof T.Mesh){const mat=Array.isArray(o.material)?o.material[0]:o.material;if(o.name==='wet planar reflection'||mat instanceof T.ShaderMaterial||mat.transparent&&mat.opacity<.2||o.geometry.type==='RingGeometry'||s.targets.includes(o)||mat instanceof T.MeshBasicMaterial)return;
 const g=o.geometry,p=g.attributes.position;if(!p)return;const vv=new T.Vector3();const co:number[]=[];for(let i=0;i<p.count;i++){vv.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);co.push(...vv.toArray());}
 const u=g.attributes.uv;const material=mat as T.MeshStandardMaterial;
 meshes.push({name:o.name,type:g.type,positions:co,indices:g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i),uv:u?Array.from(u.array):null,material:material.name||'paper',color:material.color?.toArray()||[.34,.29,.21],roughness:material.roughness??.85,metalness:material.metalness??0});
 }else if(o instanceof T.PointLight||o instanceof T.SpotLight){lights.push({type:o.type,pos:o.getWorldPosition(new T.Vector3()).toArray(),power:o.intensity,color:o.color.toArray(),target:o instanceof T.SpotLight?o.target.getWorldPosition(new T.Vector3()).toArray():null,angle:o instanceof T.SpotLight?o.angle:null});}
});
const models=placements.filter(x=>x.group.visible).map(x=>({id:x.id,pos:x.group.getWorldPosition(new T.Vector3()).toArray(),dimensions:x.dimensions,yaw:x.yaw}));
writeFileSync(process.argv[2]||'/tmp/minh-hon-house-qa.json',JSON.stringify({meshes,lights,models,rooms}));console.log(meshes.length,'actual scene meshes;',models.length,'model placements;',lights.length,'lights');
