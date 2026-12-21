// Туманный Компас — Экраны: главный, комната.
/* ---------- экраны ---------- */
const AP='art/world/';
const aimg=(id,cls,alt,eager)=>`<img class="${cls}${id.includes('~')?' af af-'+IT[id.slice(5)].af:''}" src="${AP}${id.split('~')[0]}.webp" alt="${esc(alt||'')}"${eager?'':' loading="lazy"'} decoding="async">`;
// вариант тайла: у соседей по горизонтали и вертикали всегда разные картинки; лагерь и Врата — только в долине
const tileArt=(c,i)=>{const val=(G.cur||'valley')==='valley';if(val&&c.t==='start')return'tile-start';if(val&&c.t==='camp')return'tile-camp';if(c.t==='gate')return'tile-gate';
 const[x,y]=xy(i);return`tile-${c.tr>8?[2,4,5,6][c.tr-9]||2:c.tr}-${(x+2*y+((G.seed>>>0)%3))%3}`};
function encArt(i){const c=G.cells[i];if(c.mid)return'dil-11';if(c.urg!=null)return'urg-'+c.urg;if(c.duo)return'duo';if(c.dil!=null)return'dil-'+c.dil;if(c.gq&&GQT[c.gq.a])return GQT[c.gq.a][c.gq.r];if(c.sq!=null&&SQ[c.sq])return SQ[c.sq][c.sr];switch(c.t){case'airship':return'veh-airship';case'sub':return'veh-sub';case'totem':return'totem-'+c.tk;case'trade':return'trade-0';case'obs':return'obs-0';case'beacon':return'beacon-0';case'secret':return'sec-'+(c.sl||'desert');case'dialog':return'dlg-'+c.k;case'riddle':return'ask-'+(c.k%4);case'dig':return'dig-'+c.k;case'art':return'art-'+c.k;case'danger':return'dng-'+c.k;case'event':return'evt-'+c.k;
 case'qg':return'q'+G.quests[c.q].tpl+'-g';case'qs':return'q'+G.quests[c.q].tpl+'-s'+c.s;default:return tileArt(c,i)}}
const tok=(h,cls='')=>`<div class="tok ${cls}" style="--hc:${col(h.color)}">${esc((h.name||'?')[0])}${ARCH[h.arch]?pimg(h):''}</div>`;
const pimg=h=>`<img class="pimg" src="${esc(portraitSrc(h))}" data-fb="${AP}arch-${h.arch}.webp" alt="" loading="lazy" decoding="async">`;
const heroesWord=n=>n===1?'герой':n<5?'героя':'героев';
const ROSE=(()=>{let s='<svg class="rose" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94" fill="#13222a" stroke="#2f4d59" stroke-width="2"/><circle cx="100" cy="100" r="76" fill="none" stroke="#2f4d59" stroke-width="2" stroke-dasharray="2 7"/>';
 for(let k=0;k<8;k++){const L=k%2?52:84,w=k%2?8:13,a=k*45;s+=`<g transform="rotate(${a} 100 100)"><path d="M100 ${100-L}L${100+w} 100H100Z" fill="${k===0?'#ff6b4a':k%2?'#4f6d78':'#d9e2dc'}"/><path d="M100 ${100-L}L${100-w} 100H100Z" fill="${k===0?'#b8432c':k%2?'#33505a':'#93a6a0'}"/></g>`}
 return s+'<circle cx="100" cy="100" r="11" fill="#f2c14e" stroke="#13222a" stroke-width="3"/><ellipse cx="62" cy="150" rx="58" ry="14" fill="#cfe3e0" opacity=".1"/><ellipse cx="146" cy="52" rx="46" ry="11" fill="#cfe3e0" opacity=".08"/></svg>'})();

