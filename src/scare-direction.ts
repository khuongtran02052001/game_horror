// Dramaturgy stays deterministic for the gallery. In play the encounter waits for
// the player's attention, not a timer attached to the puzzle or its reward UI.
type Point=[number,number];
type Mode='cross'|'turn'|'rush'|'blackout'|'well'|'ritual';
type Cue={duration:number;start:Point;end:Point;appear:number;vanish:number;moveStart:number;moveEnd:number;mode:Mode};
export const cues:Cue[]=[
 {duration:9.8,start:[-1.96,3.83],end:[2.04,3.83],appear:.15,vanish:6.76,moveStart:.33,moveEnd:6.56,mode:'cross'},
 {duration:4.3,start:[.68,-2.96],end:[-.34,-2.80],appear:.12,vanish:1.85,moveStart:.78,moveEnd:1.78,mode:'turn'},
 {duration:3.7,start:[-7.66,-1.17],end:[-6.83,-.77],appear:.20,vanish:1.15,moveStart:.42,moveEnd:.92,mode:'rush'},
 {duration:5.1,start:[7.85,-2.631],end:[7.85,-2.631],appear:Infinity,vanish:0,moveStart:0,moveEnd:1,mode:'blackout'},
 {duration:3.95,start:[-2.45,-13.46],end:[-3.15,-14.25],appear:.24,vanish:1.58,moveStart:.37,moveEnd:1.54,mode:'well'},
 {duration:5.8,start:[.19,-4.13],end:[.15,-4.8],appear:.17,vanish:1.47,moveStart:.66,moveEnd:1.24,mode:'ritual'},
];
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a)};
const phase=(t:number,a:number,b:number)=>smooth((t-a)/(b-a));

// No premonitory lighting pattern. Light only reacts to an event already seen;
// the curtain, well and ritual take place entirely in the ordinary room light.
export function scareFrame(room:number,t:number){
 const c=cues[room];if(!c)throw new RangeError('Invalid scare room');
 const done=t>=c.duration,visible=!done&&t>=c.appear&&t<c.vanish;
 const progress=phase(t,c.moveStart,c.moveEnd);
 const position:Point=[c.start[0]+(c.end[0]-c.start[0])*progress,c.start[1]+(c.end[1]-c.start[1])*progress];
 const sign=c.mode==='blackout'&&!done&&t>=.16&&t<4.27;
 let dark=0,torchLoss=0;
 if(c.mode==='cross'){dark=.36*phase(t,3.2,4.45)*(1-phase(t,6.7,8.55));}
 else if(c.mode==='rush'){dark=.32*phase(t,.66,1.03)*(1-phase(t,1.20,2.32));}
 else if(c.mode==='blackout'){dark=.88*phase(t,.72,1.52)*(1-phase(t,2.11,3.69));torchLoss=.22*dark;}
 const turn=c.mode==='rush'?phase(t,.24,.52):c.mode==='cross'?phase(t,1.47,2.25):phase(t,c.moveStart-.14,c.moveStart+.19);
 const impulse=c.mode==='rush'?phase(t,.42,.68)*(1-phase(t,.77,1.12)):0;
 // Empty seats answer Mai after she is gone, never cue her entrance.
 const chair=c.mode==='ritual'&&!done?phase(t,1.62,1.99)*(1-phase(t,3.85,5.05)):0;
 const secondChair=c.mode==='ritual'&&!done?phase(t,2.11,2.65)*(1-phase(t,4.18,5.48)):0;
 const reveal=c.mode==='cross'&&visible?phase(t,.15,.32)*(1-phase(t,6.48,6.76)):Number(visible);
 const travel=c.mode==='cross'?4*progress:0;
 const gait=c.mode==='cross'?phase(t,.33,.80)*(1-phase(t,5.9,6.56)):0;
 return {done,visible,position,mode:c.mode,progress,turn,impulse,chair,secondChair,sign,lamp:1-dark,torch:1-torchLoss,reveal,travel,gait};
}

type Pending={room:number;x:number;z:number;yaw:number;pitch:number;delay:number;step:number;turn:number;elapsed:number};
// One event at most per room per playthrough. Only novel physical evidence arms
// this; neither reading a modal nor an idle/paused camera can advance it.
export class EncounterDirector{
 private pending:Pending|null=null;
 private spent=new Set<number>();
 private defer=new Set<number>();
 private random:()=>number;
 constructor(random:()=>number=Math.random){this.random=random;}
 arm(room:number,x:number,z:number,yaw:number,pitch=0){
  if(!cues[room]||this.spent.has(room)||this.pending?.room===room)return;
  // Some rooms hold the beat until a second distinct clue; never wait on a
  // particular clue, and never require the scare in order to solve a chapter.
  if(!this.defer.has(room)){this.defer.add(room);if(this.random()<.36)return;}
  this.pending={room,x,z,yaw,pitch,delay:.35+this.random()*1.8,step:.28+this.random()*.72,turn:.20+this.random()*.55,elapsed:0};
 }
 advance(room:number|null,x:number,z:number,yaw:number,dt:number,pitch=0){
  const p=this.pending;if(!p||room!==p.room)return null;
  p.elapsed+=Math.min(.25,Math.max(0,dt));
  if(p.elapsed<p.delay)return null;
  const rotation=Math.abs(Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw)));
  if(Math.hypot(x-p.x,z-p.z)<p.step&&Math.hypot(rotation,pitch-p.pitch)<p.turn)return null;
  const [cx,cz]=cues[p.room].start,dx=cx-x,dz=cz-z,dist=Math.hypot(dx,dz);
  // A close peripheral glimpse is fine. Do not spend a beat behind the
  // player's head or on top of their camera. Never seize or rotate the view.
  const elevation=Math.atan2(p.room===3?.37:-.36,dist);
  if(dist<.67||Math.abs(pitch-elevation)>.58||(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/dist<.64)return null;
  this.spent.add(p.room);this.pending=null;return p.room;
 }
 get armed(){return this.pending!==null;}
 cancel(){this.pending=null;}
 restart(){this.cancel();this.spent.clear();this.defer.clear();}
}
