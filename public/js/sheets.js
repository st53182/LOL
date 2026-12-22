// Туманный Компас — Итоги, окна (встреча, рюкзак, меню, герой, создание), отрисовка.
function renderEnd(){const E=UI.end,done=['win','escape','lull','watch'].includes(E.res),list=E.heroes,T=END_T[E.res]||END_T.quit;
 const rw={win:'Каждый получает 8 опыта и артефакт'+(E.prem?', а Консорциум платит премию: '+E.prem+' золота':'')+'.',lull:'Каждый получает 7 опыта и артефакт.',watch:'Каждый получает 10 опыта и артефакт. Герой, оставшийся на посту, больше не уйдёт в экспедицию.',escape:'Каждый получает 4 опыта.'}[E.res]||'Опыт и предметы остаются с героями.';
 const wt=E.watch&&list.find(s=>s.id===E.watch),epi=E.epi&&E.epi.text?E.epi:null;
 if(done&&!E.epiReq&&NET.storyOn){E.epiReq=1;epiRequest(E)}
 $('#app').innerHTML=`<div class="home end"><p class="mut">${done?'Экспедиция завершена':'Туман сомкнулся'} · день ${E.day}${done?(E.day<=(E.max||28)?' — уложились в '+(E.max||28)+' дней':' — дольше ориентира в '+(E.max||28)+' дней'):''} · печатей ${E.seals} из ${E.need||3}${E.pages?' · страниц дневника '+E.pages:''}</p>
 <h1>${E.run?(E.run.res==='win'?'Лабиринт пройден · глубина '+int(E.run.d,1,99,1):E.run.res==='lose'?'Лабиринт победил':'Отряд вернулся'):E.sortie?'Вылазка окончена':esc(epi&&epi.title||T[0])}</h1>
 ${epi?`<p class="epi">${esc(epi.text)}</p>`:`<p class="epi">${esc(T[1])}${wt?' Это '+esc(wt.name)+'.':''}</p>${epiLines(E).map(t=>`<p class="epi small">${esc(t)}</p>`).join('')}${done&&E.epiReq&&NET.storyOn&&!E.epiFail?'<p class="small mut">Летописец дописывает эпилог…</p>':''}`}
 ${teaser(E)}
 <p class="small mut">${esc(rw)}</p>
 ${done?'<p><button class="btn" data-a="chshare">Поделиться летописью</button> <button class="btn" data-a="postcard">Открытка экспедиции</button></p>':''}
 ${E.ag&&E.ag.length?`<div class="agend"><h3 class="h3">Цель отряда</h3>${E.ag.slice(0,1).map(a=>`<p class="small"><b>${esc(AG[a.k].n)}</b> — ${esc(AG[a.k].d)} <b class="${a.ok?'okc':'badc'}">${a.ok?'Выполнена: +6 опыта, +3 золота':'Не выполнена'}</b></p>`).join('')}</div>`:''}
 ${debriefHTML(E)}
 ${E.season?`<div class="agend"><h3 class="h3">Конец сезона ${E.season.s}</h3><p class="small mut">${E.season.h.map(x=>esc(SEASON_T[x])).join(' → ')}</p><p>${esc(E.season.text)}</p><p class="small mut">Следующая экспедиция откроет новый сезон: мир начнётся заново, герои останутся с вами.</p></div>`:E.cmp?`<p class="small mut">Сезон ${E.cmp.s}: сыграно экспедиций ${E.cmp.n} из ${SEASON_N}. Мир запомнит этот исход: ${esc(CAMP_FX[E.res]||'')}</p>`:''}
 ${E.guest?`<div class="guestfin"><p><b>Прогресс не сохранён.</b> Без аккаунта базовые герои после экспедиции остаются прежними. Создайте аккаунт или войдите прямо сейчас — и опыт, золото и находки этой экспедиции сохранятся.</p>${typeof accountHTML==='function'?accountHTML():''}</div>`:''}
 <div class="sum">${list.map(s=>`<div class="hc" style="--hc:${col(s.color)}">${tok(s)}<div><div class="nm">${esc(s.name)} · уровень ${s.lvl}${online()&&s.pid===NET.pid?'<span class="badge">вы</span>':''}</div>
 <div class="small mut">+${s.gain.xp} опыта · ${s.gain.gold>=0?'+':'−'}${Math.abs(s.gain.gold)} золота</div>
 ${s.gain.items.length?`<div class="chips">${s.gain.items.map(i=>`<span class="chip ${IT[i].r?'s':'g'}">${esc(IT[i].n)}</span>`).join('')}</div>`:''}</div></div>`).join('')}</div>
 ${online()?'<button class="btn pri" data-a="endroom">В комнату</button>':'<button class="btn pri" data-a="home">К героям</button>'}</div>`}

