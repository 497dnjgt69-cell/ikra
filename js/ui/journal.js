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
 dialog.style.cssText='background:transparent;border:none;padding:0;max-width:100vw;max-height:100dvh;width:100vw;height:100dvh;color:#273d34;overflow:auto';
 const style=document.createElement('style');
 style.textContent='dialog:has(> .journal-host)::backdrop{background:#061d19ba;backdrop-filter:blur(9px)}';
 root.className='journal-host';document.head.append(style);
 shadow.innerHTML=`<style>
 @import url('https://fonts.googleapis.com/css2?family=Amiri&family=Caveat&family=Cinzel&family=Cormorant+Garamond:wght@600&family=EB+Garamond&display=swap');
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
 :host{display:block;isolation:isolate;background:#281910}
 .room,.desk,.dust{position:fixed;inset:0;pointer-events:none}
 .room{background:radial-gradient(ellipse at 5% 22%,#ffc46899,transparent 30%),repeating-linear-gradient(0deg,transparent 0 120px,#190f08 121px 134px),repeating-linear-gradient(90deg,#291915 0 5px,#683e22 6px 23px,#aa7645 24px 25px,#351e12 26px 32px,#26392e 33px 58px,#201712 59px 66px,#71331c 67px 83px);filter:blur(4px)}
 .desk{top:14%;background:radial-gradient(ellipse at left top,#ffa94760,transparent 50%),repeating-linear-gradient(2deg,#19080032 0 1px,transparent 2px 5px),repeating-linear-gradient(178deg,#31180e,#67371e 48px,#422011 99px,#1e0d08 103px);box-shadow:0 -20px 60px #130a05,inset 0 0 100px #170a06}
 .desk:before{content:'';position:absolute;left:2%;top:2%;width:17px;height:46px;border-radius:50%;background:radial-gradient(#fffbe5,#ffd060 43%,#ed7910 65%,transparent 70%);box-shadow:0 0 60px 28px #ffb04599;animation:glow 3s infinite alternate}
 .desk:after{content:'';position:absolute;left:calc(2% - 7px);top:calc(2% + 42px);width:30px;height:92px;border-radius:40% 40% 5px 5px/6%;background:linear-gradient(#fff1b4,#c6975299 25%,#533220),linear-gradient(90deg,#70401a,#ffe28b,#6a3110);box-shadow:0 8px #966435,0 14px #47230d}
 .pen{position:fixed;right:2%;bottom:18%;width:13px;height:222px;transform:rotate(9deg);border-radius:10px;background:linear-gradient(90deg,#140f0c,#896440,#22190e 45%,#100e0d);box-shadow:5px 5px 9px #130701}
 .pen:before{content:'';position:absolute;inset:65% 0 auto;height:6px;background:#d4a453;box-shadow:0 7px #856128}
 .pen:after{content:'';position:absolute;top:98%;width:100%;height:34px;background:#dca857;clip-path:polygon(0 0,100% 0,90% 45%,50% 100%,10% 45%)}
 .dust{width:3px;height:3px;background:#ffdc89;border-radius:50%;animation:drift 14s infinite alternate linear}
 @keyframes drift{from{opacity:.18}to{transform:translate(18px,-80px);opacity:.65}}
 @keyframes glow{to{transform:scale(.85) rotate(7deg);opacity:.8}}
 main{width:min(90vw,1600px);margin:auto;padding:0;position:relative;font:17px "EB Garamond",Georgia,serif}
 nav,footer{background:#14211c99;backdrop-filter:blur(15px);border:1px solid #fff2ce38;padding:6px 14px;border-radius:14px;gap:5px}
 footer{margin:14px 0 0}nav{margin:0 0 9px}
 nav button{background:transparent;border:0;border-radius:6px;font:16px "EB Garamond",Georgia;transition:transform .25s,background .25s}
 nav button:hover{transform:translateY(3px)}
 nav button.on{background:linear-gradient(90deg,#62232b,#913940,#64242a);color:#ffe4a4;box-shadow:0 3px 6px #0006;outline:1px dashed #dbaa6b;outline-offset:-4px}
 nav b{font:16px Cinzel,Georgia;letter-spacing:4px;color:#f4d394}
 article{height:calc(96dvh - 136px);min-height:540px;box-shadow:0 15px 35px #100600aa,0 6px #06251f,0 9px #8e5a2d;border-width:10px}
 article:before{content:'';position:absolute;top:-6px;right:6%;width:23px;height:48px;background:linear-gradient(90deg,#6d1922,#ae4543,#621d25);clip-path:polygon(0 0,100% 0,100% 100%,50% 75%,0 100%);z-index:2}
 section{height:100%;overflow:auto;scrollbar-width:thin;scrollbar-color:#98763755 transparent;min-height:0;position:relative;padding:clamp(16px,2vw,38px) clamp(20px,3vw,54px);box-shadow:0 2px #bea579,0 4px #fff3d0,0 5px #b29261,0 7px #ead7b2,inset 0 0 34px var(--tint,#aa71332b)}
 section:before{content:'۞';position:absolute;left:7px;top:5px;font:21px Amiri,serif;color:#a3702477}
 section:after{content:attr(data-num);display:block;text-align:center;font:12px Cinzel,Georgia;letter-spacing:3px;color:#986930;margin:18px 0}
 section:first-child{border-right:1px solid #83664473}
 h2{font:600 clamp(24px,2.3vw,38px)/1.1 "Cormorant Garamond",Georgia;margin:10px 0}
 small{font:13px Cinzel,Georgia;letter-spacing:1px}
 h3{margin:13px 0 6px}
 .cover{z-index:4;font-family:Cinzel,Georgia;letter-spacing:7px;border-radius:4px 14px 14px 4px;outline-style:dashed;box-shadow:inset 10px 0 15px #0008,inset 0 0 80px #051f19;animation-duration:2.6s}
 .cover em{font:32px Caveat,cursive;letter-spacing:1px}
 .cover svg{width:min(24vw,220px);filter:drop-shadow(1px 2px 1px #0008)}
 .cover:before{content:'';position:absolute;inset:5%;border:3px double #c99b53;background:radial-gradient(circle at var(--light,50%) 35%,#ffdb772e,transparent 47%)}
 .cover:after,section .grain{content:'';position:absolute;inset:0;pointer-events:none;background-image:var(--noise);opacity:.13;mix-blend-mode:multiply}
 .cover:after{opacity:.42}
 .leaf{position:absolute;inset:0 0 0 50%;background:linear-gradient(90deg,#ccaf7d,#fff5de 20%,#e5d0a7);transform-origin:left;animation:leaf .57s ease-in-out both;pointer-events:none;z-index:3;border-radius:6px}
 @keyframes leaf{0%{opacity:0;transform:rotateY(0)}10%,85%{opacity:1}100%{transform:rotateY(-180deg);opacity:0}}
 .opening{animation:zoom .9s both}
 @keyframes zoom{from{opacity:0;transform:scale(.86)}}
 article.open section{animation:appear 2.6s both}
 article.open section>*{animation:ink .5s 2s both}
 @keyframes ink{from{opacity:0;filter:blur(3px)}}
 .turn{animation:none}
 .dial{display:block;width:min(100%,308px);margin:auto;overflow:visible}
 .dial path{cursor:pointer;stroke:#fff5de;stroke-width:1.3;transform-origin:center;transition:transform .2s,opacity .2s}
 .dial path:hover,.dial path:focus{transform:scale(1.035);filter:brightness(1.09);outline:none}
 .dial text{pointer-events:none;font:600 11px Georgia;fill:#263c32}
 .hint{text-align:center;font-style:italic;color:#704e22;min-height:24px}
 .chips{justify-content:center;font-size:15px;margin:6px 0}
 .chips button{padding:4px 8px}
 .writing textarea{font-size:20px;min-height:330px}
 textarea{color:var(--ink,#233c34);font-family:var(--font,"EB Garamond",Georgia,serif)}
 textarea:focus{outline:none;box-shadow:inset 2px 0 #a77a35;padding-left:8px}
 textarea::selection{background:#f8d27b;color:#29210e}
 .photo{background:#fffdf3;padding:9px 9px 22px;box-shadow:1px 6px 15px #41250836;transform:rotate(-2deg);margin:20px auto;width:86%}
 .photo img{display:block;width:100%;max-height:300px;object-fit:contain}
 mark{background:#f1cd72aa}
 .marked{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink)}
 .seal{background:radial-gradient(#b94332,#78221c);border:3px double #e49961;color:#fff1bf;border-radius:50%;padding:6px;animation:stamp .35s both}
 @keyframes stamp{from{transform:scale(1.9) rotate(-22deg);opacity:0}to{transform:rotate(-8deg)}}
 progress::-webkit-progress-value{background:linear-gradient(90deg,#91612b,#e7bb66)}
 progress::-webkit-progress-bar{background:#dacbaa}
 .mosque{opacity:.12;display:block;width:100%;height:74px}
 .edge{position:absolute;top:15%;height:70%;width:17px;z-index:2;cursor:grab;touch-action:none}
 .quiet *,.quiet *:before,.quiet *:after{animation:none!important;transition:none!important}
 .quiet .dust,.quiet .cover,.quiet .leaf{display:none}
 @media(max-width:900px){main{width:97vw}nav b,.pen{display:none}nav button{padding:6px;font-size:14px}}
 @media(max-width:740px){article{height:auto;min-height:0}section{height:auto;overflow:visible;padding:21px}nav,footer{padding:5px;justify-content:center}nav{position:sticky;top:0;z-index:6;background:#102e29ed}nav button{font-size:13px;padding:6px 5px}.cover{height:min(73dvh,650px);top:0}.cover svg{width:145px}.grid button{min-height:34px}.leaf{left:0}.edge{width:12px}table{font-size:12px}.row{gap:4px}td button{min-height:32px}}
 .cover[hidden]{display:none} :host{min-height:100dvh;padding:2dvh 0;box-sizing:border-box} .grain{z-index:0} section>*:not(.grain){position:relative;z-index:1} .quiet .dust{display:none} .inked{animation:stamp .35s} @media(max-width:740px){:host{padding:0}}
 @keyframes binding{0%,36%{background:transparent;border-color:transparent;box-shadow:none}58%{background:#103d33}}
 article.open{animation:binding 2.6s both}
 article.open:before{animation:ink .25s 1.55s both}
 .cover{box-shadow:inset 10px 0 15px #0008,inset 0 0 80px #051f19,0 12px 22px #0008}
 .grain{opacity:.07!important}
 .desk{overflow:hidden}
 .room:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,#d69d4755 0 2px,transparent 2px 8px,#a7733355 9px 10px,transparent 10px 75px)}
 @media(max-width:740px){.dial{width:94%}.cover{position:absolute}.opening{transform:none}}
 </style><main></main>`;
 const main=shadow.querySelector('main');
 const key='ikra-journal-v1', colors=['#f0ca72','#9bceae','#a0c1dd','#c2aedb','#ec9981','#e6adbb','#cebda1','#f4aa89'];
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
 const prefs=JSON.parse(localStorage.getItem('ikra-journal-options')||'{}');
 const remember=()=>localStorage.setItem('ikra-journal-options',JSON.stringify(prefs));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let audio,previous,closing=false,photoDB;
 el(shadow,'div',null,'room');
 el(shadow,'div',null,'desk');
 el(shadow,'div',null,'pen');
 const dust=el(shadow,'div',null,'dust');
 dust.style.boxShadow=Array.from({length:55},()=>Math.random()*100+'vw '+Math.random()*110+'vh 2px #ffdc89').join(',');
 shadow.append(main);
 const grain=document.createElement('canvas');grain.width=grain.height=160;
 const ctx=grain.getContext('2d');
 for(let i=0;i<16000;i++){
  ctx.fillStyle='rgba(40,23,4,'+Math.random()*.55+')';
  ctx.fillRect(Math.random()*160,Math.random()*160,i%17?1:5,1);
 }
 root.style.setProperty('--noise','url('+grain.toDataURL()+')');
 function sound(kind){
  if(!prefs.sound||!window.AudioContext)return;
  audio??=new AudioContext();
  const length=kind==='pen'?.055:kind==='page'?.36:.56;
  const buf=audio.createBuffer(1,Math.floor(audio.sampleRate*length),audio.sampleRate);
  const samples=buf.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.sin(i*Math.PI/samples.length)**2;
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  src.buffer=buf;filter.type='bandpass';filter.frequency.value=kind==='pen'?4300:kind==='page'?1700:390;
  filter.frequency.exponentialRampToValueAtTime(filter.frequency.value*.35,audio.currentTime+length);
  gain.gain.value=kind==='pen'?.026:.13;
  src.connect(filter).connect(gain).connect(audio.destination);src.start();
 }
 function photo(action,id,value){
  photoDB??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('ikra-journal-photos',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('photos');
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  return photoDB.then(db=>new Promise((resolve,reject)=>{
   const tx=db.transaction('photos',action==='get'?'readonly':'readwrite');
   const bucket=tx.objectStore('photos');
   const req=action==='put'?bucket.put(value,id):bucket[action](id);
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
  }));
 }
 function closeBook(){
  if(closing)return;
  if(root.classList.contains('quiet'))return dialog.close();
  closing=true;sound('cover');
  dialog.scrollTop=0;const cover=shadow.querySelector('.cover');
  cover.hidden=false;cover.style.animation='none';
  cover.animate([{transform:'rotateY(-175deg)'},{transform:'rotateY(0deg)'}],{duration:550,easing:'ease-out',fill:'forwards'}).finished.then(()=>dialog.close());
 }
 dialog.oncancel=e=>{e.preventDefault();closeBook()};
 function roman(n){
  let r='';for(const [v,c] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){r+=c;n-=v}
  return r;
 }
 function sealDates(){
  for(const g of data.goals){
   const sum=data.goals.filter(x=>x.parent===g.id).reduce((n,x)=>n+x.done,g.done);
   if(sum>=g.target)g.completed??=iso(new Date());else delete g.completed;
  }
 }

 function render(open=false){
  const quiet=!!prefs.quiet||reduced.matches;
  root.classList.toggle('quiet',quiet);
  main.className=open&&!quiet?'opening':'';
  const scrolls=[...shadow.querySelectorAll('section')].map(s=>s.scrollTop);
  open=open&&!quiet;

  main.replaceChildren();
  const d=new Date(date+'T12:00:00'),y=d.getFullYear(),m=d.getMonth(),month=date.slice(0,7);
  const count=new Date(y,m+1,0).getDate(),day=data.days[date]||={};
  const fmt=(dt,opts)=>dt.toLocaleDateString(en?'en-CA':'tr-TR',opts);
  const title=fmt(d,{month:'long',year:'numeric'});
  const labels=t(['Günlük','Hedefler','Duygular','Namaz','Yılın renkleri'],['Diary','Goals','Emotions','Prayer','Year in Pixels']);
  const moods=t(['Neşeli','Huzurlu','Üzgün','Kaygılı','Öfkeli','Şaşkın','Yorgun','Sevgi'],['Happy','Calm','Sad','Anxious','Angry','Surprised','Tired','Loving']);
  const details=t(['Minnettar|Gururlu|Umutlu','Rahat|Güvende|Memnun','Yalnız|Kırgın|Çaresiz','Gergin|Endişeli|Bunalmış','Kızgın|Sabırsız|İncinmiş','Meraklı|Heyecanlı|Şoke','Uykusuz|İsteksiz|Dalgın','Sevgi|Şefkat|Aidiyet'],['Grateful|Proud|Hopeful','Relaxed|Safe|Content','Lonely|Hurt|Helpless','Tense|Worried|Overwhelmed','Furious|Impatient|Offended','Curious|Excited|Shocked','Sleepy|Bored|Distracted','Affection|Compassion|Belonging']);
  const go=i=>{page=i;render()};
  const jump=s=>{date=s;go(0)};
  const nav=el(main,'nav');el(nav,'b','IKRA');labels.push(t('✎ Yaz','✎ Write'));
  labels.forEach((l,i)=>btn(nav,l,()=>go(i),page===i));
  btn(nav,t('⚙ Ayarlar','⚙ Settings'),()=>go(6),page===6);
  btn(nav,'×',closeBook).ariaLabel=t('Kapat','Close');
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
   area.value=day[k]||'';area.oninput=()=>{
    const old=day[k]||'',value=area.value;
    if(k==='text'&&day.marks){
     let start=0;while(start<old.length&&old[start]===value[start])start++;
     const delta=value.length-old.length;
     let end=old.length;
     while(end>start&&end+delta>start&&old[end-1]===value[end+delta-1])end--;
     day.marks=day.marks.map(([a,b])=>b<=start?[a,b]:a>=end?[a+delta,b+delta]:[Math.min(a,start),Math.max(start,b+delta)]).filter(([a,b])=>b>a);
    }
    day[k]=value;save();sound('pen');
    if(!quiet&&area.animate)area.animate([{color:'#725134'},{color:getComputedStyle(area).color}],150);
   };
  }
  function wheel(p){
   const fine=t(['Şükreden|Değerli','Başarılı|Güçlü','İyimser|Hevesli','Sakin|Hafif','Korunmuş|Huzurlu','Tatmin|Dengeli','Dışlanmış|Özlemli','Küskün|Hayal kırıklığı','Güçsüz|Umutsuz','Huzursuz|Tedirgin','Korkmuş|Şüpheli','Baskı altında|Tükenmiş','Öfkeli|Hiddetli','Sabırsız|Sıkılmış','Kırılmış|Alınmış','İlgili|Keşfe açık','Coşkulu|Enerjik','Donakalmış|Şaşkın','Uykulu|Bitkin','İsteksiz|Bıkkın','Dalgın|Kopuk','Yakın|Bağlı','Şefkatli|Duyarlı','Kabul edilmiş|Anlaşılmış'],
   ['Thankful|Valued','Accomplished|Strong','Optimistic|Eager','Serene|Light','Protected|Secure','Satisfied|Balanced','Excluded|Longing','Resentful|Disappointed','Powerless|Hopeless','Uneasy|Restless','Afraid|Unsure','Pressured|Burnt out','Enraged|Irate','Impatient|Bored','Wounded|Offended','Interested|Open','Thrilled|Energized','Stunned|Amazed','Sleepy|Exhausted','Reluctant|Fed up','Distracted|Detached','Close|Attached','Tender|Caring','Accepted|Understood']);
   const picked=day.feelings??(day.mood==null?[]:[{m:day.mood,d:day.detail,l:day.level||5}]);
   const active=picked[0];
   function commit(){
    day.feelings=picked;day.mood=picked[0]?.m;day.detail=picked[0]?.d;day.level=picked[0]?.l;
    save();render();
   }
   function choose(m,d,f){
    const i=picked.findIndex(x=>x.m===m),old=i<0?{m,l:5}:picked.splice(i,1)[0];
    if(d!=null){old.d=d;old.f=f}
    picked.unshift(old);commit();
   }
   const svg=(parent,tag,attrs)=>{
    const x=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);
    parent.append(x);return x;
   };
   const dial=svg(p,'svg',{viewBox:'-153 -153 306 306',class:'dial'});
   const hint=el(p,'div',null,'hint');
   const name=x=>[moods[x.m],details[x.m].split('|')[x.d],fine[x.m*3+(x.d||0)].split('|')[x.f]].filter(Boolean).join(' › ');
   const reset=()=>hint.textContent=active?name(active):t('Bir veya birkaç duygu seç','Select one or more feelings');
   reset();
   const pt=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)];
   [8,24,48].forEach((n,j)=>{
    for(let i=0;i<n;i++){
     const m=Math.floor(i*8/n),d=j?Math.floor(i*24/n)%3:undefined,f=j===2?i%2:undefined;
     const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,r=[24,86,119][j],R=[86,119,150][j];
     const hit=picked.find(x=>x.m===m&&(j===0||x.d===d)&&(j!==2||x.f===f));
     const label=name({m,d,f});
     const path=svg(dial,'path',{d:'M'+pt(r,a)+' L'+pt(R,a)+' A'+R+' '+R+' 0 0 1 '+pt(R,b)+' L'+pt(r,b)+' A'+r+' '+r+' 0 0 0 '+pt(r,a)+'Z',fill:colors[m],opacity:hit?1:picked.length?.45:.95-j*.13,role:'button',tabindex:0,'aria-label':label,'aria-pressed':!!hit});
     if(hit)path.style.cssText='stroke:#70511c;stroke-width:2;filter:saturate('+(hit.l/5)+')';
     path.onmouseenter=path.onfocus=()=>hint.textContent=label;
     path.onmouseleave=path.onblur=reset;
     path.onclick=()=>choose(m,d,f);
     path.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose(m,d,f)}};
     if(!j){
      const [x,y]=pt(56,(a+b)/2);
      svg(dial,'text',{x,y:y+4,'text-anchor':'middle'}).textContent=moods[m];
     }
    }
   });
   svg(dial,'text',{x:0,y:5,'text-anchor':'middle'}).textContent='✧';
   const chips=el(p,'div',null,'row chips');
   picked.forEach((x,i)=>{
    btn(chips,moods[x.m]+' '+x.l,()=>choose(x.m),!i);
    btn(chips,'×',()=>{picked.splice(i,1);commit()}).ariaLabel=t('Kaldır ','Remove ')+moods[x.m];
   });
   if(active){
    const {m,d,f}=active;
    const options=el(p,'div',null,'row chips');
    details[m].split('|').forEach((s,i)=>btn(options,s,()=>choose(m,i),d===i));
    if(d!=null){
     const sub=el(p,'div',null,'row chips');
     fine[m*3+d].split('|').forEach((s,i)=>btn(sub,s,()=>choose(m,d,i),f===i));
    }
    const line=el(p,'label',t('Yoğunluk','Intensity'),'row chips'),slider=el(line,'input');
    slider.type='range';slider.min=1;slider.max=10;slider.value=active.l;
    const val=el(line,'span',active.l+'/10');
    slider.oninput=()=>{
     active.l=day.level=+slider.value;day.feelings=picked;val.textContent=active.l+'/10';
     dial.querySelectorAll('[aria-pressed=true]').forEach(x=>{if(x.getAttribute('fill')===colors[m])x.style.filter='saturate('+active.l/5+')'});
     save();
    };
   }
  }
  function writing(){
   a.classList.add('writing');b.classList.add('writing');
   el(a,'h2',t('Sevgili günlük','Dear diary'));
   const toolbar=el(a,'div',null,'row');
   function apply(){
    book.style.setProperty('--ink',prefs.ink||'#243c36');
    book.style.setProperty('--font',prefs.hand?'Caveat,cursive':'"EB Garamond",Georgia,serif');
   }
   apply();
   const color=el(toolbar,'input');color.type='color';color.value=prefs.ink||'#243c36';color.ariaLabel=t('Mürekkep','Ink');
   color.oninput=()=>{prefs.ink=color.value;apply();remember()};
   btn(toolbar,t('El yazısı','Handwriting'),e=>{prefs.hand=!prefs.hand;apply();remember();e.currentTarget.classList.toggle('on')},prefs.hand);
   const highlight=btn(toolbar,t('Vurgula','Highlight'),()=>{
    if(area.selectionEnd===area.selectionStart){area.focus();return}
    day.marks??=[];
    day.marks.push([area.selectionStart,area.selectionEnd]);save();preview();
   });
   highlight.title=t('Metni seç ve vurgula','Select text to highlight');
   btn(toolbar,t('Vurguları sil','Clear highlights'),()=>{day.marks=[];save();preview()});
   note(a,'text',t('Bugünün sayfası','Today’s page'),15);
   const area=a.querySelector('textarea');
   el(b,'h2',t('Hatıralar','Memories'));
   const marked=el(b,'div',null,'marked');
   function preview(){
    marked.replaceChildren();
    if(!day.marks?.length)return;
    const value=area.value;let pos=0;
    for(const [start,end] of [...day.marks].sort((x,y)=>x[0]-y[0])){
     if(end<=pos)continue;
     if(start>pos)marked.append(value.slice(pos,start));
     el(marked,'mark',value.slice(Math.max(start,pos),end));pos=end;
    }
    marked.append(value.slice(pos));
   }
   preview();area.addEventListener('input',preview);
   note(b,'continuation',t('Devam','Continued'),8);
   note(b,'thanks',t('Şükür notum','Gratitude'),3);
   const id=date,file=el(b,'input');file.type='file';file.accept='image/*';file.hidden=true;
   const add=btn(b,t('＋ Fotoğraf','＋ Photo'),()=>file.click());
   const frame=el(b,'div',null,'photo');frame.hidden=true;
   const img=el(frame,'img');img.alt=t('Günlük fotoğrafı','Journal photo');
   const failure=()=>el(b,'p',t('Fotoğraf işlemi başarısız.','Photo operation failed.'));
   btn(frame,t('Kaldır','Remove'),async()=>{
    if(!confirm(t('Fotoğraf silinsin mi?','Delete photo?')))return;
    try{await photo('delete',id);frame.hidden=true;add.hidden=false}catch{failure()}
   });
   function show(src){if(src){img.src=src;frame.hidden=false;add.hidden=true}}
   photo('get',id).then(show).catch(failure);
   file.onchange=async()=>{
    if(!file.files.length)return;
    try{
     const src=await createImageBitmap(file.files[0]);
     const c=document.createElement('canvas'),scale=Math.min(1,1440/Math.max(src.width,src.height));
     c.width=Math.max(1,src.width*scale);c.height=Math.max(1,src.height*scale);
     c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close();
     const url=c.toDataURL('image/jpeg',.87);await photo('put',id,url);show(url);
    }catch{failure()}
   };
  }
  function goals(p,period,edit){
   const annual=period.length===4;
   el(p,'h3',period===month?title:String(y));
   const list=data.goals.filter(g=>g.period===period);
   for(const g of list.slice(0,edit?undefined:2)){
    const row=el(p,'div',null,'row goal');
    const children=data.goals.filter(x=>x.parent===g.id);
    const total=children.reduce((n,x)=>n+x.done,g.done);
    const parent=data.goals.find(x=>x.id===g.parent);
    el(row,'span',(['✧','⚕','☾','❧','✎','◈','✈'][g.category||0])+' '+g.name+' · '+total+'/'+g.target);
    if(parent)el(row,'small','↗ '+parent.name);
    if(total>=g.target){el(row,'strong','✓','seal');if(g.completed)el(row,'small',g.completed)}
    const change=n=>{g.done+=n;sealDates();save();render()};
    btn(row,'−',()=>change(-1)).disabled=!g.done;
    btn(row,'+',()=>change(1)).disabled=total>=g.target;
    if(edit)btn(row,'×',()=>{
     if(!confirm(t('Hedef silinsin mi?','Delete goal?')))return;
     children.forEach(x=>delete x.parent);
     data.goals=data.goals.filter(x=>x!==g);sealDates();save();render();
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
   const category=el(form,'select');category.ariaLabel=t('Kategori','Category');
   t(['Genel','Sağlık','Maneviyat','Kişisel','Akademik','Finans','Gezi'],['General','Health','Spiritual','Personal','Academic','Finance','Travel']).forEach((l,i)=>category.add(new Option(l,i)));
   el(form,'button','+');
   form.onsubmit=e=>{
    e.preventDefault();if(!name.value.trim())return;
    data.goals.push({id:crypto.randomUUID(),category:+category.value,period,name:name.value.trim(),target:+num.value,done:0,parent:link.value});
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
    if(status===1)x.classList.add('inked');x.title=x.ariaLabel=key+' '+names[i]+' · '+states[status];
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
  if(page===5)writing();
  else if(page===6){
   el(a,'h2',t('Atmosfer','Atmosphere'));
   for(const [k,l] of [['sound',t('Kapak, sayfa ve kalem sesleri','Cover, page and pen sounds')],['quiet',t('Animasyonları azalt','Reduce motion')]]){
    const line=el(a,'label',null,'row'),x=el(line,'input');x.type='checkbox';x.checked=!!prefs[k];
    x.onchange=()=>{prefs[k]=x.checked;remember();render();if(k==='sound')sound('page')};line.append(l);
   }
   el(b,'h2',t('Defterim','My journal'));
   el(b,'p',t('Yazılar, hedefler ve fotoğraflar yalnızca bu tarayıcıda saklanır. Site verilerini silersen kaybolurlar.','Entries, goals and photos are stored only in this browser. Clearing site data erases them.'));
  }else if(page===0||page===2){
   el(a,'h2',t('Bugün nasıl hissediyorum?','How am I feeling?'));wheel(a);
   note(a,'text',t('Sevgili günlük','Dear diary'),5);
   note(a,'thanks',t('Bugün neye şükrediyorum?','Today I am grateful for'),2);
   if(!page){
    el(b,'h2',t('Yolculuğum','My journey'));
    goals(b,String(y),false);goals(b,month,false);
    el(b,'h3',labels[3]);prayers(el(b,'div',null,'row'),date,false);
   }else{
    el(b,'h2',labels[2]);note(b,'why',t('Bana ne böyle hissettirdi?','What made me feel this way?'),6);
    moods.forEach((l,i)=>el(b,'div',l+' · '+Object.entries(data.days).filter(([k,v])=>k.startsWith(month)&&(v.feelings?.some(x=>x.m===i)??v.mood===i)).length+' '+t('gün','days')));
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
     const row=el(table,'tr');const tag=el(row,'td',n);
     if(prayerNames.every(k=>store.state.prayerChecks?.[month+'-'+pad(n)]?.[k])){tag.textContent+=' ✦';tag.style.color='#a16b11'}
     prayers(row,month+'-'+pad(n),true);
    }
    p.querySelector('h2').prepend('☾ ');
    el(p,'small',fmt(d,{calendar:'islamic-civil',day:'numeric',month:'long',year:'numeric'}));
    let complete=0,total=0;
    for(let n=1;n<=count;n++){
     const checks=store.state.prayerChecks?.[month+'-'+pad(n)];
     const num=prayerNames.filter(k=>checks?.[k]).length;
     total+=num;if(num===5)complete++;
    }
    el(p,'h3',complete+' / '+count+t(' tam gün',' full days')+'  ·  '+total+' / '+(count*5)+t(' vakit',' prayers'));
    const skyline=el(p,'div');
    skyline.innerHTML='<svg class="mosque" viewBox="0 0 400 80" fill="currentColor"><path d="M0 80V70H60V28L64 3L68 28V70H105Q125 35 150 55Q155 25 199 15L200 0L201 15Q245 25 250 55Q275 35 295 70H332V28L336 3L340 28V70H400V80Z"/></svg>';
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
  const index=Math.round((Date.UTC(y,m,d.getDate())-Date.UTC(y,0,1))/86400000);
  [a,b].forEach((p,i)=>{
   p.dataset.num=roman(2*index+i+1);el(p,'div',null,'grain');
   if(day.mood!=null)p.style.setProperty('--tint',colors[day.mood]+'66');
   const edge=el(book,'div',null,'edge');edge.style[i?'right':'left']='0';
   edge.onpointerdown=e=>{
    const start=e.clientX;edge.setPointerCapture(e.pointerId);
    edge.onpointermove=ev=>{p.style.transformOrigin=i?'left':'right';p.style.transform='perspective(1000px) rotateY('+Math.max(-35,Math.min(35,(ev.clientX-start)*.18))+'deg)'};
    edge.onpointercancel=()=>{edge.onpointermove=null;p.style.transform=''};
    edge.onpointerup=ev=>{edge.onpointercancel();if((ev.clientX-start)*(i?-1:1)>42)move(i?1:-1)};
   };
  });
  const cover=el(book,'div',null,'cover');
  cover.innerHTML=`<svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor">${Array.from({length:16},(_,i)=>'<path transform="rotate('+i*22.5+')" d="M0 -96 Q40 -54 0 -24 Q-40 -54 0 -96 M0 -84 Q18 -60 0 -42 Q-18 -60 0 -84"/>').join('')}<circle r="18"/><path d="M0 -16L5 -5L16 0L5 5L0 16L-5 5L-16 0L-5 -5Z"/></svg>IKRA<em>Mahir’s Journal</em>${y}`;
  cover.hidden=!open;
  cover.onanimationend=()=>cover.hidden=true;
  const current=date+'/'+page;
  if(open||previous!==current){
   if(!quiet){
    sound(open?'cover':'page');
    for(let i=0;i<(open?3:1);i++){
     const leaf=el(book,'div',null,'leaf');
     leaf.style.animationDelay=open?(1.65+i*.15)+'s':'0s';
     if(!open&&previous>current)leaf.style.animationDirection='reverse';
     leaf.onanimationend=()=>leaf.remove();
    }
   }
   if(!open)dialog.scrollTop=0;
  }else shadow.querySelectorAll('section').forEach((s,i)=>s.scrollTop=scrolls[i]||0);
  previous=current;
 }
 main.onpointermove=e=>{if(main.classList.contains('opening'))main.style.setProperty('--light',e.clientX/innerWidth*100+'%')};
 tab.onclick=()=>{
  closing=false;previous=null;
  en=localStorage.getItem('ikra-language')==='en';
  date=iso(new Date());page=0;error='';
  data=JSON.parse(localStorage.getItem(key)||'{"goals":[],"days":{}}');
  render(true);dialog.showModal();dialog.scrollTop=0;
  if(prefs.seen&&!root.classList.contains('quiet'))for(const anim of main.getAnimations({subtree:true}))anim.playbackRate=2.8;
  prefs.seen=true;remember();
 };
 dialog.onclose=()=>main.replaceChildren();
 return {dispose(){audio?.close();tab.remove();dialog.remove();style.remove()}};
}
