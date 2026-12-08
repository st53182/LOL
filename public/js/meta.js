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

/* ---------- ночь и свет ---------- */
// Каждую ночь фонарь вне лагеря сжигает 1 керосин. Без света ночь стоит 2 рассудка: в туман без фонаря уходят те, кто потом теряет лицо.
const OIL_START=3,OIL_MAX=6;
const safeCell=h=>{const cs=here(h)?G.cells:G.maps&&G.maps[h.map]&&G.maps[h.map].cells;const c=cs&&cs[h.pos];return!!c&&['camp','start','trade'].includes(c.t)};
const NIGHT=[
 {x:'Ночью кто-то ходит вокруг палаток. Шаги останавливаются у каждой — и идут дальше. Утром следов нет.'},
 {x:'Под утро рация включается сама и шёпотом диктует координаты. Это координаты вашего лагеря.',all:{sn:-1}},
 {x:'Одному из вас снится, что он стоит у Врат и смотрит наружу. Утром у него затекли ноги, будто он простоял всю ночь.',one:{sn:-1}},
 {x:'Фонари гаснут разом, на одну долгую секунду. В темноте все слышат дыхание — одно на всех, медленное и огромное.',all:{sn:-1}},
 {x:'К костру выходит лис и садится рядом, как собака. Он смотрит в туман и тихо рычит до самого рассвета. С ним почему-то спокойнее.',all:{sn:1}},
 {x:'Далеко в тумане кто-то поёт. Мелодия та же, что у бродячих музыкантов, а слова другие, и их никто не может повторить.'},
 {x:'На камне у лагеря кто-то оставил подарок: жестянку с керосином и коробок спичек. Никто не видел, кто это был.',one:{oil:2}},
 {x:'Небо проясняется на час. Звёзды не те. Тот, кто разбирается в небе, долго считает, а потом молча убирает блокнот.'},
 {x:'Вы просыпаетесь оттого, что весь отряд стоит у края лагеря и смотрит в туман. Никто не помнит, как встал.',all:{sn:-1}},
 {x:'Тихая ночь. Такие тоже бывают. Вы спите крепко и просыпаетесь отдохнувшими.',all:{sn:1,hp:1}}];
function nightFall(){if(G.tut)return;const ch=[],P=NIGHT[Math.floor(Math.random()*NIGHT.length)];
 for(const h of G.heroes){const out=[];if(safeCell(h)){out.push({t:'ночует в укрытии',c:'g'})}
  else if((h.oil||0)>0){h.oil--;out.push({t:'фонарь: −1 керосин, осталось '+h.oil,c:''})}
  else{snAdd(h,-2,out);out.unshift({t:'ночь без света',c:'b'})}
  ch.push({n:h.name,c:out})}
 const one=G.heroes[Math.floor(Math.random()*G.heroes.length)];
 if(P.all)G.heroes.forEach(h=>{const o=[];nightFx(h,P.all,o);ch.find(x=>x.n===h.name).c.push(...o)});
 if(P.one){const o=[];nightFx(one,P.one,o);ch.find(x=>x.n===one.name).c.push(...o)}
 let x=P.x;if(rep('v31')<=-2){x+=' На рассвете у палаток — следы босых ног, много. Безликие подходили близко.';G.heroes.forEach(h=>{const o=[];snAdd(h,-1,o);ch.find(z=>z.n===h.name).c.push(...o)})}
 if(campLast()==='win')x+=' И всю ночь под землёй что-то ворочается — то, что раньше сторожил Колосс.';
 G.night={d:G.day,x,ch:ch.map(z=>({n:z.n,c:z.c.slice(0,4)}))};log('Ночь перед днём '+G.day+'. '+P.x)}