function itemRow(id,k,o){const it=IT[id];o=o||{};
 return`<div class="item ${it.r?'r':''}">${aimg('item-'+id,'iico')}<div style="flex:1"><b>${esc(it.n)}</b><div class="small mut">${it.sl?SLN[it.sl]+' · ':''}${bstr(it)}${it.card?' · карта «'+esc(CARDS[it.card].n)+'»':''}${it.fx?'; '+it.fx:''}${clsStr(it)?`<br><span class="clsb">${esc(clsStr(it))}</span>`:''}${it.set?`<br><span class="setb">${esc(setStr(it))}</span>`:''}${it.lord?`<br><span class="lordb">Трофей хозяина · угроза ${it.lord>1?'IV':'III'}: в лавках и сундуках не бывает</span>`:''}${typeof b2itEl==='function'&&b2itEl(id)?`<br><span class="elb">${B2EL[b2itEl(id)][0]} ${it.sl==='hand'?'стихия ударов: '+B2EL[b2itEl(id)][1]:'защита от '+B2EL[b2itEl(id)][2]+' '+Math.round(b2itRes(id)*100)+'%'} <span class="mut">(новый бой)</span></span>`:''}</div></div>${o.eq&&it.sl?`<button class="btn" data-a="eq" data-k="${k}">Надеть</button>`:''}${o.use&&it.use?`<button class="btn" data-a="use" data-k="${k}">Использовать</button>`:''}${o.give?`<button class="btn" data-a="give" data-k="${k}">Передать</button>`:''}</div>`}
function portraitSrc(h){const r=h.pt?null:roster.find(x=>x.id===h.id&&x.pt);return h.pt||(r&&r.pt)||(h.ph?'/api/portrait/'+h.ph:AP+'arch-'+h.arch+'.webp')}
function lookHTML(h,S){const l=cleanLook(h.look)||randomLook();
 const grp=k=>`<div class="lk"><span class="sn">${LOOKN[k]}</span><div class="row">${LOOK[k].map(([v,n])=>{const on=k==='ex'?l.ex.includes(v):l[k]===v;return`<button class="chip2 ${on?'on':''}" data-a="look" data-k="${k}" data-v="${v}" aria-pressed="${on}">${n}</button>`}).join('')}</div></div>`;
 const can=NET.portraitOn,busyGen=S.pgen;
 return`<h3 class="h3">Облик и портрет</h3><p class="small mut">Портрет рисует нейросеть по облику и по надетым вещам. Переоделись — можно перерисовать.</p>
 ${['sex','age','skin','hair','hc','ex'].map(grp).join('')}
 ${busyGen?`<div class="wait"><span class="spin" aria-hidden="true"></span><div><b>Рисуем портрет…</b><div class="small mut">Обычно 15–30 секунд.</div></div></div>`
 :`<button class="btn pri" data-a="portrait" style="width:100%;margin-top:10px" ${can?'':'disabled'}>${h.pt?'Перерисовать портрет':'Нарисовать портрет'} · около 7 центов</button>${can?'':'<p class="small mut">Портреты рисуются на сайте игры, когда на сервере есть ключ OpenRouter.</p>'}`}`}
function skillsHTML(h,busy){return`<h3 class="h3">Навыки${h.spts?` <span class="badge">+${h.spts} ${h.spts===1?'очко':h.spts<5?'очка':'очков'}</span>`:''}</h3>
 <p class="small mut">Навык прибавляется к проверкам, где он нужен, и открывает особые варианты. Растёт от практики: успешные проверки навыком дают опыт. Очко навыка даётся за новый уровень.</p>
 <div class="skills">${SKILLS.map(([k,n])=>{const lv=skillOf(h,k),xp=(h.skx&&h.skx[k])||0,open=UI.skOpen===k,d=skillDesc(k);return`<div class="skl ${open?'open':''}" title="${esc(d)}"><div><button class="skn" data-a="skinfo" data-s="${k}" aria-expanded="${open}"><b>${n}</b><span class="skq" aria-hidden="true">?</span></button><span class="pips">${Array.from({length:SK_MAX},(_,j)=>`<i class="${j<lv?'on':''}"></i>`).join('')}</span></div>
  ${lv<SK_MAX?`<div class="bar"><i style="width:${Math.round(xp/skNeed(lv)*100)}%"></i></div>`:'<div class="small mut">мастер</div>'}${h.spts&&!busy&&lv<SK_MAX?`<button class="btn" data-a="skup" data-s="${k}" aria-label="Повысить навык ${n}">+</button>`:''}${open?`<p class="skd">${esc(d)}</p>`:''}</div>`}).join('')}</div>`}
