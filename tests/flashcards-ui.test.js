import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createFlashcards} from '../js/ui/flashcards.js';
import {newCollection} from '../js/core/flashcards.js';
import {createStore} from '../js/services/store.js';
import {createFocusTimer} from '../js/services/focus-timer.js';

test('flashcards UI creates a deck and card, reveals safe text, reviews and undoes',async()=>{
 const dom=new JSDOM('<html lang="en"><body><div id="modes"></div><section class="hero"></section></body></html>',{url:'https://example.test'});
 globalThis.window=dom.window;globalThis.document=dom.window.document;
 window.ikraLanguage=()=> 'en';window.confirm=()=>true;
 if(!dom.window.HTMLDialogElement.prototype.showModal)dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 if(!dom.window.HTMLDialogElement.prototype.close)dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new window.Event('close'));};
 let state=newCollection();
 const repository={read:async()=>structuredClone(state),mutate:async fn=>{const draft=structuredClone(state),result=fn(draft);state=draft;return {state:structuredClone(state),result};},media:async()=>null,close:async()=>{}};
 const store=createStore({storage:window.localStorage});
 const focus=createFocusTimer({store,access:{require(){}},now:()=>1000});
 store.update(d=>{d.subjects=['Anatomy'];d.subject='Anatomy';d.memoView=true;});focus.start();const end=store.state.timer.endAt;
 const app=createFlashcards({store,repository});
 const click=async text=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent===text);assert.ok(x,text);x.click();await new Promise(resolve=>setImmediate(resolve));};
 const submit=async()=>{document.querySelector('.fc-hub form').dispatchEvent(new window.Event('submit',{cancelable:true}));await new Promise(resolve=>setImmediate(resolve));};
 try{
  await click('Cards');assert.equal(document.querySelector('.hero #flashcards-hub').hidden,false);assert.equal(document.querySelector('#flashcards-hub').tagName,'SECTION');assert.equal(document.querySelector('dialog'),null);assert.equal(store.state.memoView,false);assert.equal(store.state.flashcardsView,true);assert.equal(store.state.timer.endAt,end);
  // First card automatically routes through deck creation.
  await click('+ Add card');document.querySelector('.fc-hub input[type=text]').value='Anatomy';await submit();
  assert.equal(state.decks[0].name,'Anatomy');
  const fields=document.querySelectorAll('.fc-card-editor textarea');fields[0].value='What is a cell?';fields[1].value='<img src=x onerror=alert(1)>';await submit();
  assert.equal(state.cards.length,1);
  focus.changeMode('focus');assert.equal(document.querySelector('#flashcards-hub').hidden,true);assert.equal(store.state.timer.endAt,end);await click('Cards');assert.equal(document.querySelector('#flashcards-hub').hidden,false);
  await click('Decks');await click('Start review →');assert.ok(document.querySelector('.fc-study-card').textContent.includes('What is a cell?'));
  assert.ok(document.querySelector('.fc-question'));assert.ok(document.querySelector('.fc-study-aside .fc-key-list'));
  await click('Show answer · Space');assert.ok(document.querySelector('.fc-answer'));assert.equal(document.querySelectorAll('.fc-study-card img').length,0);assert.ok(document.querySelector('.fc-study-card').textContent.includes('onerror'));
  document.querySelector('.fc-grade.easy').click();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(state.history.length,1);assert.equal(state.cards[0].stage,'review');
  await click('Undo last review');assert.equal(state.history.length,0);assert.equal(state.cards[0].stage,'new');
  await click('End session');await click('Browse');assert.equal(document.querySelectorAll('.fc-table-row').length,1);
 }finally{app.dispose();dom.window.close();delete globalThis.document;delete globalThis.window;}
});

