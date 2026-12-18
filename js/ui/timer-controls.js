import { bilingual, localizedText, localizedAttribute } from '../i18n/bindings.js';

export function createTimerControls({store}) {
  const controls=document.querySelector('.hero > .controls');
  const start=document.getElementById('start');
  const finish=document.getElementById('finish-stopwatch');
  const main=document.createElement('div');main.className='timer-main-actions';
  const more=document.createElement('details');more.id='timer-more';
  const toggle=document.createElement('summary');toggle.id='timer-more-toggle';
  toggle.setAttribute('aria-controls','timer-more-actions');
  toggle.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  localizedAttribute(toggle,'aria-label',()=>bilingual('Diğer işlemler','More actions'));
  const actions=document.createElement('div');actions.id='timer-more-actions';
  const items=[['reset',()=>bilingual('Sıfırla','Reset')],['skip',()=>bilingual(store.state.mode==='focus'?'Molaya geç':'Odağa dön',store.state.mode==='focus'?'Take a break':'Back to focus')],['mini-player-open',()=>bilingual('Mini pencere','Mini window')]];
  for(const [id,label] of items) {
    const button=document.getElementById(id);if(!button)continue;
    const text=document.createElement('span');localizedText(text,label);button.append(text);
    localizedAttribute(button,'aria-label',label);
    actions.append(button);
  }
  more.append(toggle,actions);main.append(start,more);controls.append(main,finish);
  function close(restore=false){more.open=false;toggle.setAttribute('aria-expanded','false');if(restore)toggle.focus({preventScroll:true});}
  function sync(){
    const d=store.state;
    more.hidden=!!(d.clockView||d.prayerView||d.prayerHub||d.memoView||d.flashcardsView);
    if(more.hidden)close();
    // The controller still owns action handlers and visibility (including stopwatch skip).
    for(const [id,label] of items) {
      const button=document.getElementById(id);if(!button)continue;
      localizedText(button.querySelector('span'),label);
      localizedAttribute(button,'aria-label',label);
    }
  }
  const outside=e=>{if(!more.contains(e.target))close();};
  const key=e=>{if(e.key==='Escape'&&more.open){e.preventDefault();e.stopPropagation();close(true);}};
  const action=e=>{const button=e.target.closest('button');if(button)close(button.id!=='mini-player-open');};
  const toggled=()=>toggle.setAttribute('aria-expanded',String(more.open));
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);
  actions.addEventListener('click',action);more.addEventListener('toggle',toggled);
  document.addEventListener('focus-render',sync);document.addEventListener('ikra-language',sync);
  sync();toggled();
  return {dispose(){document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);document.removeEventListener('focus-render',sync);document.removeEventListener('ikra-language',sync);actions.removeEventListener('click',action);more.removeEventListener('toggle',toggled);}};
}

