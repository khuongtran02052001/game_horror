/** Visual references from Stitch v0.5; document contents remain the game's fictional canon. */
export type EvidenceArt={kind:'letter'|'ticket'|'official'|'ledger'|'invitation'|'note'|'photo';w:number;h:number;paper:string;ink:string;by:string;date?:string;};
export function evidenceArt(name:string):EvidenceArt{
 const t=name.toLowerCase();
 if(/thiệp/.test(t))return {kind:'invitation',w:.14,h:.20,paper:'#823c36',ink:'#e1bc7b',by:'Nhà họ Trần',date:'18 tháng Chạp 1968'};
 if(/vé đò/.test(t))return {kind:'ticket',w:.18,h:.11,paper:'#bcb391',ink:'#393c36',by:'Bến Bà Dừa',date:'17 tháng Chạp 1968'};
 if(/chứng tử|biên nhận|biên bản/.test(t))return {kind:'official',w:.21,h:.29,paper:'#c8bca1',ink:'#34372d',by:'Hồ sơ gia đình (hư cấu)'};
 if(/sổ lễ|sổ lệ|sổ nguyên bản|sổ thật|ký/.test(t))return {kind:'ledger',w:.24,h:.32,paper:'#c6af80',ink:'#3d302c',by:/thật|nguyên bản/.test(t)?'Trần Thị Mai':'Hồ sơ họ Trần'};
 if(/ảnh/.test(t))return {kind:'photo',w:.13,h:.18,paper:'#b7aa8f',ink:'#413829',by:'Gia đình họ Trần'};
 if(/thư|nhật ký|lời|ghi chú/.test(t))return {kind:'letter',w:.15,h:.21,paper:'#d0bc91',ink:'#303e42',by:/mai/.test(t)?'Mai':/lan|ngoại/.test(t)?'Lan':'Ghi chép'};
 return {kind:'note',w:.15,h:.21,paper:'#c8b18a',ink:'#41392e',by:'Ghi chép'};
}
