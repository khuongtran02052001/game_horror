import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

import type {Kind} from './story.ts';
const models:Record<Kind,string>={code:'stitch_ritual_lockbox',order:'stitch_brass_offering_tray',switches:'stitch_signal_box',match:'stitch_family_ledger',seal:'stitch_carved_seal',verdict:'stitch_family_ledger'};
export const propForPuzzle=(kind:Kind)=>models[kind];
/** Interactive, GPU-rendered model close-up; canvas is disposable and no static image is substituted. */
export class PropViewer{
 private renderer:T.WebGLRenderer;private lastRender=-Infinity;private opened=performance.now();private backInk:T.CanvasTexture|null=null;private backShape:T.PlaneGeometry|null=null;private scene=new T.Scene();private camera=new T.PerspectiveCamera(35,1,.065,20);private object:T.Group;
 private pmrem:T.WebGLRenderTarget;private raf=0;private ro:ResizeObserver;private disposed=false;private dragging=false;private lastX=0;private lastY=0;private yaw=.16;private pitch=.05;private zoom=1;private curr=new Map<T.Object3D,number>();private goal=new Map<T.Object3D,number>();
 private host:HTMLElement;private reduce:boolean;
 constructor(host:HTMLElement,bank:{preview(id:string):T.Group},modelId:string,reduce:boolean){this.host=host;this.reduce=reduce;
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.15));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.2;
  host.append(this.renderer.domElement);const canvas=this.renderer.domElement;canvas.setAttribute('aria-label','Mô hình 3D đạo cụ. Kéo để xoay, cuộn để phóng to.');canvas.tabIndex=0;
  this.object=new T.Group();this.object.add(bank.preview(modelId));if(modelId==='stitch_red_invitation')this.printCardBack();this.scene.add(this.object,new T.HemisphereLight(0xb5c5d8,0x493529,1.15));
  const env=new RoomEnvironment(),gen=new T.PMREMGenerator(this.renderer);this.pmrem=gen.fromScene(env,.05);this.scene.environment=this.pmrem.texture;this.scene.environmentIntensity=.45;env.dispose();gen.dispose();
  const a=new T.DirectionalLight(0xffc78c,3.0);a.position.set(-3,5,5);const rim=new T.DirectionalLight(0xa9c8ff,1.9);rim.position.set(3,2,-3);this.scene.add(a,rim);
  const resize=()=>{if(this.disposed||!host.clientWidth||!host.clientHeight)return;this.renderer.setSize(host.clientWidth,host.clientHeight);this.camera.aspect=host.clientWidth/host.clientHeight;this.camera.updateProjectionMatrix();this.invalidate();};this.ro=new ResizeObserver(resize);this.ro.observe(host);resize();
  canvas.addEventListener('pointerdown',e=>{this.dragging=true;this.lastX=e.clientX;this.lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointerup',()=>this.dragging=false);canvas.addEventListener('pointercancel',()=>this.dragging=false);
  canvas.addEventListener('pointermove',e=>{if(!this.dragging)return;this.yaw+=(e.clientX-this.lastX)*.009;this.pitch=T.MathUtils.clamp(this.pitch+(e.clientY-this.lastY)*.007,-.7,.85);this.lastX=e.clientX;this.lastY=e.clientY;this.invalidate();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=T.MathUtils.clamp(this.zoom+e.deltaY*.0007,.72,1.4);this.invalidate();},{passive:false});canvas.addEventListener('keydown',e=>{this.invalidate();if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.yaw+=(e.key==='ArrowLeft'?-1:1)*.23;}if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();this.pitch=T.MathUtils.clamp(this.pitch+(e.key==='ArrowUp'?.17:-.17),-.7,.85);}});
  this.invalidate();
 }
 inspect(rotateDelta=0,zoom?:number){this.invalidate();this.yaw+=rotateDelta;if(zoom!==undefined)this.zoom=zoom;}
 sync(kind:Kind,choice:string[]){this.invalidate();if(kind==='code'){for(let i=0;i<3;i++){const n=this.object.getObjectByName('Dial_'+i);if(n){const v=Number(choice[i]||0);this.goal.set(n,v*Math.PI/5);}}}
  if(kind==='seal'){const labels=['Trăng','Lá','Nước','Lửa'];for(let i=0;i<3;i++){const n=this.object.getObjectByName('Seal_'+i);if(n)this.goal.set(n,Math.PI/2*Math.max(0,labels.indexOf(choice[i])));}}
  if(kind==='switches'){for(let i=0;i<5;i++){const b=this.object.getObjectByName('Switch_'+i);if(b)this.goal.set(b,choice[i]==='1'?-.25:.25);const l=this.object.getObjectByName('SignalGlow_'+i);if(l instanceof T.Mesh&&!Array.isArray(l.material)&&l.material instanceof T.MeshStandardMaterial){l.material.emissive.copy(l.material.color);l.material.emissiveIntensity=choice[i]==='1'?1.3:0;}}}
 }
 /** The reverse seen on turning the object is addressed, not an overlit
  * featureless rectangle. All inscriptions come from the first clue. */
 private printCardBack(){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=540;const g=canvas.getContext('2d');if(!g)return;
  g.fillStyle='#bc9b6e';g.fillRect(0,0,384,540);g.strokeStyle='#70412d';g.lineWidth=3;g.strokeRect(17,19,350,502);
  g.textAlign='center';g.fillStyle='#702e24';g.font='bold 30px Georgia';g.fillText('THIỆP CHỨNG LỄ',192,115,324);
  g.fillStyle='#362a21';g.font='italic 24px Georgia';g.fillText('Kính mời đến',192,211);g.font='bold 39px Georgia';g.fillText('Nhà số 7',192,272);
  g.font='23px Georgia';g.fillText('18 tháng Chạp, 1968',192,351);
  this.backInk=new T.CanvasTexture(canvas);this.backInk.colorSpace=T.SRGBColorSpace;const bounds=new T.Box3().setFromObject(this.object),size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3());
  this.backShape=new T.PlaneGeometry(size.x*.89,size.y*.94);const back=new T.Mesh(this.backShape,new T.MeshStandardMaterial({map:this.backInk,roughness:.98}));back.name='Inscription on reverse';back.rotation.y=Math.PI;back.position.set(mid.x,mid.y,bounds.min.z-.002);this.object.add(back);
 }
 private invalidate(){if(!this.disposed&&!this.raf)this.raf=requestAnimationFrame(this.frame);}
 private frame=(now:number)=>{
  this.raf=0;if(this.disposed||!this.host.isConnected||!this.host.clientWidth||!this.host.clientHeight)return;
  const elapsed=now-this.lastRender;if(elapsed<1000/30-1){this.invalidate();return;}
  const blend=Number.isFinite(elapsed)?1-Math.exp(-Math.min(elapsed,60)/90):1;
  let moving=false;
  for(const [node,g]of this.goal){const current=this.curr.get(node)??node.rotation.x;const next=this.reduce||Math.abs(current-g)<.002?g:T.MathUtils.lerp(current,g,blend);if(next!==g)moving=true;this.curr.set(node,next);node.rotation.x=next;}
  const lift=this.reduce?1:T.MathUtils.clamp((now-this.opened)/420,0,1);
  this.object.rotation.set(this.pitch-.10*(1-lift),this.yaw-.19*(1-lift),0);this.object.position.y=-.14*(1-lift)**2;
  this.lastRender=now;this.camera.position.set(0,1.65*this.zoom,5.2*this.zoom);this.camera.lookAt(0,0,0);this.renderer.render(this.scene,this.camera);
  if(moving||lift<1)this.invalidate();
 };
 dispose(){this.disposed=true;cancelAnimationFrame(this.raf);this.ro.disconnect();this.object.traverse(o=>{if(o instanceof T.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});this.backShape?.dispose();this.backInk?.dispose();this.pmrem.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}
