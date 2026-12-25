import * as T from 'three';
import {loadPackedModel} from './packed-loader.ts';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {AssetLifetime} from './asset-lifetime.ts';

type Asset={id:string;model?:string;color?:string;normal?:string;roughness?:string;source:string;license:string};
type Surface={color:T.Texture;normal:T.Texture;roughness:T.Texture};
type Template={scene:T.Group;skinned:boolean;size:T.Vector3;mid:T.Vector3;minY:number};

/** Compute bounds only once, in the unposed template's coordinate system.
 * Repeated placements never measure the entire model hierarchy again. */
export function prepareTemplate(scene:T.Group):Template{
 let skinned=false;
 scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;if(o instanceof T.SkinnedMesh)skinned=true;}});
 const box=new T.Box3().setFromObject(scene);
 return {scene,skinned,size:box.getSize(new T.Vector3()),mid:box.getCenter(new T.Vector3()),minY:box.min.y};
}

export class AssetBank {
 private models=new Map<string,Template>();
 private surfaces=new Map<string,Surface>();
 private assets=new AssetLifetime();
 private controller=new AbortController();
 private loaded:Promise<void>|null=null;
 load(onProgress?:(done:number,total:number)=>void){
  if(this.controller.signal.aborted)return Promise.reject(Error('Đã đóng bộ model.'));
  if(!this.loaded)this.loaded=this.start(onProgress).catch(e=>{this.dispose();throw e;});
  return this.loaded;
 }
 private async start(onProgress?:(done:number,total:number)=>void){
  const signal=this.controller.signal;
  const response=await fetch('/assets-packed/manifest.json',{cache:'no-store',signal});if(!response.ok)throw Error('Thiếu bộ model · HTTP '+response.status+'. Hãy giải nén đầy đủ bản sửa.');
  const excluded=new Set(['treasure_chest','plaster_brick_01','stitch_paper_old','stitch_linen_old','stitch_brass']);
  const files=(await response.json() as Asset[]).filter(a=>!excluded.has(a.id));
  const loader=new GLTFLoader(),tx=new T.TextureLoader();let done=0,next=0;
  signal.throwIfAborted();onProgress?.(done,files.length);
  const texture=(path:string)=>tx.loadAsync('/'+path).then(t=>this.assets.own(t));
  const task=async(a:Asset)=>{
   try{
    if(a.model){
     const file=await loadPackedModel(loader,a.model,location.href,fetch,signal);
     // The decoder can finish after teardown even if its fetch was cancelled.
     this.assets.model(file.scene);signal.throwIfAborted();
     this.models.set(a.id,prepareTemplate(file.scene));
    }else if(a.color&&a.normal&&a.roughness){
     const [color,normal,roughness]=await Promise.all([texture(a.color),texture(a.normal),texture(a.roughness)]);
     signal.throwIfAborted();color.colorSpace=T.SRGBColorSpace;this.surfaces.set(a.id,{color,normal,roughness});
    }
    onProgress?.(++done,files.length);
   }catch(e){throw Error(a.id+' · '+(e instanceof Error?e.message:String(e)));}
  };
  await Promise.all(Array.from({length:4},async()=>{while(next<files.length){signal.throwIfAborted();await task(files[next++]);}}));
 }
 private template(id:string){const t=this.models.get(id);if(!t)throw Error('Missing model '+id);return t;}
 private instantiate(t:Template){
  if(!t.skinned)return t.scene.clone(true);
  const object=cloneSkeleton(t.scene);
  object.traverse(o=>{if(o instanceof T.SkinnedMesh)this.assets.own(o.skeleton);});
  return object;
 }
 model(id:string,x:number,y:number,z:number,dimensions:T.Vector3,yaw=0){
  const t=this.template(id),object=this.instantiate(t);
  object.position.set(-t.mid.x,-t.minY,-t.mid.z);
  const scaled=new T.Group();scaled.add(object);scaled.scale.set(dimensions.x/Math.max(t.size.x,.001),dimensions.y/Math.max(t.size.y,.001),dimensions.z/Math.max(t.size.z,.001));
  const place=new T.Group();place.add(scaled);place.position.set(x,y,z);place.rotation.y=yaw;return place;
 }
 preview(id:string){
  const t=this.template(id),object=this.instantiate(t);
  // Puzzle lights are edited per mesh. Keep private materials even when two
  // meshes use the same original; their underlying image maps stay shared.
  object.traverse(o=>{if(o instanceof T.Mesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();});
  object.position.sub(t.mid);const wrapper=new T.Group();wrapper.add(object);wrapper.scale.setScalar(2.4/Math.max(t.size.x,t.size.y,t.size.z,.001));return wrapper;
 }
 material(id:string,repeatX:number,repeatY:number,tint:number=0xffffff,normalStrength=.55){
  const s=this.surfaces.get(id);if(!s)throw Error('Missing surface '+id);
  const copy=(t:T.Texture)=>{const a=this.assets.own(t.clone());a.wrapS=a.wrapT=T.RepeatWrapping;a.repeat.set(repeatX,repeatY);a.anisotropy=4;a.needsUpdate=true;return a;};
  return this.assets.own(new T.MeshStandardMaterial({name:id,color:tint,map:copy(s.color),normalMap:copy(s.normal),roughnessMap:copy(s.roughness),normalScale:new T.Vector2(normalStrength,normalStrength),roughness:1,metalness:0}));
 }
 dispose(world?:T.Object3D){
  this.controller.abort();if(world)this.assets.model(world);this.models.clear();this.surfaces.clear();this.assets.dispose();
 }
}
