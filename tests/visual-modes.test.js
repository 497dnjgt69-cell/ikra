import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {atmosphereColor,solarAtmosphere,ambientColor} from '../js/ui/atmosphere.js';
import {timerProgress,moonPhasePath} from '../js/ui/timer-art.js';
import {createClockView} from '../js/ui/clock.js';
import {createStore,migrateState} from '../js/services/store.js';
import {createBackup} from '../js/services/backup.js';
test('atmosphere wraps midnight continuously; timer fill clamps at both ends',()=>{
 assert.deepEqual(atmosphereColor(0),atmosphereColor(24));
 assert.deepEqual(atmosphereColor(0),atmosphereColor(23.999));
 assert.notDeepEqual(atmosphereColor(12,7,17),atmosphereColor(0,7,17));
 assert.equal(timerProgress(300,600),.5);assert.equal(timerProgress(-2,600),1);assert.equal(timerProgress(700,600),0);
});
test('visual preferences survive backup and invalid faces fall back safely',()=>{
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},store=createStore({storage});
 store.update(d=>{d.theme='nature';d.ambientMode=true;d.clockFace='crescent';});
 const backup=createBackup({store,access:{require(){}},focus:{settle(){}},prayer:{settle(){}}});
 const saved=backup.export();store.update(d=>{d.theme='dark';d.clockFace='flip';});backup.restore(saved);
 assert.equal(store.state.theme,'nature');assert.equal(store.state.ambientMode,true);assert.equal(createStore({storage}).state.clockFace,'crescent');
 store.update(d=>{d.theme='academic';});const folio=backup.export();store.update(d=>{d.theme='dark';});backup.restore(folio);assert.equal(createStore({storage}).state.theme,'academic');
 assert.equal(migrateState({...store.state,clockFace:'invalid'}).clockFace,'flip');assert.equal(migrateState({...store.state,clockFace:'hourglass'}).clockFace,'flip');
});
test('timer faces switch immediately at same time, fill correctly, and retain stopwatch digits',()=>{
 const dom=new JSDOM('<div id="bigclock"></div><span id="prayerelapsed"></span>');
 const old={document:globalThis.document,window:globalThis.window,matchMedia:globalThis.matchMedia};
 globalThis.document=dom.window.document;globalThis.window=dom.window;globalThis.matchMedia=()=>({matches:true});
 try {
 const store=createStore({storage:{getItem(){},setItem(){}}}),clock=createClockView({store}),root=document.querySelector('#bigclock');
 clock.render();assert.ok(root.querySelector('.digit'));
 store.update(d=>{d.clockFace='crescent';d.timer.remaining=1500;});clock.render();assert.equal(root.querySelector('.moon-terminator').getAttribute('d'),moonPhasePath(.5));
 store.update(d=>{d.timer.remaining=0;});clock.render();assert.equal(root.querySelector('.moon-terminator').getAttribute('d'),moonPhasePath(1));
 store.update(d=>{d.focusStyle='stopwatch';});clock.render();assert.ok(root.querySelector('.digit'));assert.equal(root.querySelector('svg'),null);
 store.update(d=>{d.focusStyle='countdown';d.clockFace='flip';});clock.render();assert.ok(root.querySelector('.digit'));
 }finally{Object.assign(globalThis,old);dom.window.close();}
});
test('ambient toggle preserves each theme, restores background, announces once and persists face selection',async()=>{
 const {createAtmosphere}=await import('../js/ui/atmosphere.js');
 const dom=new JSDOM('<select id="clock-face"><option value="flip">Flip</option><option value="crescent">Crescent</option></select>',{url:'https://ikra.test'});
 const old={document:globalThis.document,window:globalThis.window};Object.assign(globalThis,{document:dom.window.document,window:dom.window});
 let ui;try{
 window.ikraLanguage=()=> 'en';let notices=0;window.ikraNotify=()=>notices++;
 const store=createStore({storage:{getItem(){},setItem(){}}});ui=createAtmosphere({store});assert.ok(document.querySelector('.ambient-settings #ambient-toggle'));
 document.querySelector('#ambient-toggle').click();assert.equal(store.state.theme,'neumorphism');assert.equal(notices,1);assert.match(document.body.style.getPropertyValue('--atmosphere-color'),/rgb/);
 store.update(d=>{d.subject='Test';});assert.equal(notices,1);
 for(const theme of ['nature','neumorphism','dark','academic']){
  store.update(d=>{d.theme=theme;});assert.equal(document.body.classList.contains('ambient-active'),true);
  document.querySelector('#ambient-toggle').click();assert.equal(store.state.theme,theme);assert.equal(document.body.classList.contains('ambient-active'),false);assert.equal(document.body.style.getPropertyValue('--atmosphere-color'),'');
  document.querySelector('#ambient-toggle').click();assert.equal(store.state.theme,theme);assert.equal(notices,1);assert.equal(document.body.classList.contains('atmosphere-ready'),true);
 }
 ui.dispose();ui=createAtmosphere({store});assert.equal(notices,1);
 const select=document.querySelector('select');select.value='crescent';select.dispatchEvent(new window.Event('change'));assert.equal(store.state.clockFace,'crescent');
 }finally{ui?.dispose();Object.assign(globalThis,old);dom.window.close();}
});

test('solar theme follows location timezone and actual seasonal solar times, rejects stale data',()=>{
 const state={prayerSource:{type:'address',address:'Montreal'},prayerTimeZone:'America/Toronto',prayerDate:'2026-12-09',prayerTimes:{'Güneş':'07:20',Sunset:'16:12'}};
 const now=new Date('2026-12-09T21:12:00Z');
 assert.equal(solarAtmosphere(state,now).available,true);
 assert.deepEqual(solarAtmosphere(state,now).color,atmosphereColor(16.2,7+20/60,16.2));
 assert.equal(solarAtmosphere({...state,prayerDate:'2026-12-08'},now).available,false);
 assert.equal(solarAtmosphere({...state,prayerTimes:{'Güneş':'07:20','Akşam':'16:12'}},now).available,false);
 assert.notDeepEqual(atmosphereColor(18,5,21),atmosphereColor(18,8,16));
});
test('solar sunset uses API Sunset rather than adjusted Maghrib prayer time',async()=>{
 const {createPrayerAPI}=await import('../js/platform/prayer-api.js');
 const api=createPrayerAPI({fetcher:async()=>({ok:true,json:async()=>({data:{timings:{Fajr:'05:30',Sunrise:'07:20',Dhuhr:'12:00',Asr:'14:00',Maghrib:'16:17',Sunset:'16:12',Isha:'18:00'},meta:{timezone:'America/Toronto'}}})})});
 const result=await api.load({date:'2026-12-09',source:{type:'address',address:'Montreal'},method:2});
 assert.equal(result.times.Sunset,'16:12');assert.equal(result.times['Akşam'],'16:17');
});

test('legacy dynamic preference becomes independent ambient switch with readable light palettes',()=>{
 const store=createStore({storage:{getItem(){},setItem(){}}});
 const legacy=migrateState({...store.state,theme:'dynamic'});
 assert.equal(legacy.theme,'dark');assert.equal(legacy.ambientMode,true);
 for(const theme of ['nature','neumorphism'])for(const hour of [0,7,12,18,23])assert.ok(ambientColor(atmosphereColor(hour,7,18),theme).every(c=>c>195));
});

