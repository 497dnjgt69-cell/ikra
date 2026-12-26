export const SYSTEMS=[['skeletal','İskelet','Skeletal'],['muscular','Kas','Muscular'],['nervous','Sinir','Nervous'],['cardiovascular','Dolaşım','Cardiovascular'],['respiratory','Solunum','Respiratory'],['digestive','Sindirim','Digestive'],['urinary','Üriner','Urinary'],['endocrine','Endokrin','Endocrine'],['lymphatic','Lenfatik','Lymphatic'],['integumentary','Deri','Integumentary'],['reproductive','Üreme','Reproductive']];
export function normalizeAnatomyAnswer(s){return String(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
export function answerMatches(expected,actual){return normalizeAnatomyAnswer(expected)===normalizeAnatomyAnswer(actual);}
export function reviewAnatomy(previous,correct,now=Date.now()){
 const p=previous||{};const streak=correct?(p.streak||0)+1:0;
 return {attempts:(p.attempts||0)+1,correct:(p.correct||0)+Number(correct),streak,due:now+(correct?Math.min(30,2**(streak-1))*86400000:600000)};
}
export function anatomyQueue(structures,progress,mode,now=Date.now()){
 const items=[...structures];if(mode==='review')return items.filter(x=>!progress[x.id]||progress[x.id].due<=now).sort((a,b)=>(progress[a.id]?.due||0)-(progress[b.id]?.due||0));
 for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;
}
