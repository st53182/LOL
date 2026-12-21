// Туманный Компас — ход героя из трёх частей.
// 1) Событие дня: случайное, хорошее, плохое или с выбором; касается героя, товарища или всего отряда.
// 2) Шаг на соседнюю клетку или остаться. Шаг на опасность — засада, бой начинается сразу.
// 3) Исследовать клетку, сделать ещё шаг, отдохнуть или закончить ход.
// G.ph = {s:'event'|'move'|'act'|'extra', noX}; G.tev — текущее событие дня.
const PH=['event','move','act','extra','done'];
const phase=()=>G&&G.ph&&PH.includes(G.ph.s)?G.ph.s:'move';
// куда можно пойти: на шаге хода — до двух клеток, «ещё шаг» — на одну
const reachOf=h=>phase()==='move'?G.cells.map((_,i)=>i).filter(i=>i!==h.pos&&dist(i,h.pos)<=2):nbrs(h.pos);
const canStep=()=>myTurn()&&!G.enc&&!G.fight&&!G.tev&&(phase()==='move'||phase()==='extra');
const tevKey=()=>G&&G.tev?[G.day,G.turn,G.tev.i,G.tev.phase].join('.'):'';

function startTurn(){G.ph={s:'event',noX:0};G.tev=rollTev();wakeCheck();compCheck();plotCheck()}
function rollTev(){let i;do{i=Math.floor(Math.random()*TEV.length)}while(TEV.length>1&&i===G.lastTev);G.lastTev=i;const T=TEV[i];
 let who=G.turn;if(T.who==='mate'){const o=G.heroes.map((x,j)=>j).filter(j=>j!==G.turn);if(o.length)who=o[Math.floor(Math.random()*o.length)]}
 if(T.who==='all')who=-1;
 const e={i,who,phase:T.k==='choice'?'pick':'res',chips:[],x:''};
 if(T.k!=='choice')tevApply(e,T,T.r);
 return e}
// туман возвращается на открытые, но не исследованные клетки вдали от героев
function fogBack(n){const keep=new Set(['start','gate','camp','qg','qs']);
 const list=shuffle(G.cells.map((c,i)=>c.rev&&!c.done&&!keep.has(c.t)&&!G.heroes.some(h=>here(h)&&dist(h.pos,i)<=1)?i:-1).filter(i=>i>=0)).slice(0,n);
 list.forEach(i=>G.cells[i].rev=false);return list.length}
function tevApply(e,T,r){const list=e.who<0?G.heroes:[G.heroes[e.who]||act()];r=r?{...r}:{};const ini=r.ini||0;delete r.ini;
 for(const h of list){const ch=apply(h,r);if(h.hp<1)h.hp=1;
  if(ini){const b=h.ini||0;h.ini=Math.max(0,Math.min(iniMax(h),b+ini));if(h.ini!==b)ch.push({t:(ini>0?'+':'−')+Math.abs(h.ini-b)+' инициатива',c:ini>0?'g':'b'});else if(ini>0)ch.push({t:'Инициатива и так полна',c:''})}
  if(list.length>1||h!==act())ch.forEach(c=>c.t=h.name+': '+c.t);e.chips.push(...ch)}
 if(T.fog){const n=fogBack(T.fog);e.chips.push(n?{t:'Туман скрыл '+n+' кл.',c:'b'}:{t:'Туман прошёл стороной',c:''})}
 if(T.noX){G.ph.noX=1;e.chips.push({t:'В этот ход без лишнего шага',c:'b'})}}
function tevChoose(k){const e=G.tev,T=e&&TEV[e.i],o=T&&T.o&&T.o[k],h=act();if(!o||e.phase!=='pick'||(o.cost&&h.gold<o.cost))return;
 let ok=true,roll=null;if(o.s){roll=1+Math.floor(Math.random()*6);ok=roll+h.stats[o.s]+bonus(h,o.s)[0]+skillOf(h,o.sk)>=o.dc;rollNote(h,roll,ok,TEV[e.i].t||'событие дня')}
 if(o.cost){h.gold-=o.cost;h.gain.gold-=o.cost}
 const res=ok?o.win:(o.fail||o.win);e.x=res.x;e.roll=roll;e.ok=ok;e.l=o.l;e.s=o.s||null;
 tevApply(e,{},res.r);if(ok&&o.sk&&o.s)practice(h,o.sk,e.chips);
 e.phase='res';log(h.name+' · '+T.t+': '+(o.s?(ok?'успех':'неудача'):o.l.toLowerCase())+'.');commit();render()}
