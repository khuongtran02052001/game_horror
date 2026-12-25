// Offline-only LOD. Keep original vertices, UV seams, normals, materials and
// the complete original GLB. Only a second triangle index list is generated.
import optimizer from 'meshoptimizer';
const {MeshoptSimplifier:simplifier}=optimizer;
await simplifier.ready;
const budgeted=new Set(['book_encyclopedia_set_01','vintage_cabinet_01','old_bed_frame','brass_candleholders','tea_set_01','desk_lamp_arm_01','binder_notebook','vintage_suitcase','wooden_broom','ornate_mirror_01','wooden_bowl_01','chinese_console_table','ceramic_vase_01','wooden_bookshelf_worn']);
export function distantIndices(id,doc,bin){
 if(!budgeted.has(id))return null;
 function accessor(n,Vec,N){
  const a=doc.accessors[n],v=doc.bufferViews[a.bufferView],type=a.componentType;
  const bytes=type===5121?1:type===5123?2:4,start=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||N*bytes;
  const get=type===5126?'readFloatLE':type===5125?'readUInt32LE':type===5123?'readUInt16LE':'readUInt8';
  const dest=new Vec(a.count*N);
  for(let i=0;i<a.count;i++)for(let j=0;j<N;j++)dest[i*N+j]=bin[get](start+i*stride+j*bytes);
  return dest;
 }
 const ranges=[],chunks=[];let count=0;
 for(const [mesh,m]of doc.meshes.entries())for(const [primitive,p]of m.primitives.entries()){
  if(p.mode!==undefined&&p.mode!==4||p.indices===undefined||p.targets?.length||'JOINTS_0' in p.attributes)continue;
  const idx=doc.accessors[p.indices],pos=doc.accessors[p.attributes.POSITION];
  if(idx.count<2400||pos.type!=='VEC3'||pos.componentType!==5126||pos.sparse||idx.sparse)continue;
  const indices=accessor(p.indices,Uint32Array,1),positions=accessor(p.attributes.POSITION,Float32Array,3);
  const [out,error]=simplifier.simplify(indices,positions,3,Math.floor(indices.length*.38/3)*3,.0018,['LockBorder']);
  if(out.length>=indices.length*.88)continue;
  ranges.push({mesh,primitive,first:count,count:out.length,source:indices.length,error});
  // Encode LE independent of platform endianness.
  const bytes=Buffer.alloc(out.length*4);for(let i=0;i<out.length;i++)bytes.writeUInt32LE(out[i],i*4);
  chunks.push(bytes);count+=out.length;
 }
 return chunks.length?{bytes:Buffer.concat(chunks),ranges}:null;
}