// описание навыка: зачем он, примеры вариантов из встреч и особые варианты, которые он открывает
function skillDesc(k){const ex=Object.entries(OPT_SKILL).filter(([,v])=>v===k).map(([l])=>'«'+l+'»');const sp=Object.values(SPECIAL).filter(s=>s.req&&s.req[0]===k);
 return SKILL_D[k]+' Каждый уровень даёт +1 к броску в проверках с этим навыком.'+(ex.length?' Например: '+ex.slice(0,3).join(', ')+(ex.length>3?' и ещё '+(ex.length-3):'')+'.':'')+(sp.length?' Открывает особые варианты во встречах: '+sp.length+' (нужен уровень '+Math.min(...sp.map(s=>s.req[1]))+'+).':'')}
function heroBusy(h){const LG=localGame();return!!((LG&&LG.heroes.some(x=>x.id===h.id))||(NET.room&&NET.room.G&&!NET.room.G.fin&&NET.room.G.heroes.some(x=>x.id===h.id&&x.pid===NET.pid)))}
function gearHTML(h,can,useOk,give){
 const slot=([k,nm])=>{const id=h.eq&&h.eq[k],it=id&&IT[id],on=UI.slot===k;
  return`<button class="slot ${it?'on':''} ${it&&it.r?'r':''} ${on?'slpk':''}" data-a="slot" data-s="${k}" aria-expanded="${on}" aria-label="${nm}: ${it?esc(it.n):'пусто'}. Подходящих вещей в рюкзаке: ${slotFit(h,k).length}">${it?aimg('item-'+id,'sico'):'<span class="sico ph"></span>'}<span class="st2"><span class="sn">${nm}</span>${it?`<b>${esc(it.n)}</b><span class="sb">${bstr(it)}</span>`:'<span class="mut">пусто</span>'}</span>${slotBadge(h,k)}</button>`};
 return`<div class="gear"><div class="gcol">${SLOTS.slice(0,3).map(slot).join('')}</div>
 <div class="gmid"><img class="gport" src="${esc(portraitSrc(h))}" data-fb="${AP}arch-${h.arch}.webp" alt="Портрет: ${esc(h.name)}"><div class="gsum">${ST.map(s=>{const b=bonus(h,s)[0];return`<span>${SS[s]} <b>${h.stats[s]}${b?'+'+b:''}</b></span>`}).join('')}</div></div>
 <div class="gcol">${SLOTS.slice(3).map(slot).join('')}</div></div>
 ${SLN[UI.slot]?slotHTML(h,UI.slot,can):'<p class="small mut slhint">Нажмите на место, чтобы увидеть, что туда подойдёт. Число — сколько таких вещей в рюкзаке, ▲ — есть лучше под вашу колоду.</p>'}
 ${fitBtn(h,can)}
 ${bagHTML(h,{eq:can,use:useOk,give})}<h3 class="h3">Ингредиенты</h3>${ingChips(h,give)}${titleHTML(h)}`}