function tevDone(){if(!G.tev||G.tev.phase!=='res')return;const T=TEV[G.tev.i];if(T.k!=='choice')log(act().name+' · '+T.t+'.');G.tev=null;G.ph.s='move';commit();render()}
function cleanTev(t,n){if(!t||typeof t!=='object')return null;
 return{i:int(t.i,0,TEV.length-1,0),who:int(t.who,-1,n-1,-1),phase:t.phase==='pick'?'pick':'res',x:String(t.x||'').slice(0,300),l:String(t.l||'').slice(0,80),
  roll:t.roll==null?null:int(t.roll,1,6,1),ok:!!t.ok,s:ST.includes(t.s)?t.s:null,
  chips:(Array.isArray(t.chips)?t.chips:[]).slice(0,12).map(c=>({t:String(c&&c.t||'').slice(0,80),c:['g','b','s'].includes(c&&c.c)?c.c:''}))}}
const TEV_K={good:['Удача','#3ad0c0','i-art'],bad:['Невзгода','#ff7a5a','i-danger'],choice:['Выбор','#f2c14e','i-riddle']};
function tevHTML(){const e=G.tev,T=TEV[e.i],h=act(),mine=myTurn(),K=TEV_K[T.k];
 const whoT=e.who<0?'Касается всего отряда':G.heroes[e.who]&&G.heroes[e.who]!==h?'Касается: '+G.heroes[e.who].name:'Касается: '+h.name;
 const head=`<div class="tevh" style="--tc:${K[1]}"><svg><use href="#${K[2]}"/></svg><div><div class="tag">Шаг 1 из 3 · событие дня · ${K[0]}</div><h2>${esc(T.t)}</h2></div></div><p>${esc(T.x)}</p><p class="small mut">${esc(whoT)}</p>`+(mine?tipHTML('tev'):'');
 const hide=mine?'':'<button class="btn" data-a="hidetev" style="width:100%;margin-top:8px">Смотреть карту</button>';
 if(e.phase==='pick')return head+`<div class="opts">${T.o.map((o,k)=>{let ch='';if(o.s)ch=`${SN[o.s]}${o.sk?' · '+SKN[o.sk]:''} · сл. ${o.dc}<br><b>${Math.round(chance(h,o.s,o.dc,o.sk,0)*100)}%</b>`;else if(o.cost)ch=`<b>${o.cost} зол.</b>`;
  const dis=!mine||(o.cost&&h.gold<o.cost);return`<button class="opt" data-a="tevopt" data-k="${k}" ${dis?'disabled':''}><span>${esc(o.l)}</span>${ch?`<span class="ch">${ch}</span>`:''}</button>`}).join('')}</div>${mine?'':`<p class="small mut">Выбирает ${esc(h.name)}.</p>`}${hide}`;
 return head+(e.l?`<p class="mut">${esc(e.l)}${e.roll?' · кубик '+e.roll+(e.ok?' — успех':' — неудача'):''}</p>`:'')+(e.x?`<p>${esc(e.x)}</p>`:'')+
  (e.chips.length?`<div class="chips">${e.chips.map(c=>`<span class="chip ${c.c}">${esc(c.t)}</span>`).join('')}</div>`:'')+
  (mine?`<div class="ctl2"><button class="btn pri" data-a="tevok">Дальше: шаг по карте</button></div>`:`<p class="small mut">Ждём, пока ${esc(h.name)} продолжит.</p>`)+hide}
// полоска трёх шагов хода в нижней панели
function phaseBar(){const s=phase(),i=G.tev||s==='event'?0:s==='move'?1:s==='done'?3:2;
 return`<ol class="phb" aria-label="Шаги хода">${['Событие','Шаг','Действие'].map((n,k)=>`<li class="${k<i?'ok':k===i?'on':''}">${k+1}. ${n}</li>`).join('')}</ol>`}
function exploreLabel(c){if(c.t==='gate')return'Осмотреть Врата';if(c.t==='airship'||c.t==='sub')return'К машине';if(c.t==='lift')return'К клети';if(c.t==='trade')return'Зайти в факторию';if(c.t==='camp'||c.t==='start')return'Сделать привал';return'Исследовать: '+TY[shownT(c)][0].toLowerCase()}
const canExplore=c=>c.t==='airship'||c.t==='sub'||c.t==='lift'||c.t==='gate'||c.t==='camp'||c.t==='start'||c.t==='trade'||!c.done;
function phaseHint(h){if(G.tev)return'Шаг 1 из 3: событие дня.';const s=phase();
 if(s==='move')return'Шаг 2 из 3: идите на одну-две клетки или останьтесь на месте.';
 if(s==='extra')return'Ещё шаг: выберите соседнюю клетку. После него ход закончится.';
 if(s==='done')return'Ход сделан. Нажмите «Закончить ход», когда будете готовы.';
 return'Шаг 3 из 3: исследуйте клетку, сделайте ещё шаг или отдохните.'}

