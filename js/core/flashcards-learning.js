// Study planning, exam construction and knowledge analytics. No network or AI required.
import { DAY, answer, question, descendants, eligible, dateKey, queueFor, normalizeAnswer, uid } from './flashcards.js';

export const STUDY_MODES=['due','cram','exam-plan','weak','rapid','deep','practical','mistakes'];
export const EXAM_FORMATS=['mixed','mcq','tf','short','image','clinical'];
export const isVisual=c=>c.media?.some(m=>m.kind==='image'&&m.side==='front');
export function inScope(state,deckId=null,now=Date.now()){
 const ids=descendants(state.decks,deckId);
 return state.cards.filter(c=>ids.has(c.deckId)&&eligible(c,now));
}
export function reviewEvidence(state){
 const map=new Map();
 for(const h of state.history){
  const e=map.get(h.cardId)||{attempts:0,success:0,again:0,hard:0,last:0,lastRating:''};
  e.attempts++;if(h.rating!=='again')e.success++;if(h.rating==='again')e.again++;if(h.rating==='hard')e.hard++;
  if(h.at>=e.last){e.last=h.at;e.lastRating=h.rating;}map.set(h.cardId,e);
 }
 return map;
}
export function weakScore(card,e,misses){
 return (misses.has(card.id)?8:0)+(card.flag?2:0)+(card.lapses||0)*2+(e?.lastRating==='again'?5:e?.lastRating==='hard'?2:0)+(e?.attempts?4*(1-e.success/e.attempts):0);
}
export function examPlan(state,deckId,date,now=Date.now()){
 const cards=inScope(state,deckId,now),today=dateKey(now);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||date<today)return null;
 const target=Date.parse(date+'T00:00:00Z'),start=Date.parse(today+'T00:00:00Z');
 if(!Number.isFinite(target)||new Date(target).toISOString().slice(0,10)!==date)return null;
 const days=Math.max(1,Math.round((target-start)/DAY)+1),daily=Math.ceil(cards.length/days);
 const due=queueFor(state,deckId,now).length;
 return {date,days,total:cards.length,daily,due};
}
export function studyQueue(state,deckId,mode,now=Date.now(),options={}){
 if(mode==='due'||mode==='cram')return queueFor(state,deckId,now,mode);
 const evidence=reviewEvidence(state),misses=new Set(state.examMisses||[]),cards=inScope(state,deckId,now);
 const prioritized=cards.slice().sort((a,b)=>weakScore(b,evidence.get(b.id),misses)-weakScore(a,evidence.get(a.id),misses)||a.due-b.due);
 switch(mode){
  case 'weak':return prioritized.filter(c=>weakScore(c,evidence.get(c.id),misses)>0);
  case 'mistakes':return prioritized.filter(c=>misses.has(c.id));
  case 'rapid':return prioritized.slice(0,10);
  case 'deep':return prioritized;
  case 'practical':return prioritized.filter(isVisual);
  case 'exam-plan':{
   const plan=examPlan(state,deckId,options.date,now);if(!plan)return [];
   // Mix due/weak with not-yet-covered cards; remember coverage on completion.
   const covered=new Set(options.covered||[]),ordered=prioritized.sort((a,b)=>Number(covered.has(a.id))-Number(covered.has(b.id)));
   return ordered.slice(0,Math.min(cards.length,Math.max(plan.daily,plan.due)));
  }
  default:return [];
 }
}
const shuffle=(list,random)=>{const out=list.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
const compact=s=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=160&&!s.includes('\n');
const same=(a,b)=>normalizeAnswer(a)===normalizeAnswer(b);
function distractors(c,cards){
 const correct=answer(c),out=[];
 for(const v of [...(c.choices||[]),...cards.filter(x=>x.id!==c.id&&(!c.groupId||x.groupId!==c.groupId)).map(answer)]){
  if(compact(v)&&!same(v,correct)&&!out.some(x=>same(x,v)))out.push(v.trim());
  if(out.length>=32)break;
 }
 // Two wrong options required; fallback to short answer if not enough distinct choices.
 return out;
}
function questionFor(c,format,cards,random){
 const correct=answer(c).trim();
 const mask=['occlusion','anatomy','histology'].includes(c.type)&&Number.isInteger(c.maskIndex);
 const base={cardId:c.id,prompt:question(c),answer:correct,format,options:[],mask};
 if(format==='mcq'){
  if(!compact(correct))return null;
  const wrong=distractors(c,cards);if(wrong.length<2)return null;
  base.options=shuffle([correct,...shuffle(wrong,random).slice(0,3)],random);
 }else if(format==='tf'){
  if(!compact(correct))return null;
  const wrong=distractors(c,cards);const truth=!wrong.length||random()<.5;
  base.statement=truth?correct:shuffle(wrong,random)[0];base.truth=truth;
 }else if(format==='image'){
  if(!isVisual(c))return null;
 }else if(format==='clinical'){
  if(c.type!=='clinical')return null;
 }else if(format!=='short')return null;
 return base;
}
export function buildExam(state,deckId,{format='mixed',count=20,now=Date.now(),random=Math.random}={}){
 if(!EXAM_FORMATS.includes(format))throw Error('Invalid exam format');
 count=Math.max(1,Math.min(100,Math.floor(Number(count)||20)));
 const cards=inScope(state,deckId,now),questions=[],usedGroups=new Set();
 for(const c of shuffle(cards,random)){
  // Avoid repeating cloze/mask siblings in one exam: seeing one may disclose another.
  // Image variants are distinct structures, so include them independently for practical exams.
  const group=c.type==='occlusion'||c.type==='anatomy'||c.type==='histology'?c.id:c.groupId||c.id;
  if(usedGroups.has(group))continue;
  let q;
  if(format==='mixed'){
   const preferred=c.type==='clinical'?'clinical':isVisual(c)?'image':c.type==='choice'?'mcq':shuffle(['mcq','tf','short'],random)[0];
   q=questionFor(c,preferred,cards,random)||questionFor(c,'short',cards,random);
  }else q=questionFor(c,format,cards,random);
  if(q){questions.push(q);usedGroups.add(group);}
  if(questions.length>=count)break;
 }
 return questions;
}
export function examAnswer(q,response){
 if(q.format==='tf')return response===(q.truth?'true':'false');
 if(q.format==='mcq')return same(response,q.answer);
 // Exact match is sufficient; other responses must be graded manually, not by a fake AI.
 return q.answer.trim()&&same(response,q.answer)?true:null;
}
export function recordExam(state,results,deckId,now=Date.now()){
 if(!results.length||results.some(r=>typeof r.correct!=='boolean'))throw Error('Incomplete exam');
 const valid=new Set(state.cards.map(c=>c.id)),misses=new Set((state.examMisses||[]).filter(id=>valid.has(id)));
 for(const r of results){if(!valid.has(r.cardId))continue;if(r.correct)misses.delete(r.cardId);else misses.add(r.cardId);}
 const record={id:uid(),at:now,deckId:deckId||null,total:results.length,correct:results.filter(r=>r.correct).length,
  results:results.map(({cardId,format,correct})=>({cardId,format,correct}))};
 state.examMisses=[...misses];state.exams=[...(state.exams||[]),record].slice(-100);
 return record;
}
export function knowledgeAnalytics(state,deckId=null,now=Date.now()){
 const scope=descendants(state.decks,deckId),evidence=reviewEvidence(state),misses=new Set(state.examMisses||[]);
 const byDeck=new Map();for(const c of state.cards)if(scope.has(c.deckId)){const list=byDeck.get(c.deckId)||[];list.push(c);byDeck.set(c.deckId,list);}
 const rows=state.decks.filter(d=>scope.has(d.id)).map(d=>{
  const cards=byDeck.get(d.id)||[];
  const stats=cards.reduce((a,c)=>{
   const e=evidence.get(c.id);a.attempts+=e?.attempts||0;a.success+=e?.success||0;
   if(e?.attempts)a.seen++;if(eligible(c,now)&&c.due<=now)a.due++;
   if(weakScore(c,e,misses)>0)a.weak++;
   if(c.stage==='review'&&c.interval>=21)a.mature++;return a;
  },{attempts:0,success:0,seen:0,due:0,weak:0,mature:0});
  return {id:d.id,name:d.name,total:cards.length,...stats,recall:stats.attempts?Math.round(100*stats.success/stats.attempts):null};
 }).filter(r=>r.total>0);
 const total=rows.reduce((a,r)=>{for(const k of ['total','attempts','success','seen','due','weak','mature'])a[k]+=r[k];return a;},{total:0,attempts:0,success:0,seen:0,due:0,weak:0,mature:0});
 return {rows,total,recall:total.attempts?Math.round(100*total.success/total.attempts):null};
}
export function linkedCards(state,id){
 const current=state.cards.find(c=>c.id===id);if(!current)return [];
 return state.cards.filter(c=>c.id!==id&&(c.parentId===id||current.parentId===c.id||current.links?.includes(c.id)||c.links?.includes(id)));
}
