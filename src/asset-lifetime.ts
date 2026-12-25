import * as T from 'three';

type Resource=T.Texture|T.BufferGeometry|T.Material|T.Skeleton|T.InstancedMesh;
/** Resources owned by a single scene/bank. Instances share their template geometry
 * and maps; disposing a placement (or closing a prop preview) must not free them. */
export class AssetLifetime {
 private pending=new Set<Resource>();
 private released=new WeakSet<object>();
 private closed=new WeakSet<object>();
 private ended=false;
 own<R extends Resource>(r:R):R{
  if(this.ended)this.release(r);else this.pending.add(r);
  return r;
 }
 private release(r:Resource){
  if(this.released.has(r))return;
  this.released.add(r);r.dispose();
  if(r instanceof T.Texture){
   const image=r.source.data;
   if(typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap&&!this.closed.has(image)){this.closed.add(image);image.close();}
  }
 }
 model(root:T.Object3D){
  const seen=new Set<T.Material>();
  root.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){
    if(o instanceof T.InstancedMesh)this.own(o);
    this.own(o.geometry);
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
     // Shared GLTF geometries/materials/textures are released once across the bank.
     if(seen.has(m))continue;
     seen.add(m);
     // A render-target texture is released with its owning render target.
     for(const value of Object.values(m))if(value instanceof T.Texture&&!value.isRenderTargetTexture)this.own(value);
     this.own(m);
    }
    if(o instanceof T.SkinnedMesh)this.own(o.skeleton);
   }
  });
 }
 dispose(){
  if(this.ended)return;
  this.ended=true;
  for(const r of this.pending)this.release(r);
  this.pending.clear();
 }
}
