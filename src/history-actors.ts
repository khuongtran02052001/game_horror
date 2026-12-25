import * as T from 'three';
import type {AssetBank} from './assets.ts';
import type {Vec} from './films.ts';
import {smoothstep} from './motion.ts';
export type ActorId='mai_living'|'lan'|'lan_elder'|'phuc';
export type Pose='idle'|'walk'|'reach'|'handOver'|'wait'|'sign'|'hide'|'turn';
export type Acting={id:ActorId;from:Vec;to?:Vec;yaw:number;pose:Pose;};
type Actor={object:T.Group;bones:Map<string,T.Bone>;rest:Map<string,T.Quaternion>;pen?:T.Group;};
const e=new T.Euler(),q=new T.Quaternion();
function rotate(a:Actor,name:string,x=0,y=0,z=0){const b=a.bones.get(name),r=a.rest.get(name);if(b&&r)b.quaternion.copy(r).multiply(q.setFromEuler(e.set(x,y,z)));}
export function poseHistory(actor:Actor,t:number,progress:number,pose:Pose,reduce=false){
 for(const [n,b]of actor.bones){const r=actor.rest.get(n);if(r)b.quaternion.copy(r);}
 const p=reduce?.45:progress,phase=reduce?0:t*3.4,breath=reduce?0:Math.sin(t*Math.PI/2);
 rotate(actor,'Chest',.01*breath,0,0);rotate(actor,'Head',.015*breath,.035*Math.sin(reduce?0:t*1.35),0);
 if(pose==='walk'){
  for(const [i,side] of ['L','R'].entries()){const v=Math.sin(phase+i*Math.PI);rotate(actor,'Thigh_'+side,.28*v);rotate(actor,'Shin_'+side,-.28*Math.max(0,v));rotate(actor,'UpperArm_'+side,-.18*v);}
 }else if(pose==='reach'){
  const a=Math.sin(Math.PI*p);rotate(actor,'Spine',-.32*a);rotate(actor,'Head',-.14*a);rotate(actor,'UpperArm_R',-.58*a,.10*a,.04*a);rotate(actor,'Forearm_R',-.50*a);
 }else if(pose==='handOver'){
  const a=Math.min(1,smoothstep(p*3));rotate(actor,'UpperArm_R',-.72*a,.05,.11);rotate(actor,'Forearm_R',-.40*a);rotate(actor,'Head',.03,-.17,.03);
 }else if(pose==='wait'){
  rotate(actor,'UpperArm_R',-.35,.08,.14);rotate(actor,'Forearm_R',-.72,0,.1);
  rotate(actor,'UpperArm_L',-.35,-.08,-.14);rotate(actor,'Forearm_L',-.72,0,-.1);
  rotate(actor,'Head',.08*Math.sin(reduce?0:t*.9),.43*Math.sin(reduce?0:t*1.05),0);
 }else if(pose==='sign'){
  const f=Math.min(1,smoothstep(p*3));rotate(actor,'Spine',-.20*f);rotate(actor,'Head',-.20*f);
  rotate(actor,'UpperArm_R',-.64*f,.06,.10);rotate(actor,'Forearm_R',-.62*f,0,.12);rotate(actor,'Hand_R',.09*Math.sin(reduce?0:t*5.5)*f,.065*Math.sin(reduce?0:t*7)*f);
  rotate(actor,'UpperArm_L',-.35,.02,-.08);rotate(actor,'Forearm_L',-.45);
 }else if(pose==='hide'){
  const f=Math.sin(p*Math.PI);rotate(actor,'Spine',-.34*f);rotate(actor,'Thigh_L',.42*f);rotate(actor,'Thigh_R',.45*f);rotate(actor,'Shin_L',-.7*f);rotate(actor,'Shin_R',-.7*f);rotate(actor,'UpperArm_R',-.6*f);rotate(actor,'Forearm_R',-.48*f);
 }else if(pose==='turn'){
  rotate(actor,'Head',0,.72*smoothstep(p),.035);
 }
 if(actor.pen)actor.pen.visible=pose==='sign';
}
export class HistoricalCast{
 readonly root=new T.Group();readonly actors=new Map<ActorId,Actor>();
 constructor(bank:Pick<AssetBank,'model'>){
  this.root.name='Four rigged historical characters';
  const dims:Record<ActorId,[number,number,number]>={mai_living:[.58,1.60,.30],lan:[.55,1.57,.30],lan_elder:[.54,1.53,.30],phuc:[.65,1.65,.35]};
  for(const id of Object.keys(dims) as ActorId[]){
   const obj=bank.model('stitch_'+id,0,0,0,new T.Vector3(...dims[id]));const bones=new Map<string,T.Bone>(),rest=new Map<string,T.Quaternion>();obj.traverse(o=>{if(o instanceof T.Bone){bones.set(o.name,o);rest.set(o.name,o.quaternion.clone());}if(o instanceof T.SkinnedMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;}});
   const actor:Actor={object:obj,bones,rest};obj.visible=false;this.root.add(obj);this.actors.set(id,actor);
   if(id==='phuc'||id==='lan_elder'){
    const hand=bones.get('Hand_R');if(hand){const pen=bank.model('stitch_historical_pen',.017,.085,.012,new T.Vector3(.145,.025,.025),0);pen.rotation.z=Math.PI/3;hand.add(pen);pen.visible=false;actor.pen=pen;}
   }
  }
 }
 clear(){for(const a of this.actors.values()){a.object.visible=false;if(a.pen)a.pen.visible=false;}}
 stage(actions:Acting[]=[],t:number,progress:number,reduce=false){
  this.clear();for(const action of actions){const a=this.actors.get(action.id);if(!a)continue;a.object.visible=true;
   const p=reduce?0:smoothstep(progress);a.object.position.fromArray(action.from);if(action.to)a.object.position.lerp(new T.Vector3(...action.to),p);
   if(!reduce&&action.pose==='walk')a.object.position.y+=Math.abs(Math.sin(t*3.4))*.015;
   if(action.pose==='hide')a.object.position.y-=Math.sin(Math.PI*(reduce?.45:progress))*.19;
   a.object.rotation.y=action.yaw;poseHistory(a,t,progress,action.pose,reduce);
  }
 }
}
