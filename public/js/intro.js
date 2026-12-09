// Туманный Компас — заставка «Что за туман»: семь сцен по ~11 секунд о мире игры.
// Видео сцен делает Gemini Omni (scripts/gen-video.js) → /video/intro-<n>.mp4. Если ролика нет, вместо него медленно плывёт картинка из игры.
// Голос рассказчика — нейросетевой (если включён на сервере), субтитры есть всегда. Сцена сменяется, когда кончились и видео, и голос.
const INTRO=[
 {img:'cover',t:'Тысяча девятьсот семьдесят восьмой год. За стеной вечного тумана нашли землю, которой нет ни на одной карте.'},
 {img:'tile-gate',t:'Туман расступается неохотно. За ним руины тех, кто жил здесь задолго до людей, и знаки, которые никто не может прочесть.'},
 {img:'dil-9',say:'Консорциум Северный Свет платит щедро. Ему нужно одно: чтобы экспедиция дошла до Врат Спящего Колосса.',t:'Консорциум «Северный Свет» платит щедро. Ему нужно одно: чтобы экспедиция дошла до Врат Спящего Колосса.'},
 {img:'pl-seer-0',t:'Первая экспедиция дошла туда в тысяча девятьсот тридцать первом. От неё остался дневник. В нём сказано: Колосс не заперт. Он стоит на часах.'},
 {img:'dil-11',t:'В тумане ходят Безликие, те, кто ушёл без света. Они не нападают первыми. Они караулят.'},
 {img:'arch-keeper',imgs:['arch-blade','arch-ranger','arch-seer','arch-bard','arch-keeper'],t:'Проводник, Пилот, Учёный, Репортёр и Хранитель. Отряд идёт вместе и решает вместе.'},
 {img:'tile-gate',t:'Разбудить Колосса, убаюкать его или вернуться домой. Ваш выбор решит, каким станет туман.'}];
const INTRO_SEC=11;
const IN={el:null,i:-1,tok:0,vDone:false,sDone:false,timer:null};
function introOpen(tap){if(IN.el)return;UI.intro=1;if(typeof ttsStop==='function')ttsStop();
 const el=document.createElement('div');el.className='intro';el.setAttribute('role','dialog');el.setAttribute('aria-label','Заставка: мир Туманного Компаса');
 el.innerHTML=`<div class="inst"></div><div class="incap" aria-live="polite"></div><div class="indots">${INTRO.map(()=>'<i></i>').join('')}</div><button class="btn ghost inskip" data-x="skip">Пропустить</button>`;
 el.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;if(x==='skip'||x==='close')introClose();if(x==='play')introGo(0);if(x==='next')introGo(IN.i+1);if(x==='again')introGo(0)});
 document.body.appendChild(el);IN.el=el;LS.set('tk.introv',1);
 // у второго игрока экспедиция начинается без его касания, а звук браузер разрешает только по касанию
 if(tap){el.querySelector('.inst').innerHTML=`<div class="inend"><h1>Экспедиция начинается</h1><p>Хозяин комнаты начал экспедицию.</p><div class="row"><button class="btn pri" data-x="play">Смотреть заставку</button><button class="btn" data-x="skip">Сразу в путь</button></div></div>`;el.querySelector('.inskip').hidden=true;return}
 introGo(0)}
function introClose(){IN.tok++;clearTimeout(IN.timer);if(typeof ttsStop==='function')ttsStop();if(IN.el){IN.el.classList.add('out');const e=IN.el;setTimeout(()=>e.remove(),400)}IN.el=null;IN.i=-1;UI.intro=0;render()}
function introNext(tok){if(tok!==IN.tok||!IN.vDone||!IN.sDone)return;clearTimeout(IN.timer);IN.timer=setTimeout(()=>{if(tok===IN.tok)introGo(IN.i+1)},700)}
function introGo(i){const tok=++IN.tok;clearTimeout(IN.timer);if(typeof ttsStop==='function')ttsStop();const el=IN.el;if(!el)return;el.querySelector('.inskip').hidden=false;el.querySelector('.inst>.inend')?.remove();
 if(i>=INTRO.length){IN.i=i;el.querySelector('.incap').innerHTML='';el.querySelector('.inst').insertAdjacentHTML('beforeend',`<div class="inend"><h1>Туманный Компас</h1><p>Экспедиция ждёт. Соберите отряд.</p><div class="row"><button class="btn pri" data-x="close">В путь</button><button class="btn" data-x="again">Ещё раз</button></div></div>`);
  el.querySelector('.inskip').hidden=true;el.querySelectorAll('.indots i').forEach(d=>d.className='on');return}
 IN.i=i;IN.vDone=false;IN.sDone=false;const S=INTRO[i],st=el.querySelector('.inst');
 el.querySelectorAll('.indots i').forEach((d,k)=>d.className=k<i?'on':k===i?'cur':'');
 // кадр: видео, а если его нет — картинка с медленным наездом
 const layer=document.createElement('div');layer.className='inl';
 const v=document.createElement('video');v.src='/video/intro-'+(i+1)+'.mp4';v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.className='inv';
 const imgs=S.imgs||[S.img];layer.innerHTML=`<div class="inimg ${imgs.length>1?'many':''}">${imgs.map((n,k)=>`<img src="${AP}${n}.webp" alt="" style="--k:${k}">`).join('')}</div>`;
 layer.appendChild(v);st.appendChild(layer);setTimeout(()=>layer.classList.add('on'),30);
 [...st.children].slice(0,-1).forEach(o=>{o.classList.remove('on');setTimeout(()=>o.remove(),900)});
 let still=false;const fallback=()=>{if(still||tok!==IN.tok)return;still=true;v.remove();layer.classList.add('still');IN.timer=setTimeout(()=>{IN.vDone=true;introNext(tok)},INTRO_SEC*1000)};
 v.onerror=fallback;v.onended=()=>{IN.vDone=true;introNext(tok)};
 v.play().then(()=>layer.classList.add('vid')).catch(()=>{v.muted=true;v.play().then(()=>layer.classList.add('vid')).catch(fallback)});
 // субтитры и голос
 const cap=el.querySelector('.incap');cap.textContent=S.t;cap.classList.remove('show');void cap.offsetWidth;cap.classList.add('show');
 if(NET.tts&&typeof neural==='function'){const t0=Date.now();neural(S.say||S.t,'old');const w=setInterval(()=>{if(tok!==IN.tok){clearInterval(w);return}if(!VO.on&&Date.now()-t0>800){clearInterval(w);IN.sDone=true;introNext(tok)}},250)}
 else setTimeout(()=>{if(tok===IN.tok){IN.sDone=true;introNext(tok)}},Math.max(4000,S.t.length*70))}
// музыка молчит, пока идёт заставка
{const base=musSync;musSync=function(){if(UI.intro){MUS.a.forEach(a=>{if(a&&!a.paused)a.pause()});MUS.cur=null;return}base()}}
// первый вход: приглашение посмотреть заставку (звук можно включить только по касанию)
function introOffer(){if(LS.get('tk.introv',0)||UI.scr!=='home')return'';return`<div class="inoff"><img src="${AP}cover.webp" alt=""><div><b>Что за туман?</b><span class="small">Полторы минуты о мире игры: стена тумана, Консорциум, Безликие и Спящий Колосс.</span></div><div class="row"><button class="btn pri" data-a="intro">Смотреть</button><button class="btn ghost" data-a="introno">Не сейчас</button></div></div>`}
