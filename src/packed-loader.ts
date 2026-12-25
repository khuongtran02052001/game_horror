import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
/** Fetch a self-contained GLB as bytes. No secondary .bin requests. Include asset
 * identity and exact HTTP status instead of vague GLTFLoader buffer errors. */
export async function loadPackedModel(loader:GLTFLoader,model:string,base=location.href,fetcher:typeof fetch=fetch,signal?:AbortSignal):Promise<GLTF>{
 if(!model.endsWith('.glb'))throw Error('Model runtime không được đóng gói GLB: '+model);
 const url=new URL('/'+model,base);
 let res:Response;
 try{res=await fetcher(url.href,{cache:'no-store',signal});}catch(e){throw Error('Không mở được model '+model+': '+String(e));}
 if(!res.ok)throw Error('Không mở được model '+model+' · HTTP '+res.status);
 let bytes:ArrayBuffer;
 try{bytes=await res.arrayBuffer();}catch(e){throw Error('Không đọc được model '+model+': '+String(e));}
 signal?.throwIfAborted();
 if(bytes.byteLength<20)throw Error('Model GLB thiếu dữ liệu: '+model+' · '+bytes.byteLength+' byte');
 const h=new DataView(bytes);if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==bytes.byteLength)throw Error('Header GLB không khớp: '+model+' · '+bytes.byteLength+' byte');
 try{return await loader.parseAsync(bytes,new URL('./',url).href);}
 catch(e){throw Error('Không xử lý được hình học '+model+': '+String(e));}
}
