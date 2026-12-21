// Туманный Компас — экран стола для телевизора.
// Телевизор открывает в браузере адрес /tv, вводит код комнаты (или /tv?1234) и показывает партию крупно:
// карту и чей ход, сцены, бой с эффектами. Играют телефоны: у экрана нет героя, он ничего не меняет,
// не входит в список игроков и на нём не нажимаются кнопки игры. Сервер шлёт экрану те же обновления, что и игрокам.
const TV={on:/^\/tv\/?$/.test(location.pathname)||/[?&]tv\b/.test(location.search),lock:null};
// короткий адрес экрана для набора пультом (is.gd ведёт на /tv основного сайта)
const tvAddr=()=>location.host==='lol-7wmi.onrender.com'?'is.gd/tumantv':location.host+'/tv';
function tvCode(s){return String(s||'').replace(/\D/g,'').slice(0,4)}
function tvGo(code){code=tvCode(code);if(code.length!==4){UI.tvErr='Код комнаты — четыре цифры.';render();return}
 NET.code=code;NET.room=null;G=null;UI.tvErr=null;UI.scr='tv';LS.set('tk.tvcode',code);
 if(NET.ws&&NET.ws.readyState===1)wsSend({t:'watch',code});else connect();
 // телевизор не гаснет, пока открыт экран стола
 try{if(navigator.wakeLock&&!TV.lock)navigator.wakeLock.request('screen').then(l=>{TV.lock=l;l.addEventListener('release',()=>{TV.lock=null})}).catch(()=>{})}catch(e){}
 render()}
function tvLobbyHTML(){const R=NET.room&&NET.room.code===NET.code?NET.room:null,host=location.host;
 const form=`<div class="tvform"><label for="tvcode">Код комнаты</label><input id="tvcode" data-tv="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="${esc(UI.tvDraft||'')}" placeholder="1234"><button class="btn pri" data-tv="go">Показать игру</button></div>
  ${UI.tvErr?`<p class="tverr">${esc(UI.tvErr)}</p>`:''}
  <ol class="tvsteps"><li>На телефоне: «По сети» → создайте комнату или войдите в неё.</li><li>Код комнаты — четыре цифры крупно вверху экрана комнаты.</li><li>Введите его здесь пультом. Играть будете на телефонах, а здесь — общий стол: карта, сцены и бои.</li></ol>`;
 const pair=`<div class="tvpair"><p>На телефоне откройте комнату и нажмите <b>«📺 Вывести на телевизор»</b>, затем введите этот код:</p>
  <div class="tvpc2">${UI.tvPair?esc(UI.tvPair):'<span class="spin" aria-hidden="true"></span>'}</div>
  <p class="small mut">Телевизор сам подключится к вашей комнате. В следующий раз он откроет её сразу.</p></div>
  <details class="tvman"><summary data-tv="man">Ввести код комнаты пультом</summary>${form}</details>`;
 const lobby=R?`<p class="tvk">Комната <b>${esc(R.code)}</b> · экран подключён</p>
  <div class="tvp">${R.players.map(p=>`<div class="tvpc" style="--hc:${col(p.hero.color)}">${tok(p.hero)}<b>${esc(p.hero.name)}</b><span>${ARCH[p.hero.arch]?ARCH[p.hero.arch].n:''} · ${NET.online.includes(p.pid)?'в сети':'не в сети'}</span></div>`).join('')}</div>
  <p class="tvw"><span class="spin" aria-hidden="true"></span> ${R.G&&R.G.fin?'Экспедиция закончилась. Когда хозяин начнёт новую, она появится здесь.':R.kind==='duel'?'Ждём, пока хозяин комнаты начнёт дуэль на телефоне.':'Ждём, пока хозяин комнаты начнёт экспедицию на телефоне.'}</p>
  <p class="small mut"><button class="btn ghost" data-tv="other">Другая комната</button></p>`
  :NET.code&&!UI.tvErr?`<p class="tvw"><span class="spin" aria-hidden="true"></span> Подключаемся к комнате ${esc(NET.code)}…</p><p class="small mut">Если сервер спал, первое подключение займёт до минуты.</p><p><button class="btn ghost" data-tv="other">Другая комната</button></p>`:(UI.tvErr?`<p class="tverr">${esc(UI.tvErr)}</p>`:'')+pair;
 return`<div class="tvl"><div class="tvh"><span class="small">1978 · за стеной тумана</span><h1>Туманный Компас</h1><p>Экран стола · ${esc(tvAddr())}</p></div>${lobby}</div>`}
