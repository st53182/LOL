// Туманный Компас — вход в игру по шагам: заставка → вход (аккаунт или без регистрации) → главный экран.
// Заставка встречает при каждом открытии сайта (кроме ссылки в комнату и уже открытой комнаты); касание заодно разрешает звук.
// Шаг входа показывается, пока игрок не вошёл и не выбрал «без регистрации».
{const q=new URLSearchParams(location.search).get('room'),saved=NET_OK?LS.get('tk.net',null):null;
 if(!q&&!(saved&&saved.code)){UI.after=UI.scr;UI.scr='splash'}}
function splashGo(){if(typeof musCtx==='function')musCtx();
 if(UI.after==='game'&&G){UI.scr='game';return}
 UI.scr=NET_OK&&!acctOn()&&!LS.get('tk.guest',0)?'welcome':'home'}
function renderSplash(){
 $('#app').innerHTML=`<div class="splash" data-a="splash" role="button" tabindex="0" aria-label="Войти в игру">
  <video class="spv" src="/video/intro-2.mp4" poster="${AP}cover.webp" autoplay muted loop playsinline></video>
  <div class="spfog f1"></div><div class="spfog f2"></div>
  <div class="spin2">${ROSE}</div>
  <div class="spt"><div class="spy">1978 · за стеной тумана</div><h1>Туманный Компас</h1><p>Кооперативная экспедиция для 1–4 игроков: туман, руины и то, что спит у Врат.</p>
   <span class="btn pri spgo">Войти в туман</span><div class="small sph">коснитесь экрана</div></div></div>`;
 const v=document.querySelector('.spv');if(v){v.muted=true;v.play().catch(()=>{})}}
function renderWelcome(){if(acctOn()){UI.scr='home';renderHome();return}
 const pend=(LS.get('tk.pending',[])||[]).length,f=UI.wf||'';
 $('#app').innerHTML=`<div class="welcome">${aimg('cover','wcov','',1)}
  <div class="wcard"><div class="tag">Шаг 2 из 2</div><h2>Как будете играть?</h2>
  <p class="small mut">С аккаунтом ваши герои, опыт, вещи и журнал хранятся на сервере — можно продолжить с любого телефона и звать друзей в комнату.</p>
  ${f?`<div class="aform"><input id="alogin" type="text" autocomplete="username" maxlength="24" placeholder="Логин" aria-label="Логин"><input id="apass" type="password" autocomplete="${f==='reg'?'new-password':'current-password'}" maxlength="100" placeholder="Пароль, от 6 символов" aria-label="Пароль"></div>
   ${UI.aerr?`<p class="small aerr" role="alert">${esc(UI.aerr)}</p>`:''}
   <button class="btn pri wgo" data-a="${f==='reg'?'areg':'alog'}">${f==='reg'?'Создать аккаунт':'Войти'}</button>
   <button class="btn ghost wgo" data-a="wform" data-v="${f==='reg'?'log':'reg'}">${f==='reg'?'Уже есть аккаунт — войти':'Нет аккаунта — создать'}</button>`
  :`<button class="btn pri wgo" data-a="wform" data-v="log">Войти</button><button class="btn wgo" data-a="wform" data-v="reg">Создать аккаунт</button>`}
  ${pend?`<p class="small">На этом телефоне есть ваши герои (${pend}). Войдите — и они перейдут в аккаунт.</p>`:''}
  <div class="wor"><span>или</span></div>
  <button class="btn ghost wgo" data-a="guest">Играть без регистрации</button>
  <p class="small mut">Без аккаунта доступны базовые герои, а прогресс хранится только на этом телефоне. Войти можно позже — последняя экспедиция перейдёт в аккаунт.</p></div></div>`;
 if(f)setTimeout(()=>{const i=document.getElementById('alogin');if(i&&!i.value)i.focus()},50)}
{const base=renderCore;renderCore=function(){if(UI.scr==='splash'){renderSplash();return}if(UI.scr==='welcome'){renderWelcome();return}base()}}
