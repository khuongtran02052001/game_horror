import type {PlaneGeometry} from 'three';

/** The folds separate into column phase and row falloff. Preserve the authored
 * silhouette exactly without evaluating trigonometry six times per vertex. */
export function makeCurtainWave(geometry:PlaneGeometry,w:number,h:number,dir:number){
 const p=geometry.attributes.position,cols=geometry.parameters.widthSegments+1,rows=geometry.parameters.heightSegments+1;
 const xs=Array.from({length:cols},(_,i)=>p.getX(i));
 const columns=xs.map(x=>{const u=x/w+.5;return {fold:Math.sin(u*Math.PI*14),phase:u*2.8+dir*.9,flutter:u*6.3};});
 const lines=Array.from({length:rows},(_,i)=>{const y=p.getY(i*cols),v=(y+h/2)/h;return {hang:1-v,bow:dir*Math.sin(v*Math.PI)*.16};});
 let wasReduced=false;
 return (time:number,reduced:boolean)=>{
  if(reduced&&wasReduced)return;
  wasReduced=reduced;
  for(let c=0;c<cols;c++){
   const a=columns[c],sw=reduced?0:Math.sin(time*1.13+a.phase),fl=reduced?0:Math.sin(time*2.7+a.flutter);
   for(let r=0;r<rows;r++){
    const {hang,bow}=lines[r],i=r*cols+c;
    p.setX(i,xs[c]+bow+sw*.045*hang);
    p.setZ(i,a.fold*(.06+.025*hang)+(.035*sw+.012*fl)*hang);
   }
  }
  p.needsUpdate=true;geometry.computeVertexNormals();
 };
}