function curSheet(){if(UI.sheet)return UI.sheet;if(typeof briefDue==='function'&&briefDue())return{kind:'brief'};{const b=bondNext();if(b)return{kind:'bond',p:b}}if(UI.scr==='game'&&G&&!G.fight){if(G.rescue)return{kind:'rescue'};if(G.duo)return{kind:'duo'};const nt=noteNext();if(nt)return{kind:'note',n:nt}}if(UI.scr==='game'&&G&&!G.enc&&!G.fight&&pgUnseen()!=null)return{kind:'page',p:pgUnseen()};if(UI.scr==='game'&&G&&!G.enc&&!G.fight&&nightUnseen())return{kind:'night'};if(UI.scr==='game'&&G&&G.tev&&!G.fight&&!G.enc&&UI.hideTev!==tevKey())return{kind:'tev'};if(UI.scr==='game'&&G&&G.fight&&UI.hideFight!==fightKey())return{kind:'fight'};if(UI.scr==='game'&&G&&G.enc&&UI.hideEnc!==encKey())return{kind:'enc'};return null}
function sheetHTML(S){
 if(S.kind==='bond')return bondHTML(S.p);
 if(S.kind==='atlas')return atlasHTML();
 if(S.kind==='talk')return talkHTML(S.k);
 if(S.kind==='rescue')return rescueHTML();
 if(S.kind==='duo')return duoHTML();
 if(S.kind==='note')return noteShow(S.n);
 if(S.kind==='mail')return mailHTML();
 if(S.kind==='mind')return mindHTML();
 if(S.kind==='book')return bookHTML(S);
 if(S.kind==='lore')return loreHTML();
 if(S.kind==='brief')return briefHTML();
 if(S.kind==='deck')return deckHTML(S.id);
 if(S.kind==='fog')return ftHTML();
 if(S.kind==='notebook')return notebookHTML();
 if(S.kind==='weekly')return weeklyHTML();
 if(S.kind==='dkoffer'){const h=G&&G.heroes.find(x=>x.id===S.id);return h?`<div class="tag">Награда после боя</div><h2>Новая карта</h2>${dkOfferHTML(h)}`:''}
 if(S.kind==='sound')return`<div class="tag">Настройки</div><h2>Звук и вид</h2>${musHTML()}<div class="opts"><button class="opt" data-a="snd">${SND.on?'Выключить звук тумана':'Включить звук тумана'}<span class="ch">ветер, гул, треск рации</span></button>${typeof f3dOptHTML==='function'?f3dOptHTML():''}<button class="opt" data-a="close">Готово</button></div>`;
 if(S.kind==='base')return baseHTML();
 if(S.kind==='fight')return fightHTML();
 if(S.kind==='night')return nightHTML();
 if(S.kind==='chron')return chronHTML(S.id);
 if(S.kind==='page')return`<div class="tag">Дневник Халворсена · 1931</div><h2>Страница ${S.p+1} из ${PAGES.length}</h2><p class="diary">${esc(PAGES[S.p])}</p><p class="small mut">Все найденные страницы — в журнале. Правда стоит рассудка: нашедший теряет 1.</p><button class="btn pri" data-a="pgseen" data-k="${S.p}" style="width:100%">Закрыть дневник</button>`;
 if(S.kind==='tev')return tevHTML();
 if(S.kind==='craft')return craftHTML();
 if(S.kind==='shop')return shopHTML(S);
 if(S.kind==='enc'&&G.enc.e.ep)return epHTML();
 if(S.kind==='enc'){const e=G.enc.e,h=act(),mine=myTurn();
  const watch=mine?'':`<p class="small mut">Сейчас выбирает ${esc(h.name)}, а вы смотрите вместе.</p>`;
  const hide=mine?'':'<button class="btn" data-a="hideenc" style="width:100%;margin-top:8px">Смотреть карту</button>';
  const art=aimg(encArt(G.enc.cell),'encart','',1)+gfNote(G.enc.cell)+clueNote(G.enc.cell);
  if(e.phase==='res'){const r=e.res;return art+`<div class="tag">${esc(e.tag)} · ${esc(h.name)}</div><h2>${esc(e.title)}</h2><p class="mut">${esc(r.l)}</p>
   ${r.s?`<div class="roll"><div class="die" data-k="${G.seed}:${encKey()}:${+r.roll}" aria-label="Кубик: ${+r.roll}">${+r.roll}</div><div><div class="${r.ok?'ok':'bad'}">${r.ok?'Успех':'Неудача'}</div><div class="small mut">${+r.roll} + ${esc(SN[r.s]||'')} ${+r.st}${r.b?' + вещи '+(+r.b):''}${r.skl?' + '+esc(SKN[r.sk]||'навык')+' '+(+r.skl):''}${r.ini?' + инициатива '+(2*r.ini):''}${jointTxt(r)} = ${(+r.roll)+(+r.st)+(+r.b)+(+r.skl||0)+2*(+r.ini||0)+(+r.jb||0)}, нужно ${+r.dc}</div></div></div>`:''}
   <p>${esc(r.x)}</p>${r.chips.length?`<div class="chips">${r.chips.map(c=>`<span class="chip ${c.c==='g'||c.c==='b'||c.c==='s'?c.c:''}">${esc(c.t)}</span>`).join('')}</div>`:''}
   ${mine?`<div class="ctl2"><button class="btn pri" data-a="next">${G.over?'Завершить экспедицию':'Дальше'}</button>${!G.over&&(h.ini||0)>0&&h.hp>0?'<button class="btn" data-a="more">Ещё действие · −1 инициатива</button>':''}</div>`:`<p class="small mut">Ждём, пока ${esc(h.name)} продолжит.</p>`}${hide}`}
  return art+`<div class="tag">${esc(e.tag)} · ${esc(h.name)}</div><h2>${esc(e.title)}</h2><p>${esc(e.text)}</p>${e.note?`<p class="small mut">${esc(e.note)}</p>`:''}${watch}${mine&&e.opts.some(o=>o.s)?tipHTML('check'):''}${e.pass&&mine?`<div class="rinp"><input id="pass" type="text" maxlength="20" autocomplete="off" autocapitalize="off" placeholder="Пароль" aria-label="Пароль смотрителя"><button class="btn pri" data-a="passgo">Произнести</button></div>`:''}${e.riddle&&mine?`<div class="rinp"><input id="rans" type="text" maxlength="30" autocomplete="off" autocapitalize="off" placeholder="Ваш ответ" aria-label="Ответ на загадку"><button class="btn pri" data-a="rans">Ответить</button></div>`:''}${e.obs&&mine?`<div class="obsin">${[0,1,2].map(j=>`<label><span>${ORD[j]}</span><select id="obs${j}">${GSYM.map((g,q)=>`<option value="${q}">${g}</option>`).join('')}</select></label>`).join('')}<button class="btn pri" data-a="obsgo">Вложить знаки</button></div>`:''}
  ${mine&&e.opts.some(o=>o.s&&!o.hint)&&iniMax(h)?`<div class="inirow"><span>Инициатива ${iniDots(h)}</span><button class="btn" data-a="spend" data-v="-1" aria-label="Меньше инициативы" ${(e.spend||0)<=0?'disabled':''}>−</button><b>+${2*(e.spend||0)}</b><button class="btn" data-a="spend" data-v="1" aria-label="Больше инициативы" ${(e.spend||0)>=(h.ini||0)||(e.spend||0)>=2?'disabled':''}>+</button><span class="small mut">каждый жетон +2 к проверке</span></div>${jointHTML(h)}`:''}
  <div class="opts">${e.opts.map((o,k)=>{const sp=o.hint?0:(e.spend||0);let ch='';
   if(o.s&&SN[o.s])ch=`${SN[o.s]}${o.sk&&skillOf(h,o.sk)?' + '+SKN[o.sk]+' '+skillOf(h,o.sk):o.sk?' · '+SKN[o.sk]:''} · сл. ${+o.dc+dcAdj(e)}<br><b>${Math.round(chance(h,o.s,+o.dc+dcAdj(e),o.sk,sp)*100)}%</b>`;
   const lock=(o.req&&skillOf(h,o.req[0])<o.req[1])||!!o.lock;if(o.req)ch=lock?`нужно: ${SKN[o.req[0]]} ${o.req[1]}`:'<b>без проверки</b>';if(o.lock)ch=esc(o.lock);
   const dis=!mine||(o.cost&&h.gold<o.cost)||lock;
   return`<button class="opt ${o.special?'spec':''}" data-a="opt" data-k="${k}" ${dis?'disabled':''}><span>${esc(o.l)}${mine&&o.cost&&h.gold<o.cost?' <span class="small mut">(не хватает золота)</span>':''}</span>${ch?`<span class="ch">${ch}</span>`:''}</button>`}).join('')}</div>${hide}`}
 if(S.kind==='bag'){const h=(S.hid&&G.heroes.find(x=>x.id===S.hid))||act(),mine=prepZone()?dunPrep(h):myTurn()&&h===act(),peek=h!==act()&&!(prepZone()&&mine);return`<div class="tag">${peek?'Мой герой · ходит '+esc(act().name):'Снаряжение'}</div><h2>${esc(h.name)}</h2>${peek?`<div class="small mut">${ARCH[h.arch].n} · ур. ${h.lvl} · здоровье ${h.hp} из ${hpMax(h)} · ${h.gold} зол.</div><div class="stats" style="margin:8px 0">${ST.map(s=>{const b=bonus(h,s)[0];return`<div class="st"><b>${h.stats[s]}</b>${b?`<sup>+${b}</sup>`:''}<div>${SS[s]}</div></div>`}).join('')}</div>${skillsHTML(h,true)}`:''}<p class="small mut">${mine?'Нажмите на место — покажу подходящие вещи из рюкзака, там же можно надеть или снять. Переодеться можно в свой ход, ход на это не тратится.':'Переодеться можно только в свой ход.'} Бонусы надетых вещей складываются, но не больше +3 к характеристике, а с трофеями хозяев — до +5.</p>
  ${agHTML(h)}${coverHTML(h)}${noteHTML(h)}${giveHTML(h,S)}${gearHTML(h,mine,mine,mine&&nearMates(h).length>0)}${mine&&!nearMates(h).length&&G.heroes.length>1?'<p class="small mut">Передать вещь можно товарищу на этой или соседней клетке.</p>':''}${deckLine(h)}<div class="ctl2"><button class="btn" data-a="crafts">Ремесло и рецепты</button><button class="btn" data-a="close">Закрыть</button></div>`}
 if(S.kind==='gen')return`<div class="tag">Экспедиция</div><h2>Сборы в дорогу</h2><p>Грузим ящики, проверяем рацию и заправляем фонари. Ещё немного — и отряд выходит к стене тумана.</p><div class="wait"><span class="spin" aria-hidden="true"></span><div><b>Сборы</b><span id="gent" hidden></span></div></div><button class="btn" data-a="skipgen" style="width:100%">Выходить сейчас</button>`;
 if(S.kind==='intro'){const s=STORY();if(!s)return'';return`<div class="tag">Летопись</div><h2>${esc(s.title)}</h2><p>${esc(s.intro)}</p><button class="btn pri" data-a="close" style="width:100%;margin-top:8px">В путь</button>`}
 if(S.kind==='journal'){const s=STORY();return`<div class="tag">Летопись и задания</div><h2>${esc(s&&s.title||'Экспедиция')}</h2>${s&&s.intro?`<p class="mut">${esc(s.intro)}</p>`:''}
  ${yearHTML()}${talkListHTML()}${plotJournal()}${trustHTML()}${compJournal()}
  ${(G.kw||[]).length?`<h3 class="h3">Кодовые слова отряда</h3><div class="chips">${G.kw.map(k=>`<span class="chip s">${KW[k]}</span>`).join('')}</div>`:''}
  ${routesHTML()}
  ${sqJournal()+gqJournal()?'<h3 class="h3">Побочные задания и поручения</h3><div class="items">'+sqJournal()+gqJournal()+'</div>':''}
  <h3 class="h3">Задания</h3><div class="items">${G.quests.map((q,n)=>{const T=QX(n),st=q.done?'выполнено':q.step<0?'не взято, заказчик: '+T.g.t+' (место '+num(q.giver)+')':q.step<q.steps.length?'цель: '+T.st[q.step].t+' (место '+num(q.steps[q.step])+')':'вернуться: '+T.g.t+' (место '+num(q.giver)+')';return`<div class="item"><div><b>${QL[n]} · ${esc(T.n)}</b><div class="small mut">${esc(st)}</div>${q.step>=0&&!q.done?`<div class="small" style="margin-top:4px">${esc(T.g.x)}</div>`:''}</div></div>`}).join('')}</div>
  <button class="btn" data-a="close" style="width:100%">Закрыть</button>`}
 if(S.kind==='menu'){const canQuit=!online()||isHost();return`<div class="tag">Меню</div><h2>Экспедиция</h2><p class="small mut">${online()?'Игра сохраняется на сервере и в каждом телефоне.':'Игра сохраняется после каждого хода.'} Карта № ${G.seed}.</p>
  <div class="opts"><button class="opt" data-a="notebook">Блокнот: слухи и кодовые слова<span class="ch">куда идти дальше</span></button><button class="opt" data-a="journal">Летопись и задания</button><button class="opt" data-a="lore">Что мы знаем о тумане<span class="ch">${loreSet.size} из ${LORE.length}</span></button><button class="opt" data-a="intro">Заставка: что за туман<span class="ch">полторы минуты</span></button>${musHTML()}${NET.tts?`<button class="opt" data-a="voice">Голос чтения: ${VOICE_N[VO.v]||'мужской'}<span class="ch">сменить</span></button><button class="opt" data-a="vauto">${VO.auto?'Сцены читаются сами':'Сцены — только по кнопке'}<span class="ch">${VO.auto?'выключить автоозвучку':'включить автоозвучку'}</span></button><button class="opt" data-a="fvo">${FV.on?'Враги говорят':'Враги молчат'}<span class="ch">${FV.on?'выключить голоса врагов':'включить голоса врагов'}</span></button><button class="opt" data-a="voicenew">Новые фразы: ${VO.cached?'читает телефон':'озвучивать один раз'}<span class="ch">${VO.cached?'нейросеть не зовётся, записанное звучит живым голосом':'каждая фраза озвучивается один раз и сохраняется для всех'}</span></button>`:''}<button class="opt" data-a="snd">${SND.on?'Выключить звук тумана':'Включить звук тумана'}<span class="ch">ветер, гул, треск рации</span></button><button class="opt" data-a="tipsreset">${tipsCfg().off?'Включить подсказки для новичков':'Показать подсказки заново'}</button>${online()?'<button class="opt" data-a="toroom">К комнате и списку игроков</button>':'<button class="opt" data-a="tohome">Выйти к героям (продолжить позже)</button>'}
  ${canQuit?`<button class="opt" data-a="quit" style="${S.q?'border-color:#ff6b4a':''}">${S.q?'Точно? Нажмите ещё раз':'Завершить экспедицию досрочно'}<span class="ch">находки сохранятся</span></button>`:''}
  <button class="opt" data-a="close">Вернуться к игре</button></div>`}
 if(S.kind==='hero'){const h=roster.find(x=>x.id===S.id);if(!h)return'';const busy=heroBusy(h);
  return`<div class="tag" style="color:${col(h.color)}">${ARCH[h.arch].n} · уровень ${h.lvl}</div><h2>${esc(h.name)}</h2>
  <p class="small mut">Опыт ${h.xp} из ${h.lvl*10} · ${h.gold} золота · экспедиций ${h.runs}, побед ${h.wins}</p>
  ${h.pts?`<p><b>Свободных очков: ${h.pts}.</b> ${busy?'Распределить можно после экспедиции.':'Нажмите «+», чтобы усилить характеристику.'}</p>`:''}
  <div class="sgrid">${ST.map(s=>`<div class="st"><b>${h.stats[s]}</b><div>${SN[s]}</div>${h.pts&&!busy?`<button class="btn" data-a="pt" data-s="${s}" aria-label="Повысить: ${SN[s]}">+</button>`:''}</div>`).join('')}</div>
  ${skillsHTML(h,busy)}${talHTML(h,busy)}
  ${(h.kw||[]).length?`<h3 class="h3">История героя</h3><p class="small mut">Кодовые слова, которые герой несёт из прошлых экспедиций. Они открывают особые варианты во встречах.</p><div class="chips">${h.kw.map(k=>`<span class="chip s">${KW[k]}</span>`).join('')}</div>`:''}
  <h3 class="h3">Снаряжение</h3>${busy?'<p class="small mut">Герой в экспедиции: переодеться можно в игре, в свой ход.</p>':''}${gearHTML(h,!busy,false)}${deckLine(h)}
  ${lookHTML(h,S)}
  <div class="acts"><button class="btn" data-a="close">Закрыть</button>${busy?'':`<button class="btn warn" data-a="del">${S.d?'Удалить навсегда?':'Удалить героя'}</button>`}</div>`}
 if(S.kind==='create'){const d=S.dr;return`<div class="tag">Новый герой</div><h2>Кто отправится в туман?</h2>
  <div class="field"><label for="hname">Имя</label><input type="text" id="hname" maxlength="18" value="${esc(d.name)}" placeholder="${esc(d.ph)}"></div>
  <div class="field"><label>Призвание</label><div class="pick">${Object.entries(ARCH).map(([k,a])=>`<button class="pk pkp ${d.arch===k?'on':''} ${k==='keeper'&&!keeperOk()?'locked':''}" data-a="arch" data-v="${k}">${aimg('arch-'+k,'pkimg')}<b>${a.n}</b><span>${k==='keeper'&&!keeperOk()?'🔒 Откроется после концовки «'+END_T.watch[0]+'».':a.d}</span></button>`).join('')}</div></div>
  <div class="field"><label>Дополнительное очко</label><div class="pick">${ST.map(s=>`<button class="pk ${d.free===s?'on':''}" data-a="free" data-v="${s}"><b>${SN[s]} ${ARCH[d.arch].s[s]+(d.free===s?1:0)}</b></button>`).join('')}</div></div>
  <div class="field"><label>Цвет фишки</label><div class="row">${COLORS.map((c,k)=>`<button class="sw ${d.ci===k?'on':''}" style="--hc:${c}" data-a="color" data-v="${k}" aria-label="Цвет ${k+1}"></button>`).join('')}</div></div>
  <div class="acts"><button class="btn" data-a="close">Отмена</button><button class="btn pri" data-a="save">Создать героя</button></div>`}
 return''}
