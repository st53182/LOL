// Туманный Компас — заставка «Что за туман»: семь сцен о мире игры.
// Видео сцен делает Gemini Omni (scripts/gen-video.js) → /video/intro-<n>.mp4, они идут без звука. Если ролика нет, вместо него медленно плывёт картинка.
// Голос — один непрерывный дубль старика-рассказчика (scripts/gen-intro-voice.js) → /voice/intro.mp3, а в /voice/intro.json —
// секунды, с которых начинается каждая сцена. Картинки меняются по голосу; под голосом тихо играет музыка долины (если включена).
const INTRO=[
 {img:'cover',t:'Тысяча девятьсот семьдесят восьмой год. За стеной вечного тумана нашли землю, которой нет ни на одной карте.'},
 {img:'tile-gate',t:'Туман расступается неохотно. За ним руины тех, кто жил здесь задолго до людей, и знаки, которые никто не может прочесть.'},
 {img:'dil-9',say:'Консорциум Северный Свет платит щедро. Ему нужно одно: чтобы экспедиция дошла до Врат Спящего Колосса.',t:'Консорциум «Северный Свет» платит щедро. Ему нужно одно: чтобы экспедиция дошла до Врат Спящего Колосса.'},
 {img:'pl-seer-0',t:'Первая экспедиция дошла туда в тысяча девятьсот тридцать первом. От неё остался дневник. В нём сказано: Колосс не заперт. Он стоит на часах.'},
 {img:'dil-11',t:'В тумане ходят Безликие, те, кто ушёл без света. Они не нападают первыми. Они караулят.'},
 {img:'arch-keeper',imgs:['arch-blade','arch-ranger','arch-seer','arch-bard','arch-keeper'],t:'Проводник, Пилот, Учёный, Репортёр и Хранитель. Отряд идёт вместе и решает вместе.'},
 {img:'tile-gate',t:'Разбудить Колосса, убаюкать его или вернуться домой. Ваш выбор решит, каким станет туман.'}];
const INTRO_SEC=11;
const IN={el:null,i:-1,tok:0,timer:null,a:null,cue:null};
const introCue=()=>IN.cue||(IN.cue=fetch('/voice/intro.json').then(r=>r.ok?r.json():null).catch(()=>null));
// звук в телефоне разрешён только по касанию: один плеер «будим» в момент касания и дальше лишь меняем в нём запись
function introUnlock(){const a=IN.a||(IN.a=new Audio());a.preload='auto';if(a.paused){a.src=SILENT;a.play().catch(()=>{})}if(typeof musCtx==='function')musCtx()}
function introOpen(tap){if(IN.el)return;UI.intro=1;if(typeof ttsStop==='function')ttsStop();introCue();
 const el=document.createElement('div');el.className='intro';el.setAttribute('role','dialog');el.setAttribute('aria-label','Заставка: мир Туманного Компаса');
 el.innerHTML=`<div class="inst"></div><div class="incap" aria-live="polite"></div><div class="indots">${INTRO.map(()=>'<i></i>').join('')}</div><button class="btn ghost inskip" data-x="skip">Пропустить</button>`;
 el.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;if(x==='play'||x==='again')introUnlock();if(x==='skip'||x==='close')introClose();if(x==='play'||x==='again')introGo(0)});
 document.body.appendChild(el);IN.el=el;LS.set('tk.introv',1);if(typeof musSync==='function')musSync();
 // у второго игрока экспедиция начинается без его касания, а звук браузер разрешает только по касанию
 if(tap){el.querySelector('.inst').innerHTML=`<div class="inend"><h1>Экспедиция начинается</h1><p>Хозяин комнаты начал экспедицию.</p><div class="row"><button class="btn pri" data-x="play">Смотреть заставку</button><button class="btn" data-x="skip">Сразу в путь</button></div></div>`;el.querySelector('.inskip').hidden=true;return}
 introUnlock();introGo(0)}
