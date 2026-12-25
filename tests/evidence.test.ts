import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/story.ts';
import {evidenceArt,evidenceReading} from '../src/evidence-art.ts';
import {evidenceView} from '../src/evidence-view.ts';
const luminance=(hex:string)=>{const l=[1,3,5].map(o=>Number.parseInt(hex.slice(o,o+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return l[0]*.2126+l[1]*.7152+l[2]*.0722;};
test('all 24 pieces retain their exact transcription and readable paper/ink palette',()=>{
 for(const [room,c] of chapters.entries())for(const [id,clue] of c.clues.entries()){
  const {body,observation}=evidenceReading(clue.content),a=evidenceArt(clue.name),markup=evidenceView(clue,room,id,c.place,c.time);
  assert.equal([body,observation].filter(Boolean).join(' '),clue.content);
  const hi=luminance(a.paper),lo=luminance(a.ink);assert.ok((Math.max(hi,lo)+.05)/(Math.min(hi,lo)+.05)>=7,clue.name);
  assert.match(markup,/class="evidence-copy"/);assert.ok(markup.includes(c.place)&&markup.includes(c.time));assert.ok(markup.includes('Giờ ghi nhận'));
 }
});
test('a contemporary explanation is not attributed to the family ledger',()=>{
 const c=chapters[1].clues[0],r=evidenceReading(c.content);assert.ok(r.body.endsWith('.”'));assert.match(r.observation,/hư cấu/);assert.ok(!r.body.includes('hư cấu'));
 assert.equal(evidenceArt('Nhật ký bên giường').kind,'letter');assert.equal(evidenceArt('Bản nháp chữ ký').kind,'note');assert.equal(evidenceArt('Phiếu giao hàng').kind,'official');
});
