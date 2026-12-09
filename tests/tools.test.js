import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {normalizeTools,MAX_POINTS} from '../js/core/tools.js';
import {createStore} from '../js/services/store.js';
import {createBackup} from '../js/services/backup.js';
import {createTools} from '../js/ui/tools.js';
import {cleanNoteHTML} from '../js/ui/tools-note.js';

test('tool imports bound drawing data and preserve note/checklist content through backup',()=>{
 const clean=normalizeTools({noteHtml:'<b>Read</b>',todos:[{text:'Review',done:true},null],strokes:[{color:'invalid',width:99,points:[[.2,.3],[Infinity,0],[-1,.2]]}]});
 assert.deepEqual(clean.todos,[{text:'Review',done:true}]);assert.equal(clean.strokes[0].points.length,1);assert.equal(clean.strokes[0].width,4);
 const large=normalizeTools({strokes:Array.from({length:400},()=>({points:Array.from({length:1600},()=>[.2,.4])}))});assert.ok(large.strokes.reduce((n,s)=>n+s.points.length,0)<=MAX_POINTS);
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
 const store=createStore({storage});store.update(d=>{d.tools=clean;});
 const backup=createBackup({store,access:{require(){}},focus:{settle(){}},prayer:{settle(){}}});
 const payload=backup.export();store.update(d=>{d.tools=normalizeTools(null);});backup.restore(payload);
 assert.deepEqual(store.state.tools,clean);assert.deepEqual(createStore({storage}).state.tools,clean);
});

test('floating tools save notes and drawing, keep panels independent, undo and reopen safely',()=>{
 const dom=new JSDOM('<body></body>',{url:'https://ikra.test'}),w=dom.window;
 const globals=['window','document','innerWidth','innerHeight','requestAnimationFrame','cancelAnimationFrame'];const old=new Map(globals.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,value] of Object.entries({window:w,document:w.document,innerWidth:1200,innerHeight:900,requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}}))Object.defineProperty(globalThis,k,{value,writable:true,configurable:true});
 let lang='tr';w.ikraLanguage=()=>lang;w.ikraT=x=>x;w.confirm=()=>true;
 const ctx={save(){},restore(){},clearRect(){},drawImage(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},fillRect(){}};
 w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.HTMLElement.prototype.setPointerCapture=function(id){this.capture=id;};w.HTMLElement.prototype.hasPointerCapture=function(id){return this.capture===id;};w.HTMLElement.prototype.releasePointerCapture=function(){this.capture=null;};
 const mem=new Map(),store=createStore({storage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}});let tools;
 const $=s=>w.document.querySelector(s);
 const pointer=(target,type,x,y)=>{const e=new w.Event(type,{bubbles:true,cancelable:true});Object.assign(e,{clientX:x,clientY:y,button:0,pointerId:1});target.dispatchEvent(e);};
 try{
  tools=createTools({store});
  $('[data-tool=note]').click();assert.equal($('#tools-note').hidden,false);
  const editor=$('.tools-note-editor');editor.innerHTML='<b>Study</b><script>alert(1)</script><img src=x onerror=alert(1)><s>Done</s>';editor.dispatchEvent(new w.Event('input',{bubbles:true}));
  $('.tools-todo-add input').value='Read anatomy';$('.tools-todo-add').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  const check=$('.tools-todo input[type=checkbox]');check.checked=true;check.dispatchEvent(new w.Event('change',{bubbles:true}));
  $('[data-tool=board]').click();assert.equal($('#tools-note').hidden,false);assert.equal($('#tools-board').hidden,false);
  const board=$('canvas.tools-chalkboard');board.getBoundingClientRect=()=>({left:0,top:0,width:1000,height:600});
  pointer(board,'pointerdown',100,100);pointer(board,'pointermove',200,160);pointer(board,'pointerup',240,180);
  w.dispatchEvent(new w.Event('pagehide'));assert.equal(store.state.tools.strokes.length,1);assert.equal(store.state.tools.todos[0].done,true);assert.equal(store.state.tools.noteHtml,'<b>Study</b><s>Done</s>');
  $('#tools-board button[aria-label="Geri al"]').click();w.dispatchEvent(new w.Event('pagehide'));assert.equal(store.state.tools.strokes.length,0);
  $('#tools-board button[aria-label="Yinele"]').click();w.dispatchEvent(new w.Event('pagehide'));assert.equal(store.state.tools.strokes.length,1);
  $('#tools-board button[aria-label="Silgi"]').click();pointer(board,'pointerdown',200,100);pointer(board,'pointerup',240,120);w.dispatchEvent(new w.Event('pagehide'));assert.equal(store.state.tools.strokes[1].erase,true);
  const source=store.state.tools.strokes;$('#tools-board button[aria-label="Tahtayı temizle"]').click();$('#tools-board button[aria-label="Geri al"]').click();w.dispatchEvent(new w.Event('pagehide'));assert.deepEqual(store.state.tools.strokes,source);
  $('#tools-note button[aria-label="Küçült / genişlet"]').click();assert.equal($('#tools-note').classList.contains('is-minimized'),true);
  $('#tools-note button[aria-label="Paneli kapat"]').click();assert.equal($('#tools-note').hidden,true);assert.equal($('#tools-board').hidden,false);
  $('[data-tool=note]').click();assert.equal($('#tools-note').classList.contains('is-minimized'),false);assert.match(editor.textContent,/Study/);
  tools.dispose();tools=createTools({store});$('[data-tool=note]').click();assert.equal($('.tools-todo input[type=checkbox]').checked,true);
  store.replace({...store.state,tools:{noteHtml:'Imported',todos:[],strokes:[]}});assert.equal($('.tools-note-editor').textContent,'Imported');
  assert.equal(cleanNoteHTML('<a href="javascript:alert(1)">text</a><svg onload=x><script>x</script></svg><div style="color:red">ok</div>'), 'text<div>ok</div>');
 }finally{tools?.dispose();dom.window.close();for(const [k,v] of old){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}}
});
