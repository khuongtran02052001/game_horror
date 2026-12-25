// Each event uses the actual house geometry. Fixed, deterministic cues avoid
// a repeated fade-in / fade-out loop and make the scares testable.
type Point=[number,number];
type Cue={duration:number;start:Point;end:Point;appear:number;vanish:number;moveStart:number;moveEnd:number;mode:'cross'|'turn'|'rush'|'blackout'|'well'|'ritual'};
export const cues:Cue[]=[
 {duration:9.8,start:[-1.96,3.83],end:[2.04,3.83],appear:2.3,vanish:7.25,moveStart:3.15,moveEnd:6.85,mode:'cross'},
 {duration:6.5,start:[.68,-2.96],end:[-.34,-2.80],appear:2.42,vanish:4.46,moveStart:3.16,moveEnd:4.35,mode:'turn'},
 {duration:6.35,start:[-7.66,-1.17],end:[-6.83,-.77],appear:2.18,vanish:3.86,moveStart:3.15,moveEnd:3.68,mode:'rush'},
 {duration:7.2,start:[0,0],end:[0,0],appear:Infinity,vanish:0,moveStart:0,moveEnd:1,mode:'blackout'},
 {duration:6.6,start:[-2.45,-13.46],end:[-3.15,-14.25],appear:2.41,vanish:4.10,moveStart:3.23,moveEnd:4.10,mode:'well'},
 {duration:7.45,start:[.19,-4.13],end:[.15,-4.8],appear:3.12,vanish:4.75,moveStart:3.82,moveEnd:4.53,mode:'ritual'},
];
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a)};
const phase=(t:number,a:number,b:number)=>smooth((t-a)/(b-a));
export function scareFrame(room:number,t:number){
 const c=cues[room];if(!c)throw new RangeError('Invalid scare room');
 const done=t>=c.duration,visible=!done&&t>=c.appear&&t<c.vanish;
 const progress=phase(t,c.moveStart,c.moveEnd);
 const position:Point=[c.start[0]+(c.end[0]-c.start[0])*progress,c.start[1]+(c.end[1]-c.start[1])*progress];
 // No strobe. A single gradual electrical dip, hold, and recovery.
 const down=phase(t,.85,1.65),recover=c.mode==='cross'?phase(t,7.15,9.1):phase(t,c.mode==='blackout'?4.5:4.1,c.mode==='blackout'?5.65:5.05);
 const darkness=down*(1-recover),lamp=done?1:1-darkness*(c.mode==='blackout'?.94:c.mode==='rush'?.73:.58);
 const torch=done?1:1-darkness*(c.mode==='blackout'?.78:c.mode==='rush'?.45:.3);
 const turn=phase(t,c.moveStart-.38,c.moveStart+.18);
 const impulse=c.mode==='rush'?phase(t,3.15,3.49)*(1-phase(t,3.55,3.94)):c.mode==='ritual'?phase(t,3.82,4.1):0;
 const chair=c.mode==='ritual'&&!done?phase(t,1.05,2.2)*(1-phase(t,5.3,6.7)):0;
 const sign=c.mode==='blackout'&&!done&&t>3.1;
 const reveal=c.mode==='cross'&&visible?phase(t,2.3,2.95)*(1-phase(t,6.78,7.25)):Number(visible);
 const travel=c.mode==='cross'?4*progress:0;
 const gait=c.mode==='cross'?phase(t,3.13,3.48)*(1-phase(t,6.45,6.85)):0;
 return {done,visible,position,mode:c.mode,progress,turn,impulse,chair,sign,lamp,torch,reveal,travel,gait};
}
