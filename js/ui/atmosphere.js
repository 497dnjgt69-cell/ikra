import {bilingual} from '../i18n/bindings.js';
import {prayerWallNow} from '../domain/prayer-times.js';
const night=[15,23,43],day=[45,91,118],horizon=[105,66,78];
const mix=(a,b,t)=>a.map((v,k)=>Math.round(v+(b[k]-v)*Math.max(0,Math.min(1,t))));
export function atmosphereColor(hour,sunrise,sunset){
 if(!Number.isFinite(sunrise)||!Number.isFinite(sunset)||sunset<=sunrise)return night;
 // Transition around actual solar events, never fixed clock hours.
 const edge=Math.min(.5,(sunset-sunrise)/4);
 if(hour<sunrise-edge||hour>sunset+edge)return night;
 if(hour<sunrise)return mix(night,horizon,(hour-sunrise+edge)/edge);
 if(hour>sunset)return mix(horizon,night,(hour-sunset)/edge);
 const daylight=Math.sin(Math.PI*(hour-sunrise)/(sunset-sunrise));
 return mix(horizon,day,Math.min(1,daylight*2));
}
export function solarAtmosphere(state,now=new Date()){
 const wall=prayerWallNow(state,now),times=state.prayerTimes||{};
 const parse=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(value||'')?Number(value.slice(0,2))+Number(value.slice(3))/60:NaN;
 const rise=parse(times['Güneş']),set=parse(times.Sunset);
 const available=['address','coords'].includes(state.prayerSource?.type)&&state.prayerDate===wall.date&&Number.isFinite(rise)&&Number.isFinite(set)&&set>rise;
 return {available,color:available?atmosphereColor(wall.seconds/3600,rise,set):night};
}
export function ambientColor(color,theme){
 // Keep the selected theme's contrast: pastel skies for light themes, deep skies for dark.
 return theme==='dark'?color:mix(color,theme==='nature'?[240,248,232]:theme==='academic'?[243,235,219]:[247,249,253],.85);
}
export function createAtmosphere({store,times}){
 const select=document.querySelector('#clock-face');
 const change=()=>store.update(d=>{d.clockFace=select.value;});select.addEventListener('change',change);
 const button=document.createElement('button');button.type='button';button.id='ambient-toggle';button.className='ambient-toggle';
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18M5 13a7 7 0 0 1 14 0M12 2v2M3 7l2 2m14 0 2-2"/></svg><span>Ambient</span><span class="ambient-state"></span>';
 const section=document.createElement('section');section.className='settings-section ambient-settings';
 const heading=document.createElement('h3');heading.className='settings-heading';heading.textContent='Ambient mode';
 section.append(heading,button);select.closest('.settings-section')?.after(section);if(!section.isConnected)select.after(section);
 const toggle=()=>store.update(d=>{d.ambientMode=!d.ambientMode;});button.addEventListener('click',toggle);
 const noticeKey='ikra-dynamic-notice-seen';
 let noticeSeen=false;
 try{noticeSeen=window.localStorage.getItem(noticeKey)==='1';}catch{}
 const status=document.createElement('p');status.className='detail-help';status.id='dynamic-atmosphere-status';section.append(status);
 let last=null,refreshAt=0;
 function sync(){
  select.value=store.state.clockFace;
  const solar=solarAtmosphere(store.state);
  const enabled=!!store.state.ambientMode;
  button.setAttribute('aria-pressed',String(enabled));
  button.setAttribute('aria-label',bilingual('Ambient modunu aç/kapat','Toggle Ambient mode'));
  button.querySelector('.ambient-state').textContent=enabled?bilingual('Açık','On'):bilingual('Kapalı','Off');
  status.hidden=!enabled;
  status.textContent=solar.available?bilingual(`Namaz konumu · Güneş ${store.state.prayerTimes['Güneş']} — Gün batımı ${store.state.prayerTimes.Sunset}`,`Prayer location · Sunrise ${store.state.prayerTimes['Güneş']} — Sunset ${store.state.prayerTimes.Sunset}`):bilingual('Gerçek güneş saatleri için Namaz vakitlerinden konumunu seç ve vakitleri yenile. Güncel veri gelene kadar sabit arka plan kullanılır.','Choose your location in Prayer Times and refresh to use actual solar times. A static background is used until current data is available.');
  if(enabled){
   const color=ambientColor(solar.color,store.state.theme);
   if(!solar.available && Date.now()-refreshAt>300000){refreshAt=Date.now();void times?.refresh();}
   document.body.style.setProperty('--atmosphere-color',`rgb(${color.join(',')})`);
   if(last!==store.state.theme){
    // Enter immediately so light-theme backgrounds never linger under light text.
    document.body.classList.remove('atmosphere-ready');
    document.body.classList.add('ambient-active');
    window.getComputedStyle(document.body).backgroundColor;
    document.body.classList.add('atmosphere-ready');
   }
   if(!noticeSeen && window.ikraNotify){
    noticeSeen=true;
    try{window.localStorage.setItem(noticeKey,'1');}catch{}
    window.ikraNotify(()=>bilingual('Arka plan, Namaz vakitlerinde seçtiğin konumun gerçek gün doğumu ve gün batımını takip eder.','The background follows actual sunrise and sunset at your selected Prayer Times location.'),{title:'Ambient mode',duration:5500});
   }
  }else{document.body.classList.remove('atmosphere-ready','ambient-active');document.body.style.removeProperty('--atmosphere-color');}
  last=enabled?store.state.theme:null;
 }
 const unsubscribe=store.subscribe(sync),interval=setInterval(sync,60000);
 document.addEventListener('visibilitychange',sync);document.addEventListener('ikra-language',sync);sync();
 return {dispose(){section.remove();button.remove();button.removeEventListener('click',toggle);status.remove();document.removeEventListener('ikra-language',sync);document.body.classList.remove('atmosphere-ready','ambient-active');document.body.style.removeProperty('--atmosphere-color');unsubscribe();clearInterval(interval);select.removeEventListener('change',change);document.removeEventListener('visibilitychange',sync);}};
}

