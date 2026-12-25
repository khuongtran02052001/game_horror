/** Physical formats and print colours. Metadata describes the object, not
 * an inferred author: a ledger or diary title alone does not prove who signed it. */
export type EvidenceArt={kind:'letter'|'ticket'|'official'|'ledger'|'invitation'|'note'|'photo';w:number;h:number;paper:string;ink:string;by:string;date?:string};
export function evidenceArt(name:string):EvidenceArt{
 const t=name.toLocaleLowerCase('vi');
 if(/thiệp đỏ/.test(t))return {kind:'invitation',w:.14,h:.20,paper:'#692824',ink:'#f4d5a1',by:'Thiệp mời chứng lễ',date:'18 tháng Chạp, 1968'};
 if(/vé đò/.test(t))return {kind:'ticket',w:.18,h:.11,paper:'#c9bc96',ink:'#302b23',by:'Bến Bà Dừa'};
 if(/chứng tử|biên nhận|biên bản|phiếu giao/.test(t))return {kind:'official',w:.21,h:.29,paper:'#ccbb99',ink:'#322b25',by:'Giấy tờ gia đình'};
 if(/sổ lễ|sổ lệ|sổ nguyên bản|sổ thật/.test(t))return {kind:'ledger',w:.24,h:.32,paper:'#cbb489',ink:'#34271f',by:'Sổ nhà họ Trần'};
 if(/ảnh/.test(t))return {kind:'photo',w:.13,h:.18,paper:'#c0ad8c',ink:'#231e19',by:'Mặt sau tấm ảnh'};
 if(/thư|nhật ký|lời|ghi chú|giấy của dì tư/.test(t))return {kind:'letter',w:.15,h:.21,paper:'#ceb990',ink:'#262c27',by:/nhật ký/.test(t)?'Trang nhật ký':/thư/.test(t)?'Thư nhà':'Bút tích'};
 return {kind:'note',w:.15,h:.21,paper:'#c7af86',ink:'#292119',by:'Dấu vết để lại'};
}
/** Narrator commentary after a direct quotation belongs in the notebook, not
 * inside the quotation printed on a family document. Preserve every word. */
export function evidenceReading(content:string){
 const q=content.match(/^(“[^”]+”)(?:\s+([\s\S]+))?$/u);
 return q?{body:q[1],observation:q[2]||'',quoted:true}:{body:content,observation:'',quoted:false};
}
export function evidenceCatalogue(room:number,id:number){
 return String(room+1).padStart(2,'0')+' / '+String(id+1).padStart(2,'0');
}
