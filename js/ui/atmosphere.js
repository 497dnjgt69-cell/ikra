import {bilingual} from '../i18n/bindings.js';
const stops=[[0,[15,23,43]],[5,[35,38,65]],[7,[105,66,78]],[10,[48,85,113]],[14,[45,91,118]],[17,[88,69,98]],[19,[72,43,70]],[22,[20,29,49]],[24,[15,23,43]]];
export function atmosphereColor(hour){
 const h=((hour%24)+24)%24;
 const i=stops.findIndex(s=>s[0]>h),a=stops[i-1],b=stops[i],t=(h-a[0])/(b[0]-a[0]);
 return a[1].map((v,k)=>Math.round(v+(b[1][k]-v)*t));
}
export function createAtmosphere({store}){
 const select=document.querySelector('#clock-face');
 const change=()=>store.update(d=>{d.clockFace=select.value;});select.addEventListener('change',change);
 const noticeKey='ikra-dynamic-notice-seen';
 let noticeSeen=false;
 try{noticeSeen=window.localStorage.getItem(noticeKey)==='1';}catch{}
 let last=null;
 function sync(){
  select.value=store.state.clockFace;
  if(store.state.theme==='dynamic'){
   const now=new Date(),color=atmosphereColor(now.getHours()+now.getMinutes()/60);
   document.body.style.setProperty('--atmosphere-color',`rgb(${color.join(',')})`);
   if(last!=='dynamic'){
    // Enter immediately so light-theme backgrounds never linger under light text.
    document.body.classList.remove('atmosphere-ready');
    window.getComputedStyle(document.body).backgroundColor;
    document.body.classList.add('atmosphere-ready');
   }
   if(!noticeSeen && window.ikraNotify){
    noticeSeen=true;
    try{window.localStorage.setItem(noticeKey,'1');}catch{}
    window.ikraNotify(()=>bilingual('Arka plan, cihazının saatine göre gün boyunca yumuşakça değişir.','The background gently changes throughout the day using your device’s local time.'),{title:bilingual('Dinamik mod','Dynamic mode'),duration:5500});
   }
  }else{document.body.classList.remove('atmosphere-ready');}
  last=store.state.theme;
 }
 const unsubscribe=store.subscribe(sync),interval=setInterval(sync,60000);
 document.addEventListener('visibilitychange',sync);sync();
 return {dispose(){document.body.classList.remove('atmosphere-ready');unsubscribe();clearInterval(interval);select.removeEventListener('change',change);document.removeEventListener('visibilitychange',sync);}};
}
