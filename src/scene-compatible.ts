import {interiorMask,integratedRenderer,softwareRenderer} from './room-budget.ts';
import {makeCurtainWave} from './curtain-buffer.ts';
import {FrameGovernor,FrameWindow,renderRatio,profiles,batchStaticMeshes,type BatchStats,type FpsCap} from './render-budget.ts';
import {scareFrame,EncounterDirector,revealEncounter,type FragmentRequest} from './scare-direction.ts';
import {EncounterSight} from './encounter-sight.ts';
import {SliceArt} from './slice-art.ts';
import {SliceActor} from './slice-actor.ts';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {PropViewer,propForPuzzle} from './prop-viewer-compatible.ts';
import type {Kind} from './story.ts';
import type {Shot} from './films.ts';
import {rigMai,poseMai,poseMaiHorror,type MaiRig} from './actor.ts';
import {FerryStage,type Era} from './history-stage.ts';
import {HistoricalCast} from './history-actors.ts';
import {AssetBank} from './assets-compatible.ts';
import {aim,walkVector,type Block} from './fpv.ts';
import {smoothstep,easeDoor,rainY,ripple} from './motion.ts';
import {rooms,doors,wallsFor,roomAt,houseWalk,type Room,type Door} from './house.ts';
import {chapters} from './story.ts';
import {evidenceArt,evidenceReading} from './evidence-art.ts';
const rnd=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const clamp=T.MathUtils.clamp;
function canvasTexture(w:number,h:number,paint:(g:CanvasRenderingContext2D)=>void){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d')!);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function paperMap(title:string,body:string,red=false){const style=evidenceArt(title),w=640,h=Math.round(w*style.h/style.w);return canvasTexture(w,h,g=>{
 g.fillStyle=red?'#7e312f':style.paper;g.fillRect(0,0,w,h);
 for(let i=0;i<1400;i++){g.fillStyle=i%2?'#482e1d19':'#fff5db20';g.fillRect(rnd(i)*w,rnd(i+90)*h,Math.max(1,rnd(i+4)*17),1+rnd(i+7)*5);}
 g.strokeStyle=style.kind==='invitation'?'#c3a066':'#5d463b66';g.lineWidth=3;g.strokeRect(19,19,w-38,h-38);
 if(style.kind==='ticket'){for(let j=30;j<h-25;j+=12){g.fillStyle='#4c3a2d77';g.fillRect(w-100,j,3,7);} }
 if(style.kind==='ledger'||style.kind==='letter'){for(let j=125;j<h-30;j+=35){g.fillStyle='#73654925';g.fillRect(32,j,w-64,1);}}
 g.fillStyle=style.ink;g.textAlign='center';g.font='bold '+(style.kind==='ticket'?31:46)+'px Georgia';g.fillText(style.by.toLocaleUpperCase('vi'),w/2,82,w-65);
 g.font='bold 29px Georgia';g.fillText(title,w/2,128,w-70);g.font=(style.kind==='letter'?'italic ':'')+'23px Georgia';
 const words=evidenceReading(body).body.split(' ');let line='',y=170;for(const word of words){const next=(line+' '+word).trim();if(g.measureText(next).width>w-85){g.fillText(line,w/2,y);line=word;y+=30;}else line=next;if(y>h-77)break;}g.fillText(line,w/2,y);
 g.font='italic 18px Georgia';g.fillText(style.date||style.by,w/2,h-32,w-60);
 if(style.kind==='official'||style.kind==='ledger'){g.strokeStyle='#8c343d88';g.strokeRect(w-145,h-95,79,53);g.fillStyle='#8b3440aa';g.font='bold 17px Georgia';g.fillText('HỒ SƠ',w-105,h-65);}
 });}
