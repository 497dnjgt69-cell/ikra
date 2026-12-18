import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore,migrateState} from '../js/services/store.js';
import {createFocusTimer} from '../js/services/focus-timer.js';
import {fresh} from '../js/core/default-state.js';

test('returning from Flashcards to the existing focus mode does not reset the active session',()=>{
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const store=createStore({storage,now:()=>1000});
  const timer=createFocusTimer({store,access:{require(){}},now:()=>1000});
  store.update(d=>{d.subjects=['Anatomy'];d.subject='Anatomy';});
  timer.start();const end=store.state.timer.endAt;
  store.update(d=>{d.flashcardsView=true;});
  timer.changeMode('focus');
  assert.equal(store.state.flashcardsView,false);
  assert.equal(store.state.timer.running,true);
  assert.equal(store.state.timer.endAt,end);
  store.update(d=>{d.flashcardsView=true;});
  timer.changeMode('clock');assert.equal(store.state.flashcardsView,false);assert.equal(store.state.clockView,true);
  assert.equal(store.state.timer.running,true);
});
test('restored application state does not unexpectedly open Flashcards',()=>{
 const value=fresh();value.flashcardsView=true;
 assert.equal(migrateState(value).flashcardsView,false);
});
