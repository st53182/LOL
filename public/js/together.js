// Туманный Компас — музыка земель, общий дневник экспедиций и простое подключение к игре по сети (до 4 игроков).

/* ---------- музыка земель ---------- */
// Треки сделаны Google Lyria (scripts/gen-music.js) и лежат в /music/<земля>.mp3. Своя мелодия у каждой земли и у боя.
// Две дорожки для плавной смены, под чтение вслух музыка притихает. Включается кнопкой «Музыка» (запоминается).
const MUS={on:LS.get('tk.music',true),vol:+LS.get('tk.mvol',0.22)||0.22,cur:null,a:[null,null],k:0,fade:null,ok:{}};
const musTrack=()=>{if(UI.intro)return'valley';if(UI.scr==='duel')return'fight';if(UI.scr==='game'&&G){if(G.fight&&!G.fight.over)return'fight';return MAPS[G.cur]?G.cur||'valley':'valley'}return'valley'};
// под голос рассказчика и крики врагов музыка замолкает совсем
const musVol=()=>MUS.vol*(UI.intro?0.35:((typeof ttsBusy==='function'&&ttsBusy())||(typeof FV!=='undefined'&&FV.busy))?0:1);
// На iPhone свойство громкости у аудиоэлемента только для чтения, поэтому громкость ведёт усилитель Web Audio (GainNode).
function musCtx(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;if(!MUS.ctx)try{MUS.ctx=new AC()}catch(e){MUS.ctx=null}if(MUS.ctx&&MUS.ctx.state==='suspended')MUS.ctx.resume().catch(()=>{});return MUS.ctx}
function musEl(i){if(!MUS.a[i]){const a=new Audio();a.loop=true;a.preload='none';a.crossOrigin='anonymous';const ctx=musCtx();
  if(ctx){try{const src=ctx.createMediaElementSource(a),g=ctx.createGain();g.gain.value=0;src.connect(g);g.connect(ctx.destination);a._g=g}catch(e){a.volume=0}}else a.volume=0;MUS.a[i]=a}return MUS.a[i]}
const lvGet=a=>a._g?a._g.gain.value:a.volume;
function lvSet(a,v){v=Math.max(0,Math.min(1,v));if(a._g){const c=a._g.context;a._g.gain.cancelScheduledValues(c.currentTime);a._g.gain.setValueAtTime(v,c.currentTime)}else try{a.volume=v}catch(e){}}
function musFade(a,to,ms,then){const from=lvGet(a),t0=performance.now();clearTimeout(a._ft);const step=()=>{const k=Math.min(1,(performance.now()-t0)/ms);lvSet(a,from+(to-from)*k);if(k<1)a._ft=setTimeout(step,40);else if(then)then()};step()}
function musSync(){if(!MUS.on){MUS.a.forEach(a=>{if(a&&!a.paused)musFade(a,0,600,()=>a.pause())});MUS.cur=null;return}
 const t=musTrack();if(MUS.cur===t){const a=MUS.a[MUS.k];if(a&&!a.paused&&Math.abs(lvGet(a)-musVol())>.02)musFade(a,musVol(),400);return}
 if(MUS.ok[t]===false)return;
 const old=MUS.a[MUS.k];MUS.k=1-MUS.k;const a=musEl(MUS.k);MUS.cur=t;a.src='/music/'+t+'.mp3';lvSet(a,0);musCtx();
 a.onerror=()=>{MUS.ok[t]=false;if(MUS.cur===t)MUS.cur=null};
 a.play().then(()=>{MUS.ok[t]=true;musFade(a,musVol(),1800)}).catch(()=>{if(MUS.cur===t)MUS.cur=null});
 if(old&&!old.paused)musFade(old,0,1500,()=>old.pause())}
