import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {fresh} from '../js/core/default-state.js';
import {createTimerControls} from '../js/ui/timer-controls.js';
import {createTimerView} from '../js/ui/timer.js';
import {createFocusTimer} from '../js/services/focus-timer.js';

test('compact controls retain timer actions, show finish only for a session, and dismiss accessibly',()=>{
 const dom=new JSDOM(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'));
 const old={document:globalThis.document,window:globalThis.window};
 globalThis.document=dom.window.document;globalThis.window=dom.window;
 let controls,lang='tr',now=Date.parse('2026-12-09T12:00:00Z');
 window.ikraLanguage=()=>lang;window.ikraT=s=>s;
 try {
  const $=s=>document.querySelector(s);
  for(const id of ['finish-stopwatch','mini-player-open']){const b=document.createElement('button');b.id=id;$('.controls').append(b);}
  const store={state:{...fresh(),subject:'ANATOMI'},update(fn){fn(this.state);},previewTimer(key,fn){fn(this.state[key]);}};
  const focus=createFocusTimer({store,access:{require(){}},now:()=>now});
  $('#start').onclick=()=>focus.start();$('#finish-stopwatch').onclick=()=>focus.finish();$('#reset').onclick=()=>focus.reset();$('#skip').onclick=()=>focus.skip();
  let miniClicks=0;$('#mini-player-open').onclick=()=>miniClicks++;
  const view=createTimerView({store});controls=createTimerControls({store});
  const render=()=>{view.render();document.dispatchEvent(new window.Event('focus-render'));};
  render();assert.equal($('#finish-stopwatch').classList.contains('hidden'),true);
  assert.equal($('#timer-more-actions').children.length,3);
  assert.equal($('#start').parentElement.className,'timer-main-actions');
  $('#start').click();render();assert.equal(store.state.timer.running,true);
  assert.equal($('#finish-stopwatch').classList.contains('hidden'),false);
  now+=60000;$('#start').click();render();assert.equal(store.state.timer.running,false);
  assert.equal($('#finish-stopwatch').classList.contains('hidden'),false);
  $('#finish-stopwatch').click();render();assert.equal(store.state.sessions.at(-1).seconds,60);
  assert.equal($('#finish-stopwatch').classList.contains('hidden'),true);
  const more=$('#timer-more');more.open=true;$('#mini-player-open').click();assert.equal(miniClicks,1);assert.equal(more.open,false);
  more.open=true;document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(more.open,false);assert.equal(document.activeElement,$('#timer-more-toggle'));
  more.open=true;document.body.dispatchEvent(new window.Event('pointerdown',{bubbles:true}));assert.equal(more.open,false);
  lang='en';document.dispatchEvent(new window.Event('ikra-language'));assert.equal($('#skip span').textContent,'Take a break');
  focus.setStyle('stopwatch');render();assert.equal($('#skip').classList.contains('hidden'),true);assert.equal($('#finish-stopwatch').classList.contains('hidden'),true);
  $('#start').click();now+=30000;$('#start').click();render();assert.equal($('#finish-stopwatch').classList.contains('hidden'),false);
  more.open=true;$('#reset').click();render();assert.equal(more.open,false);assert.equal($('#finish-stopwatch').classList.contains('hidden'),true);
  store.state.clockView=true;more.open=true;render();assert.equal(more.hidden,true);assert.equal(more.open,false);
 } finally {controls?.dispose();dom.window.close();globalThis.document=old.document;globalThis.window=old.window;}
});