/* ---------- загадка Спящего и другие пути к победе ---------- */
const hasKey=h=>!!h&&(eqList(h).includes('sleeperkey')||h.inv.includes('sleeperkey'));
const ORD=['1-й','2-й','3-й'];
function obsEnc(){const g=G.gr,leave={l:'Уйти',leave:1};
 if(!g)return{tag:'Обсерватория',col:TY.obs[2],title:'Заброшенная обсерватория',text:'Купол давно провалился, и звёзды смотрят прямо на каменный пол.',opts:[leave]};
 if(g.done)return{tag:'Обсерватория',col:TY.obs[2],title:'Заброшенная обсерватория',text:'Три знака на полу погасли. Ключ Спящего уже нашёл хозяина.',opts:[leave]};
 const known=g.sol.map((s,j)=>g.f[j]?ORD[j]+' — «'+GSYM[s]+'»':null).filter(Boolean);
 return{tag:'Загадка Спящего',col:TY.obs[2],title:'Заброшенная обсерватория',
  text:'Под провалившимся куполом — три пустых гнезда и шесть каменных знаков: '+GSYM.join(', ')+'. Чтобы получить Ключ Спящего, вложите знаки в гнёзда в верном порядке — выберите знак для каждого гнезда. Знаки спрятаны в разных землях: в долине, в пустыне и на островах. '+(known.length?'Вы знаете: '+known.join(', ')+'.':'Вы пока не нашли ни одного.'),obs:1,opts:[{l:'Вглядеться в звёздную карту',s:'mind',sk:'lore',dc:7,hint:1},{l:'Уйти',leave:1}]}}
function beaconEnc(i){const here2=G.heroes.filter(x=>here(x)&&x.pos===i),gold=here2.reduce((s,x)=>s+x.gold,0),all=G.heroes.length;
 const cost=beaconCost(),lock=here2.length<all?'нужен весь отряд: '+here2.length+' из '+all:gold<cost?'нужно '+cost+' золота на всех, есть '+gold:'';
 return{tag:'Другой путь домой',col:TY.beacon[2],title:'Радиомаяк на краю тумана',
  text:'Ржавая мачта радиомаяка, будка с генератором и передатчик под брезентом. Если починить передатчик, по пеленгу прилетит гидроплан. Для этого нужен весь отряд у маяка ('+here2.length+' из '+all+') и '+cost+' золота на горючее (у вас вместе '+gold+')'+(cost>6?' — Консорциум перекрыл вам поставки, горючее у старателей дороже':'')+'. Врата так и останутся закрытыми, зато все вернутся домой.',
  opts:[{l:'Починить передатчик и вызвать гидроплан',s:'mind',sk:'mech',dc:7,beacon:1,fd:0,lock,win:{x:'Сквозь треск пробивается голос пилота: «Вижу ваш сигнал, иду на снижение». Через час гидроплан садится на озеро у маяка.',r:{}},fail:{x:'Искра, дым — лампа передатчика сгорела. Можно попробовать снова.',r:{hp:-1}}},{l:'Уйти',leave:1}]}}
function routesHTML(){const g=G.gr,key=G.heroes.find(hasKey),beacon=G.cells.findIndex(c=>c.t==='beacon');
 const found=g?g.f.filter(Boolean).length:0;
 return`<h3 class="h3">Пути домой</h3><div class="items">
 ${secretsHTML()}
 <div class="item"><div><b>Земли</b><div class="small mut">Дирижабль: ${G.veh&&G.veh.airship?G.veh.airship.hp+' из '+G.veh.airship.max:'—'} · подлодка: ${G.veh&&G.veh.sub?G.veh.sub.hp+' из '+G.veh.sub.max:'—'}. Дирижабль везёт в Пустыню Шёпота, подлодка — к Туманным островам. Ремонт: «${esc(needText(VEH.airship.need))}» и «${esc(needText(VEH.sub.need))}» + золото. Аккумуляторы для подлодки добывают в пустыне. Знаки Спящего разбросаны по трём землям.</div></div></div>
 <div class="item"><div><b>Врата и Страж</b><div class="small mut">${esc(LENS[lenOf(G)].n)} экспедиция: нужно печатей — ${needS()} (сейчас ${G.seals}), у Врат — бой со Стражем Спящего Колосса.</div></div></div>
 <div class="item"><div><b>Ключ Спящего</b><div class="small mut">${!g?'Загадки в этой экспедиции нет.':g.done?'Ключ у героя '+esc(key?key.name:'отряда')+': Врата откроются с одной печатью, а Песнь Ключа может усыпить Стража без боя.':'Найдите три знака на карте (найдено '+found+' из 3) и сложите их в Обсерватории.'}</div>
  ${g?`<div class="chips">${g.sol.map((s,j)=>`<span class="chip ${g.f[j]?'s':''}">${ORD[j]}: ${g.f[j]?GSYM[s]:'?'}</span>`).join('')}</div>`:''}</div></div>
 ${beacon>=0?`<div class="item"><div><b>Радиомаяк</b><div class="small mut">Соберите весь отряд у маяка, 6 золота на горючее и почините передатчик. Гидроплан заберёт всех, но Врата останутся закрытыми — награда меньше.</div></div></div>`:''}</div>`}
