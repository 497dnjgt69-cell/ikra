import {chalkColors,MAX_POINTS} from '../core/tools.js';
import {bilingual as b,localizedAttribute} from '../i18n/bindings.js';
export function createBoard({body,getData,change,status}) {
 const bar=document.createElement('div');bar.className='tools-board-toolbar';
 const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=600;canvas.className='tools-chalkboard';canvas.tabIndex=0;canvas.setAttribute('role','img');localizedAttribute(canvas,'aria-label',()=>b('Kara tahta. Fare, dokunmatik ekran veya kalemle çiz.','Chalkboard. Draw using a mouse, touch or pen.'));
 let ctx=null;const backing=document.createElement('canvas');backing.width=1000;backing.height=600;let base=null,backgroundDirty=true;try{ctx=canvas.getContext('2d');base=backing.getContext('2d');}catch{}
 let color=chalkColors[0],width=4,erase=false,stroke=null,pointer=null,frame=null;
 const undo=[],redo=[],colors=[];
 function button(label,action){const x=document.createElement('button');x.type='button';localizedAttribute(x,'aria-label',label);localizedAttribute(x,'title',label);x.onclick=action;bar.append(x);return x;}
 for(const [i,value] of chalkColors.entries()){
  const labels=[['Beyaz','White'],['Sarı','Yellow'],['Yeşil','Green'],['Mavi','Blue'],['Pembe','Pink']][i];
  const x=button(()=>b(...labels),()=>{color=value;erase=false;sync();});x.className='tools-chalk-color';x.style.setProperty('--chalk',value);colors.push(x);
 }
 const size=document.createElement('select');localizedAttribute(size,'aria-label',()=>b('Tebeşir kalınlığı','Chalk width'));
 for(const n of [2,4,7]){const o=document.createElement('option');o.value=n;o.textContent=n+' px';size.append(o);}size.value=width;size.onchange=()=>{width=+size.value;};bar.append(size);
 const eraser=button(()=>b('Silgi','Eraser'),()=>{erase=!erase;sync();});eraser.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 14 9-10 7 7-9 10H8zM9 9l7 7M11 21h10"/></svg>';
 const back=button(()=>b('Geri al','Undo'),()=>travel(undo,redo));back.textContent='↶';
 const forward=button(()=>b('Yinele','Redo'),()=>travel(redo,undo));forward.textContent='↷';
 const clear=button(()=>b('Tahtayı temizle','Clear board'),()=>{if(!getData().strokes.length)return;if(!window.confirm(b('Tahtayı temizleyelim mi? Geri al ile geri getirebilirsin.','Clear the board? You can restore it with Undo.')))return;remember();change(d=>{d.strokes=[];});invalidate();sync();});clear.textContent='⌫';
 body.append(bar,canvas);
 function remember(){undo.push(getData().strokes);if(undo.length>20)undo.shift();redo.length=0;}
 function travel(from,to){if(stroke||!from.length)return;to.push(getData().strokes);change(d=>{d.strokes=from.pop();});invalidate();sync();}
 function sync(){colors.forEach((x,i)=>x.setAttribute('aria-pressed',String(!erase&&color===chalkColors[i])));eraser.setAttribute('aria-pressed',String(erase));canvas.classList.toggle('is-erasing',erase);back.disabled=!undo.length;forward.disabled=!redo.length;clear.disabled=!getData().strokes.length;}
 function dot(ctx,s,p,index){
  const x=p[0]*1000,y=p[1]*600,w=s.erase?s.width*6:s.width;
  if(s.erase){ctx.beginPath();ctx.arc(x,y,w/2,0,Math.PI*2);ctx.fill();return;}
  // Deterministic dry grain: the same strokes keep their texture after reopening/resizing.
  let seed=(index+1)*1664525+Math.round(x*100+y);
  for(let i=0;i<7;i++){seed=(seed*1664525+1013904223)>>>0;const dx=(seed/4294967296-.5)*w;seed=(seed*1664525+1013904223)>>>0;const dy=(seed/4294967296-.5)*w;ctx.globalAlpha=.12+(seed%30)/100;ctx.fillRect(x+dx,y+dy,.7+(seed%8)/10,.7+(seed%6)/10);}
 }
 function draw(ctx,s){
  if(!ctx||!s.points.length)return;
  ctx.save();ctx.globalCompositeOperation=s.erase?'destination-out':'source-over';ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=s.erase?s.width*6:s.width*.7;ctx.globalAlpha=s.erase?1:.32;
  ctx.beginPath();ctx.moveTo(s.points[0][0]*1000,s.points[0][1]*600);for(const p of s.points.slice(1))ctx.lineTo(p[0]*1000,p[1]*600);ctx.stroke();
  for(let i=0;i<s.points.length;i++){
   const p=s.points[i],previous=s.points[Math.max(0,i-1)],steps=Math.max(1,Math.ceil(Math.hypot((p[0]-previous[0])*1000,(p[1]-previous[1])*600)/2));
   for(let j=1;j<=steps;j++)dot(ctx,s,[previous[0]+(p[0]-previous[0])*j/steps,previous[1]+(p[1]-previous[1])*j/steps],i*31+j);
  }
  ctx.restore();
 }
 function paint(){if(!ctx||!base)return;if(backgroundDirty){base.clearRect(0,0,1000,600);getData().strokes.forEach(s=>draw(base,s));backgroundDirty=false;}ctx.clearRect(0,0,1000,600);ctx.drawImage(backing,0,0);if(stroke)draw(ctx,stroke);}
 function invalidate(){backgroundDirty=true;paint();}
 function queue(){if(frame===null)frame=requestAnimationFrame(()=>{frame=null;paint();});}
 function point(e){const r=canvas.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*10000)/10000,Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*10000)/10000];}
 function append(e){if(!stroke||stroke.points.length>=1500)return;const p=point(e),last=stroke.points.at(-1);if(!last||Math.hypot((last[0]-p[0])*1000,(last[1]-p[1])*600)>1)stroke.points.push(p);}
 canvas.onpointerdown=e=>{
  if(!ctx||e.button!==0||pointer!==null)return;
  const count=getData().strokes.reduce((n,s)=>n+s.points.length,0);
  if(getData().strokes.length>=300||count+1500>MAX_POINTS){status(b('Tahta doldu. Birkaç çizgiyi geri al veya tahtayı temizle.','Board is full. Undo a few strokes or clear the board.'));return;}
  e.preventDefault();canvas.focus({preventScroll:true});pointer=e.pointerId;canvas.setPointerCapture(pointer);stroke={color,width,erase,points:[]};append(e);queue();
 };
 canvas.onpointermove=e=>{if(e.pointerId!==pointer)return;e.preventDefault();for(const event of e.getCoalescedEvents?.()||[])append(event);append(e);queue();};
 function finish(e){if(pointer===null||e&&e.pointerId!==pointer)return;if(e&&e.type==='pointerup')append(e);const id=pointer;pointer=null;if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);if(stroke?.points.length){remember();const saved=stroke;stroke=null;change(d=>{d.strokes=[...d.strokes,saved];});}else stroke=null;invalidate();sync();}
 canvas.onpointerup=finish;canvas.onpointercancel=finish;canvas.onlostpointercapture=finish;
 canvas.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();if(e.shiftKey||e.key.toLowerCase()==='y')travel(redo,undo);else travel(undo,redo);}};
 sync();paint();
 return {finish,refresh(){stroke=null;pointer=null;undo.length=redo.length=0;invalidate();sync();},focus:()=>canvas.focus(),dispose(){finish();if(frame!==null)cancelAnimationFrame(frame);}};
}
