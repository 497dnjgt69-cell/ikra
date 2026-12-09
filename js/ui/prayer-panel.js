import { bilingual, t, localizedText } from '../i18n/bindings.js';
const order = ['Sabah','Güneş','Öğle','İkindi','Akşam','Yatsı'];
const seconds = time => /^([01]\d|2[0-3]):[0-5]\d$/.test(time || '') ? (+time.slice(0,2)*60 + +time.slice(3))*60 : null;
export function prayerIcon(name) {
  const path = name==='Yatsı' ? '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>' :
    ['Sabah','Güneş','Akşam'].includes(name) ? '<path d="M7 17a5 5 0 0 1 10 0M2 17h20M4 21h16M12 3v4M4 9l2 2M20 9l-2 2"/>' :
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M19 19l-1.5-1.5M5 19l1.5-1.5M19 5l-1.5 1.5"/>';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}
export function updatePrayerPanel({store, next, wall}) {
  const panel=document.getElementById('prayer-peek');
  if(!panel?.querySelector('#peek-countdown'))return;
  const set=(id,render)=>localizedText(document.getElementById(id),render);
  const current=store.state.prayerDate===wall.date;
  const entries=order.map(name=>({name,time:store.state.prayerTimes[name],at:seconds(store.state.prayerTimes[name])}));
  const valid=entries.filter(p=>p.at!==null);
  const prior=current ? valid.filter(p=>p.at<=wall.seconds).at(-1) : null;
  const following=prior ? valid.find(p=>p.at>wall.seconds) : null;
  // Sunrise ends Fajr; the daylight interval before Dhuhr is not a prayer.
  const active=prior && prior.name!=='Güneş' ? prior : null;
  panel.classList.toggle('has-next-prayer',!!next);
  set('peek-eyebrow',()=>next?.tomorrow ? bilingual('YARIN · SIRADAKİ VAKİT','TOMORROW · NEXT PRAYER') : bilingual('SIRADAKİ VAKİT','NEXT PRAYER'));
  set('peek-upcoming',()=>next ? `${t(next.name)}  ${next.time}` : bilingual('Vakit bilgisi bekleniyor','Waiting for prayer times'));
  const remaining=next?.seconds ?? (next?.minutes||0)*60;
  set('peek-countdown',()=>next ? `${Math.floor(remaining/3600)} ${bilingual('sa','h')} ${String(Math.floor(remaining%3600/60)).padStart(2,'0')} ${bilingual('dk','m')} ${String(remaining%60).padStart(2,'0')} ${bilingual('sn','s')}` : '—');
  const end=following?.at ?? (next?.tomorrow ? seconds(next.time)+86400 : null);
  const percent=prior && end!==null && end>prior.at ? Math.min(100,Math.max(0,(wall.seconds-prior.at)/(end-prior.at)*100)) : null;
  set('peek-progress-label',()=>percent===null ? '' : `${t(prior.name)} · ${bilingual('vakit akışı','time interval')}`);
  const progress=document.getElementById('peek-progress');progress.hidden=percent===null;progress.value=percent||0;
  progress.setAttribute('aria-label',bilingual('Vakit ilerlemesi','Time interval progress'));
  progress.setAttribute('aria-valuetext',percent===null ? '' : t(prior.name));
  for(const row of panel.querySelectorAll('#peek-times .prayer')) {
    const name=row.dataset.prayer;
    row.classList.toggle('prayer-current',name===active?.name);
    row.classList.toggle('prayer-past',current && seconds(store.state.prayerTimes[name])!==null && seconds(store.state.prayerTimes[name])<wall.seconds && name!==active?.name);
    const status=name===active?.name ? bilingual('Şu an','Now') : name===next?.name&&!next.tomorrow ? bilingual('Sıradaki','Next') : '';
    if(status)row.dataset.status=status;else delete row.dataset.status;
  }
  const timeline=document.getElementById('peek-timeline');
  // Rebuild only when the schedule changes, not on every timer tick.
  const signature=JSON.stringify([current,store.state.prayerTimes]);
  if(timeline.dataset.schedule!==signature) {
    timeline.dataset.schedule=signature;timeline.replaceChildren();
    if(current) {
      for(const p of valid){const mark=document.createElement('i');mark.className='prayer-tick';mark.style.left=(p.at/86400*100)+'%';timeline.append(mark);}
      for(const [name,offset,length] of [['Güneş',0,45],['Öğle',-10,10],['Akşam',-45,45]]) {
        const at=seconds(store.state.prayerTimes[name]);if(at===null||at+offset*60<0||at+(offset+length)*60>86400)continue;
        const span=document.createElement('i');span.className='prayer-kerahat';span.style.left=((at+offset*60)/86400*100)+'%';span.style.width=(length/1440*100)+'%';timeline.append(span);
      }
      const cursor=document.createElement('i');cursor.className='prayer-now';timeline.append(cursor);
    }
  }
  const cursor=timeline.querySelector('.prayer-now');if(cursor)cursor.style.left=(wall.seconds/86400*100)+'%';
  timeline.hidden=!current;
  set('peek-timeline-key',()=>current ? bilingual('Kerahat · yaklaşık','Kerahat · approximate') : bilingual('Güncel vakitleri getir','Refresh prayer times'));
}
