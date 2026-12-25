import * as T from 'three';
import {loadPackedModel} from './packed-loader.ts';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
type Asset={id:string;model?:string;color?:string;normal?:string;roughness?:string;source:string;license:string};
export class AssetBank {
 private models=new Map<string,T.Group>();private surfaces=new Map<string,{color:T.Texture;normal:T.Texture;roughness:T.Texture}>();
 private loaded:Promise<void>|null=null;
 load(onProgress?:(done:number,total:number)=>void){if(!this.loaded)this.loaded=this.start(onProgress);return this.loaded;}
 private async start(onProgress?:(done:number,total:number)=>void){
  const response=await fetch('/assets-packed/manifest.json',{cache:'no-store'});if(!response.ok)throw Error('Thiếu bộ model v0.7.2 · HTTP '+response.status+'. Hãy giải nén đầy đủ bản sửa.');
  const excluded=new Set(['treasure_chest','plaster_brick_01','stitch_paper_old','stitch_linen_old','stitch_brass']);
  const files=(await response.json() as Asset[]).filter(a=>!excluded.has(a.id));
  const loader=new GLTFLoader(),tx=new T.TextureLoader();let done=0,next=0;onProgress?.(done,files.length);
  const task=async (a:Asset)=>{try{
   if(a.model){const file=await loadPackedModel(loader,a.model);file.scene.traverse(obj=>{if(obj instanceof T.Mesh){obj.castShadow=true;obj.receiveShadow=true;}});this.models.set(a.id,file.scene);}
   else if(a.color&&a.normal&&a.roughness){const [color,normal,roughness]=await Promise.all([tx.loadAsync('/'+a.color),tx.loadAsync('/'+a.normal),tx.loadAsync('/'+a.roughness)]);color.colorSpace=T.SRGBColorSpace;this.surfaces.set(a.id,{color,normal,roughness});}onProgress?.(++done,files.length);
   }catch(e){throw Error(a.id+' · '+(e instanceof Error?e.message:String(e)));}};
  await Promise.all(Array.from({length:4},async()=>{while(next<files.length){const a=files[next++];await task(a);}}));

 }
 model(id:string,x:number,y:number,z:number,dimensions:T.Vector3,yaw=0){
  const original=this.models.get(id);if(!original)throw Error('Missing model '+id);
  const object=cloneSkeleton(original);const box=new T.Box3().setFromObject(object);const size=box.getSize(new T.Vector3());const mid=box.getCenter(new T.Vector3());
  object.position.set(-mid.x,-box.min.y,-mid.z);const scaled=new T.Group();scaled.add(object);scaled.scale.set(dimensions.x/Math.max(size.x,.001),dimensions.y/Math.max(size.y,.001),dimensions.z/Math.max(size.z,.001));const place=new T.Group();place.add(scaled);place.position.set(x,y,z);place.rotation.y=yaw;return place;
 }
 preview(id:string){const original=this.models.get(id);if(!original)throw Error('Missing model '+id);const object=cloneSkeleton(original);object.traverse(o=>{if(o instanceof T.Mesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();});const bb=new T.Box3().setFromObject(object);const size=bb.getSize(new T.Vector3());const center=bb.getCenter(new T.Vector3());object.position.sub(center);const wrapper=new T.Group();wrapper.add(object);wrapper.scale.setScalar(2.4/Math.max(size.x,size.y,size.z,.001));return wrapper;}
 material(id:string,repeatX:number,repeatY:number,tint:number=0xffffff,normalStrength=.55){
  const s=this.surfaces.get(id);if(!s)throw Error('Missing surface '+id);
  const copy=(t:T.Texture)=>{const a=t.clone();a.wrapS=a.wrapT=T.RepeatWrapping;a.repeat.set(repeatX,repeatY);a.anisotropy=4;a.needsUpdate=true;return a;};
  const material=new T.MeshStandardMaterial({name:id,color:tint,map:copy(s.color),normalMap:copy(s.normal),roughnessMap:copy(s.roughness),normalScale:new T.Vector2(normalStrength,normalStrength),roughness:1,metalness:0});return material;
 }
}