// просим у сервера код привязки (на каждое новое соединение — один раз)
function tvPairReq(){if(NET.code)return;if(!NET.ws||NET.ws.readyState>1){connect();return}if(NET.ws.readyState===1&&UI.tvPairWs!==NET.ws){UI.tvPairWs=NET.ws;UI.tvPair=null;wsSend({t:'pair'})}}
function renderTvLobby(){$('#app').innerHTML=tvLobbyHTML();tvPairReq();const i=$('#tvcode');if(i&&i.closest('details[open]')&&document.activeElement!==i)setTimeout(()=>i.focus(),50)}
if(TV.on){
 UI.tv=1;document.documentElement.classList.add('tv');UI.mode='online';UI.scr='tv';UI.sheet=null;G=null;NET.room=null;NET.code=null;
 try{VO.auto=false}catch(e){}
 // переподключение экрана — снова просмотр, а не вход в комнату игроком
 {const base=joinMsg;joinMsg=function(code){return UI.tv?{t:'watch',code}:base(code)}}
 // на экране только общие окна: бой, сцена, событие дня; личные вопросы и подсказки остаются на телефонах
 {const base=curSheet;curSheet=function(){if(!UI.tv)return base();if(!G||UI.scr!=='game')return null;if(G.fight)return{kind:'fight'};if(G.enc)return{kind:'enc'};if(G.tev)return{kind:'tev'};return null}}
 {const base=renderCore;renderCore=function(){if(!UI.tv)return base();
  if(G&&!G.fin){UI.scr='game';return base()}
  if(UI.scr==='end'&&UI.end)return base();
  UI.scr='tv';renderTvLobby();renderSheet()}}
 for(const k of ['showIntro','turnSignal','briefDue'])if(typeof window[k]==='function'){const base=window[k];window[k]=function(...a){return UI.tv?(k==='briefDue'?false:undefined):base(...a)}}
 {const base=onMsg;onMsg=function(m){if(UI.tv&&m&&m.t==='pair'){UI.tvPair=m.code;render();return}if(UI.tv&&m&&m.t==='error'){UI.tvErr=m.why||'Не удалось открыть комнату.';NET.code=null;render();return}const r=base(m);
  if(UI.tv&&m&&m.t==='room'&&NET.code){LS.set('tk.tvcode',NET.code);UI.tvErr=null}
  // телевизор не становится игроком этой комнаты и при обычном открытии сайта в неё не входит
  if(UI.tv){LS.del('tk.net');LS.del('tk.snap')}return r}}
 // конец экспедиции: итоги пишут телефоны, экран просто возвращается к ожиданию
 {const base=handleFin;handleFin=function(...a){if(!UI.tv)return base(...a);UI.finSeen=G&&G.seed;UI.scr='tv';render()}}
 // кнопки игры на экране не работают (их нажимают на телефонах); свои кнопки экрана — data-tv
 document.addEventListener('click',ev=>{const t=ev.target.closest('[data-tv]');ev.stopPropagation();ev.preventDefault();if(!t)return;
  const a=t.dataset.tv;if(a==='go'){const i=$('#tvcode');tvGo(i&&i.value)}else if(a==='man'){const d=t.closest('details');if(d){d.open=!d.open;if(d.open)setTimeout(()=>{const i=$('#tvcode');if(i)i.focus()},50)}}else if(a==='other'){UI.tvErr=null;UI.tvPair=null;UI.tvPairWs=null;NET.code=null;NET.room=null;G=null;LS.del('tk.tvcode');if(NET.ws)try{NET.ws.close()}catch(e){}render()}},true);
 document.addEventListener('keydown',ev=>{if(ev.target&&ev.target.id==='tvcode'){if(ev.key==='Enter'){ev.preventDefault();tvGo(ev.target.value)}return}
  if(ev.target&&ev.target.closest&&ev.target.closest('[data-tv]'))return;ev.stopPropagation()},true);
 document.addEventListener('input',ev=>{if(ev.target&&ev.target.id==='tvcode'){UI.tvDraft=tvCode(ev.target.value);if(UI.tvDraft.length===4)tvGo(UI.tvDraft)}},true);
 const q=(location.search.match(/(\d{4})/)||[])[1]||LS.get('tk.tvcode',null);
 if(q&&NET_OK)setTimeout(()=>tvGo(q),0);else setTimeout(render,0)}

