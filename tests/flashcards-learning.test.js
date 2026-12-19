import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, MINUTE, newCollection, makeDeck, makeCard, cardVariants, answer, schedule, reviewCard, validateCollection } from '../js/core/flashcards.js';
import { studyQueue, examPlan, buildExam, examAnswer, recordExam, knowledgeAnalytics, linkedCards } from '../js/core/flashcards-learning.js';
import { mediaKind, parseBackup } from '../js/services/flashcards.js';

const now=Date.UTC(2026,11,18,12);
function fixture(){
 const s=newCollection(),parent=makeDeck('Health'),deck=makeDeck('Anatomy',parent.id);
 s.decks.push(parent,deck);
 const a=makeCard({deckId:deck.id,front:'A?',back:'Alpha',choices:['Beta','Gamma']},now);
 const b=makeCard({deckId:deck.id,front:'B?',back:'Beta',parentId:a.id},now);
 const c=makeCard({deckId:deck.id,front:'C?',back:'Gamma',links:[a.id]},now);
 const clinical=makeCard({deckId:deck.id,type:'clinical',front:'Clinical case?',back:'Key',steps:['Finding one','Finding two']},now);
 const anatomy=cardVariants({deckId:deck.id,type:'anatomy',front:'Name the region',media:[{kind:'image',side:'front',url:'https://example.org/anatomy.png'}],masks:[{x:0,y:0,w:.3,h:.3,label:'Region A'},{x:.5,y:.5,w:.2,h:.2,label:'Region B'}]},now);
 s.cards.push(a,b,c,clinical,...anatomy);
 return {s,parent,deck,a,b,c,clinical,anatomy};
}
test('specialist anatomy and histology cards have independent labeled masks and mechanisms support ordered answers',()=>{
 const {anatomy,deck}=fixture();assert.equal(anatomy.length,2);assert.notEqual(anatomy[0].id,anatomy[1].id);assert.deepEqual(anatomy.map(answer),['Region A','Region B']);
 assert.throws(()=>cardVariants({deckId:deck.id,type:'histology',front:'Tissue'}),/front image/);
 assert.throws(()=>cardVariants({deckId:deck.id,type:'anatomy',media:anatomy[0].media,masks:[{x:0,y:0,w:.2,h:.2}]}),/label/);
 assert.equal(answer(makeCard({deckId:deck.id,type:'mechanism',steps:['First','Next','Last']},now)),'First → Next → Last');
});
test('new study modes respect eligible deck scope, plan date and independent review history',()=>{
 const {s,parent,deck,a,b,c,anatomy}=fixture();reviewCard(s,a.id,'again',now);b.suspended=true;c.buriedUntil=now+DAY;s.examMisses=[anatomy[0].id];
 assert.deepEqual(studyQueue(s,parent.id,'practical',now).map(c=>c.id).sort(),anatomy.map(c=>c.id).sort());
 assert.deepEqual(studyQueue(s,deck.id,'mistakes',now).map(c=>c.id),[anatomy[0].id]);
 assert.deepEqual(new Set(studyQueue(s,parent.id,'weak',now).map(c=>c.id)),new Set([a.id,anatomy[0].id]));
 assert.equal(studyQueue(s,parent.id,'rapid',now).length,4);assert.equal(studyQueue(s,parent.id,'deep',now).length,4);
 assert.equal(examPlan(s,parent.id,'2026-12-20',now).daily,2);
 assert.equal(examPlan(s,parent.id,'2026-02-30',now),null);
 assert.ok(studyQueue(s,deck.id,'exam-plan',now,{date:'2026-12-20',covered:[a.id]}).length);
 assert.equal(s.history.length,1);assert.equal(s.cards[0].stage,'learning');
});
test('exams produce all formats, grade against known answers and record smart mistakes separately',()=>{
 const {s,deck,clinical,anatomy}=fixture();
 const opts={count:100,now,random:()=>.41};
 for(const format of ['mixed','mcq','tf','short','image','clinical'])assert.ok(buildExam(s,deck.id,{...opts,format}).length,format);
 const mc=buildExam(s,deck.id,{...opts,format:'mcq'})[0];assert.equal(examAnswer(mc,mc.answer),true);assert.equal(examAnswer(mc,mc.options.find(x=>x!==mc.answer)),false);
 const tf=buildExam(s,deck.id,{...opts,format:'tf'})[0];assert.equal(examAnswer(tf,String(tf.truth)),true);
 assert.equal(examAnswer({format:'short',answer:'Alpha'},' ALPHA '),true);
 assert.equal(examAnswer({format:'short',answer:'Alpha'},'other'),null);
 assert.equal(buildExam(s,deck.id,{...opts,format:'clinical'})[0].cardId,clinical.id);
 assert.equal(buildExam(s,deck.id,{...opts,format:'image'}).length,2);
 const before=structuredClone(s.cards);recordExam(s,[{cardId:anatomy[0].id,format:'image',correct:false},{cardId:clinical.id,format:'clinical',correct:true}],deck.id,now);
 assert.deepEqual(s.examMisses,[anatomy[0].id]);assert.equal(s.exams[0].correct,1);assert.deepEqual(s.cards,before);assert.equal(s.history.length,0);
 recordExam(s,[{cardId:anatomy[0].id,format:'image',correct:true}],deck.id,now+DAY);assert.deepEqual(s.examMisses,[]);assert.deepEqual(validateCollection(s),s);
});
test('knowledge analytics is based on real reviews and branch links are reciprocal',()=>{
 const {s,parent,a,b,c}=fixture();assert.deepEqual(linkedCards(s,a.id).map(c=>c.id),[b.id,c.id]);assert.equal(knowledgeAnalytics(s,parent.id,now).recall,null);
 reviewCard(s,a.id,'again',now);reviewCard(s,a.id,'good',now+MINUTE);const analytics=knowledgeAnalytics(s,parent.id,now+MINUTE);
 assert.equal(analytics.recall,50);assert.equal(analytics.total.seen,1);assert.equal(analytics.total.attempts,2);
});
test('deck retention and review intervals are configurable; PDF backup is compatible',async()=>{
 const {s,a}=fixture();const learned={...a,stage:'review',interval:10,lastReview:now-10*DAY};
 assert.ok(schedule(learned,'good',now,{retention:97}).interval<schedule(learned,'good',now,{retention:75}).interval);
 assert.equal(schedule(learned,'easy',now,{maxInterval:5}).interval,5);assert.equal(schedule(a,'again',now,{againMinutes:3}).due,now+3*MINUTE);
 assert.equal(mediaKind({type:'application/pdf'}),'pdf');
 a.media=[{kind:'pdf',side:'front',id:'pdf-1',page:2}];a.sources=[{kind:'memo',id:'memo-1',title:'Lecture'}];
 const restored=await parseBackup({format:'ikra-flashcards',version:1,collection:s,media:[{id:'pdf-1',data:'data:application/pdf;base64,JVBERi0xLjQK'}]});
 assert.equal(restored.media[0].blob.type,'application/pdf');assert.deepEqual(restored.state,s);
});
