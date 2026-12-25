import type {Block} from './fpv.ts';
export type Room={id:number;name:string;minX:number;maxX:number;minZ:number;maxZ:number;height:number;outdoor:boolean;spawn:[number,number]};
export const rooms:Room[]=[
 {id:0,name:'Hiên nhà',minX:-4.5,maxX:4.5,minZ:3.5,maxZ:8.2,height:3.3,outdoor:true,spawn:[-2.21,7.22]},
 {id:1,name:'Gian khách',minX:-4.5,maxX:4.5,minZ:-3.5,maxZ:3.5,height:3.7,outdoor:false,spawn:[-1.45,2.65]},
 {id:2,name:'Phòng Mai',minX:-10,maxX:-4.5,minZ:-2.8,maxZ:2.8,height:3.4,outdoor:false,spawn:[-5.2,.1]},
 {id:3,name:'Phòng hồ sơ',minX:4.5,maxX:10,minZ:-2.8,maxZ:2.8,height:3.4,outdoor:false,spawn:[5.2,.1]},
 {id:4,name:'Sân giếng',minX:-4.5,maxX:4.5,minZ:-15,maxZ:-9.5,height:3.15,outdoor:true,spawn:[3.55,-11.7]},
 {id:5,name:'Gian thờ',minX:-3.8,maxX:3.8,minZ:-9.5,maxZ:-3.5,height:3.65,outdoor:false,spawn:[0,-8.7]},
 {id:6,name:'Lối bên nhà',minX:4.5,maxX:6.65,minZ:-12.5,maxZ:-2.8,height:2.5,outdoor:true,spawn:[5.6,-3.5]},
];
export type Door={a:number;b:number;axis:'x'|'z';line:number;from:number;to:number;required:number;curtain?:boolean};
export const doors:Door[]=[
 {a:0,b:1,axis:'z',line:3.5,from:-1.15,to:1.15,required:0},
 {a:1,b:2,axis:'x',line:-4.5,from:-.9,to:.9,required:1},
 {a:1,b:3,axis:'x',line:4.5,from:-.9,to:.9,required:2},
 {a:3,b:6,axis:'z',line:-2.8,from:5.12,to:6.5,required:3},
 {a:6,b:4,axis:'x',line:4.5,from:-12.33,to:-10.76,required:3},
 {a:1,b:5,axis:'z',line:-3.5,from:-1.3,to:1.3,required:4,curtain:true},
 {a:4,b:5,axis:'z',line:-9.5,from:-1.15,to:1.15,required:4},
];
export type Wall={axis:'x'|'z';line:number;from:number;to:number;room:number;edge:'min'|'max'};
export function wallsFor(room:Room):Wall[]{
 const out:Wall[]=[];for(const [axis,line,min,max,edge] of [
 ['x',room.minX,room.minZ,room.maxZ,'min'],['x',room.maxX,room.minZ,room.maxZ,'max'],
 ['z',room.minZ,room.minX,room.maxX,'min'],['z',room.maxZ,room.minX,room.maxX,'max'],
 ] as const){
  const ports=doors.filter(d=>(d.a===room.id||d.b===room.id)&&d.axis===axis&&Math.abs(d.line-line)<.001).sort((a,b)=>a.from-b.from);
  let cursor=min;for(const p of ports){if(p.from>cursor)out.push({axis,line,from:cursor,to:p.from,room:room.id,edge});cursor=Math.max(cursor,p.to);}
  if(cursor<max)out.push({axis,line,from:cursor,to:max,room:room.id,edge});
 }return out;
}
export function segmentBlock(axis:'x'|'z',line:number,from:number,to:number,thickness=.16):Block{
 const mid=(from+to)/2,span=to-from;return axis==='x'?{x:line,z:mid,w:thickness,d:span}:{x:mid,z:line,w:span,d:thickness};
}
export function roomAt(x:number,z:number){return rooms.find(r=>x>r.minX+.06&&x<r.maxX-.06&&z>r.minZ+.06&&z<r.maxZ-.06)?.id??null;}
export const wallBlocks=rooms.flatMap(r=>wallsFor(r).map(w=>segmentBlock(w.axis,w.line,w.from,w.to)));
function intersects(x:number,z:number,b:Block,r=.22){return Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r;}
export function houseWalk(x:number,z:number,props:Block[],unlocked:Set<number>){
 if(!rooms.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ))return false;
 if(wallBlocks.some(b=>intersects(x,z,b))||props.some(b=>intersects(x,z,b)))return false;
 return !doors.some((d,i)=>!unlocked.has(i)&&intersects(x,z,segmentBlock(d.axis,d.line,d.from,d.to,.22)));
}
export const safeDoorSet=(solved:number[])=>new Set(doors.flatMap((d,i)=>solved.includes(d.required)?[i]:[]));
