export function timerProgress(remaining,total){return total>0?Math.max(0,Math.min(1,1-remaining/total)):0;}
export function renderTimerArt(root,face,remaining,total,value){
 if(!root.querySelector('svg')){
  const shape=face==='crescent'?'M114 16A83 83 0 1 0 114 184A75 75 0 0 1 114 16Z':'M50 18H150C150 62 122 78 108 100C122 122 150 138 150 182H50C50 138 78 122 92 100C78 78 50 62 50 18Z';
  root.innerHTML=`<div class="timer-art"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><clipPath id="timer-art-clip"><path d="${shape}"/></clipPath></defs><path class="timer-art-glass" d="${shape}"/><g clip-path="url(#timer-art-clip)"><rect class="timer-art-fill" x="0" width="200" y="200" height="0"/>${face==='hourglass'?'<path class="timer-sand-top" d="M55 22H145L100 95Z"/><path class="timer-sand-stream" d="M100 98V180"/>':''}</g><path class="timer-art-rim" d="${shape}"/></svg><span class="timer-art-time"></span></div>`;
 }
 const p=timerProgress(remaining,total),fill=root.querySelector('.timer-art-fill');
 fill.setAttribute('y',String(200-p*200));fill.setAttribute('height',String(p*200));
 const top=root.querySelector('.timer-sand-top');if(top){top.style.opacity=String(1-p);root.querySelector('.timer-sand-stream').style.opacity=remaining>0&&p>0?'0.45':'0';}
 root.querySelector('.timer-art-time').textContent=value;root.setAttribute('aria-label',value);
}