function nightFx(h,r,out){if(r.sn)snAdd(h,r.sn,out);if(r.hp){h.hp=Math.min(hpMax(h),h.hp+r.hp)}if(r.oil){h.oil=Math.min(OIL_MAX,(h.oil||0)+r.oil);out.push({t:'+'+r.oil+' керосин',c:'g'})}}
function nightUnseen(){const N=G&&G.night;if(!N)return false;const s=LS.get('tk.night',{});return!(s.seed===G.seed&&s.d>=N.d)}
function nightSeen(){LS.set('tk.night',{seed:G.seed,d:G.night.d});render()}
function nightHTML(){const N=G.night;return`<div class="tag">Ночь перед днём ${N.d}</div><h2>Ночь</h2><p>${esc(N.x)}</p>
 ${N.ch.map(z=>`<div class="small"><b>${esc(z.n)}</b>: ${z.c.map(c=>`<span class="chip ${['g','b','s'].includes(c.c)?c.c:''}">${esc(c.t)}</span>`).join(' ')}</div>`).join('')}
 <p class="small mut">Вне лагеря фонарь сжигает 1 керосин за ночь. Без света ночь стоит 2 рассудка. Керосин продают в факториях и в лагере.</p>
 <button class="btn pri" data-a="nightok" style="width:100%">Утро</button>`}
function cleanNight(n){if(!n||typeof n!=='object')return null;return{d:int(n.d,1,999,1),x:String(n.x||'').slice(0,600),ch:(Array.isArray(n.ch)?n.ch:[]).slice(0,4).map(z=>({n:String(z&&z.n||'').slice(0,18),c:(Array.isArray(z&&z.c)?z.c:[]).slice(0,5).map(c=>({t:String(c&&c.t||'').slice(0,60),c:['g','b','s'].includes(c&&c.c)?c.c:''}))}))}}

/* ---------- опасная местность ---------- */
// Горы, болота, барханы и вода требуют снаряжения или навыка. Без них каждый вход стоит здоровья (а трясина — и рассудка).
const HAZ={2:{it:['rope','crampons','gauntlet','silkwings'],sk:'climb',r:{hp:-2},x:'Осыпи и обрывы: без верёвки, кошек или ледоруба вы сбиваете ноги в кровь.'},
 4:{it:['boots','kelpboots'],sk:'surv',r:{hp:-1,sn:-1},x:'Трясина тянет вниз и шепчет. Без болотных сапог выбираться тяжело и страшно.'},
 7:{it:['hat','goggles','poncho'],sk:'surv',r:{hp:-2},x:'Зной и песок в глазах: без шляпы, очков или плаща барханы выжимают силы.'},
 5:{it:['boots','kelpboots','rope'],sk:'surv',r:{hp:-1},x:'Ледяная вода по пояс: без сапог или верёвки переправа даётся дорого.'},
 8:{it:['kelpboots','nacreshield','rope'],sk:'nav',r:{hp:-1},x:'Холодные течения между островами сносят с ног: без снаряжения или навигации тяжело.'}};
const hazOf=c=>c&&HAZ[c.tr];
const hazSafe=(h,Z)=>Z.it.some(id=>owned(h,id))||skillOf(h,Z.sk)>=1;
function hazHint(c){const Z=hazOf(c);if(!Z)return'';const h=act();return hazSafe(h,Z)?' Местность трудная, но у '+h.name+' есть всё нужное.':' Трудная местность: '+Z.it.map(id=>IT[id].n.toLowerCase()).join(', ')+' или навык «'+SKN[Z.sk]+'» — иначе каждый вход стоит '+(-Z.r.hp)+' здоровья'+(Z.r.sn?' и '+(-Z.r.sn)+' рассудка':'')+'.'}
function hazEnter(h,i){const c=G.cells[i],Z=hazOf(c);if(!Z||hazSafe(h,Z)||['start','camp','gate'].includes(c.t))return false;
 const out=apply(h,Z.r);log(h.name+': '+Z.x);toast(TER[c.tr].n+': '+out.map(x=>x.t).join(', '));if(h.hp<=0){checkDown(h);actDone();return true}return false}

