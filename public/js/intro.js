// Туманный Компас — заставка «Что за туман»: семь сцен по ~11 секунд о мире игры.
// Видео сцен делает Gemini Omni (scripts/gen-video.js) → /video/intro-<n>.mp4, они идут без звука. Если ролика нет, вместо него медленно плывёт картинка.
// Голос старика-рассказчика озвучен заранее (scripts/gen-intro-voice.js) → /voice/intro-<n>.mp3: заставка не ждёт нейросеть и не тратит её.
// Сцена сменяется, как только рассказчик договорил фразу. Под голосом тихо играет музыка долины (если музыка включена).
const INTRO=[
 {img:'cover',t:'Тысяча девятьсот семьдесят восьмой год. За стеной вечного тумана нашли землю, которой нет ни на одной карте.'},
 {img:'tile-gate',t:'Туман расступается неохотно. За ним руины тех, кто жил здесь задолго до людей, и знаки, которые никто не может прочесть.'},
 {img:'dil-9',say:'Консорциум Северный Свет платит щедро. Ему нужно одно: чтобы экспедиция дошла до Врат Спящего Колосса.',t:'Консорциум «Северный Свет» платит щедро. Ему нужно одно: чтобы экспедиция дошла до Врат Спящего Колосса.'},
 {img:'pl-seer-0',t:'Первая экспедиция дошла туда в тысяча девятьсот тридцать первом. От неё остался дневник. В нём сказано: Колосс не заперт. Он стоит на часах.'},
 {img:'dil-11',t:'В тумане ходят Безликие, те, кто ушёл без света. Они не нападают первыми. Они караулят.'},
 {img:'arch-keeper',imgs:['arch-blade','arch-ranger','arch-seer','arch-bard','arch-keeper'],t:'Проводник, Пилот, Учёный, Репортёр и Хранитель. Отряд идёт вместе и решает вместе.'},
 {img:'tile-gate',t:'Разбудить Колосса, убаюкать его или вернуться домой. Ваш выбор решит, каким станет туман.'}];
const INTRO_SEC=11;
const IN={el:null,i:-1,tok:0,timer:null,a:null};
// звук в телефоне разрешён только по касанию: один плеер «будим» в момент касания и дальше лишь меняем в нём запись
function introUnlock(){const a=IN.a||(IN.a=new Audio());a.preload='auto';if(a.paused){a.src=SILENT;a.play().catch(()=>{})}if(typeof musCtx==='function')musCtx()}
function introOpen(tap){if(IN.el)return;UI.intro=1;if(typeof ttsStop==='function')ttsStop();
 const el=document.createElement('div');el.className='intro';el.setAttribute('role','dialog');el.setAttribute('aria-label','Заставка: мир Туманного Компаса');
 el.innerHTML=`<div class="inst"></div><div class="incap" aria-live="polite"></div><div class="indots">${INTRO.map(()=>'<i></i>').join('')}</div><button class="btn ghost inskip" data-x="skip">Пропустить</button>`;
 el.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;if(x==='play'||x==='again')introUnlock();if(x==='skip'||x==='close')introClose();if(x==='play')introGo(0);if(x==='next')introGo(IN.i+1);if(x==='again')introGo(0)});
 document.body.appendChild(el);IN.el=el;LS.set('tk.introv',1);if(typeof musSync==='function')musSync();
 // у второго игрока экспедиция начинается без его касания, а звук браузер разрешает только по касанию
 if(tap){el.querySelector('.inst').innerHTML=`<div class="inend"><h1>Экспедиция начинается</h1><p>Хозяин комнаты начал экспедицию.</p><div class="row"><button class="btn pri" data-x="play">Смотреть заставку</button><button class="btn" data-x="skip">Сразу в путь</button></div></div>`;el.querySelector('.inskip').hidden=true;return}
 introUnlock();introGo(0)}
