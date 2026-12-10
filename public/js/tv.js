// Туманный Компас — экран стола для телевизора.
// Телевизор открывает в браузере адрес /tv, вводит код комнаты (или /tv?1234) и показывает партию крупно:
// карту и чей ход, сцены, бой в 3D с эффектами. Играют телефоны: у экрана нет героя, он ничего не меняет,
// не входит в список игроков и на нём не нажимаются кнопки игры. Сервер шлёт экрану те же обновления, что и игрокам.
const TV={on:/^\/tv\/?$/.test(location.pathname)||/[?&]tv\b/.test(location.search),lock:null};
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
 const lobby=R?`<p class="tvk">Комната <b>${esc(R.code)}</b> · экран подключён</p>
  <div class="tvp">${R.players.map(p=>`<div class="tvpc" style="--hc:${col(p.hero.color)}">${tok(p.hero)}<b>${esc(p.hero.name)}</b><span>${ARCH[p.hero.arch]?ARCH[p.hero.arch].n:''} · ${NET.online.includes(p.pid)?'в сети':'не в сети'}</span></div>`).join('')}</div>
  <p class="tvw"><span class="spin" aria-hidden="true"></span> ${R.G&&R.G.fin?'Экспедиция закончилась. Когда хозяин начнёт новую, она появится здесь.':'Ждём, пока хозяин комнаты начнёт экспедицию на телефоне.'}</p>
  <p class="small mut"><button class="btn ghost" data-tv="other">Другая комната</button></p>`
  :NET.code&&!UI.tvErr?`<p class="tvw"><span class="spin" aria-hidden="true"></span> Подключаемся к комнате ${esc(NET.code)}…</p><p class="small mut">Если сервер спал, первое подключение займёт до минуты.</p><p><button class="btn ghost" data-tv="other">Другая комната</button></p>`:form;
 return`<div class="tvl"><div class="tvh"><span class="small">1978 · за стеной тумана</span><h1>Туманный Компас</h1><p>Экран стола · ${esc(host)}/tv</p></div>${lobby}</div>`}
function renderTvLobby(){$('#app').innerHTML=tvLobbyHTML();const i=$('#tvcode');if(i&&document.activeElement!==i)setTimeout(()=>i.focus(),50)}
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
 for(const k of ['introOpen','showIntro','turnSignal','briefDue'])if(typeof window[k]==='function'){const base=window[k];window[k]=function(...a){return UI.tv?(k==='briefDue'?false:undefined):base(...a)}}
 {const base=onMsg;onMsg=function(m){if(UI.tv&&m&&m.t==='error'){UI.tvErr=m.why||'Не удалось открыть комнату.';NET.code=null;render();return}const r=base(m);
  // телевизор не становится игроком этой комнаты и при обычном открытии сайта в неё не входит
  if(UI.tv){LS.del('tk.net');LS.del('tk.snap')}return r}}
 // конец экспедиции: итоги пишут телефоны, экран просто возвращается к ожиданию
 {const base=handleFin;handleFin=function(...a){if(!UI.tv)return base(...a);UI.finSeen=G&&G.seed;UI.scr='tv';render()}}
 // кнопки игры на экране не работают (их нажимают на телефонах); свои кнопки экрана — data-tv
 document.addEventListener('click',ev=>{const t=ev.target.closest('[data-tv]');ev.stopPropagation();ev.preventDefault();if(!t)return;
  const a=t.dataset.tv;if(a==='go'){const i=$('#tvcode');tvGo(i&&i.value)}else if(a==='other'){UI.tvErr=null;NET.code=null;NET.room=null;G=null;LS.del('tk.tvcode');if(NET.ws)try{NET.ws.close()}catch(e){}render()}},true);
 document.addEventListener('keydown',ev=>{if(ev.target&&ev.target.id==='tvcode'){if(ev.key==='Enter'){ev.preventDefault();tvGo(ev.target.value)}return}
  if(ev.target&&ev.target.closest&&ev.target.closest('[data-tv]'))return;ev.stopPropagation()},true);
 document.addEventListener('input',ev=>{if(ev.target&&ev.target.id==='tvcode'){UI.tvDraft=tvCode(ev.target.value);if(UI.tvDraft.length===4)tvGo(UI.tvDraft)}},true);
 const q=(location.search.match(/(\d{4})/)||[])[1]||LS.get('tk.tvcode',null);
 if(q&&NET_OK)setTimeout(()=>tvGo(q),0);else setTimeout(render,0)}

// на телефоне в комнате — как вывести игру на телевизор
function tvHelpHTML(code){return`<details class="tvhelp"><summary>📺 Вывести на телевизор</summary>
 <p>Откройте в браузере телевизора адрес <b>${esc(location.host)}/tv</b> и введите код комнаты <b>${esc(code)}</b>. На телевизоре будет общий стол: карта, сцены и бои в 3D. Играете вы на телефонах, как обычно.</p>
 <p class="small mut">На телевизорах с Google TV (например, TCL) браузер ставится из Google Play — подойдёт любой, например TV Bro. Можно и просто транслировать экран телефона: Chrome → ⋮ → «Трансляция».</p></details>`}
{const base=renderRoom;renderRoom=function(){base();if(UI.tv)return;const R=NET.room&&NET.room.code===NET.code?NET.room:null;if(!R)return;const c=$('#app .home .code');if(c)c.insertAdjacentHTML('afterend',tvHelpHTML(R.code))}}