function gfNote(i){const c=G.cells[i];if(c.gf==null||!G.gr||!G.gr.f[c.gf])return'';
 return`<div class="gfn"><svg><use href="#i-eye"/></svg><span>Здесь вы нашли знак Спящего: <b>${ORD[c.gf]} — «${esc(GSYM[G.gr.sol[c.gf]])}»</b>. Его место — в Обсерватории.</span></div>`+tipHTML('sign')}

/* ---------- просмотр клетки: что там, без подробностей ---------- */
const PEEK_T={secret:'Здесь раскрывается тайна этой земли.',airship:'Дирижабль: можно починить и улететь в Пустыню Шёпота.',sub:'Подводная лодка: можно починить и уплыть к Туманным островам.',dialog:'Здесь кто-то есть. Кто и чего хочет — узнаете, когда исследуете.',riddle:'Каменная загадка. Ответ придётся искать на месте.',dig:'Место, где стоит покопать.',art:'Что-то лежит здесь и ждёт хозяина.',
 danger:'Здесь опасно. Шаг сюда — засада и бой.',event:'Здесь что-то происходит.',camp:'Метеостанция: отдых, припасы, аптечка.',start:'Базовый лагерь экспедиции.',
 obs:'Обсерватория с загадкой Спящего. Нужны знаки, спрятанные по долине.',none:'Похоже, здесь тихо. Но тишина бывает обманчивой.',trade:'Фактория старателей: купить и продать вещи и ингредиенты.',totem:'Древний тотем. Здесь можно пройти обряд посвящения.',beacon:'Радиомаяк — другой путь домой для всего отряда.',qs:'Место из задания.',qg:'Заказчик задания.'};
function regionName(i){const s=inValley()&&STORY();if(!s||!s.regions||!s.regions.length)return'';const r=regionsOf().find(r=>r.cells.includes(i));const n=r&&(s.regions.find(x=>x.id===r.id)||{}).name;return n||''}
function peekHTML(){const i=UI.peek;if(i==null||!G||!G.cells[i])return'';const c=G.cells[i],h=act(),can=canStep()&&reachOf(h).includes(i);
 const who=G.heroes.filter(x=>here(x)&&x.pos===i).map(x=>x.name);let ty,txt,colr='#8fa3ad',ico='i-event';
 if(!c.rev){ty='Туман';txt='Что скрыто в тумане, не видно. Подойдите ближе.'}
 else{const st=shownT(c),T=TY[st];ty=T[0];colr=T[2];ico=T[1];txt=c.t==='gate'?'Врата Спящего Колосса. Печатей у отряда: '+G.seals+' из '+needS()+'.':c.done&&!['start','camp','gate','obs','beacon'].includes(c.t)?'Здесь уже всё исследовано.':(PEEK_T[st]||'');
  if(c.t==='qg'||c.t==='qs'){const T2=QX(c.q);txt=(c.t==='qg'?'Заказчик задания':'Место задания')+' «'+T2.n+'», буква '+QL[c.q]+'.'+(c.t==='qs'&&G.quests[c.q].step<0?' Сначала возьмите задание у заказчика.':'')}
  if(c.roam&&DNG[c.roam.k])txt+=' Здесь бродит враг: '+DNG[c.roam.k].t.toLowerCase()+'. Зайдёте — бой.';if(c.t==='danger'&&!c.done&&c.lair)txt+=' Логово: враг матёрый, с ним больше подручных, зато добыча богаче — золото и редкая вещь.';if(c.t==='danger'&&!c.done&&c.ez)txt+=' Враг уже ранен.';if(c.woke&&!c.done)txt+=' Здесь что-то изменилось.';txt+=hazHint(c)}
 const reg=c.rev?regionName(i):'',ter=c.rev?TER[c.tr].n:'';
 return`<div class="peek" style="--pc:${colr}" role="dialog" aria-label="Клетка: ${esc(ty)}"><svg><use href="#${ico}"/></svg><div class="pk2"><b>Место ${num(i)} · ${esc(ty)}</b><span class="small mut">${esc([reg,ter].filter(Boolean).join(' · '))}${who.length?' · здесь: '+esc(who.join(', ')):''}</span><span class="small">${esc(txt)}</span></div>
  <div class="pka">${can?`<button class="btn pri" data-a="peekgo">Идти сюда</button>`:''}<button class="btn ghost" data-a="peekx" aria-label="Закрыть">✕</button></div></div>`}