function introStopVoice(){const a=IN.a;if(a){a.onended=a.onerror=a.ontimeupdate=null;a.pause()}}
function introClose(){IN.tok++;clearTimeout(IN.timer);introStopVoice();if(typeof ttsStop==='function')ttsStop();if(IN.el){IN.el.classList.add('out');const e=IN.el;setTimeout(()=>e.remove(),400)}IN.el=null;IN.i=-1;UI.intro=0;render()}
// запуск с начала: один дубль голоса ведёт сцены; без голоса сцены идут по времени чтения субтитров
async function introGo(i){const tok=++IN.tok;clearTimeout(IN.timer);introStopVoice();if(typeof ttsStop==='function')ttsStop();if(!IN.el)return;
 introShow(i);const a=IN.a,quiet=()=>{if(tok!==IN.tok)return;introStopVoice();introSteps(tok)};
 if(!a){quiet();return}
 // пока грузится разметка, «будим» плеер записью сразу — касание ещё действует
 a.src='/voice/intro.mp3';const p=a.play();const C=await introCue();if(tok!==IN.tok)return;
 if(!C||!Array.isArray(C.cues)){quiet();return}
 // сцена сменяется в паузе между абзацами, чуть раньше, чем рассказчик начнёт новую мысль
 const at=C.cues.map((c,k)=>k&&C.ends?Math.max(c-0.5,(C.ends[k-1]+c)/2):c);let last=0,lastT=-1;
 a.ontimeupdate=()=>{if(tok!==IN.tok)return;const t=a.currentTime;let k=0;while(k+1<at.length&&t>=at[k+1])k++;if(k>IN.i&&k<INTRO.length)introShow(k);if(t!==lastT){lastT=t;last=Date.now()}};
 a.onended=()=>{if(tok!==IN.tok)return;IN.timer=setTimeout(()=>{if(tok===IN.tok)introShow(INTRO.length)},1200)};
 a.onerror=quiet;Promise.resolve(p).catch(quiet);last=Date.now();
 // страховка: если запись встала (сеть), сцены доходят до конца сами
 const watch=()=>{if(tok!==IN.tok||IN.i>=INTRO.length)return;if(!a.paused&&Date.now()-last>8000){quiet();return}setTimeout(watch,1000)};setTimeout(watch,1000)}
function introSteps(tok){if(tok!==IN.tok||IN.i>=INTRO.length)return;const S=INTRO[IN.i];IN.timer=setTimeout(()=>{if(tok!==IN.tok)return;introShow(IN.i+1);introSteps(tok)},Math.max(5000,S.t.length*65))}
// показать сцену i (картинка или видео и субтитр); i = INTRO.length — финальная карточка
function introShow(i){const el=IN.el;if(!el)return;el.querySelector('.inskip').hidden=false;el.querySelector('.inst>.inend')?.remove();
 if(i>=INTRO.length){IN.i=INTRO.length;el.querySelector('.incap').innerHTML='';el.querySelector('.inst').insertAdjacentHTML('beforeend',`<div class="inend"><h1>Туманный Компас</h1><p>Экспедиция ждёт. Соберите отряд.</p><div class="row"><button class="btn pri" data-x="close">В путь</button><button class="btn" data-x="again">Ещё раз</button></div></div>`);
  el.querySelector('.inskip').hidden=true;el.querySelectorAll('.indots i').forEach(d=>d.className='on');return}
 IN.i=i;const S=INTRO[i],st=el.querySelector('.inst');
 el.querySelectorAll('.indots i').forEach((d,k)=>d.className=k<i?'on':k===i?'cur':'');
 // кадр: видео, а если его нет — картинка с медленным наездом
 const layer=document.createElement('div');layer.className='inl';
 const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.setAttribute('muted','');v.src='/video/intro-'+(i+1)+'.mp4';v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.className='inv';
 const imgs=S.imgs||[S.img];layer.innerHTML=`<div class="inimg ${imgs.length>1?'many':''}">${imgs.map((n,k)=>`<img src="${AP}${n}.webp" alt="" style="--k:${k}">`).join('')}</div>`;
 layer.appendChild(v);st.appendChild(layer);setTimeout(()=>layer.classList.add('on'),30);
 [...st.children].slice(0,-1).forEach(o=>{o.classList.remove('on');setTimeout(()=>o.remove(),900)});
 let still=false;const fallback=()=>{if(still)return;still=true;v.remove();layer.classList.add('still')};
 v.onerror=fallback;v.play().then(()=>layer.classList.add('vid')).catch(fallback);
 const cap=el.querySelector('.incap');cap.textContent=S.t;cap.classList.remove('show');void cap.offsetWidth;cap.classList.add('show')}
// первый вход: приглашение посмотреть заставку (звук можно включить только по касанию)
function introOffer(){if(LS.get('tk.introv',0)||UI.scr!=='home')return'';return`<div class="inoff"><img src="${AP}cover.webp" alt=""><div><b>Что за туман?</b><span class="small">Полторы минуты о мире игры: стена тумана, Консорциум, Безликие и Спящий Колосс.</span></div><div class="row"><button class="btn pri" data-a="intro">Смотреть</button><button class="btn ghost" data-a="introno">Не сейчас</button></div></div>`}