// на телефоне в комнате — как вывести игру на телевизор
function tvHelpHTML(code,open){return`<details class="tvhelp"${open?' open':''}><summary>📺 Вывести на телевизор</summary>
 <p>Откройте в браузере телевизора адрес <b>${esc(tvAddr())}</b> (один раз — потом из закладки). Телевизор покажет четыре цифры — введите их здесь:</p>
 <div class="tvpairf"><input id="tvpairin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="код с экрана"><button class="btn pri" data-a="tvpair">Подключить</button></div>
 <p class="small mut">На телевизоре будет общий стол: карта, сцены и бои. Играете вы на телефонах, как обычно. Можно и наоборот — ввести на телевизоре код комнаты <b>${esc(code)}</b>.</p>
 <p class="small mut">На телевизорах с Google TV (например, TCL) браузер ставится из Google Play — подойдёт любой, например TV Bro. Можно и просто транслировать экран телефона: Chrome → ⋮ → «Трансляция».</p></details>`}
{const base=renderRoom;renderRoom=function(){base();if(UI.tv)return;const R=NET.room&&NET.room.code===NET.code?NET.room:null;if(!R)return;const c=$('#app .home .code');if(c)c.insertAdjacentHTML('afterend',tvHelpHTML(R.code))}}

// телефон: подключить телевизор по коду с его экрана
A.tvpair=function(){const i=document.getElementById('tvpairin'),v=tvCode(i&&i.value);if(v.length!==4){toast('Введите четыре цифры с экрана телевизора');return}
 if(!connected()){toast('Нет связи с сервером');return}wsSend({t:'pairgo',pair:v});UI.tvPairSent=Date.now()};
if(typeof NORENDER!=='undefined')NORENDER.add('tvpair');
{const base=onMsg;onMsg=function(m){if(m&&m.t==='pairok'){toast('Телевизор подключён — смотрите на большой экран');const i=document.getElementById('tvpairin');if(i)i.value='';return}return base(m)}}
document.addEventListener('keydown',ev=>{if(ev.target&&ev.target.id==='tvpairin'&&ev.key==='Enter'){ev.preventDefault();A.tvpair()}});
// и в меню экспедиции, когда играете по сети
{const base=sheetHTML;sheetHTML=function(S){const h=base(S);if(UI.tv||!S||S.kind!=='menu'||!online()||!NET.room)return h;const i=h.indexOf('</p>');return i<0?h+tvHelpHTML(NET.room.code):h.slice(0,i+4)+tvHelpHTML(NET.room.code)+h.slice(i+4)}}

/* ---------- звук через телевизор ---------- */
// Когда к комнате подключён телевизор, музыка, чтение сцен, крики врагов и звуки боя звучат на нём, а телефоны молчат.
// Личный сигнал «Ваш ход» остаётся на телефоне. Выключить — «Звук и вид» → «Звук на телевизоре».
NET.tv=0;
const tvSound=()=>!UI.tv&&online()&&(NET.tv||0)>0&&LS.get('tk.tvsnd',true)!==false;
{const base=onMsg;onMsg=function(m){const was=NET.tv||0;
 if(m&&m.t==='room'&&m.room)NET.tv=+m.room.tv||0;else if(m&&m.t==='online'&&'tv' in m)NET.tv=+m.tv||0;
 const r=base(m);
 if(!UI.tv&&online()&&(NET.tv>0)!==(was>0)&&LS.get('tk.tvsnd',true)!==false){if(NET.tv>0){toast('Телевизор подключён — звук теперь на нём');if(typeof ttsStop==='function')ttsStop()}else toast('Телевизор отключился — звук снова на телефоне');if(typeof musSync==='function')musSync()}
 return r}}
