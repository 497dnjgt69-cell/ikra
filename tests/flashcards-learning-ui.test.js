import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createFlashcards} from '../js/ui/flashcards.js';
import {newCollection,makeDeck,makeCard,cardVariants} from '../js/core/flashcards.js';
import {createStore} from '../js/services/store.js';

test('medical learning UI: specialist editor, knowledge map, exam and mistake review',async()=>{
 const dom=new JSDOM('<html lang="en"><body><div id="modes"></div><section class="hero"></section></body></html>',{url:'https://example.test'});
 globalThis.window=dom.window;globalThis.document=dom.window.document;
 window.ikraLanguage=()=> 'en';window.confirm=()=>true;
 let state=newCollection();const d=makeDeck('ANAT 100');state.decks.push(d);
 const a=makeCard({deckId:d.id,front:'Name the organ',back:'Heart'}),b=makeCard({deckId:d.id,front:'Name the bone',back:'Humerus',parentId:a.id});
 state.cards.push(a,b,...cardVariants({deckId:d.id,type:'anatomy',front:'Region?',media:[{kind:'image',side:'front',url:'https://example.test/anatomy.png'}],masks:[{x:.1,y:.1,w:.3,h:.3,label:'Region A'}]}));
 const repository={read:async()=>structuredClone(state),mutate:async fn=>{const draft=structuredClone(state),result=fn(draft);state=draft;return {state:structuredClone(state),result};},media:async()=>null,close:async()=>{}};
 const store=createStore({storage:window.localStorage}),app=createFlashcards({store,repository});
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 const click=async label=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent===label);assert.ok(x,label);x.click();await tick();};
 const field=label=>{const x=[...document.querySelectorAll('.fc-field')].find(x=>x.querySelector('label')?.textContent===label||x.firstElementChild?.textContent===label);assert.ok(x,label);return x.querySelector('input,textarea,select');};
 try{
  await click('Cards');await click('Knowledge map');assert.ok(document.querySelector('.fc-network-graph').textContent.includes('Name the bone'));
  await click('Decks');await click('Study modes');assert.ok(document.querySelector('.fc-mode-grid').textContent.includes('Practical exam'));
  const date=document.querySelector('input[type=date]');date.value=date.min;date.dispatchEvent(new window.Event('input',{bubbles:true}));await click('Save plan & study');assert.equal(state.plans.length,1);await click('End session');
  await click('Exam builder');field('Question format').value='short';field('Question count (1–100)').value='1';await click('Build exam');
  const response=document.querySelector('.fc-exam-controls textarea');response.value='Wrong answer';response.dispatchEvent(new window.Event('input',{bubbles:true}));await click('Check answer');await click('Incorrect');await click('Finish exam');
  assert.equal(state.exams[0].correct,0);assert.equal(state.examMisses.length,1);assert.equal(state.history.length,0);
  await click('Practice mistakes');await click('Show answer · Space');await click('I know this now');assert.equal(state.examMisses.length,0);await click('Back to decks');
  await click('+ Add card');field('Card type').value='mechanism';field('Card type').dispatchEvent(new window.Event('change',{bubbles:true}));
  field('Front / question').value='**Mechanism?** <script>bad</script>';field('Steps / findings · one per line').value='First\nSecond';
  await click('Preview');assert.equal(document.querySelector('.fc-preview-content strong').textContent,'Mechanism?');assert.equal(document.querySelector('.fc-preview-content script'),null);
  document.querySelector('.fc-card-editor').dispatchEvent(new window.Event('submit',{cancelable:true}));await tick();
  assert.equal(state.cards.at(-1).type,'mechanism');assert.deepEqual(state.cards.at(-1).steps,['First','Second']);
 }finally{app.dispose();dom.window.close();delete globalThis.document;delete globalThis.window;}
});
