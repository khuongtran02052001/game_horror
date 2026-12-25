// Dramaturgy stays deterministic for the gallery. In play the encounter waits for
// the player's attention, not a timer attached to the puzzle or its reward UI.
type Point=[number,number];
type Mode='cross'|'turn'|'rush'|'blackout'|'well'|'ritual';
type Cue={duration:number;start:Point;end:Point;appear:number;vanish:number;moveStart:number;moveEnd:number;mode:Mode};
export const cues:Cue[]=[
 {duration:9.8,start:[-1.96,3.83],end:[2.04,3.83],appear:.15,vanish:6.76,moveStart:.33,moveEnd:6.56,mode:'cross'},
 {duration:4.3,start:[.68,-2.96],end:[-.34,-2.80],appear:.12,vanish:1.85,moveStart:.78,moveEnd:1.78,mode:'turn'},
 {duration:3.7,start:[-7.66,-1.17],end:[-6.83,-.77],appear:.20,vanish:1.15,moveStart:.42,moveEnd:.92,mode:'rush'},
 {duration:5.1,start:[7.85,-2.631],end:[7.55,-2.25],appear:.16,vanish:.94,moveStart:.2,moveEnd:.84,mode:'blackout'},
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

type Pending={room:number;x:number;z:number;yaw:number;pitch:number;delay:number;limit:number;elapsed:number;nextSight:number;clue:boolean};
export type Delivery='world'|'fragment';
export type Encounter={room:number;delivery:Delivery};
export type FragmentRequest={room:number;onPresented:()=>void;onCancelled:()=>void;onFinished?:()=>void};
export function revealEncounter(room:number){
 if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('mh:encounter-reveal',{detail:{room}}));
}
// The director only runs while normal exploration is active. Offering and
// presenting are separate so a paused beat or failed decode does not spend it.
export class EncounterDirector{
 private pending:Pending|null=null; private offered:number|null=null;
 private spent=new Set<number>();private random:()=>number;
 constructor(random:()=>number=Math.random){this.random=random;}
 private prepare(room:number,x:number,z:number,yaw:number,pitch:number,clue:boolean){
  if(!cues[room]||this.spent.has(room)||this.offered!==null)return;
  const old=this.pending;if(old?.room===room&&(!clue||old.clue))return;
  const delay=clue?1.25+this.random()*2.05:room===0?5+this.random()*5:9+this.random()*6;
  const limit=delay+2+this.random()*(clue?1.8:4);
  this.pending={room,x,z,yaw,pitch,delay:old?.room===room?Math.min(delay,Math.max(.2,old.delay-old.elapsed)):delay,
   limit:old?.room===room?Math.min(limit,Math.max(.5,old.limit-old.elapsed)):limit,elapsed:0,nextSight:0,clue};
 }
 explore(room:number,x:number,z:number,yaw:number,pitch=0){this.prepare(room,x,z,yaw,pitch,false);}
 arm(room:number,x:number,z:number,yaw:number,pitch=0){this.prepare(room,x,z,yaw,pitch,true);}
 advance(room:number|null,x:number,z:number,yaw:number,dt:number,pitch=0,clear:()=>boolean=()=>true):Encounter|null{
  const p=this.pending;if(!p||room!==p.room)return null;
  p.elapsed+=Math.max(0,Math.min(.5,dt));
  if(p.elapsed<p.delay)return null;
  const turn=Math.abs(Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw)));
  const moved=Math.hypot(x-p.x,z-p.z)>.22||Math.hypot(turn,pitch-p.pitch)>.17;
  // The opening memory can never be permanently missed because the player
  // chose assisted reading, walked past a particular spot, or faced the wall.
  if(!moved&&p.elapsed<p.limit)return null;
  let delivery:Delivery='fragment';
  if(room!==0){
   const [cx,cz]=cues[p.room].start,dx=cx-x,dz=cz-z,dist=Math.hypot(dx,dz);
   const elevation=Math.atan2(room===3?.37:-.28,dist);
   if(dist>=.75&&dist<=6.4&&Math.abs(pitch-elevation)<.43&&(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/dist>.86&&p.elapsed>=p.nextSight){
    p.nextSight=p.elapsed+.65;if(clear())delivery='world';
   }
   if(delivery==='fragment'&&p.elapsed<p.limit)return null;
  }
  this.offered=p.room;this.pending=null;return {room:p.room,delivery};
 }
 present(room:number){if(this.offered!==room)return false;this.spent.add(room);this.offered=null;return true;}
 decline(room:number){if(this.offered===room)this.offered=null;}
 get armed(){return this.pending!==null;}
 cancel(){this.pending=null;this.offered=null;}
 restart(){this.cancel();this.spent.clear();}
}