function shadowMap(){return canvasTexture(128,128,g=>{const a=g.createRadialGradient(64,64,2,64,64,63);a.addColorStop(0,'#000a');a.addColorStop(.55,'#0005');a.addColorStop(1,'#0000');g.fillStyle=a;g.fillRect(0,0,128,128);});}
type GateVisual={door:Door;pivots:T.Group[];progress:number;curtains:Curtain[]};
type Curtain={mesh:T.Mesh<T.PlaneGeometry>;wave:ReturnType<typeof makeCurtainWave>;dir:number;x:number;z:number;};
type Rain={mesh:T.LineSegments;seeds:{x:number;z:number;y:number;speed:number}[]};
type Ripple={mesh:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;phase:number;};
type Beat={room:number;time:number;presented?:boolean};
export class CompatibleScene{
 private frameWindow=new FrameWindow();private pointSources:T.PointLight[]=[];private pointBudget:T.PointLight[]=[];private slatLights:T.SpotLight[]=[];private lightPicks:T.PointLight[]=[];
 private budgetX=Infinity;private budgetZ=Infinity;private budgetRoom:number|null=-1;private budgetMask=-1;private budgetTier=-1;private budgetFilm=false;private budgetDirty=true;
 private renderer:T.WebGLRenderer;private inputEvents=new AbortController();private environmentTarget:T.WebGLRenderTarget;private governor=new FrameGovernor();private fpsCap:FpsCap=60;private lastRender=-Infinity;private nextRender=-Infinity;private oldCap=0;private lastShadow=-Infinity;private lastStats=0;private sampleMs=0;private sampleFrames=0;private previewMode=false;private filmPaused=false;private pausedFrameDirty=false;private idleFrameDirty=true;private statSink:((s:string)=>void)|null=null;private gpu='WebGL';private resizeObserver:ResizeObserver|null=null;private world=new T.Scene();private camera=new T.PerspectiveCamera(75,1,.06,60);private house=new T.Group();
 private bank=new AssetBank();private sliceArt:SliceArt|null=null;private sliceActor:SliceActor|null=null;private ready=false;private disposed=false;private built=false;private collectingArchitecture=false;private architectureBatch:BatchStats|null=null;private chapter=0;private solved=new Set<number>();private blocks:Block[]=[];private targets:T.Mesh[]=[];private pickList:T.Mesh[]=[];private pickRoom=-1;private hitBuffer:T.Intersection[]=[];private unlocked=new Set<number>();
 private active=false;private mouseOver=false;private wasLocked=false;private pressed=new Set<string>();private yaw=0;private pitch=0;private last=performance.now();private clock=0;private moving=0;private gait=0;private footDistance=.48;
 private torch:T.SpotLight;private moon:T.DirectionalLight;private ray=new T.Raycaster();private center=new T.Vector2(0,0);
 private sensitivity=.0021;private quality=.85;private reduced=false;private brightness=1.05;private shadowTex=shadowMap();
 private wall!:T.MeshStandardMaterial;private wood!:T.MeshStandardMaterial;private floor!:T.MeshStandardMaterial;private wet!:T.MeshStandardMaterial;private facade!:T.MeshStandardMaterial;private roofMetal!:T.MeshStandardMaterial;private roofClay!:T.MeshStandardMaterial;private moss!:T.MeshStandardMaterial;private soil!:T.MeshStandardMaterial;private dampWall!:T.MeshStandardMaterial;private silk!:T.MeshStandardMaterial;private floorWood!:T.MeshStandardMaterial;private reflectors:{room:number;mesh:Reflector}[]=[];private propViewer:PropViewer|null=null;private heldTorch:T.Group|null=null;private lockedModels=new Map<number,T.Group>();private artProps:T.Group[]=[];
 private dark=new T.MeshStandardMaterial({name:'dark',color:0x211c19,roughness:.88});private iron=new T.MeshStandardMaterial({name:'iron',color:0x504330,metalness:.78,roughness:.51});
 private cloth=new T.MeshStandardMaterial({name:'cloth',color:0x502225,roughness:1,side:T.DoubleSide});private linen=new T.MeshStandardMaterial({name:'linen',color:0xb6a58e,roughness:.94});
 private masonry=new T.MeshStandardMaterial({name:'masonry',color:0x6f7060,roughness:.93});private water=new T.MeshPhysicalMaterial({name:'water',color:0x182a2f,metalness:.42,roughness:.15,clearcoat:1,clearcoatRoughness:.08});
 private gates:GateVisual[]=[];private curtains:Curtain[]=[];private rains:Rain[]=[];private ripples:Ripple[]=[];private lamps:{light:T.PointLight;power:number;phase:number;room:number}[]=[];
 private filmView:{position:T.Vector3;quaternion:T.Quaternion;torch:boolean;moon:T.Color;intensity:number;fov:number;background:T.Color;fog:T.Color;density:number}|null=null;private filmEra:Era='present';private ferryStage:FerryStage|null=null;private cast:HistoricalCast|null=null;private memorySet=new T.Group();private keyProp:T.Group|null=null;private ghostMaterials:T.Material[]=[];private frame=0;private beat:Beat|null=null;private scareLamp=1;private scareTorch=1;private ghostContact:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|null=null;private director=new EncounterDirector();private encounterSight=new EncounterSight();private scaresEnabled=true;private apparition:T.Group|null=null;private maiRig:MaiRig|null=null;private warningSign:T.Mesh|null=null;private chairs:T.Group[]=[];private prevRoom:number|null=null;private finale:{kind:'liberate'|'leave'|'accept';t:number}|null=null;
 private host:HTMLElement;private interact:(id:number)=>void;private highlight:(id:number|null)=>void;private pause:()=>void;private enter:(id:number)=>void;
 constructor(host:HTMLElement,interact:(id:number)=>void,highlight:(id:number|null)=>void,pause:()=>void,enter:(id:number)=>void=()=>{}){this.host=host;this.interact=interact;this.highlight=highlight;this.pause=pause;this.enter=enter;
  this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.quality));const gl=this.renderer.getContext();try{const dbg=gl.getExtension('WEBGL_debug_renderer_info');if(dbg)this.gpu=String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));}catch{}this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=this.brightness;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.type=T.PCFSoftShadowMap;host.append(this.renderer.domElement);this.renderer.domElement.tabIndex=0;
  this.world.background=new T.Color(0x101720);this.world.fog=new T.FogExp2(0x111a21,.024);this.world.add(this.house,new T.HemisphereLight(0x8da4c6,0x594236,.25),this.camera);
  const pmrem=new T.PMREMGenerator(this.renderer),env=new RoomEnvironment();const rt=pmrem.fromScene(env,.08);this.environmentTarget=rt;this.world.environment=rt.texture;this.world.environmentIntensity=.13;env.dispose();pmrem.dispose();
  this.moon=new T.DirectionalLight(0x86a9d1,.86);this.moon.position.set(-10,13,4);this.moon.target.position.set(0,1,-3);this.moon.castShadow=true;this.moon.shadow.mapSize.set(2048,2048);Object.assign(this.moon.shadow.camera,{left:-18,right:18,top:19,bottom:-19,near:.1,far:48});this.moon.shadow.bias=-.0004;this.moon.shadow.normalBias=.02;this.world.add(this.moon,this.moon.target);
  this.torch=new T.SpotLight(0xf3e5ca,66,14,.44,.78,1.8);this.torch.position.set(.16,.025,.12);this.torch.target.position.set(0,-.04,-5);this.camera.add(this.torch,this.torch.target);this.camera.rotation.order='YXZ';
  const resize=()=>{if(this.disposed)return;this.pausedFrameDirty=true;this.idleFrameDirty=true;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;this.renderer.setPixelRatio(renderRatio(w,h,devicePixelRatio,this.governor.tier,this.governor.scale));this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();};this.resizeObserver=new ResizeObserver(resize);this.resizeObserver.observe(host);resize();
  const c=this.renderer.domElement,events={signal:this.inputEvents.signal};c.addEventListener('pointerenter',()=>this.mouseOver=true,events);c.addEventListener('pointerleave',()=>this.mouseOver=false,events);
  c.addEventListener('click',()=>{if(!this.active)return;if(document.pointerLockElement!==c){this.capturePointer();return;}const i=this.pick();if(i!==null)this.interact(i);},events);
  c.addEventListener('mousemove',e=>{if(!this.active||!this.ready||document.pointerLockElement!==c&&!this.mouseOver)return;const a=aim(this.yaw,this.pitch,e.movementX,e.movementY,this.sensitivity);this.yaw=a.yaw;this.pitch=a.pitch;},events);
  document.addEventListener('pointerlockchange',()=>{const own=document.pointerLockElement===c,release=this.wasLocked&&!own;this.wasLocked=own;if(release&&this.active)this.pause();},events);
  window.addEventListener('keydown',e=>{if(!this.active||!this.ready)return;const k=e.key.toLowerCase();if(['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright','e','f'].includes(k)){e.preventDefault();this.pressed.add(k);if(k==='e'&&!e.repeat){const i=this.pick();if(i!==null)this.interact(i);}if(k==='f'&&!e.repeat)this.torch.visible=!this.torch.visible;}},events);
  window.addEventListener('keyup',e=>this.pressed.delete(e.key.toLowerCase()),events);window.addEventListener('blur',()=>this.pressed.clear(),events);
  this.camera.position.set(-2.21,1.65,7.22);this.yaw=-.41;this.camera.rotation.set(0,this.yaw,0);this.loop();
 }
 async init(progress?:(done:number,total:number)=>void){await this.bank.load(progress);if(this.disposed)throw Error('Khởi tạo 3D đã huỷ');
  this.wood=this.bank.material('old_planks_02',2,2,0x957b65,.78);
  this.facade=this.bank.material('dark_wooden_planks',2,1,0x9b8770,.8);
  this.wall=this.bank.material('worn_mossy_plasterwall',2,1.5,0xe0d4bd,.57);this.dampWall=this.bank.material('worn_mossy_plasterwall',2,1.6,0xc2c2b3,.74);
  this.floor=this.bank.material('stitch_cement_flower',5,4,0xc5b79e,.72);this.floorWood=this.bank.material('dark_wooden_planks',2,3,0xb2a18c,.65);
  this.wet=this.bank.material('worn_tile_floor',4,3,0x9ba5a6,.52);this.wet.roughness=.57;this.wet.metalness=.04;
  this.roofMetal=this.bank.material('rusty_corrugated_iron',4,3,0xa0a3a5,.69);this.roofMetal.metalness=.55;
  this.roofClay=this.bank.material('clay_roof_tiles_02',4,3,0xb09070,.85);
  this.moss=this.bank.material('mossy_brick',2,1,0x929c7b,.85);this.soil=this.bank.material('brown_mud_leaves_01',4,3,0x8f9984,.72);
  this.silk=this.bank.material('stitch_wedding_silk',1,1,0xa56c66,.35);this.silk.side=T.DoubleSide;this.silk.roughness=.86;
  this.cloth=this.silk;this.build();this.installRoomBudget();this.sliceArt=new SliceArt(this.house);this.sliceActor=new SliceActor(this.bank);this.house.add(this.sliceActor.root);this.buildMemory();this.ferryStage=new FerryStage(this.bank);this.world.add(this.ferryStage.root);this.cast=new HistoricalCast(this.bank);this.world.add(this.cast.root);this.ready=true;
  this.heldTorch=this.bank.model('stitch_flashlight',.31,-.255,-.58,new T.Vector3(.105,.105,.32),0);this.heldTorch.rotation.x=-.20;this.heldTorch.rotation.y=-.12;this.heldTorch.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});this.camera.add(this.heldTorch);this.refreshRoomBudget();
 }
 verifyFrame(){if(!this.ready)throw Error('3D chưa khởi tạo');const ctx=this.renderer.getContext();if(ctx.isContextLost())throw Error('WebGL context bị mất');this.renderer.shadowMap.needsUpdate=true;this.renderer.render(this.world,this.camera);if(ctx.isContextLost()||this.renderer.info.render.calls<1)throw Error('Không render được hình học 3D');return this.renderer.info.render.calls;}
 openProp(host:HTMLElement,kind:Kind|undefined,choice:string[]=[]){this.closeProp();if(!this.ready)return false;try{this.propViewer=new PropViewer(host,this.bank,kind?propForPuzzle(kind):'stitch_red_invitation',this.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches);if(kind)this.propViewer.sync(kind,choice);return true;}catch(e){console.warn('3D close-up unavailable',e);return false;}}
 syncProp(kind:Kind,choice:string[]){this.propViewer?.sync(kind,choice);const model=this.lockedModels.get(this.chapter);if(!model)return;
  if(kind==='code')for(let i=0;i<3;i++){const o=model.getObjectByName('Dial_'+i);if(o)o.rotation.x=Number(choice[i]||0)*Math.PI/5;}
  if(kind==='seal')for(let i=0;i<3;i++){const o=model.getObjectByName('Seal_'+i);if(o)o.rotation.x=Math.PI/2*Math.max(0,['Trăng','Lá','Nước','Lửa'].indexOf(choice[i]));}
  if(kind==='switches')for(let i=0;i<5;i++){const o=model.getObjectByName('SignalGlow_'+i);if(o instanceof T.Mesh&&!Array.isArray(o.material)&&o.material instanceof T.MeshStandardMaterial){o.material.emissive.copy(o.material.color);o.material.emissiveIntensity=choice[i]==='1'?1.3:0;}}
 }
 rotateProp(delta:number,zoom?:number){this.propViewer?.inspect(delta,zoom);}
 closeProp(){this.propViewer?.dispose();this.propViewer=null;}
 capturePointer(){if(!this.active||!this.ready||document.pointerLockElement===this.renderer.domElement)return;this.renderer.domElement.focus();try{const r=this.renderer.domElement.requestPointerLock() as unknown as Promise<void>|void;if(r&&typeof r.catch==='function')void r.catch(()=>{});}catch{}}
 setSensitivity(v:number){this.sensitivity=clamp(v,.0008,.004);}
 setQuality(v:number){this.bank.setTextureQuality(v);this.governor.setQuality(v,softwareRenderer(this.gpu)?'software':integratedRenderer(this.gpu)?'integrated':'standard');this.budgetDirty=true;this.applyProfile();}
 setFpsCap(cap:FpsCap){this.fpsCap=cap;this.nextRender=-Infinity;}
 setFilmPaused(v:boolean){this.filmPaused=v;this.pausedFrameDirty=true;}
 private renderPausedFrame(now:number){
  if(!this.filmPaused||!this.filmView)return false;
  // Keep clocks frozen and present only on a camera/viewport change (e.g. Next).
  this.last=now;this.nextRender=this.lastRender=-Infinity;
  if(this.pausedFrameDirty&&this.ready){this.renderer.shadowMap.needsUpdate=true;this.renderer.render(this.world,this.camera);this.pausedFrameDirty=false;}
  return true;
 }
 setStatsSink(fn:(v:string)=>void){this.statSink=fn;}
 private applyProfile(){this.idleFrameDirty=true;const p=profiles[this.governor.tier];this.quality=p.maxRatio;this.renderer.setPixelRatio(renderRatio(this.host.clientWidth,this.host.clientHeight,devicePixelRatio,this.governor.tier,this.governor.scale));this.renderer.setSize(this.host.clientWidth,this.host.clientHeight);
  const shadow=this.moon.shadow;if(shadow.mapSize.x!==p.shadow){shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(p.shadow,p.shadow);}
  this.lastShadow=-Infinity;this.renderer.shadowMap.needsUpdate=true;}
 // Fixed shader light count on each tier: move bounded slots between room lamps
 // instead of rendering the lamps in every closed room for every lit pixel.
 private installRoomBudget(){
  this.pointSources=this.house.children.filter((o):o is T.PointLight=>o instanceof T.PointLight);
  this.slatLights=this.house.children.filter((o):o is T.SpotLight=>o instanceof T.SpotLight&&!!o.map);
  for(const light of this.pointSources){light.userData.visualRoom=roomAt(light.position.x,light.position.z);light.visible=false;}
  this.pointBudget=Array.from({length:Math.min(this.pointSources.length,profiles[2].lights)},()=>{const light=new T.PointLight(0xffffff,0,1,2);this.house.add(light);return light;});
 }
 private refreshRoomBudget(){
  const camera=this.camera.position,filming=!!this.filmView||!!this.finale||this.previewMode;
  // roomAt deliberately leaves a small neutral band at thresholds for collisions.
  // Retain the last valid cell there, rather than briefly unmask the entire house.
  const room=roomAt(camera.x,camera.z)??(!filming&&this.budgetRoom!==null&&this.budgetRoom>=0?this.budgetRoom:null);
  const openMask=this.gates.reduce((mask,g,i)=>g.progress>.015?mask|(1<<i):mask,0),tier=this.governor.tier;
  const changed=this.budgetDirty||tier!==this.budgetTier||room!==this.budgetRoom||filming!==this.budgetFilm||openMask!==this.budgetMask||
   (camera.x-this.budgetX)**2+(camera.z-this.budgetZ)**2>.16;
  if(changed){
   this.budgetDirty=false;this.budgetTier=tier;this.budgetMask=openMask;this.budgetRoom=room;this.budgetFilm=filming;this.budgetX=camera.x;this.budgetZ=camera.z;
   let shadowDirty=false;const mask=filming?-1:interiorMask(camera.x,camera.z,room,openMask),profile=profiles[tier];
   const inView=(id:number|null)=>id==null||!!(mask&(1<<id));
   for(const model of this.artProps){
    // Only decorative props in wholly occluded interiors are hidden. Preserve
    // author visibility of actors, doors, ray targets and everything in films.
    const distance=Math.hypot(model.position.x-camera.x,model.position.z-camera.z);
    const visible=(filming||inView(model.userData.visualRoom))&&distance<(filming?25:profile.decorDistance);
    shadowDirty||=model.visible!==visible;model.visible=visible;
    if(model.visible)this.bank.setDistant(model,!filming&&tier<2&&distance>(tier===0?2.7:3.6));
   }
   // Always retain some exterior atmosphere beyond a doorway. Rank actual
   // candidates by influence, not arbitrary room numbering.
   const rank=(l:T.PointLight)=>l.position.distanceToSquared(camera)/(l.distance*l.distance)+
     (l.userData.visualRoom===room?0:inView(l.userData.visualRoom)?.12:10);
   this.lightPicks=this.pointSources.filter(l=>inView(l.userData.visualRoom)).sort((a,b)=>rank(a)-rank(b)).slice(0,profile.lights);
   this.pointBudget.forEach((l,i)=>{const src=this.lightPicks[i];l.visible=i<profile.lights;if(!src)l.intensity=0;if(src){l.position.copy(src.position);l.color.copy(src.color);l.distance=src.distance;l.decay=src.decay;}});
   for(const l of this.slatLights){const visible=filming||inView(roomAt(l.position.x,l.position.z));shadowDirty||=l.visible!==visible;l.visible=visible;}
   if(shadowDirty)this.lastShadow=-Infinity;
  }
  for(let i=0;i<this.lightPicks.length;i++)this.pointBudget[i].intensity=this.lightPicks[i].intensity;
 }
 private stats(now:number,interval:number){this.frameWindow.add(interval);if(interval>0&&Number.isFinite(interval)){this.sampleMs+=interval;this.sampleFrames++;}if(now-this.lastStats<650)return;const fps=this.sampleFrames?1000*this.sampleFrames/this.sampleMs:0,info=this.renderer.info,can=this.renderer.domElement;
  this.statSink?.(fps.toFixed(1)+' FPS · '+(fps?1000/fps:0).toFixed(1)+' ms · P95 '+this.frameWindow.p95().toFixed(1)+' ms | '+can.width+'×'+can.height+' | Tương thích 3D\nGPU '+this.gpu+'\nDraw '+info.render.calls+' · '+info.render.triangles.toLocaleString('vi')+' tam giác · '+info.memory.textures+' texture\n'+this.bank.textureMode+' · '+(this.governor.auto?'Auto ':'')+profiles[this.governor.tier].name+' · '+Math.round(this.governor.scale*100)+'% · hình khối kiến trúc '+(this.architectureBatch?.before??0)+' → '+(this.architectureBatch?.after??0));this.sampleMs=this.sampleFrames=0;this.lastStats=now;}
 setFov(v:number){this.idleFrameDirty=true;this.camera.fov=clamp(v,65,90);this.camera.updateProjectionMatrix();}
 setBrightness(v:number){this.idleFrameDirty=true;this.brightness=clamp(v,.75,1.6);this.renderer.toneMappingExposure=this.brightness;}
 setReducedMotion(v:boolean){this.reduced=v;if(v)this.cancelScare();}
 setScaresEnabled(v:boolean){this.scaresEnabled=v;if(!v)this.cancelScare();}
 resetScareSession(){this.director.restart();if(this.beat)this.resetBeat();}
 private cancelScare(){this.director.cancel();if(this.beat)this.resetBeat();}
 setRoom(n:number,_clues:string[],_puzzle:string,solved:number[]=[],preservePosition=false){if(!this.ready)return;this.endCinematic();this.resetBeat();this.chapter=n;this.syncProgress(solved,true);if(!preservePosition){const r=rooms[n];this.camera.position.set(r.spawn[0],1.65,r.spawn[1]);this.yaw=n===0?-.41:n===1?-.24:n===2?Math.PI/2:n===3?-Math.PI/2:n===4?Math.PI/2:n===5?Math.PI:0;this.pitch=0;this.prevRoom=n;}this.camera.rotation.set(this.pitch,this.yaw,0);this.highlight(null);}
 syncProgress(solved:number[],instant=false){this.solved=new Set(solved);if(instant)for(const g of this.gates){g.progress=this.solved.has(g.door.required)?1:0;this.updateGate(g);}}
 scareBeat(room:number){if(this.ready&&this.scaresEnabled&&!this.reduced&&this.chapter===room&&!this.beat){
  const p=this.camera.position;this.director.arm(room,p.x,p.z,this.yaw,this.pitch);
 }}
 // Isolated developer preview: use the existing gameplay beat, but frame its target
 // without activating input, pointer lock, progression or save storage.
 previewStage(room:number){
  this.previewMode=true;this.endFilm();this.setActive(false);this.setRoom(room,[],'',Array.from({length:room+1},(_,i)=>i));
  this.resetBeat();
  this.chairs.forEach((m,i)=>m.rotation.y=(i===0?-1:1)*Math.PI/2);
  const cams:[number,number,number][]=[[-2.21,1.65,7.22],[-1.45,1.65,2.65],[-6.24,1.57,-.68],[6,1.62,.1],[3.55,1.65,-11.7],[0,1.65,-8.7]];
  const looks:[number,number,number][]=[[0,1.25,3.77],[0,1.25,-3.08],[-7.25,1.38,-1.0],[7.85,2.02,-2.64],[-2.5,1.25,-13.55],[.15,1.25,-4.55]];
  this.camera.position.fromArray(cams[room]);this.camera.lookAt(...looks[room]);this.torch.visible=true;
 }
 previewTrigger(room:number,afterMemory=false){if(!this.ready||this.chapter!==room)return;this.beat={room,time:afterMemory?.32:0,presented:afterMemory};}
 previewIsPlaying(){return this.beat!==null;}

 setActive(on:boolean){if(on&&!this.active)this.frameWindow.clear();this.idleFrameDirty=true;this.active=on;if(!on){this.pressed.clear();this.wasLocked=false;if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock();}}
 dispose(){
  if(this.disposed)return;this.disposed=true;this.ready=false;this.inputEvents.abort();
  this.closeProp();this.setActive(false);this.resizeObserver?.disconnect();
  // A single owner sweeps shared GLB and generated scene geometry/materials.
  this.bank.dispose(this.world);
  this.world.traverse(o=>{
   // Reflector.dispose would release its material a second time.
   if(o instanceof Reflector)o.getRenderTarget().dispose();
   if(o instanceof T.SpotLight){o.map?.dispose();o.dispose();}
   else if(o instanceof T.PointLight||o instanceof T.DirectionalLight)o.dispose();
  });
  this.world.environment=null;this.environmentTarget.dispose();this.renderer.dispose();this.renderer.domElement.remove();
 }
 private box(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material,rounded=false,parent:T.Object3D=this.house){const o=new T.Mesh(rounded?new RoundedBoxGeometry(w,h,d,2,Math.min(.025,w/4,h/4,d/4)):new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(this.collectingArchitecture)o.userData.staticBatch=true;parent.add(o);return o;}
 private shadow(x:number,z:number,w:number,d:number){const s=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:this.shadowTex,transparent:true,opacity:.55,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.set(x,.009,z);this.house.add(s);}
 private model(id:string,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,collide=false){const p=this.bank.model(id,x,y,z,new T.Vector3(w,h,d),yaw);this.house.add(p);p.userData.visualRoom=roomAt(x,z);this.artProps?.push(p);if(collide){this.blocks.push({x,z,w:Math.abs(Math.cos(yaw)*w)+Math.abs(Math.sin(yaw)*d),d:Math.abs(Math.sin(yaw)*w)+Math.abs(Math.cos(yaw)*d)});this.shadow(x,z,w*1.45,d*1.45);}return p;}
 private target(room:number,id:number,x:number,y:number,z:number,w:number,h:number,d:number){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));m.position.set(x,y,z);m.userData={room,id};m.visible=false;this.house.add(m);this.targets.push(m);}
 private sheet(room:number,id:number,x:number,y:number,z:number,rot=0,vertical=false,red=false){
  const clue=chapters[room].clues[id];const visual=evidenceArt(clue.name);const tx=paperMap(clue.name,clue.content,red);const mat=new T.MeshStandardMaterial({map:tx,roughness:.92,side:T.DoubleSide});const p=new T.Mesh(new T.PlaneGeometry(visual.w*1.35,visual.h*1.35,4,4),mat);p.rotation.set(vertical?0:-Math.PI/2,vertical?rot:0,vertical?-.06:rot);p.position.set(x,y,z);this.house.add(p);this.target(room,id,x,y+(vertical?0:.055),z,.54,vertical?.57:.25,.52);}
 private lamp(room:number,x:number,y:number,z:number,power=25,color=0xffbc76,model=true){if(model)this.model('vintage_oil_lamp',x,y,z,.22,.48,.23);const l=new T.PointLight(color,power,6.5,2);l.position.set(x,y+.4,z);this.house.add(l);this.lamps.push({light:l,power,phase:rnd(room*7+x)*7,room});return l;}
 private rail(x:number,z:number,length:number,axis:'x'|'z'){const along=axis==='x';const count=Math.max(2,Math.floor(length/.22));this.box(along?length:.1,.09,along?.1:length,x,.88,z,this.wood,true);this.box(along?length:.07,.07,along?.07:length,x,.18,z,this.wood,true);for(let i=0;i<=count;i++){const k=-length/2+length*i/count;this.box(.045,.78,.045,x+(along?k:0),.49,z+(along?0:k),this.wood,true);}}
 private windowWall(x:number,y:number,z:number,rot=0,cold=false){const p=new T.Group();p.position.set(x,y,z);p.rotation.y=rot;this.house.add(p);const glass=cold?new T.MeshStandardMaterial({name:'moon window',color:0x526f8e,emissive:0x35618f,emissiveIntensity:.42,roughness:.5}):this.dark;this.box(1.33,1.35,.1,0,0,0,glass,false,p);for(const a of [-.68,.68])this.box(.085,1.49,.15,a,0,.045,this.wood,true,p);for(const a of [-.72,.72])this.box(1.43,.085,.15,0,a,.045,this.wood,true,p);for(let i=0;i<9;i++){const o=this.box(1.19,.08,.10,0,-.57+i*.14,.1,this.wood,false,p);o.rotation.x=.38;}}
 private roofing(r:Room,metal=false){const w=r.maxX-r.minX,d=r.maxZ-r.minZ,cx=(r.minX+r.maxX)/2,cz=(r.minZ+r.maxZ)/2,hi=r.height;const W=w+.64,D=d+.72,nx=Math.max(28,Math.round(W*23)),nz=Math.max(6,Math.round(D*6));const v:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx,t=j/nz,x=(u-.5)*W,z=(t-.5)*D;const rise=metal?-.11*(z+D*.5):.61*(1-Math.abs(x)/(W*.5));const wave=metal?.028*Math.cos(x*2*Math.PI/.14):.028*Math.cos(z*2*Math.PI/.16);v.push(cx+x,hi+.12+rise+wave,cz+z);uv.push(u,t);}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const mat=metal?this.roofMetal:this.roofClay;mat.side=T.DoubleSide;const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;this.house.add(m);
  if(!metal){this.box(.18,.15,d+.65,cx,hi+.76,cz,this.clayRidgeMaterial());for(const z of [r.minZ-.015,r.maxZ+.015]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([r.minX,hi,z,cx,hi+.6,z,r.maxX,hi,z],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,1,1,0],2));g.computeVertexNormals();const f=new T.Mesh(g,this.facade);f.material.side=T.DoubleSide;f.castShadow=true;this.house.add(f);}}
 }
 private clayRidgeMaterial(){return this.roofClay;}
 private puddle(room:number,x:number,z:number,w:number,d:number){const shape=new T.Shape();for(let i=0;i<24;i++){const angle=i*Math.PI/12,r=.83+.13*Math.sin(i*1.33)+.045*Math.sin(i*4.1);const xx=Math.cos(angle)*w*.5*r,yy=Math.sin(angle)*d*.5*r;i?shape.lineTo(xx,yy):shape.moveTo(xx,yy);}shape.closePath();const g=new T.ShapeGeometry(shape);const base=new T.Mesh(g,this.water);base.position.set(x,.016,z);base.rotation.x=-Math.PI/2;this.house.add(base);
  const mirror=new Reflector(g.clone(),{color:0x596878,textureWidth:384,textureHeight:256,clipBias:.02,multisample:0});mirror.name='wet planar reflection';mirror.rotation.x=-Math.PI/2;mirror.position.set(x,.019,z);mirror.visible=false;this.house.add(mirror);this.reflectors.push({room,mesh:mirror});
 }
 private furnitureBlock(x:number,z:number,w:number,d:number){this.blocks.push({x,z,w,d});this.shadow(x,z,w*1.45,d*1.45);}
 private architecture(r:Room){
  const w=r.maxX-r.minX,d=r.maxZ-r.minZ,cx=(r.minX+r.maxX)/2,cz=(r.minZ+r.maxZ)/2,hi=r.height;
  const surface=r.id===4||r.id===6?this.soil:r.id===0?this.wet:r.id===1?this.floor:r.id===2||r.id===3?this.floorWood:this.wet;this.box(w,.14,d,cx,-.078,cz,surface);
  if(!r.outdoor)this.box(w,.16,d,cx,hi+.07,cz,this.wood);
  for(const wall of wallsFor(r)){
   const m=(wall.from+wall.to)/2,len=wall.to-wall.from,along=wall.axis==='z',line=wall.line+(wall.edge==='min'?.035:-.035);
   const isRailing=r.id===0&&!(wall.axis==='z'&&wall.edge==='min')||r.id===4&&!(wall.axis==='z'&&wall.edge==='max')||r.id===6;
   if(isRailing){this.rail(along?m:line,along?line:m,len,along?'x':'z');continue;}
   const mat=r.id===0||r.id===5||r.id===1&&wall.axis==='z'&&wall.edge==='max'?this.facade:r.id===2||r.id===3||r.id===4?this.dampWall:this.wall;this.box(along?len:.13,hi,along?.13:len,along?m:line,hi/2,along?line:m,mat);
   this.box(along?len:.16,.16,along?.16:len,along?m:line,.105,along?line:m,this.wood,true);
   if((r.id===0||r.id===1&&wall.axis==='z'&&wall.edge==='max')&&len>.3){const face=line+(wall.edge==='min'?.074:-.074);for(let p=wall.from+.12;p<wall.to-.06;p+=.25){const w=.23+rnd(p*3)*.014;this.box(along?w:.037,hi-.22,along?.037:w,along?p:face,hi*.51,along?face:p,this.facade,true);this.box(along?.022:.03,hi-.25,along?.03:.022,along?p+.117:face+(wall.edge==='min'?.025:-.025),hi*.51,along?face+(wall.edge==='min'?.025:-.025):p+.117,this.dark);}}
   if(!r.outdoor&&len>1.1){this.box(along?len:.16,.092,along?.16:len,along?m:line,.83,along?line:m,this.wood,true);this.box(along?len:.19,.16,along?.19:len,along?m:line,hi-.22,along?line:m,this.wood,true);}
   for(const p of [wall.from+.12,wall.to-.12])if(len>.55)this.box(.16,hi,.16,along?p:line,hi/2,along?line:p,this.wood,true);
   if(len>2.8&&r.id!==0&&r.id!==4){const x=along?m:line+(wall.edge==='min'?.09:-.09),z=along?line+(wall.edge==='min'?.09:-.09):m;this.windowWall(x,1.95,z,along?(wall.edge==='min'?0:Math.PI):(wall.edge==='min'?Math.PI/2:-Math.PI/2),r.id===2&&wall.axis==='z'&&wall.edge==='max');}
  }
  if(!r.outdoor||r.id===0){for(let z=r.minZ+.28;z<r.maxZ;z+=1.22){this.box(w,.19,.17,cx,hi-.16,z,this.wood,true);}}
  if(r.id===0){ // Open gallery with timber columns and pitched corrugated canopy, not a closed box.
   this.roofing(r,true);
   for(const x of [r.minX+.22,0,r.maxX-.22]){this.box(.21,hi+.12,.24,x,hi/2,r.maxZ-.27,this.wood,true);this.box(.33,.3,.35,x,.15,r.maxZ-.27,this.masonry,true);}
   for(let i=0;i<3;i++)this.box(2.6,.14,1.0,0,-.07-i*.12,r.maxZ+.3+i*.34,this.wet);
  }else if(!r.outdoor)this.roofing(r);
 }
 private curtain(x:number,y:number,z:number,w:number,h:number,dir:number,parent:T.Object3D=this.house){const geo=new T.PlaneGeometry(w,h,30,18);const wave=makeCurtainWave(geo,w,h,dir);const mesh=new T.Mesh(geo,this.cloth);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);const c={mesh,wave,dir,x,z};this.curtains.push(c);this.wave(c,0,false);return c;}
 private wave(c:Curtain,t:number,reduced:boolean){c.wave(t,reduced);}
 private gate(d:Door){const width=d.to-d.from,mid=(d.to+d.from)/2;const root=new T.Group();root.position.set(d.axis==='z'?mid:d.line,0,d.axis==='z'?d.line:mid);if(d.axis==='x')root.rotation.y=Math.PI/2;this.house.add(root);const v:GateVisual={door:d,progress:0,pivots:[],curtains:[]};
  for(const side of [-1,1]){this.box(.14,2.88,.23,side*(width/2+.055),1.44,0,this.wood,true,root);}
  this.box(width+.25,.2,.24,0,2.88,0,this.wood,true,root);
  if(d.a===0||d.a===1){this.box(width+.2,.12,.20,0,3.17,0,this.wood,true,root);for(let x=-width/2+.07;x<width/2;x+=.12){const rail=this.box(.035,.22,.075,x,3.01,0,this.facade,true,root);rail.rotation.z=.05;}for(const side of [-1,1])this.box(.11,.34,.22,side*(width/2+.04),3.03,0,this.wood,true,root);}

  if(d.curtain){for(const dir of [-1,1])v.curtains.push(this.curtain(dir*width/4,1.42,.03,width/2+.08,2.78,dir,root));}
  else for(const dir of [-1,1]){const p=new T.Group();p.position.set(dir*width/2,0,0);root.add(p);v.pivots.push(p);const local=-dir*width/4;
   this.box(width/2-.025,2.72,.115,local,1.36,0,this.wood,true,p);
   for(const h of [.55,1.57,2.31])this.box(width/2-.14,.085,.16,local,h,0,this.wood,true,p);
   for(let x=local-width/4+.06;x<local+width/4-.03;x+=.18){this.box(.018,2.61,.024,x,1.36,.072,this.dark,false,p);this.box(.014,2.61,.023,x,1.36,-.072,this.dark,false,p);}for(const y of [.54,1.57,2.31])this.box(width/2-.12,.077,.185,local,y,0,this.facade,true,p);
   const knob=new T.Mesh(new T.SphereGeometry(.047,14,10),this.iron);knob.position.set(-dir*(width/2-.13),1.27,.085);p.add(knob);}
  this.gates.push(v);
 }
 private updateGate(g:GateVisual){const f=smoothstep(g.progress);g.pivots.forEach((p,i)=>p.rotation.y=(i===0?-1:1)*(f*1.50+(g.door.a===0?.045:0)));g.curtains.forEach(c=>c.mesh.position.x=c.x+c.dir*f*(g.door.to-g.door.from)*.28);}
 private weather(x:number,z:number,w:number,d:number,count:number){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage));const mesh=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xa7bdce,transparent:true,opacity:.23,depthWrite:false}));mesh.frustumCulled=false;this.house.add(mesh);const seeds=Array.from({length:count},(_,i)=>({x:x+(rnd(i+301)-.5)*w,z:z+(rnd(i+803)-.5)*d,y:rnd(i+154)*4.1,speed:5+rnd(i+87)*3}));this.rains.push({mesh,seeds});}
 private palm(x:number,z:number,h:number){const trunk=new T.Mesh(new T.CylinderGeometry(.075,.13,h,16,16),this.wood);trunk.position.set(x,h/2,z);trunk.rotation.z=.11;trunk.castShadow=true;trunk.receiveShadow=true;this.house.add(trunk);
  const verts:number[]=[],uv:number[]=[],ind:number[]=[];const origin=new T.Vector3(x-h*.055,h-.04,z);for(let j=0;j<10;j++){const th=j*Math.PI/5+rnd(j)*.44,len=1.5+rnd(j+33)*.8;for(let k=0;k<19;k++){const t=k/19,l1=t*len,l2=(t+.12)*len;const butterfly=(.27*Math.sin(Math.PI*t)+.045)*(1-t*.5);for(const side of [-1,1]){const n=verts.length/3;const curve=(u:number)=>.43*Math.sin(u*Math.PI)-.61*u*u;
   const pts=[[l1,0,curve(t)],[l2,side*butterfly,curve(t+.12)-.11],[l2+.13,side*butterfly*1.35,curve(t+.14)-.17],[l1+.19,0,curve(t+.09)]];
   for(const [u,s,y]of pts){verts.push(origin.x+u*Math.cos(th)-s*Math.sin(th),origin.y+y,origin.z+u*Math.sin(th)+s*Math.cos(th));uv.push(u/len,(s+1)*.5);}ind.push(n,n+1,n+2,n,n+2,n+3);}
  }}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();const leaves=new T.Mesh(geo,new T.MeshStandardMaterial({name:'palm fronds',color:0x2b482a,side:T.DoubleSide,roughness:.85}));leaves.castShadow=leaves.receiveShadow=true;this.house.add(leaves);
 }
 private moonPattern(x:number,y:number,z:number,tx:number,ty:number,tz:number){const tex=canvasTexture(256,256,g=>{g.fillStyle='#05070b';g.fillRect(0,0,256,256);for(let i=0;i<8;i++){g.fillStyle='#bac5d8';g.fillRect(5,i*32+5,246,17);}});const light=new T.SpotLight(0x779ccf,95,8,.55,.35,1.45);light.position.set(x,y,z);light.target.position.set(tx,ty,tz);light.map=tex;light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.0008;this.house.add(light,light.target);}
 private dressing(){
  // I — wet porch; the invitation hangs at the entry, not a generic table.
  this.lamp(0,1.52,1.35,3.88,38);this.box(.39,.09,.32,1.52,1.28,3.88,this.wood,true);// Fixed timber jamb, outside the door sweep. The plain reverse no longer
  // faces the player from inside the doorway after the door opens.
  this.model('stitch_red_invitation',-1.46,1.37,3.66,.21,.29,.018,0);
  this.box(.022,.016,.03,-1.46,1.64,3.67,this.iron);
  this.target(0,0,-1.46,1.52,3.66,.54,.55,.38);
  this.model('wooden_table_02',3.23,0,4.42,1.35,.88,.65,0,true);this.sheet(0,1,3.28,.895,4.44,-.08);this.model('wooden_table_02',-3.1,0,4.38,1.15,.89,.65,0,true);this.lockedModels.set(0,this.model('stitch_ritual_lockbox',-3.1,.9,4.37,.51,.30,.34,0));this.target(0,-1,-3.1,1.06,4.37,.72,.45,.52);
  this.model('wooden_broom',3.93,0,6.91,.25,1.18,.13,.25);this.model('ceramic_pot',-3.9,0,6.8,.45,.49,.45,0,true);this.weather(0,7.6,8.3,4.2,610);this.puddle(0,-.32,7.85,2.3,.63);this.puddle(0,2.7,6.45,1.1,.6);const blue=new T.PointLight(0x689bd6,20,7,2);blue.position.set(-4.8,2.87,6.85);this.house.add(blue);this.model('fern_02',-5.1,0,5.65,1.4,.5,1.3,.8);this.model('fern_02',-5.45,0,7.95,1.4,.48,1.3,1.6);
  // II — dining room: actual tea objects, reading journal, lamps, uneven furniture.
  this.model('chinese_tea_table',.0,0,-.45,1.86,.98,1.18,0,true);this.box(1.65,.018,1.02,0,.993,-.45,this.silk);this.model('stitch_brass_offering_tray',.12,1.01,-.33,.64,.046,.64,0);
  this.model('tea_set_01',-.48,1.0,-.45,.40,.22,.30,-.11);this.model('brass_candleholders',.28,1,-.87,.28,.36,.25,0);this.model('wooden_bowl_01',.59,1,-.22,.22,.09,.22);
  this.target(1,-1,0,1.18,-.45,2.05,.5,1.05);this.lamp(1,.62,1,-.91,28,0xffb66c);
  this.model('vintage_cabinet_01',-2.65,0,-2.80,1.46,2.34,.49,0,true);this.model('chinese_console_table',3.05,0,-2.95,1.72,.94,.48,0,true);this.model('ceramic_vase_01',2.48,.94,-2.95,.18,.31,.18);
  this.sheet(1,0,3.07,.965,-2.94,.08);
  this.model('wooden_table_02',-3.28,0,2.3,1.38,.93,.65,-.08,true);this.model('stitch_family_ledger',-3.28,.94,2.3,.36,.12,.29,.08);this.sheet(1,1,-3.58,.955,2.16,-.08);
  this.model('painted_wooden_chair_02',-1.52,0,-.54,.54,.94,.5,-Math.PI/2,true);
  this.model('painted_wooden_chair_02',1.62,0,-.58,.54,.94,.5,Math.PI/2,true);const fill=new T.PointLight(0xbac4c2,24,8,2);fill.position.set(-2.45,2.67,1.4);this.house.add(fill);
  this.curtain(-.64,1.54,-3.28,1.35,2.9,-1);this.curtain(.64,1.54,-3.28,1.35,2.9,1);
  // III — Mai's smaller blue-lit room with mirror, bed and suitcase.
  this.model('old_bed_frame',-8.85,0,.20,1.9,.89,2.45,0,true);this.model('stitch_rumpled_bedding',-8.85,.50,.20,1.72,.34,2.26,0);this.model('stitch_mosquito_net',-8.85,.55,.20,1.84,2.45,2.46,0);
  this.model('wooden_table_02',-7.39,0,-2.12,1.72,.89,.66,0,true);
  this.model('ornate_mirror_01',-7.39,.91,-2.37,.76,1.18,.095,0);this.lamp(2,-7.92,.91,-2.14,11,0xffbd89);
  this.sheet(2,0,-7.13,.92,-2.05,.04);this.sheet(2,1,-6.77,.92,-2.05,-.1);
  this.model('vintage_suitcase',-6.88,0,.97,.72,.28,.56,-.26,true);this.lockedModels.set(2,this.model('stitch_signal_box',-7.4,.915,-2.06,.53,.20,.33,0));this.target(2,-1,-7.4,1.05,-2.06,.64,.40,.52);
  this.curtain(-9.48,2.02,-2.47,.70,2.1,-1);
  this.moonPattern(-8.33,2.37,2.64,-7.79,.24,-.93);const bedroomFill=new T.PointLight(0x83a9d3,22,6,2);bedroomFill.position.set(-8.33,2.34,2.49);this.house.add(bedroomFill);
  // IV — records: desk, folders, reading lamp, piles of paper.
  this.model('wooden_table_02',7.63,0,-1.62,1.92,.97,.95,0,true);this.model('desk_lamp_arm_01',8.1,.98,-1.81,.39,.69,.31,-.72);this.lamp(3,8.12,1.02,-1.57,46,0xffd1a1,false);
  this.model('wooden_bookshelf_worn',9.48,0,.65,1.4,2.27,.47,-Math.PI/2,true);this.model('wooden_bookshelf_worn',8.8,0,2.32,1.7,2.28,.49,Math.PI,true);for(const y of [.4,.86,1.32,1.77]){this.model('book_encyclopedia_set_01',9.22,y,.65,.92,.28,.33,-Math.PI/2);this.model('book_encyclopedia_set_01',8.8,y,2.04,1.26,.29,.33,Math.PI);}this.model('stitch_family_ledger',7.24,.98,-1.57,.39,.13,.34,.04);this.model('stitch_historical_pen',7.49,1.02,-1.24,.15,.02,.02,.35);
  this.sheet(3,0,7.68,1.015,-1.42,-.08);this.sheet(3,1,8.13,1.015,-1.29,.14);
  this.target(3,-1,7.58,1.15,-1.81,.75,.33,.58);this.model('binder_notebook',7.57,1.07,-1.87,.31,.09,.28,-.1);this.oldCalendar(5.48,1.78,-2.63);
  const filePaper=new T.MeshStandardMaterial({map:paperMap('HỒ SƠ','Dấu mực đã phai.'),roughness:1,side:T.DoubleSide}),fileLeaf=new T.PlaneGeometry(.24,.34);for(let j=0;j<12;j++){const p=new T.Mesh(fileLeaf,filePaper);p.rotation.set(-Math.PI/2,0,rnd(j)*Math.PI);p.position.set(6.3+rnd(j+19)*2.71,.014,.38+rnd(j+7)*1.15);this.house.add(p);}
  this.model('painted_wooden_chair_02',7.63,0,-.59,.51,.91,.49,Math.PI,true);const fileFill=new T.PointLight(0xabae9c,12,6,2);fileFill.position.set(6.15,2.62,1.38);this.house.add(fileFill);
  const backing=new T.Mesh(new T.PlaneGeometry(.81,.53),new T.MeshStandardMaterial({map:canvasTexture(768,500,g=>{g.fillStyle='#b4a487';g.fillRect(0,0,768,500);for(let i=0;i<1800;i++){g.fillStyle=i%2?'#6a3f2220':'#f1d9ac32';g.fillRect(rnd(i)*768,rnd(i+56)*500,2+rnd(i+8)*18,1+rnd(i+3)*6);}g.strokeStyle='#59392355';g.lineWidth=3;g.strokeRect(22,22,724,456);g.fillStyle='#73604c';g.font='26px Georgia';g.fillText('SỔ HỒ SƠ',39,65);}),roughness:.95,side:T.DoubleSide}));backing.position.set(7.85,2.02,-2.635);this.house.add(backing);
  const warningMat=new T.MeshStandardMaterial({map:canvasTexture(768,500,g=>{g.fillStyle='#632724';g.font='italic bold 180px Georgia';g.textAlign='center';g.translate(384,270);g.rotate(-.08);g.fillText('HỦY',0,58);}),transparent:true,opacity:1,roughness:.92,depthWrite:false});this.warningSign=new T.Mesh(new T.PlaneGeometry(.81,.53),warningMat);this.warningSign.position.set(7.85,2.02,-2.631);this.warningSign.visible=false;this.house.add(this.warningSign);
  // V — outdoor courtyard; wet moss, bucket, well, potted plants, low rain.
  const wellX=-1.5,wellZ=-12.34;
  const well=new T.Mesh(new T.TorusGeometry(.87,.13,14,64),this.moss);well.rotation.x=Math.PI/2;well.position.set(wellX,.74,wellZ);well.castShadow=well.receiveShadow=true;this.house.add(well);
  const wall=new T.Mesh(new T.CylinderGeometry(.87,.93,.73,64,1,true),this.moss);wall.position.set(wellX,.37,wellZ);wall.castShadow=wall.receiveShadow=true;this.house.add(wall);
  const water=new T.Mesh(new T.CircleGeometry(.82,48),this.water);water.rotation.x=-Math.PI/2;water.position.set(wellX,.44,wellZ);this.house.add(water);this.blocks.push({x:wellX,z:wellZ,w:1.95,d:1.95});
  this.model('wooden_bucket_01',-.31,0,-12.9,.48,.45,.46,0,true);this.model('ceramic_pot',-3.65,0,-13.98,.69,.77,.66,0,true);
  this.model('wooden_table_02',2.81,0,-13.89,1.48,.87,.7,Math.PI,true);this.sheet(4,0,2.56,.895,-13.82,.13);this.sheet(4,1,3.11,.895,-13.83,-.04);
  this.model('wooden_table_02',2.88,0,-10.38,1.18,.84,.57,.12,true);this.lockedModels.set(4,this.model('stitch_carved_seal',2.88,.85,-10.38,.5,.21,.23,.12));this.target(4,-1,2.88,.99,-10.38,.75,.39,.49);this.lamp(4,1.11,1.22,-9.67,20,0xf7bf84);
  this.weather(0,-12.25,8.3,5.3,700);this.puddle(4,.8,-13.9,1.9,.76);for(const [x,z,k]of [[-3.62,-11.17,1],[-3.63,-12.93,.82],[3.8,-14.9,.55],[3.8,-10.85,.65],[-.5,-14.7,.72]])this.model('fern_02',x,0,z,1.4*k,.48*k,1.18*k,rnd(x+z));for(const [x,z,k]of [[-3.36,-14.2,.7],[-2.6,-14.25,.55],[-3.53,-13.28,.44]])this.model('ceramic_pot',x,0,z,k,k*.9,k,0,true);for(let i=0;i<12;i++){const ring=new T.Mesh(new T.RingGeometry(.2,.23,30),new T.MeshBasicMaterial({color:0xb3c3c5,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(-4+rnd(i+700)*7.7,.015,-14.8+rnd(i+30)*5);this.house.add(ring);this.ripples.push({mesh:ring,phase:rnd(i+108)*2.7});}
  // VI — solemn altar facing the empty witness seats.
  this.model('chinese_console_table',0,0,-4.36,2.8,1.09,.87,0,true);this.box(2.78,.013,.84,0,1.11,-4.36,this.silk);this.model('stitch_family_ledger',0,1.12,-4.37,.39,.12,.28,0);this.model('stitch_mai_tablet',-.42,1.12,-4.66,.105,.28,.075,Math.PI);this.model('stitch_khai_tablet',.42,1.12,-4.66,.105,.28,.075,Math.PI);for(const x of [-1.12,1.12])this.model('ceramic_vase_01',x,1.12,-4.48,.23,.44,.23);
  this.model('brass_candleholders',-.88,1.10,-4.45,.44,.62,.28,0);this.model('brass_candleholders',.88,1.10,-4.45,.44,.62,.28,0);
  this.sheet(5,0,-.45,1.125,-4.27,.05);this.sheet(5,1,.46,1.125,-4.28,-.07);this.target(5,-1,0,1.30,-4.37,1.0,.52,.65);
  const a=this.model('painted_wooden_chair_02',-1.85,0,-6.32,.61,1.04,.58,-Math.PI/2,true),b=this.model('painted_wooden_chair_02',1.85,0,-6.32,.61,1.04,.58,Math.PI/2,true);this.chairs.push(a,b);
  this.curtain(-2.57,1.77,-3.84,2.25,3.32,-1);this.curtain(2.57,1.77,-3.84,2.25,3.32,1);this.moonPattern(2.8,2.48,-8.68,-.3,.33,-5.9);this.lamp(5,-.92,1.2,-4.35,38,0xf6a35b,false);this.lamp(5,.92,1.2,-4.35,38,0xf6a35b,false);
  const red=new T.PointLight(0x9e3435,19,5,2);red.position.set(0,2.1,-4.1);this.house.add(red);
 }
 private extraEvidence(){
  // Different surfaces in every room; all are actual raycastable paper props.
  this.sheet(0,2,-4.35,.79,5.87,Math.PI/2,true);
  this.sheet(0,3,4.35,.79,5.62,-Math.PI/2,true);
  this.sheet(1,2,-2.19,1.37,3.37,Math.PI,true);
  this.sheet(1,3,4.37,1.46,1.70,-Math.PI/2,true);
  this.sheet(2,2,-9.81,1.43,-1.46,Math.PI/2,true);
  this.sheet(2,3,-6.11,1.38,2.67,Math.PI,true);
  this.sheet(3,2,4.64,1.45,1.72,Math.PI/2,true);
  this.sheet(3,3,8.8,1.55,-2.67,0,true);
  this.sheet(4,2,-.13,.79,-14.87,0,true);
  this.sheet(4,3,4.32,.79,-13.27,-Math.PI/2,true);
  this.sheet(5,2,-3.65,1.61,-5.1,Math.PI/2,true);
  this.sheet(5,3,3.65,1.49,-7.45,-Math.PI/2,true);
 }
 private oldCalendar(x:number,y:number,z:number){const tx=canvasTexture(384,512,g=>{g.fillStyle='#c1ad88';g.fillRect(0,0,384,512);g.fillStyle='#782b24';g.fillRect(0,0,384,140);g.fillStyle='#d8b56a';g.font='bold 74px Georgia';g.textAlign='center';g.fillText('1968',192,84);g.font='23px Georgia';g.fillText('THÁNG CHẠP',192,125);g.fillStyle='#403528';g.font='23px Georgia';let day=1;for(let j=0;j<5;j++)for(let i=0;i<7&&day<=31;i++)g.fillText(String(day++),34+i*52,190+j*58);});const o=new T.Mesh(new T.PlaneGeometry(.28,.39),new T.MeshStandardMaterial({map:tx,roughness:.86,side:T.DoubleSide}));o.position.set(x,y,z);this.house.add(o);}
 private ghost(){const group=this.bank.model('stitch_mai_bride',0,0,0,new T.Vector3(.52,1.65,.36),0);group.visible=false;this.maiRig=rigMai(group);group.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m instanceof T.MeshStandardMaterial){const n=m.name.toLowerCase();if(n.includes('skin')){m.color.multiply(new T.Color(0xc1b5ad));m.roughness=.79;}else if(n.includes('sclera')){m.color.multiplyScalar(.65);m.roughness=.5;}}}this.ghostMaterials?.push(...mats);}});this.house.add(group);const contact=new T.Mesh(new T.PlaneGeometry(.85,.6),new T.MeshBasicMaterial({map:this.shadowTex,transparent:true,opacity:.68,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.visible=false;this.house.add(contact);this.ghostContact=contact;return group;}
 private buildMemory(){
  this.memorySet.name='1968 warm detail overlay on identical floorplan';this.memorySet.visible=false;this.house.add(this.memorySet);
  const paper=new T.MeshStandardMaterial({color:0xca6e30,emissive:0xdb4c15,emissiveIntensity:.44,roughness:.8,side:T.DoubleSide});
  const trim=new T.MeshStandardMaterial({color:0x62441f,roughness:.65});
  const lantern=(x:number,y:number,z:number)=>{
   const g=new T.Group();g.position.set(x,y,z);this.memorySet.add(g);
   const profile=[new T.Vector2(.055,-.18),new T.Vector2(.13,-.14),new T.Vector2(.18,-.05),new T.Vector2(.18,.055),new T.Vector2(.13,.15),new T.Vector2(.055,.19)];
   g.add(new T.Mesh(new T.LatheGeometry(profile,28),paper));
   for(let k=0;k<12;k++){const a=k*Math.PI/6,points=profile.map(p=>new T.Vector3(p.x*Math.cos(a),p.y,p.x*Math.sin(a)));const c=new T.CatmullRomCurve3(points);g.add(new T.Mesh(new T.TubeGeometry(c,14,.004,5,false),trim));}
   for(const yy of [-.184,.19]){let c=new T.Mesh(new T.CylinderGeometry(.064,.064,.028,24),trim);c.position.y=yy;g.add(c);}
   const hook=new T.Mesh(new T.CylinderGeometry(.007,.007,.28,8),trim);hook.position.y=.33;g.add(hook);
   const l=new T.PointLight(0xffbb68,29,5.4,2);g.add(l);
  };
  lantern(-1.65,2.42,4.0);lantern(1.65,2.42,4.0);lantern(-1.7,2.58,-1.0);lantern(1.7,2.58,-1.0);
  const warm=new T.SpotLight(0xeac68f,85,7,.55,.55,1.6);warm.position.set(-8.15,2.48,2.52);warm.target.position.set(-7.1,.82,-.33);this.memorySet.add(warm,warm.target);
  const deskWarm=new T.PointLight(0xffcb80,48,6,2);deskWarm.position.set(7.80,2.22,-1.3);this.memorySet.add(deskWarm);
  this.keyProp=this.bank.model('stitch_historical_key',-2.96,1.208,4.48,new T.Vector3(.14,.023,.058),.25);this.keyProp.visible=false;this.house.add(this.keyProp);
 }
 // Scope enrollment strictly to fixed room architecture, before movable gates, models and evidence.
 private buildArchitecture(){this.collectingArchitecture=true;try{for(const r of rooms)this.architecture(r);}finally{this.collectingArchitecture=false;}this.architectureBatch=batchStaticMeshes(this.house);}
 private build(){if(this.built)return;this.built=true;this.box(70,.15,70,0,-.23,-4,this.soil);this.buildArchitecture();for(const d of doors)this.gate(d);this.dressing();this.extraEvidence();for(const [i,p] of [[-7.2,9.8],[-5,12],[7.9,9.2],[11.5,-4.3],[-7.7,-13.1],[2,-17.3],[-4.8,-17.2],[-5.8,-10.7],[-6.3,-14.1],[5.8,-15.5],[-10,9],[-5.65,4.8],[-5.9,6.6]].entries())this.palm(p[0],p[1],4.7+rnd(i+1)*2.4);this.apparition=this.ghost();}
 beginFilm(){if(!this.ready)return;this.filmPaused=false;this.endCinematic();this.resetBeat();this.setActive(false);this.closeProp();const fog=this.world.fog as T.FogExp2;this.filmView={position:this.camera.position.clone(),quaternion:this.camera.quaternion.clone(),torch:this.torch.visible,moon:this.moon.color.clone(),intensity:this.moon.intensity,fov:this.camera.fov,background:(this.world.background as T.Color).clone(),fog:fog.color.clone(),density:fog.density};this.torch.visible=false;}
 filmShot(shot:Shot,progress:number,reduce=false){
  this.pausedFrameDirty=true;
  if(!this.filmView)return;const p=reduce?0:shot.scare?smoothstep(Math.max(0,(progress-.48)/.38)):smoothstep(progress);const era=shot.era||'present';const ferry=era==='ferry1968'||era==='ferryPresent',memory=era==='memory';this.filmEra=era;this.house.visible=!ferry;this.memorySet.visible=memory;this.ferryStage?.set(era,this.governor.tier===2?1.5:.85,this.clock,progress,shot.depart,reduce);this.cast?.stage(shot.actors,progress*shot.seconds,progress,reduce);
  this.camera.position.fromArray(shot.from).lerp(new T.Vector3(...shot.to),p);this.camera.lookAt(...shot.look);const fov=shot.fov||this.filmView.fov;if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}
  const fog=this.world.fog as T.FogExp2,bg=this.world.background as T.Color;
  if(ferry){bg.set(era==='ferry1968'?0x243248:0x111924);fog.color.copy(bg);fog.density=era==='ferry1968'?.025:.039;this.moon.color.set(0x839bc1);this.moon.intensity=.30;}
  else if(memory){bg.set(0x2c3438);fog.color.set(0x353333);fog.density=.013;this.moon.color.set(0xe4c493);this.moon.intensity=1.03;}
  else{bg.copy(this.filmView.background);fog.color.copy(this.filmView.fog);fog.density=this.filmView.density;this.moon.color.copy(this.filmView.moon).lerp(new T.Color(0xd8c5a0),(shot.dawn||0)*.9);this.moon.intensity=this.filmView.intensity+(shot.dawn||0)*1.4;}
  if(this.keyProp)this.keyProp.visible=!!shot.showKey;
  this.chairs.forEach((c,i)=>{c.rotation.y=(i===0?-1:1)*(Math.PI/2+(shot.chairs||0)*p);c.position.x=(i===0?-1:1)*1.85+(i===1?-(shot.chairs||0)*p*.77:0);});
  if(this.apparition){this.apparition.visible=!!shot.mai&&!ferry;if(shot.mai){this.apparition.position.fromArray(shot.mai.from).lerp(new T.Vector3(...shot.mai.to),p);this.apparition.rotation.y=shot.mai.yaw??Math.atan2(this.camera.position.x-this.apparition.position.x,this.camera.position.z-this.apparition.position.z);if(shot.scare&&!reduce){const g=smoothstep(Math.max(0,(progress-.22)/.35));poseMaiHorror(this.maiRig,progress*shot.seconds,p<.99?1:0,g,Math.sin(p*Math.PI*.85));this.moon.intensity=this.filmView.intensity*(.26+.55*p);}else{if(this.maiRig)this.maiRig.root.rotation.set(0,0,0);poseMai(this.maiRig,progress*shot.seconds,.4,.35,reduce);}
    const fade=shot.mai.fade&&!reduce?Math.max(0,1-smoothstep(Math.max(0,(progress-.43)/.57))):1;
    for(const mat of this.ghostMaterials){mat.transparent=fade<.999;mat.opacity=fade;mat.depthWrite=fade>.98;}
  }}
 }
 endFilm(){if(!this.filmView)return;this.filmPaused=false;this.cast?.clear();this.ferryStage?.set('present',this.quality,this.clock);this.house.visible=true;this.memorySet.visible=false;this.filmEra='present';if(this.keyProp)this.keyProp.visible=false;
  this.camera.position.copy(this.filmView.position);this.camera.quaternion.copy(this.filmView.quaternion);this.camera.fov=this.filmView.fov;this.camera.updateProjectionMatrix();this.torch.visible=this.filmView.torch;this.moon.color.copy(this.filmView.moon);this.moon.intensity=this.filmView.intensity;
  (this.world.background as T.Color).copy(this.filmView.background);const fog=this.world.fog as T.FogExp2;fog.color.copy(this.filmView.fog);fog.density=this.filmView.density;
  this.chairs.forEach((c,i)=>{c.rotation.y=(i===0?-1:1)*Math.PI/2;c.position.x=(i===0?-1:1)*1.85;});
  if(this.apparition)this.apparition.visible=false;if(this.maiRig)this.maiRig.root.rotation.set(0,0,0);for(const m of this.ghostMaterials){m.transparent=false;m.opacity=1;m.depthWrite=true;}this.filmView=null;
 }
 private pick(){this.camera.updateMatrixWorld();this.ray.setFromCamera(this.center,this.camera);this.ray.far=2.75;if(this.pickRoom!==this.chapter){this.pickList=this.targets.filter(t=>t.userData.room===this.chapter);this.pickRoom=this.chapter;}this.hitBuffer.length=0;this.ray.intersectObjects(this.pickList,false,this.hitBuffer);return this.hitBuffer[0]?Number(this.hitBuffer[0].object.userData.id):null;}
 private weatherFrame(reduced:boolean){for(const r of this.rains){r.mesh.visible=!reduced&&this.filmEra==='present';if(reduced||this.filmEra!=='present')continue;const p=r.mesh.geometry.attributes.position;for(let i=0;i<r.seeds.length;i++){const s=r.seeds[i],y=rainY(s.y,s.speed,this.clock);p.setXYZ(i*2,s.x,y,s.z);p.setXYZ(i*2+1,s.x-.025,y+.19,s.z+.025);}p.needsUpdate=true;}for(const r of this.ripples){const f=ripple((this.clock+r.phase)%2.7,2.7,reduced);r.mesh.material.opacity=f.opacity;r.mesh.scale.setScalar(f.scale);}}
 private resetBeat(){
  this.beat=null;this.director.cancel();this.scareLamp=1;this.scareTorch=1;
  this.torch.intensity=66;this.renderer.toneMappingExposure=this.brightness;this.sliceActor?.hide();if(this.apparition)this.apparition.visible=false;if(this.ghostContact)this.ghostContact.visible=false;
  if(this.warningSign)this.warningSign.visible=false;
  if(this.maiRig){this.maiRig.root.rotation.set(0,0,0);poseMai(this.maiRig,0,0,0,true);}
  this.chairs.forEach((m,i)=>{m.rotation.y=(i===0?-1:1)*Math.PI/2;m.position.x=(i===0?-1:1)*1.85;});
 }
 private requestMemory(room:number){
  const director=this.director,detail:FragmentRequest={room,onPresented:()=>director.present(room),onCancelled:()=>director.decline(room),onFinished:()=>{
   // The memory releases the player back into the same shot. When the actual
   // porch is in view, let the living Mai cross it; this is the quiet tail of
   // the same cue, not another sting or a forced camera cut.
   if(room===0&&this.chapter===0&&this.active&&!this.beat&&this.scaresEnabled&&!this.reduced&&this.encounterSight.has(0,this.camera,this.house))
    this.beat={room,time:.32,presented:true};
  }};
  if(typeof window==='undefined'){detail.onCancelled();return;}
  window.dispatchEvent(new CustomEvent('mh:memory-fragment',{detail}));
 }
 private animateBeat(dt:number,reduce:boolean){
  if(reduce||!this.scaresEnabled){this.cancelScare();return;}
  if(this.active&&!this.beat&&!this.previewMode){
   const p=this.camera.position,r=roomAt(p.x,p.z);
   if(r===this.chapter&&(this.director.armed||!this.solved.has(r))){
    if(!this.solved.has(r))this.director.explore(r,p.x,p.z,this.yaw,this.pitch);
    const offer=this.director.advance(r,p.x,p.z,this.yaw,dt,this.pitch,()=>this.encounterSight.has(r,this.camera,this.house));
    if(offer?.delivery==='world')this.beat={room:r,time:0};
    else if(offer)this.requestMemory(r);
   }
  }
  if(!this.beat||(!this.active&&!this.previewMode))return;
  const b=this.beat;b.time+=dt;const t=b.time,f=scareFrame(b.room,t);
  if(f.done||b.room!==this.chapter){this.resetBeat();return;}
  if(!b.presented&&((f.visible&&f.reveal>.08)||f.sign)){
   // The player may have turned between eligibility and the first visible
   // frame. Never spend a hidden actor or play a disconnected sting.
   if(!this.previewMode&&!this.encounterSight.has(b.room,this.camera,this.house)){
    this.beat=null;this.requestMemory(b.room);return;
   }
   b.presented=true;if(!this.previewMode)this.director.present(b.room);revealEncounter(b.room);
  }
  this.scareLamp=f.lamp;this.scareTorch=f.torch;
  this.torch.intensity=66*f.torch;this.renderer.toneMappingExposure=this.brightness*(b.room===3?.37+.63*f.lamp:b.room===2?.78+.22*f.lamp:1);
  if(this.warningSign)this.warningSign.visible=b.room===3&&f.sign;
  if(this.apparition){
   const memory=b.room===0&&this.sliceActor!==null;
   if(memory)this.sliceActor?.update(t,f);
   this.apparition.visible=f.visible&&!memory;if(this.ghostContact){this.ghostContact.visible=f.visible&&f.reveal>.008;this.ghostContact.material.opacity=.68*f.reveal;this.ghostContact.position.set(f.position[0],.012,f.position[1]);}
   if(f.visible&&!memory){
    this.apparition.position.set(f.position[0],0,f.position[1]);
    const face=Math.atan2(this.camera.position.x-f.position[0],this.camera.position.z-f.position[1]);
    this.apparition.rotation.y=f.mode==='cross'?Math.PI/2:f.mode==='well'?-.8:face+Math.PI*(1-f.turn);
    const walk=f.mode==='cross'?1:f.mode==='rush'&&f.progress>0&&f.progress<1?1:f.mode==='well'?.64:f.mode==='turn'?.45:.25;
    poseMaiHorror(this.maiRig,t,walk,f.turn,f.impulse);
   }
  }
  if(b.room===5)this.chairs.forEach((m,i)=>{const shift=i===0?f.chair:f.secondChair;m.rotation.y=(i===0?-1:1)*(Math.PI/2+shift*.56);m.position.x=(i===0?-1:1)*(1.85-shift*.18);});
 }
 beginCinematic(kind:'liberate'|'leave'|'accept'){if(!this.ready)return;this.finale={kind,t:0};this.setActive(false);this.closeProp();if(this.apparition)this.apparition.visible=false;}
 endCinematic(){if(!this.finale)return;this.finale=null;this.moon.color.set(0x86a9d1);this.moon.intensity=.86;if(this.apparition)this.apparition.visible=false;this.chairs.forEach((m,i)=>m.rotation.y=(i===0?-1:1)*Math.PI/2);}
 private cinematic(dt:number,reduce:boolean){const f=this.finale;if(!f)return;f.t+=dt;const p=smoothstep(Math.min(1,f.t/4)),m=reduce?1:p;if(f.kind==='leave'){this.camera.position.set(-2.21+m*.3,1.65,7.22-m*.55);this.camera.rotation.set(-.02,-.41,0);return;}
  this.camera.position.set(.24-m*.24,1.65-m*.04,-8.6+m*.72);this.camera.rotation.set(-.025,Math.PI,0);
  if(f.kind==='liberate'){this.moon.color.set(0xb8b2a0);this.moon.intensity=.86+m*1.1;if(this.apparition){this.apparition.visible=f.t<3.5;this.apparition.position.set(-.82-m*1.4,0,-5.5);this.apparition.rotation.y=Math.PI/2;}}
  else{this.moon.color.set(0x6c4858);this.moon.intensity=.64-m*.40;if(this.apparition){this.apparition.visible=true;this.apparition.position.set(.91,0,-5.1);this.apparition.rotation.y=Math.PI;}this.chairs.forEach((c,i)=>c.rotation.y=(i===0?-1:1)*(Math.PI/2+m*.4));}poseMai(this.maiRig,f.t,f.kind==='liberate'?.75:0,.35,reduce);
 }
 private loop=()=>{if(this.disposed)return;requestAnimationFrame(this.loop);const now=performance.now();
  if(document.hidden||this.host.closest('.game')?.classList.contains('title-screen')){this.last=now;this.nextRender=this.lastRender=-Infinity;this.pausedFrameDirty=true;return;}
  if(this.renderPausedFrame(now))return;
  const full=this.active||!!this.filmView||!!this.finale||this.previewMode;
  if(!full&&this.ready&&!this.idleFrameDirty){this.last=now;this.nextRender=this.lastRender=-Infinity;return;}
  const cap=full?this.fpsCap:15;
  if(cap!==this.oldCap){this.oldCap=cap;this.nextRender=-Infinity;}const period=1000/cap;
  if(now<this.nextRender-1)return;this.nextRender=Number.isFinite(this.nextRender)&&now-this.nextRender<period?this.nextRender+period:now+period;
  const interval=Number.isFinite(this.lastRender)?now-this.lastRender:period;this.lastRender=now;
  const dt=Math.min(Math.max(0,(now-this.last)/1000),.04);this.last=now;this.clock+=dt;
  if(full&&!this.filmPaused&&this.ready&&this.governor.sample(interval,Math.min(60,this.fpsCap) as FpsCap))this.applyProfile();
 const reduce=this.reduced||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const unlocked=this.unlocked;unlocked.clear();this.gates.forEach((g,i)=>{const next=easeDoor(g.progress,this.solved.has(g.door.required),dt,reduce);if(next!==g.progress){g.progress=next;this.updateGate(g);}if(g.progress>.85)unlocked.add(i);});
  if(this.active&&this.ready){const speed=dt*(this.pressed.has('shift')?3.08:1.97);const z=(this.pressed.has('w')||this.pressed.has('arrowup')?1:0)-(this.pressed.has('s')||this.pressed.has('arrowdown')?1:0),x=(this.pressed.has('d')||this.pressed.has('arrowright')?1:0)-(this.pressed.has('a')||this.pressed.has('arrowleft')?1:0),{dx,dz}=walkVector(this.yaw,x,z,speed),p=this.camera.position;const oldX=p.x,oldZ=p.z;let moved=false;
   if(dx!==0&&houseWalk(p.x+dx,p.z,this.blocks,unlocked)){p.x+=dx;moved||=Math.abs(dx)>0;}if(dz!==0&&houseWalk(p.x,p.z+dz,this.blocks,unlocked)){p.z+=dz;moved||=Math.abs(dz)>0;}
   if(moved){this.footDistance+=Math.hypot(p.x-oldX,p.z-oldZ);if(this.footDistance>=.77){this.footDistance%=.77;window.dispatchEvent(new CustomEvent('mh:footstep',{detail:{room:this.chapter}}));}}
   this.moving=T.MathUtils.lerp(this.moving,moved&&!reduce?1:0,Math.min(dt*8,1));this.gait+=dt*8.2*this.moving;p.y=1.65+Math.sin(this.gait)*.018*this.moving;
   this.camera.rotation.set(this.pitch,this.yaw,0);const id=roomAt(p.x,p.z);if(id!==null&&id!==this.prevRoom){this.prevRoom=id;if(id===this.chapter+1&&this.solved.has(this.chapter))this.enter(id);}this.highlight(this.pick());
  }
  const current=roomAt(this.camera.position.x,this.camera.position.z);let reflected=false;for(const r of this.reflectors){r.mesh.visible=!reflected&&this.filmEra==='present'&&this.governor.tier===2&&r.room===current;if(r.mesh.visible)reflected=true;}if(this.heldTorch){this.heldTorch.visible=this.active;this.heldTorch.position.y=-.255+(reduce?0:Math.sin(this.gait)*.009*this.moving);}
  this.animateBeat(Math.min(.25,interval/1000),reduce);this.cinematic(dt,reduce);this.sliceArt?.update(this.filmEra==='present',current===0||current===1,this.governor.tier,this.beat?.room===0?this.scareLamp:1);for(const l of this.lamps){const dim=this.beat?.room===l.room?this.scareLamp:1;l.light.intensity=l.power*dim*(reduce?1:1+.042*Math.sin(this.clock*4.8+l.phase)+.015*Math.sin(this.clock*10.4+l.phase));}
  if(this.ready)this.refreshRoomBudget();
  if(this.frame++%3===0){for(const c of this.curtains)this.wave(c,this.clock,reduce);this.weatherFrame(reduce);}
  if(this.ready){const p=profiles[this.governor.tier];this.renderer.shadowMap.autoUpdate=false;if(now-this.lastShadow>(this.beat||this.filmView||this.finale||this.gates.some(g=>g.progress>.001&&g.progress<.999)?p.shadowMs:1200)){this.renderer.shadowMap.needsUpdate=true;this.lastShadow=now;}this.renderer.render(this.world,this.camera);}
  if(!full)this.idleFrameDirty=false;if(full&&!this.filmPaused)this.stats(now,interval);
 };
}