// вкладки главного экрана; тот же список проверяет нажатие (A.htab)
const HTABS=['solo','net','maze','sortie','spar'];
function renderHome(){
 const LG=localGame(),me=myHero();UI.sel=UI.sel.filter(id=>!(roster.find(x=>x.id===id)||{}).watch);
 const TABS=HTABS,tab=TABS.includes(UI.htab)?UI.htab:(UI.htab=LS.get('tk.htab','solo'),TABS.includes(UI.htab)?UI.htab:(UI.htab='solo'));
 // в вылазку идёт один герой: отмечен может быть только один
 const one=tab==='sortie'||(tab==='spar'&&!(typeof b2On==='function'&&b2On()));
 if(one&&UI.sel.length>1)UI.sel=UI.sel.slice(0,1);
 const cards=roster.map(h=>{const on=UI.sel.includes(h.id);return`<div class="hc ${on?'sel':''}" style="--hc:${col(h.color)}">
  ${tok(h)}<button class="hbtn" data-a="hero" data-id="${h.id}">
  <div class="nm">${esc(h.name)}${h.pts?'<span class="badge">+'+h.pts+(h.pts===1?' очко':h.pts<5?' очка':' очков')+'</span>':''}${talPts(h)?'<span class="badge">талант</span>':''}</div>
  <div class="small mut">${ARCH[h.arch].n} · уровень ${h.lvl} · ${h.gold} золота · вещей: ${h.inv.length+eqList(h).length}${h.sample?' · пример':''}${h.scars?' · шрамов тумана: '+h.scars:''}</div>${h.watch?'<div class="small" style="color:var(--gold)">Стоит на часах у Врат. Легенда, а не участник экспедиций.</div>':''}</button>
  ${tab==='net'?'':`<button class="chkb" data-a="${one?'sel1':'sel'}" data-id="${h.id}" aria-label="${tab==='spar'?'Взять в пробный бой':tab==='sortie'?'Отправить на вылазку':'Взять в экспедицию на одном телефоне'}" ${LG?'disabled':''}><span class="chk">${on?'✓':''}</span></button>`}</div>`}).join('');
 const roster0=`<div class="roster">${cards||'<p class="mut">Пока нет ни одного героя.</p>'}</div>
  <button class="btn ghost" data-a="create" ${roster.length>=12?'disabled':''} style="margin-top:8px">${typeof acctOn==='function'&&!acctOn()?'+ Создать героя · нужен аккаунт':'+ Создать героя'}</button>`;
 const T=[['solo','На одном телефоне'],['net','По сети · до 4'],['maze','Лабиринт'],['sortie','Вылазка · 10 минут'],['spar','Пробный бой']];
 const body=tab==='solo'?`<p class="small mut">Отметьте 1–4 героев и передавайте телефон по кругу. ${LG?'<b>Сначала закончите или продолжите текущую экспедицию.</b>':'Выбрано '+UI.sel.length+' из 4.'}</p>${roster0}
   <details class="hopt"><summary>Длина, сложность и дары · ${esc(LENS[UI.len]?LENS[UI.len].n||'':'')}${DIFFS[UI.diff]?' · '+esc(DIFFS[UI.diff].n):''}</summary>${lenPick()}${diffPick()}${startPick()}</details>
   <button class="btn pri hgo" data-a="start" ${LG||!UI.sel.length?'disabled':''}>${UI.sel.length?'Начать экспедицию · '+UI.sel.length+' '+heroesWord(UI.sel.length):'Отметьте героев'}</button>`
  :tab==='net'?(NET_OK?togetherHTML().replace(/<section class="tog"><h2>Играть вместе<\/h2>/,'<section class="tog in">'):'<p class="small mut">Игра по сети работает на сайте игры. Здесь можно играть вместе на одном телефоне.</p>')+`<p class="small mut">${me?'Вы пойдёте героем <b>'+esc(me.name)+'</b> — сменить можно в комнате.':'Сначала создайте героя.'}</p>`
  :tab==='maze'?dunTabHTML(roster0,LG)
  :tab==='spar'&&typeof sparHTML==='function'?sparHTML(roster0,LG)
  :`<p class="small mut">Один герой, три места поблизости и пять дней. Хватит на перерыв: опыт и находки сохраняются, как после экспедиции.</p>${roster0}
   <button class="btn pri hgo" data-a="sortie" ${LG||!UI.sel.length?'disabled':''}>${UI.sel.length?'На вылазку · '+esc((roster.find(h=>h.id===UI.sel[0])||{}).name||''):'Отметьте героя'}</button>`;
 const tile=(a,ic,t,sub,extra)=>`<button class="htile" data-a="${a}"${extra||''}><svg aria-hidden="true"><use href="#${ic}"/></svg><b>${t}</b><span class="small mut">${sub}</span></button>`;
 const mailN=typeof mailNew==='function'?mailNew().length:0,mailAll=PROF.mail?PROF.mail.filter(m=>m.at<=Date.now()).length:0;
 $('#app').innerHTML=`<div class="home">${aimg('cover','cover','Экспедиция подъезжает к стене тумана',1)}<header class="mast"><div><h1>Туманный Компас</h1>
 <p>1978 год. За стеной вечного тумана — земля, которой нет на картах. Соберите отряд, дойдите до Врат Спящего Колосса и узнайте, что прячет туман.</p></div>${ROSE}</header>
 ${LG?`<div class="cont hcont"><div><b>Экспедиция продолжается</b><div class="small mut">День ${LG.day} (ориентир ${LG.maxDay||28}) · печатей ${LG.seals} из ${LENS[lenOf(LG)].seals} · ${LG.heroes.map(h=>esc(h.name)).join(', ')}</div></div><button class="btn pri" data-a="cont">Продолжить</button></div>`:''}
 ${NET.code?`<div class="cont hcont"><div><b>Вы в комнате ${esc(NET.code)}</b><div class="small mut">${NET.room&&NET.room.G&&!NET.room.G.fin?'Экспедиция идёт, день '+NET.room.G.day:'Ждём начала экспедиции'}</div></div><button class="btn pri" data-a="openroom">Открыть комнату</button></div>`:''}
 ${introOffer()}
 <section class="hpanel"><h2>Новая экспедиция</h2>
  <div class="htabs" role="tablist">${T.map(([k,n])=>`<button class="htab ${k===tab?'on':''}" role="tab" aria-selected="${k===tab}" data-a="htab" data-v="${k}">${n}</button>`).join('')}</div>
  <div class="hbody" role="tabpanel">${body}</div></section>
 <section class="hsec"><h2>Мир и прогресс</h2><div class="hgrid">
  ${NET_OK?tile('weekly','i-mark','Испытание недели',WK.d?WK.d.week+(WK.d.board&&WK.d.board.length?' · лучший: '+WK.d.board[0].score:' · будьте первыми'):'одна карта для всех',' style="--tc:var(--gold)"'):''}
  ${tile('lore','i-riddle','Что мы знаем',loreSet.size+' из '+LORE.length+' записей')}
  ${tile('atlas','i-eye','Атлас тумана',atlCount()+' из '+ATL_N()+' открыто')}
  ${tile('base','i-quest','База отряда','улучшения между экспедициями')}
  ${tile('book','i-art','Общий дневник',(PROF.book.length?PROF.book.length+' записей':'пока пусто'))}
  ${mailAll||mailN?tile('mail','i-event','Радиограммы',mailN?'новых: '+mailN:'все прочитаны',mailN?' style="--tc:var(--gold)"':''):''}
  ${tile('intro','i-dialog','Заставка','полторы минуты о мире')}
 </div></section>
 ${typeof chronHome==='function'?chronHome():''}
 <section class="hsec"><h2>Настройки</h2><div class="row"><button class="btn" data-a="sound">Звук, голос и 3D</button></div>${appHTML()}</section>
 ${typeof accountHTML==="function"?accountHTML():""}
 <details class="rules"><summary>Как играть</summary><ul>
 <li>Отряд путешествует вместе: все герои стоят на одной клетке. В свой ход игрок решает, куда группа идёт дальше и что исследовать, а в бою дерётся весь отряд, кто на этой земле: герои ходят по очереди, враг бьёт каждого. Трудную местность отряд проходит без потерь, если у кого-то есть нужный навык; иначе платит каждый, у кого нет снаряжения. Обессилевшего героя отряд выхаживает на месте.</li>
 <li>Игроки ходят по очереди. Ход из трёх шагов: 1) событие дня — хорошее, плохое или с выбором, иногда задевает товарища или весь отряд; 2) шаг на одну-две клетки (и по диагонали) или остаться; 3) исследовать клетку, сделать ещё шаг, отдохнуть или закончить ход. Шаг на опасность — засада, бой начинается сразу.</li>
 <li>При исследовании происходит событие клетки. Проверка: кубик d6 + характеристика + лучший бонус предмета к ней, нужно набрать сложность. Шанс виден на кнопке.</li>
 <li>Щиты — заказчики трёх заданий, их видно сразу. Взявшись за задание, вы увидите на карте связанные места с той же буквой. Каждое выполненное задание даёт печать.</li>
 <li>Перед стартом выберите длину: короткая (15–30 минут, для Врат хватит одной печати), обычная (около часа, две печати) или долгая (2–3 часа, три печати). Весь мир доступен в любой длине — сколько копаться, решаете вы. Лимита дней нет, есть ориентир. Домой ведут три пути. Врата: 3 печати и бой со Стражем. Ключ Спящего: найдите на карте три знака и сложите их в Обсерватории — с Ключом Врата откроются и с одной печатью, а Стража можно усыпить песней. Радиомаяк: весь отряд у маяка, 6 золота и починенный передатчик — гидроплан заберёт всех, но награда меньше.</li>
 <li>Опасность — это бой на картах. За раунд разыгрываются 2 карты, несыгранные остаются в руке, и она добирается до 3. Сначала выберите цель (нажмите на врага), потом карту — «Сыграть» или «Усилить»: усиление тратит выносливость героя, а она восстанавливается только отдыхом. У врага зоны атаки и защиты, и каждая открытая зона действует в его ход. Зону атаки закрывает урон, зону защиты — броня карт защиты, сыгранных на неё (тогда она не защищает вас). Закройте все зоны, чтобы победить. Приём врага объявляется за два хода (плашка над полем): сорвите его — набейте урон по шкале, сыграйте хитрости (+4) или оглушите врага, тогда он пропустит ход. У боссов и в логовах враг меняет стойки: «Шипы», «Глухая оборона», «Ярость» — следующую видно заранее. Колода — это карты призвания и надетых вещей, товарищи на соседних клетках добавляют карты подмоги. Из боя можно отступить, раны врага останутся.</li>
 <li>Земель три: Долина, Пустыня Шёпота и Туманные острова. В пустыню летит дирижабль, к островам — подводная лодка. Сначала их нужно починить ингредиентами и золотом, а каждый рейс изнашивает машину. В каждой земле — свои реликвии, фактория, знак Спящего и цели заданий.</li>
 <li>Ход заканчивает сам игрок кнопкой «Закончить ход». Одинаковых вещей у героя не бывает — повтор продаётся, а ингредиенты складываются. Из ингредиентов в лагере или на метеостанции делают вещи по рецептам («Вещи» → «Ремесло»). У тотемов можно пройти обряд и получить посвящение — например, стать Жрецом Тумана: новая карта, умение на карте и постоянный дар.</li>
 <li>У экспедиции есть сюжет в трёх актах: Консорциум «Северный Свет» нанял вас разбудить Спящего Колосса, а страницы дневника экспедиции 1931 года рассказывают, зачем он спит. Сцены актов, тяжёлые выборы и личные истории героев появляются сами. Решения меняют отношение Консорциума, старателей и Голосов 1931: от него зависят цены, помощь и варианты в финале. У Врат три исхода, и ни один не чистый. По сети товарищи голосуют за варианты, а решает ходящий.</li>
 <li>Рассудок: правда, страх и тяжёлые решения его отнимают, отдых возвращает. На 3 и ниже — тревога, −1 ко всем проверкам; на нуле — шрам тумана навсегда. Каждые 4 дня туман наступает: прячет открытые места и будит опасности.</li>
 <li>Сезон — 4 экспедиции подряд: мир помнит исход прошлой (разбуженный Колосс делает врагов сильнее, колыбельная злит Консорциум, часовой у Врат помогает). В отряде из двух и больше у каждого тайная цель — смотрите её в «Вещах». Спутники (Феликс, Бруно, Ила, Йонас, Кросс) приходят из заданий и уходят, если пойти против их ценностей.</li>
 <li>Ночью вне лагеря фонарь сжигает 1 керосин; без света ночь стоит 2 рассудка. Горы, болота, барханы и вода требуют снаряжения или навыка. Людей, мертвецов и Безликих можно уговорить в бою кнопкой «Говорить». По сети товарищ на соседней клетке раз в раунд помогает картой своего призвания.</li>
 <li>В отряде из двух и больше героев каждый в начале отвечает на вопрос о товарище. Ответы задают доверие: оно растёт, когда вы решаете вместе, выручаете («Взять рану на себя» в снаряжении) и делитесь, и падает, когда ходящий решает через голову отряда. При крепком доверии товарищи сильнее помогают в бою, при трещине — не приходят на подмогу.</li>
 <li>Между экспедициями: с каждым уровнем герой выбирает талант призвания (карточка героя). Атлас тумана собирает всё увиденное, а концовки и дороги со спутниками открывают дары прошлого и спутников с первого дня. На базу отряда тратится золото героев. После экспедиции на радиостанцию лагеря через несколько часов приходят радиограммы. Если нет времени на экспедицию — вылазка на 10 минут: один герой, одна новая сцена. У каждой экспедиции своё условие года.</li>
 <li>В каждой земле есть спуск в лабиринт, он отмечен на карте с самого начала; пройдёте — через несколько дней откроется новый: план комнат, цель, ловушки, головоломки и хозяин каждый раз новые. Каждая новая комната сжигает свет, ведут по очереди. Тот же лабиринт без экспедиции — вкладка «Лабиринт» выше: пройденная глубина открывает следующую.</li>
 <li>Кнопка «Контракты» на карте — поручения со стороны. Брать их и получать награду можно в лагере, на метеостанциях и в факториях. Развязку выбираете вы, от неё зависит плата.</li>
 <li>Артефакты бывают из комплектов: две вещи дают бонус, три — особую карту.</li>
 <li>Сложность выбирается перед экспедицией: «Сюжетная» мягче, «Суровая» жёстче. Со второй экспедиции сезона в долине ждёт сцена, выросшая из прошлого исхода. В конце — разбор: ключевые моменты и по награде каждому.</li>
 <li>Колода растёт: после победы каждый, кто был в бою, берёт одну карту из трёх. В колоде боя — от 8 до 30 карт, остальные лежат в запасе. Между экспедициями в карточке героя, а в экспедиции на привале (в лагере или на метеостанции) карты можно бесплатно перекладывать между колодой и запасом и улучшать за 4 золота. Колода остаётся с героем между экспедициями.</li>
 <li>Головоломки на двоих: камень со знаками, тропа через трясину и сейф Консорциума. Тайну видит товарищ — разговаривайте. На одном телефоне есть кнопка «Показать товарищу».</li>
 <li>В раскопе после находки можно копать глубже: каждый слой богаче, но риск обвала растёт, и при обвале мешок пропадает. Вовремя остановиться — тоже решение.</li>
 <li>Шкала тумана (вверху карты): густеет каждую ночь и от шума боя, редеет от разгаданных загадок, головоломок на двоих, побед над боссами и сигнального костра на привале. Чем гуще туман, тем раньше он наступает и тем чаще матёрые враги; на 10 — прилив.</li>
 <li>Мир помнит: развязки глубоких поручений и победы над боссами меняют следующую экспедицию — отношения с фракциями, керосин, золото, густоту тумана. Что изменилось, видно в сводке перед выходом.</li>
 <li>Блокнот (кнопка у карты): каждое утро — новый слух о месте поблизости с номером, направлением и расстоянием; там же кодовые слова и поручения.</li>
 <li>Испытание недели: одна карта для всех, короткая экспедиция; результат попадает в общую таблицу. Новая карта каждый понедельник.</li>
 <li>Находку и задание можно пробовать снова. Без сил герой возвращается в лагерь и теряет 2 золота.</li>
 <li>По сети каждый видит общую карту и события товарищей. Если игрок пропал из сети, остальные могут пропустить его ход.</li>
 <li>Если на сервере включён летописец, каждую экспедицию Claude пишет заново: название, персонажей, задания и встречи. Перечитать можно в меню, «Летопись и задания».</li>
 <li>Опыт, золото и предметы сохраняются после экспедиции, даже неудачной. Новый уровень даёт очко характеристики. Войдите в аккаунт — и герои будут храниться на сервере, на любом устройстве.</li></ul></details>
 <p class="note">${typeof acctOn==='function'&&acctOn()?'Ваши герои хранятся в аккаунте на сервере.':'Без аккаунта доступны только базовые герои, и их прогресс не сохраняется.'}</p><p class="small mut"><a href="/stats.html">Статистика партий</a></p></div>`;
 if(UI.focusCode){UI.focusCode=0;$('#rcode')?.focus()}}