function renderSheet(){const el=$('#sheet'),S=curSheet();if(!S){if(typeof ttsStop==='function')ttsStop();el.className='';el.innerHTML='';return}
 const tg=S.kind==='tev'?TEV_K[TEV[G.tev.i].k][1]:S.kind==='fight'?'var(--coral)':S.kind==='enc'?col(G.enc.e.col):S.kind==='gen'||S.kind==='intro'||S.kind==='journal'||S.kind==='page'?'var(--gold)':S.kind==='night'?'#7f8fc0':'var(--sea)';el.className='on';el.innerHTML=`<div class="sh ${S.kind==='fight'?'fsh':S.kind==='b2'?'fsh b2sh':''}" data-k="${esc(S.kind+':'+(S.id||S.k||S.hid||''))}" role="dialog" aria-modal="true" style="--tg:${tg}">${typeof rdBtn==='function'&&['enc','page','night','intro','tev','brief'].includes(S.kind)?rdBtn():''}${sheetHTML(S)}</div>`}
// окно находки: новая вещь крупно, что она даёт и её карта в бою
function revealHTML(){const g=UI.got&&UI.got[0];if(!g||!IT[g.id])return'';const it=IT[g.id],hs=(G&&G.heroes)||roster,h=hs.find(x=>x.id===g.hid);
 const c=it.card&&CARDS[it.card],mine=h&&G&&act()===h&&myTurn(),inBag=h&&h.inv.includes(g.id);
 const cur=h&&it.sl&&h.eq&&h.eq[it.sl]&&h.eq[it.sl]!==g.id?IT[h.eq[it.sl]]:null;
 return`<div class="rv ${it.r?'r':''}" role="dialog" aria-modal="true" aria-label="Находка: ${esc(it.n)}"><div class="rvc">
  <div class="tag">${it.sup?'Сверхартефакт':it.craft?'Сделано по рецепту':it.r?'Артефакт':'Находка'}${h?' · '+esc(h.name):''}</div>
  <div class="rvi"><svg class="rvic" aria-hidden="true"><use href="#${it.card?ZT[CARDS[it.card].t][1]:'i-art'}"/></svg>${aimg('item-'+g.id,'rvimg','',1)}</div><h2>${esc(it.n)}</h2>
  <p class="rvb">${it.sl?esc(SLN[it.sl])+' · ':''}<b>${esc(bstr(it))}</b></p>
  ${clsStr(it)?`<p class="clsb">${esc(clsStr(it))}${h&&it.cls===h.arch?' — это ваше призвание!':''}</p>`:''}
  ${it.set?`<p class="setb">${esc(setStr(it))}${h?' · надето частей: '+(setCnt(h)[it.set]||0):''}</p>`:''}${it.d?`<p class="small">${esc(it.d)}</p>`:''}${it.fx?`<p class="small">${esc(it.fx)}</p>`:''}
  ${c?`<p class="small mut">Карта в бою, пока вещь надета:</p><div class="rvcard">${cardHTML(it.card,0,h||roster[0],null,false)}</div>`:''}
  <p class="small mut">${g.wear?'Надето сразу — место было свободно.':cur?'Сейчас на этом месте: '+esc(cur.n)+' ('+esc(bstr(cur))+'). Новая вещь лежит в рюкзаке.':'Лежит в рюкзаке.'}</p>
  <div class="ctl2">${mine&&inBag&&it.sl?'<button class="btn" data-a="goteq">Надеть сейчас</button>':''}<button class="btn pri" data-a="gotok">${UI.got.length>1?'Дальше ('+(UI.got.length-1)+')':'Отлично'}</button></div></div></div>`}
