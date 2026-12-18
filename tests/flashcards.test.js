import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, MINUTE, newCollection, makeDeck, makeCard, cardVariants, clozeText, deckTree, descendants, queueFor, reviewCard, undoReview, schedule, summary, parseDelimited, safeMediaURL, validateCollection, forecast, tomorrow } from '../js/core/flashcards.js';

const now=Date.UTC(2026,11,18,17);
function fixture(){const s=newCollection(),a=makeDeck('Health',null,{newLimit:1,reviewLimit:1}),d=makeDeck('Anatomy',a.id,{newLimit:2,reviewLimit:2});s.decks.push(a,d);return {s,a,d};}
test('nested branches, independent variants, and cloze hints',()=>{
 const {s,a,d}=fixture();assert.deepEqual(deckTree(s.decks).map(x=>x.depth),[0,1]);assert.deepEqual([...descendants(s.decks,a.id)],[a.id,d.id]);
 const cards=cardVariants({deckId:d.id,type:'cloze',front:'{{c1::Heart::organ}} has {{c2::four}} chambers',back:''},now);
 assert.equal(cards.length,2);assert.notEqual(cards[0].id,cards[1].id);assert.equal(cards[0].groupId,cards[1].groupId);
 assert.equal(clozeText(cards[0].front,1),'[organ] has four chambers');assert.equal(clozeText(cards[0].front,1,true),'Heart has four chambers');
 const reverse=cardVariants({deckId:d.id,type:'reverse',front:'A',back:'B'},now);assert.equal(reverse.length,2);assert.equal(reverse[1].reverse,true);
 const masks=cardVariants({deckId:d.id,type:'occlusion',front:'Label',back:'',media:[{kind:'image',side:'front',id:'blob'}],masks:[{x:0,y:0,w:.3,h:.3},{x:.5,y:.5,w:.3,h:.3}]},now);assert.deepEqual(masks.map(c=>c.maskIndex),[0,1]);
});
test('adaptive review steps graduate, lapse and relearn',()=>{
 const c=makeCard({front:'Q',back:'A',deckId:'deck'},now);
 assert.equal(schedule(c,'again',now).due,now+MINUTE);assert.equal(schedule(c,'hard',now).due,now+6*MINUTE);
 const first=schedule(c,'good',now);assert.equal(first.stage,'learning');assert.equal(first.due,now+10*MINUTE);
 const next=schedule(first,'good',first.due);assert.equal(next.stage,'review');assert.equal(next.interval,1);
 assert.equal(schedule(next,'easy',next.due).interval>schedule(next,'good',next.due).interval,true);
 const lapse=schedule(next,'again',next.due);assert.equal(lapse.stage,'relearning');assert.equal(lapse.lapses,1);assert.equal(lapse.due,next.due+MINUTE);
 assert.equal(schedule(c,'easy',now,{easyDays:6}).due,now+6*DAY);
});
test('deck caps, buried and suspended cards, due-only ordering, cram',()=>{
 const {s,a,d}=fixture();for(let i=0;i<4;i++)s.cards.push(makeCard({deckId:d.id,front:'Q'+i,back:'A'},now));
 s.cards.push(makeCard({deckId:a.id,front:'B',back:'B'},now));
 const suspended=makeCard({deckId:a.id,suspended:true},now),buried=makeCard({deckId:a.id,buriedUntil:tomorrow(now)},now);
 s.cards.push(suspended,buried);
 assert.equal(queueFor(s,a.id,now).length,3);assert.equal(queueFor(s,d.id,now,'cram').length,4);
 reviewCard(s,s.cards[0].id,'good',now);assert.equal(queueFor(s,d.id,now).length,1);assert.equal(queueFor(s,d.id,now+10*MINUTE).length,2);
 assert.equal(summary(s,a.id,now).reviewed,1);
});
test('review transactions preserve exact prior schedule on undo',()=>{
 const {s,d}=fixture();const c=makeCard({deckId:d.id,front:'Q',back:'A'},now);s.cards.push(c);
 const log=reviewCard(s,c.id,'easy',now);assert.equal(s.cards[0].stage,'review');assert.equal(s.history.length,1);
 assert.equal(undoReview(s,log.id),true);assert.deepEqual(s.cards[0],c);assert.equal(s.history.length,0);
});
test('safe import parsing and validation prevent unsupported URLs and orphan decks',()=>{
 assert.deepEqual(parseDelimited('Front,Back,Tags\n"Q, x","line\nline","a b"'),[['Front','Back','Tags'],['Q, x','line\nline','a b']]);
 assert.deepEqual(parseDelimited('a\tb\nq\ta'),[['a','b'],['q','a']]);
 assert.throws(()=>parseDelimited('"bad'));assert.equal(safeMediaURL('javascript:alert(1)'),'');assert.equal(safeMediaURL('https://example.com/a'),'https://example.com/a');
 const {s,a,d}=fixture();s.cards.push(makeCard({deckId:d.id,front:'Q',back:'A'},now));assert.deepEqual(validateCollection(s),s);
 a.parentId=d.id;assert.throws(()=>validateCollection(s),/hierarchy/);
});
test('forecast shows scheduled reviews, not new cards',()=>{
 const {s,d}=fixture();const c=makeCard({deckId:d.id},now);s.cards.push(c);reviewCard(s,c.id,'easy',now);
 assert.equal(forecast(s,d.id,now,7).reduce((n,x)=>n+x.count,0),1);
});
