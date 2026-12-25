// Deterministic, frame-rate independent helpers for scene/interaction animation.
export const saturate=(x:number)=>Math.max(0,Math.min(1,x));
export function smoothstep(t:number){const x=saturate(t);return x*x*(3-2*x);}
export function easeDoor(progress:number,open:boolean,dt:number,reduced=false){
 const target=open?1:0;if(reduced)return target;
 const step=Math.max(0,dt)/.82;
 return open?Math.min(target,progress+step):Math.max(target,progress-step);
}
export function curtainOffset(x:number,y:number,w:number,h:number,t:number,dir:number,reduced=false){
 const u=(x/w+.5),v=(y+h/2)/h,hang=1-v;
 const fold=Math.sin(u*Math.PI*14)*(.06+.025*hang);
 if(reduced)return {x:dir*Math.sin(v*Math.PI)*.16,z:fold};
 const sw=Math.sin(t*1.13+u*2.8+dir*.9),flutter=Math.sin(t*2.7+u*6.3);
 return {x:dir*Math.sin(v*Math.PI)*.16+sw*.045*hang,z:fold+(.035*sw+.012*flutter)*hang};
}
export function rainY(start:number,speed:number,time:number,height=4.1){return ((start-speed*time)%height+height)%height;}
export function ripple(age:number,duration:number,reduced=false){
 const p=saturate(age/duration);
 return {scale:reduced?1:.18+1.05*p,opacity:reduced?0:(1-p)*.48};
}
