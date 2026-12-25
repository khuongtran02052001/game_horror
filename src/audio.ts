/** Local, original Foley; no external requests or soundtrack dependency. */
const sounds = ['courtyard','timber-room','shutter','ceramic','chair','paper','step'] as const;
type Sound = typeof sounds[number];
const exterior = (room:number) => room===0 || room===4;
const reveals:Sound[] = ['shutter','chair','ceramic','shutter','ceramic','chair'];
const pitches = [.95,.89,1.03,.78,.81,.74];

export class Atmosphere {
 private ctx:AudioContext|null=null;
 private master:GainNode|null=null;
 private safetyBed:GainNode|null=null;
 private fallbackNoise:AudioBuffer|null=null;
 private buffers=new Map<Sound,AudioBuffer>();
 private beds=new Map<Sound,GainNode>();
 private bank:Promise<void>|null=null;
 private volume=.8; private on=false; private ducked=false; private room=0;
 private foot=0; private lastHit=-Infinity;
 private playing=new Set<AudioBufferSourceNode>();
 private listeners = new AbortController();

 constructor(){
  const opts={signal:this.listeners.signal};
  // Listeners never authorize sound. A press only resumes an already-enabled
  // context after the OS/browser audio device has suspended it.
  const recover=()=>{if(this.on&&this.ctx&&this.ctx.state!=='running'&&!document.hidden)void this.ctx.resume().catch(()=>{});};
  window.addEventListener('pointerdown',recover,opts);
  window.addEventListener('keydown',recover,opts);
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){if(this.ctx)void this.ctx.suspend().catch(()=>{});}
   else recover();
  },opts);
  window.addEventListener('mh:encounter-reveal',e=>this.sting((e as CustomEvent<{room:number}>).detail?.room),opts);
  window.addEventListener('mh:footstep',e=>this.step((e as CustomEvent<{room:number}>).detail?.room),opts);
 }

 /** Called directly from a click handler, before any fetch/await. */
 async toggle(on:boolean):Promise<boolean>{
  this.on=on;
  try {
   if(!on){
    this.endShots();
    if(this.ctx&&this.master){
     this.master.gain.cancelScheduledValues(this.ctx.currentTime);
     this.master.gain.value=0;
     await this.ctx.suspend();
    }
    return true;
   }
   if(!this.ctx){
    const c=new AudioContext({latencyHint:'interactive'});this.ctx=c;
    const master=c.createGain(), limiter=c.createDynamicsCompressor();
    limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=4;limiter.attack.value=.003;limiter.release.value=.15;
    master.gain.value=0;master.connect(limiter).connect(c.destination);this.master=master;
    // An immediately audible filtered rain bed also protects against a missing
    // or damaged optional PCM file. This graph is made once, not in the frame loop.
    const n=c.createBuffer(1,16000,16000), a=n.getChannelData(0);let seed=1941;
    for(let i=0;i<a.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;a[i]=seed/2147483648-1;}
    this.fallbackNoise=n;
    const loop=c.createBufferSource(),band=c.createBiquadFilter(),g=c.createGain();
    band.type='bandpass';band.frequency.value=1110;band.Q.value=.66;loop.buffer=n;loop.loop=true;
    g.gain.value=.12;loop.connect(band).connect(g).connect(master);loop.start();this.safetyBed=g;
   }
   // Keep the resume call in the gesture's stack, including when the PCM bank is cold.
   const resume=this.ctx.resume();
   if(!this.bank)this.bank=Promise.all(sounds.map(s=>this.load(s))).then(()=>{});
   await resume;
   this.mix(true);
   return this.ctx.state==='running'&&this.on;
  }catch(err){console.warn('MHAudio output unavailable:',err instanceof Error?err.message:'initialization');return false;}
 }
 private async load(name:Sound){
  const c=this.ctx;if(!c)return;
  try{
   const response=await fetch('/audio/'+name+'.wav');
   if(!response.ok)throw new Error('HTTP '+response.status);
   const buffer=await c.decodeAudioData(await response.arrayBuffer());
   this.buffers.set(name,buffer);
   if(name==='courtyard'||name==='timber-room'){
    const src=c.createBufferSource(),g=c.createGain();src.buffer=buffer;src.loop=true;
    g.gain.value=0;src.connect(g).connect(this.master!);src.start();this.beds.set(name,g);this.mix(false);
   }
  }catch(err){console.warn('MHAudio: using local synthesis fallback for',name,err instanceof Error?err.message:'decode');}
 }
 private mix(quick:boolean){
  const c=this.ctx;if(!c||!this.master)return;
  const t=c.currentTime,tau=quick?.023:.16;
  const set=(param:AudioParam,value:number,time:number)=>{param.cancelScheduledValues(t);param.setTargetAtTime(value,t,time);};
  set(this.master.gain,this.on&&!this.ducked?this.volume:0,.025);
  const chosen=exterior(this.room)?'courtyard':'timber-room';
  for(const [name,g] of this.beds)set(g.gain,name===chosen?1:0,tau);
  if(this.safetyBed)set(this.safetyBed.gain,this.beds.has(chosen)?0:.12,tau);
 }
 setVolume(v:number){this.volume=Number.isFinite(v)?Math.max(0,Math.min(1,v)):.8;this.mix(true);}
 setRoom(room:number){if(this.room!==room){this.room=room;this.mix(false);}}
 filmDucking(active:boolean){this.ducked=active;if(active)this.endShots();this.mix(true);}
 private endShots(){for(const src of this.playing){try{src.stop();}catch{}}this.playing.clear();}
 private emit(name:Sound,level:number,rate=1,pan=0){
  const c=this.ctx;if(!this.on||this.ducked||!c||c.state!=='running'||document.hidden||!this.master)return;
  const src=c.createBufferSource(),g=c.createGain(),panner=c.createStereoPanner(),buffer=this.buffers.get(name);
  const t=c.currentTime;src.buffer=buffer||this.fallbackNoise;
  if(!src.buffer)return;
  src.playbackRate.value=rate;g.gain.value=level;panner.pan.value=pan;
  const cleanup:AudioNode[]=[src,g,panner];src.connect(g);g.connect(panner);panner.connect(this.master);
  if(!buffer){
   // Local fallback is bounded in duration and routed through the *same* mute bus.
   const band=c.createBiquadFilter();band.type='lowpass';band.frequency.value=name==='paper'?2000:1200;
   src.disconnect();src.connect(band).connect(g);cleanup.push(band);
   g.gain.setValueAtTime(.002,t);g.gain.linearRampToValueAtTime(level*.8,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.24);
  }
  src.onended=()=>{this.playing.delete(src);for(const node of cleanup)node.disconnect();};this.playing.add(src);src.start(t);
  if(!buffer)src.stop(t+.25);
 }
 sting(room=this.room){
  const t=this.ctx?.currentTime??-Infinity;
  if(!this.on||this.ducked||this.ctx?.state!=='running'||t-this.lastHit<.22)return;
  this.lastHit=t;
  const i=Math.max(0,Math.min(5,Math.trunc(room)||0));
  this.emit(reveals[i],.83,pitches[i],i%2?.24:-.24);
 }
 rustle(){this.emit('paper',.65,1.03,-.12);}
 sample(){this.emit('shutter',.52,1.08,.05);}
 private step(room:number){
  this.foot^=1;this.emit('step',exterior(room)?.64:.70,this.foot?1:.92,this.foot?.13:-.13);
 }
}
