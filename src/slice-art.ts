import * as T from 'three';
import type {Tier} from './render-budget.ts';

// Original art, generated at runtime. Scaled in metres; no new download or
// texture dependencies. This group is present-era dressing only.
const rand=(i:number)=>{const n=Math.sin(i*91.57+13.41)*43758.5453;return n-Math.floor(n);};
function texture(paint:(g:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;paint(canvas.getContext('2d')!);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;
}
function stainTexture(){
 return texture(g=>{
  // Capillary dampness, naturally uneven edge and fine vertical rain streaks.
  const wash=g.createLinearGradient(0,0,0,256);
  wash.addColorStop(0,'rgba(45,50,31,0)');wash.addColorStop(.37,'rgba(44,49,29,.08)');wash.addColorStop(.78,'rgba(45,53,30,.36)');wash.addColorStop(1,'rgba(21,25,18,.62)');
  g.fillStyle=wash;g.fillRect(0,0,256,256);
  for(let i=0;i<240;i++){
   const x=rand(i*5)*256,y=95+rand(i*7+2)*161,w=2+rand(i*9)*13,h=2+rand(i*11)*31;
   g.fillStyle=i%3?'rgba(30,34,25,.09)':'rgba(105,96,69,.11)';g.fillRect(x,y,w,h);
  }
  for(let i=0;i<18;i++){
   const x=rand(i*81)*256,top=30+rand(i*99)*106;
   const drip=g.createLinearGradient(0,top,0,256);drip.addColorStop(0,'rgba(30,32,24,0)');drip.addColorStop(1,'rgba(30,32,24,.24)');
   g.fillStyle=drip;g.fillRect(x,top,1+rand(i*30)*3,256-top);
  }
 });
}
function shaftTexture(){
 return texture(g=>{
  // The profile softens all four boundaries of the crossed air-volume planes.
  // Canvas alpha avoids a new shader/backend requirement.
  const a=g.createRadialGradient(128,45,2,128,115,125);a.addColorStop(0,'rgba(210,221,218,.48)');a.addColorStop(.32,'rgba(182,200,206,.28)');a.addColorStop(1,'rgba(126,160,177,0)');
  g.fillStyle=a;g.fillRect(0,0,256,256);
 });
}
function quad(root:T.Group,w:number,h:number,x:number,y:number,z:number,mat:T.Material,rotation=0){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=rotation;m.receiveShadow=true;root.add(m);return m;
}
function tube(root:T.Group,points:T.Vector3[],radius:number,mat:T.Material){
 const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,radius,7,false),mat);m.castShadow=m.receiveShadow=true;root.add(m);return m;
}
function box(root:T.Group,size:[number,number,number],p:[number,number,number],material:T.Material){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),material);mesh.position.set(...p);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function beam(root:T.Group,from:T.Vector3,to:T.Vector3,material:T.MeshBasicMaterial,width:number){
 const dir=new T.Vector3().subVectors(to,from);
 const group=new T.Group();group.position.copy(from);group.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),dir.clone().normalize());
 for(const angle of [0,Math.PI/2]){
  const geometry=new T.BufferGeometry();
  const len=dir.length(),near=width*.045,far=width*.5;
  geometry.setAttribute('position',new T.Float32BufferAttribute([-near,0,0,near,0,0,-far,-len,0,far,-len,0],3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));geometry.setIndex([0,2,1,1,2,3]);
  const plane=new T.Mesh(geometry,material);plane.rotation.y=angle;plane.frustumCulled=false;group.add(plane);
 }
 root.add(group);return group;
}
export class SliceArt{
 readonly root=new T.Group();
 private light:T.SpotLight;
 private shafts:T.Group;
 private air:T.MeshBasicMaterial;
 constructor(parent:T.Group){
  this.root.name='Porch and guest room · damp-season present era detail';parent.add(this.root);
  const stain=new T.MeshStandardMaterial({map:stainTexture(),roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  for(const side of [-1,1]){
   // Both sides of the dividing wall. Leave original gate and evidence unobscured.
   quad(this.root,2.95,1.15,side*2.82,.59,3.637,stain);
   quad(this.root,2.95,1.12,side*2.82,.59,3.369,stain,Math.PI);
  }
  const iron=new T.MeshStandardMaterial({color:0x44453e,roughness:.8,metalness:.38});
  const ceramic=new T.MeshStandardMaterial({color:0xaaa18c,roughness:.68});
  const oldCable=new T.MeshStandardMaterial({color:0x24231f,roughness:.92});
  // Copper drain at facade and aged electrical conduit, routed around the door.
  tube(this.root,[new T.Vector3(4.19,3.15,3.83),new T.Vector3(4.18,2.78,3.86),new T.Vector3(4.18,.32,3.86),new T.Vector3(4.15,.16,4.03)],.038,iron);
  for(const y of [.44,1.74,2.74])box(this.root,[.105,.036,.095],[4.18,y,3.85],ceramic);
  tube(this.root,[new T.Vector3(-4.23,2.97,3.69),new T.Vector3(-2.1,2.92,3.69),new T.Vector3(0,3.08,3.69),new T.Vector3(2.28,2.93,3.69),new T.Vector3(3.8,2.99,3.69),new T.Vector3(3.93,1.91,3.69)],.012,oldCable);
  for(const x of [-3.9,-1.65,1.65,3.8])box(this.root,[.045,.065,.04],[x,3.02,3.69],ceramic);
  box(this.root,[.19,.25,.065],[3.93,1.88,3.71],ceramic);
  box(this.root,[.033,.07,.035],[3.93,1.88,3.76],iron);
  // Small rafter-end imperfections at human scale, not a new collision surface.
  for(let i=0;i<9;i++){const x=-4+1*i;box(this.root,[.045,.045,.18],[x,3.17,7.91],iron);}
  this.light=new T.SpotLight(0xb0c4cf,108,10,.54,.74,2);
  this.light.name='Porch directional moonlit rainfall';this.light.position.set(-3.95,3.02,7.75);this.light.target.position.set(-.75,.22,4.0);
  this.light.shadow.mapSize.set(512,512);this.light.shadow.bias=-.0008;this.light.shadow.normalBias=.025;this.root.add(this.light,this.light.target);
  this.air=new T.MeshBasicMaterial({map:shaftTexture(),color:0x90aab3,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
  this.shafts=beam(this.root,this.light.position,this.light.target.position,this.air,3.2);
 }
 update(present:boolean,near:boolean,tier:Tier,lightFactor=1){
  this.root.visible=present;this.light.visible=present&&near;this.light.intensity=108*lightFactor;
  this.light.castShadow=present&&near&&tier===2;
  this.shafts.visible=present&&near&&tier!==0;this.air.opacity=.15*lightFactor;
 }
}
