export function timerProgress(remaining,total){return total>0?Math.max(0,Math.min(1,1-remaining/total)):0;}
// Project a waxing lunar terminator onto the visible sphere. Begin with a thin crescent.
export function moonPhasePath(progress){
 const p=Math.max(0,Math.min(1,progress)),phase=.15+.85*p;
 const terminator=80*Math.cos(Math.PI*phase);
 const points=[];
 for(let y=20;y<=180;y+=2){const latitude=(y-100)/80;points.push(`${100+terminator*Math.sqrt(Math.max(0,1-latitude*latitude))},${y}`);}
 return `M100 20A80 80 0 0 1 100 180L${points.reverse().join('L')}Z`;
}
export function renderTimerArt(root,face,remaining,total,value){
 if(!root.querySelector('svg')){
  const craters=[[132,61,12],[151,105,17],[118,143,10],[78,53,14],[64,116,20],[99,93,8],[139,132,5],[87,158,6]];
  root.innerHTML=`<div class="timer-art"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="moon-surface" cx="68%" cy="32%" r="85%"><stop stop-color="#fff9e7"/><stop offset=".55" stop-color="#dce2e7"/><stop offset="1" stop-color="#8995a8"/></radialGradient><radialGradient id="moon-crater"><stop stop-color="#67768b" stop-opacity=".26"/><stop offset=".7" stop-color="#8b98a8" stop-opacity=".13"/><stop offset="1" stop-color="#f6f1dd" stop-opacity=".16"/></radialGradient><clipPath id="moon-phase"><path class="moon-terminator"/></clipPath></defs><circle class="moon-disc" cx="100" cy="100" r="80"/><g class="moon-lit" clip-path="url(#moon-phase)"><circle cx="100" cy="100" r="80" fill="url(#moon-surface)"/>${craters.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#moon-crater)"/>`).join('')}<path d="M123 31Q166 59 164 92M57 132Q68 156 95 165" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="2"/></g><circle class="moon-rim" cx="100" cy="100" r="80"/></svg><span class="timer-art-time"></span></div>`;
 }
 root.querySelector('.moon-terminator').setAttribute('d',moonPhasePath(timerProgress(remaining,total)));
 root.querySelector('.timer-art-time').textContent=value;root.setAttribute('aria-label',value);
}
