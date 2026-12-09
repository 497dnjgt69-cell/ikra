import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {updatePrayerPanel} from '../js/ui/prayer-panel.js';
import {getNextPrayer} from '../js/domain/prayer-times.js';
test('prayer panel uses actual seconds, marks current/next rows and clears stale timetable',()=>{
 const dom=new JSDOM(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'));
 const oldDocument=globalThis.document,oldWindow=globalThis.window;
 globalThis.document=dom.window.document;globalThis.window=dom.window;
 let lang='tr';window.ikraLanguage=()=>lang;window.ikraT=x=>lang==='en'&&x==='Öğle'?'Dhuhr':x;
 try {
  const data={prayerDate:'2026-12-09',prayerTimeZone:'UTC',prayerTimes:{Sabah:'05:30','Güneş':'07:00','Öğle':'12:30','İkindi':'15:30','Akşam':'18:00','Yatsı':'20:00'}};
  const grid=document.getElementById('peek-times');
  for(const name of Object.keys(data.prayerTimes)){const row=document.createElement('div');row.className='prayer';row.dataset.prayer=name;grid.append(row);}
  const next=getNextPrayer(data,Date.parse('2026-12-09T06:15:20Z'));
  assert.equal(next.seconds,22480);
  updatePrayerPanel({store:{state:data},next,wall:{date:data.prayerDate,seconds:22520}});
  assert.match(document.getElementById('peek-countdown').textContent,/6 sa 14 dk 40 sn/);
  assert.equal(grid.querySelector('.prayer-current').dataset.prayer,'Sabah');
  assert.equal(document.querySelectorAll('.prayer-kerahat').length,3);
  const cursor=document.querySelector('.prayer-now');
  lang='en';updatePrayerPanel({store:{state:data},next,wall:{date:data.prayerDate,seconds:28000}});
  assert.equal(grid.querySelector('.prayer-current'),null,'sunrise to noon is not marked as Fajr');
  assert.equal(document.querySelector('.prayer-now'),cursor,'timeline retained across ticks');
  assert.match(document.getElementById('peek-upcoming').textContent,/Dhuhr/);
  updatePrayerPanel({store:{state:data},next:null,wall:{date:'2026-12-10',seconds:100}});
  assert.equal(document.querySelector('.prayer-now'),null);
  assert.equal(grid.querySelector('[data-status]'),null);
  assert.equal(document.getElementById('peek-progress').hidden,true);
  assert.equal(document.getElementById('peek-countdown').textContent,'—');
  data.prayerTomorrow={date:'2026-12-10',times:{Sabah:'05:31'}};
  const tomorrow=getNextPrayer(data,Date.parse('2026-12-09T23:59:50Z'));
  assert.equal(tomorrow.tomorrow,true);assert.equal(tomorrow.seconds,19870);
 } finally {dom.window.close();globalThis.document=oldDocument;globalThis.window=oldWindow;}
});
