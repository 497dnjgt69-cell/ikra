import {bilingual as b,localizedText,localizedAttribute} from '../i18n/bindings.js';
// Only formatting tags are restored. Imported/pasted HTML never supplies attributes or scripts.
export function cleanNoteHTML(html,doc=document) {
 const input=doc.createElement('template');input.innerHTML=html;
 const output=doc.createElement('div');
 const allowed=new Set(['B','STRONG','I','EM','S','STRIKE','U','P','DIV','BR','UL','OL','LI']);
 function copy(source,target){
  for(const node of source.childNodes){
   if(node.nodeType===3)target.append(doc.createTextNode(node.textContent));
   else if(node.nodeType===1){
    const tag=node.tagName.toUpperCase();
    if(['SCRIPT','STYLE','IFRAME','OBJECT','SVG','MATH'].includes(tag))continue;
    if(allowed.has(tag)){const el=doc.createElement(node.tagName.toLowerCase());copy(node,el);target.append(el);}
    else copy(node,target);
   }
  }
 }
 copy(input.content,output);return output.innerHTML;
}
export function createNote({body,getData,change,status}) {
 const toolbar=document.createElement('div');toolbar.className='tools-format';toolbar.setAttribute('role','group');
 localizedAttribute(toolbar,'aria-label',()=>b('Yazı biçimi','Text formatting'));
 const editor=document.createElement('div');editor.className='tools-note-editor';editor.contentEditable='true';editor.setAttribute('role','textbox');editor.setAttribute('aria-multiline','true');editor.dataset.userText='';editor.spellcheck=true;
 localizedAttribute(editor,'aria-label',()=>b('Notun','Your note'));localizedAttribute(editor,'data-placeholder',()=>b('Aklındakileri buraya bırak…','Leave a thought here…'));
 let range=null;
 const remember=()=>{const s=window.getSelection();if(s?.rangeCount&&editor.contains(s.anchorNode)&&editor.contains(s.focusNode))range=s.getRangeAt(0).cloneRange();};
 const persist=()=>{change(d=>{d.noteHtml=cleanNoteHTML(editor.innerHTML);});};
 const commands=[['bold','B','Kalın','Bold'],['italic','I','İtalik','Italic'],['strikeThrough','S','Üstü çizili','Strikethrough'],['insertUnorderedList','•','Madde listesi','Bullet list']];
 for(const [cmd,text,tr,en] of commands){
  const button=document.createElement('button');button.type='button';button.textContent=text;button.dataset.command=cmd;
  localizedAttribute(button,'aria-label',()=>b(tr,en));localizedAttribute(button,'title',()=>b(tr,en));
  button.onpointerdown=e=>{e.preventDefault();remember();};
  button.onclick=()=>{editor.focus();const selection=window.getSelection();if(range&&editor.contains(range.commonAncestorContainer)){selection.removeAllRanges();selection.addRange(range);}if(typeof document.execCommand==='function'){document.execCommand(cmd,false);remember();persist();}};
  toolbar.append(button);
 }
 editor.oninput=()=>{remember();persist();};editor.onkeyup=remember;editor.onmouseup=remember;editor.onblur=remember;
 editor.onpaste=e=>{e.preventDefault();const text=e.clipboardData?.getData('text/plain')||'';editor.focus();const selection=window.getSelection();if(selection?.rangeCount&&editor.contains(selection.anchorNode)){const r=selection.getRangeAt(0);r.deleteContents();const node=document.createTextNode(text);r.insertNode(node);r.setStartAfter(node);r.collapse(true);selection.removeAllRanges();selection.addRange(r);persist();}};
 editor.ondrop=e=>e.preventDefault();
 const title=document.createElement('h3');localizedText(title,()=>b('Yapılacaklar','To-do list'));
 const list=document.createElement('div');list.className='tools-todos';
 const form=document.createElement('form');form.className='tools-todo-add';
 const input=document.createElement('input');input.maxLength=500;input.dataset.userText='';localizedAttribute(input,'placeholder',()=>b('Bir görev ekle…','Add a task…'));localizedAttribute(input,'aria-label',()=>b('Yeni görev','New task'));
 const add=document.createElement('button');add.type='submit';add.textContent='+';localizedAttribute(add,'aria-label',()=>b('Görev ekle','Add task'));form.append(input,add);
 form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;if(getData().todos.length>=100){status(b('Bir notta en fazla 100 görev olabilir.','A note can hold up to 100 tasks.'));return;}change(d=>d.todos.push({text,done:false}));input.value='';renderTasks();input.focus();};
 function renderTasks(){
  list.replaceChildren();getData().todos.forEach((todo,index)=>{
   const row=document.createElement('div');row.className='tools-todo'+(todo.done?' is-done':'');
   const check=document.createElement('input');check.type='checkbox';check.checked=todo.done;localizedAttribute(check,'aria-label',()=>b('Tamamlandı: ','Completed: ')+todo.text);
   const text=document.createElement('input');text.type='text';text.value=todo.text;text.maxLength=500;text.dataset.userText='';localizedAttribute(text,'aria-label',()=>b('Görev metni','Task text'));
   check.onchange=()=>{change(d=>{d.todos[index].done=check.checked;});row.classList.toggle('is-done',check.checked);};
   text.oninput=()=>change(d=>{d.todos[index].text=text.value;});
   const remove=document.createElement('button');remove.type='button';remove.textContent='×';localizedAttribute(remove,'aria-label',()=>b('Görevi sil','Delete task'));
   remove.onclick=()=>{change(d=>d.todos.splice(index,1));renderTasks();(list.children[index]?.querySelector('button')||input).focus();};
   row.append(check,text,remove);list.append(row);
  });
 }
 body.append(toolbar,editor,title,list,form);
 function refresh(){editor.innerHTML=cleanNoteHTML(getData().noteHtml);range=null;renderTasks();}
 refresh();return {refresh,focus:()=>editor.focus()};
}