function introClose(){IN.tok++;clearTimeout(IN.timer);if(IN.a){IN.a.onended=IN.a.onerror=null;IN.a.pause()}if(typeof ttsStop==='function')ttsStop();if(IN.el){IN.el.classList.add('out');const e=IN.el;setTimeout(()=>e.remove(),400)}IN.el=null;IN.i=-1;UI.intro=0;render()}
function introNext(tok,ms){if(tok!==IN.tok)return;clearTimeout(IN.timer);IN.timer=setTimeout(()=>{if(tok===IN.tok)introGo(IN.i+1)},ms==null?600:ms)}
function introGo(i){const tok=++IN.tok;clearTimeout(IN.timer);if(typeof ttsStop==='function')ttsStop();const el=IN.el;if(!el)return;if(IN.a){IN.a.onended=IN.a.onerror=null;IN.a.pause()}el.querySelector('.inskip').hidden=false;el.querySelector('.inst>.inend')?.remove();
 if(i>=INTRO.length){IN.i=i;el.querySelector('.incap').innerHTML='';el.querySelector('.inst').insertAdjacentHTML('beforeend',`<div class="inend"><h1>Туманный Компас</h1><p>Экспедиция ждёт. Соберите отряд.</p><div class="row"><button class="btn pri" data-x="close">В путь</button><button class="btn" data-x="again">Ещё раз</button></div></div>`);
  el.querySelector('.inskip').hidden=true;el.querySelectorAll('.indots i').forEach(d=>d.className='on');return}
 IN.i=i;const S=INTRO[i],st=el.querySelector('.inst');
 el.querySelectorAll('.indots i').forEach((d,k)=>d.className=k<i?'on':k===i?'cur':'');
 // кадр: видео, а если его нет — картинка с медленным наездом
 const layer=document.createElement('div');layer.className='inl';
 const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.setAttribute('muted','');v.src='/video/intro-'+(i+1)+'.mp4';v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.className='inv';
 const imgs=S.imgs||[S.img];layer.innerHTML=`<div class="inimg ${imgs.length>1?'many':''}">${imgs.map((n,k)=>`<img src="${AP}${n}.webp" alt="" style="--k:${k}">`).join('')}</div>`;
 layer.appendChild(v);st.appendChild(layer);setTimeout(()=>layer.classList.add('on'),30);
 [...st.children].slice(0,-1).forEach(o=>{o.classList.remove('on');setTimeout(()=>o.remove(),900)});
 let still=false;const fallback=()=>{if(still||tok!==IN.tok)return;still=true;v.remove();layer.classList.add('still')};
 v.onerror=fallback;v.play().then(()=>layer.classList.add('vid')).catch(fallback);
 // субтитры и голос
 const cap=el.querySelector('.incap');cap.textContent=S.t;cap.classList.remove('show');void cap.offsetWidth;cap.classList.add('show');
 // без голоса (файл не загрузился, звук не разрешён) сцена держится столько, сколько нужно, чтобы прочитать субтитр
 const quiet=()=>introNext(tok,Math.max(5000,S.t.length*65));
 const a=IN.a;if(!a){quiet();return}
 let ok=false;a.onended=()=>{ok=true;introNext(tok)};a.onerror=()=>{if(!ok)quiet()};
 a.src='/voice/intro-'+(i+1)+'.mp3';a.play().catch(quiet);
 // страховка: если запись зависла и не закончилась, сцена всё равно сменится
 IN.timer=setTimeout(()=>{if(tok===IN.tok&&!ok)introNext(tok,0)},INTRO_SEC*1000+15000)}
// первый вход: приглашение посмотреть заставку (звук можно включить только по касанию)
function introOffer(){if(LS.get('tk.introv',0)||UI.scr!=='home')return'';return`<div class="inoff"><img src="${AP}cover.webp" alt=""><div><b>Что за туман?</b><span class="small">Полторы минуты о мире игры: стена тумана, Консорциум, Безликие и Спящий Колосс.</span></div><div class="row"><button class="btn pri" data-a="intro">Смотреть</button><button class="btn ghost" data-a="introno">Не сейчас</button></div></div>`}
