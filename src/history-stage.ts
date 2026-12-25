import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import type {AssetBank} from './assets.ts';
import {smoothstep} from './motion.ts';
export const FERRY_ORIGIN=100;
export type Era='present'|'memory'|'ferry1968'|'ferryPresent';
const rng=(n:number)=>{let x=Math.sin(n*12.9898+78.233)*43758.54;return x-Math.floor(x);};
const between=(seed:number,a:number,b:number)=>a+(b-a)*rng(seed);
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
function woodBox(parent:T.Group,mat:T.Material,w:number,h:number,d:number,x:number,y:number,z:number,yaw=0){
 const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.028,w/4,h/4,d/4)),mat);o.position.set(x,y,z);o.rotation.y=yaw;o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
function setup(model:T.Group,parent:T.Group){parent.add(model);return model;}
function material(color:number,rough=.85){return new T.MeshStandardMaterial({color,roughness:rough});}
function pole(parent:T.Group,mat:T.Material,a:T.Vector3,b:T.Vector3,r=.035){
 const dir=b.clone().sub(a),m=new T.Mesh(new T.CylinderGeometry(r*.87,r,dir.length(),8),mat);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
function patch(parent:T.Group,mat:T.Material,xf:number,xt:number,zf:number,zt:number,h:(x:number,z:number)=>number){
 const g=new T.PlaneGeometry(xt-xf,zt-zf,32,40);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i)+(xf+xt)/2,z=p.getZ(i)+(zf+zt)/2;p.setXYZ(i,x,h(x,z),z);}p.needsUpdate=true;g.computeVertexNormals();
 const m=new T.Mesh(g,mat);m.receiveShadow=true;parent.add(m);return m;
}
export class FerryStage{
 readonly root=new T.Group();readonly boat:T.Group;readonly lantern:T.Group;readonly light:T.PointLight;
 readonly planks:T.Mesh[]=[];readonly presentPlants=new T.Group();readonly memoryProps=new T.Group();
 readonly water:T.Mesh;readonly reflection:Reflector;readonly waves:T.LineSegments;readonly glow:T.LineSegments;
 private seaNormal:T.DataTexture;private sky:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>;private lastSkyEra:Era|null=null;
 private lamp:T.PointLight;private key:T.DirectionalLight;
 constructor(bank:Pick<AssetBank,'model'|'material'>){
  this.root.name='Ferry landing · separate 3D film set';this.root.position.x=FERRY_ORIGIN;this.root.visible=false;
  const timber=bank.material('old_planks_02',3,.7,0x957c5c,.75),wet=bank.material('dark_wooden_planks',3,1,0x9b9075,.72),earth=bank.material('brown_mud_leaves_01',4,6,0xa8a79a,.75);
  const bark=material(0x292820),bamboo=material(0x53613a),grass=material(0x4a5934),leaf=material(0x2d472f);leaf.side=T.DoubleSide;
  const skyGeo=new T.SphereGeometry(44,36,18);skyGeo.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(skyGeo.attributes.position.count*3),3));
  this.sky=new T.Mesh(skyGeo,new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,fog:false,vertexColors:true}));this.sky.position.set(8,0,0);this.sky.renderOrder=-2;this.root.add(this.sky);
  // Real sloped irregular banks and wet leaf litter. Near bank at ground, river at -0.9m.
  patch(this.root,earth,-15,-2.40,-16,16,(x,z)=>-.035+.075*Math.sin(z*1.7)+.041*Math.sin(x*4+z*3)-.24*Math.exp(-Math.pow((x+2.4)*1.7,2)));
  patch(this.root,bank.material('mossy_brick',8,2,0x605e49,.7),-2.48,-1.62,-16,16,(x,z)=>-.14-(x+2.48)*.86+.055*Math.sin(z*2.4));
  patch(this.root,earth,16.5,31,-22,22,(x,z)=>-.3+.18*Math.sin(z*.3)+.50*Math.min(1,(x-16.5)/3));
  // Dock 6.4 m x 1.4 m. Separate planks retain the historical/abandoned variation.
  for(let j=0;j<28;j++){const x=-2.8+(j+.5)*6.4/28;const p=woodBox(this.root,timber,.215,.068,1.4,x,.005+between(j,-.008,.009),0,between(8+j,-.016,.016));this.planks.push(p);}
  for(const z of [-.46,.46])for(const x of [-2.6,-.65,1.15,3.3]){
   pole(this.root,wet,V(x,-1.1,z),V(x,.23+(x===3.3?.32:0),z),.082);
   woodBox(this.root,wet,1.62,.11,.14,x,-.105,0).rotation.y=Math.PI/2;
  }
  for(const z of [-.46,.46])woodBox(this.root,wet,6.35,.12,.12,.40,-.105,z);
  // Lamp post 2.3m, crosspiece and warm flame modeled with the existing CC0 oil lamp.
  pole(this.root,timber,V(-1.85,-.08,.58),V(-1.85,2.30,.58),.083);
  pole(this.root,timber,V(-1.85,2.18,.58),V(-1.14,2.18,.58),.055);
  pole(this.root,timber,V(-1.85,1.60,.58),V(-1.27,2.13,.58),.041);
  pole(this.root,bark,V(-1.19,2.18,.58),V(-1.19,1.97,.58),.008);
  this.lantern=setup(bank.model('vintage_oil_lamp',-1.19,1.58,.58,V(.215,.39,.215)),this.root);
  this.lamp=new T.PointLight(0xffbc64,95,11,2);this.lamp.position.set(-1.19,1.80,.58);this.root.add(this.lamp);this.light=this.lamp;
  this.key=new T.DirectionalLight(0x7f9ec3,1.05);this.key.position.set(-3,11,-8);this.key.target.position.set(2,0,0);this.key.castShadow=true;this.key.shadow.mapSize.set(1024,1024);Object.assign(this.key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.2,far:38});this.key.shadow.normalBias=.02;this.root.add(this.key,this.key.target);
  this.root.add(new T.HemisphereLight(0x91acc6,0x56422e,.58));
  this.boat=setup(bank.model('stitch_historical_sampan',2.40,-1.05,-1.72,V(4.43,1.06,1.46),-.11),this.root);
  this.root.add(this.presentPlants,this.memoryProps);
  setup(bank.model('wooden_bucket_01',-3.32,0,.95,V(.36,.40,.34)),this.memoryProps);
  setup(bank.model('ceramic_pot',-3.62,0,-1.1,V(.38,.43,.38)),this.memoryProps);
  for(let i=0;i<12;i++){const x=between(i+20,-8,-3.15),z=between(i+90,-5,6);setup(bank.model('fern_02',x,0,z,V(.8,.5,.85),rng(i)*Math.PI),this.root);}
  // Organic bamboo, reeds and foliage (instanced for a bounded draw count).
  const bladeGeo=new T.BufferGeometry();const bv:number[]=[],bi:number[]=[];
  for(let j=0;j<=8;j++){const t=j/8,w=.036*Math.sin(Math.PI*t*.90)+.007*(1-t);bv.push(-w,.76*t,.15*t*t,w,.76*t,.15*t*t);if(j<8)bi.push(j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2);}bladeGeo.setAttribute('position',new T.Float32BufferAttribute(bv,3));bladeGeo.setIndex(bi);bladeGeo.computeVertexNormals();grass.side=T.DoubleSide;
  const reeds=new T.InstancedMesh(bladeGeo,grass,150),mx=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3(),pos=new T.Vector3();
  for(let i=0;i<150;i++){const x=between(i+30,-2.88,-1.96),z=between(i+13,-8,8),ground=x<-2.48?-.035+.075*Math.sin(z*1.7)+.041*Math.sin(x*4+z*3)-.24*Math.exp(-Math.pow((x+2.4)*1.7,2)):-.14-(x+2.48)*.86+.055*Math.sin(z*2.4);pos.set(x,ground-.018,z);if(Math.abs(pos.z)<.9){pos.z+=(pos.z<0?-1:1)*1.4;}q.setFromEuler(new T.Euler(between(i+7,-.30,.3),rng(i+5)*pi2(),between(i+11,-.4,.4)));scale.set(between(i+2,.4,1.1),between(i+8,.55,1.4),1);mx.compose(pos,q,scale);reeds.setMatrixAt(i,mx);}
  this.presentPlants.add(reeds);const leaves=new T.InstancedMesh(new T.PlaneGeometry(.55,.15,3,1),leaf,640);
  for(let i=0;i<30;i++){const near=i<10,x=near?between(i,-11,-4):between(i,18,23),z=near?between(i+80,-10,9):between(i+100,-22,22),h=between(i+180,3.5,7.5),tilt=between(i+9,-.35,.4);pole(this.root,bamboo,V(x,0,z),V(x+tilt,h,z+.08),between(i+3,.037,.069));for(let l=0;l<20;l++){const idx=i*20+l;pos.set(x+between(idx,-.65,.65)+tilt,h-between(idx+10,.25,1.9),z+between(idx+28,-.7,.7));q.setFromEuler(new T.Euler(rng(idx)*1.7,rng(idx+2)*pi2(),rng(idx+4)*2));scale.set(between(idx+7,.65,1.5),between(idx+9,.75,1.35),1);mx.compose(pos,q,scale);leaves.setMatrixAt(idx,mx);}}
  // Remaining leaf instance slots are collapsed.
  for(let i=600;i<640;i++)leaves.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));this.root.add(leaves);
  const palmVertices:number[]=[],palmIndices:number[]=[];
  for(let i=0;i<26;i++){
   let x=between(i+330,17.1,27),z=between(i+560,-27,27),h=between(i+260,3.7,7.4);pole(this.root,bark,V(x,-.04,z),V(x+.15,h,z),.12);
   for(let k=0;k<7;k++){const yaw=k*pi2()/7+rng(i),dx=Math.cos(yaw),dz=Math.sin(yaw);const spine=(t:number)=>V(x+.15+dx*t*2.45,h+.18+Math.sin(t*Math.PI)*.42-t*t*.76,z+dz*t*2.45);
    for(let j=1;j<=16;j++){const t=j/18,p=spine(t),size=.53*Math.sin(t*Math.PI)+.055;for(const side of [-1,1]){const a=side*size,tip=V(p.x-dz*a+dx*.26,p.y-.16-size*.12,p.z+dx*a+dz*.26),mid=p.clone().lerp(tip,.47);mid.y+=.035;const w=.044*Math.sin(t*Math.PI)+.009;const n=palmVertices.length/3;palmVertices.push(...p.toArray(),mid.x-dx*w,mid.y,mid.z-dz*w,...tip.toArray(),mid.x+dx*w,mid.y-.016,mid.z+dz*w);palmIndices.push(n,n+1,n+2,n,n+2,n+3);}}
   }
  }
  const palmGeo=new T.BufferGeometry();palmGeo.setAttribute('position',new T.Float32BufferAttribute(palmVertices,3));palmGeo.setIndex(palmIndices);palmGeo.computeVertexNormals();this.root.add(new T.Mesh(palmGeo,leaf));
  const farLeaves=new T.InstancedMesh(bladeGeo,leaf,2200);for(let i=0;i<2200;i++){const grove=Math.floor(i/55),x=between(grove+140,17.3,26),z=between(grove+281,-28,28);pos.set(x+between(i+13,-1.4,1.4),between(i+203,.12,2.05),z+between(i+99,-1.6,1.6));q.setFromEuler(new T.Euler(between(i+2,-.76,.76),rng(i+7)*pi2(),between(i+16,-1.2,1.2)));scale.set(between(i+2,1.4,2.9),between(i+8,.65,1.7),1.1);mx.compose(pos,q,scale);farLeaves.setMatrixAt(i,mx);}this.root.add(farLeaves);
  const pix=new Uint8Array(128*128*4);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;pix[i]=128+Math.round(18*Math.sin(x*.34+y*.19));pix[i+1]=128+Math.round(22*Math.cos(y*.43+x*.12));pix[i+2]=248;pix[i+3]=255;}this.seaNormal=new T.DataTexture(pix,128,128);this.seaNormal.wrapS=this.seaNormal.wrapT=T.RepeatWrapping;this.seaNormal.repeat.set(8,9);this.seaNormal.magFilter=T.LinearFilter;this.seaNormal.minFilter=T.LinearFilter;this.seaNormal.needsUpdate=true;
  const waterMat=new T.MeshPhysicalMaterial({color:0x233c4d,metalness:.23,roughness:.23,clearcoat:1,clearcoatRoughness:.12,normalMap:this.seaNormal,normalScale:new T.Vector2(.18,.15)});
  const wg=new T.PlaneGeometry(27,72);this.water=new T.Mesh(wg,waterMat);this.water.rotation.x=-Math.PI/2;this.water.position.set(11.4,-.905,0);this.root.add(this.water);
  this.reflection=new Reflector(wg.clone(),{color:0x40515f,textureWidth:512,textureHeight:320,clipBias:.006,multisample:0});this.reflection.rotation.x=-Math.PI/2;this.reflection.position.set(11.4,-.90,0);this.reflection.visible=false;this.root.add(this.reflection);
  const wavePos:number[]=[],goldPos:number[]=[];
  for(let i=0;i<190;i++){const x=between(i+200,-1.7,15.4),z=between(i+700,-15,15),w=between(i+400,.11,.5);wavePos.push(x,-.894,z,x+w,-.894,z+.012);}
  for(let i=0;i<42;i++){const x=between(i+25,-1.5,3.8),z=.60+between(i+170,-.15,.18)*(1+x*.53),w=between(i+23,.12,.59);goldPos.push(x,-.892,z,x+w,-.892,z+.021);}
  const line=(ps:number[],color:number,opacity:number)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));const m=new T.LineSegments(g,new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));this.root.add(m);return m;};
  this.waves=line(wavePos,0xa1b4b7,.11);this.glow=line(goldPos,0xe9b473,.32);
 }
 set(era:Era,quality:number,clock:number,progress=0,depart=false,reduce=false){
  const active=era==='ferry1968'||era==='ferryPresent',historic=era==='ferry1968';this.root.visible=active;this.reflection.visible=active&&quality>=1.2;if(!active)return;
  this.presentPlants.visible=!historic;this.memoryProps.visible=historic;this.planks.forEach((p,i)=>p.visible=historic||![11,12,17].includes(i));
  this.lamp.visible=historic;this.glow.visible=historic;this.boat.visible=historic;
  this.key.color.set(historic?0x9db1c8:0x6885b5);this.key.intensity=historic?1.10:.68;
  if(this.lastSkyEra!==era){this.lastSkyEra=era;const a=this.sky.geometry.attributes.position,c=this.sky.geometry.attributes.color,horizon=new T.Color(historic?0x7f7068:0x283948),high=new T.Color(historic?0x1a2c45:0x101a2a);for(let i=0;i<a.count;i++){const t=smoothstep(Math.max(0,Math.min(1,a.getY(i)/44*3.4)));const color=horizon.clone().lerp(high,t);c.setXYZ(i,color.r,color.g,color.b);}c.needsUpdate=true;}
  this.lamp.intensity=historic?90*(reduce?1:1+.045*Math.sin(clock*5)+.02*Math.sin(clock*8.7)):0;
  const q=depart&&!reduce?smoothstep(progress):0;this.boat.position.set(1.2+q*7.0,-1.035+(reduce?0:.026*Math.sin(clock*1.4)), 1.68+q*2.4);
  this.boat.rotation.set(reduce?0:.019*Math.sin(clock*1.25),-.11-q*.24,reduce?0:.012*Math.sin(clock*1.5));
  this.seaNormal.offset.set(reduce?0:clock*.007,reduce?0:clock*.004);
  (this.waves.material as T.LineBasicMaterial).opacity=historic?.12:.085;
  (this.glow.material as T.LineBasicMaterial).opacity=.26+(reduce?0:.07*Math.sin(clock*2.2));
 }
}
function pi2(){return Math.PI*2;}