// панель в меню и настройках: выключатель и громкость (0–100 %), запоминается на телефоне
function musHTML(){const v=Math.round(MUS.vol*100);return`<div class="mus"><div class="musr"><b>Музыка</b><button class="sw ${MUS.on?'on':''}" data-a="music" role="switch" aria-checked="${MUS.on}" aria-label="Музыка">${MUS.on?'вкл':'выкл'}</button></div>
 <label class="musr" for="mvol"><span class="small mut">Громкость</span><input type="range" id="mvol" min="0" max="100" step="5" value="${v}" ${MUS.on?'':'disabled'}><b id="mvolv">${v}%</b></label></div>`}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='mvol'){MUS.vol=Math.max(0,Math.min(1,+e.target.value/100));LS.set('tk.mvol',MUS.vol);const b=document.getElementById('mvolv');if(b)b.textContent=Math.round(MUS.vol*100)+'%';
 const a=MUS.a[MUS.k];if(a&&!a.paused){clearTimeout(a._ft);lvSet(a,musVol())}}});
function musToggle(){MUS.on=!MUS.on;LS.set('tk.music',MUS.on);if(MUS.on&&typeof SND!=='undefined'&&SND.on){sndToggle()}musSync()}
document.addEventListener('pointerdown',()=>{musCtx();if(MUS.on&&!MUS.cur)musSync()},{passive:true});
setInterval(()=>{if(MUS.on&&MUS.cur)musSync()},1000);
{const base=render;render=function(){base();try{musSync()}catch(e){}}}

/* ---------- общий дневник экспедиций ---------- */
// После каждой экспедиции в профиль ложится страница: исход, летопись, отряд, ключевые моменты и ответы друг о друге.
// Её получают все игроки отряда, поэтому у пары дневник общий. К странице можно приписать пару строк от себя.
const BOOK_MAX=40;
function cleanBook(a){return(Array.isArray(a)?a:[]).filter(e=>e&&e.id).slice(-BOOK_MAX).map(e=>({id:String(e.id).slice(0,40),at:int(e.at,0,9e15,0),res:['win','lull','watch','escape','quit','lose'].includes(e.res)?e.res:'quit',
 day:int(e.day,0,999,0),land:MAPS[e.land]?e.land:'valley',diff:String(e.diff||'normal').slice(0,10),title:String(e.title||'').slice(0,80),text:String(e.text||'').slice(0,1400),
 heroes:(Array.isArray(e.heroes)?e.heroes:[]).slice(0,4).map(h=>({id:String(h&&h.id||'').slice(0,30),name:String(h&&h.name||'').slice(0,18),arch:ARCH[h&&h.arch]?h.arch:'blade',color:col(h&&h.color),ph:h&&h.ph?String(h.ph).slice(0,60):undefined})),
 mom:(Array.isArray(e.mom)?e.mom:[]).slice(0,6).map(x=>String(x).slice(0,160)),bonds:(Array.isArray(e.bonds)?e.bonds:[]).slice(0,4).map(x=>String(x).slice(0,200)),
 aw:(Array.isArray(e.aw)?e.aw:[]).slice(0,4).map(x=>String(x).slice(0,80)),note:String(e.note||'').slice(0,400),camp:e.camp?int(e.camp,0,99,0):0}))}
{const bc=cleanProf;cleanProf=function(p){const o=bc(p);o.book=cleanBook(p&&p.book);return o}}
{const bm=profMerge;profMerge=function(a,b){const o=bm(a,b),m=new Map();for(const e of [...cleanBook(a&&a.book),...cleanBook(b&&b.book)]){const y=m.get(e.id);m.set(e.id,y?{...y,...e,text:e.text||y.text,title:e.title||y.title,note:e.note||y.note}:e)}
 o.book=[...m.values()].sort((x,y)=>x.at-y.at).slice(-BOOK_MAX);return o}}
PROF=cleanProf(LS.get('tk.prof',null));
function bookEntry(E){const T=END_T[E.res]||END_T.quit,epi=E.epi&&E.epi.text?E.epi:null;
 return{id:String(E.seed)+':'+E.res,at:Date.now(),res:E.res,day:E.day,land:E.land||'valley',diff:E.diff||'normal',title:epi&&epi.title||T[0],text:epi?epi.text:T[1],
  heroes:E.heroes.map(h=>({id:h.id,name:h.name,arch:h.arch,color:h.color,ph:h.ph})),mom:(E.mom||[]).slice(-6).map(m=>'День '+m.d+'. '+m.t),
  bonds:(E.bonds||[]).map(b=>b.a+' о '+b.b+': «'+b.x+'»'),aw:(E.aw||[]).map(a=>a.name+' — '+a.t),camp:E.camp&&E.camp.s||0}}
