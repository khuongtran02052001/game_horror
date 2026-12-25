import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {AssetBank} from './assets.ts';
import type {Kind} from './story.ts';
const models:Record<Kind,string>={code:'stitch_ritual_lockbox',order:'stitch_brass_offering_tray',switches:'stitch_signal_box',match:'stitch_family_ledger',seal:'stitch_carved_seal',verdict:'stitch_family_ledger'};
export const propForPuzzle=(kind:Kind)=>models[kind];
/** Interactive, GPU-rendered model close-up; canvas is disposable and no static image is substituted. */
export class PropViewer{
 private renderer:T.WebGLRenderer;private dirty=true;private lastRender=-Infinity;private scene=new T.Scene();private camera=new T.PerspectiveCamera(35,1,.065,20);private object:T.Group;
 private pmrem:T.WebGLRenderTarget;private raf=0;private ro:ResizeObserver;private disposed=false;private dragging=false;private lastX=0;private lastY=0;private yaw=.16;private pitch=.05;private zoom=1;private curr=new Map<T.Object3D,number>();private goal=new Map<T.Object3D,number>();
 private host:HTMLElement;private reduce:boolean;
 constructor(host:HTMLElement,bank:AssetBank,modelId:string,reduce:boolean){this.host=host;this.reduce=reduce;
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.15));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.2;
  host.append(this.renderer.domElement);const canvas=this.renderer.domElement;canvas.setAttribute('aria-label','Mô hình 3D đạo cụ. Kéo để xoay, cuộn để phóng to.');canvas.tabIndex=0;
  this.object=bank.preview(modelId);this.scene.add(this.object,new T.HemisphereLight(0xb5c5d8,0x493529,1.15));
  const env=new RoomEnvironment(),gen=new T.PMREMGenerator(this.renderer);this.pmrem=gen.fromScene(env,.05);this.scene.environment=this.pmrem.texture;this.scene.environmentIntensity=.45;env.dispose();gen.dispose();
  const a=new T.DirectionalLight(0xffc78c,3.0);a.position.set(-3,5,5);const rim=new T.DirectionalLight(0xa9c8ff,1.9);rim.position.set(3,2,-3);this.scene.add(a,rim);
  const resize=()=>{if(this.disposed||!host.clientWidth||!host.clientHeight)return;this.renderer.setSize(host.clientWidth,host.clientHeight);this.camera.aspect=host.clientWidth/host.clientHeight;this.camera.updateProjectionMatrix();this.dirty=true;};this.ro=new ResizeObserver(resize);this.ro.observe(host);resize();
  canvas.addEventListener('pointerdown',e=>{this.dragging=true;this.lastX=e.clientX;this.lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointerup',()=>this.dragging=false);canvas.addEventListener('pointercancel',()=>this.dragging=false);
  canvas.addEventListener('pointermove',e=>{if(!this.dragging)return;this.yaw+=(e.clientX-this.lastX)*.009;this.pitch=T.MathUtils.clamp(this.pitch+(e.clientY-this.lastY)*.007,-.7,.85);this.lastX=e.clientX;this.lastY=e.clientY;this.dirty=true;});
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=T.MathUtils.clamp(this.zoom+e.deltaY*.0007,.72,1.4);this.dirty=true;},{passive:false});canvas.addEventListener('keydown',e=>{this.dirty=true;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.yaw+=(e.key==='ArrowLeft'?-1:1)*.23;}if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();this.pitch=T.MathUtils.clamp(this.pitch+(e.key==='ArrowUp'?.17:-.17),-.7,.85);}});
  this.frame();
 }
 inspect(rotateDelta=0,zoom?:number){this.dirty=true;this.yaw+=rotateDelta;if(zoom!==undefined)this.zoom=zoom;}
 sync(kind:Kind,choice:string[]){this.dirty=true;if(kind==='code'){for(let i=0;i<3;i++){const n=this.object.getObjectByName('Dial_'+i);if(n){const v=Number(choice[i]||0);this.goal.set(n,v*Math.PI/5);}}}
  if(kind==='seal'){const labels=['Trăng','Lá','Nước','Lửa'];for(let i=0;i<3;i++){const n=this.object.getObjectByName('Seal_'+i);if(n)this.goal.set(n,Math.PI/2*Math.max(0,labels.indexOf(choice[i])));}}
  if(kind==='switches'){for(let i=0;i<5;i++){const b=this.object.getObjectByName('Switch_'+i);if(b)this.goal.set(b,choice[i]==='1'?-.25:.25);const l=this.object.getObjectByName('SignalGlow_'+i);if(l instanceof T.Mesh&&!Array.isArray(l.material)&&l.material instanceof T.MeshStandardMaterial){l.material.emissive.copy(l.material.color);l.material.emissiveIntensity=choice[i]==='1'?1.3:0;}}}
 }
 private frame=()=>{if(this.disposed)return;this.raf=requestAnimationFrame(this.frame);const now=performance.now();if(now-this.lastRender<32)return;let animating=false;for(const [node,g]of this.goal){const current=this.curr.get(node)??node.rotation.x;const next=this.reduce||Math.abs(current-g)<.001?g:T.MathUtils.lerp(current,g,.20);if(Math.abs(next-current)>.00001)animating=true;this.curr.set(node,next);node.rotation.x=next;}
  if(!this.dirty&&!animating)return;this.dirty=false;this.lastRender=now;this.object.rotation.set(this.pitch,this.yaw,0);this.camera.position.set(0,1.65*this.zoom,5.2*this.zoom);this.camera.lookAt(0,0,0);this.renderer.render(this.scene,this.camera);};
 dispose(){this.disposed=true;cancelAnimationFrame(this.raf);this.ro.disconnect();this.object.traverse(o=>{if(o instanceof T.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});this.pmrem.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