function renderReveal(){let el=document.getElementById('reveal');if(!el){el=document.createElement('div');el.id='reveal';document.body.appendChild(el)}const html=revealHTML();if(el.dataset.k!==html){el.innerHTML=html;el.dataset.k=html}}
// Прокрутка не прыгает наверх после нажатия: запоминаем её до перерисовки и возвращаем, если экран и окно те же.
const SCRL=['#app','#sheet .sh','.dock','.hand2:not(.fhand)','.tlog','.rvc'];
function scrollKey(){const S=$('#sheet .sh');return UI.scr+'|'+(S?S.dataset.k||'':'')}
function scrollSave(){const o={key:scrollKey(),v:[]};for(const q of SCRL)document.querySelectorAll(q).forEach((el,i)=>{if(el.scrollTop||el.scrollLeft)o.v.push([q,i,el.scrollTop,el.scrollLeft])});return o}
function scrollRestore(o){if(!o||!o.v.length||scrollKey()!==o.key)return;for(const[q,i,t,l]of o.v){const el=document.querySelectorAll(q)[i];if(el){el.scrollTop=t;el.scrollLeft=l}}}
// текст не помещается даже с переносом (длинное слово, узкая кнопка) — уменьшаем шрифт до 11px
function fitText(){document.querySelectorAll('.btn,.opt,.chip,.phb li,.lc b').forEach(el=>{if(!el.offsetParent)return;el.style.fontSize='';
 let n=0,fs=parseFloat(getComputedStyle(el).fontSize);while(n<8&&fs>11&&(el.scrollWidth>el.clientWidth+1)){fs-=1;el.style.fontSize=fs+'px';el.classList.add('fit');n++}})}
let fitRaf=0;const fitSoon=()=>{cancelAnimationFrame(fitRaf);fitRaf=requestAnimationFrame(fitText)};
window.addEventListener('resize',fitSoon);
function render(){const sv=scrollSave();renderCore();scrollRestore(sv);fitSoon()}
function renderCore(){
 if(UI.scr==='game'&&G)renderGame();
 else if(UI.scr==='end'&&UI.end)renderEnd();
 else if(UI.scr==='room'&&online())renderRoom();
 else{UI.scr='home';if(online()){UI.mode='local';G=fixG(LS.get(KG,null))}renderHome()}
 renderSheet();renderReveal();if(UI.scr==='game'&&G&&G.trip)tripShow();if(G&&G.fight&&UI.scr==='game')requestAnimationFrame(runFx)}
function toLocal(){UI.mode='local';G=fixG(LS.get(KG,null));UI.sheet=null;UI.hideEnc=null}
function toRoomMode(){UI.mode='online';G=NET.room&&NET.room.code===NET.code?NET.room.G:null;UI.sheet=null;UI.hideEnc=null}