for(const k of ['sfx','autoSpeak','foeSay','fanfare','foeCurse'])if(typeof window[k]==='function'){const base=window[k];window[k]=function(...a){return tvSound()?undefined:base(...a)}}
if(typeof musSync==='function'){const base=musSync;musSync=function(){if(tvSound()){MUS.a.forEach(a=>{if(a&&!a.paused)musFade(a,0,600,()=>a.pause())});MUS.cur=null;return}return base()}}
{const base=sheetHTML;sheetHTML=function(S){const h=base(S);if(UI.tv||!S||S.kind!=='sound')return h;const on=LS.get('tk.tvsnd',true)!==false;const b=`<button class="opt${on?' on':''}" data-a="tvsnd">${on?'Звук на телевизоре':'Звук на телефоне'}<span class="ch">${on?'когда к комнате подключён телевизор, весь звук игры идёт через него':'звук всегда на телефоне, даже с телевизором'}</span></button>`;const i=h.indexOf('<div class="opts">');return i<0?h:h.slice(0,i+18)+b+h.slice(i+18)}}
A.tvsnd=function(){LS.set('tk.tvsnd',LS.get('tk.tvsnd',true)===false);if(typeof musSync==='function')musSync()};

// на самом телевизоре: звук включается одним нажатием ОК на пульте (без нажатия браузер не даёт звучать)
if(TV.on){
 TV.audio=false;
 const btn=document.createElement('button');btn.className='tvsnd';btn.dataset.tv='sound';btn.textContent='🔊 Нажмите ОК на пульте — включится звук';document.body.appendChild(btn);
 const focusBtn=()=>{if(!TV.audio&&document.activeElement!==btn&&!(document.activeElement&&document.activeElement.id==='tvcode'))try{btn.focus({preventScroll:true})}catch(e){}};
 setInterval(focusBtn,1500);setTimeout(focusBtn,300);
 window.tvUnlock=function(){if(TV.audio)return;TV.audio=true;btn.remove();
  try{musCtx()}catch(e){}try{sfxCtx();sfxLoad()}catch(e){}
  try{if(!VO.a){VO.a=new Audio();VO.a.src=SILENT;VO.a.play().catch(()=>{})}if(!FV.a){FV.a=new Audio();FV.a.src=SILENT;FV.a.play().catch(()=>{})}}catch(e){}
  SFX.on=true;MUS.on=true;try{VO.auto=true}catch(e){}if(typeof musSync==='function')musSync();toast('Звук включён');render()};
 document.addEventListener('click',ev=>{if(ev.target.closest('[data-tv="sound"]'))tvUnlock()},true);
 document.addEventListener('keydown',()=>tvUnlock(),true);
}
// событие на телевизоре: текст целиком на одном экране — картинка слева, текст справа, всё подгоняется по высоте
function tvFit(){const sh=document.querySelector('#sheet .sh:not(.fsh)');if(!sh)return;let w=sh.querySelector(':scope > .tvfit');
 if(!w){w=document.createElement('div');w.className='tvfit';while(sh.firstChild)w.appendChild(sh.firstChild);sh.appendChild(w)}
 let k=1.25;for(let i=0;i<4;i++){w.style.transform='scale('+k+')';w.style.width=(100/k)+'%';const need=w.scrollHeight*k,have=sh.clientHeight-8;if(need<=have&&i)break;k=Math.max(.45,Math.min(1.25,k*have/Math.max(1,need)))}
 w.style.transform='scale('+k+')';w.style.width=(100/k)+'%'}
if(TV.on){const base=renderSheet;renderSheet=function(...a){
  const r=base(...a);try{tvFit()}catch(e){}return r};window.addEventListener('resize',()=>{try{tvFit()}catch(e){}});
 // на телевизоре карта видна целиком
 UI.zoom='all'}

