export class Atmosphere {
 private ctx:AudioContext|null=null; private base:OscillatorNode|null=null; private bus:GainNode|null=null;
 async start(){if(!this.ctx){this.ctx=new AudioContext();this.bus=this.ctx.createGain();this.bus.gain.value=.035;this.bus.connect(this.ctx.destination);this.base=this.ctx.createOscillator();this.base.type='sine';this.base.frequency.value=54;this.base.connect(this.bus);this.base.start();}await this.ctx.resume();}
 stop(){if(this.ctx&&this.bus){this.bus.gain.setTargetAtTime(.0001,this.ctx.currentTime,.25);void this.ctx.suspend();}}
 async toggle(on:boolean){if(on){await this.start();if(this.ctx&&this.bus)this.bus.gain.setTargetAtTime(.035,this.ctx.currentTime,.2);}else this.stop();}
 sting(){if(!this.ctx||this.ctx.state!=='running')return;const t=this.ctx.currentTime;const o=this.ctx.createOscillator();const g=this.ctx.createGain();const f=this.ctx.createBiquadFilter();o.type='triangle';o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(42,t+.43);f.type='lowpass';f.frequency.value=650;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.15,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+.65);o.connect(f).connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+.7);}
}
