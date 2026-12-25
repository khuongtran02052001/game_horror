import * as T from 'three';
export type MaiRig={head:T.Group;arms:T.Group[];feet:T.Group[];root:T.Object3D};
// Articulated local pivots preserve the authored GLB mesh placements. This is
// a restrained apparition / gesture rig, not mocap or a skinned human rig.
export function rigMai(model:T.Object3D):MaiRig|null{
 const root=model.getObjectByName('MaiBride');if(!root)return null;
 const original=[...root.children];
 const head=new T.Group();head.name='Mai_HeadPivot';head.position.set(0,1.43,0);
 const arms=[-1,1].map(sign=>{const g=new T.Group();g.name='Mai_Arm_'+sign;g.position.set(sign*.165,1.335,0);return g;});
 const feet=[-1,1].map(sign=>{const g=new T.Group();g.name='Mai_Foot_'+sign;g.position.set(sign*.083,.205,0);return g;});
 root.add(head,...arms,...feet);
 for(const o of original){
  const n=o.name.toLowerCase().replaceAll('_',' ');
  let pivot:T.Group|undefined;
  if(/head|hair|lock|brow|eye|iris|pupil|wrap|khăn|cap fill/.test(n))pivot=head;
  else if(/sleeve|hand/.test(n)||/trouser|shoe/.test(n)){
   // Mesh geometry was authored in root coordinates; use root-local bounds.
   o.updateMatrix();const b=new T.Box3();if(o instanceof T.Mesh){o.geometry.computeBoundingBox();b.copy(o.geometry.boundingBox!).applyMatrix4(o.matrix);}else continue;
   const side=b.getCenter(new T.Vector3()).x<0?0:1;pivot=/sleeve|hand/.test(n)?arms[side]:feet[side];
  }
  if(pivot){o.position.sub(pivot.position);pivot.add(o);}
 }
 return {head,arms,feet,root};
}
export function poseMai(rig:MaiRig|null,t:number,walk=0,gesture=0,reduce=false){
 if(!rig)return;const cycle=reduce?0:Math.sin(t*3.5),breath=reduce?0:Math.sin(t*1.7);
 rig.head.rotation.set(reduce?0:.025*breath-.075*gesture,reduce?0:.07*Math.sin(t*1.3),reduce?0:.035*breath);
 rig.arms.forEach((a,i)=>a.rotation.set(reduce?0:(i===0?1:-1)*cycle*.13*walk-.15*gesture,0,reduce?0:(i===0?1:-1)*(.018*breath-.075*gesture)));
 rig.feet.forEach((f,i)=>f.rotation.x=reduce?0:(i===0?1:-1)*cycle*.12*walk);
 rig.root.position.y=reduce?0:.008*breath+.009*Math.abs(cycle)*walk;
}

// Direction, not a floating prop: torso settles, head leads the turn, arms react,
// and the planted walk cycle is separate from the instantaneous scare motion.
export function poseMaiHorror(rig:MaiRig|null,t:number,walk:number,turn:number,impulse:number){
 if(!rig)return;
 const cycle=Math.sin(t*10.2),foot=Math.sin(t*10.2);
 rig.root.rotation.set(-.09*impulse,0,.018*Math.sin(t*1.7));
 rig.root.position.y=.008*Math.abs(foot)*walk;
 rig.head.rotation.set(.15*(1-turn)-.22*impulse,.52*(1-turn),-.09*(1-turn)+.12*impulse);
 rig.arms.forEach((a,i)=>{const sign=i===0?1:-1;a.rotation.set(sign*cycle*.29*walk-.58*impulse,sign*.09*impulse,sign*(.025+.085*impulse));});
 rig.feet.forEach((f,i)=>f.rotation.x=(i===0?1:-1)*foot*.27*walk);
}
