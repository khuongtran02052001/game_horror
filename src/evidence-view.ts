import {evidenceArt,evidenceCatalogue,evidenceReading} from './evidence-art.ts';
import type {Clue} from './story.ts';
const escape=(s:string)=>s.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));
/** Printed transcription and the player's contextual notes use distinct
 * surfaces, so narrative asides never appear as forged historical text. */
export function evidenceView(clue:Clue,room:number,id:number,place:string,time:string){
 const a=evidenceArt(clue.name),r=evidenceReading(clue.content),n=evidenceCatalogue(room,id);
 return `<div class="evidence-bench"><div class="catalogue-strip"><span>SỔ KHẢO SÁT</span><span>${n}</span></div>
 <div class="evidence-stage"><article id="evidencePaper" class="document evidence-leaf" lang="vi" data-doc-kind="${a.kind}" style="--leaf:${a.paper};--lettering:${a.ink}">
 <header><span>${escape(a.by)}</span><strong>${escape(clue.name)}</strong><i class="print-rule" aria-hidden="true"></i></header>
 <p class="evidence-copy">${escape(r.body)}</p>${a.date?`<small class="evidence-date">${escape(a.date)}</small>`:''}</article></div>
 <div class="field-record"><span>Địa điểm &nbsp;·&nbsp; ${escape(place)}</span><span>Giờ ghi nhận &nbsp;·&nbsp; ${escape(time)}</span></div></div>
 ${r.observation?`<aside class="field-note"><small>Ghi chú khi xem</small><p>${escape(r.observation)}</p></aside>`:''}`;
}
