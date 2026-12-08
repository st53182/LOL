// Туманный Компас — то, что живёт дольше одной экспедиции и между игроками:
// сезон из четырёх экспедиций (мир помнит исход), тайные цели игроков, спутники с характером.

/* ---------- сезон: мир помнит исход ---------- */
// У героя hero.cmp = {s: сезон, n: сыграно экспедиций в сезоне, h: исходы по порядку, wt: имена часовых у Врат}.
// Отряд играет в мире героя, который прошёл в сезоне дальше всех.
const SEASON_N=4;
function cleanCmp(c){if(!c||typeof c!=='object')return{s:1,n:0,h:[],wt:[]};const ok=['win','lull','watch','escape'];
 return{s:int(c.s,1,999,1),n:int(c.n,0,SEASON_N-1,0),h:(Array.isArray(c.h)?c.h:[]).filter(x=>ok.includes(x)).slice(-SEASON_N),wt:(Array.isArray(c.wt)?c.wt:[]).map(x=>String(x).slice(0,18)).slice(0,6)}}
function campOf(heroes){let best=null;for(const h of heroes){const c=cleanCmp(h.cmp);if(!best||c.s*10+c.n>best.s*10+best.n)best=c}
 const wt=[...new Set(heroes.flatMap(h=>cleanCmp(h.cmp).s===best.s?cleanCmp(h.cmp).wt:[]))].slice(0,6);return{...best,wt}}
const campLast=()=>G&&G.camp&&G.camp.n>0?G.camp.h[G.camp.h.length-1]:null;
const CAMP_FX={win:'Колосс ушёл, туман поредел, но снизу поднимается то, что он сторожил: враги сильнее, а туман наступает реже.',
 lull:'Консорциум не простил колыбельную: он настроен против отряда, зато старатели помнят вас добром.',
 watch:'Часовой у Врат помнит вас: Голоса 1931 доверяют отряду, а у Врат можно петь вместе с ним.',escape:'Прошлая экспедиция ушла по маяку, ничего не решив. Мир такой же, как был.'};
function campInit(){G.camp=campOf(G.heroes);const L=campLast();
 if(L==='win'){revealRandom(6);G.camp.fogN=5;G.camp.hard=1}
 if(L==='lull'){G.rep.comp=-2;G.rep.set=1}
 if(L==='watch'){G.rep.v31=2}}
const wtName=()=>G&&G.camp&&G.camp.wt.length?G.camp.wt.join(' и '):'';
function campLine(){const c=G.camp;if(!c)return'';const L=campLast();let t='Сезон '+c.s+', экспедиция '+(c.n+1)+' из '+SEASON_N+'. ';
 if(L==='win')t+='Колосс ушёл, и туман поредел. Но с тех пор по ночам из-под земли слышно, как что-то ворочается, а звери выходят из логов злее, чем были. Консорциум называет это «побочным эффектом». ';
 else if(L==='lull')t+='После прошлой экспедиции Консорциум внёс ваш отряд в список нежелательных. Кросс говорит сухо, как с подрядчиками, которым не доверяют. ';
 else if(L==='watch')t+='У Врат по-прежнему сидит каменная фигура — '+wtName()+'. Безликие оставляют у её ног зажжённые фонари. ';
 else if(L==='escape')t+='Прошлая экспедиция ушла по маяку, ничего не решив. «Второго шанса у вас может не быть», — говорит Кросс. ';
 else if(c.wt.length)t+='У Врат по-прежнему сидит каменная фигура — '+wtName()+'. ';
 return t}
const SEASON_T={win:'Колосс проснулся',lull:'Колосс уснул снова',watch:'У Врат встал часовой',escape:'Отряд ушёл по маяку'};
function seasonEnd(h){const n=k=>h.filter(x=>x===k).length;
 if(n('watch')>=2)return'За один сезон у Врат встали несколько часовых. Туман больше не смыкается над долиной до конца: он стоит рядом, как пёс у ног хозяина. Люди за стеной живут тихо и не зажигают лишнего света.';
 if(n('win')>n('lull'))return'Сезон кончился тем, что туман ушёл. Консорциум тянет за стену линии электропередачи. А глубоко под землёй что-то научилось различать шаги и с каждым месяцем слушает внимательнее.';
 if(n('lull')>n('win'))return'Сезон кончился тем, что туман остался. Консорциум свернул экспедиции и подал в суд на всех, кто в них ходил. Старатели живут, как жили, а Безликие стоят на постах и смотрят наружу.';
 return'Сезон кончился ничем — и это тоже выбор. Врата стоят, туман дышит, и решать придётся тем, кто придёт следом.'}
