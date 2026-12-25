// Desktop route unit test with a mocked Electron API. Does not claim to launch Windows.
const assert=require('node:assert/strict'),fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),Module=require('node:module');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'Minh Hôn QA '));fs.mkdirSync(path.join(dir,'game/assets'),{recursive:true});
for(const f of ['index.html','scare-preview.html','scare-preview.js','scare-preview.css'])fs.copyFileSync(path.join(__dirname,'../dist',f),path.join(dir,'game',f));
fs.writeFileSync(path.join(dir,'game/assets/test.glb'),Buffer.from('glTF'));fs.mkdirSync(path.join(dir,'game/assets-packed'),{recursive:true});fs.copyFileSync(path.join(__dirname,'../public/assets-packed/wooden_bookshelf_worn.glb'),path.join(dir,'game/assets-packed/wooden_bookshelf_worn.glb'));
const shelfBin=path.join(__dirname,'../public/assets/wooden_bookshelf_worn/wooden_bookshelf_worn.bin');fs.copyFileSync(shelfBin,path.join(dir,'game/assets/wooden_bookshelf_worn.bin'));fs.writeFileSync(path.join(dir,'secret.txt'),'never served');
fs.copyFileSync(path.join(__dirname,'../desktop/main.cjs'),path.join(dir,'main.cjs'));
let handler,url,permission,checkPermission,settings;
class Window{
 constructor(opts){settings=opts;this.webContents={setWindowOpenHandler(){},on(){},getURL:()=>url}}
 once(){} on(){} show(){} loadURL(u){url=u;}
}
const mock={app:{requestSingleInstanceLock:()=>true,whenReady:()=>Promise.resolve(),on(){},quit(){}},BrowserWindow:Window,protocol:{registerSchemesAsPrivileged(){},handle(s,fn){assert.equal(s,'minhhon');handler=fn}},session:{defaultSession:{setPermissionRequestHandler(fn){permission=fn},setPermissionCheckHandler(fn){checkPermission=fn}}},shell:{openExternal(){}},net:{fetch:async()=>{throw Error('Do not use file URL network fetch');}}};
const old=Module._load;Module._load=function(n,...args){return n==='electron'?mock:old.call(this,n,...args)};
(async()=>{try{
 require(path.join(dir,'main.cjs'));for(let i=0;i<20&&!handler;i++)await new Promise(resolve=>setTimeout(resolve,25));
 assert.equal(url,process.argv.includes('--scare-preview')?'minhhon://game/scare-preview.html':'minhhon://game/');
 assert.equal(settings.webPreferences.nodeIntegration,false);assert.equal(settings.webPreferences.contextIsolation,true);assert.equal(settings.webPreferences.sandbox,true);assert.equal(settings.webPreferences.webSecurity,true);
 const res=await handler({url:'minhhon://game/',method:'GET'});assert.equal(res.status,200);assert.match(res.headers.get('content-security-policy'),/connect-src 'self' blob:/);assert.match(await res.text(),/Minh Hôn/);
 const preview=await handler({url:'minhhon://game/scare-preview.html',method:'GET'});assert.equal(preview.status,200);assert.match(await preview.text(),/Bảy khoảnh khắc/);
 const model=await handler({url:'minhhon://game/assets/test.glb',method:'GET'});assert.equal(model.headers.get('content-type'),'model/gltf-binary');assert.equal(await model.text(),'glTF');
 const clip=fs.readFileSync(path.join(__dirname,'../public/films/prologue.webm'));fs.writeFileSync(path.join(dir,'game/assets/movie.webm'),clip);
 const media=(method,range)=>handler({url:'minhhon://game/assets/movie.webm',method,headers:new Headers(range?{Range:range}:{})});
 const head=await media('HEAD');assert.equal(head.headers.get('content-type'),'video/webm');assert.equal(head.headers.get('accept-ranges'),'bytes');assert.equal(Number(head.headers.get('content-length')),clip.length);assert.equal((await head.arrayBuffer()).byteLength,0);
 for(const [range,a,b] of [['bytes=0-63',0,63],['bytes=-7',clip.length-7,clip.length-1],['bytes='+(clip.length-4)+'-',clip.length-4,clip.length-1],['bytes='+(clip.length-4)+'-'+(clip.length+99),clip.length-4,clip.length-1]]){
  const r=await media('GET',range);assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),'bytes '+a+'-'+b+'/'+clip.length);assert.equal(Number(r.headers.get('content-length')),b-a+1);assert.ok(Buffer.from(await r.arrayBuffer()).equals(clip.subarray(a,b+1)));
 }
 for(const range of ['bytes=-0','bytes=4-2','bytes='+clip.length+'-','bytes=0-2,4-6']){const r=await media('GET',range);assert.equal(r.status,416);assert.equal(r.headers.get('content-range'),'bytes */'+clip.length);}
 const wav=Buffer.from('RIFF');fs.writeFileSync(path.join(dir,'game/assets/room.wav'),wav);
 const wr=await handler({url:'minhhon://game/assets/room.wav',method:'GET'});assert.equal(wr.headers.get('content-type'),'audio/wav');assert.ok(Buffer.from(await wr.arrayBuffer()).equals(wav));
 const actual=await handler({url:'minhhon://game/assets-packed/wooden_bookshelf_worn.glb',method:'GET'});assert.equal(actual.status,200);assert.equal(actual.headers.get('content-type'),'model/gltf-binary');assert.ok(Buffer.from(await actual.arrayBuffer()).equals(fs.readFileSync(path.join(dir,'game/assets-packed/wooden_bookshelf_worn.glb'))));
 const bin=await handler({url:'minhhon://game/assets/wooden_bookshelf_worn.bin',method:'GET'});assert.equal(bin.status,200);assert.equal(bin.headers.get('content-type'),'application/octet-stream');assert.ok(Buffer.from(await bin.arrayBuffer()).equals(fs.readFileSync(shelfBin)));
 assert.equal((await handler({url:'minhhon://game/%2E%2E%2Fsecret.txt',method:'GET'})).status,403);
 assert.equal((await handler({url:'minhhon://other/',method:'GET'})).status,403);assert.equal((await handler({url:'minhhon://game/',method:'POST'})).status,403);
 assert.equal((await handler({url:'minhhon://game/nonexistent',method:'GET'})).status,404);
 assert.equal((await handler({url:'minhhon://game/',method:'HEAD'})).status,200);
 assert.ok(permission&&checkPermission);
 console.log('Mock Electron protocol/relative path/CSP/worker route OK:',url,'(Unicode & spaces path)');
 }finally{Module._load=old;fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
