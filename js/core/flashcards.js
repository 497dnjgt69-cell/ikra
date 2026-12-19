// IKRA Memory: pure card, hierarchy, scheduling and import rules.
export const MINUTE = 60_000, DAY = 86_400_000;
export const RATINGS = ['again','hard','good','easy'];
export const TYPES = ['basic','reverse','cloze','typed','choice','occlusion','anatomy','histology','clinical','mechanism'];
export const DEFAULT_OPTIONS = {newLimit:20, reviewLimit:200, easyDays:4, retention:90, maxInterval:36500, againMinutes:1, hardMinutes:6, goodMinutes:10};
export const uid = () => globalThis.crypto.randomUUID();
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const num = (x, fallback, min=0, max=Number.MAX_SAFE_INTEGER) => Number.isFinite(Number(x)) ? clamp(Number(x),min,max) : fallback;
const str = (x,n=50000) => typeof x==='string' ? x.slice(0,n) : '';
export const dateKey = (time=Date.now()) => { const d=new Date(time); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); };
export function tomorrow(now=Date.now()){const d=new Date(now);d.setDate(d.getDate()+1);d.setHours(0,0,0,0);return +d;}
export const newCollection = () => ({version:1,decks:[],cards:[],history:[]});
export function deckOptions(x={}) {return {newLimit:Math.round(num(x.newLimit,20,0,9999)),reviewLimit:Math.round(num(x.reviewLimit,200,0,99999)),easyDays:Math.round(num(x.easyDays,4,2,30)),retention:Math.round(num(x.retention,90,75,97)),maxInterval:Math.round(num(x.maxInterval,36500,1,36500)),againMinutes:Math.round(num(x.againMinutes,1,1,1440)),hardMinutes:Math.round(num(x.hardMinutes,6,1,1440)),goodMinutes:Math.round(num(x.goodMinutes,10,1,1440))};}
export function makeDeck(name,parentId=null,options={}) {
  name=str(name,120).trim(); if(!name)throw Error('Deck name is required');
  return {id:uid(),name,parentId,options:deckOptions(options),created:Date.now()};
}
export function deckTree(decks,parentId=null,depth=0,seen=new Set()){
  const rows=[];
  for(const d of decks.filter(d=>d.parentId===parentId)){
    if(seen.has(d.id))continue;
    seen.add(d.id);rows.push({...d,depth});rows.push(...deckTree(decks,d.id,depth+1,seen));
  }
  return rows;
}
export function descendants(decks,id){
  if(!id)return new Set(decks.map(d=>d.id));
  const ids=new Set([id]);let changed=true;
  while(changed){changed=false;for(const d of decks)if(ids.has(d.parentId)&&!ids.has(d.id)){ids.add(d.id);changed=true;}}
  return ids;
}
export function deckPath(decks,id){
  const parts=[],seen=new Set();let d=decks.find(x=>x.id===id);
  while(d&&!seen.has(d.id)){seen.add(d.id);parts.unshift(d.name);d=decks.find(x=>x.id===d.parentId);}
  return parts.join(' / ');
}
export const freshSchedule = (now=Date.now()) => ({stage:'new',due:now,interval:0,ease:2.5,reps:0,lapses:0,lastReview:0,step:0});
export function makeCard(values,now=Date.now()){
  return {id:uid(),groupId:null,parentId:null,deckId:values.deckId,type:'basic',front:'',back:'',hint:'',extra:'',tags:[],media:[],masks:[],choices:[],clozeIndex:1,reverse:false,flag:false,suspended:false,buriedUntil:0,created:now,updated:now,...values,...freshSchedule(now)};
}
export const clozeGroups = text => [...new Set([...String(text).matchAll(/\{\{c(\d+)::([\s\S]*?)\}\}/g)].map(m=>+m[1]).filter(n=>n>0))].sort((a,b)=>a-b);
export function clozeText(text,index,reveal=false){
  return String(text).replace(/\{\{c(\d+)::([\s\S]*?)\}\}/g,(_,n,body)=>{
    const [answer,...hint]=body.split('::');
    return +n===index&&!reveal?'['+(hint.join('::')||'…')+']':answer;
  });
}
export function cardVariants(values,now=Date.now()){
  const groupId=uid(),base={...values,groupId};
  if(values.type==='cloze'){
    const ids=clozeGroups(values.front);if(!ids.length)throw Error('Cloze requires {{c1::answer}}');
    return ids.map(clozeIndex=>makeCard({...base,clozeIndex},now));
  }
  if(values.type==='reverse')return [makeCard({...base,reverse:false},now),makeCard({...base,reverse:true},now)];
  if(['anatomy','histology'].includes(values.type)){if(!values.media?.some(m=>m.kind==='image'&&m.side==='front'))throw Error('Visual card requires a front image');if(values.masks?.some(m=>!m.label?.trim()))throw Error('Each mask needs a label');}
  if(values.type==='occlusion'||(['anatomy','histology'].includes(values.type)&&values.masks?.length)){
    if(!values.masks?.length||!values.media?.some(m=>m.kind==='image'&&m.side==='front'))throw Error('Image occlusion requires an image and masks');
    return values.masks.map((_,maskIndex)=>makeCard({...base,maskIndex},now));
  }
  return [makeCard(base,now)];
}
export function question(card,reveal=false){
  if(card.type==='cloze')return clozeText(card.front,card.clozeIndex,reveal);
  return card.reverse?card.back:card.front;
}
export const answer = card => {
 if(card.type==='cloze')return clozeText(card.front,card.clozeIndex,true);
 if(['anatomy','histology'].includes(card.type)&&Number.isInteger(card.maskIndex)&&card.masks?.[card.maskIndex]?.label)return card.masks[card.maskIndex].label;
 if(card.type==='mechanism'&&!card.back?.trim())return (card.steps||[]).join(' → ');
 return card.reverse?card.front:card.back;
};
export function normalizeAnswer(text){return String(text).normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase();}
export function schedule(card,rating,now=Date.now(),options=DEFAULT_OPTIONS){
  if(!RATINGS.includes(rating))throw Error('Unknown review rating');
  const c={...card}, opt=deckOptions(options); let delay;
  const stage=card.stage||'new', interval=Math.max(1,card.interval||1);
  let ease=num(card.ease,2.5,1.3,3.5);
  if(stage==='new'||stage==='learning'||stage==='relearning'){
    if(rating==='again'){delay=opt.againMinutes*MINUTE;c.stage=stage==='relearning'?'relearning':'learning';c.step=0;}
    else if(rating==='hard'){delay=opt.hardMinutes*MINUTE;c.stage=stage==='relearning'?'relearning':'learning';}
    else if(rating==='good'&&(stage==='new'||!card.step)){delay=opt.goodMinutes*MINUTE;c.stage=stage==='relearning'?'relearning':'learning';c.step=1;}
    else {c.stage='review';c.step=0;c.interval=rating==='easy'?Math.max(opt.easyDays,stage==='relearning'?Math.round(interval*1.3):1):stage==='relearning'?Math.max(1,Math.round(interval*.5)):1;delay=c.interval*DAY;}
  }else{
    const elapsed=Math.max(interval,(now-(card.lastReview||now))/DAY);
    if(rating==='again'){c.lapses=(card.lapses||0)+1;c.stage='relearning';c.step=0;ease-=.2;delay=opt.againMinutes*MINUTE;}
    else {
      c.stage='review';c.step=0;
      if(rating==='hard')ease-=.15;
      if(rating==='easy')ease+=.15;
      // Adjust interval growth for the learner's chosen retention target. Default 90% preserves prior behavior.
      const factor=Math.log(opt.retention/100)/Math.log(.9);
      const base=(interval+(elapsed-interval)*.3)*factor;
      const hard=Math.max(interval+1,Math.round(base*1.2));
      const good=Math.max(hard+1,Math.round(base*Math.max(1.3,card.ease||2.5)));
      const easy=Math.max(good+1,Math.round(base*Math.max(1.6,ease)*1.3));
      c.interval=clamp(rating==='hard'?hard:rating==='good'?good:easy,1,opt.maxInterval);
      delay=c.interval*DAY;
    }
  }
  if(c.stage==='review'&&c.interval>opt.maxInterval){c.interval=opt.maxInterval;delay=c.interval*DAY;}
  c.ease=clamp(ease,1.3,3.5);c.reps=(card.reps||0)+1;c.lastReview=now;c.due=now+delay;c.updated=now;
  return c;
}
export function eligible(card,now=Date.now()){return !card.suspended && !(card.buriedUntil>now);}
export function queueFor(collection,deckId=null,now=Date.now(),mode='due'){
  const ids=descendants(collection.decks,deckId);
  const cards=collection.cards.filter(c=>ids.has(c.deckId)&&eligible(c,now));
  if(mode==='cram')return cards.slice().sort((a,b)=>a.due-b.due);
  const today=dateKey(now), counts=new Map(),used=new Map();
  for(const h of collection.history)if(dateKey(h.at)===today){
    const key=h.deckId; const s=counts.get(key)||{new:new Set(),review:new Set()};
    if(h.from==='new')s.new.add(h.cardId);
    if(h.from==='review')s.review.add(h.cardId);
    counts.set(key,s);
  }
  const byId=new Map(collection.decks.map(d=>[d.id,d]));
  return cards.filter(c=>c.due<=now).sort((a,b)=>{
    const priority=c=>c.stage==='learning'||c.stage==='relearning'?0:c.stage==='review'?1:2;
    return priority(a)-priority(b)||a.due-b.due;
  }).filter(c=>{
    if(c.stage!=='new'&&c.stage!=='review')return true;
    const key=c.deckId, options=deckOptions(byId.get(key)?.options);
    const group=c.stage==='new'?'new':'review', done=counts.get(key)?.[group]||new Set();
    if(done.has(c.id))return true;
    const k=key+':'+group,n=used.get(k)||0;
    if(done.size+n>=options[group+'Limit'])return false;
    used.set(k,n+1);return true;
  });
}
export function summary(collection,deckId=null,now=Date.now()){
  const ids=descendants(collection.decks,deckId),cards=collection.cards.filter(c=>ids.has(c.deckId));
  const available=cards.filter(c=>eligible(c,now)),queued=queueFor(collection,deckId,now);
  const today=collection.history.filter(h=>ids.has(h.deckId)&&dateKey(h.at)===dateKey(now));
  return {total:cards.length,due:queued.length,new:queued.filter(c=>c.stage==='new').length,learning:queued.filter(c=>['learning','relearning'].includes(c.stage)).length,review:queued.filter(c=>c.stage==='review').length,mastered:available.filter(c=>c.stage==='review'&&c.interval>=21).length,reviewed:today.length,recall:today.length?Math.round(today.filter(h=>h.rating!=='again').length/today.length*100):null};
}
export function reviewCard(collection,id,rating,now=Date.now()){
  const i=collection.cards.findIndex(c=>c.id===id);if(i<0)throw Error('Card not found');
  const before=collection.cards[i],deck=collection.decks.find(d=>d.id===before.deckId);
  if(!eligible(before,now))throw Error('Card is paused');
  const after=schedule(before,rating,now,deck?.options);
  const log={id:uid(),cardId:id,deckId:before.deckId,rating,at:now,from:before.stage,before:{stage:before.stage,due:before.due,interval:before.interval,ease:before.ease,reps:before.reps,lapses:before.lapses,lastReview:before.lastReview,step:before.step,updated:before.updated},afterDue:after.due};
  collection.cards[i]=after;collection.history.push(log);return log;
}
export function undoReview(collection,logId){
  const i=collection.history.findIndex(h=>h.id===logId),log=collection.history[i];
  if(!log||!log.before||collection.history.slice(i+1).some(h=>h.cardId===log.cardId))return false;
  const c=collection.cards.find(c=>c.id===log.cardId);if(!c||c.due!==log.afterDue)return false;
  Object.assign(c,log.before);collection.history.splice(i,1);return true;
}
export function formatInterval(ms, tr=false){
  const m=Math.max(1,Math.round(ms/MINUTE));if(m<60)return m+(tr?' dk':'m');
  if(m<1440)return Math.round(m/60)+(tr?' sa':'h');
  return Math.round(ms/DAY)+(tr?' gün':'d');
}
export function historySeries(collection,deckId=null,now=Date.now(),days=14){
  const ids=descendants(collection.decks,deckId),out=[];
  for(let i=days-1;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);const key=dateKey(+d);
    const logs=collection.history.filter(h=>ids.has(h.deckId)&&dateKey(h.at)===key);out.push({key,count:logs.length,success:logs.filter(h=>h.rating!=='again').length});}
  return out;
}
export function forecast(collection,deckId=null,now=Date.now(),days=7){
  const ids=descendants(collection.decks,deckId),out=[];
  for(let i=0;i<days;i++){const d=new Date(now);d.setDate(d.getDate()+i);const key=dateKey(+d);
    out.push({key,count:collection.cards.filter(c=>ids.has(c.deckId)&&eligible(c,now)&&c.stage!=='new'&&(i===0?dateKey(c.due)<=key:dateKey(c.due)===key)).length});}return out;
}
export function safeMediaURL(value){try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch{return '';}}
export function parseDelimited(text,delimiter){
  const clean=String(text).replace(/^\uFEFF/,'');delimiter??=clean.split(/\r?\n/)[0].includes('\t')?'\t':',';
  if(![',','\t',';'].includes(delimiter))throw Error('Unsupported delimiter');
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<clean.length;i++){const ch=clean[i];
    if(ch==='"'){if(quoted&&clean[i+1]==='"'){field+='"';i++;}else if(quoted||!field)quoted=!quoted;else field+=ch;}
    else if(!quoted&&ch===delimiter){row.push(field);field='';}
    else if(!quoted&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&clean[i+1]==='\n')i++;row.push(field);if(row.some(v=>v.trim()))rows.push(row);row=[];field='';}
    else field+=ch;
  }
  if(quoted)throw Error('Unclosed quoted field');
  row.push(field);if(row.some(v=>v.trim()))rows.push(row);
  return rows;
}
export function validateCollection(raw){
  if(!raw||raw.version!==1||!Array.isArray(raw.decks)||!Array.isArray(raw.cards)||!Array.isArray(raw.history))throw Error('Unsupported collection format');
  if(raw.decks.length>5000||raw.cards.length>100000||raw.history.length>2000000)throw Error('Collection is too large');
  const validId=v=>typeof v==='string'&&v.length>0&&v.length<=120;const decks=new Set(),cards=new Set();
  for(const d of raw.decks){if(!d||!validId(d.id)||decks.has(d.id)||typeof d.name!=='string'||!d.name.trim()||d.name.length>120)throw Error('Invalid deck');decks.add(d.id);}
  for(const d of raw.decks)if(d.parentId!==null&&(!decks.has(d.parentId)||descendants(raw.decks,d.id).has(d.parentId)))throw Error('Invalid deck hierarchy');
  for(const c of raw.cards){
    if(!c||!validId(c.id)||cards.has(c.id)||!decks.has(c.deckId)||!TYPES.includes(c.type)||!['new','learning','relearning','review'].includes(c.stage)||!Number.isFinite(c.due)||typeof c.front!=='string'||typeof c.back!=='string'||c.front.length>50000||c.back.length>50000||!Array.isArray(c.tags)||!c.tags.every(x=>typeof x==='string')||!Array.isArray(c.media)||!Array.isArray(c.masks)||!Array.isArray(c.choices))throw Error('Invalid card');
    if(c.media.some(m=>!m||!['image','audio','video','link','pdf'].includes(m.kind)||!['front','back'].includes(m.side)||(!m.id&&!safeMediaURL(m.url))||(m.id&&!validId(m.id))))throw Error('Invalid card media');
    if(c.masks.some(m=>!m||!['x','y','w','h'].every(k=>Number.isFinite(m[k])&&m[k]>=0&&m[k]<=1)||m.x+m.w>1.001||m.y+m.h>1.001))throw Error('Invalid mask');
    if(c.steps!==undefined&&(!Array.isArray(c.steps)||c.steps.length>100||c.steps.some(x=>typeof x!=='string'||x.length>5000)))throw Error('Invalid study steps');
    if(c.links!==undefined&&(!Array.isArray(c.links)||c.links.length>100||!c.links.every(validId)))throw Error('Invalid card links');
    if(c.sources!==undefined&&(!Array.isArray(c.sources)||c.sources.length>2||c.sources.some(x=>!x||!['memo','book'].includes(x.kind)||!validId(x.id)||typeof x.title!=='string'||x.title.length>200)))throw Error('Invalid card sources');
    if(c.masks.some(m=>m.label!==undefined&&(typeof m.label!=='string'||m.label.length>1000)))throw Error('Invalid image label');
    if(c.media.some(m=>m.page!==undefined&&(!Number.isInteger(m.page)||m.page<1||m.page>100000)))throw Error('Invalid PDF page');
    cards.add(c.id);
  }
  for(const c of raw.cards)if(c.parentId&&!cards.has(c.parentId))throw Error('Invalid card branch');
  for(const h of raw.history)if(!h||!validId(h.id)||!RATINGS.includes(h.rating)||!Number.isFinite(h.at)||!validId(h.cardId)||!validId(h.deckId))throw Error('Invalid review history');
  if(raw.examMisses!==undefined&&(!Array.isArray(raw.examMisses)||raw.examMisses.length>100000||!raw.examMisses.every(validId)))throw Error('Invalid exam mistakes');
  if(raw.exams!==undefined&&(!Array.isArray(raw.exams)||raw.exams.length>100||raw.exams.some(e=>!e||!validId(e.id)||!Number.isFinite(e.at)||!Array.isArray(e.results)||e.results.length>100||e.results.some(r=>!r||!validId(r.cardId)||typeof r.correct!=='boolean')||e.total!==e.results.length||e.correct!==e.results.filter(r=>r.correct).length)))throw Error('Invalid exam results');
  if(raw.plans!==undefined&&(!Array.isArray(raw.plans)||raw.plans.length>5001||raw.plans.some(p=>!p||!(p.deckId===null||validId(p.deckId))||typeof p.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Array.isArray(p.covered)||p.covered.length>100000||!p.covered.every(validId))))throw Error('Invalid exam plan');
  return structuredClone(raw);
}
