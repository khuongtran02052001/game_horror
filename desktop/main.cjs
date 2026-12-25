'use strict';
const {app,BrowserWindow,protocol,session,shell,net}=require('electron');
const path=require('node:path');

const fs=require('node:fs/promises');
const origin='minhhon://game';
protocol.registerSchemesAsPrivileged([{scheme:'minhhon',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
if(!app.requestSingleInstanceLock()){app.quit();}
let win;
const allowedURL=u=>{try{const x=new URL(u);return x.protocol==='minhhon:'&&x.hostname==='game';}catch{return false;}};
const refs=new Set(['https://journals.sagepub.com/doi/10.1177/036990027003001','https://jntnull.ntnu.edu.tw/jll/PaperContent.aspx?ItemId=1752&cid=248&loc=en']);
async function open(){
 const root=await fs.realpath(path.join(__dirname,'game'));
 const report=(message)=>{try{void fs.appendFile(path.join(app.getPath('userData'),'minh-hon-render.log'),new Date().toISOString()+' '+message+'\n','utf8').catch(()=>{});}catch{}};
 protocol.handle('minhhon',async request=>{
   if(!allowedURL(request.url)||!['GET','HEAD'].includes(request.method))return new Response('Forbidden',{status:403});
   try{
    const decoded=decodeURIComponent(new URL(request.url).pathname);
    if(decoded.includes('\\')||decoded.includes(':')||decoded.split('/').includes('..')||decoded.includes('\u0000'))return new Response('Forbidden',{status:403});
    const candidate=path.resolve(root,'.'+(decoded==='/'?'/index.html':decoded));
    const relative=path.relative(root,candidate);
    if(relative.startsWith('..')||path.isAbsolute(relative)||!relative)return new Response('Forbidden',{status:403});
    const real=await fs.realpath(candidate);
    const check=path.relative(root,real);
    if(check.startsWith('..')||path.isAbsolute(check))return new Response('Forbidden',{status:403});
    const stat=await fs.stat(real);if(!stat.isFile())return new Response('Not found',{status:404});
    const bytes=request.method==='HEAD'?null:await fs.readFile(real);
    const h=new Headers({'Content-Length':String(stat.size),'Cache-Control':'no-store'});
    const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html;charset=utf-8','.json':'application/json','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.woff2':'font/woff2','.woff':'font/woff','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
    const type=mime[path.extname(real).toLowerCase()];if(type)h.set('Content-Type',type);
    h.set('X-Content-Type-Options','nosniff');
    h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self' blob:; media-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'");
    return new Response(bytes,{status:200,headers:h});
   }catch(e){report('MH3D asset route '+new URL(request.url).pathname+' · '+(e.code||e.message));return new Response('Not found',{status:404});}
 });
 session.defaultSession.setPermissionRequestHandler((wc,p,cb,d)=>cb(wc===win?.webContents&&['pointerLock','fullscreen'].includes(p)&&allowedURL(d.requestingUrl||wc.getURL())));
 session.defaultSession.setPermissionCheckHandler((wc,p,requestingOrigin)=>wc===win?.webContents&&['pointerLock','fullscreen'].includes(p)&&allowedURL(requestingOrigin));
 win=new BrowserWindow({title:'Minh Hôn - Lễ Cưới Không Người · v0.7.2',width:1280,height:800,minWidth:960,minHeight:600,backgroundColor:'#090609',autoHideMenuBar:true,show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,backgroundThrottling:true}});
 win.webContents.setWindowOpenHandler(({url})=>{if(refs.has(url))void shell.openExternal(url);return {action:'deny'};});
 
 win.webContents.on('console-message',(_event,details,legacyMessage)=>{const message=typeof details==='object'?details.message:legacyMessage;if(typeof message==='string'&&(message.includes('MH3D')||message.includes('WebGLRenderer')||message.includes('GLTFLoader')))report(message);});
 win.webContents.on('render-process-gone',(_event,details)=>report('Renderer stopped: '+details.reason));
 win.webContents.on('before-input-event',(event,input)=>{if(input.key==='F12'&&input.type==='keyDown'){event.preventDefault();win.webContents.toggleDevTools();}});
 win.webContents.on('will-navigate',(event,url)=>{if(!allowedURL(url))event.preventDefault();});
 win.once('ready-to-show',()=>win.show());win.on('closed',()=>win=null);
 win.loadURL(origin+(process.argv.includes('--scare-preview')?'/scare-preview.html':process.argv.includes('--fast-renderer')?'/?renderer=optimized':'/'));if(process.argv.includes('--diagnostic'))win.webContents.openDevTools({mode:'detach'});
}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
app.whenReady().then(open);
app.on('window-all-closed',()=>app.quit());
