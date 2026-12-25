export type Block={x:number;z:number;w:number;d:number};
export const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
export function aim(yaw:number,pitch:number,dx:number,dy:number,sensitivity:number){
 return {yaw:yaw-dx*sensitivity,pitch:clamp(pitch-dy*sensitivity,-1.15,1.15)};
}
export function walkVector(yaw:number,x:number,z:number,speed:number){
 const norm=Math.max(1,Math.hypot(x,z));
 return {dx:(Math.cos(yaw)*x-Math.sin(yaw)*z)*speed/norm,dz:(-Math.sin(yaw)*x-Math.cos(yaw)*z)*speed/norm};
}
export function canWalk(x:number,z:number,blocks:Block[]){if(Math.abs(x)>4.02||Math.abs(z)>4.91)return false;return !blocks.some(b=>Math.abs(x-b.x)<b.w/2+.23&&Math.abs(z-b.z)<b.d/2+.23);}
