import { bilingual as b, localizedText } from '../i18n/bindings.js';
import { DAY, RATINGS, TYPES, uid, newCollection, makeDeck, deckTree, descendants, deckPath, cardVariants, question, answer, normalizeAnswer, freshSchedule, schedule, queueFor, summary, reviewCard, undoReview, formatInterval, historySeries, forecast, safeMediaURL, parseDelimited, tomorrow, clozeGroups, deckOptions } from '../core/flashcards.js';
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
  let state=newCollection(),deckId=null,screen='home',filter='all',search='',selected=new Set(),session=null,lastReview=null,busy=false,disposed=false,editorDirty=false,detailId=null,urls=[],loaded=false,loading=null,needsRender=false;
  const typeLabel=type=>({basic:b('Temel','Basic'),reverse:b('Çift yönlü','Two-way'),cloze:'Cloze',typed:b('Yazarak cevapla','Typed answer'),choice:b('Çoktan seçmeli','Multiple choice'),occlusion:b('Görsel maskeleme','Image occlusion')})[type]||type;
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
    try{const result=await repository.mutate(fn,{media});state=result.state;return result.result;}
    finally{busy=false;root.removeAttribute('aria-busy');}
  }
  function releaseURLs(){for(const url of urls)URL.revokeObjectURL(url);urls=[];}
  function selectDeck(id){if(!leaveEditor())return;deckId=id;screen='home';selected.clear();session=null;render();}
  function leaveEditor(){if(editorDirty&&!window.confirm(b('Kaydedilmemiş değişikliklerden vazgeçilsin mi?','Discard unsaved changes?')))return false;editorDirty=false;return true;}
  function navigate(next){if(!leaveEditor())return;screen=next;session=null;render();}
  function sync(){
    const active=!!store.state.flashcardsView,opening=active&&root.hidden;
    root.hidden=!active;document.body.classList.toggle('flashcards-active',active);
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
  tab.onclick=()=>run(()=>store.update(d=>{d.flashcardsView=true;d.memoView=false;d.prayerHub=false;}));
  function header(){
    const row=el('header',undefined,'fc-header'),nav=el('nav',undefined,'fc-nav');
    nav.setAttribute('aria-label',b('Kart menüsü','Cards navigation'));
    for(const [key,label] of [['home',b('Desteler','Decks')],['browse',b('Kartlar','Browse')],['stats',b('İstatistik','Insights')]]){
      const x=button(label,()=>navigate(key));x.setAttribute('aria-current',screen===key?'page':'false');nav.append(x);
    }
    const more=el('details',undefined,'fc-more'),trigger=el('summary',b('Diğer','More'),'fc-button');trigger.setAttribute('aria-label',b('Diğer kart işlemleri','More card actions'));
    more.append(trigger,add(el('div',undefined,'fc-more-menu'),button(b('İçe aktar','Import'),()=>navigate('import')),button(b('Yedekle','Backup'),()=>navigate('backup'))));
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
    const easy=field(options,b('İlk kolay tekrar (gün)','First easy interval (days)'),input(opt.easyDays,'number'));easy.min=2;easy.max=30;easy.required=true;const advanced=el('details',undefined,'fc-disclosure');advanced.append(el('summary',b('Tekrar ayarları','Review settings')),options);advanced.open=!!deck;form.append(advanced);
    const save=el('button',b('Kaydet','Save'),'fc-button fc-primary');save.type='submit';const actions=add(el('div',undefined,'fc-actions'),save);
    if(deck)actions.append(button(b('Desteyi sil','Delete deck'),async()=>{const ids=descendants(state.decks,deck.id),count=state.cards.filter(c=>ids.has(c.deckId)).length;if(!window.confirm(b(`${count} kart ve alt dallar silinecek. Devam?`,`Delete ${count} cards and all subdecks?`)))return;await mutate(s=>{const removed=descendants(s.decks,deck.id),removedCards=new Set(s.cards.filter(c=>removed.has(c.deckId)).map(c=>c.id));s.decks=s.decks.filter(d=>!removed.has(d.id));s.cards=s.cards.filter(c=>!removedCards.has(c.id));s.cards.forEach(c=>{if(removedCards.has(c.parentId))c.parentId=null;});s.history=s.history.filter(h=>!removedCards.has(h.cardId));});deckId=null;editorDirty=false;screen='home';render();},'fc-button fc-danger'));
    form.append(actions);form.oninput=()=>editorDirty=true;
    form.onsubmit=e=>{e.preventDefault();run(async()=>{const title=name.value.trim();if(!title)return;let id=deck?.id;
      await mutate(s=>{if(deck){const d=s.decks.find(d=>d.id===id);if(!d)throw Error('Deck no longer exists');if(parent.value&&descendants(s.decks,id).has(parent.value))throw Error('Invalid parent');Object.assign(d,{name:title,parentId:parent.value||null,options:deckOptions({newLimit:lim.value,reviewLimit:reviews.value,easyDays:easy.value})});}else{const d=makeDeck(title,parent.value||null,{newLimit:lim.value,reviewLimit:reviews.value,easyDays:easy.value});id=d.id;s.decks.push(d);}});
      deckId=id;editorDirty=false;if(thenCard)cardEditor();else{screen='home';render();}});};m.append(form);name.focus();
  }
  function renderText(text){
    const node=el('div',undefined,'fc-rich');node.dir='auto';
    // User text is rendered as text nodes, with only small, safe formatting tokens.
    for(const line of String(text||'').split('\n')){const p=el('p');for(const part of line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|`[^`]+`)/g)){
      if(part.startsWith('**')&&part.endsWith('**'))p.append(el('strong',part.slice(2,-2)));
      else if(part.startsWith('*')&&part.endsWith('*'))p.append(el('em',part.slice(1,-1)));
      else if(part.startsWith('~~')&&part.endsWith('~~'))p.append(el('s',part.slice(2,-2)));
      else if(part.startsWith('`')&&part.endsWith('`'))p.append(el('code',part.slice(1,-1)));
      else p.append(document.createTextNode(part));
    }node.append(p);}return node;
  }
  function formatToolbar(target){
    const row=el('div',undefined,'fc-format');for(const [label,open,close] of [['B','**','**'],['I','*','*'],['S','~~','~~'],['Code','`','`'],['Cloze','{{c1::','}}']]){
      const control=button(label,()=>{const start=target.selectionStart,end=target.selectionEnd;target.setRangeText(open+target.value.slice(start,end)+close,start,end,'end');target.focus();editorDirty=true;});if(label==='Cloze')control.dataset.clozeTool='';row.append(control);}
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
      if(m.kind==='link'){const a=el('a',m.name||url);a.href=url;a.target='_blank';a.rel='noopener noreferrer';slot.append(a);return;}
      if(m.kind==='image'){const wrap=el('div',undefined,'fc-image-wrap'),img=el('img');img.src=url;img.alt=m.name||b('Kart görseli','Card image');img.draggable=false;wrap.append(img);slot.append(wrap);
        const draw=()=>{wrap.querySelectorAll('.fc-mask').forEach(x=>x.remove());masks.forEach((r,i)=>{if(!editor&&(revealed||i!==target))return;const mask=el('span',editor?String(i+1):'?', 'fc-mask');Object.assign(mask.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});wrap.append(mask);});};
        draw();if(editor){let start=null;wrap.classList.add('fc-mask-editor');const point=e=>{const r=wrap.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};};wrap.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();start=point(e);wrap.setPointerCapture(e.pointerId);};wrap.onpointerup=e=>{if(!start)return;const end=point(e),r={x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.abs(end.x-start.x),h:Math.abs(end.y-start.y)};start=null;if(r.w>.015&&r.h>.015){masks.push(r);draw();onMask?.();}};wrap.onpointercancel=()=>start=null;}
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
    const choices=textarea(card?.choices?.join('\n')||'',4);field(main,b('Yanlış seçenekler · satır başına bir','Distractors · one per line'),choices);
    meta.append(el('summary',b('Etiket, ipucu ve bağlantılı kart','Tags, hint & linked card')));attachments.append(el('summary',b('Medya ekle · görsel, ses, video','Add media · image, audio, video')));aside.append(meta,attachments);
    const tags=field(meta,b('Etiketler · virgülle ayır','Tags · comma separated'),input(card?.tags?.join(', ')||''));
    const hint=field(meta,b('İpucu','Hint'),textarea(card?.hint||'',2));const extra=field(meta,b('Ek açıklama / kaynak','Extra notes / source'),textarea(card?.extra||'',3));
    const candidates=state.cards.filter(c=>c.id!==card?.id);const parent=field(meta,b('Bağlı üst kart','Parent card'),select([['',b('Bağımsız kart','No parent')],...candidates.map(c=>[c.id,(question(c)||typeLabel(c.type)).slice(0,95)])],card?.parentId||parentCard?.id||''));
    const media=structuredClone(card?.media||[]),masks=structuredClone(card?.masks||[]),pending=[],mediaList=el('div',undefined,'fc-media-list'),maskArea=el('div',undefined,'fc-mask-area'),maskCount=el('p','','fc-muted');
    attachments.append(mediaList);
    const side=field(attachments,b('Medya konumu','Media side'),select([['front',b('Ön yüz','Front')],['back',b('Arka yüz','Back')]],'front'));
    const upload=field(attachments,b('Dosya ekle · maks. 50 MB','Attach file · max 50 MB'),input('','file'));upload.accept='image/png,image/jpeg,image/webp,image/gif,image/avif,audio/*,video/*';upload.multiple=true;
    const url=field(attachments,b('HTTPS medya / video bağlantısı','HTTPS media / video URL'),input('','url'));
    const kind=field(attachments,b('Bağlantı türü','Link type'),select([['link',b('Web / YouTube bağlantısı','Web / YouTube link')],['image',b('Görsel','Image')],['audio',b('Ses','Audio')],['video',b('Video dosyası','Video file')]],'link'));
    attachments.append(button(b('Bağlantı ekle','Add URL'),()=>{const clean=safeMediaURL(url.value);if(!clean){notify(b('Geçerli bir HTTPS adresi gir.','Enter a valid HTTPS URL.'),true);return;}media.push({url:clean,kind:kind.value,side:side.value,name:clean});url.value='';editorDirty=true;showMedia();}));
    function showMedia(){
      mediaList.replaceChildren();maskArea.replaceChildren();
      media.forEach((item,i)=>{const row=add(el('div',undefined,'fc-attachment'),el('span',item.kind==='image'?'▧':item.kind==='audio'?'♪':item.kind==='video'?'▶':'↗'),el('span',item.name||item.kind),button('×',()=>{if(item.kind==='image'&&item.side==='front')masks.splice(0);media.splice(i,1);editorDirty=true;showMedia();},'fc-button fc-square'));mediaList.append(row);});
      if(type.value==='occlusion'){
        const image=media.find(x=>x.kind==='image'&&x.side==='front');maskArea.append(el('h3',b('Gizlenecek alanlar','Areas to hide')),el('p',b('Görsel üzerinde sürükleyerek kutular çiz. Her kutudan bir kart oluşur.','Drag rectangles over the image. Each rectangle becomes a card.'),'fc-muted'));
        if(image)mediaElement(image,maskArea,{masks,pending,editor:true,onMask:()=>{editorDirty=true;maskCount.textContent=masks.length+' '+b('maske','masks');}});else maskArea.append(el('p',b('Ön yüze bir görsel ekle.','Attach an image on the front.')));
        maskCount.textContent=masks.length+' '+b('maske','masks');maskArea.append(maskCount,button(b('Son maskeyi kaldır','Undo last mask'),()=>{masks.pop();editorDirty=true;showMedia();}));
      }
    }
    upload.onchange=()=>run(()=>{const files=[...upload.files];for(const f of files){const k=mediaKind(f);if(!k||f.size>MAX_MEDIA)throw Error(b('Desteklenmeyen dosya veya 50 MB sınırı.','Unsupported file or 50 MB limit.'));}
      for(const f of files){const id=uid();pending.push({id,blob:f});media.push({id,kind:mediaKind(f),side:side.value,name:f.name});}upload.value='';editorDirty=true;showMedia();});
    function updateType(){const c=type.value;choices.parentElement.hidden=c!=='choice';maskArea.hidden=c!=='occlusion';if(c==='occlusion')attachments.open=true;main.querySelectorAll('[data-cloze-tool]').forEach(x=>x.hidden=c!=='cloze');
      guide.hidden=c==='basic';guide.textContent=c==='cloze'?b('Örn. Kalp {{c1::dört}} odacıktan oluşur. c2 ikinci bir kart üretir.','E.g. The heart has {{c1::four}} chambers. c2 creates another card.'):c==='reverse'?b('İki yönde ayrı tekrar planı oluşturulur.','Creates a separate schedule for each direction.'):c==='typed'?b('Yazdığın cevap kaydedilmiş cevapla karşılaştırılır.','Your typed answer is compared with the saved answer.'):c==='choice'?b('Arka yüzde doğru cevabı yaz.','Put the correct answer on the back.'):c==='occlusion'?b('Medya alanında görsel ekle ve maske çiz.','Attach an image and draw masks below.'):'';
      showMedia();}
    type.onchange=updateType;attachments.append(maskArea);meta.open=!!(card?.tags?.length||card?.hint||card?.extra||card?.parentId||parentCard);attachments.open=!!media.length||type.value==='occlusion';
    const preview=button(b('Önizle','Preview'),()=>{const previewBox=el('section',undefined,'fc-preview fc-panel');previewBox.append(el('h3',b('Önizleme','Preview')),renderText(front.value),el('hr'),renderText(back.value));form.querySelector('.fc-preview')?.remove();form.append(previewBox);});
    const save=el('button',b('Kartı kaydet','Save card'),'fc-button fc-primary');save.type='submit';
    const actions=add(el('div',undefined,'fc-editor-actions'),preview,save);form.append(main,aside,actions);m.append(form);updateType();form.oninput=()=>editorDirty=true;
    form.onsubmit=e=>{e.preventDefault();run(async()=>{
      const values={deckId:deck.value,type:type.value,front:front.value.trim(),back:back.value.trim(),hint:hint.value.trim(),extra:extra.value.trim(),tags:[...new Set(tags.value.split(',').map(s=>s.trim()).filter(Boolean))],media,masks,choices:choices.value.split('\n').map(x=>x.trim()).filter(Boolean),parentId:parent.value||null};
      if((!values.front&&!media.some(x=>x.side==='front'))||(values.type!=='cloze'&&values.type!=='occlusion'&&!values.back&&!media.some(x=>x.side==='back')))throw Error(b('Soru ve cevap alanlarını doldur.','Fill the question and answer.'));
      if(values.type==='choice'&&(!values.back||!values.choices.length||values.choices.some(x=>normalizeAnswer(x)===normalizeAnswer(values.back))))throw Error(b('Doğru cevap ve farklı seçenekler ekle.','Add a correct answer and distinct distractors.'));
      if(values.type==='cloze'&&!clozeGroups(values.front).length)throw Error(b('En az bir cloze alanı ekle.','Add at least one cloze deletion.'));
      if(values.type==='occlusion'&&(!masks.length||!media.some(x=>x.kind==='image'&&x.side==='front')))throw Error(b('Görsel ve maske gerekli.','An image and mask are required.'));
      await mutate(s=>{
        if(!s.decks.some(d=>d.id===values.deckId))throw Error('Deck no longer exists');
        if(values.parentId){let p=values.parentId,seen=new Set();while(p){if(p===card?.id||seen.has(p))throw Error('Card branch would form a cycle');seen.add(p);p=s.cards.find(c=>c.id===p)?.parentId;}if(!s.cards.some(c=>c.id===values.parentId))throw Error('Parent card no longer exists');}
        if(card){const c=s.cards.find(c=>c.id===card.id);if(!c)throw Error('Card no longer exists');
          if(c.type==='cloze'&&!clozeGroups(values.front).includes(c.clozeIndex))throw Error(b('Bu kartın cloze numarasını koru.','Keep this card’s cloze number.'));
          if(c.type==='occlusion'&&c.maskIndex>=masks.length)throw Error(b('Bu kartın maskesini koru.','Keep this card’s mask.'));
          Object.assign(c,values,{updated:Date.now()});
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
    if(c.extra)face.append(renderText(c.extra));m.append(face);
    const related=add(el('section',undefined,'fc-panel'),el('h2',b('Bilgi dalları','Knowledge branches')));const parent=cardById(c.parentId),children=state.cards.filter(x=>x.parentId===c.id);
    if(parent)related.append(button('↑ '+(question(parent)||typeLabel(parent.type)).slice(0,150),()=>cardDetail(parent)));
    for(const child of children)related.append(button('↳ '+(question(child)||typeLabel(child.type)).slice(0,150),()=>cardDetail(child)));
    related.append(button(b('+ Bağlı kart ekle','+ Add linked card'),()=>cardEditor(null,c)));m.append(related);
    const activity=add(el('section',undefined,'fc-panel'),el('h2',b('Tekrar bilgisi','Review information')),add(el('div',undefined,'fc-metrics'),metric(b('Durum','Status'),stageLabel(c)),metric(b('Tekrar','Reviews'),c.reps),metric(b('Aralık','Interval'),c.interval+'d'),metric(b('Unutma','Lapses'),c.lapses)),el('p',b('Sonraki tekrar: ','Next review: ')+new Date(c.due).toLocaleString()));m.append(activity);
  }
  function ratingLabel(r){return {again:b('Tekrar','Again'),hard:b('Zor','Hard'),good:b('İyi','Good'),easy:b('Kolay','Easy')}[r];}
  function startStudy(mode){
    const cards=queueFor(state,deckId,Date.now(),mode);session={mode,ids:cards.map(c=>c.id),total:cards.length,done:0,revealed:false,typed:'',choice:null,hint:false,last:null};screen='study';lastReview=null;render();
  }
  function nextCard(){if(!session)return null;while(session.ids.length&&!cardById(session.ids[0]))session.ids.shift();return cardById(session.ids[0]);}
  function reveal(){if(!session||session.revealed)return;session.revealed=true;render();}
  async function grade(r){
    if(!session?.revealed)return;const c=nextCard();if(!c)return;
    if(session.mode==='due')lastReview=await mutate(s=>reviewCard(s,c.id,r));else lastReview=null;
    session.last=c.id;session.ids.shift();session.done++;if(session.mode==='due'){const waiting=queueFor(state,deckId).filter(x=>['learning','relearning'].includes(x.stage)&&!session.ids.includes(x.id));for(const x of waiting){session.ids.push(x.id);session.total++;}}session.revealed=false;session.typed='';session.choice=null;session.hint=false;render();
  }
  async function undo(){if(!lastReview||!session)return;const log=lastReview;const ok=await mutate(s=>undoReview(s,log.id));if(ok){session.ids.unshift(log.cardId);session.done=Math.max(0,session.done-1);session.revealed=false;session.choice=null;session.typed='';lastReview=null;render();}}
  function study(){
    const m=frame({side:false}),c=nextCard();heading(m,session.mode==='cram'?b('Serbest pratik','Free practice'):b('Tekrar oturumu','Review session'),currentDeck()?.name||b('Tüm desteler','All decks'),[button(b('Oturumu bitir','End session'),()=>navigate('home'))]);
    if(!c){const done=add(el('section',undefined,'fc-complete'),el('div','✓','fc-check'),el('h1',b('Tur tamamlandı','Round complete')),el('p',session.done+' '+b('kart çalışıldı.','cards studied.')),button(b('Destelere dön','Back to decks'),()=>navigate('home'),'fc-button fc-primary'));if(lastReview)done.append(button(b('Son cevabı geri al','Undo last review'),undo));m.append(done);return;}
    const progress=el('progress',undefined,'fc-progress');progress.max=Math.max(session.total,1);progress.value=session.done;progress.setAttribute('aria-label',b('Oturum ilerlemesi','Session progress'));
    const meta=add(el('div',undefined,'fc-session-meta'),el('span',deckPath(state.decks,c.deckId)+' · '+typeLabel(c.type)),el('span',session.done+' / '+session.total));m.append(meta,progress);
    const layout=el('div',undefined,'fc-study-layout'),paper=el('div',undefined,'fc-study-paper');
    const card=el('section',undefined,'fc-study-card');card.tabIndex=-1;
    const changed=session.renderedCardId!==c.id;session.renderedCardId=c.id;
    if(changed)card.classList.add('fc-card-enter');
    const q=renderText(question(c,session.revealed));q.classList.add('fc-question');
    card.append(el('small',b('Soru','Question'),'fc-card-label'),q);
    for(const media of c.media.filter(m=>m.side==='front'))mediaElement(media,card,c.type==='occlusion'&&media.kind==='image'?{masks:c.masks,target:c.maskIndex,revealed:session.revealed}:{});
    if(c.type==='typed'&&!session.revealed){const typed=input(session.typed);typed.placeholder=b('Cevabını yaz…','Type your answer…');typed.oninput=()=>session.typed=typed.value;typed.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();reveal();}};card.append(typed);queueMicrotask(()=>{if(typed.isConnected&&!root.hidden)typed.focus({preventScroll:true});});}
    if(c.type==='choice'){
      const opts=[...new Set([c.back,...c.choices])].sort((a,b)=>{const hash=t=>[...c.id+t].reduce((v,k)=>Math.imul(v^k.charCodeAt(0),16777619),2166136261);return hash(a)-hash(b);});
      for(const x of opts){const control=button(x,()=>{session.choice=x;reveal();},'fc-choice');control.disabled=session.revealed;if(session.revealed){if(x===c.back)control.classList.add('correct');else if(x===session.choice)control.classList.add('incorrect');}card.append(control);}
    }
    if(c.hint&&!session.revealed)card.append(session.hint?renderText(c.hint):button(b('İpucu göster','Show hint'),()=>{session.hint=true;render();}));
    if(session.revealed){
      const answerText=answer(c),response=renderText(answerText);response.classList.add('fc-answer');
      if(answerText.length<=48&&!answerText.includes('\n')&&!/[{}<>*`]/.test(answerText))response.classList.add('fc-answer-short');
      card.append(el('div',undefined,'fc-answer-divider'),el('small',b('Cevap','Answer'),'fc-card-label'),response);
      if(c.type==='cloze'&&c.back)card.append(renderText(c.back));if(c.extra)card.append(add(el('div',undefined,'fc-extra'),renderText(c.extra)));
      if(c.type==='typed')card.append(el('p',normalizeAnswer(session.typed)===normalizeAnswer(c.back)?b('✓ Cevap eşleşiyor','✓ Answer matches'):b('Yazdığın: ','You typed: ')+session.typed,'fc-muted'));
      for(const media of c.media.filter(m=>m.side==='back'))mediaElement(media,card);
    }paper.append(card);
    if(!session.revealed)paper.append(button(b('Cevabı göster · Space','Show answer · Space'),reveal,'fc-button fc-primary fc-show'));
    else if(session.mode==='cram')paper.append(button(b('Sonraki kart →','Next card →'),()=>grade('good'),'fc-button fc-primary fc-show'));
    else{const row=el('div',undefined,'fc-grades'),opt=state.decks.find(d=>d.id===c.deckId)?.options,now=Date.now();RATINGS.forEach((r,i)=>{const next=schedule(c,r,now,opt);const x=button('',()=>grade(r),'fc-grade '+r);add(x,el('small',formatInterval(next.due-now,tr())),el('strong',ratingLabel(r)),el('span',String(i+1)));row.append(x);});paper.append(row);}
    const actions=add(el('div',undefined,'fc-study-actions'),button(c.flag?'★ '+b('İşaretli','Flagged'):'☆ '+b('İşaretle','Flag'),async()=>{await mutate(s=>{const x=s.cards.find(x=>x.id===c.id);if(x)x.flag=!x.flag;});render();}),button(b('Bugün gizle','Bury'),async()=>{await mutate(s=>{const x=s.cards.find(x=>x.id===c.id);if(x)x.buriedUntil=tomorrow();});session.ids.shift();session.total--;session.revealed=false;session.typed='';session.choice=null;session.hint=false;render();}));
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
  function render(){if(disposed||!loaded)return;if(root.hidden){needsRender=true;return;}needsRender=false;clearStatus();switch(screen){case 'browse':browse();break;case 'detail':{const c=cardById(detailId);if(c)cardDetail(c);else browse();break;}case 'stats':stats();break;case 'study':study();break;case 'backup':backup();break;case 'import':importScreen();break;default:home();}}
  const language=()=>{if(!root.hidden&&loaded&&!editorDirty&&!['cardEditor','deckEditor'].includes(screen))render();};
  document.addEventListener('ikra-language',language);
  const unsubscribe=store.subscribe(sync);sync();
  return {dispose(){disposed=true;unsubscribe();releaseURLs();document.removeEventListener('ikra-language',language);root.remove();tab.remove();document.body.classList.remove('flashcards-active');void repository.close?.();}};
}