/* ---------- голос на телевизоре через Web Audio ---------- */
// Браузеры телевизоров (Android TV, TV Bro и т. п.) запускают звук аудиоэлемента только в ответ на нажатие пульта.
// Музыка стартует при нажатии ОК, а чтение сцен, крики и брань врагов начинаются позже — их бы заблокировали.
// Поэтому на телевизоре всё это играет через звуковой контекст, который ОК включает один раз и навсегда.
if(TV.on){
 const ctxOf=()=>{const c=typeof musCtx==='function'?musCtx():null;if(c&&c.state==='suspended')c.resume().catch(()=>{});return c};
 const cache=new Map();
 async function tvBuf(url){if(cache.has(url))return cache.get(url);const c=ctxOf();if(!c)throw new Error('нет звука');
  const p=fetch(url).then(r=>{if(!r.ok)throw new Error('нет записи');return r.arrayBuffer()}).then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no)));cache.set(url,p);if(cache.size>40)cache.delete(cache.keys().next().value);p.catch(()=>cache.delete(url));return p}
 window.tvBuf=tvBuf;window.tvCtx=ctxOf;
 // один голос за раз: новый останавливает прежний
 const VOX={src:null};
 function tvPlay(url,vol,slot,onend){return tvBuf(url).then(b=>{const c=ctxOf();if(slot&&slot.src)try{slot.src.onended=null;slot.src.stop()}catch(e){}
  const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=vol==null?1:vol;s.connect(g);g.connect(c.destination);if(slot)slot.src=s;s.onended=()=>{if(slot&&slot.src===s)slot.src=null;if(onend)onend()};s.start();return s})}
 // чтение сцены: те же записи с сервера (один раз озвучены и лежат в базе), куски идут один за другим
 neural=function(t){const tok=++VO.tok,parts=ttsChunks(t);VO.on=true;VO.load=true;render();if(typeof musSync==='function')musSync();
  const ids=parts.map(()=>null),get=k=>ids[k]||(ids[k]=ttsId(parts[k]));
  const done=()=>{if(tok!==VO.tok)return;VO.on=false;VO.load=false;render();if(typeof musSync==='function')musSync()};
  const play=async k=>{if(tok!==VO.tok)return;if(k>=parts.length){done();return}
   try{const id=await get(k);if(tok!==VO.tok)return;if(k+1<parts.length)get(k+1).then(id2=>tvBuf('/api/tts/'+id2+'.mp3')).catch(()=>{});
    await tvPlay('/api/tts/'+id+'.mp3',1,VOX,()=>play(k+1));if(tok!==VO.tok){if(VOX.src)try{VOX.src.stop()}catch(e){}return}VO.load=false;render()}
   catch(e){if(tok!==VO.tok)return;if(k===0&&TTS_OK){VO.on=false;VO.load=false;browserSpeak(parts.join(' '))}else play(k+1)}};
  play(0)};
 {const base=ttsStop;ttsStop=function(){if(VOX.src)try{VOX.src.onended=null;VOX.src.stop()}catch(e){}VOX.src=null;return base()}}
 // крики врагов и брань — тоже через контекст
 const FVX={src:null};
 foeSay=function(k,t){if(!FV.on||!FOE_VO[k]||!FOE_VO[k][t])return;FV.busy=true;if(typeof musSync==='function')musSync();
  tvPlay('/voice/foe-'+k+'-'+t+'.mp3',1,FVX,()=>{FV.busy=false;if(typeof musSync==='function')musSync()}).catch(()=>{FV.busy=false})};
 if(typeof foeCurse==='function')foeCurse=function(v,i){if(!SFX.on)return;tvPlay('/voice/mat-'+v+'-'+i+'.mp3',.95,FVX).catch(()=>{})};
 // оба плеера музыки разрешаем тем же нажатием ОК, чтобы смена трека (бой ↔ карта) тоже звучала
 {const base=tvUnlock;window.tvUnlock=function(){const first=!TV.audio;base();if(!first)return;try{for(const i of [0,1]){const a=musEl(i);if(a&&a.paused&&!a.src){a.src=SILENT;a.play().then(()=>a.pause()).catch(()=>{})}}}catch(e){}
  // сцена, которая уже на экране, читается сразу после включения звука
  try{VA.last='';autoSpeak()}catch(e){}}}
}

