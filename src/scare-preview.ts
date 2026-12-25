import {CompatibleScene as HorrorScene} from './scene-compatible.ts';
import {films} from './films.ts';
const q=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const names=['Hiên nhà','Gian khách','Phòng Mai','Phòng hồ sơ','Sân giếng','Gian thờ','Cận mặt trong cutscene'];
const descriptions=['Qua khe sáng ngoài hiên, Mai bước ngang, quay nhìn một thoáng rồi khuất khỏi tầm mắt.','Bên rèm cửa, một người đã đứng đó. Cô chỉ ngoái lại rồi rời đi; đèn không hề tắt.','Trong phòng Mai, một bóng áo quay phắt lại, bước sấn tới rồi biến mất trước khi ánh sáng kịp hồi.','Dấu HỦY xuất hiện trên vách trước khi điện lịm xuống. Đèn lên, dấu vẫn còn.','Bên bờ giếng, một dáng người lùi vào màn mưa. Ánh sáng vẫn như cũ.','Bóng cô dâu rời gian thờ. Hai chiếc ghế trống lần lượt xê dịch sau khi cô đã khuất.','Cận cảnh: giữ nhịp im lặng, đầu xoay và dồn tới ống kính.'];
let scene:HorrorScene;let token=0,loaded=false;const buttons=q('buttons');const options:HTMLButtonElement[]=[];
function status(text:string){q('status').textContent=text;}
function unlock(){options.forEach(b=>b.disabled=!loaded);}
function stop(){token++;if(!loaded)return;scene.previewStage(0);status('Sẵn sàng · chọn một cảnh để phát.');}
async function play(n:number){
 if(!loaded)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){stop();status('Đã tắt phát cảnh vì hệ thống đang dùng chế độ giảm chuyển động.');return;}
 const id=++token;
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
  const start=performance.now();
  await new Promise<void>(resolve=>{function frame(now:number){if(id!==token){resolve();return;}const p=Math.min(1,(now-start)/(shot!.seconds*1000));if(matchMedia('(prefers-reduced-motion: reduce)').matches){stop();resolve();return;}scene.filmShot(shot!,p,false);if(p<1)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});
  if(id!==token)return;scene.endFilm();scene.previewStage(2);
 }else{
  await new Promise(r=>setTimeout(r,850));if(id!==token)return;
  status('Sự kiện gameplay · đang phát');scene.previewTrigger(n);
  await new Promise<void>(resolve=>{function frame(){if(id!==token||!scene.previewIsPlaying())resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
  if(id!==token)return;
 }
 q('state').textContent='ĐÃ PHÁT';status('Xong · bấm lại để xem lại hoặc chọn cảnh khác.');
}
names.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.disabled=true;b.innerHTML='<small>'+String(i+1).padStart(2,'0')+' · '+(i===6?'CUTSCENE':'GAMEPLAY')+'</small><strong>'+name+'</strong>';b.onclick=()=>void play(i);buttons.append(b);options.push(b);});
q<HTMLButtonElement>('stop').onclick=()=>{stop();q('state').textContent='ĐÃ DỪNG';q('title').textContent='Xem trước jumpscare';q('desc').textContent='Chọn cảnh trong danh sách.';};
async function init(){try{scene=new HorrorScene(q('view'),()=>{},()=>{},()=>{});scene.setQuality(0);scene.setStatsSink(v=>q('previewStats').textContent=v);q<HTMLSelectElement>('quality').onchange=e=>scene.setQuality(Number((e.target as HTMLSelectElement).value));scene.setReducedMotion(false);await scene.init((done,total)=>status('Đang tải tài nguyên 3D '+done+'/'+total));scene.previewStage(0);scene.verifyFrame();loaded=true;unlock();q<HTMLButtonElement>('stop').disabled=false;status('Sẵn sàng · chọn một cảnh để phát.');}catch(e){status('Không tải được cảnh 3D: '+String(e));}}
void init();