function renderRoom(){const R=NET.room&&NET.room.code===NET.code?NET.room:null,st=NET.status;
 const back='<div class="row" style="margin-bottom:12px"><button class="btn ghost" data-a="tohome">К героям</button></div>';
 if(!R){$('#app').innerHTML=`<div class="home">${back}<p class="mut">${NET.code?'Комната '+esc(NET.code):'Новая комната'}</p>
  <div class="wait"><span class="spin" aria-hidden="true"></span><div><b>${st==='retry'?'Связь пропала, переподключаемся…':'Подключаемся к серверу…'}</b><div class="small mut">Если сервер спал, первое подключение займёт до минуты.</div></div></div>
  <div class="acts"><button class="btn" data-a="leave">Отмена</button></div></div>`;return}
 const g=R.G&&!R.G.fin?R.G:null,me=myHero(),inGame=g&&g.heroes.some(h=>h.pid===NET.pid);
 const card=p=>{const on=NET.online.includes(p.pid),h=p.hero;return`<div class="hc" style="--hc:${col(h.color)}">${tok(h)}<div><div class="nm">${esc(h.name)}${p.pid===NET.pid?'<span class="badge">вы</span>':''}${p.pid===R.host?'<span class="badge h">хозяин</span>':''}</div>
  <div class="small mut">${ARCH[h.arch].n} · уровень ${h.lvl} · ${on?'<span class="live">в сети</span>':'не в сети'}</div></div>
  ${isHost()&&p.pid!==NET.pid&&!g?`<button class="btn ghost" data-a="kick" data-pid="${esc(p.pid)}" aria-label="Убрать игрока ${esc(h.name)}">Убрать</button>`:'<span></span>'}</div>`};
 $('#app').innerHTML=`<div class="home">${back}<p class="mut" style="margin:0">Комната</p><div class="code">${esc(R.code)}</div>
 <div class="row"><button class="btn" data-a="invite">Скопировать приглашение</button><span class="small mut">или продиктуйте код друзьям</span></div>
 ${notifHTML()}
 ${st!=='ok'?'<p class="netbar">Нет связи с сервером, переподключаемся…</p>':''}
 <div class="rhead"><h2>Игроки</h2><span class="mut small">${R.players.length} из 4</span></div>
 <div class="roster">${R.players.map(card).join('')}</div>
 ${!g&&typeof partyNames==='function'?(()=>{const nn=partyNames(R.players),d=R.players.map((p,i)=>p.hero.name!==nn[i]?`ещё один герой «${esc(p.hero.name)}» пойдёт под именем <b>${esc(nn[i])}</b>`:'').filter(Boolean);return d.length?`<p class="small mut">${(x=>x[0].toUpperCase()+x.slice(1))(d.join('; '))}, чтобы в отряде не путаться. Своего героя можно создать на главном экране.</p>`:''})():''}
 ${g?`<div class="cont" style="margin-top:16px"><div><b>Экспедиция в пути</b><div class="small mut">День ${g.day} (ориентир ${g.maxDay||28}) · печатей ${g.seals} из ${LENS[lenOf(g)].seals} · сложность: ${esc(DIFFS[diffOf(g)].n.toLowerCase())}</div></div><button class="btn pri" data-a="togame">${inGame?'К карте':'Смотреть'}</button></div>`
 :`<h3 class="h3">Ваш герой</h3><div class="pick">${roster.map(h=>`<button class="pk ${me&&me.id===h.id?'on':''}" data-a="myhero" data-id="${h.id}"><b>${esc(h.name)}</b><span>${ARCH[h.arch].n} · ур. ${h.lvl}</span></button>`).join('')}</div>
 <div class="acts">${isHost()?lenPick()+diffPick()+startPick():''}${isHost()?`<button class="btn pri" data-a="ostart" ${st!=='ok'?'disabled':''}>Начать экспедицию · ${R.players.length} ${heroesWord(R.players.length)}</button><div class="ddep"><button class="btn" data-a="ddep" data-v="-1" aria-label="Мельче">−</button><button class="btn" data-a="drunnet" ${st!=='ok'?'disabled':''}>Или сразу в лабиринт · глубина ${dunDep()}</button><button class="btn" data-a="ddep" data-v="1" aria-label="Глубже">+</button></div>`:'<p class="mut">Ждём, пока хозяин комнаты начнёт экспедицию.</p>'}</div>`}
 <div class="acts"><button class="btn warn" data-a="leave">${UI.lv?'Точно покинуть комнату?':'Покинуть комнату'}</button></div></div>`}

// выбор длины экспедиции
function lenPick(){const cur=LENS[UI.len]?UI.len:'normal';return`<div class="lens" role="radiogroup" aria-label="Длина экспедиции">${Object.entries(LENS).map(([k,L])=>`<button class="lenb ${k===cur?'on':''}" data-a="len" data-v="${k}" role="radio" aria-checked="${k===cur}"><b>${L.n}</b><span>${L.t}</span></button>`).join('')}</div><p class="small mut lend">${esc(LENS[cur].d)} Весь мир, задания и тайны доступны в любой длине.</p>`}