/* ---------- заставка экспедиции — на телевизоре ---------- */
// Когда к комнате подключён телевизор, заставка «Что за туман» идёт на нём: сама, с голосом рассказчика, и сама закрывается.
// Телефоны в это время её не показывают.
{const base=introOpen;introOpen=function(tap){
 if(!UI.tv){if(tvSound()){if(!tap)wsSend({t:'tvintro'});toast('Заставка идёт на телевизоре');return}return base(tap)}
 if(IN.el)return;TV.introAt=Date.now();base(1);tvIntroGo()}}
async function tvIntroGo(){const tok=++IN.tok;clearTimeout(IN.timer);if(!IN.el)return;introShow(0);
 const end=()=>{if(tok!==IN.tok)return;introShow(INTRO.length);IN.timer=setTimeout(()=>{if(tok===IN.tok)introClose()},4500)};
 const c=TV.audio&&window.tvCtx&&tvCtx(),C=await introCue();if(tok!==IN.tok)return;
 if(c&&C&&Array.isArray(C.cues))try{const b=await tvBuf('/voice/intro.mp3');if(tok!==IN.tok)return;
  const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);const t0=c.currentTime;s.start();IN.tvsrc=s;
  const at=C.cues.map((x,k)=>k&&C.ends?Math.max(x-0.5,(C.ends[k-1]+x)/2):x);
  const tick=()=>{if(tok!==IN.tok)return;const t=c.currentTime-t0;let k=0;while(k+1<at.length&&t>=at[k+1])k++;if(k>IN.i&&k<INTRO.length)introShow(k);if(t<b.duration+.5)setTimeout(tick,250);else end()};tick();return}catch(e){}
 // без звука — сцены по времени субтитров
 const step=()=>{if(tok!==IN.tok)return;if(IN.i+1>=INTRO.length){end();return}IN.timer=setTimeout(()=>{if(tok!==IN.tok)return;introShow(IN.i+1);step()},Math.max(5000,INTRO[IN.i].t.length*65))};step()}
if(TV.on){
 {const base=introClose;introClose=function(){if(IN.tvsrc)try{IN.tvsrc.stop()}catch(e){}IN.tvsrc=null;return base()}}
 // новая экспедиция в комнате — на экране заставка
 // хозяин нажал «Начать» — заставка сразу, пока сочиняется история; запасной признак — новая карта на первом ходу
 {const base=onMsg;onMsg=function(m){if(m&&m.t==='tvintro'){try{introOpen()}catch(e){}return}const r=base(m);
  if(m&&m.t==='room'&&G&&!G.fin){const fresh=G.seed!==TV.seed&&G.day===1&&G.turn===0;TV.seed=G.seed;if(fresh&&LS.get('tk.tvintro',null)!==G.seed){LS.set('tk.tvintro',G.seed);if(!(TV.introAt&&Date.now()-TV.introAt<240000))try{introOpen()}catch(e){}}}return r}}
 // звук включили, пока шла заставка без голоса — запускаем её с голосом заново
 {const base=window.tvUnlock;window.tvUnlock=function(){const first=!TV.audio;base();if(first&&IN.el&&IN.i<INTRO.length)tvIntroGo()}}
}

