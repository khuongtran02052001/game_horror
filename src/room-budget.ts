import {doors,rooms} from './house.ts';
// A doorway is a 2D opening. Intersect its angular interval with successive
// portals to conservatively retain everything visible through open aligned doors.
// Never hide architecture, exterior foliage, actors, targets or horizon geometry.
const ALL=(1<<rooms.length)-1, TAU=2*Math.PI;
const outdoor=rooms.reduce((bits,r)=>r.outdoor?bits|(1<<r.id):bits,0);
export function interiorMask(x:number,z:number,room:number|null,openMask:number){
 if(room===null||!rooms[room])return ALL;
 let visible=outdoor|(1<<room);
 const visit=(id:number,bits:number,left:number,right:number)=>{
  for(let i=0;i<doors.length;i++){
   const d=doors[i];if(d.a!==id&&d.b!==id)continue;
   const to=d.a===id?d.b:d.a;if(bits&(1<<to))continue;
   const side=d.axis==='x'?x:z,along=d.axis==='x'?z:x;
   // At arm's reach retain the other side even through a narrow seam in
   // a shut leaf/curtain; no sudden empty frame as the door starts to move.
   const atDoor=Math.abs(side-d.line)<.55&&along>=d.from-.4&&along<=d.to+.4;
   if(!(openMask&(1<<i))&&!atDoor)continue;
   if(atDoor){
    visible|=1<<to;visit(to,bits|(1<<to),left,right);continue;
   }
   const pad=.32;
   const angle=(s:number)=>d.axis==='x'?Math.atan2(s-z,d.line-x):Math.atan2(d.line-z,s-x);
   let a=angle(d.from-pad),b=angle(d.to+pad);
   if(b-a>Math.PI)b-=TAU;else if(a-b>Math.PI)b+=TAU;
   const lo=Math.min(a,b)-.10,hi=Math.max(a,b)+.10;
   // ±2π copies handle the negative-x branch cut.
   for(let k=-1;k<=1;k++){
    const l=Math.max(left,lo+TAU*k),r=Math.min(right,hi+TAU*k);
    if(l>r)continue;visible|=1<<to;visit(to,bits|(1<<to),l,r);
   }
  }
 };
 visit(room,1<<room,-Math.PI,Math.PI);
 // Exterior walkways have open railings. Their distant open entrances may also
 // be visible from outside the logical room graph; keep those interior props.
 if(rooms[room].outdoor){for(const ext of rooms)if(ext.outdoor&&ext.id!==room)visit(ext.id,1<<ext.id,-Math.PI,Math.PI);}
 return visible;
}
export const softwareRenderer=(label:string)=>/swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(label);
export const integratedRenderer=(label:string)=>/iris|intel(?:\(r\))?\s*(?:uhd|hd|graphics)|radeon\(tm\) graphics/i.test(label);
