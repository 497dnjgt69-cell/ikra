export const chalkColors=['#f5f1df','#f0cb77','#a3c8ae','#a9c9ee','#eab1b9'];
export const MAX_POINTS=40000;
export function normalizeTools(raw) {
 const source=raw&&typeof raw==='object'?raw:{};
 let budget=MAX_POINTS;
 const strokes=[];
 for(const s of (Array.isArray(source.strokes)?source.strokes:[]).slice(0,300)) {
  if(!s||!Array.isArray(s.points)||budget<=0)continue;
  const points=s.points.filter(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)).slice(0,Math.min(1500,budget)).map(p=>p.map(n=>Math.round(n*10000)/10000));
  if(!points.length)continue;budget-=points.length;
  strokes.push({color:chalkColors.includes(s.color)?s.color:chalkColors[0],width:[2,4,7].includes(s.width)?s.width:4,erase:!!s.erase,points});
 }
 return {noteHtml:typeof source.noteHtml==='string'?source.noteHtml.slice(0,60000):'',todos:(Array.isArray(source.todos)?source.todos:[]).slice(0,100).filter(t=>t&&typeof t.text==='string').map(t=>({text:t.text.slice(0,500),done:!!t.done})),strokes};
}
