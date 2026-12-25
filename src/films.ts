import type {Era} from './history-stage.ts';
import type {Acting} from './history-actors.ts';
export type Vec=[number,number,number];
export type Shot={seconds:number;from:Vec;to:Vec;look:Vec;subtitle:string;caption?:string;proof?:string;proofText?:string;scare?:boolean;dawn?:number;chairs?:number;era?:Era;fov?:number;actors?:Acting[];depart?:boolean;showKey?:boolean;mai?:{from:Vec;to:Vec;yaw?:number;fade?:boolean};};
export type Film={id:string;title:string;chapter:number;shots:Shot[]};
const shot=(seconds:number,from:Vec,to:Vec,look:Vec,subtitle:string,extra:Partial<Shot>={}):Shot=>({seconds,from,to,look,subtitle,...extra});
export const films:Film[]=[
{id:'prologue',title:'Thư ngoại để lại',chapter:-1,shots:[
shot(6,[6.2,1.85,-.3],[6.72,1.65,-.62],[7.24,1.08,-1.57],'Ngày ngoại mất, tôi nhận được một phong thư. Bên trong không phải di ảnh, mà là một địa chỉ.',{caption:'Hồi ức · Ngoại Lan để lại thư',era:'memory',fov:40,actors:[{id:'lan_elder',from:[7.08,0,-.76],yaw:Math.PI,pose:'sign'}]}),
shot(7,[7.0,1.68,-.4],[7.20,1.48,-.57],[7.24,1.04,-1.57],'“Hãy trở về nhà cũ trong đêm giỗ chị Mai. Đừng ký tên vào bất kỳ tờ giấy nào.”',{era:'memory',fov:48,proof:'Thư của ngoại Lan',proofText:'“Hãy trở về nhà cũ trong đêm giỗ chị Mai. Đừng ký tên vào bất kỳ tờ giấy nào.”',actors:[{id:'lan_elder',from:[7.08,0,-.76],yaw:Math.PI,pose:'sign'}]}),
shot(5,[-2.21,1.65,7.22],[-1.75,1.59,6.25],[0,1.5,3.6],'Tôi tưởng căn nhà đã bỏ hoang. Nhưng phía sau cánh cửa, một chiếc đèn vẫn cháy.',{caption:'Hiện tại · Căn nhà họ Trần',fov:65})]},
{id:'chapter-0',title:'Lá thư chưa gửi',chapter:0,shots:[
shot(5,[-2.9,1.62,5.36],[-2.93,1.31,4.99],[-3.05,1.13,4.41],'Lan đã cất chìa khóa để một ngày có người đến tìm hiểu sự thật.',{caption:'Vật chứng 01 · Tủ khóa',showKey:true,fov:40}),
shot(6,[-.28,1.7,5.54],[-.44,1.55,5.18],[-1.46,1.52,3.66],'Trên thiệp có tên Mai và Khải, nhưng người cháu chưa từng nghe ngoại nhắc đến một đám cưới nào.',{fov:54,proof:'Thiệp lễ: 18 tháng Chạp 1968',proofText:'Mời người chứng lễ. Cô dâu: Mai. Chú rể: Khải. Nhà số 7.'}),
shot(5,[1.41,1.61,5.8],[.75,1.57,5.1],[0,1.4,1.8],'“Trong sổ lễ có điều không đúng.” Trong thoáng chốc, gian khách như sáng đèn trở lại.',{era:'memory',fov:75})]},
{id:'chapter-1',title:'Chữ ký không phải của Mai',chapter:1,shots:[
shot(6,[1.1,1.61,1.9],[.55,1.45,.94],[-2.8,1.18,2.10],'Mâm lễ được bày đúng thứ tự. Nhưng cả hai ghế đều trống.',{caption:'Hồi tưởng · Đêm 18 tháng Chạp 1968',era:'memory',fov:54,actors:[{id:'phuc',from:[-2.60,0,2.25],yaw:-Math.PI/2,pose:'idle'}]}),
shot(6,[-1.45,1.65,1.57],[-1.72,1.48,1.9],[-2.94,1.03,2.3],'Hai nhà đã thỏa thuận. Gia đình Khải sẽ xóa khoản nợ nếu tên Mai được ghi vào sổ.',{era:'memory',fov:40,actors:[{id:'phuc',from:[-2.46,0,2.2],yaw:-Math.PI/2,pose:'sign'}]}),
shot(6,[-2.15,1.62,1.5],[-2.40,1.40,1.67],[-3.24,1.02,2.29],'“Tôi ký thay để kịp giờ. Nhà bên đã đưa tiền.” Không phải Mai ký.',{era:'memory',fov:32,proof:'Sổ lễ · Lời ghi của Phúc',proofText:'“Tôi ký thay để kịp giờ, nhà bên đã đưa tiền.” — P.',actors:[{id:'phuc',from:[-2.48,0,2.2],yaw:-Math.PI/2,pose:'sign'}]}),
shot(4,[0,1.62,1.7],[-.22,1.56,.8],[-3.2,1.35,.2],'Mực trên sổ đã khô. Người viết lặng lẽ rời gian khách.',{era:'memory',fov:54,actors:[{id:'phuc',from:[-2.60,0,1.68],to:[-3.90,0,.35],yaw:-Math.PI/2,pose:'walk'}]})]},
{id:'chapter-2',title:'Chuyến đò không đến',chapter:2,shots:[
shot(6,[-5.65,1.61,1.8],[-6.02,1.47,1.45],[-7.4,1.00,.97],'Mai đã gói hành lý. Cô muốn tới thị trấn làm thợ may, tự kiếm sống.',{caption:'Hồi tưởng · Chiều 17 tháng Chạp',era:'memory',fov:54,actors:[{id:'mai_living',from:[-7.45,0,.92],yaw:Math.PI/2,pose:'reach'}]}),
shot(6,[-6.03,1.66,1.79],[-6.16,1.52,1.49],[-6.98,1.20,.82],'Lan trao tấm vé đò ngày 17. Hai chị em hẹn gặp ở bến.',{era:'memory',fov:45,actors:[{id:'mai_living',from:[-7.35,0,.95],yaw:Math.PI/2,pose:'handOver'},{id:'lan',from:[-6.38,0,.5],to:[-6.64,0,.78],yaw:-Math.PI/2,pose:'handOver'}]}),
shot(6,[-5.95,1.65,-.55],[-6.24,1.57,-.68],[-7.39,1.36,-2.18],'Lần cuối, Mai nhìn vào gương. Cô sẽ không làm lễ do người khác sắp đặt.',{era:'memory',fov:54,actors:[{id:'mai_living',from:[-7.36,0,-1.20],yaw:Math.PI,pose:'turn'}]}),
shot(5,[-6.53,1.57,-.89],[-6.67,1.36,-1.20],[-7.40,1.08,-2.06],'Nhưng chiếc vé vẫn ở lại. Mai không lên chuyến đò ấy.',{fov:40,proof:'Vé đò · Người đi: Mai · 17 tháng Chạp',proofText:'Bến Bà Dừa · Chuyến số 2 · Vé còn nguyên cuống.'}),
shot(2.35,[-6.24,1.57,-.68],[-6.15,1.57,-.62],[-7.0,1.44,-1.13],'...', {scare:true,fov:61,mai:{from:[-7.72,0,-1.26],to:[-6.57,0,-.88]}})]},
{id:'chapter-3',title:'Một lễ cưới sau hai cái chết',chapter:3,shots:[
shot(7,[95.6,1.72,3.15],[96.1,1.64,3.0],[101.25,.42,.62],'Lan đứng đợi chị ở bến. Đèn dầu còn sáng, thuyền đã sẵn sàng.',{caption:'Hồi tưởng · Bến Bà Dừa, đêm 17 tháng Chạp 1968',era:'ferry1968',fov:65,actors:[{id:'lan',from:[97.50,.045,-.12],yaw:Math.PI/2,pose:'wait'}]}),
shot(6,[97.48,1.61,2.0],[98.02,1.57,1.8],[103.10,.65,1.9],'Chuyến đò rời bến trong sương. Lan đợi tới khi bóng thuyền khuất hẳn, Mai vẫn không đến.',{era:'ferry1968',fov:54,depart:true,actors:[{id:'lan',from:[97.50,.045,-.12],yaw:Math.PI/2,pose:'wait'}]}),
shot(5,[95.6,1.72,3.15],[96.1,1.64,3.0],[101.25,.42,.62],'Nhiều năm sau, bến cũ chỉ còn những tấm ván gãy. Không ai biết chính xác chuyện gì xảy ra đêm ấy.',{caption:'Hiện tại · Bến đò bỏ hoang',era:'ferryPresent',fov:65}),
shot(6,[6,1.65,.5],[6.4,1.56,.15],[7.6,1.15,-1.65],'Mai qua đời đêm 17. Ngày hôm sau, lễ vẫn diễn ra.',{caption:'Hồ sơ · 17–18 tháng Chạp',fov:40,proof:'Giấy báo tử của Mai',proofText:'Ngày mất: 17 tháng Chạp 1968. Nguyên nhân chưa xác định.'}),
shot(6,[7,1.65,-.2],[7.32,1.38,-.48],[7.24,1.05,-1.57],'Phúc thừa nhận ghi tên hai người đã mất để đổi lấy việc xóa nợ. Lan giấu trang chữ ký thật ở sân giếng.',{fov:40,proof:'Biên nhận xóa nợ · Lời thú nhận của Phúc',proofText:'18 tháng Chạp: ghi tên Mai vào sổ phối hôn để xóa nợ. Người xác nhận: Phúc.'})]},
{id:'chapter-4',title:'Tên của chính mình',chapter:4,shots:[
shot(6,[1.60,1.63,-12.0],[1.83,1.44,-11.75],[2.88,.97,-10.38],'Lan không giấu một lá bùa. Bà giấu lời từ chối mà chị đã tự tay viết.',{caption:'Hồi tưởng · Lan cất tráp sau lễ',era:'memory',fov:54,actors:[{id:'lan',from:[2.56,0,-11.15],yaw:.45,pose:'hide'}]}),
shot(6,[3.40,1.60,-11.43],[3.26,1.42,-11.05],[2.88,.97,-10.38],'“Tôi, Trần Thị Mai, không đồng ý việc phối hôn. Tôi muốn rời nhà.”',{fov:40,proof:'Trang sổ thật · 16 tháng Chạp',proofText:'“Tôi, Trần Thị Mai, không đồng ý việc phối hôn. Tôi muốn rời nhà.”'}),
shot(6,[1.0,1.62,-11.25],[.54,1.6,-10.45],[0,1.44,-9.5],'Tiếng chuông cuối lại vang. Lần này, tôi có trong tay lời của chính Mai.',{fov:75})]},
{id:'chapter-5',title:'Người chứng lễ',chapter:5,shots:[
shot(6,[0,1.65,-8.5],[0,1.54,-7.3],[0,1.23,-4.36],'Hai tên trên cùng trang sổ, một chữ ký giả, và một ô còn trống.',{caption:'00:00 · Đối chất',fov:54}),
shot(8,[.62,1.62,-6.48],[.4,1.54,-5.86],[0,1.12,-4.36],'Người chứng mới có thể xác nhận sự thật hoặc lặp lại điều Phúc từng làm.',{fov:40,proof:'Sổ giả và trang bản gốc',proofText:'Sổ lễ ngày 18: chữ ký giả. Trang thật ngày 16: lời từ chối của Mai.'}),
shot(7,[0,1.61,-7.7],[0,1.61,-7.27],[.92,1.36,-5.04],'“Đừng ký thay tôi. Hãy để tôi tự chọn.”',{fov:47,mai:{from:[.9,0,-5.05],to:[.83,0,-5.1]}})]}
];
export const epilogues:Record<'liberate'|'leave'|'accept',Film>={
 liberate:{id:'ending-liberate',title:'Bình minh không thiệp cưới',chapter:5,shots:[
 shot(7,[.2,1.6,-6.3],[.12,1.35,-5.6],[0,1.13,-4.36],'Tôi đặt trang thật bên vé đò. Không ký tên Mai lần nữa.',{proof:'Lời từ chối của Mai · Được xác nhận',proofText:'Trang thật và vé đò được đặt cạnh nhau. Ô người chứng giả không được ký.'}),
 shot(7,[0,1.61,-7.3],[-.35,1.58,-7.6],[-1.1,1.4,-5.75],'Mai nhìn về phía sân. Cô không còn cần ai gọi mình bằng tên của người khác.',{mai:{from:[-.7,0,-5.4],to:[-.95,0,-8.05],yaw:Math.PI,fade:true},dawn:.65,fov:53}),
 shot(8,[1.9,1.55,-11.5],[1.3,1.57,-12.1],[-1.5,.8,-12.34],'Khi trời sáng, tôi mang hồ sơ của ngoại về. Lần đầu, câu chuyện của Mai được kể bằng chính lời cô.',{caption:'Bình minh',dawn:1})]},
 leave:{id:'ending-leave',title:'Tấm thiệp gửi lại',chapter:5,shots:[
 shot(6,[.3,1.65,-6.7],[.3,1.6,-7.5],[0,1.15,-4.36],'Tôi cất hồ sơ nhưng để trang sổ giả nằm nguyên trên bàn.'),
 shot(7,[-1.1,1.65,5.1],[-1.6,1.62,6.8],[0,1.46,3.5],'Cửa đóng lại sau lưng. Tôi tưởng chuyện đã kết thúc.'),
 shot(7,[-.15,1.52,5.2],[-.35,1.42,4.68],[-1.46,1.52,3.66],'Sáng hôm sau, một thiệp đỏ xuất hiện trước cửa nhà. Lần này, tên người chứng là tôi.',{proof:'Thiệp mời · Người chứng mới',proofText:'Ô dành cho người chứng không còn trống. Tên người nhận: bạn.',caption:'Sáng hôm sau',dawn:.65})]},
 accept:{id:'ending-accept',title:'Người ngồi ghế trống',chapter:5,shots:[
 shot(7,[.15,1.57,-6.2],[.05,1.31,-5.67],[0,1.12,-4.36],'Tôi ký vào ô người chứng. Cái tên Mai lại bị giữ lại.',{proof:'Sổ giả · Người chứng mới',proofText:'Chữ ký người chứng mới đã được điền. Đêm 23:11 bắt đầu lại.'}),
 shot(6,[0,1.65,-7.6],[0,1.58,-6.9],[1.85,.98,-6.32],'Chiếc ghế trống dịch nhẹ như có ai kéo nó về phía tôi.',{chairs:.45,fov:48}),
 shot(6,[-2.21,1.65,7.22],[-1.95,1.58,6.72],[0,1.55,3.5],'23:11. Mưa vẫn dội trên mái. Một người chứng khác đang đến.',{caption:'23:11 · Đêm lặp lại'})]}
};
export const filmDuration=(film:Film)=>film.shots.reduce((t,s)=>t+s.seconds,0);
export function filmPosition(film:Film,seconds:number){let elapsed=Math.max(0,seconds);for(let i=0;i<film.shots.length;i++){const s=film.shots[i];if(elapsed<s.seconds)return{index:i,shot:s,progress:elapsed/s.seconds};elapsed-=s.seconds;}const index=film.shots.length-1;return{index,shot:film.shots[index],progress:1};}

export const filmForPreferences=(film:Film,scares:boolean,reduced:boolean):Film=>scares&&!reduced?film:{...film,shots:film.shots.filter(s=>!s.scare)};
