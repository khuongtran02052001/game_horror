export type RendererMode='compatible'|'optimized';
export type BootIssue={mode:RendererMode;message:string};
export type BootOutcome<T>={scene:T|null;mode:RendererMode|null;issues:BootIssue[]};
export const errorText=(error:unknown)=>error instanceof Error?error.message:String(error);
export async function bootRenderer<T extends {dispose():void}>(prefer:RendererMode,create:(mode:RendererMode)=>T,initialize:(scene:T,mode:RendererMode)=>Promise<void>,progress:(mode:RendererMode)=>void=()=>{}):Promise<BootOutcome<T>>{
 const issues:BootIssue[]=[];
 for(const mode of (prefer==='optimized'?['optimized','compatible']:['compatible']) as RendererMode[]){
  let candidate:T|null=null;
  try{progress(mode);candidate=create(mode);await initialize(candidate,mode);return {scene:candidate,mode,issues};}
  catch(e){issues.push({mode,message:errorText(e)});try{candidate?.dispose();}catch{}}
 }
 return {scene:null,mode:null,issues};
}
