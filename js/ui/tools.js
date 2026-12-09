import {normalizeTools} from '../core/tools.js';
import {bilingual as b,localizedText,localizedAttribute} from '../i18n/bindings.js';
import {createNote} from './tools-note.js';
import {createBoard} from './tools-board.js';
const icons={note:'<path d="M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h8M8 12h5"/>',board:'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3M7 13l4-5 3 4 3-3"/>'};
export function createTools({store}) {
 let data=normalizeTools(store.state.tools),saved=JSON.stringify(store.state.tools),dirty=false,timer=null,top=30,saveState='saved',notice='';
 const root=document.createElement('div');root.id='ikra-tools';
 const rail=document.createElement('nav');rail.className='tools-rail';localizedAttribute(rail,'aria-label',()=>b('Araçlar','Tools'));
 const caption=document.createElement('span');caption.className='tools-rail-caption';localizedText(caption,()=>b('ARAÇLAR','TOOLS'));rail.append(caption);root.append(rail);document.body.append(root);
 const panels=[];
 function status(text){notice=text;saveState='notice';renderStatus();}
 function renderStatus(){panels.forEach(p=>localizedText(p.status,()=>saveState==='error'?b('Kaydedilemedi. Tarayıcı depolaması dolu olabilir.','Could not save. Browser storage may be full.'):saveState==='saving'?b('Kaydediliyor…','Saving…'):saveState==='notice'?notice:b('Bu tarayıcıda kaydedildi','Saved in this browser')));}
 function flush(){if(timer!==null)clearTimeout(timer);timer=null;if(!dirty)return;try{const clean=normalizeTools(data);store.update(d=>{d.tools=clean;},{notify:false});data=normalizeTools(clean);saved=JSON.stringify(clean);dirty=false;saveState='saved';}catch{saveState='error';}renderStatus();}
 function change(fn){fn(data);dirty=true;saveState='saving';renderStatus();if(timer!==null)clearTimeout(timer);timer=setTimeout(flush,250);}
 function button(label,icon){const x=document.createElement('button');x.type='button';if(icon)x.innerHTML=icon;localizedAttribute(x,'aria-label',label);localizedAttribute(x,'title',label);return x;}
 function fit(p,x,y){const width=p.panel.offsetWidth||Math.min(p.kind==='note'?330:540,innerWidth-24),height=p.panel.offsetHeight||60;p.panel.style.left=Math.max(12,Math.min(innerWidth-width-12,x))+'px';p.panel.style.top=Math.max(12,Math.min(innerHeight-Math.min(height,innerHeight-24)-12,y))+'px';}
 function front(p){p.panel.style.zIndex=String(++top);}
 function close(p){p.tool.finish?.();flush();p.panel.hidden=true;p.launch.setAttribute('aria-expanded','false');p.launch.focus({preventScroll:true});}
 for(const kind of ['note','board']) {
  const name=()=>kind==='note'?b('Yapışkan not','Sticky note'):b('Kara tahta','Chalkboard');
  const svg=`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[kind]}</svg>`;
  const launch=button(name,svg);launch.className='tools-launch';launch.dataset.tool=kind;launch.setAttribute('aria-expanded','false');launch.setAttribute('aria-controls','tools-'+kind);rail.append(launch);
  const panel=document.createElement('section');panel.id='tools-'+kind;panel.className='tools-panel tools-'+kind;panel.hidden=true;panel.setAttribute('role','region');localizedAttribute(panel,'aria-label',name);
  const head=document.createElement('header');head.className='tools-panel-head';
  const drag=button(()=>name()+b(' · Taşımak için sürükle veya ok tuşlarını kullan',' · Drag or use arrow keys to move'),svg);drag.className='tools-drag';const label=document.createElement('span');localizedText(label,name);drag.append(label);
  const minimize=button(()=>b('Küçült / genişlet','Minimize / expand'));minimize.className='tools-panel-icon';minimize.textContent='−';minimize.setAttribute('aria-expanded','true');
  const dismiss=button(()=>b('Paneli kapat','Close panel'));dismiss.className='tools-panel-icon';dismiss.textContent='×';
  head.append(drag,minimize,dismiss);
  const body=document.createElement('div');body.className='tools-body';const state=document.createElement('footer');state.className='tools-save-status';state.setAttribute('role','status');panel.append(head,body,state);root.append(panel);
  const p={kind,panel,launch,status:state,tool:null,placed:false};panels.push(p);
  p.tool=(kind==='note'?createNote:createBoard)({body,getData:()=>data,change,status});
  launch.onclick=()=>{
   if(!panel.hidden){close(p);return;}
   panel.hidden=false;panel.classList.remove('is-minimized');minimize.textContent='−';minimize.setAttribute('aria-expanded','true');front(p);
   if(!p.placed){fit(p,innerWidth<850?16:kind==='note'?innerWidth-354:94,innerWidth<850?100:kind==='note'?110:180);p.placed=true;}
   else {const r=panel.getBoundingClientRect();fit(p,r.left,r.top);}
   launch.setAttribute('aria-expanded','true');p.tool.focus();
  };
  dismiss.onclick=()=>close(p);
  minimize.onclick=()=>{p.tool.finish?.();flush();const small=panel.classList.toggle('is-minimized');minimize.textContent=small?'⌄':'−';minimize.setAttribute('aria-expanded',String(!small));const r=panel.getBoundingClientRect();fit(p,r.left,r.top);};
  panel.addEventListener('pointerdown',()=>front(p));
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(p);}});
  let moving=null;
  drag.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const r=panel.getBoundingClientRect();moving={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};drag.setPointerCapture(e.pointerId);panel.classList.add('is-dragging');};
  drag.onpointermove=e=>{if(moving?.id===e.pointerId)fit(p,e.clientX-moving.x,e.clientY-moving.y);};
  const end=e=>{if(moving?.id!==e.pointerId)return;moving=null;panel.classList.remove('is-dragging');if(drag.hasPointerCapture?.(e.pointerId))drag.releasePointerCapture(e.pointerId);};
  drag.onpointerup=end;drag.onpointercancel=end;drag.onlostpointercapture=end;
  drag.onkeydown=e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(!d)return;e.preventDefault();const r=panel.getBoundingClientRect();fit(p,r.left+d[0],r.top+d[1]);};
 }
 const resize=()=>panels.filter(p=>!p.panel.hidden).forEach(p=>{const r=p.panel.getBoundingClientRect();fit(p,r.left,r.top);});
 // Flush before export/import clicks and when leaving, so backups include the latest edit.
 const beforeAction=e=>{if(e.target.closest?.('button,input[type=file]'))flush();};
 const unsubscribe=store.subscribe(()=>{const next=JSON.stringify(store.state.tools);if(next===saved)return;if(timer!==null)clearTimeout(timer);timer=null;dirty=false;saved=next;data=normalizeTools(store.state.tools);panels.forEach(p=>p.tool.refresh());saveState='saved';renderStatus();});
 const hide=()=>{if(document.visibilityState==='hidden'){panels.forEach(p=>p.tool.finish?.());flush();}};
 const saveAll=()=>{panels.forEach(p=>p.tool.finish?.());flush();};
 window.addEventListener('resize',resize);window.addEventListener('pagehide',saveAll);document.addEventListener('visibilitychange',hide);document.addEventListener('click',beforeAction,true);
 renderStatus();
 return {dispose(){panels.forEach(p=>p.tool.dispose?.());flush();unsubscribe();window.removeEventListener('resize',resize);window.removeEventListener('pagehide',saveAll);document.removeEventListener('visibilitychange',hide);document.removeEventListener('click',beforeAction,true);root.remove();}};
}
