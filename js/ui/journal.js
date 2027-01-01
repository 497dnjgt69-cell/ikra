import {prayerNames} from '../domain/prayer-timer.js';

export function createJournal({store}) {
 const tab=document.createElement('button'), dialog=document.createElement('dialog');
 tab.id='journal-tab';tab.type='button';tab.textContent='Journal';
 document.querySelector('#modes').append(tab);
 dialog.dataset.i18nManaged='';
 document.body.append(dialog);
 const root=document.createElement('div');
 dialog.append(root);
 const shadow=root.attachShadow({mode:'open'});
 dialog.style.cssText='background:transparent;border:none;padding:0;max-width:100vw;max-height:100dvh;width:1040px;color:#273d34;overflow:auto';
 const style=document.createElement('style');
 style.textContent='dialog:has(> .journal-host)::backdrop{background:#061d19ba;backdrop-filter:blur(9px)}';
 root.className='journal-host';document.head.append(style);
 shadow.innerHTML=`<style>
 *{box-sizing:border-box}
 main{font:16px Georgia,serif;padding:16px;perspective:1600px;text-align:left;color:#253f34}
 nav,footer,.row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
 nav,footer{justify-content:space-between;color:#ffefcc}
 nav{margin-bottom:10px}
 button,input,textarea,select{font:inherit;color:inherit;border:1px solid #a389534a;border-radius:6px;background:transparent;padding:7px;min-width:0}
 button{cursor:pointer;transition:background .2s}
 button:hover,button.on{background:#185545;color:#fff6df}
 nav button{background:#103e34;font:14px system-ui;padding:10px 13px;border-bottom:3px solid #bd9453}
 nav button.on,nav button:hover{background:#ebd4a3;color:#173d33}
 article{position:relative;display:grid;grid-template-columns:1fr 1fr;background:#103d33;border:8px solid #103d33;border-radius:15px;box-shadow:0 9px 24px #0005, inset 0 0 0 1px #cba35b}
 section{min-width:0;min-height:570px;padding:24px 32px;background:linear-gradient(90deg,#f2e6c9,#fff9e9 12%,#faf1dc 90%,#d7c7a7);border-radius:6px;box-shadow:0 3px #bbab8b,0 5px #ede0c2}
 section+section{background:linear-gradient(90deg,#cbbb9d,#f8efd9 9%,#fff8e7 90%,#eee0c0)}
 h2{font-size:28px;font-weight:normal;margin:8px 0 16px}
 h3,small{color:#896325;font:600 11px system-ui;letter-spacing:1.5px;text-transform:uppercase}
 h3{margin:18px 0 8px}
 textarea{display:block;width:100%;resize:vertical;line-height:27px;padding:0;border:none;border-radius:0;background:repeating-linear-gradient(transparent 0 26px,#a8875040 26px 27px)}
 input[type=text]{flex:1;width:115px}
 input[type=number]{width:64px}
 input{accent-color:#185545}
 .wheel{width:174px;height:174px;position:relative;border-radius:50%;margin:8px auto;box-shadow:0 0 0 3px #fff7df,0 0 0 4px #af9052}
 .wheel button{position:absolute;transform:translate(-50%,-50%);border:none;font:bold 12px Georgia;padding:5px}
 .wheel:after{content:'✧';position:absolute;inset:39%;border-radius:50%;display:grid;place-items:center;background:#fff6e2;color:#906928}
 .grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;font:13px system-ui}
 .grid button{padding:6px 0}
 .selected{outline:2px solid #9a6b22}
 .goal{border-bottom:1px solid #ad8b5438;padding:6px 0;overflow-wrap:anywhere}
 .goal span{flex:1;min-width:60px}
 progress{width:100%;height:6px;accent-color:#236455}
 table{width:100%;font:13px system-ui;text-align:center}
 td button{padding:3px;width:100%}
 .pixels{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}
 .pixels button{padding:5px 0;font-size:12px;background-color:#dfd4b9}
 .cover{position:absolute;inset:0 0 0 50%;transform-origin:left;background:radial-gradient(ellipse,#18604b,#073b31 70%,#052b25);border:5px double #c69f59;outline:1px solid #d2b46d;outline-offset:-16px;color:#f4d696;display:grid;place-content:center;text-align:center;letter-spacing:5px;font-size:30px;line-height:1.6;animation:open 1.85s both;pointer-events:none;backface-visibility:hidden}
 .cover svg{width:180px;margin:auto}
 .turn{animation:turn .35s;transform-origin:left}
 @keyframes turn{from{transform:perspective(950px) rotateY(-42deg);filter:brightness(.8)}}
 @keyframes open{0%,38%{transform:translateX(-50%)}55%{transform:none}100%{transform:rotateY(-178deg)}}
 article.open section{animation:appear 1.85s both}
 @keyframes appear{0%,48%{opacity:0}70%{opacity:1}}
 footer{padding:10px;font:13px system-ui}
 footer input{color-scheme:dark}
 @media(max-width:740px){main{padding:5px}article{display:block}section{padding:18px;min-height:0}.cover{left:0;animation-name:mobile}nav{justify-content:center}nav button{font-size:12px;padding:8px} @keyframes mobile{0%,40%{transform:none}100%{transform:rotateY(-175deg)}}}
 @media(prefers-reduced-motion:reduce){*{animation:none!important}.cover{display:none}}
 </style><main></main>`;
 const main=shadow.querySelector('main');
 const key='ikra-journal-v1', colors=['#f0ca72','#9bceae','#a0c1dd','#c2aedb','#ec9981','#e6adbb'];
 const pad=n=>String(n).padStart(2,'0');
 const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
 let data,date,page,en,error;
 const t=(tr,eng)=>en?eng:tr;
 function el(parent,tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);return node;
 }
 function btn(parent,label,fn,on=false){
  const b=el(parent,'button',label,on?'on':'');b.onclick=fn;return b;
 }
 function save(){
  try{localStorage.setItem(key,JSON.stringify(data));error=''}
  catch{error=t('Kaydedilemedi!','Save failed!')}
  shadow.querySelector('output').textContent=error||t('Cihaza kaydedildi','Saved locally');
 }
 function render(open=false){
  main.replaceChildren();
  const d=new Date(date+'T12:00:00'),y=d.getFullYear(),m=d.getMonth(),month=date.slice(0,7);
  const count=new Date(y,m+1,0).getDate(),day=data.days[date]||={};
  const fmt=(dt,opts)=>dt.toLocaleDateString(en?'en-CA':'tr-TR',opts);
  const title=fmt(d,{month:'long',year:'numeric'});
  const labels=t(['Günlük','Hedefler','Duygular','Namaz','Yılın renkleri'],['Diary','Goals','Emotions','Prayer','Year in Pixels']);
  const moods=t(['Neşeli','Huzurlu','Üzgün','Kaygılı','Öfkeli','Şaşkın'],['Happy','Calm','Sad','Anxious','Angry','Surprised']);
  const details=t(['Minnettar|Gururlu|Umutlu','Rahat|Güvende|Memnun','Yalnız|Kırgın|Çaresiz','Gergin|Endişeli|Bunalmış','Kızgın|Sabırsız|İncinmiş','Meraklı|Heyecanlı|Şoke'],['Grateful|Proud|Hopeful','Relaxed|Safe|Content','Lonely|Hurt|Helpless','Tense|Worried|Overwhelmed','Furious|Impatient|Offended','Curious|Excited|Shocked']);
  const go=i=>{page=i;render()};
  const jump=s=>{date=s;go(0)};
  const nav=el(main,'nav');
  labels.forEach((l,i)=>btn(nav,l,()=>go(i),page===i));
  btn(nav,'×',()=>dialog.close()).ariaLabel=t('Kapat','Close');
  const book=el(main,'article',null,open?'open':'');
  const a=el(book,'section'),b=el(book,'section',null,open?'':'turn');
  const foot=el(main,'footer');
  const move=n=>{d.setDate(d.getDate()+n);date=iso(d);render()};
  btn(foot,'‹',()=>move(-1));
  const picker=el(foot,'input');picker.type='date';picker.value=date;
  picker.onchange=()=>{if(picker.value){date=picker.value;render()}};
  btn(foot,'›',()=>move(1));btn(foot,t('Bugün','Today'),()=>jump(iso(new Date())));
  el(foot,'output',error||t('Yalnızca bu cihazda','Only on this device'));
  function note(p,k,l,rows){
   el(p,'h3',l);const area=el(p,'textarea');area.rows=rows;area.ariaLabel=l;
   area.value=day[k]||'';area.oninput=()=>{day[k]=area.value;save()};
  }
  function wheel(p){
   const w=el(p,'div',null,'wheel');
   w.style.background='conic-gradient('+colors.map((c,i)=>c+' '+i*60+'deg '+(i+1)*60+'deg').join(',')+')';
   moods.forEach((l,i)=>{
    const angle=(i+.5)*Math.PI/3;
    const x=btn(w,l,()=>{day.mood=i;delete day.detail;day.level??=5;save();render()},day.mood===i);
    x.style.left=50+34*Math.sin(angle)+'%';x.style.top=50-34*Math.cos(angle)+'%';
   });
   if(day.mood!=null){
    const r=el(p,'div',null,'row');
    details[day.mood].split('|').forEach((l,i)=>btn(r,l,()=>{day.detail=i;save();render()},day.detail===i));
    const line=el(p,'label',null,'row'),s=el(line,'input');s.type='range';s.min=1;s.max=10;s.value=day.level;
    const value=el(line,'span',day.level+'/10');s.ariaLabel=t('Yoğunluk','Intensity');
    s.oninput=()=>{day.level=+s.value;value.textContent=s.value+'/10';save()};
   }
  }
  function goals(p,period,edit){
   const annual=period.length===4;
   el(p,'h3',period===month?title:String(y));
   const list=data.goals.filter(g=>g.period===period);
   for(const g of list.slice(0,edit?undefined:2)){
    const row=el(p,'div',null,'row goal');
    const children=data.goals.filter(x=>x.parent===g.id);
    const total=children.reduce((n,x)=>n+x.done,g.done);
    el(row,'span',g.name+' · '+total+'/'+g.target);
    const change=n=>{g.done+=n;save();render()};
    btn(row,'−',()=>change(-1)).disabled=!g.done;
    btn(row,'+',()=>change(1)).disabled=total>=g.target;
    if(edit)btn(row,'×',()=>{
     if(!confirm(t('Hedef silinsin mi?','Delete goal?')))return;
     children.forEach(x=>delete x.parent);
     data.goals=data.goals.filter(x=>x!==g);save();render();
    });
    const bar=el(row,'progress');bar.max=g.target;bar.value=total;
   }
   if(!edit){if(!list.length)btn(p,t('+ Hedef ekle','+ Add goal'),()=>go(1));return}
   const form=el(p,'form',null,'row'),name=el(form,'input'),num=el(form,'input');
   name.type='text';name.placeholder=t('Hedef','Goal');name.required=true;
   num.type='number';num.min=1;num.max=999999;num.value=1;num.required=true;num.ariaLabel=t('Hedef miktarı','Target');
   const link=el(form,'select');link.hidden=annual;link.style.maxWidth='100%';
   link.add(new Option(t('Bağımsız','Independent'),''));
   if(!annual)data.goals.filter(x=>x.period===String(y)).forEach(x=>link.add(new Option(x.name,x.id)));
   el(form,'button','+');
   form.onsubmit=e=>{
    e.preventDefault();if(!name.value.trim())return;
    data.goals.push({id:crypto.randomUUID(),period,name:name.value.trim(),target:+num.value,done:0,parent:link.value});
    save();render();
   };
  }
  const names=t(prayerNames,['Fajr','Dhuhr','Asr','Maghrib','Isha']);
  const states=t(['Boş','Kılındı','Kaza','Kılınmadı'],['Empty','Completed','Made up','Missed']);
  function prayers(p,key,full){
   prayerNames.forEach((name,i)=>{
    const rec=data.days[key]?.prayers?.[i];
    const done=store.state.prayerChecks?.[key]?.[name];
    const status=done?(rec===2?2:1):(rec===3?3:0);
    const x=btn(full?el(p,'td'):p,(full?'':names[i]+' ')+['·','✓','↻','×'][status],()=>{
     const next=(status+1)%4;
     store.update(s=>{
      s.prayerChecks||={};const checks=s.prayerChecks[key]||={};
      if(next===1||next===2)checks[name]=true;else delete checks[name];
     });
     const entry=data.days[key]||={};(entry.prayers||={})[i]=next;save();render();
    });
    x.title=x.ariaLabel=key+' '+names[i]+' · '+states[status];
    x.style.background=['transparent','#b1d6b3','#f4d389','#efb4a4'][status];
   });
  }
  function calendar(p){
   el(p,'h3',title);
   const grid=el(p,'div',null,'grid');
   t(['Pt','Sa','Ça','Pe','Cu','Ct','Pa'],['Mo','Tu','We','Th','Fr','Sa','Su']).forEach(l=>el(grid,'span',l));
   for(let i=0;i<count;i++){
    const key=month+'-'+pad(i+1),x=btn(grid,i+1,()=>jump(key));
    if(!i)x.style.gridColumnStart=(new Date(y,m,1).getDay()+6)%7+1;
    if(key===date)x.className='selected';
    x.style.backgroundColor=colors[data.days[key]?.mood]||'';
   }
  }
  el(a,'small','IKRA   ✧   '+fmt(d,{dateStyle:'full'}));
  el(b,'small','✧   '+title);
  if(page===0||page===2){
   el(a,'h2',t('Bugün nasıl hissediyorum?','How am I feeling?'));wheel(a);
   note(a,'text',t('Sevgili günlük','Dear diary'),5);
   note(a,'thanks',t('Bugün neye şükrediyorum?','Today I am grateful for'),2);
   if(!page){
    el(b,'h2',t('Yolculuğum','My journey'));
    goals(b,String(y),false);goals(b,month,false);
    el(b,'h3',labels[3]);prayers(el(b,'div',null,'row'),date,false);
   }else{
    el(b,'h2',labels[2]);note(b,'why',t('Bana ne böyle hissettirdi?','What made me feel this way?'),6);
    moods.forEach((l,i)=>el(b,'div',l+' · '+Object.entries(data.days).filter(([k,v])=>k.startsWith(month)&&v.mood===i).length+' '+t('gün','days')));
   }
   calendar(b);
  }else if(page===1){
   el(a,'h2',t('Yıllık hedefler','Annual goals'));goals(a,String(y),true);
   el(b,'h2',t('Aylık hedefler','Monthly goals'));goals(b,month,true);
   el(b,'p',t('Bir yıllık hedef seçersen aylık ilerlemen ona eklenir.','Select an annual goal to add monthly progress to it.'));
  }else if(page===3){
   [a,b].forEach((p,j)=>{
    el(p,'h2',title);const table=el(p,'table'),head=el(table,'tr');
    ['#',...names].forEach(l=>el(head,'th',l));
    for(let n=1+j*16;n<=Math.min(count,16+j*16);n++){
     const row=el(table,'tr');el(row,'td',n);prayers(row,month+'-'+pad(n),true);
    }
    el(p,'p',states.map((l,i)=>['·','✓','↻','×'][i]+' '+l).join('  '));
   });
  }else{
   [a,b].forEach((p,j)=>{
    el(p,'h2',labels[4]+' · '+y);
    const cols=el(p,'div');cols.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px';
    for(let i=j*6;i<6+j*6;i++){
     const box=el(cols,'div');el(box,'h3',fmt(new Date(y,i,1),{month:'long'}));
     const grid=el(box,'div',null,'pixels');
     for(let n=1;n<=new Date(y,i+1,0).getDate();n++){
      const key=y+'-'+pad(i+1)+'-'+pad(n),x=btn(grid,n,()=>jump(key));
      x.style.backgroundColor=colors[data.days[key]?.mood]||'';x.title=key;
     }
    }
    const legend=el(p,'div',null,'row');legend.style.marginTop='20px';
    moods.forEach((l,i)=>el(legend,'span',' '+l+' ').style.background=colors[i]);
   });
  }
  if(open){
   const cover=el(book,'div',null,'cover');
   cover.innerHTML=`<svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor">${Array.from({length:16},(_,i)=>'<path transform="rotate('+i*22.5+')" d="M0 -96 Q40 -54 0 -24 Q-40 -54 0 -96 M0 -84 Q18 -60 0 -42 Q-18 -60 0 -84"/>').join('')}<circle r="18"/><path d="M0 -16L5 -5L16 0L5 5L0 16L-5 5L-16 0L-5 -5Z"/></svg>IKRA<br>Journal<br>${y}`;
   cover.onanimationend=()=>cover.remove();
  }
 }
 tab.onclick=()=>{
  en=localStorage.getItem('ikra-language')==='en';
  date=iso(new Date());page=0;error='';
  data=JSON.parse(localStorage.getItem(key)||'{"goals":[],"days":{}}');
  render(true);dialog.showModal();dialog.scrollTop=0;
 };
 dialog.onclose=()=>main.replaceChildren();
 return {dispose(){tab.remove();dialog.remove();style.remove()}};
}
