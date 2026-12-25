import * as T from 'three';
import type {AssetBank} from './assets-compatible.ts';
import {scareFrame} from './scare-direction.ts';

// A second instance of the existing, licensed rigged Mai (1968) asset. The
// porch is a recollection of her living self; the bridal form remains in later
// scenes and cutscenes. Bind pose and original asset are never mutated.
export class SliceActor{
 readonly root:T.Group;
 private bones=new Map<string,{bone:T.Bone;rest:T.Quaternion}>();
 private materials:T.MeshStandardMaterial[]=[];
 private meshes:T.Mesh[]=[];private lastShadow:boolean|null=null;
 private e=new T.Euler();private q=new T.Quaternion();
 constructor(bank:Pick<AssetBank,'model'>){
  this.root=bank.model('stitch_mai_living',0,0,0,new T.Vector3(.58,1.60,.30),Math.PI/2);
  this.root.name='Mai memory silhouette · skinned';this.root.visible=false;
  this.root.traverse(o=>{
   if(o instanceof T.Bone)this.bones.set(o.name,{bone:o,rest:o.quaternion.clone()});
   if(o instanceof T.Mesh){
    const clone=(source:T.Material)=>{
     const material=source.clone();
     if(material instanceof T.MeshStandardMaterial){material.color.multiplyScalar(.47);material.roughness=.86;material.transparent=true;material.depthWrite=false;this.materials.push(material);}
     return material;
    };
    o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
    this.meshes.push(o);o.castShadow=true;o.receiveShadow=true;if(o instanceof T.SkinnedMesh)o.frustumCulled=false;
   }
  });
 }
 private rotate(name:string,x=0,y=0,z=0){
  const b=this.bones.get(name);if(b)b.bone.quaternion.copy(b.rest).multiply(this.q.setFromEuler(this.e.set(x,y,z)));
 }
 update(t:number,f:ReturnType<typeof scareFrame>){
  this.root.visible=f.visible&&f.reveal>.008;
  if(!this.root.visible)return;
  const stride=f.travel/.76*Math.PI*2,walk=f.gait;
  this.root.position.set(f.position[0],.014*Math.abs(Math.sin(stride))*walk,f.position[1]);
  this.root.rotation.y=Math.PI/2-.18*(1-f.turn);
  const breath=Math.sin(t*1.6);
  this.rotate('Spine',-.045*walk,0,.012*breath);
  this.rotate('Chest',.012*breath,0,.021*Math.sin(stride)*walk);
  const glance=Math.sin(f.turn*Math.PI); // A brief glance back, feet still on their path.
  this.rotate('Head',.05+.035*glance,-.09-.60*glance,-.035);
  for(let i=0;i<2;i++){const side=i===0?'L':'R';
   const v=Math.sin(stride+i*Math.PI),lift=Math.max(0,v);
   this.rotate('Thigh_'+side,.34*v*walk);
   this.rotate('Shin_'+side,-.42*lift*walk);
   this.rotate('UpperArm_'+side,-.21*v*walk,0,(i===0?1:-1)*.025);
   this.rotate('Forearm_'+side,-.12-.09*lift*walk);
  }
  for(const material of this.materials){material.opacity=f.reveal;material.depthWrite=f.reveal>=.99;material.transparent=f.reveal<.99;}
  const shadow=f.reveal>.55;if(shadow!==this.lastShadow){this.lastShadow=shadow;for(const mesh of this.meshes)mesh.castShadow=shadow;}
 }
 hide(){this.root.visible=false;}
}