/* ---------- подсказки для новичков: каждая один раз, в нужный момент ---------- */
const TIPS={
 tev:'Каждый ход начинается с события дня. Оно бывает хорошим, плохим или с выбором и иногда задевает товарища или весь отряд.',
 move:'Шаг 2. Нажмите на клетку — увидите, что там, без подробностей. «Идти сюда» или второе нажатие — шаг. Пройти можно до двух клеток, они подсвечены пунктиром. Если на пути опасность — засада. Можно и остаться на месте.',
 act:'Шаг 3. «Исследовать» открывает событие клетки. Вместо этого можно сделать ещё шаг или отдохнуть: +2 здоровья и +1 инициатива. Три пути домой описаны в меню, «Летопись и задания».',
 fight:'За раунд можно сыграть 2 карты; несыгранные остаются в руке, она добирается до 3. Нажмите на карту, затем «Сыграть». «Усилить» тратит выносливость (⚡): числа ×1,5, статусы +1, у некоторых карт — ещё розыгрыш. Враг повержен, когда кончится его здоровье — красные зоны бейте уроном, бирюзовые давите картами защиты. Приём врага объявляется за два хода (плашка над полем): сорвите его — набейте урон по шкале, сыграйте хитрости (+4) или оглушите врага, тогда он пропустит ход. У боссов и в логовах враг меняет стойки: «Шипы», «Глухая оборона», «Ярость» — следующую видно заранее.',
 csel:'Карта защиты: «Броня себе» гасит удары врага в этот ход. «Продавить» — ваш щит теснит его защиту и снимает ей здоровье, но вас не прикроет. Усиление ×1,5 стоит выносливости, она возвращается отдыхом.',
 check:'Проверка: кубик d6 + характеристика + вещи + навык против сложности. Процент на кнопке — ваш шанс. Каждая точка инициативы даёт +2 к броску.',
 loot:'Обыщите место боя: откройте закрытую карту и заберите трофей. Остальные пропадут.',
 sign:'Это знак Спящего. Найдите все три и сложите их в Обсерватории — получите сверхартефакт Ключ Спящего.'};
const tipsCfg=()=>{const t=LS.get('tk.tips',null);return t&&Array.isArray(t.seen)?t:{off:0,seen:[]}};
function tipHTML(id){const t=tipsCfg();if(t.off||t.seen.includes(id)||!TIPS[id])return'';
 return`<div class="tip" role="note"><svg aria-hidden="true"><use href="#i-riddle"/></svg><span>${TIPS[id]}</span><span class="tipb"><button class="btn sm" data-a="tipok" data-id="${id}">Понятно</button><button class="btn ghost sm" data-a="tipsoff">Не показывать</button></span></div>`}
function phaseTip(){if(!myTurn()||G.enc||G.fight||G.tev)return'';const s=phase();return s==='move'?tipHTML('move'):s==='act'?tipHTML('act'):''}

/* ---------- тотемы и посвящения ---------- */
const needText=need=>Object.entries(need).map(([k,n])=>IT[k].n+(n>1?' ×'+n:'')).join(', ');
const hasNeed=(h,need)=>Object.entries(need).every(([k,n])=>h.inv.filter(x=>x===k).length>=n);
function totemEnc(i){const c=G.cells[i],T=TITLES[c.tk],h=act();
 let lock='';if(h.title)lock=h.title===c.tk?'вы уже '+T.n:'у вас уже посвящение: '+TITLES[h.title].n;else if(!hasNeed(h,T.need))lock='нужно принести: '+needText(T.need);
 return{tag:'Тотем · посвящение',col:TY.totem[2],title:T.tot,
  text:T.x+' Тот, кто пройдёт обряд, станет: «'+T.n+'». Это навсегда: карты «'+[T.card,...(T.sp||[])].map(id=>CARDS[id].n).join('», «')+'», умение «'+T.act+'» ('+T.actd+') и дар: '+T.pas+' Подношение: '+needText(T.need)+'. Посвящение у героя может быть только одно.',
  opts:[{l:'Пройти обряд',s:T.s,sk:T.sk,dc:T.dc,rite:c.tk,wd:0,fd:0,lock,win:{x:'Тотем принимает подношение. Мир на миг становится чётким, как в первый день творения, — и вы уже не тот, кем были.',r:{xp:3}},fail:{x:'Обряд сорвался: в глазах темнеет, подношение уцелело. Можно попробовать снова.',r:{hp:-2}}},{l:'Уйти',leave:1}]}}
function titleAct(){const h=act(),T=h.title&&TITLES[h.title];if(!T)return;let msg='';
 if(h.title==='priest'){G.heroes.forEach(x=>{if(here(x)&&dist(x.pos,h.pos)<=1)x.hp=Math.min(hpMax(x),x.hp+3)});msg='проводит обряд исцеления: +3 здоровья всем рядом'}
 else if(h.title==='hunter'){const out=[];apply(h,{ing:'any2'});msg='выслеживает добычу и находит 2 ингредиента'}
 else if(h.title==='storm'){let n=0;G.cells.forEach((c,i)=>{if(!c.rev&&dist(i,h.pos)<=2){c.rev=true;n++}});msg='разгоняет туман: открыто клеток — '+n}
 log(h.name+' '+msg+'.');toast(T.act+': '+msg);actDone()}