function bookSave(E){if(!E||E.seed==null||E.res==='quit'&&!(E.day>1))return;const n=bookEntry(E),i=PROF.book.findIndex(x=>x.id===n.id);
 if(i>=0){const o=PROF.book[i];if(o.text===n.text&&o.title===n.title)return;PROF.book[i]={...o,title:n.title,text:n.text}}else PROF.book.push(n);
 PROF.book=PROF.book.slice(-BOOK_MAX);saveProf()}
{const base=renderEnd;renderEnd=function(){try{if(UI.end&&G)UI.end.land=UI.end.land||G.cur;bookSave(UI.end)}catch(e){}base()}}
const RES_N={win:'Колосс проснулся',lull:'Колыбельная',watch:'На часах',escape:'Дорога домой',quit:'Экспедиция прервана',lose:'Экспедиция прервана'};
function bookHTML(S){const B=PROF.book.slice().reverse();if(!B.length)return`<div class="tag">Общий дневник</div><h2>Пока пусто</h2><p class="mut">После каждой экспедиции сюда ложится страница: что случилось, кто был рядом и что вы сказали друг о друге. Дневник общий для всех, кто ходил вместе.</p><div class="ctl2"><button class="btn pri" data-a="close">Закрыть</button></div>`;
 const i=Math.max(0,Math.min(B.length-1,S.i||0)),e=B[i],d=new Date(e.at);
 const pp=e.heroes.map(h=>`<span class="bkh" style="--hc:${col(h.color)}"><img src="${esc(h.ph?'/api/portrait/'+h.ph:AP+'arch-'+h.arch+'.webp')}" alt="" data-fb="${AP}arch-${h.arch}.webp">${esc(h.name)}</span>`).join('');
 return`<div class="tag">Общий дневник · страница ${B.length-i} из ${B.length}</div>
 <div class="book"><div class="bkd">${d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})} · ${esc(RES_N[e.res]||'')} · ${e.day} ${e.day%10===1&&e.day%100!==11?'день':[2,3,4].includes(e.day%10)&&![12,13,14].includes(e.day%100)?'дня':'дней'} в тумане${e.camp?' · сезон, экспедиция '+e.camp:''}</div>
 <h2>${esc(e.title)}</h2><div class="bkps">${pp}</div><p class="bkt">${esc(e.text)}</p>
 ${e.mom.length?`<h3 class="h3">Что запомнилось</h3><ul class="bkl">${e.mom.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:''}
 ${e.bonds.length?`<h3 class="h3">Друг о друге</h3><ul class="bkl">${e.bonds.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:''}
 ${e.aw.length?`<p class="small mut">${e.aw.map(esc).join(' · ')}</p>`:''}
 <h3 class="h3">Пара строк от себя</h3><textarea id="bknote" maxlength="400" rows="3" placeholder="Что хочется запомнить об этом вечере?">${esc(e.note)}</textarea>
 <div class="row"><button class="btn sm" data-a="bknote" data-id="${esc(e.id)}">Сохранить запись</button><button class="btn sm" data-a="bkcard" data-id="${esc(e.id)}">Открытка</button></div></div>
 <div class="ctl2 bknav"><button class="btn" data-a="bkpg" data-i="${i+1}" ${i+1>=B.length?'disabled':''}>← Раньше</button><button class="btn" data-a="bkpg" data-i="${i-1}" ${i<=0?'disabled':''}>Позже →</button><button class="btn pri" data-a="close">Закрыть</button></div>`}
function bookNote(id){const e=PROF.book.find(x=>x.id===id),t=$('#bknote');if(!e||!t)return;e.note=t.value.slice(0,400);saveProf();toast('Запись сохранена')}
async function bookCard(id){const e=PROF.book.find(x=>x.id===id);if(!e)return;toast('Рисуем открытку…');
 try{const b=await postcard({res:e.res,epi:{title:e.title,text:e.text},heroes:e.heroes,day:e.day,camp:e.camp?{s:e.camp}:null});if(!b)throw 0;const f=new File([b],'tumanny-kompas.jpg',{type:'image/jpeg'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Туманный Компас'});return}catch(x){if(x&&x.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tumanny-kompas.jpg';document.body.appendChild(a);a.click();a.remove();toast('Открытка сохранена')}catch(x){toast('Не удалось нарисовать открытку')}}

/* ---------- играть вдвоём: понятное подключение ---------- */
const inviteUrl=code=>location.origin+location.pathname+'?room='+code;
async function inviteShare(){const code=NET.code;if(!code)return;const url=inviteUrl(code),text='Туманный Компас: '+(NET.room&&NET.room.kind==='duel'?'вызываю на дуэль':'заходи в мою экспедицию')+'! Комната '+code;
 if(navigator.share){try{await navigator.share({title:'Туманный Компас',text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+' — '+url);toast('Ссылка скопирована: отправьте её в мессенджер')}catch(e){toast('Код комнаты: '+code)}}
function togetherHTML(){if(!NET_OK)return'';const me=myHero(),inRoom=!!NET.code;
 return`<section class="tog"><h2>Играть вместе</h2>
 <ol class="steps"><li><b>Один</b> нажимает «Создать комнату» и отправляет ссылку друзьям — в комнату входят до четырёх игроков.</li><li><b>Каждый</b> открывает ссылку на своём телефоне — и сразу оказывается в комнате.</li><li>Каждый выбирает своего героя, хозяин нажимает «Начать». Ходите по очереди, отряд идёт вместе.</li></ol>
 ${inRoom?`<div class="cont"><div><b>Вы в комнате ${esc(NET.code)}</b></div><button class="btn pri" data-a="openroom">Открыть комнату</button></div>`
 :`<div class="togb"><button class="btn pri" data-a="mkroom" ${me?'':'disabled'}>Создать комнату и позвать</button>
  <div class="join"><label class="sr" for="rcode">Код комнаты</label><input type="text" id="rcode" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="Код из 4 цифр" value="${esc(UI.codeDraft)}"><button class="btn" data-a="joinroom" ${me?'':'disabled'}>Войти по коду</button></div></div>
  <p class="small mut">${me?'Вы пойдёте героем <b>'+esc(me.name)+'</b> — сменить можно в комнате.':'Сначала создайте героя.'} Можно и на одном телефоне — передавайте его по очереди (кнопка «На одном телефоне» выше).</p>`}</section>`}
// в комнате: большая кнопка «Позвать» и подсказка, пока игрок один
{const base=renderRoom;renderRoom=function(){base();const R=NET.room&&NET.room.code===NET.code?NET.room:null;if(!R)return;
 const row=document.querySelector('#app [data-a="invite"]');if(row){const p=row.parentElement;p.innerHTML=`<button class="btn pri" data-a="invite" ${R.players.length>=4?'disabled':''}>${R.players.length>=4?'Комната полна · 4 из 4':(navigator.share?'Позвать друзей':'Скопировать ссылку-приглашение')+' · ещё '+(4-R.players.length)}</button><span class="small mut">или продиктуйте код: ${esc(R.code)}</span>`}
 const g=R.G&&!R.G.fin;if(!g&&R.players.length<2){const r=document.querySelector('#app .rhead');if(r&&!document.querySelector('#app .solo'))r.insertAdjacentHTML('beforebegin','<p class="solo">Вы пока один. Отправьте ссылку друзьям — до трёх человек: кто её откроет, тот появится ниже со своим героем.</p>')}}}
// ссылка-приглашение открывает комнату сразу, без ввода кода
function autoJoin(){const q=new URLSearchParams(location.search).get('room');if(!q||!NET_OK)return;const code=q.replace(/\D/g,'').slice(0,4);
 history.replaceState(null,'',location.pathname);if(code.length!==4)return;if(NET.code===code&&UI.mode==='online')return;
 if(!myHero()){UI.codeDraft=code;toast('Сначала выберите героя, затем «Войти по коду»');return}
 NET.code=code;NET.room=null;UI.lv=0;goOnline(joinMsg(code));toast('Входим в комнату '+code+'…')}