/* ---------- летопись отряда ---------- */
// Каждая законченная экспедиция оставляет запись у героев отряда (до 12). Запись можно открыть ссылкой /c/<id>.
const chronKey=(seed,res)=>String(seed)+':'+res;
function chronEntry(F,seed){const T=END_T[F.res]||END_T.quit,epi=F.epi&&F.epi.text?F.epi:null;
 return{id:chronKey(seed,F.res),t:epi&&epi.title||T[0],x:epi?epi.text:[T[1],...epiLines(F)].join(' '),res:F.res,days:F.day,season:F.camp?'Сезон '+F.camp.s+', экспедиция '+(F.camp.n+1):'',
  party:F.heroes.map(h=>({name:h.name,calling:ARCH[h.arch]?ARCH[h.arch].n:''})),d:new Date().toISOString().slice(0,10),sh:null}}
function cleanChron(a){return(Array.isArray(a)?a:[]).slice(0,12).filter(e=>e&&typeof e==='object').map(e=>({id:String(e.id||'').slice(0,40),t:String(e.t||'').slice(0,80),x:String(e.x||'').slice(0,3000),
 res:String(e.res||'quit').slice(0,8),days:int(e.days,1,999,1),season:String(e.season||'').slice(0,40),party:(Array.isArray(e.party)?e.party:[]).slice(0,4).map(p=>({name:String(p&&p.name||'').slice(0,18),calling:String(p&&p.calling||'').slice(0,20)})),
 d:String(e.d||'').slice(0,10),sh:/^[a-f0-9]{10}$/.test(e.sh||'')?e.sh:null}))}
// новый эпилог от летописца заменяет черновик в записях героев
function chronUpdate(seed,F){const key=chronKey(seed,F.res);let ch=false;for(const r of roster)for(const e of r.chron||[])if(e.id===key&&F.epi){e.t=F.epi.title||e.t;e.x=F.epi.text;e.sh=null;ch=true}if(ch)saveR()}
function chronAll(){const m=new Map();for(const r of roster)for(const e of r.chron||[])if(!m.has(e.id))m.set(e.id,e);return[...m.values()].sort((a,b)=>b.d.localeCompare(a.d))}
function chronHome(){const L=chronAll();if(!L.length)return'';
 return`<section class="chron"><h2>Летопись отряда</h2><div class="items">${L.slice(0,6).map(e=>`<button class="item opt" data-a="chron" data-id="${esc(e.id)}"><div style="flex:1;text-align:left"><b>${esc(e.t)}</b><div class="small mut">${esc(e.d)} · ${esc(e.party.map(p=>p.name).join(', '))} · дней ${e.days}</div></div></button>`).join('')}</div></section>`}
function chronHTML(id){const e=chronAll().find(x=>x.id===id);if(!e)return'';
 return`<div class="tag">Летопись · ${esc(e.season||e.d)}</div><h2>${esc(e.t)}</h2><p class="small mut">${esc(e.party.map(p=>p.name+' ('+p.calling+')').join(', '))} · дней в тумане: ${e.days}</p><p class="epi">${esc(e.x)}</p>
 <div class="ctl2"><button class="btn pri" data-a="chshare" data-id="${esc(e.id)}">Поделиться ссылкой</button><button class="btn" data-a="close">Закрыть</button></div>`}
async function chronShare(id,E){let e=id?chronAll().find(x=>x.id===id):null;if(!e&&E)e=chronEntry(E,E.seed);if(!e)return;
 try{if(!e.sh){const r=await fetch('/api/chron',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(e)});const j=await r.json();if(!r.ok||!j.id)throw new Error(j.error||'');e.sh=j.id;if(id)saveR()}
  const url=location.origin+'/c/'+e.sh;
  if(navigator.share){try{await navigator.share({title:e.t,text:'Летопись экспедиции «Туманный Компас»',url});return}catch(x){if(x&&x.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);toast('Ссылка скопирована: '+url)}catch(x){prompt('Ссылка на летопись:',url)}}
 catch(x){toast('Не удалось сохранить летопись'+(x.message?': '+x.message:''))}}

