import * as T from 'three';
import {loadPackedModel} from './packed-loader.ts';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
type Asset={id:string;model?:string;compactModel?:string;color?:string;normal?:string;roughness?:string;source:string;license:string};
export class AssetBank {
 private models=new Map<string,T.Group>();private surfaces=new Map<string,{color:T.Texture;normal:T.Texture;roughness:T.Texture}>();
 private loaded:Promise<void>|null=null;
 private fullTexture=false;private textureMode='Tiết kiệm VRAM';private bounds=new Map<string,{size:T.Vector3;mid:T.Vector3;minY:number;skinned:boolean}>();
 setTextureQuality(q:number){if(!this.loaded)this.fullTexture=q>=1.5;}
 getTextureMode(){return this.textureMode;}
 load(onProgress?:(done:number,total:number)=>void){if(!this.loaded)this.loaded=this.start(onProgress);return this.loaded;}
 private async start(onProgress?:(done:number,total:number)=>void){
  const response=await fetch('/assets-packed/manifest.json',{cache:'no-store'});if(!response.ok)throw Error('Asset manifest '+response.status);
  // Keep source materials in repository, but do not download ones not referenced by the current runtime.
  const excluded=new Set(['treasure_chest','plaster_brick_01','stitch_paper_old','stitch_linen_old','stitch_brass']);
  const files=(await response.json() as Asset[]).filter(a=>!excluded.has(a.id));
  let mapping:Record<string,string>={};if(!this.fullTexture){try{const res=await fetch('/assets-performance/manifest.json');if(res.ok)mapping=(await res.json()).mapping||{};}catch{/* originals remain available */}}
  this.textureMode=Object.keys(mapping).length?'Tiết kiệm VRAM · 768px':'Texture gốc';
  const manager=new T.LoadingManager();
  manager.setURLModifier(url=>{if(url.startsWith('blob:')||url.startsWith('data:'))return url;try{const k=decodeURIComponent(new URL(url,location.href).pathname).replace(/^\//,'');return mapping[k]?'/'+mapping[k]:url;}catch{return url;}});
  const loader=new GLTFLoader(manager),fallbackLoader=new GLTFLoader(manager),tx=new T.TextureLoader(manager);
  fallbackLoader.register(parser=>{parser.textureLoader=new T.TextureLoader(manager);return {name:'Desktop image element fallback'};});let done=0,next=0;onProgress?.(done,files.length);
  const task=async (a:Asset)=>{
   if(a.model){
    let path=!this.fullTexture&&a.compactModel?a.compactModel:a.model;
    let file=await loadPackedModel(loader,path).catch(e=>{if(path===a.model)throw e;path=a.model!;return loadPackedModel(loader,path);});
    const missing=(loaded:typeof file)=>{const errors:string[]=[];loaded.scene.traverse(obj=>{if(obj instanceof T.Mesh)for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){const ref=loaded.parser.associations.get(mat)?.materials;const def=ref===undefined?null:loaded.parser.json.materials?.[ref];if(def?.pbrMetallicRoughness?.baseColorTexture&&mat instanceof T.MeshStandardMaterial&&!mat.map)errors.push(mat.name);}});return errors;};
    const firstMissing=missing(file);if(firstMissing.length){console.warn('Retry model texture with image-element decoding:',a.id,firstMissing);try{file=await loadPackedModel(fallbackLoader,path);}catch(e){console.warn('Texture retry failed',a.id,e);}}
    const finalMissing=missing(file);if(finalMissing.length)console.warn('MH3D missing optional base map:',a.id,finalMissing.join(', '));
    let skinned=false;file.scene.traverse(obj=>{if(obj instanceof T.SkinnedMesh)skinned=true;if(obj instanceof T.Mesh){obj.castShadow=true;obj.receiveShadow=true;}});
    const box=new T.Box3().setFromObject(file.scene);this.bounds.set(a.id,{size:box.getSize(new T.Vector3()),mid:box.getCenter(new T.Vector3()),minY:box.min.y,skinned});this.models.set(a.id,file.scene);
   }else if(a.color&&a.normal&&a.roughness){const [color,normal,roughness]=await Promise.all([tx.loadAsync('/'+a.color),tx.loadAsync('/'+a.normal),tx.loadAsync('/'+a.roughness)]);color.colorSpace=T.SRGBColorSpace;this.surfaces.set(a.id,{color,normal,roughness});}
   onProgress?.(++done,files.length);
  };
  await Promise.all(Array.from({length:5},async()=>{while(next<files.length){const a=files[next++];await task(a);}}));
 }
 model(id:string,x:number,y:number,z:number,dimensions:T.Vector3,yaw=0){
  const original=this.models.get(id);if(!original)throw Error('Missing model '+id);
  const {size,mid,minY,skinned}=this.bounds.get(id)!;const object=skinned?cloneSkeleton(original):original.clone(true);
  object.position.set(-mid.x,-minY,-mid.z);const scaled=new T.Group();scaled.add(object);scaled.scale.set(dimensions.x/Math.max(size.x,.001),dimensions.y/Math.max(size.y,.001),dimensions.z/Math.max(size.z,.001));const place=new T.Group();place.add(scaled);place.position.set(x,y,z);place.rotation.y=yaw;return place;
 }
 preview(id:string){const original=this.models.get(id);if(!original)throw Error('Missing model '+id);const object=this.bounds.get(id)?.skinned?cloneSkeleton(original):original.clone(true);object.traverse(o=>{if(o instanceof T.Mesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();});const bb=new T.Box3().setFromObject(object);const size=bb.getSize(new T.Vector3());const center=bb.getCenter(new T.Vector3());object.position.sub(center);const wrapper=new T.Group();wrapper.add(object);wrapper.scale.setScalar(2.4/Math.max(size.x,size.y,size.z,.001));return wrapper;}
 material(id:string,repeatX:number,repeatY:number,tint:number=0xffffff,normalStrength=.55){
  const s=this.surfaces.get(id);if(!s)throw Error('Missing surface '+id);
  const copy=(t:T.Texture)=>{const a=t.clone();a.wrapS=a.wrapT=T.RepeatWrapping;a.repeat.set(repeatX,repeatY);a.anisotropy=this.fullTexture?8:4;a.needsUpdate=true;return a;};
  const material=new T.MeshStandardMaterial({name:id,color:tint,map:copy(s.color),normalMap:copy(s.normal),roughnessMap:copy(s.roughness),normalScale:new T.Vector2(normalStrength,normalStrength),roughness:1,metalness:0});return material;
 }
}