/* ---------- ремесло ---------- */
const canCraftHere=h=>{const t=G&&G.cells[h.pos].t;return t==='camp'||t==='start'};
function craftItem(k){const r=RECIPES[k],h=act();if(!r||!canCraftHere(h)||!hasNeed(h,r.need)||(uniqueIt(r.out)&&owned(h,r.out)))return;
 for(const[g,n]of Object.entries(r.need))for(let q=0;q<n;q++)h.inv.splice(h.inv.indexOf(g),1);
 const out=[];addItem(h,r.out,out);log(h.name+' создаёт: '+IT[r.out].n+'.');toast('Создано: '+IT[r.out].n);commit();render()}
function ingChips(h,give){const n={};h.inv.filter(x=>IT[x].ing).forEach(x=>n[x]=(n[x]||0)+1);const k=Object.keys(n);
 return k.length?`<div class="chips">${k.map(x=>give?`<button class="chip chipb" data-a="give" data-k="${h.inv.indexOf(x)}" aria-label="Передать: ${esc(IT[x].n)}">${esc(IT[x].n)} ×${n[x]} ↗</button>`:`<span class="chip">${esc(IT[x].n)} ×${n[x]}</span>`).join('')}</div>`:'<p class="small mut">Ингредиентов нет. Их дают добыча после боя, раскопки и события.</p>'}
function craftHTML(){const h=act(),mine=myTurn(),here=canCraftHere(h);
 return`<div class="tag">Ремесло</div><h2>Рецепты</h2><p class="small mut">Вещи по рецептам сильнее обычных находок. Делать их можно в базовом лагере или на метеостанции, в свой ход — ход на это не тратится. ${here?'<b>Вы у огня: можно мастерить.</b>':'Сейчас вы не у огня.'}</p>
 <h3 class="h3">Ингредиенты ${esc(h.name)}</h3>${ingChips(h)}
 <div class="items">${RECIPES.map((r,k)=>{const it=IT[r.out],have=hasNeed(h,r.need),dup=uniqueIt(r.out)&&owned(h,r.out);
  const need=Object.entries(r.need).map(([g,n])=>{const c=h.inv.filter(x=>x===g).length;return`<span class="chip ${c>=n?'g':''}">${esc(IT[g].n)} ${c}/${n}</span>`}).join('');
  return`<div class="item ${it.r?'r':''}">${aimg('item-'+r.out,'iico')}<div style="flex:1"><b>${esc(it.n)}</b><div class="small mut">${it.sl?SLN[it.sl]+' · '+bstr(it):'расходник: +'+it.use+' здоровья'}${it.card?' · карта «'+esc(CARDS[it.card].n)+'»: '+cardFx(CARDS[it.card],h,null):''}</div><div class="chips">${need}</div></div>
  <button class="btn ${have&&here&&!dup?'pri':''}" data-a="craft" data-k="${k}" ${mine&&have&&here&&!dup?'':'disabled'}>${dup?'Уже есть':'Создать'}</button></div>`}).join('')}</div>
 <button class="btn" data-a="bag" style="width:100%">К вещам</button>`}
function titleHTML(h){const T=h.title&&TITLES[h.title];if(!T)return'';return`<h3 class="h3">Посвящение</h3><div class="item r"><div><b>${esc(T.n)}</b><div class="small mut">Карты: «${[T.card,...(T.sp||[])].map(id=>esc(CARDS[id].n)).join('», «')}» — всегда в колоде. Умение на карте: ${esc(T.act)} — ${esc(T.actd)}. ${esc(T.pas)}</div></div></div>`}

/* ---------- номера мест, тихие и спящие клетки, скрытые бои ---------- */
const num=i=>G.cells[i]&&G.cells[i].n||i+1;
const WKN={day:d=>'Говорят, здесь что-то появляется только с '+d+'-го дня.',seal:()=>'Камни здесь отзываются на печати Врат. Вернитесь, когда добудете хоть одну.',sign:()=>'На валуне — пустая выемка в форме знака Спящего. Найдите знак.',title:()=>'Здесь ждут того, кто прошёл посвящение у тотема.',sec:()=>'Под ногами — что-то древнее, но вход не найти. Нужны подсказки, разбросанные по этой земле.',kwid:()=>'Ничего особенного. По крайней мере, пока.',kw:()=>'Здесь ждут тех, кто знает тайные слова.'};
function awake(c){const w=c.wk;if(!w)return true;switch(w.c){case'day':return G.day>=w.v;case'seal':return G.seals>=w.v;case'sign':return!!G.gr&&G.gr.f.filter(Boolean).length>=w.v;case'title':return G.heroes.some(h=>h.title);case'kw':return(G.kw||[]).length>=w.v||G.heroes.some(h=>(h.kw||[]).length>=w.v);case'kwid':return hasKw(w.v);case'sec':return!!G.sec&&G.sec[w.v].every(Boolean)}return true}
// как клетка выглядит на карте: спящая — тихой, нераскрытый бой — обычным событием
function shownT(c){if(c.wk&&!awake(c))return'none';if(c.t==='danger'&&!c.done&&!c.seen&&!c.ez)return'event';return c.t}
function wakeCheck(){G.cells.forEach((c,i)=>{if(c.wk&&!c.woke&&awake(c)){c.woke=1;if(c.rev)log('Место '+num(i)+': что-то изменилось. Стоит заглянуть.')}})}
function quietEnc(i,dorm){const c=G.cells[i],w=c.wk;
 if(dorm)return{tag:'Тихое место · '+num(i),col:TY.none[2],title:'Место '+num(i),text:'Здесь странно тихо, но ощущение, что место чего-то ждёт. '+(WKN[w.c]?WKN[w.c](w.v):''),opts:[{l:'Запомнить и уйти',leave:1}]};
 return{tag:'Тихое место · '+num(i),col:TY.none[2],title:'Место '+num(i),text:'Ветер, трава и камни. Ничего особенного — разве что можно пополнить запасы.',opts:[{l:'Осмотреться',win:{x:'Вы обходите место кругом.',r:Math.random()<.5?{ing:'any'}:{xp:1}}},{l:'Уйти',leave:1}]}}