function campFin(res){const c=G.camp||campOf(G.heroes);if(!['win','lull','watch','escape'].includes(res))return{cmp:null,season:null};
 const h=[...c.h,res].slice(-SEASON_N),wt=res==='watch'&&G.watch?[...c.wt,(G.heroes.find(x=>x.id===G.watch)||{}).name].filter(Boolean):c.wt;
 if(c.n+1>=SEASON_N)return{cmp:{s:c.s+1,n:0,h:[],wt:[]},season:{s:c.s,h,text:seasonEnd(h)}};
 return{cmp:{s:c.s,n:c.n+1,h,wt},season:null}}

/* ---------- тайные цели ---------- */
// В отряде из двух и больше героев у каждого своя тайная цель. Цели могут спорить друг с другом.
const AG=[
 {n:'Контракт Консорциума',d:'Вы тайно подписали контракт: экспедиция должна кончиться пробуждением Колосса.',ok:res=>res==='win'},
 {n:'Колыбельная',d:'Вы знаете, что внизу. Экспедиция должна кончиться колыбельной: Колосс спит дальше.',ok:res=>res==='lull'},
 {n:'Зов поста',d:'Вас тянет к Вратам. Кто-то из отряда должен остаться часовым — может быть, вы.',ok:res=>res==='watch'},
 {n:'Домой живыми',d:'Дома ждут. Вернитесь по Радиомаяку или закончите экспедицию, уложившись в ориентир по дням.',ok:res=>res==='escape'||(['win','lull','watch'].includes(res)&&G.day<=G.maxDay)},
 {n:'Свидетель',d:'Вы пишете книгу о Халворсене. К концу у отряда должно быть не меньше 4 страниц его дневника.',ok:()=>G.plot&&G.plot.pg.length>=4},
 {n:'Друг старателей',d:'Вы обещали старателям защиту. К концу их доверие к отряду должно быть 3 и выше.',ok:()=>rep('set')>=3},
 {n:'Человек Кросс',d:'Вы работаете на Диспетчера лично. К концу доверие Консорциума должно быть 3 и выше.',ok:()=>rep('comp')>=3},
 {n:'Хранитель тайны',d:'Ваш дед был в экспедиции 1931 года. К концу Голоса 1931 должны доверять отряду на 3 и выше.',ok:()=>rep('v31')>=3}];
function agInit(){G.ag={};if(G.heroes.length<2)return;const ks=shuffle(AG.map((_,i)=>i));G.heroes.forEach((h,j)=>G.ag[h.id]=ks[j%ks.length])}
function agFin(res){if(!G.ag)return[];return G.heroes.filter(h=>G.ag[h.id]!=null).map(h=>{const k=G.ag[h.id],ok=!!AG[k].ok(res);if(ok){gainXP(h,6,[]);h.gold+=3;h.gain.gold+=3}return{id:h.id,name:h.name,k,ok}})}
// кто смотрит на телефон: по сети — свой герой, на одном телефоне — ходящий
function agHTML(h){if(!G||!G.ag||G.ag[h.id]==null)return'';if(online()&&h.pid!==NET.pid)return'';const A=AG[G.ag[h.id]],open=UI.agOpen===h.id;
 return`<div class="agbox"><b>Тайная цель</b>${open?`<p><b>${esc(A.n)}.</b> ${esc(A.d)}</p><p class="small mut">Выполните её — и в конце получите 6 опыта и 3 золота. Остальные узнают о ней только в эпилоге.</p>`:`<p class="small mut">${online()?'Её видите только вы.':'Убедитесь, что товарищи не смотрят на экран.'}</p>`}<button class="btn" data-a="agshow" data-id="${esc(h.id)}">${open?'Спрятать':'Показать'}</button></div>`}