/* ---------- озвучка на телевизоре идёт за игрой ---------- */
// Игрок на телефоне выбрал вариант — рассказчик сразу читает результат (из продолжения той же сцены — только новое);
// сцену закрыли — голос замолкает. Кусок записи, который браузер
// телевизора не смог разобрать, играет через запасной плеер, а не пропускается.
if(TV.on){
 TV.cur='';TV.next=null;
 autoSpeak=function(){if(!VO.auto||!G||UI.scr!=='game'||UI.intro)return;const S=curSheet();if(!S||!AUTO_K.includes(S.kind))return;
  const t=sheetText();if(!t||t.length<12)return;const key=S.kind+':'+t.length+':'+t.slice(0,80);if(key===VA.last)return;VA.last=key;
  // игрок на телефоне выбрал вариант — рассказчик сразу переходит к новому тексту (из продолжения сцены — только новое)
  if(ttsBusy())ttsStop();tvSay(t)};
 function tvSay(t){const prev=TV.cur;TV.cur=t;const only=prev&&t.startsWith(prev.slice(0,Math.min(prev.length,200)))&&t.length>prev.length?t.slice(prev.length):t;if(NET.tts)neural(only);else if(TTS_OK)browserSpeak(only)}
 const VOX2={src:null};
 neural=function(t){const tok=++VO.tok,parts=ttsChunks(t);VO.on=true;VO.load=true;render();if(typeof musSync==='function')musSync();
  const ids=parts.map(()=>null),get=k=>ids[k]||(ids[k]=ttsId(parts[k]).catch(e=>{ids[k]=null;throw e}));
  const done=()=>{if(tok!==VO.tok)return;VO.on=false;VO.load=false;render();if(typeof musSync==='function')musSync();
   if(TV.next){const n=TV.next;TV.next=null;setTimeout(()=>tvSay(n),400)}};
  const viaEl=(url,k)=>{const a=TV.voa;if(!a){play(k+1);return}a.onended=()=>play(k+1);a.onerror=()=>play(k+1);a.src=url;a.play().catch(()=>play(k+1))};
  const play=async k=>{if(tok!==VO.tok)return;if(k>=parts.length){done();return}
   let id=null;for(let n=0;n<2&&!id;n++)try{id=await get(k)}catch(e){if(tok!==VO.tok)return;console.warn('голос, кусок',k,e.message);await new Promise(r=>setTimeout(r,800))}
   if(tok!==VO.tok)return;if(!id){if(k===0&&parts.length===1&&TTS_OK){VO.on=false;VO.load=false;browserSpeak(parts[0]);return}play(k+1);return}
   if(k+1<parts.length)get(k+1).then(id2=>tvBuf('/api/tts/'+id2+'.mp3')).catch(()=>{});
   const url='/api/tts/'+id+'.mp3';
   try{await tvPlay2(url,()=>play(k+1));VO.load=false;render()}catch(e){console.warn('голос через Web Audio не вышел, запасной плеер',e&&e.message);viaEl(url,k)}};
  play(0)};
 function tvPlay2(url,onend){return tvBuf(url).then(b=>{const c=tvCtx();if(VOX2.src)try{VOX2.src.onended=null;VOX2.src.stop()}catch(e){}
  const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);VOX2.src=s;s.onended=()=>{if(VOX2.src===s){VOX2.src=null;onend()}};s.start()})}
 {const base=ttsStop;ttsStop=function(){if(VOX2.src)try{VOX2.src.onended=null;VOX2.src.stop()}catch(e){}VOX2.src=null;if(TV.voa){TV.voa.onended=null;TV.voa.pause()}TV.next=null;return base()}}
 // запасной плеер голоса разрешаем тем же нажатием ОК
 {const base=window.tvUnlock;window.tvUnlock=function(){if(!TV.voa){TV.voa=new Audio();TV.voa.src=SILENT;TV.voa.play().catch(()=>{})}return base()}}
}

/* ---------- обновление страницы, когда вышла новая версия ---------- */
// Сервер при подключении называет свою версию. Экран телевизора открыт часами — он перезагружается сам
// (в ту же комнату); телефон просто подсказывает обновить страницу, чтобы не прерывать ход.
{const base=onMsg;onMsg=function(m){if(m&&m.t==='hello'){const b=String(m.build||''),mine=String(window.BUILD||'');
  if(b&&mine&&b!==mine&&LS.get('tk.upd',null)!==b){LS.set('tk.upd',b);if(UI.tv)setTimeout(()=>location.reload(),1500);else toast('Игра обновилась — обновите страницу, чтобы получить новую версию')}return}return base(m)}}

/* ---------- бой на телевизоре — плоское поле ---------- */
// На экране стола бой всегда на плоском поле (картинка врага, крупные портреты, зоны), без 3D-сцены.
// На телефонах — как выбрано в настройках.
if(TV.on){F3.mode='flat';try{if(window.F3D)F3D.detach()}catch(e){}}
