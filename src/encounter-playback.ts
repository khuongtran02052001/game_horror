import {EncounterDirector,revealEncounter,type FragmentRequest} from './scare-direction.ts';

// A first-person memory, not a canned warning: this is a short offline render
// of the same rig as the in-world actor. No extra WebGL context is created.
export class EncounterPlayback{
 private video=document.createElement('video');private backup:HTMLImageElement|null=null;
 private current:FragmentRequest|null=null;private shown=false;private timeout=0;
 private fallbackDirector=new EncounterDirector();private tick=0;private last=0;
 private host:HTMLElement;private allow:()=>boolean;
 constructor(host:HTMLElement,allow:()=>boolean){
  this.host=host;this.allow=allow;const v=this.video;
  v.className='memory-fragment';v.muted=true;v.playsInline=true;v.preload='none';v.tabIndex=-1;v.setAttribute('aria-hidden','true');
  v.src='/encounters/mai-door.webm';v.hidden=true;host.append(v);
  v.addEventListener('ended',()=>this.clear(true));v.addEventListener('error',()=>{if(this.current&&!this.shown)this.fallback(this.current);});
  window.addEventListener('mh:memory-fragment',e=>this.play((e as CustomEvent<FragmentRequest>).detail));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause();});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches)this.pause();});
 }
 private clear(finished=false){
  const request=this.current,shown=this.shown;this.current=null;this.shown=false;
  clearTimeout(this.timeout);this.video.hidden=true;this.video.style.opacity='0';
  this.video.pause();this.backup?.remove();this.backup=null;if(request&&!shown)request.onCancelled();else if(request&&finished&&this.allow()&&!document.hidden)request.onFinished?.();
 }
 private present(request:FragmentRequest){
  if(this.current!==request||this.shown)return;
  if(!this.allow()||document.hidden){this.clear();return;}
  this.shown=true;request.onPresented();revealEncounter(request.room);
  clearTimeout(this.timeout);this.timeout=window.setTimeout(()=>this.clear(true),1650);
 }
 private fallback(request:FragmentRequest){
  if(this.current!==request||this.backup||this.shown)return;
  this.video.hidden=true;this.video.pause();
  const img=document.createElement('img');this.backup=img;img.className='memory-fragment';img.alt='';img.hidden=true;
  img.onload=()=>{if(this.current!==request)return;if(!this.allow()||document.hidden){this.clear();return;}img.hidden=false;this.present(request);};
  img.onerror=()=>{if(this.current===request)this.clear();};this.host.append(img);img.src='/encounters/mai-door.webp';
 }
 play(request:FragmentRequest){
  this.clear();
  if(!this.allow()||document.hidden){request.onCancelled();return;}
  this.current=request;const v=this.video;v.currentTime=0;v.style.opacity='0';v.hidden=false;
  const first=()=>{if(this.current!==request||this.backup)return;
   if(!this.allow()||document.hidden){this.clear();return;}
   v.style.opacity='1';this.present(request);};
  if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(first);else v.addEventListener('loadeddata',first,{once:true});
  this.timeout=window.setTimeout(()=>{if(!this.shown)this.fallback(request);},900);
  void v.play().catch(()=>this.fallback(request));
 }
 // Assisted UI exploration has no WebGL scene loop. Count *only* unlocked
 // play time, not time spent in a clue, menu, film, or a background tab.
 resume(room:number,uiOnly:boolean){
  cancelAnimationFrame(this.tick);this.tick=0;this.last=0;
  if(!this.allow())return;
  if(this.video.preload!=='auto'){this.video.preload='auto';this.video.load();}
  if(!uiOnly)return;
  const step=(now:number)=>{
   this.tick=0;
   if(!this.allow()||document.hidden)return;
   this.fallbackDirector.explore(room,0,0,0);
   const dt=this.last?(now-this.last)/1000:0;this.last=now;
   const offer=this.fallbackDirector.advance(room,0,0,0,dt,0,()=>false);
   if(offer){this.play({room,onPresented:()=>this.fallbackDirector.present(room),onCancelled:()=>this.fallbackDirector.decline(room)});}
   this.tick=requestAnimationFrame(step);
  };this.tick=requestAnimationFrame(step);
 }
 clue(room:number){this.fallbackDirector.arm(room,0,0,0);}
 pause(){cancelAnimationFrame(this.tick);this.tick=0;this.last=0;this.clear();}
 reset(){this.pause();this.fallbackDirector.restart();}
}