/* ---------- спутники ---------- */
// Спутник идёт с отрядом (до двух), даёт карту в бой ходящему и +1 к навыку. У каждого свои ценности: нарушите — уйдёт.
const COMP={
 felix:{n:'Феликс, радист',sk:'nav',card:'c_radio',d:'Слышит эфир и пеленгует: +1 к Навигации, в бою — «Вызвать подмогу».',
  leave:()=>rep('v31')<=-2||hasKw('plennik'),why:'«Я видел, что вы сделали с ними. Это были люди». Феликс уходит в туман и не оглядывается.'},
 bruno:{n:'Бруно, бывший боксёр',sk:'surv',card:'smash',d:'Знает каждую тропу: +1 к Выживанию, в бою — «Сокрушить».',
  leave:()=>rep('comp')>=3||hasKw('molchanie'),why:'«Вы теперь работаете на Консорциум. Без меня». Бруно уходит к старателям.'},
 ila:{n:'Ила, лётчица',sk:'stealth',card:'loop',d:'Контрабандистка: +1 к Скрытности, в бою — «Петля над целью».',
  leave:()=>rep('comp')>=3||hasKw('plennik'),why:'«С людьми Кросс я не летаю». Утром гидроплана Илы у берега уже нет.'},
 jonas:{n:'Йонас, механик',sk:'mech',card:'boost',d:'Починит что угодно: +1 к Механике, в бою — «Форсаж».',
  leave:()=>rep('comp')>=2,why:'Йонас слышит по рации, как вы любезничаете с базой, и исчезает ночью: его ищут, и он не хочет, чтобы его сдали.'},
 kross:{n:'Аурелия Кросс, бывший Диспетчер',sk:'pers',card:'analysis',d:'Знает все секреты Консорциума: +1 к Убеждению, в бою — «Сводка данных».',
  leave:()=>rep('comp')<=-3||hasKw('pravda')||hasKw('zapis_pub'),why:'Кросс выходит на связь с базой и диктует ваши координаты. «Простите. Мне есть что терять». Ночью к лагерю идут охотники Консорциума.',betray:1}};
const comps=()=>(G&&Array.isArray(G.comp)?G.comp:[]).filter(k=>COMP[k]);
const compSk=k=>comps().filter(c=>COMP[c].sk===k).length;
function compJoin(k,chips){if(!COMP[k])return;G.comp=comps();if(G.comp.includes(k)||(G.gone||[]).includes(k))return;
 if(G.comp.length>=2){chips&&chips.push({t:COMP[k].n.split(',')[0]+' пошёл бы с вами, но в отряде уже двое спутников',c:''});return}
 G.comp.push(k);chips&&chips.push({t:'В отряде: '+COMP[k].n,c:'s'});log(COMP[k].n+' присоединяется к отряду.')}
function compCheck(){if(!G)return;for(const k of comps()){const C=COMP[k];if(!C.leave())continue;G.comp=comps().filter(x=>x!==k);G.gone=[...(G.gone||[]),k];log(C.why);toast(C.n.split(',')[0]+' уходит из отряда');
  if(C.betray){const h=act(),c=nbrs(h.pos).filter(i=>['none','event','dialog'].includes(G.cells[i].t)&&!G.cells[i].done&&G.cells[i].dil==null&&G.cells[i].sq==null&&!G.cells[i].gq),dk=4;if(c.length){Object.assign(G.cells[c[0]],{t:'danger',k:dk,done:false,wk:undefined});delete G.cells[c[0]].wk}}}}
function compDismiss(k){if(!myTurn())return;G.comp=comps().filter(x=>x!==k);G.gone=[...(G.gone||[]),k];log(COMP[k].n+' отпущен и уходит своей дорогой.');commit();render()}
function compJournal(){const L=comps();const g=(G.gone||[]).filter(k=>COMP[k]);if(!L.length&&!g.length)return'';
 return`<h3 class="h3">Спутники</h3><p class="small mut">До двух спутников. Каждый даёт ходящему +1 к навыку и карту в бою. Пойдёте против их ценностей — уйдут.</p><div class="items">${L.map(k=>`<div class="item"><div style="flex:1"><b>${esc(COMP[k].n)}</b><div class="small mut">${esc(COMP[k].d)}</div></div>${myTurn()?`<button class="btn" data-a="compdis" data-k="${k}">Отпустить</button>`:''}</div>`).join('')}${g.map(k=>`<div class="item"><div><b class="mut">${esc(COMP[k].n)}</b><div class="small mut">Ушёл из отряда.</div></div></div>`).join('')}</div>`}
