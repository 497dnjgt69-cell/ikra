import { bilingual as b, localizedText } from '../i18n/bindings.js';
import { DAY, RATINGS, TYPES, uid, newCollection, makeDeck, deckTree, descendants, deckPath, cardVariants, question, answer, normalizeAnswer, freshSchedule, schedule, queueFor, summary, reviewCard, undoReview, formatInterval, historySeries, forecast, safeMediaURL, parseDelimited, tomorrow, clozeGroups, clozeText, makeCard, deckOptions } from '../core/flashcards.js';
import { STUDY_MODES, EXAM_FORMATS, studyQueue, examPlan, buildExam, examAnswer, recordExam, knowledgeAnalytics, linkedCards, isVisual } from '../core/flashcards-learning.js';
import { makeFlashcardRepository, mediaKind, MAX_MEDIA, makeBackup, parseBackup } from '../services/flashcards.js';

export function createFlashcards({store,repository=makeFlashcardRepository()}={}){
  const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
  const add=(parent,...children)=>{parent.append(...children.filter(Boolean));return parent;};
  const button=(label,fn,cls='fc-button')=>{const x=el('button',label,cls);x.type='button';x.onclick=()=>run(fn);return x;};
  const tr=()=>document.documentElement.lang!=='en';
  const icon=(s)=>el('span',s,'fc-symbol');
  const tab=el('button',undefined);tab.id='flashcards-tab';tab.type='button';tab.setAttribute('aria-pressed','false');tab.setAttribute('aria-controls','flashcards-hub');
  localizedText(tab,()=>b('Kartlar','Cards'));
  document.querySelector('#modes').append(tab);
  const root=el('section',undefined,'fc-hub');root.id='flashcards-hub';root.dataset.i18nManaged='';root.setAttribute('aria-label','IKRA Flashcards');root.hidden=true;
  document.querySelector('.hero').append(root);
  const shell=el('div',undefined,'fc-shell');root.append(shell);
  const status=el('div','','fc-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.hidden=true;root.append(status);
  let state=newCollection(),deckId=null,screen='home',filter='all',search='',selected=new Set(),session=null,lastReview=null,busy=false,disposed=false,editorDirty=false,detailId=null,urls=[],loaded=false,loading=null,needsRender=false,exam=null;
  const typeLabel=type=>({basic:b('Temel','Basic'),reverse:b('Çift yönlü','Two-way'),cloze:'Cloze',typed:b('Yazarak cevapla','Typed answer'),choice:b('Çoktan seçmeli','Multiple choice'),occlusion:b('Görsel maskeleme','Image occlusion'),anatomy:b('Anatomi tanımlama','Anatomy identification'),histology:b('Histoloji','Histology'),clinical:b('Klinik vaka','Clinical case'),mechanism:b('Mekanizma','Mechanism')})[type]||type;
  const modeLabel=mode=>({due:b('Günlük tekrar','Daily review'),cram:b('Serbest pratik','Free practice'),'exam-plan':b('Sınav hazırlığı','Exam preparation'),weak:b('Zorlandıklarım','Weak points'),rapid:b('Hızlı hatırlama','Rapid recall'),deep:b('Derin çalışma','Deep study'),practical:b('Görsel pratik','Practical exam'),mistakes:b('Sınav yanlışları','Exam mistakes')})[mode]||mode;
  const examLabel=format=>({mixed:b('Karışık','Mixed'),mcq:b('Çoktan seçmeli','Multiple choice'),tf:b('Doğru / yanlış','True / false'),short:b('Kısa cevap','Short answer'),image:b('Görsel tanımlama','Image identification'),clinical:b('Klinik vaka','Clinical case')})[format]||format;
  const stageLabel=c=>c.suspended?b('Askıda','Suspended'):c.buriedUntil>Date.now()?b('Bugün gizli','Buried'):({new:b('Yeni','New'),learning:b('Öğreniliyor','Learning'),relearning:b('Yeniden öğreniliyor','Relearning'),review:b('Tekrar','Review')})[c.stage];
  const currentDeck=()=>state.decks.find(d=>d.id===deckId);
  const cardById=id=>state.cards.find(c=>c.id===id);
  const scoped=()=>{const ids=descendants(state.decks,deckId);return state.cards.filter(c=>ids.has(c.deckId));};
  function notify(message,error=false){status.textContent=message;status.hidden=false;status.classList.toggle('error',error);}
  function clearStatus(){status.hidden=true;status.textContent='';}
  async function run(fn){if(disposed||busy)return;try{await fn();}catch(e){console.error('Flashcards',e);notify(b('İşlem tamamlanamadı: ','Could not complete: ')+(e?.message||e),true);}}
  async function mutate(fn,media=[]){
    if(busy)throw Error('Another save is in progress');
    busy=true;root.setAttribute('aria-busy','true');
    try{const result=await repository.mutate(s=>{const result=fn(s);const ids=new Set(s.cards.map(c=>c.id)),decks=new Set(s.decks.map(d=>d.id));for(const c of s.cards)if(c.links)c.links=c.links.filter(id=>ids.has(id)&&id!==c.id);if(s.examMisses)s.examMisses=s.examMisses.filter(id=>ids.has(id));if(s.plans)s.plans=s.plans.filter(p=>p.deckId===null||decks.has(p.deckId)).map(p=>({...p,covered:p.covered.filter(id=>ids.has(id))}));return result;},{media});state=result.state;return result.result;}
    finally{busy=false;root.removeAttribute('aria-busy');}
  }
  function releaseURLs(){for(const url of urls)URL.revokeObjectURL(url);urls=[];}
  function selectDeck(id){if(!leaveEditor())return;deckId=id;screen='home';selected.clear();session=null;render();}
  function leaveEditor(){if(editorDirty&&!window.confirm(b('Kaydedilmemiş değişikliklerden vazgeçilsin mi?','Discard unsaved changes?')))return false;editorDirty=false;return true;}
  function navigate(next){if(!leaveEditor())return;if(screen==='exam'&&next!=='examResult'&&exam&&!window.confirm(b('Tamamlanmamış sınavdan çıkılsın mı?','Leave the unfinished exam?')))return;screen=next;session=null;if(next!=='exam'&&next!=='examResult')exam=null;render();}
  function sync(){
    const active=!!store.state.flashcardsView&&!store.state.anatomyView,opening=active&&root.hidden;
    root.hidden=!active;document.body.classList.toggle('flashcards-active',!!store.state.flashcardsView);
    tab.classList.toggle('active',active);tab.setAttribute('aria-pressed',String(active));
    if(!active){root.querySelectorAll('audio,video').forEach(node=>node.pause());return;}
    if(!opening)return;
    // Keep an in-progress review or unsaved editor intact when visiting another IKRA mode.
    if(loaded){if(needsRender)render();return;}
    shell.replaceChildren(el('p',b('Kartlar yükleniyor…','Loading cards…'),'fc-loading'));
    if(!loading)loading=repository.read().then(data=>{
      if(disposed)return;state=data;loaded=true;if(deckId&&!currentDeck())deckId=null;render();
    }).catch(error=>{if(disposed)return;notify(b('Kartlar yüklenemedi. ','Could not load cards. ')+(error?.message||''),true);shell.replaceChildren(button(b('Tekrar dene','Try again'),()=>{root.hidden=true;sync();}));}).finally(()=>loading=null);
  }
  tab.onclick=()=>run(()=>store.update(d=>{d.flashcardsView=true;d.anatomyView=false;d.memoView=false;d.prayerHub=false;}));
  function header(){
    const row=el('header',undefined,'fc-header'),nav=el('nav',undefined,'fc-nav');
    nav.setAttribute('aria-label',b('Kart menüsü','Cards navigation'));
    for(const [key,label] of [['home',b('Desteler','Decks')],['browse',b('Kartlar','Browse')],['stats',b('İstatistik','Insights')]]){
      const x=button(label,()=>navigate(key));x.setAttribute('aria-current',screen===key?'page':'false');nav.append(x);
    }
    const more=el('details',undefined,'fc-more'),trigger=el('summary',b('Diğer','More'),'fc-button');trigger.setAttribute('aria-label',b('Diğer kart işlemleri','More card actions'));
    more.append(trigger,add(el('div',undefined,'fc-more-menu'),button(b('Bilgi ağı','Knowledge map'),()=>navigate('network')),button(b('Deneme sınavı','Exam builder'),()=>navigate('examSetup')),button(b('İçe aktar','Import'),()=>navigate('import')),button(b('Yedekle','Backup'),()=>navigate('backup'))));
    add(row,nav,more);return row;
  }
  function frame({side=true}={}){
    releaseURLs();shell.replaceChildren();if(side)shell.append(header());
    const main=el('div',undefined,'fc-main'+(side?'':' fc-study-main'));shell.append(main);return main;
  }
  function scopePicker(){
    const holder=el('div',undefined,'fc-scope'),x=select([['',b('Tüm desteler','All decks')],...deckTree(state.decks).map(d=>[d.id,deckPath(state.decks,d.id)])],deckId||'');
    x.setAttribute('aria-label',b('Deste filtresi','Deck filter'));x.onchange=()=>{deckId=x.value||null;selected.clear();render();};
    return add(holder,x);
  }
  function heading(main,title,sub,actions=[]){const top=el('div',undefined,'fc-heading'),words=el('div');add(words,el('h1',title),sub?el('p',sub):null);add(top,words,add(el('div',undefined,'fc-actions'),...actions));main.append(top);}
  const metric=(label,value,cls='')=>add(el('div',undefined,'fc-metric '+cls),el('strong',String(value)),el('span',label));
  function addCardAction(){return button(b('+ Yeni kart','+ Add card'),()=>state.decks.length?cardEditor():deckEditor(null,null,true),'fc-button fc-primary');}
  function home(){
    const m=frame(),s=summary(state,deckId),deck=currentDeck();
    if(deck)m.append(button(b('← Üst desteye dön','← Back to decks'),()=>selectDeck(deck.parentId||null),'fc-back'));
    heading(m,deck?.name||b('Flashcards','Flashcards'),deck?deckPath(state.decks,deckId):null,[addCardAction()]);
    const hero=el('section',undefined,'fc-hero'),left=el('div',undefined,'fc-review-info');
    add(left,el('strong',String(s.due),'fc-hero-number'),el('span',b('tekrara hazır kart','cards ready to review')));
    const actions=el('div',undefined,'fc-hero-actions'),start=button(b('Tekrara başla →','Start review →'),()=>startStudy('due'),'fc-button fc-primary');start.disabled=!s.due;
    const cram=button(b('Serbest pratik','Free practice'),()=>startStudy('cram'),'fc-button fc-quiet');cram.disabled=!scoped().some(c=>!c.suspended&&c.buriedUntil<=Date.now());
    add(actions,start,cram);add(hero,left,actions);m.append(hero);
    const counts=el('div',undefined,'fc-quick-counts');for(const [name,n] of [[b('Yeni','New'),s.new],[b('Öğreniliyor','Learning'),s.learning],[b('Tekrar','Review'),s.review]])counts.append(add(el('span'),el('strong',String(n)),el('span',name)));m.append(counts);
    const tools=el('div',undefined,'fc-learning-nav');
    tools.setAttribute('aria-label',b('Çalışma araçları','Study tools'));
    add(tools,button(b('Çalışma modları','Study modes'),()=>navigate('modes')),button(b('Bilgi ağı','Knowledge map'),()=>navigate('network')),button(b('Deneme sınavı','Exam builder'),()=>navigate('examSetup')));
    m.append(tools);
    const mistakes=studyQueue(state,deckId,'mistakes').length;
    if(mistakes){const row=button('',()=>startStudy('mistakes'),'fc-deck-card fc-smart-deck');add(row,el('div','', 'fc-folder'),add(el('div'),el('strong',b('Sınav yanlışları','Exam mistakes')),el('small',b('Akıllı tekrar destesi · orijinal kartlar','Smart review deck · original cards'))),el('strong',String(mistakes),'fc-count'));m.append(row);}
    const panel=el('section',undefined,'fc-deck-list'),top=el('div',undefined,'fc-list-heading');
    const title=el('h2',deck?b('Alt desteler','Subdecks'):b('Destelerin','Your decks'));
    const deckActions=add(el('div',undefined,'fc-actions'),deck?button(b('Ayarlar','Settings'),()=>deckEditor(deck),'fc-button fc-quiet'):null,button(deck?b('+ Alt deste','+ Branch'):b('+ Deste','+ Deck'),()=>deckEditor(null,deckId),'fc-button'));
    add(top,title,deckActions);panel.append(top);
    const decks=state.decks.filter(d=>d.parentId===deckId);
    for(const d of decks){
      const ds=summary(state,d.id),row=button('',()=>selectDeck(d.id),'fc-deck-card');
      add(row,el('span','▱','fc-folder'),add(el('div'),el('strong',d.name),el('small',ds.total+' '+b('kart','cards'))),el('span',ds.due+' '+b('hazır','due'),'fc-count'),el('span','›','fc-chevron'));panel.append(row);
    }
    if(!decks.length)panel.append(el('p',deck?b('Henüz alt deste yok.','No subdecks yet.'):b('İlk desteni oluştur ve kartlarını ekle.','Create your first deck and add cards.'),'fc-empty'));
    m.append(panel);
    if(!state.cards.length&&!state.decks.length)m.append(button(b('Örnek kartlarla dene','Try sample cards'),sample,'fc-button fc-quiet fc-sample'));
  }
  async function sample(){await mutate(s=>{const d=makeDeck(b('Örnek çalışma','Sample study'));s.decks.push(d);const branch=makeDeck(b('Öğrenme','Learning'),d.id);s.decks.push(branch);s.cards.push(...cardVariants({deckId:branch.id,type:'basic',front:b('Aktif hatırlama nedir?','What is active recall?'),back:b('Bilgiyi kaynağa bakmadan zihinden geri çağırma.','Retrieving information from memory without looking at the source.'),tags:['learning']}),...cardVariants({deckId:branch.id,type:'cloze',front:b('Aralıklı tekrar, çalışmayı {{c1::zamana yayar}}.','Spaced repetition distributes practice {{c1::over time}}.'),back:'',tags:['learning']}));deckId=d.id;});render();}
  function bars(series,label){
    const chart=el('div',undefined,'fc-bars'),max=Math.max(1,...series.map(x=>x.count));chart.setAttribute('aria-label',label);chart.setAttribute('role','img');
    for(const x of series){const col=el('div',undefined,'fc-barcol'),bar=el('div',undefined,'fc-bar');bar.style.height=Math.max(3,x.count/max*100)+'%';bar.title=x.key+': '+x.count;add(col,el('small',String(x.count)),add(el('div',undefined,'fc-bartrack'),bar),el('span',x.key.slice(8)));chart.append(col);}return chart;
  }
  function stats(){
    const m=frame(),s=summary(state,deckId);heading(m,b('İstatistikler','Insights'),null);m.append(scopePicker());
    m.append(add(el('div',undefined,'fc-metrics'),metric(b('Toplam kart','Total cards'),s.total),metric(b('Bugün tekrar','Reviews today'),s.reviewed),metric(b('Hatırlama','Recall'),s.recall===null?'—':s.recall+'%'),metric(b('Pekişmiş','Mature'),s.mastered)));
    m.append(add(el('section',undefined,'fc-panel'),el('h2',b('Son 14 gün · tekrarlar','Reviews · last 14 days')),bars(historySeries(state,deckId),b('Günlük tekrarlar','Daily reviews'))),add(el('section',undefined,'fc-panel'),el('h2',b('Önümüzdeki 7 gün · planlanan tekrar','Scheduled reviews · next 7 days')),bars(forecast(state,deckId),b('Planlanan tekrar','Scheduled reviews'))));
    const ids=descendants(state.decks,deckId),logs=state.history.filter(h=>ids.has(h.deckId)),ratings=add(el('section',undefined,'fc-panel'),el('h2',b('Tüm cevaplar','All ratings')));
    for(const r of RATINGS){const n=logs.filter(h=>h.rating===r).length;const track=el('div',undefined,'fc-rating-line'),meter=el('progress');meter.max=Math.max(logs.length,1);meter.value=n;add(track,el('span',ratingLabel(r)),meter,el('strong',String(n)));ratings.append(track);}m.append(ratings);
    const analysis=knowledgeAnalytics(state,deckId),knowledge=add(el('section',undefined,'fc-panel'),el('h2',b('Konu analizi','Knowledge analytics')),add(el('div',undefined,'fc-metrics'),metric(b('Çalışılan kart','Cards studied'),analysis.total.seen),metric(b('Bekleyen','Due'),analysis.total.due),metric(b('Zorlanılan','Weak'),analysis.total.weak),metric(b('Hatırlama','Recall'),analysis.recall===null?'—':analysis.recall+'%')));
    for(const row of analysis.rows){const line=el('div',undefined,'fc-topic-row'),meter=el('progress');meter.max=100;meter.value=row.recall??0;meter.setAttribute('aria-label',deckPath(state.decks,row.id)+' '+b('hatırlama','recall'));
      add(line,add(el('div',undefined,'fc-topic-title'),el('strong',deckPath(state.decks,row.id)),el('span',row.recall===null?'—':row.recall+'%')),meter,el('small',b(row.seen+'/'+row.total+' çalışıldı · '+row.weak+' zor · '+row.due+' bekleyen',row.seen+'/'+row.total+' studied · '+row.weak+' weak · '+row.due+' due')));knowledge.append(line);}
    if(!analysis.rows.length)knowledge.append(el('p',b('Kart eklediğinde konu analizi burada görünür.','Topic analytics appear when you add cards.'),'fc-muted'));
    knowledge.append(el('p',b('Hatırlama, gerçek tekrar puanlarından hesaplanır; çalışılmamış konular için oran gösterilmez.','Recall is based on actual ratings; no percentage is shown for unstudied topics.'),'fc-muted'));m.append(knowledge);

  }
  function field(parent,label,input){const wrap=el('label',undefined,'fc-field');add(wrap,el('span',label),input);parent.append(wrap);return input;}
  function input(value='',type='text'){const x=el('input');x.type=type;x.value=value;return x;}
  function select(items,value){const x=el('select');for(const [v,label] of items){const o=el('option',label);o.value=v;x.append(o);}x.value=value??items[0]?.[0]??'';return x;}
  function textarea(value='',rows=4){const x=el('textarea');x.value=value;x.rows=rows;x.dir='auto';x.maxLength=50000;return x;}
  function deckEditor(deck,parentId=null,thenCard=false){
    if(!leaveEditor())return;screen='deckEditor';const m=frame();heading(m,deck?b('Deste ayarları','Deck settings'):b('Yeni deste / dal','New deck / branch'),null,[button(b('Vazgeç','Cancel'),()=>navigate('home'))]);
    const form=el('form',undefined,'fc-form fc-panel'),name=field(form,b('Deste adı','Deck name'),input(deck?.name||''));name.required=true;name.maxLength=120;
    const banned=deck?descendants(state.decks,deck.id):new Set();
    const parent=field(form,b('Üst deste','Parent deck'),select([['',b('Ana deste','Root deck')],...deckTree(state.decks).filter(d=>!banned.has(d.id)).map(d=>[d.id,deckPath(state.decks,d.id)])],deck?.parentId??parentId??''));
    const opt=deckOptions(deck?.options),options=el('div',undefined,'fc-form-grid');
    const lim=field(options,b('Günlük yeni kart sınırı','New cards per day'),input(opt.newLimit,'number'));lim.min=0;lim.max=9999;lim.required=true;
    const reviews=field(options,b('Günlük tekrar sınırı','Reviews per day'),input(opt.reviewLimit,'number'));reviews.min=0;reviews.max=99999;reviews.required=true;
    const easy=field(options,b('İlk kolay tekrar (gün)','First easy interval (days)'),input(opt.easyDays,'number'));easy.min=2;easy.max=30;easy.required=true;
    const extraOptions={};for(const [key,label,min,max] of [['retention',b('Hedef hatırlama (%)','Target retention (%)'),75,97],['maxInterval',b('En uzun aralık (gün)','Maximum interval (days)'),1,36500],['againMinutes',b('Tekrar adımı (dk)','Again step (min)'),1,1440],['hardMinutes',b('Zor adımı (dk)','Hard step (min)'),1,1440],['goodMinutes',b('İyi adımı (dk)','Good step (min)'),1,1440]]){
      const control=field(options,label,input(opt[key],'number'));control.min=min;control.max=max;control.required=true;extraOptions[key]=control;
    }
    const chosenOptions=()=>({newLimit:lim.value,reviewLimit:reviews.value,easyDays:easy.value,...Object.fromEntries(Object.entries(extraOptions).map(([k,v])=>[k,v.value]))});
    const advanced=el('details',undefined,'fc-disclosure');advanced.append(el('summary',b('Tekrar ayarları','Review settings')),options);advanced.open=!!deck;form.append(advanced);
    const save=el('button',b('Kaydet','Save'),'fc-button fc-primary');save.type='submit';const actions=add(el('div',undefined,'fc-actions'),save);
    if(deck)actions.append(button(b('Desteyi sil','Delete deck'),async()=>{const ids=descendants(state.decks,deck.id),count=state.cards.filter(c=>ids.has(c.deckId)).length;if(!window.confirm(b(`${count} kart ve alt dallar silinecek. Devam?`,`Delete ${count} cards and all subdecks?`)))return;await mutate(s=>{const removed=descendants(s.decks,deck.id),removedCards=new Set(s.cards.filter(c=>removed.has(c.deckId)).map(c=>c.id));s.decks=s.decks.filter(d=>!removed.has(d.id));s.cards=s.cards.filter(c=>!removedCards.has(c.id));s.cards.forEach(c=>{if(removedCards.has(c.parentId))c.parentId=null;});s.history=s.history.filter(h=>!removedCards.has(h.cardId));});deckId=null;editorDirty=false;screen='home';render();},'fc-button fc-danger'));
    form.append(actions);form.oninput=()=>editorDirty=true;
    form.onsubmit=e=>{e.preventDefault();run(async()=>{const title=name.value.trim();if(!title)return;let id=deck?.id;
      await mutate(s=>{if(deck){const d=s.decks.find(d=>d.id===id);if(!d)throw Error('Deck no longer exists');if(parent.value&&descendants(s.decks,id).has(parent.value))throw Error('Invalid parent');Object.assign(d,{name:title,parentId:parent.value||null,options:deckOptions(chosenOptions())});}else{const d=makeDeck(title,parent.value||null,chosenOptions());id=d.id;s.decks.push(d);}});
      deckId=id;editorDirty=false;if(thenCard)cardEditor();else{screen='home';render();}});};m.append(form);name.focus();
  }
  function renderText(text){
    const node=el('div',undefined,'fc-rich');node.dir='auto';
    const lines=String(text||'').split('\n');
    function inline(holder,line){
      for(const part of line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|`[^`]+`|\^\{[^{}]+\}|_\{[^{}]+\})/g)){
        if(part.startsWith('**')&&part.endsWith('**'))holder.append(el('strong',part.slice(2,-2)));
        else if(part.startsWith('*')&&part.endsWith('*'))holder.append(el('em',part.slice(1,-1)));
        else if(part.startsWith('~~')&&part.endsWith('~~'))holder.append(el('s',part.slice(2,-2)));
        else if(part.startsWith('`')&&part.endsWith('`'))holder.append(el('code',part.slice(1,-1)));
        else if(part.startsWith('^{')&&part.endsWith('}'))holder.append(el('sup',part.slice(2,-1)));
        else if(part.startsWith('_{')&&part.endsWith('}'))holder.append(el('sub',part.slice(2,-1)));
        else holder.append(document.createTextNode(part));
      }
    }
    const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
    for(let i=0;i<lines.length;i++){
      if(lines[i].trim().startsWith('|')&&lines[i+1]?.trim().startsWith('|')&&cells(lines[i+1]).every(x=>/^:?-{2,}:?$/.test(x))){
        const wrap=el('div',undefined,'fc-rich-table-wrap'),table=el('table',undefined,'fc-rich-table'),head=el('thead'),hr=el('tr'),body=el('tbody');
        for(const v of cells(lines[i])){const th=el('th');th.scope='col';inline(th,v);hr.append(th);}head.append(hr);table.append(head,body);i+=2;
        while(i<lines.length&&lines[i].trim().startsWith('|')){const row=el('tr');for(const v of cells(lines[i])){const td=el('td');inline(td,v);row.append(td);}body.append(row);i++;}
        i--;wrap.append(table);node.append(wrap);continue;
      }
      const p=el('p');inline(p,lines[i]);node.append(p);
    }return node;
  }
  function formatToolbar(target){
    const row=el('div',undefined,'fc-format');for(const [label,open,close] of [['B','**','**'],['I','*','*'],['S','~~','~~'],['Code','`','`'],['Cloze','{{c1::','}}'],['x²','^{','}'],['H₂','_{','}'],['Δ','Δ',''],['→','→',''],['Table','\n| Heading | Value |\n| --- | --- |\n| Item | ',' |\n']]){
      const control=button(label,()=>{const start=target.selectionStart,end=target.selectionEnd;target.setRangeText(open+target.value.slice(start,end)+close,start,end,'end');target.focus();editorDirty=true;target.dispatchEvent(new window.Event('input',{bubbles:true}));});if(label==='Cloze')control.dataset.clozeTool='';row.append(control);}
    return row;
  }
  async function resolveMedia(media,pending){
    if(media.url)return safeMediaURL(media.url);
    const blob=pending?.find(x=>x.id===media.id)?.blob||await repository.media(media.id);
    if(!blob)return '';const url=URL.createObjectURL(blob);urls.push(url);return url;
  }
  function mediaElement(m,holder,{masks=[],target=-1,revealed=false,pending,editor=false,onMask}={}){
    const slot=el('div',undefined,'fc-media-slot');holder.append(slot);
    void (async()=>{try{const url=await resolveMedia(m,pending);if(!slot.isConnected){if(url.startsWith('blob:'))URL.revokeObjectURL(url);return;}if(!url){slot.textContent=b('Medya bulunamadı','Media unavailable');return;}
      if(m.kind==='link'||m.kind==='pdf'){const a=el('a',m.kind==='pdf'?(m.name||'PDF')+(m.page?' · '+b('Sayfa ','p. ')+m.page:''):m.name||url);a.href=m.kind==='pdf'&&m.page?url.split('#')[0]+'#page='+m.page:url;a.target='_blank';a.rel='noopener noreferrer';slot.append(a);return;}
      if(m.kind==='image'){const viewport=el('div',undefined,'fc-image-viewport'),wrap=el('div',undefined,'fc-image-wrap'),img=el('img');img.referrerPolicy='no-referrer';img.src=url;img.alt=m.name||b('Kart görseli','Card image');img.draggable=false;wrap.append(img);viewport.append(wrap);slot.append(viewport);
        const draw=()=>{wrap.querySelectorAll('.fc-mask').forEach(x=>x.remove());masks.forEach((r,i)=>{if(!editor&&(revealed||i!==target))return;const mask=el('span',editor?String(i+1):'?', 'fc-mask');Object.assign(mask.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});wrap.append(mask);});};
        draw();if(!editor){const controls=el('div',undefined,'fc-zoom-controls'),zoom=input('100','range');zoom.min=100;zoom.max=300;zoom.step=25;zoom.setAttribute('aria-label',b('Görsel yakınlaştırma','Image zoom'));const value=el('span','100%');
        zoom.oninput=()=>{const ratio=Number(zoom.value)/100;value.textContent=zoom.value+'%';if(ratio===1){wrap.style.width='';img.style.width='';img.style.maxHeight='';img.style.maxWidth='';viewport.classList.remove('zoomed');return;}
          const base=Math.min(viewport.clientWidth||img.naturalWidth||400,img.naturalWidth||400);wrap.style.width=base*ratio+'px';img.style.width='100%';img.style.maxWidth='none';img.style.maxHeight='none';viewport.classList.add('zoomed');};
        add(controls,el('span',b('Yakınlaştır','Zoom')),zoom,value);slot.append(controls);
      }if(editor){let start=null;wrap.classList.add('fc-mask-editor');const point=e=>{const r=wrap.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};};wrap.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();start=point(e);wrap.setPointerCapture(e.pointerId);};wrap.onpointerup=e=>{if(!start)return;const end=point(e),r={x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.abs(end.x-start.x),h:Math.abs(end.y-start.y)};start=null;if(r.w>.015&&r.h>.015){masks.push(r);draw();onMask?.();}};wrap.onpointercancel=()=>start=null;}
      }else{const node=el(m.kind);node.controls=true;node.preload='metadata';node.src=url;slot.append(node);}
    }catch{if(slot.isConnected)slot.textContent=b('Medya yüklenemedi','Media could not load');}})();
  }
  function cardEditor(card=null,parentCard=null){
    if(!leaveEditor())return;if(!state.decks.length){deckEditor(null,null,true);return;}
    screen='cardEditor';const m=frame();heading(m,card?b('Kartı düzenle','Edit card'):parentCard?b('Bağlı alt kart','Linked branch card'):b('Yeni kart','New card'),null,[button(b('Vazgeç','Cancel'),()=>navigate('browse'))]);
    const form=el('form',undefined,'fc-card-editor'),main=el('section',undefined,'fc-panel'),aside=el('div',undefined,'fc-optional'),meta=el('details',undefined,'fc-disclosure'),attachments=el('details',undefined,'fc-disclosure'),grid=el('div',undefined,'fc-form-grid');
    const deck=field(grid,b('Deste','Deck'),select(deckTree(state.decks).map(d=>[d.id,deckPath(state.decks,d.id)]),card?.deckId||parentCard?.deckId||deckId||state.decks[0].id));
    const type=field(grid,b('Kart türü','Card type'),select(TYPES.map(x=>[x,typeLabel(x)]),card?.type||'basic'));if(card)type.disabled=true;
    main.append(grid);
    const front=textarea(card?.front||'',5),back=textarea(card?.back||'',5);field(main,b('Ön yüz / soru','Front / question'),front);main.append(formatToolbar(front));field(main,b('Arka yüz / cevap','Back / answer'),back);main.append(formatToolbar(back));
    const guide=el('p','','fc-muted');main.append(guide);
    const steps=textarea((card?.steps||[]).join('\n'),4);field(main,b('Aşamalar / bulgular · satır başına bir','Steps / findings · one per line'),steps);
    const templates=el('div',undefined,'fc-template-tools');
    const template=button(b('Şablon kullan','Use template'),()=>{const t=type.value;
      if((front.value||back.value||steps.value)&&!window.confirm(b('Mevcut soru ve cevabı şablonla değiştirmek ister misin?','Replace current question and answer with a template?')))return;
      const examples={anatomy:[b('İşaretli yapıyı tanımla.','Identify the marked structure.'),'',''],histology:[b('Bu dokuyu ve belirgin özelliğini tanımla.','Identify this tissue and its distinguishing feature.'),'',''],clinical:[b('Hasta öyküsü: …\nEn olası açıklama nedir?','Patient history: …\nWhat is the most likely explanation?'),'',b('Fizik muayene: …\nLaboratuvar: …','Examination: …\nLaboratory: …')],mechanism:[b('Bu mekanizmanın sıralı adımlarını açıklayın.','Explain the steps of this mechanism in order.'),'',b('Başlangıç: …\nAra basamak: …\nSonuç: …','Initial event: …\nIntermediate step: …\nOutcome: …')]};
      const [f,a,st]=examples[t]||[b('Soru: …','Question: …'),b('Cevap: …','Answer: …'),''];front.value=f;back.value=a;steps.value=st;editorDirty=true;updatePreview();});
    templates.append(template);main.insertBefore(templates,front.parentElement);
    const choices=textarea(card?.choices?.join('\n')||'',4);field(main,b('Yanlış seçenekler · satır başına bir','Distractors · one per line'),choices);
    meta.append(el('summary',b('Etiket, ipucu ve bağlantılı kart','Tags, hint & linked card')));attachments.append(el('summary',b('Medya ekle · görsel, ses, video, PDF','Add media · image, audio, video, PDF')));aside.append(meta,attachments);
    const tags=field(meta,b('Etiketler · virgülle ayır','Tags · comma separated'),input(card?.tags?.join(', ')||''));
    const hint=field(meta,b('İpucu','Hint'),textarea(card?.hint||'',2));const extra=field(meta,b('Ek açıklama / kaynak','Extra notes / source'),textarea(card?.extra||'',3));
    const candidates=state.cards.filter(c=>c.id!==card?.id);const parent=field(meta,b('Bağlı üst kart','Parent card'),select([['',b('Bağımsız kart','No parent')],...candidates.map(c=>[c.id,(question(c)||typeLabel(c.type)).slice(0,95)])],card?.parentId||parentCard?.id||''));
    const links=field(meta,b('Diğer ilişkili kartlar','Other related cards'),el('select'));links.multiple=true;links.size=4;
    for(const c of candidates){const o=el('option',(question(c)||typeLabel(c.type)).slice(0,95));o.value=c.id;o.selected=card?.links?.includes(c.id)||false;links.append(o);}
    const memoItems=store.state.memos||[],bookItems=store.state.books||[];
    const sourcePicker=(kind,items,label)=>field(meta,label,select([['',b('Bağlantı yok','No link')],...items.map(x=>[x.id,x.title])],card?.sources?.find(x=>x.kind===kind)?.id||''));
    const memoSource=sourcePicker('memo',memoItems,b('Memo kaynağı','Memo source')),bookSource=sourcePicker('book',bookItems,b('Kitaplık kaynağı','Library source'));
    const media=structuredClone(card?.media||[]),masks=structuredClone(card?.masks||[]),pending=[],mediaList=el('div',undefined,'fc-media-list'),maskArea=el('div',undefined,'fc-mask-area'),maskCount=el('p','','fc-muted');
    attachments.append(mediaList);
    const side=field(attachments,b('Medya konumu','Media side'),select([['front',b('Ön yüz','Front')],['back',b('Arka yüz','Back')]],'front'));
    const upload=field(attachments,b('Dosya ekle · maks. 50 MB','Attach file · max 50 MB'),input('','file'));upload.accept='image/png,image/jpeg,image/webp,image/gif,image/avif,audio/*,video/*,application/pdf';upload.multiple=true;
    const url=field(attachments,b('HTTPS medya / video bağlantısı','HTTPS media / video URL'),input('','url'));
    const kind=field(attachments,b('Bağlantı türü','Link type'),select([['link',b('Web / YouTube bağlantısı','Web / YouTube link')],['image',b('Görsel','Image')],['audio',b('Ses','Audio')],['video',b('Video dosyası','Video file')],['pdf','PDF']],'link'));
    attachments.append(button(b('Bağlantı ekle','Add URL'),()=>{const clean=safeMediaURL(url.value);if(!clean){notify(b('Geçerli bir HTTPS adresi gir.','Enter a valid HTTPS URL.'),true);return;}media.push({url:clean,kind:kind.value,side:side.value,name:clean,...(kind.value==='pdf'?{page:1}:{})});url.value='';editorDirty=true;showMedia();updatePreview();}));
    function showMedia(){
      mediaList.replaceChildren();maskArea.replaceChildren();
      function moveMedia(from,to){
        if(to<0||to>=media.length||from===to)return;
        const before=media.find(x=>x.kind==='image'&&x.side==='front'),reordered=media.slice();
        reordered.splice(to,0,reordered.splice(from,1)[0]);
        if(masks.length&&before!==reordered.find(x=>x.kind==='image'&&x.side==='front')){notify(b('Maskeli görsel ilk sırada kalmalı.','Keep the masked image first.'),true);return;}
        media.splice(0,media.length,...reordered);editorDirty=true;showMedia();updatePreview();
      }
      media.forEach((item,i)=>{const actions=el('div',undefined,'fc-attachment-actions'),up=button('↑',()=>moveMedia(i,i-1)),down=button('↓',()=>moveMedia(i,i+1));
        up.disabled=i===0;down.disabled=i===media.length-1;up.setAttribute('aria-label',b('Yukarı taşı','Move up'));down.setAttribute('aria-label',b('Aşağı taşı','Move down'));
        const remove=button('×',()=>{if(item===media.find(x=>x.kind==='image'&&x.side==='front'))masks.splice(0);media.splice(i,1);editorDirty=true;showMedia();updatePreview();},'fc-button fc-square');remove.setAttribute('aria-label',b('Medyayı sil','Remove media'));add(actions,up,down,remove);
        const row=add(el('div',undefined,'fc-attachment'),el('span',item.kind==='image'?'▧':item.kind==='audio'?'♪':item.kind==='video'?'▶':'↗'),el('span',item.name||item.kind),actions);
        row.draggable=true;row.ondragstart=e=>e.dataTransfer.setData('application/x-ikra-media-index',String(i));row.ondragover=e=>{if([...e.dataTransfer.types].includes('application/x-ikra-media-index'))e.preventDefault();};row.ondrop=e=>{const value=e.dataTransfer.getData('application/x-ikra-media-index');if(value==='')return;e.preventDefault();moveMedia(Number(value),i);};
        if(item.kind==='pdf'){const page=field(row,b('Sayfa','Page'),input(item.page||1,'number'));page.min=1;page.max=100000;page.oninput=()=>{item.page=Math.max(1,Math.min(100000,Math.trunc(Number(page.value)||1)));editorDirty=true;updatePreview();};}
        mediaList.append(row);});
      if(['occlusion','anatomy','histology'].includes(type.value)){
        const image=media.find(x=>x.kind==='image'&&x.side==='front');maskArea.append(el('h3',b('Gizlenecek alanlar','Areas to hide')),el('p',b('Görsel üzerinde sürükleyerek kutular çiz. Her kutudan bir kart oluşur.','Drag rectangles over the image. Each rectangle becomes a card.'),'fc-muted'));
        if(image)mediaElement(image,maskArea,{masks,pending,editor:true,onMask:()=>{editorDirty=true;maskCount.textContent=masks.length+' '+b('maske','masks');drawLabels();updatePreview();}});else maskArea.append(el('p',b('Ön yüze bir görsel ekle.','Attach an image on the front.')));
        maskCount.textContent=masks.length+' '+b('maske','masks');const labels=el('div',undefined,'fc-mask-labels');
        function drawLabels(){labels.replaceChildren();if(type.value==='occlusion')return;masks.forEach((mask,i)=>{const answerInput=field(labels,b('Bölge ','Region ')+(i+1),input(mask.label||''));answerInput.maxLength=1000;answerInput.oninput=()=>{mask.label=answerInput.value;editorDirty=true;updatePreview();};});}
        drawLabels();maskArea.append(maskCount,labels,button(b('Son maskeyi kaldır','Undo last mask'),()=>{masks.pop();editorDirty=true;showMedia();updatePreview();}));
      }
    }
    function attachFiles(files){for(const f of files){const k=mediaKind(f);if(!k||f.size>MAX_MEDIA)throw Error(b('Desteklenmeyen dosya veya 50 MB sınırı.','Unsupported file or 50 MB limit.'));}
      for(const f of files){const id=uid();pending.push({id,blob:f});media.push({id,kind:mediaKind(f),side:side.value,name:f.name,...(f.type==='application/pdf'?{page:1}:{})});}editorDirty=true;showMedia();updatePreview();}
    upload.onchange=()=>run(()=>{attachFiles([...upload.files]);upload.value='';});
    const drop=el('div',b('Dosyaları buraya bırak','Drop files here'),'fc-dropzone');drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};drop.ondragleave=()=>drop.classList.remove('over');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');void run(()=>attachFiles([...e.dataTransfer.files]));};attachments.append(drop);
    function updateType(){const c=type.value;choices.parentElement.hidden=c!=='choice';maskArea.hidden=!['occlusion','anatomy','histology'].includes(c);if(!maskArea.hidden)attachments.open=true;steps.parentElement.hidden=!['clinical','mechanism'].includes(c);main.querySelectorAll('[data-cloze-tool]').forEach(x=>x.hidden=c!=='cloze');
      guide.hidden=c==='basic';guide.textContent=c==='cloze'?b('Örn. Kalp {{c1::dört}} odacıktan oluşur. c2 ikinci bir kart üretir.','E.g. The heart has {{c1::four}} chambers. c2 creates another card.'):c==='reverse'?b('İki yönde ayrı tekrar planı oluşturulur.','Creates a separate schedule for each direction.'):c==='typed'?b('Yazdığın cevap kaydedilmiş cevapla karşılaştırılır.','Your typed answer is compared with the saved answer.'):c==='choice'?b('Arka yüzde doğru cevabı yaz.','Put the correct answer on the back.'):['occlusion','anatomy','histology'].includes(c)?b('Görsel ekle; istersen bölgeleri maskele ve etiketle.','Attach an image; optionally mask and label regions.'):['clinical','mechanism'].includes(c)?b('Aşamaları ayrı satırlara yaz.','Enter stages on separate lines.'):'';
      showMedia();updatePreview();}
    type.onchange=updateType;attachments.append(maskArea);meta.open=!!(card?.tags?.length||card?.hint||card?.extra||card?.parentId||parentCard);attachments.open=!!media.length||type.value==='occlusion';
    const previewBox=el('details',undefined,'fc-panel fc-live-preview');previewBox.append(el('summary',b('Canlı önizleme','Live preview')));
    const previewContent=el('div',undefined,'fc-preview-content'),previewFront=el('div'),previewBack=el('div'),previewSteps=el('div'),previewFrontMedia=el('div'),previewBackMedia=el('div');let previewSignature='';
    previewContent.append(el('h3',b('Soru','Question')),previewFront,previewFrontMedia,el('hr'),el('h3',b('Cevap','Answer')),previewBack,previewSteps,previewBackMedia);previewBox.append(previewContent);
    function updatePreview(){
      if(!previewContent.isConnected||!previewBox.open)return;
      const index=card?.clozeIndex||clozeGroups(front.value)[0]||1;
      previewFront.replaceChildren(renderText(type.value==='cloze'?clozeText(front.value,index):front.value));
      previewBack.replaceChildren(renderText(type.value==='cloze'?clozeText(front.value,index,true)+'\n'+back.value:masks[card?.maskIndex||0]?.label||back.value));
      previewSteps.replaceChildren();if(steps.value&&['clinical','mechanism'].includes(type.value))previewSteps.append(renderText(steps.value));
      const signature=JSON.stringify([media,masks,card?.maskIndex,type.value]);if(signature!==previewSignature){
        previewSignature=signature;previewFrontMedia.replaceChildren();previewBackMedia.replaceChildren();
        let first=true;for(const item of media){const masked=first&&item.kind==='image'&&item.side==='front';if(masked)first=false;mediaElement(item,item.side==='front'?previewFrontMedia:previewBackMedia,{pending,masks:masked?masks:[],target:card?.maskIndex||0,revealed:item.side==='back'});}
      }
    }
    previewBox.ontoggle=()=>updatePreview();
    const preview=button(b('Önizle','Preview'),()=>{previewBox.open=!previewBox.open;updatePreview();if(previewBox.open)previewBox.scrollIntoView?.({block:'nearest',behavior:'smooth'});});
    const save=el('button',b('Kartı kaydet','Save card'),'fc-button fc-primary');save.type='submit';
    const actions=add(el('div',undefined,'fc-editor-actions'),preview,save);form.append(main,aside,previewBox,actions);m.append(form);updateType();form.oninput=()=>{editorDirty=true;updatePreview();};
    form.onsubmit=e=>{e.preventDefault();run(async()=>{
      const values={deckId:deck.value,type:type.value,front:front.value.trim(),back:back.value.trim(),hint:hint.value.trim(),extra:extra.value.trim(),tags:[...new Set(tags.value.split(',').map(s=>s.trim()).filter(Boolean))],media,masks,choices:choices.value.split('\n').map(x=>x.trim()).filter(Boolean),parentId:parent.value||null,steps:steps.value.split('\n').map(x=>x.trim().slice(0,5000)).filter(Boolean).slice(0,100),
        links:[...links.selectedOptions].map(x=>x.value).slice(0,100),sources:[[memoSource,memoItems,'memo'],[bookSource,bookItems,'book']].filter(([control])=>control.value).map(([control,list,kind])=>({kind,id:control.value,title:(list.find(x=>x.id===control.value)?.title||'').slice(0,200)}))};
      if((!values.front&&!media.some(x=>x.side==='front'))||(values.type!=='cloze'&&values.type!=='occlusion'&&!values.back&&!(values.type==='mechanism'&&values.steps.length)&&!(['anatomy','histology'].includes(values.type)&&masks.length&&masks.every(x=>x.label?.trim()))&&!media.some(x=>x.side==='back')))throw Error(b('Soru ve cevap alanlarını doldur.','Fill the question and answer.'));
      if(values.type==='choice'&&(!values.back||!values.choices.length||values.choices.some(x=>normalizeAnswer(x)===normalizeAnswer(values.back))))throw Error(b('Doğru cevap ve farklı seçenekler ekle.','Add a correct answer and distinct distractors.'));
      if(values.type==='cloze'&&!clozeGroups(values.front).length)throw Error(b('En az bir cloze alanı ekle.','Add at least one cloze deletion.'));
      if(['anatomy','histology'].includes(values.type)&&!media.some(x=>x.kind==='image'&&x.side==='front'))throw Error(b('Bu kart türü için ön yüze görsel ekle.','Attach a front image for this card type.'));
      if(['anatomy','histology'].includes(values.type)&&masks.length&&masks.some(x=>!x.label?.trim()))throw Error(b('Her bölge için yanıt gir.','Enter an answer for every region.'));
      if(values.type==='mechanism'&&!values.steps.length)throw Error(b('Mekanizma adımlarını ekle.','Add mechanism steps.'));
      if(values.type==='occlusion'&&(!masks.length||!media.some(x=>x.kind==='image'&&x.side==='front')))throw Error(b('Görsel ve maske gerekli.','An image and mask are required.'));
      await mutate(s=>{
        if(!s.decks.some(d=>d.id===values.deckId))throw Error('Deck no longer exists');
        if(values.parentId){let p=values.parentId,seen=new Set();while(p){if(p===card?.id||seen.has(p))throw Error('Card branch would form a cycle');seen.add(p);p=s.cards.find(c=>c.id===p)?.parentId;}if(!s.cards.some(c=>c.id===values.parentId))throw Error('Parent card no longer exists');}
        if(card){const c=s.cards.find(c=>c.id===card.id);if(!c)throw Error('Card no longer exists');
          if(c.type==='cloze'&&!clozeGroups(values.front).includes(c.clozeIndex))throw Error(b('Bu kartın cloze numarasını koru.','Keep this card’s cloze number.'));
          if(['occlusion','anatomy','histology'].includes(c.type)&&Number.isInteger(c.maskIndex)&&c.maskIndex>=masks.length)throw Error(b('Bu kartın maskesini koru.','Keep this card’s mask.'));
          Object.assign(c,values,{updated:Date.now()});
          // Update shared mask content for existing sibling cards without changing their schedules.
          if(['occlusion','anatomy','histology'].includes(c.type)&&masks.length){
            if(!Number.isInteger(c.maskIndex))c.maskIndex=0;
            const siblings=s.cards.filter(x=>x.id!==c.id&&x.groupId===c.groupId);
            if(siblings.some(x=>x.maskIndex>=masks.length))throw Error(b('Diğer kartlara ait maskeleri koru.','Keep masks belonging to other cards.'));
            for(const sibling of siblings)Object.assign(sibling,{media:structuredClone(media),masks:structuredClone(masks),updated:Date.now()});
            const used=new Set([c,...siblings].map(x=>x.maskIndex));for(let i=0;i<masks.length;i++)if(!used.has(i))s.cards.push(makeCard({...structuredClone(values),groupId:c.groupId,maskIndex:i}));
          }
        }else s.cards.push(...cardVariants(values));
      },pending.filter(x=>media.some(m=>m.id===x.id)));
      deckId=values.deckId;editorDirty=false;screen='browse';render();notify(b('Kart kaydedildi.','Card saved.'));
    });};front.focus();
  }
  function browse(){
    const m=frame();heading(m,b('Kart koleksiyonu','Card collection'),null,[addCardAction()]);m.append(scopePicker());
    const tools=el('div',undefined,'fc-browse-tools'),q=input(search,'search');q.placeholder=b('Soru, cevap, etiket ara…','Search question, answer, tags…');
    const f=select([['all',b('Tümü','All')],['due',b('Tekrar zamanı','Due')],['new',b('Yeni','New')],['review',b('Tekrar','Review')],['flag',b('İşaretli','Flagged')],['suspend',b('Askıda','Suspended')],['buried',b('Bugün gizli','Buried')]],filter);const table=el('div',undefined,'fc-table'),bulk=el('div',undefined,'fc-actions fc-bulk');
    function draw(){selected=new Set([...selected].filter(id=>cardById(id)));table.replaceChildren();bulk.replaceChildren();
      const terms=search.toLocaleLowerCase().trim(),due=new Set(queueFor(state,deckId).map(c=>c.id));const list=scoped().filter(c=>(!terms||[c.front,c.back,c.hint,c.extra,...c.tags].join(' ').toLocaleLowerCase().includes(terms))&&(filter==='all'||filter==='due'&&due.has(c.id)||filter==='new'&&c.stage==='new'||filter==='review'&&c.stage==='review'||filter==='flag'&&c.flag||filter==='suspend'&&c.suspended||filter==='buried'&&c.buriedUntil>Date.now()));
      const all=el('input');all.type='checkbox';all.checked=!!list.length&&list.every(c=>selected.has(c.id));all.setAttribute('aria-label',b('Tüm sonuçları seç','Select all results'));all.onchange=()=>{for(const c of list)all.checked?selected.add(c.id):selected.delete(c.id);draw();};
      table.append(add(el('div',undefined,'fc-table-head'),all,el('span',b('Kart','Card')),el('span',b('Durum','Status')),el('span',b('İşlemler','Actions'))));
      for(const c of list){const check=el('input');check.type='checkbox';check.checked=selected.has(c.id);check.setAttribute('aria-label',b('Kart seç','Select card'));check.onchange=()=>{check.checked?selected.add(c.id):selected.delete(c.id);draw();};
        const info=add(el('div',undefined,'fc-card-info'),el('strong',(question(c)||typeLabel(c.type)).slice(0,160)),el('small',deckPath(state.decks,c.deckId)+' · '+typeLabel(c.type)+(c.parentId?' · ↳':'')),c.tags.length?el('small',c.tags.map(t=>'#'+t).join(' ')):null);
        const dueText=c.stage==='new'?'':new Date(c.due).toLocaleDateString();const status=add(el('div',undefined,'fc-card-status'),el('span',stageLabel(c)),el('small',dueText));
        const buttons=add(el('div',undefined,'fc-row-actions'),button(b('Aç','Open'),()=>cardDetail(c),'fc-button'),button(c.flag?'★':'☆',async()=>{await mutate(s=>{const item=s.cards.find(x=>x.id===c.id);if(item)item.flag=!item.flag;});draw();},'fc-button fc-square'));buttons.children[1].title=b('İşaretle','Flag');
        table.append(add(el('article',undefined,'fc-table-row'),check,info,status,buttons));}
      if(!list.length)table.append(el('p',b('Bu filtrede kart yok.','No cards match this filter.'),'fc-empty'));
      bulk.append(el('span',list.length+' '+b('kart','cards')+' · '+selected.size+' '+b('seçili','selected')));
      if(selected.size){const act=(label,fn,confirmText)=>bulk.append(button(label,async()=>{if(confirmText&&!window.confirm(confirmText))return;await mutate(s=>fn(s,new Set(selected)));selected.clear();draw();}));
        act(b('Askıya al / aç','Suspend / resume'),(s,ids)=>{const pause=s.cards.some(c=>ids.has(c.id)&&!c.suspended);s.cards.filter(c=>ids.has(c.id)).forEach(c=>c.suspended=pause);});
        act(b('Bugün gizle','Bury today'),(s,ids)=>s.cards.filter(c=>ids.has(c.id)).forEach(c=>c.buriedUntil=tomorrow()));
        act(b('Gizlemeyi kaldır','Unbury'),(s,ids)=>s.cards.filter(c=>ids.has(c.id)).forEach(c=>c.buriedUntil=0));
        act(b('Sıfırla','Reset schedule'),(s,ids)=>s.cards.filter(c=>ids.has(c.id)).forEach(c=>Object.assign(c,freshSchedule())),b('Seçili kartların tekrar planı sıfırlansın mı?','Reset selected review schedules?'));
        act(b('Sil','Delete'),(s,ids)=>{s.cards=s.cards.filter(c=>!ids.has(c.id));s.cards.forEach(c=>{if(ids.has(c.parentId))c.parentId=null;});s.history=s.history.filter(h=>!ids.has(h.cardId));},b('Seçili kartlar kalıcı olarak silinsin mi?','Permanently delete selected cards?'));
        const move=select([['',b('Desteye taşı…','Move to deck…')],...deckTree(state.decks).map(d=>[d.id,deckPath(state.decks,d.id)])],'');move.onchange=()=>run(async()=>{if(!move.value)return;await mutate(s=>s.cards.filter(c=>selected.has(c.id)).forEach(c=>c.deckId=move.value));selected.clear();draw();});bulk.append(move);
      }
    }q.oninput=()=>{search=q.value;selected.clear();draw();};f.onchange=()=>{filter=f.value;selected.clear();draw();};add(tools,q,f);add(m,tools,bulk,table);draw();
  }
  function cardDetail(c){
    if(!leaveEditor())return;screen='detail';detailId=c.id;const m=frame();heading(m,b('Kart ayrıntısı','Card detail'),deckPath(state.decks,c.deckId),[button(b('← Kartlar','← Browse'),()=>navigate('browse')),button(b('Düzenle','Edit'),()=>cardEditor(c),'fc-button fc-primary')]);
    const face=add(el('section',undefined,'fc-panel'),el('h2',b('Ön yüz','Front')),renderText(question(c)));for(const media of c.media.filter(x=>x.side==='front'))mediaElement(media,face);face.append(el('hr'),el('h2',b('Arka yüz','Back')),renderText(answer(c)));for(const media of c.media.filter(x=>x.side==='back'))mediaElement(media,face);
    if(c.extra)face.append(renderText(c.extra));if(c.steps?.length)face.append(stepList(c.steps));appendSources(c,face);m.append(face);
    const related=add(el('section',undefined,'fc-panel'),el('h2',b('Bilgi dalları','Knowledge branches')));const parent=cardById(c.parentId),children=linkedCards(state,c.id).filter(x=>x.id!==parent?.id);
    if(parent)related.append(button('↑ '+(question(parent)||typeLabel(parent.type)).slice(0,150),()=>cardDetail(parent)));
    for(const child of children)related.append(button('↳ '+(question(child)||typeLabel(child.type)).slice(0,150),()=>cardDetail(child)));
    related.append(button(b('+ Bağlı kart ekle','+ Add linked card'),()=>cardEditor(null,c)));m.append(related);
    const activity=add(el('section',undefined,'fc-panel'),el('h2',b('Tekrar bilgisi','Review information')),add(el('div',undefined,'fc-metrics'),metric(b('Durum','Status'),stageLabel(c)),metric(b('Tekrar','Reviews'),c.reps),metric(b('Aralık','Interval'),c.interval+'d'),metric(b('Unutma','Lapses'),c.lapses)),el('p',b('Sonraki tekrar: ','Next review: ')+new Date(c.due).toLocaleString()));m.append(activity);
  }
  function stepList(steps,limit=steps.length){
    const list=el('ol',undefined,'fc-step-list');
    for(const step of steps.slice(0,limit))list.append(add(el('li'),renderText(step)));
    return list;
  }
  function appendSources(c,holder){
    if(!c.sources?.length)return;
    const panel=el('details',undefined,'fc-disclosure fc-source-panel');panel.append(el('summary',b('Bağlı kaynaklar','Linked sources')));
    for(const s of c.sources){
      const item=(s.kind==='memo'?store.state.memos:store.state.books)?.find(x=>x.id===s.id);
      const source=el('div',undefined,'fc-source-item');
      source.append(el('strong',(s.kind==='memo'?'Memo · ':b('Kitaplık · ','Library · '))+(item?.title||s.title)));
      if(item){source.append(renderText(s.kind==='memo'?item.text:[item.author,item.summary,item.page?b('Kaldığın sayfa: ','Current page: ')+item.page:''].filter(Boolean).join('\n')));
        source.append(button(s.kind==='memo'?b('Memo’yu aç','Open Memo'):b('Kitaplığı aç','Open Library'),()=>store.update(d=>{d.flashcardsView=false;d.memoView=s.kind==='memo';d.prayerHub=s.kind==='book';})));
      }else source.append(el('p',b('Kaynak artık mevcut değil.','Source is no longer available.'),'fc-muted'));
      panel.append(source);
    }holder.append(panel);
  }
  function appendStudyMedia(c,holder,side='front',revealed=false){
    const actual=c.reverse?(side==='front'?'back':'front'):side;
    let maskUsed=false;
    for(const media of c.media.filter(m=>m.side===actual)){
      const mask=side==='front'&&!maskUsed&&media.kind==='image'&&['occlusion','anatomy','histology'].includes(c.type)&&Number.isInteger(c.maskIndex);
      if(mask)maskUsed=true;
      mediaElement(media,holder,mask?{masks:c.masks,target:c.maskIndex,revealed}:{});
    }
  }
  function modes(){
    const m=frame();heading(m,b('Çalışma modları','Study modes'),b('Her çalışma biçimi için ayrı bir akış.','Choose how to study.'));m.append(scopePicker());
    const plan=state.plans?.find(p=>p.deckId===deckId),today=new Date(),date=field(el('div'),b('Sınav tarihi','Exam date'),input(plan?.date||'','date'));
    const grid=el('div',undefined,'fc-mode-grid');
    const descriptions={due:b('Bugün zamanı gelen kartlar.','Cards due today.'),cram:b('Takvimi değiştirmeden tüm kartları çalış.','Practice all cards without rescheduling.'),weak:b('Zor, unutulan ve işaretli kartlara yoğunlaş.','Focus on difficult, forgotten and flagged cards.'),rapid:b('En fazla 10 öncelikli kart.','Up to 10 prioritized cards.'),deep:b('Açıklamalar, aşamalar ve bağlantılı kaynaklar.','Explanations, stages and linked sources.'),practical:b('Yalnızca görsel ve anatomi kartları.','Only cards with a front image.'),mistakes:b('Deneme sınavlarında yanlış yaptığın kartlar.','Cards missed in exams.')};
    for(const mode of STUDY_MODES.filter(x=>x!=='exam-plan')){
      const n=studyQueue(state,deckId,mode).length,control=button('',()=>startStudy(mode),'fc-mode-tile');control.disabled=!n;
      add(control,el('strong',modeLabel(mode)),el('span',descriptions[mode],'fc-muted'),el('small',n+' '+b('kart','cards')+' →'));grid.append(control);
    }
    m.append(grid);
    const panel=add(el('section',undefined,'fc-panel fc-plan'),el('h2',modeLabel('exam-plan')),el('p',b('Sınav tarihine göre günlük kart hedefi. Normal tekrar takvimin korunur.','Set a daily card target for your exam date. Your normal review schedule stays intact.'),'fc-muted'));
    date.min=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
    panel.append(date.parentElement);
    const info=el('p','','fc-plan-info'),start=button(b('Planı kaydet ve çalış','Save plan & study'),async()=>{
      if(!examPlan(state,deckId,date.value))return;
      await mutate(s=>{s.plans||=[];const previous=s.plans.find(p=>p.deckId===deckId);s.plans=s.plans.filter(p=>p.deckId!==deckId);s.plans.push({deckId,date:date.value,covered:previous?.date===date.value?previous.covered:[]});});
      startStudy('exam-plan');},'fc-button fc-primary');
    function drawPlan(){const p=examPlan(state,deckId,date.value);info.textContent=p?b(p.days+' gün · günde en az '+p.daily+' kart',p.days+' days · at least '+p.daily+' cards/day'):b('Geçerli bir sınav tarihi seç.','Choose a valid exam date.');start.disabled=!p||!p.total;}
    date.oninput=drawPlan;drawPlan();panel.append(info,start);m.append(panel);
  }
  function network(){
    const m=frame();heading(m,b('Bilgi ağı','Knowledge map'),b('Dersler, alt desteler ve ilişkili kartlar.','Courses, subdecks and connected cards.'));m.append(scopePicker());
    const deckPanel=add(el('section',undefined,'fc-panel'),el('h2',b('Deste ağacı','Deck tree'))),tree=el('div',undefined,'fc-tree');
    const scope=descendants(state.decks,deckId);
    for(const d of deckTree(state.decks).filter(d=>scope.has(d.id))){const row=button(d.name+' · '+state.cards.filter(c=>c.deckId===d.id).length,()=>{deckId=d.id;render();},'fc-tree-node');row.style.marginInlineStart=Math.min(6,d.depth)*14+'px';row.setAttribute('aria-label',deckPath(state.decks,d.id));tree.append(row);}
    if(!tree.children.length)tree.append(el('p',b('Henüz deste yok.','No decks yet.'),'fc-muted'));deckPanel.append(tree);m.append(deckPanel);
    const panel=add(el('section',undefined,'fc-panel'),el('h2',b('Kart bağlantıları','Card connections'))),search=input('','search');search.placeholder=b('Ağda kart ara…','Search cards in the map…');search.setAttribute('aria-label',search.placeholder);
    const results=el('div',undefined,'fc-network-results'),graph=el('div',undefined,'fc-network-graph');
    let active=scoped().find(c=>c.id===detailId)||scoped()[0];
    function graphDraw(){graph.replaceChildren();if(!active){graph.append(el('p',b('Kart oluşturunca bağlantı ekleyebilirsin.','Create cards to connect them.'),'fc-empty'));return;}
      const parent=cardById(active.parentId),related=linkedCards(state,active.id).filter(c=>c.id!==parent?.id);
      const node=(c,cls='')=>button((question(c)||typeLabel(c.type)).slice(0,120),()=>{active=c;detailId=c.id;graphDraw();},'fc-network-node '+cls);
      if(parent)graph.append(add(el('div',undefined,'fc-network-parent'),node(parent)));
      const current=node(active,'fc-network-current');current.onclick=()=>run(()=>cardDetail(active));
      graph.append(current);
      if(related.length){const branches=el('div',undefined,'fc-network-branches');for(const c of related.slice(0,40))branches.append(node(c));graph.append(branches);if(related.length>40)graph.append(el('p',b('Tüm bağlantıları kart ayrıntısından aç.','Open card details for every connection.'),'fc-muted'));}
      add(graph,button(b('Kartı aç','Open card'),()=>cardDetail(active)),button(b('+ Bağlı kart','+ Linked card'),()=>cardEditor(null,active)));
    }
    function drawSearch(){results.replaceChildren();const term=search.value.toLocaleLowerCase().trim();for(const c of scoped().filter(x=>!term||(question(x)+' '+x.tags.join(' ')).toLocaleLowerCase().includes(term)).slice(0,12)){results.append(button((question(c)||typeLabel(c.type)).slice(0,90),()=>{active=c;detailId=c.id;graphDraw();},'fc-button fc-network-result'));}}
    search.oninput=drawSearch;panel.append(search,results,graph);m.append(panel);drawSearch();graphDraw();
  }
  function examSetup(){
    const m=frame();heading(m,b('Deneme sınavı','Exam builder'),b('Mevcut kartlarından hızlıca yeni bir sınav oluştur.','Build an exam from your existing cards.'));m.append(scopePicker());
    const panel=el('section',undefined,'fc-panel'),format=field(panel,b('Soru biçimi','Question format'),select(EXAM_FORMATS.map(f=>[f,examLabel(f)]),'mixed')),count=field(panel,b('Soru sayısı (1–100)','Question count (1–100)'),input('20','number'));count.min=1;count.max=100;count.required=true;
    const guide=el('p',b('Çoktan seçmeli ve doğru/yanlış soruları kayıtlı cevapları kullanır; seçenekleri kontrol et. Açık uçlu ve görsel sorularda cevabını kendin değerlendirebilirsin. Tekrar takvimi değişmez.','Multiple choice and true/false questions use saved answers; check the options. Short-answer and image questions allow self-grading. Your review schedule is unchanged.'),'fc-muted');panel.append(guide);
    const start=button(b('Sınavı oluştur','Build exam'),()=>{const n=Number(count.value);if(!Number.isInteger(n)||n<1||n>100)throw Error(b('1–100 arasında soru sayısı gir.','Enter a question count from 1 to 100.'));
      const questions=buildExam(state,deckId,{format:format.value,count:n});
      if(!questions.length){notify(b('Bu biçim için yeterli uygun kart yok. Başka bir biçim seç.','No eligible cards for this format. Choose another format.'),true);return;}
      exam={questions,index:0,results:[],response:'',submitted:false,manual:null,deckId};screen='exam';render();},'fc-button fc-primary');panel.append(start);m.append(panel);
    const recent=(state.exams||[]).filter(e=>!deckId||e.deckId===deckId).slice(-5).reverse();
    if(recent.length){const history=add(el('section',undefined,'fc-panel'),el('h2',b('Son sınavlar','Recent exams')));for(const e of recent)history.append(add(el('div',undefined,'fc-exam-history'),el('span',new Date(e.at).toLocaleDateString()),el('strong',e.correct+' / '+e.total),el('span',Math.round(100*e.correct/e.total)+'%')));m.append(history);}
  }
  function examScreen(){
    const m=frame({side:false}),q=exam.questions[exam.index],c=cardById(q.cardId);
    heading(m,b('Deneme sınavı','Practice exam'),examLabel(q.format),[button(b('Sınavdan çık','Exit exam'),()=>navigate('examSetup'))]);
    const progress=el('progress',undefined,'fc-progress');progress.max=exam.questions.length;progress.value=exam.index;progress.setAttribute('aria-label',b('Sınav ilerlemesi','Exam progress'));m.append(add(el('div',undefined,'fc-session-meta'),el('span',b('Soru','Question')+' '+(exam.index+1)),el('span',exam.questions.length+' '+b('soru','questions'))),progress);
    const paper=el('section',undefined,'fc-study-card fc-exam-card');
    // Questions and options originate from the user's collection. Never generate medical facts.
    paper.append(renderText(q.prompt||b('Görseli incele.','Inspect the image.')));
    if(c)appendStudyMedia(c,paper,'front',exam.submitted);
    if(q.format==='clinical'&&c?.steps?.length)paper.append(stepList(c.steps));
    if(q.format==='tf')paper.append(el('p',b('Bu cevap soruyla eşleşiyor mu?','Does this answer match the question?'),'fc-muted'),renderText(q.statement));
    const options=q.format==='mcq'?q.options:q.format==='tf'?['true','false']:null;
    const controls=el('div',undefined,'fc-exam-controls');
    if(options){for(const opt of options){const text=q.format==='tf'?(opt==='true'?b('Doğru','True'):b('Yanlış','False')):opt;const choice=button(text,()=>{exam.response=opt;render();},'fc-choice');choice.setAttribute('aria-pressed',String(exam.response===opt));choice.disabled=exam.submitted;if(exam.submitted&&examAnswer(q,opt)===true)choice.classList.add('correct');else if(exam.submitted&&exam.response===opt)choice.classList.add('incorrect');controls.append(choice);}}
    else{const response=textarea(exam.response,3);response.placeholder=b('Cevabını yaz…','Write your answer…');response.setAttribute('aria-label',response.placeholder);response.disabled=exam.submitted;response.oninput=()=>{exam.response=response.value;};controls.append(response);}
    paper.append(controls);
    if(exam.submitted){
      paper.append(el('div',undefined,'fc-answer-divider'),el('small',b('Kayıtlı cevap','Saved answer'),'fc-card-label'),renderText(q.answer));
      if(c?.type==='mechanism'&&c.steps?.length)paper.append(stepList(c.steps));
      if(c)appendStudyMedia(c,paper,'back',true);
      if(c?.extra)paper.append(renderText(c.extra));
      const correct=exam.manual;
      if(correct===null){paper.append(el('p',b('Cevabını anahtarla karşılaştır. Anlamca doğruysa kendin işaretle.','Compare your answer with the key. Mark it correct if the meaning matches.'),'fc-muted'));
        const actions=add(el('div',undefined,'fc-actions'),button(b('Yanlış','Incorrect'),()=>{exam.manual=false;render();}),button(b('Doğru','Correct'),()=>{exam.manual=true;render();},'fc-button fc-primary'));paper.append(actions);
      }else paper.append(el('p',correct?b('✓ Doğru','✓ Correct'):b('Yanlış','Incorrect'),correct?'fc-exam-correct':'fc-danger'));
    }
    m.append(paper);
    if(!exam.submitted){m.append(button(b('Cevabı kontrol et','Check answer'),()=>{if(options&&!exam.response){notify(b('Bir seçenek işaretle.','Select an option.'),true);return;}exam.submitted=true;exam.manual=examAnswer(q,exam.response);render();},'fc-button fc-primary fc-show'));}
    else if(exam.manual!==null){m.append(button(exam.index+1===exam.questions.length?b('Sınavı tamamla','Finish exam'):b('Sonraki soru →','Next question →'),async()=>{
        const result={cardId:q.cardId,format:q.format,correct:exam.manual,response:exam.response,answer:q.answer,prompt:q.prompt};
        if(exam.index+1===exam.questions.length){
          const all=[...exam.results,result];exam.record=await mutate(s=>recordExam(s,all,exam.deckId));exam.results=all;screen='examResult';render();
        }else{exam.results.push(result);exam.index++;exam.response='';exam.submitted=false;exam.manual=null;render();}
      },'fc-button fc-primary fc-show'));}
  }
  function examResult(){
    const m=frame(),r=exam.record,missed=r.total-r.correct;heading(m,b('Sınav sonucu','Exam result'),null);
    m.append(add(el('div',undefined,'fc-metrics'),metric(b('Puan','Score'),Math.round(100*r.correct/r.total)+'%'),metric(b('Doğru','Correct'),r.correct),metric(b('Yanlış','Incorrect'),missed)));
    const panel=add(el('section',undefined,'fc-panel'),el('h2',b('Yanlış cevaplar','Missed questions')));
    for(const result of exam.results.filter(r=>!r.correct)){const row=el('div',undefined,'fc-result-row');row.append(el('strong',result.prompt||b('Görsel soru','Image question')),el('p',b('Cevabın: ','Your answer: ')+(result.response||'—')),el('p',b('Anahtar: ','Key: ')+result.answer));panel.append(row);}
    if(!missed)panel.append(el('p',b('Tüm sorular doğru.','All answers correct.')));
    else panel.append(el('p',b('Yanlış kartlar akıllı tekrar destene eklendi.','Missed cards were added to your smart review deck.'),'fc-muted'),button(b('Yanlışları çalış','Practice mistakes'),()=>{deckId=exam.deckId;exam=null;startStudy('mistakes');},'fc-button fc-primary'));
    m.append(panel,button(b('Destelere dön','Back to decks'),()=>navigate('home')));
  }
  function ratingLabel(r){return {again:b('Tekrar','Again'),hard:b('Zor','Hard'),good:b('İyi','Good'),easy:b('Kolay','Easy')}[r];}
  function startStudy(mode){
    const plan=state.plans?.find(p=>p.deckId===deckId);
    const cards=studyQueue(state,deckId,mode,Date.now(),plan||{});if(!cards.length&&mode!=='due'&&mode!=='cram'){notify(b('Bu modda uygun kart yok.','No eligible cards for this mode.'),true);return;}
    session={mode,ids:cards.map(c=>c.id),total:cards.length,done:0,revealed:false,typed:'',choice:null,hint:false,stepCount:0,last:null};screen='study';lastReview=null;render();
  }
  function nextCard(){if(!session)return null;while(session.ids.length&&!cardById(session.ids[0]))session.ids.shift();return cardById(session.ids[0]);}
  function reveal(){if(!session||session.revealed)return;session.revealed=true;render();}
  async function grade(r){
    if(!session?.revealed)return;const c=nextCard();if(!c)return;
    if(session.mode==='due')lastReview=await mutate(s=>reviewCard(s,c.id,r));else {
      lastReview=null;
      if(session.mode==='mistakes'&&r==='good')await mutate(s=>{s.examMisses=(s.examMisses||[]).filter(id=>id!==c.id);});
      if(session.mode==='exam-plan')await mutate(s=>{const plan=s.plans?.find(p=>p.deckId===deckId);if(plan&&!plan.covered.includes(c.id))plan.covered.push(c.id);});
    }
    session.last=c.id;session.ids.shift();session.done++;if(session.mode==='due'){const waiting=queueFor(state,deckId).filter(x=>['learning','relearning'].includes(x.stage)&&!session.ids.includes(x.id));for(const x of waiting){session.ids.push(x.id);session.total++;}}session.revealed=false;session.typed='';session.choice=null;session.hint=false;session.stepCount=0;render();
  }
  async function undo(){if(!lastReview||!session)return;const log=lastReview;const ok=await mutate(s=>undoReview(s,log.id));if(ok){session.ids.unshift(log.cardId);session.done=Math.max(0,session.done-1);session.revealed=false;session.choice=null;session.typed='';lastReview=null;render();}}
  function study(){
    const m=frame({side:false}),c=nextCard();heading(m,session.mode==='due'?b('Tekrar oturumu','Review session'):modeLabel(session.mode),currentDeck()?.name||b('Tüm desteler','All decks'),[button(b('Oturumu bitir','End session'),()=>navigate('home'))]);
    if(!c){const done=add(el('section',undefined,'fc-complete'),el('div','✓','fc-check'),el('h1',b('Tur tamamlandı','Round complete')),el('p',session.done+' '+b('kart çalışıldı.','cards studied.')),button(b('Destelere dön','Back to decks'),()=>navigate('home'),'fc-button fc-primary'));if(lastReview)done.append(button(b('Son cevabı geri al','Undo last review'),undo));m.append(done);return;}
    const progress=el('progress',undefined,'fc-progress');progress.max=Math.max(session.total,1);progress.value=session.done;progress.setAttribute('aria-label',b('Oturum ilerlemesi','Session progress'));
    const meta=add(el('div',undefined,'fc-session-meta'),el('span',deckPath(state.decks,c.deckId)+' · '+typeLabel(c.type)),el('span',session.done+' / '+session.total));m.append(meta,progress);
    const layout=el('div',undefined,'fc-study-layout'),paper=el('div',undefined,'fc-study-paper');
    const card=el('section',undefined,'fc-study-card');card.tabIndex=-1;
    const changed=session.renderedCardId!==c.id;session.renderedCardId=c.id;
    if(changed)card.classList.add('fc-card-enter');
    const q=renderText(question(c,session.revealed));q.classList.add('fc-question');
    card.append(el('small',b('Soru','Question'),'fc-card-label'),q);
    appendStudyMedia(c,card,'front',session.revealed);
    if(c.type==='clinical'&&c.steps?.length){card.append(stepList(c.steps,session.revealed?c.steps.length:session.stepCount));if(!session.revealed&&session.stepCount<c.steps.length)card.append(button(b('Sonraki bulgu','Next finding'),()=>{session.stepCount++;render();}));}

    if(c.type==='typed'&&!session.revealed){const typed=input(session.typed);typed.placeholder=b('Cevabını yaz…','Type your answer…');typed.oninput=()=>session.typed=typed.value;typed.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();reveal();}};card.append(typed);queueMicrotask(()=>{if(typed.isConnected&&!root.hidden)typed.focus({preventScroll:true});});}
    if(c.type==='choice'){
      const opts=[...new Set([c.back,...c.choices])].sort((a,b)=>{const hash=t=>[...c.id+t].reduce((v,k)=>Math.imul(v^k.charCodeAt(0),16777619),2166136261);return hash(a)-hash(b);});
      for(const x of opts){const control=button(x,()=>{session.choice=x;reveal();},'fc-choice');control.disabled=session.revealed;if(session.revealed){if(x===c.back)control.classList.add('correct');else if(x===session.choice)control.classList.add('incorrect');}card.append(control);}
    }
    if(c.hint&&!session.revealed)card.append(session.hint?renderText(c.hint):button(b('İpucu göster','Show hint'),()=>{session.hint=true;render();}));
    if(session.revealed){
      const answerText=c.type==='mechanism'&&!c.back?.trim()?'':answer(c),response=renderText(answerText);response.classList.add('fc-answer');
      if(answerText.length<=48&&!answerText.includes('\n')&&!/[{}<>*`]/.test(answerText))response.classList.add('fc-answer-short');
      card.append(el('div',undefined,'fc-answer-divider'),el('small',b('Cevap','Answer'),'fc-card-label'),response);
      if(c.type==='cloze'&&c.back)card.append(renderText(c.back));if(c.extra)card.append(add(el('div',undefined,'fc-extra'),renderText(c.extra)));
      if(c.type==='typed')card.append(el('p',normalizeAnswer(session.typed)===normalizeAnswer(c.back)?b('✓ Cevap eşleşiyor','✓ Answer matches'):b('Yazdığın: ','You typed: ')+session.typed,'fc-muted'));
      appendStudyMedia(c,card,'back',true);
      if(c.type==='mechanism'&&c.steps?.length)card.append(stepList(c.steps));
      appendSources(c,card);
      if(session.mode==='deep'){const related=linkedCards(state,c.id);if(related.length){const refs=el('details',undefined,'fc-disclosure');refs.append(el('summary',b('İlişkili bilgiler','Related knowledge')));for(const other of related.slice(0,12)){const d=el('details');d.append(el('summary',question(other).slice(0,140)),renderText(answer(other)));refs.append(d);}card.append(refs);}}

    }paper.append(card);
    if(!session.revealed)paper.append(button(b('Cevabı göster · Space','Show answer · Space'),reveal,'fc-button fc-primary fc-show'));
    else if(session.mode==='mistakes')paper.append(add(el('div',undefined,'fc-actions fc-mistake-actions'),button(b('Tekrar çalışacağım','Keep in mistakes'),()=>grade('again')),button(b('Artık biliyorum','I know this now'),()=>grade('good'),'fc-button fc-primary')));
    else if(session.mode!=='due')paper.append(button(b('Sonraki kart →','Next card →'),()=>grade('good'),'fc-button fc-primary fc-show'));
    else{const row=el('div',undefined,'fc-grades'),opt=state.decks.find(d=>d.id===c.deckId)?.options,now=Date.now();RATINGS.forEach((r,i)=>{const next=schedule(c,r,now,opt);const x=button('',()=>grade(r),'fc-grade '+r);add(x,el('small',formatInterval(next.due-now,tr())),el('strong',ratingLabel(r)),el('span',String(i+1)));row.append(x);});paper.append(row);}
    const actions=add(el('div',undefined,'fc-study-actions'),button(c.flag?'★ '+b('İşaretli','Flagged'):'☆ '+b('İşaretle','Flag'),async()=>{await mutate(s=>{const x=s.cards.find(x=>x.id===c.id);if(x)x.flag=!x.flag;});render();}),button(b('Bugün gizle','Bury'),async()=>{await mutate(s=>{const x=s.cards.find(x=>x.id===c.id);if(x)x.buriedUntil=tomorrow();});session.ids.shift();session.total--;session.revealed=false;session.typed='';session.choice=null;session.hint=false;session.stepCount=0;render();}));
    if(lastReview)actions.append(button(b('↶ Geri al','↶ Undo'),undo));paper.append(actions);
    const aside=el('aside',undefined,'fc-study-aside'),details=el('details',undefined,'fc-session-details');
    const currentSession=session;
    details.open=currentSession.detailsOpen??(window.innerWidth>=900);
    details.addEventListener('toggle',()=>{currentSession.detailsOpen=details.open;});
    const keys=el('dl',undefined,'fc-key-list');
    add(keys,el('dt','Space'),el('dd',b('Cevabı göster','Show answer')));
    if(session.mode==='due')for(const [i,r] of RATINGS.entries())add(keys,el('dt',String(i+1)),el('dd',ratingLabel(r)));
    add(details,el('summary',b('Klavye kısayolları','Keyboard shortcuts')),keys);
    add(aside,el('h2',b('Oturum','Session')),el('p',deckPath(state.decks,c.deckId),'fc-aside-deck'),el('div',session.done+' / '+session.total,'fc-aside-count'),details);
    add(layout,paper,aside);m.append(layout);
    if(c.type!=='typed'||session.revealed)card.focus({preventScroll:true});
  }
  function keydown(e){if(root.hidden||document.querySelector('dialog[open]')||screen!=='study'||!session||busy||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,textarea,select,video,audio,a'))return;
    if((e.key===' '||e.key==='Enter')&&!session.revealed&&!e.target.closest('button:not(.fc-show)')){e.preventDefault();reveal();}
    else if(session.revealed&&session.mode==='due'&&/^[1-4]$/.test(e.key)){e.preventDefault();run(()=>grade(RATINGS[Number(e.key)-1]));}}
  root.addEventListener('keydown',keydown);
  function download(filename,text,type='application/json'){const u=URL.createObjectURL(new Blob([text],{type})),a=el('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  function backup(){
    const m=frame();heading(m,b('Koleksiyon yedeği','Collection backup'),b('Kartlar, tekrar geçmişi ve yüklenen medya.','Cards, review history, and uploaded media.'));
    const panel=add(el('section',undefined,'fc-panel'),el('h2',b('Tam yedek','Full backup')),el('p',b('Flashcards verileri bu tarayıcıda saklanır. Başka bir cihaza taşımak için yedek indir.','Flashcards are stored in this browser. Download a backup to move them to another device.')));
    panel.append(button(b('JSON yedeği indir','Download JSON backup'),async()=>{busy=true;try{const current=await repository.read();download('IKRA-flashcards.json',JSON.stringify(await makeBackup(repository,current)));notify(b('Yedek hazır.','Backup ready.'));}finally{busy=false;}},'fc-button fc-primary'));
    panel.append(button(b('TSV kartları dışa aktar','Export cards as TSV'),()=>{const escape=v=>'"'+String(v).replaceAll('"','""')+'"';download('IKRA-cards.tsv',[['Front','Back','Tags','Deck'],...scoped().map(c=>[question(c),answer(c),c.tags.join(' '),deckPath(state.decks,c.deckId)])].map(row=>row.map(escape).join('\t')).join('\n'),'text/tab-separated-values');}));
    const file=field(panel,b('JSON yedeğinden geri yükle','Restore from JSON backup'),input('','file'));file.accept='.json,application/json';
    panel.append(button(b('Yedeği geri yükle','Restore backup'),async()=>{const f=file.files[0];if(!f)return;busy=true;try{const parsed=await parseBackup(JSON.parse(await f.text()));if(!window.confirm(b('Tüm mevcut Flashcards koleksiyonu bu yedekle değiştirilecek. Devam?','Replace the entire current Flashcards collection with this backup?')))return;state=await repository.replace(parsed.state,parsed.media);deckId=null;selected.clear();screen='home';render();notify(b('Yedek geri yüklendi.','Backup restored.'));}finally{busy=false;}},'fc-button fc-danger'));m.append(panel);
  }
  function importScreen(){
    const m=frame();heading(m,b('Kartları içe aktar','Import cards'),b('CSV / TSV veya Anki düz metin dışa aktarımı.','CSV / TSV or Anki plain-text export.'));
    const panel=el('section',undefined,'fc-panel fc-form'),file=field(panel,b('Dosya seç','Choose file'),input('','file'));file.accept='.csv,.tsv,.txt,text/plain,text/csv';
    const target=field(panel,b('Hedef deste','Target deck'),select([['',b('Yeni deste oluştur','Create a new deck')],...deckTree(state.decks).map(d=>[d.id,deckPath(state.decks,d.id)])],deckId||''));
    const name=field(panel,b('Yeni deste adı','New deck name'),input(b('İçe aktarılan kartlar','Imported cards')));
    const source=field(panel,b('Veya metni yapıştır (Soru, Cevap, Etiketler)','Or paste text (Front, Back, Tags)'),textarea('',9));
    const delimiter=field(panel,b('Ayırıcı','Separator'),select([['auto',b('Otomatik','Auto')],[',',b('Virgül','Comma')],['\t','Tab'],[';',b('Noktalı virgül','Semicolon')]],'auto'));
    const first=el('input');first.type='checkbox';first.checked=true;panel.append(add(el('label',undefined,'fc-checkline'),first,el('span',b('İlk satır başlık içeriyorsa atla','Skip first row if it contains headers'))));
    file.onchange=()=>run(async()=>{if(file.files[0])source.value=await file.files[0].text();});
    panel.append(button(b('Kartları içe aktar','Import cards'),async()=>{
      // Anki text exports can start with metadata comments; no HTML is executed.
      const raw=source.value.replace(/^#(?:separator|html|tags column|deck column|notetype column|guid column|notetype):.*(?:\r?\n|$)/gm,'');
      let rows=parseDelimited(raw,delimiter.value==='auto'?undefined:delimiter.value);if(first.checked&&/^(front|question|soru)$/i.test(rows[0]?.[0]?.trim()))rows.shift();
      rows=rows.filter(row=>row.length>=2&&row[0].trim()&&row[1].trim());if(!rows.length)throw Error(b('Geçerli kart bulunamadı.','No valid cards found.'));if(rows.length>10000)throw Error('Import limit: 10,000 rows');
      await mutate(s=>{let id=target.value;if(!id){const d=makeDeck(name.value);s.decks.push(d);id=d.id;}if(!s.decks.some(d=>d.id===id))throw Error('Deck no longer exists');
        for(const row of rows){const text=row[0].slice(0,50000);s.cards.push(...cardVariants({deckId:id,type:clozeGroups(text).length?'cloze':'basic',front:text,back:row[1].slice(0,50000),tags:(row[2]||'').split(/[\s,]+/).filter(Boolean)}));}deckId=id;});
      screen='browse';render();notify(rows.length+' '+b('satır içe aktarıldı.','rows imported.'));
    },'fc-button fc-primary'));m.append(panel);
  }
  function render(){if(disposed||!loaded)return;if(root.hidden){needsRender=true;return;}needsRender=false;clearStatus();switch(screen){case 'browse':browse();break;case 'detail':{const c=cardById(detailId);if(c)cardDetail(c);else browse();break;}case 'stats':stats();break;case 'modes':modes();break;case 'network':network();break;case 'examSetup':examSetup();break;case 'exam':examScreen();break;case 'examResult':examResult();break;case 'study':study();break;case 'backup':backup();break;case 'import':importScreen();break;default:home();}}
  const language=()=>{if(!root.hidden&&loaded&&!editorDirty&&!['cardEditor','deckEditor'].includes(screen))render();};
  document.addEventListener('ikra-language',language);
  const unsubscribe=store.subscribe(sync);sync();
  return {async addAnatomyCard(name,blob){if(!blob)throw Error('Anatomy image unavailable');const id=uid();await mutate(s=>{let deck=s.decks.find(d=>d.name==='Anatomy Lab'&&!d.parentId);if(!deck){deck=makeDeck('Anatomy Lab');s.decks.push(deck);}if(s.cards.some(c=>c.deckId===deck.id&&c.back===name))return;s.cards.push(makeCard({deckId:deck.id,type:'anatomy',front:'Identify the highlighted anatomical structure.',back:name,extra:'BodyParts3D, © The Database Center for Life Science · CC BY 4.0',media:[{id,kind:'image',side:'front',name:'Anatomy model.png'}],tags:['anatomy']}));},[{id,blob}]);needsRender=true;},dispose(){disposed=true;unsubscribe();releaseURLs();document.removeEventListener('ikra-language',language);root.remove();tab.remove();document.body.classList.remove('flashcards-active');void repository.close?.();}};
}