/* ---------- передача вещей товарищам ---------- */
const nearMates=h=>G?G.heroes.filter(x=>x!==h&&here(x)&&dist(x.pos,h.pos)<=1):[];
function giveHTML(h,S){const k=S.give;if(k==null||!h.inv[k])return'';const id=h.inv[k],it=IT[id];
 return`<div class="givep"><b>Кому передать «${esc(it.n)}»${it.ing?' (1 шт.)':''}?</b><div class="ctl2">${nearMates(h).map(x=>{const dup=uniqueIt(id)&&owned(x,id);return`<button class="btn" data-a="giveto" data-h="${esc(x.id)}" ${dup?'disabled':''}>${esc(x.name)}${dup?' — уже есть':x.pos===h.pos?'':' · рядом'}</button>`}).join('')}<button class="btn ghost" data-a="givex">Отмена</button></div></div>`}
function giveItem(k,hid){const h=act(),x=G.heroes.find(y=>y.id===hid),id=h.inv[k];if(!x||!id||!nearMates(h).includes(x)||(uniqueIt(id)&&owned(x,id)))return;
 h.inv.splice(k,1);x.inv.push(id);log(h.name+' передаёт '+x.name+': «'+IT[id].n+'».');toast('Передано: '+IT[id].n+' → '+x.name);commit()}

/* ---------- фактория: покупка и продажа ---------- */
const price=id=>{const it=IT[id],b=it.ing?2:it.use?3:it.sup?99:(it.r?16:6)+(it.rk||0)*3,s=rep('set');return Math.max(1,b+(s>=2?-1:s<=-2?1:0)-(G&&G.yr==='fair'?1:0))};
const beaconCost=()=>Math.max(1,(rep('comp')<=-2?9:6)-(G&&G.boon==='escape'?3:0));
const sellPrice=id=>Math.max(1,Math.floor(price(id)/2));
function shopOk(S){const h=act();return G&&myTurn()&&S&&G.cells[S.cell]&&G.cells[S.cell].t==='trade'&&h.pos===S.cell}
function shopBuy(S,id,fromStock){const h=act(),c=G.cells[S.cell];if(!shopOk(S)||!IT[id]||h.gold<price(id))return;if(uniqueIt(id)&&owned(h,id))return;
 if(fromStock){const j=c.stock.indexOf(id);if(j<0)return;c.stock.splice(j,1)}
 h.gold-=price(id);h.gain.gold-=price(id);const out=[];addItem(h,id,out);log(h.name+' покупает «'+IT[id].n+'» за '+price(id)+' зол.');commit()}
function shopSell(S,k){const h=act(),id=h.inv[k];if(!shopOk(S)||!id||IT[id].sup)return;const p=sellPrice(id);h.inv.splice(k,1);h.gold+=p;h.gain.gold+=p;
 if(IT[id].sl&&!IT[id].craft)G.cells[S.cell].stock.push(id);log(h.name+' продаёт «'+IT[id].n+'» за '+p+' зол.');commit()}
