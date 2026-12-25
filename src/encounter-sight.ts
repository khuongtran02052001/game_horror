import * as T from 'three';
import {cues} from './scare-direction.ts';

// Called at most twice a second while an eligible encounter is waiting, never
// in the general render loop. Look through helpers and invisible pick targets,
// but not through the real bed, door, curtain or a foreground post.
export class EncounterSight{
 private ray=new T.Raycaster();private target=new T.Vector3();private hits:T.Intersection[]=[];
 has(room:number,camera:T.PerspectiveCamera,house:T.Group):boolean{
  const [x,z]=cues[room].start;
  this.target.set(x,room===3?2.02:1.38,z);
  // Confirm the *actual* optics, including a narrow window/aspect ratio.
  camera.updateMatrixWorld();const d=camera.position.distanceTo(this.target);
  this.target.project(camera);if(Math.abs(this.target.x)>.86||Math.abs(this.target.y)>.83||Math.abs(this.target.z)>1)return false;
  this.ray.set(camera.position,this.target.set(x,room===3?2.02:1.38,z).sub(camera.position).normalize());
  this.ray.near=.04;this.ray.far=d-.14;
  let blocked=false;house.traverseVisible(o=>{
   if(blocked||!(o instanceof T.Mesh)||o.userData.id!==undefined||o.userData.isEncounterActor)return;
   const mat=o.material,visible=(m:T.Material)=>m.visible&&(!m.transparent||m.opacity>.45);
   if(Array.isArray(mat)?!mat.some(visible):!visible(mat))return;
   this.hits.length=0;o.raycast(this.ray,this.hits);if(this.hits.length)blocked=true;
  });this.hits.length=0;
  return !blocked;
 }
}
