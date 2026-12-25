import {CompatibleScene as HorrorScene} from './scene-compatible.ts';
import {films} from './films.ts';
import {Atmosphere} from './audio.ts';
import {load} from './state.ts';
import {EncounterPlayback} from './encounter-playback.ts';
const q=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const sound=new Atmosphere(),prefs=load(),soundBox=q<HTMLInputElement>('previewAudio');soundBox.checked=prefs.audio;sound.setVolume(prefs.audioVolume);soundBox.onchange=()=>{void sound.toggle(soundBox.checked);};
const names=['Hiên nhà','Gian khách','Phòng Mai','Phòng hồ sơ','Sân giếng','Gian thờ','Cận mặt trong cutscene'];
const descriptions=['Khuôn mặt Mai vụt gần sau cánh cửa. Cửa khép lại; qua khe sáng ngoài hiên, bóng người sống lướt ngang rồi khuất.','Bên rèm cửa, một người đã đứng đó. Cô chỉ ngoái lại rồi rời đi; đèn không hề tắt.','Trong phòng Mai, một bóng áo quay phắt lại, bước sấn tới rồi biến mất trước khi ánh sáng kịp hồi.','Mai hiện thoáng cạnh dấu HỦY trên vách trước khi điện lịm xuống. Đèn lên, dấu vẫn còn.','Bên bờ giếng, một dáng người lùi vào màn mưa. Ánh sáng vẫn như cũ.','Bóng cô dâu rời gian thờ. Hai chiếc ghế trống lần lượt xê dịch sau khi cô đã khuất.','Cận cảnh: giữ nhịp im lặng, đầu xoay và dồn tới ống kính.'];
let scene:HorrorScene;let token=0,loaded=false;const buttons=q('buttons');const options:HTMLButtonElement[]=[];
const canPlay=()=>prefs.scares&&!prefs.reduceMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const fragment=new EncounterPlayback(q('view'),()=>loaded&&canPlay());
function status(text:string){q('status').textContent=text;}
function unlock(){options.forEach(b=>b.disabled=!loaded);}
function stop(){token++;fragment.pause();void sound.toggle(false);if(!loaded)return;scene.previewStage(0);status('Sẵn sàng · chọn một cảnh để phát.');}
async function play(n:number){
 if(!loaded)return;
 if(!canPlay()){stop();status('Trình xem tôn trọng cài đặt jumpscare và giảm chuyển động.');return;}
 const id=++token;fragment.pause();sound.setRoom(n===6?2:n);void sound.toggle(soundBox.checked);
 q('title').textContent=names[n];q('desc').textContent=descriptions[n];q('state').textContent='ĐANG PHÁT';
 scene.previewStage(n===6?2:n);
 status('Chuẩn bị cảnh…');
 if(n===6){
  const shot=films.flatMap(f=>f.shots).find(s=>s.scare);
  if(!shot){status('Không có shot jumpscare.');return;}
  scene.beginFilm();
  const prev={...shot,mai:undefined,scare:false};
  scene.filmShot(prev,0,false);
  await new Promise(r=>setTimeout(r,1200));if(id!==token)return;
  status('Cảnh cận mặt · đang phát');
  const start=performance.now();let hit=false;
  await new Promise<void>(resolve=>{function frame(now:number){if(id!==token){resolve();return;}const p=Math.min(1,(now-start)/(shot!.seconds*1000));if(matchMedia('(prefers-reduced-motion: reduce)').matches){stop();resolve();return;}scene.filmShot(shot!,p,false);if(!hit&&p>=.48){hit=true;sound.sting(2);}if(p<1)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});
  if(id!==token)return;scene.endFilm();scene.previewStage(2);
 }else{
  await new Promise(r=>setTimeout(r,850));if(id!==token)return;
  status('Sự kiện gameplay · đang phát');
  let seen=false;
  if(n===0){
   await Promise.race([new Promise<void>(resolve=>fragment.play({room:0,onPresented:()=>{seen=true;},onCancelled:resolve,onFinished:resolve})),new Promise<void>(resolve=>setTimeout(resolve,3500))]);
   if(id!==token||!canPlay())return;
  }
  scene.previewTrigger(n,seen);
  await new Promise<void>(resolve=>{function frame(){if(id!==token||!scene.previewIsPlaying())resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
  if(id!==token)return;
 }
 q('state').textContent='ĐÃ PHÁT';status('Xong · bấm lại để xem lại hoặc chọn cảnh khác.');
}
names.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.disabled=true;b.innerHTML='<small>'+String(i+1).padStart(2,'0')+' · '+(i===6?'CUTSCENE':'GAMEPLAY')+'</small><strong>'+name+'</strong>';b.onclick=()=>void play(i);buttons.append(b);options.push(b);});
q<HTMLButtonElement>('stop').onclick=()=>{stop();q('state').textContent='ĐÃ DỪNG';q('title').textContent='Xem trước jumpscare';q('desc').textContent='Chọn cảnh trong danh sách.';};
async function init(){try{scene=new HorrorScene(q('view'),()=>{},()=>{},()=>{});scene.setQuality(0);scene.setStatsSink(v=>q('previewStats').textContent=v);q<HTMLSelectElement>('quality').onchange=e=>scene.setQuality(Number((e.target as HTMLSelectElement).value));scene.setReducedMotion(false);await scene.init((done,total)=>status('Đang tải tài nguyên 3D '+done+'/'+total));scene.previewStage(0);scene.verifyFrame();loaded=true;unlock();q<HTMLButtonElement>('stop').disabled=false;status('Sẵn sàng · chọn một cảnh để phát.');}catch(e){status('Không tải được cảnh 3D: '+String(e));}}
void init();