function shopHTML(S){const h=act(),c=G.cells[S.cell],ok=shopOk(S);
 const buyRow=(id,src)=>{const it=IT[id],p=price(id),dup=uniqueIt(id)&&owned(h,id);return`<div class="item ${it.r?'r':''}">${aimg('item-'+id,'iico')}<div style="flex:1"><b>${esc(it.n)}</b><div class="small mut">${it.sl?SLN[it.sl]+' · ':''}${esc(bstr(it))}${it.card?' · карта «'+esc(CARDS[it.card].n)+'»':''}${clsStr(it)?`<br><span class="clsb">${esc(clsStr(it))}</span>`:''}</div></div>
  <button class="btn ${ok&&!dup&&h.gold>=p?'pri':''}" data-a="buy" data-id="${id}" data-src="${src}" ${ok&&!dup&&h.gold>=p?'':'disabled'}>${dup?'Уже есть':p+' зол.'}</button></div>`};
 const sell=h.inv.map((id,k)=>IT[id].sup?'':`<div class="item">${aimg('item-'+id,'iico')}<div style="flex:1"><b>${esc(IT[id].n)}</b><div class="small mut">${esc(bstr(IT[id]))}</div></div><button class="btn" data-a="sell" data-k="${k}" ${ok?'':'disabled'}>+${sellPrice(id)} зол.</button></div>`).join('');
 return`<div class="tag">Фактория старателей · место ${num(S.cell)}</div><h2>Лавка</h2><p class="small mut">У ${esc(h.name)} <b>${h.gold} золота</b>. Торговля не тратит ход. Продать можно то, что лежит в рюкзаке; надетое сначала снимите.</p>
 <h3 class="h3">Снаряжение</h3><div class="items">${c.stock.map(id=>buyRow(id,'stock')).join('')||'<p class="mut">Всё раскупили.</p>'}</div>
 <h3 class="h3">Припасы и ингредиенты этой земли</h3><div class="items">${['potion','berries',...(ING_MAP[G.cur||'valley']||[])].map(id=>buyRow(id,'any')).join('')}</div>
 <h3 class="h3">Продать</h3><div class="items">${sell||'<p class="mut">Рюкзак пуст.</p>'}</div>
 <button class="btn" data-a="close" style="width:100%">Выйти из лавки</button>`}

/* ---------- загадки с вводом ответа ---------- */
const normA=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[«»"'.,!?:;()\-—–]/g,' ').replace(/\s+/g,' ').trim();
function ansOk(input,list){const v=normA(input);if(!v)return false;const flat=v.replace(/ /g,'');
 return list.some(w=>{const n=normA(w),nf=n.replace(/ /g,'');if(v===n||flat===nf)return true;
  // допускаем падежи: тот же корень, окончание до 2 букв
  return nf.length>=4&&flat.length>=nf.length-1&&flat.length<=nf.length+2&&flat.startsWith(nf.slice(0,nf.length-1))})}
function riddleHint(i){const r=RID[G.cells[i].k%RID.length],a=r.a[0].replace(/[«»]/g,'');return'в ответе '+a.replace(/\s/g,'').length+' знак'+(a.length<5?'а':'ов')+', и он начинается на «'+a[0].toUpperCase()+'».'}
function riddleAnswer(txt){const S=G.enc,e=S&&S.e,h=act(),c=S&&G.cells[S.cell];if(!e||!e.riddle||e.phase!=='pick'||!normA(txt))return;const r=RID[c.k%RID.length];
 if(ansOk(txt,[...(r.ok||[]),r.a[0]])){const chips=apply(h,{xp:3,item:Math.random()<.3?'r':'c'});practice(h,'lore',chips);c.done=true;e.phase='res';
  if(typeof ftAdd==='function')ftAdd(-1,'загадка разгадана');e.res={ok:true,roll:null,s:null,x:'Верно! Камень вздыхает, и в стене открывается тайник.',chips,l:'Ваш ответ: «'+String(txt).slice(0,30)+'»'};log(h.name+' разгадывает загадку.')}
 else{e.tries=(e.tries||0)+1;const ch=apply(h,{hp:-1});if(e.tries>=3){e.phase='res';e.res={ok:false,roll:null,s:null,x:'Камень замолкает. Возвращайтесь позже — может, ответ придёт в пути.',chips:ch,l:'Три ошибки'}}
  else e.note='«'+String(txt).slice(0,30)+'» — неверно. Камень осыпает вас крошкой (−1 здоровье). Осталось попыток: '+(3-e.tries)+'.';checkDown(h)}
 commit();render()}
function obsHint(){const g=G.gr,j=g.f.findIndex(x=>!x);if(j<0)return'вы и так знаете все знаки.';return ORD[j]+' знак — «'+GSYM[g.sol[j]]+'».'}
function obsAnswer(arr){const S=G.enc,e=S&&S.e,h=act(),c=S&&G.cells[S.cell],g=G.gr;if(!e||!e.obs||e.phase!=='pick'||!g||g.done)return;
 if(arr.length===3&&arr.every((x,j)=>+x===g.sol[j])){const chips=apply(h,{xp:5,item:'sleeperkey'});g.done=1;c.done=true;e.phase='res';
  e.res={ok:true,roll:null,s:null,x:'Плиты сдвигаются, и из-под пола поднимается тяжёлый ключ из тёмного камня с глазом на ушке. Ключ Спящего ваш.',chips,l:'Знаки: '+arr.map(x=>GSYM[x]).join(' · ')};log(h.name+' разгадывает загадку Спящего и получает Ключ!')}
 else{g.tries++;const ch=apply(h,{hp:-3});e.phase='res';e.res={ok:false,roll:null,s:null,x:'Знаки вспыхивают красным, пол уходит из-под ног. Вы падаете и разбиваетесь о камни.',chips:ch,l:'Знаки: '+arr.map(x=>GSYM[x]).join(' · ')};checkDown(h)}
 commit();render()}