/* ---------- пролог-обучение ---------- */
// Короткая экспедиция одним героем: встреча с проверкой, лёгкий бой, тяжёлый выбор. Подсказки ведут по шагам, прогресс не сохраняется.
function tutStart(){if(online()||localGame())return;const h0=roster.find(h=>UI.sel.includes(h.id)&&!h.watch)||roster.find(h=>!h.watch);if(!h0){toast('Нужен герой');return}
 makeGame([{hero:h0}],9001,'short');G.enc=null;G.plot.act=1;const s=G.start;
 const bad=['start','gate','qg','qs','obs','beacon','trade','totem','airship','sub','secret'],ok=i=>i!==s&&!bad.includes(G.cells[i].t),all=G.cells.map((_,i)=>i);
 const a=nbrs(s).find(ok),b=all.find(i=>ok(i)&&i!==a&&dist(i,s)===2&&dist(i,a)===1)??all.find(i=>ok(i)&&i!==a&&dist(i,s)===2),c=all.find(i=>ok(i)&&i!==a&&i!==b&&dist(i,b)>=2&&dist(i,s)<=4);
 const reset=i=>{const x=G.cells[i];for(const k of ['wk','gq','sq','sr','dil','clue','relic','gf','ez','woke'])delete x[k];x.rev=true;x.done=false};
 [a,b,c].forEach(reset);Object.assign(G.cells[a],{t:'dialog',k:4});Object.assign(G.cells[b],{t:'danger',k:0});Object.assign(G.cells[c],{t:'event',k:0,dil:0});
 G.tut={a,b,c};commit();render();toast('Обучение: следуйте подсказкам внизу экрана')}
const tutTarget=()=>{if(!G||!G.tut)return null;const{a,b,c}=G.tut;return!G.cells[a].done?a:!G.cells[b].done?b:!G.cells[c].done?c:-1};
function tutTip(){if(!G||!G.tut||G.enc||G.fight)return'';const t=tutTarget(),h=act(),ph=phase();let x;
 if(t<0)return`<div class="tutb"><b>Обучение пройдено</b><span class="small">Дальше всё как в настоящей экспедиции: печати у Врат, три акта сюжета, дневник 1931 года, рассудок, керосин на ночь и отношения с тремя сторонами. Всё это есть в журнале (меню → «Летопись и задания»).</span><button class="btn pri" data-a="tutend">Завершить обучение</button></div>`;
 const nm=num(t);
 if(ph==='event')x='Ход начинается с события дня. Прочитайте его и закройте окно.';
 else if(ph==='move')x=t===G.tut.a?'Шаг 1 из 3. Нажмите на подсвеченную клетку '+nm+' рядом с лагерем — там встреча, — и выберите «Идти сюда».':t===G.tut.b?'Шаг 2 из 3. На клетке '+nm+' опасность: там бой на картах. За один шаг можно пройти до двух клеток.':'Шаг 3 из 3. Дойдите до клетки '+nm+': там тяжёлый выбор.';
 else if(ph==='act'&&h.pos===t)x=t===G.tut.a?'Нажмите «Исследовать». Варианты с процентом — проверка: кубик плюс характеристика, навык и вещи против сложности.':t===G.tut.b?'Нажмите «Исследовать» — начнётся бой. Выберите карту, затем цель. Закройте все зоны врага: атаку — уроном, защиту — бронёй, приём — приёмами. Людей и мертвецов можно уговорить кнопкой «Говорить».':'Нажмите «Исследовать». У дилемм нет правильного ответа: каждый вариант чего-то стоит — рассудка, здоровья или доверия старателей, Консорциума и Голосов 1931.';
 else if(ph==='act')x='Здесь можно сделать ещё шаг или отдохнуть. Или сразу нажмите «Закончить ход».';
 else x='Действие сделано. Нажмите «Закончить ход»: ход перейдёт дальше, а в одиночной игре начнётся новый день. Ночью вне лагеря фонарь сжигает керосин.';
 return`<div class="tutb"><b>Обучение</b><span class="small">${esc(x)}</span></div>`}
function tutEnd(){G=null;LS.del(KG);UI.scr='home';UI.sheet=null;toast('Обучение пройдено. Соберите отряд и отправляйтесь в туман');render()}
