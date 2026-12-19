import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createStore} from '../js/services/store.js';
import {createSettings} from '../js/services/settings.js';
import initializeProgressWidget from '../js/ui/progress-widget.js';

test('Academic Folio is an opt-in, persistent theme and can be switched back',()=>{
 const dom=new JSDOM('<html lang="en"><body><div class="activity-mini"></div><div class="dock"><button id="peek-toggle"></button></div><select id="theme"><option value="neumorphism">Light</option><option value="academic">Academic Folio</option><option value="dark">Dark</option></select></body></html>',{url:'https://ikra.test'});
 const previous={window:globalThis.window,document:globalThis.document,Event:globalThis.Event};
 globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.Event=dom.window.Event;window.ikraLanguage=()=> 'en';
 try {
  const storage=window.localStorage,store=createStore({storage}),settings=createSettings({store,access:{require(){}}});
  const select=document.querySelector('#theme');
  const draw=()=>{document.body.dataset.theme=store.state.theme;select.value=store.state.theme;document.dispatchEvent(new window.Event('focus-render'));};
  select.addEventListener('change',()=>{settings.setTheme(select.value);draw();});
  initializeProgressWidget();
  const choice=document.querySelector('[data-theme-choice="academic"]');
  assert.equal(store.state.theme,'neumorphism');
  document.querySelector('.theme-toggle').click();choice.click();
  assert.equal(store.state.theme,'academic');
  assert.equal(choice.getAttribute('aria-pressed'),'true');
  assert.equal(document.body.dataset.theme,'academic');
  assert.equal(createStore({storage}).state.theme,'academic');
  document.querySelector('.theme-toggle').click();document.querySelector('[data-theme-choice="dark"]').click();
  assert.equal(store.state.theme,'dark');
  assert.equal(choice.getAttribute('aria-pressed'),'false');
 } finally {dom.window.close();Object.assign(globalThis,previous);}
});
