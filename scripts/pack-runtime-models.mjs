// Pack original glTF meshes and texture bytes losslessly into self-contained GLB.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {distantIndices} from './build-distant-indices.mjs';
const root=path.resolve('public'),out=path.join(root,'assets-packed');
const manifest=JSON.parse(await readFile(path.join(root,'assets/manifest.json'),'utf8'));
await mkdir(out,{recursive:true});
const packed=[],counts={models:0,bytes:0,buffers:0,images:0};
const mapping=JSON.parse(await readFile(path.join(root,'assets-performance/manifest.json'),'utf8')).mapping;
const hash=b=>createHash('sha256').update(b).digest('hex');
function encode(g,bin){
 const raw=Buffer.from(JSON.stringify(g));const js=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,0x20)]);
 const binary=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);
 const hdr=Buffer.alloc(12),jhdr=Buffer.alloc(8),bhdr=Buffer.alloc(8);
 hdr.write('glTF');hdr.writeUInt32LE(2,4);hdr.writeUInt32LE(12+8+js.length+8+binary.length,8);jhdr.writeUInt32LE(js.length,0);jhdr.write('JSON',4);bhdr.writeUInt32LE(binary.length,0);bhdr.writeUInt32LE(0x004e4942,4);
 return Buffer.concat([hdr,jhdr,js,bhdr,binary]);
}
for(const a of manifest){
 if(!a.model?.endsWith('.gltf')){packed.push(a);continue;}
 const source=path.join(root,a.model),base=path.dirname(source),g=JSON.parse(await readFile(source,'utf8'));
 const chunks=[],offsets=[],verify=[];let total=0;
 function add(b){const align=(4-total%4)%4;if(align){chunks.push(Buffer.alloc(align));total+=align;}const off=total;chunks.push(b);total+=b.length;return off;}
 async function resource(uri){if(uri.startsWith('data:'))return Buffer.from(uri.split(',')[1],'base64');const f=path.resolve(base,decodeURIComponent(uri));if(!f.startsWith(base+path.sep))throw Error('Asset outside model directory '+uri);return readFile(f);}
 for(const b of g.buffers){const data=await resource(b.uri);if(data.length<b.byteLength)throw Error('Short buffer '+a.id);const off=add(data);offsets.push(off);verify.push({uri:b.uri,offset:off,length:data.length,sha256:hash(data)});counts.buffers++;}
 for(const v of g.bufferViews||[]){v.byteOffset=(v.byteOffset||0)+offsets[v.buffer];v.buffer=0;}
 g.bufferViews??=[];const geometryEnd=total,images=[];
 for(const im of g.images||[]){if(!im.uri)continue;const data=await resource(im.uri),uri=im.uri,off=add(data);im.bufferView=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:off,byteLength:data.length});im.mimeType??=uri.toLowerCase().endsWith('.png')?'image/png':'image/jpeg';images.push({view:im.bufferView,uri,index:g.images.indexOf(im)});delete im.uri;verify.push({uri,offset:off,length:data.length,sha256:hash(data)});counts.images++;}
 const bin=Buffer.concat(chunks, total);g.buffers=[{byteLength:bin.length}];
 const glb=encode(g,bin);
 for(const v of verify){if(hash(bin.subarray(v.offset,v.offset+v.length))!==v.sha256)throw Error('Lossless verification failed '+a.id);}
 const target='assets-packed/'+a.id+'.glb';await writeFile(path.join(root,target),glb);
 // LoadingManager URL remapping cannot resize embedded blob: images. Build
 // an alternate *self-contained* GLB with the same accessors and geometry.
 // Avoid duplicate large raw geometry in a separate network request at runtime.
 let compactModel;
 if(images.some(im=>mapping[path.relative(root,path.join(base,decodeURIComponent(im.uri))).split(path.sep).join('/')])){
  const doc=structuredClone(g),parts=[bin.subarray(0,geometryEnd)];let len=geometryEnd;
  for(const {view,uri,index} of images){
   const key=path.relative(root,path.join(base,decodeURIComponent(uri))).split(path.sep).join('/'),dest=mapping[key],v=doc.bufferViews[view];
   const bytes=dest?await readFile(path.join(root,dest)):bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);
   const pad=(4-len%4)%4;parts.push(Buffer.alloc(pad),bytes);len+=pad;v.byteOffset=len;v.byteLength=bytes.length;len+=bytes.length;
   if(dest)doc.images[index].mimeType=dest.toLowerCase().endsWith('.png')?'image/png':'image/jpeg';
  }
  doc.buffers[0].byteLength=len;compactModel='assets-packed/'+a.id+'.compact.glb';
  await writeFile(path.join(root,compactModel),encode(doc,Buffer.concat(parts,len)));
 }
 const lod=distantIndices(a.id,g,bin);const distant=lod?{path:'assets-packed/'+a.id+'.lod.bin',ranges:lod.ranges}:undefined;
 if(lod)await writeFile(path.join(root,distant.path),lod.bytes);
 packed.push({...a,model:target,originalModel:a.model,...(compactModel?{compactModel}:{}),...(distant?{distant}:{})});counts.models++;counts.bytes+=glb.length;
 console.log(a.id,glb.length,'bytes; '+verify.length+' original resources verified');
}
await writeFile(path.join(out,'manifest.json'),JSON.stringify(packed,null,2)+'\n');
await writeFile(path.join(out,'pack-report.json'),JSON.stringify(counts,null,2)+'\n');
console.log(counts);
