// Туманный Компас — обучение боёвке.
// 1) Тур в первом бою: экран затемняется, подсвечивается одна часть поля и коротко объясняется.
// 2) Разовые подсказки, когда впервые появляются правило босса, стихии, приспешники или враг, с которым можно договориться.
// 3) Справка «Как сражаться» — кнопка «?» на поле боя и пункт в меню.
const CO={on:0,steps:[],i:0,key:'',el:null,pend:0,tick:0};
const coCfg=()=>{const c=LS.get('tk.coach2',null);return c&&typeof c==='object'?c:{}};
const coSet=(...ks)=>{const c=coCfg();ks.forEach(k=>c[k]=1);LS.set('tk.coach2',c)};

const CO_TOUR=[
 {s:'#sheet #u-foe',t:'Враг',x:'Враг один и цельный: кончится полоса под ним — победа. Щит 🛡 принимает урон вместо здоровья.'},
 {s:'#sheet .b2 .zones',t:'Что он сделает',x:'Слева — его действие в этот ход, уже с числом. Справа — что будет потом. От этого и решайте: бить, закрываться или копить.'},
 {s:'#sheet .unit.me.big2',t:'Это вы',x:'<b class="c-atk">⚔ число</b> — сколько прилетит вам в ход врага, уже за вычетом щита. Здоровье в бою вдвое крупнее, чем на карте.'},
 {s:'#sheet .b2hand',t:'Карты',x:'Число в углу — цена в зарядах. Нажмите карту — игра покажет, что изменится: сколько снимет, сколько потом прилетит вам. Нажмите на врага или товарища, чтобы сменить цель.'},
 {s:'#sheet .b2en',t:'Заряд',x:'2 в первый ход, 3 во второй, потом 4. Карт можно сыграть сколько угодно, пока хватает: пять мелких или одну большую. Несыгранные остаются в руке.'},
 {s:'#sheet .b2stb',t:'Стиль боя',x:'🌀 <b>Серия</b> — много мелких карт. 🔨 <b>Замах</b> — заряд копится на большой удар. ⚖ <b>Равновесие</b> — понемногу. Сменить можно в первый ход, пока не сыграли карту.'},
 {s:'#sheet .b2ini',t:'Инициатива ♦',x:'Три очка на весь бой. Одно — это +1 заряд сейчас или усиленная карта (числа в полтора раза больше). Берегите на решающий ход.'},
 {s:'#sheet .b2endt',t:'Конец хода',x:'Сыграли — нажмите здесь, и ударит враг. С каждым кругом он злее, так что вечно отсиживаться за щитом не выйдет.'},
 {s:'#sheet [data-a="fguide"]',t:'Справка',x:'Всё о бое коротко — под кнопкой «?». Обучение можно пройти заново там же.'}];
const CO_ONE={
 rule:{s:'#sheet .b2rule',t:'У босса своё правило',x:'Оно действует весь бой, и под него собирают колоду. Нажмите на плашку — там же подсказка, как с ним справиться.'},
 el:{s:'#sheet .b2elc',t:'Стихии',x:'Чем враг бьёт и к чему слаб. Удар в слабое место на треть больнее. Стихию ударам даёт оружие с особым свойством, а остальная одежда защищает от стихий.'},
 adds:{s:'#sheet .adds',t:'Приспешники',x:'Бьют отдельно, у каждого своя цель. Добивать всех не обязательно: падёт главный — остальные разбегутся.'},
 talk:{s:'#sheet .b2tk',t:'С ним можно договориться',x:'Людей, мертвецов и Безликих можно уговорить: раз в ход, за 2 заряда. Каждая удача ослабляет врага, а когда их хватит, бой кончится миром. Добычи не будет, зато вырастет доверие.'}};

/* ---------- затемнение с подсветкой и пузырём ---------- */
function coVis(sel){const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return r.width>2&&r.height>2?e:null}
function coStart(steps,key){if(!steps.length)return;CO.steps=steps;CO.i=0;CO.key=key;CO.on=1;
 if(!CO.el){CO.el=document.createElement('div');CO.el.id='coach';CO.el.innerHTML='<div class="coh"></div><div class="cob" role="dialog" aria-live="polite"></div>';document.body.appendChild(CO.el);
  CO.el.addEventListener('click',ev=>{ev.stopPropagation();const b=ev.target.closest('[data-co]');if(!b)return;if(b.dataset.co==='next'){CO.i++;coShow()}else coEnd(true)})}
 CO.el.hidden=false;clearInterval(CO.tick);CO.tick=setInterval(coPlace,400);coShow()}
function coShow(){if(!CO.on)return;if(!document.querySelector('#sheet .fight'))return coEnd(false);
 while(CO.i<CO.steps.length&&!coVis(CO.steps[CO.i].s))CO.i++;
 if(CO.i>=CO.steps.length)return coEnd(true);
 const st=CO.steps[CO.i],n=CO.steps.length,last=CO.i===n-1;
 CO.el.querySelector('.cob').innerHTML=`<b class="cot">${st.t}</b><p>${st.x}</p><div class="cobb">${n>1?`<span class="small mut">${CO.i+1} из ${n}</span><button class="btn ghost sm" data-co="skip">Пропустить</button>`:''}<button class="btn pri sm" data-co="next">${last?'Понятно':'Дальше'}</button></div>`;
 try{coVis(st.s).scrollIntoView({block:'nearest',inline:'nearest'})}catch(e){}
 requestAnimationFrame(coPlace);setTimeout(()=>{const b=CO.el&&CO.el.querySelector('[data-co="next"]');if(b)b.focus({preventScroll:true})},50)}
function coPlace(){if(!CO.on||!CO.el)return;const st=CO.steps[CO.i];const e=st&&coVis(st.s);if(!e)return coShow();
 const r=e.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,p=6,h=CO.el.querySelector('.coh'),b=CO.el.querySelector('.cob');
 const x=Math.max(2,r.left-p),y=Math.max(2,r.top-p),w=Math.min(vw-4,r.right+p)-x,hh=Math.min(vh-4,r.bottom+p)-y;
 Object.assign(h.style,{left:x+'px',top:y+'px',width:w+'px',height:hh+'px'});
 const bw=Math.min(340,vw-16);b.style.width=bw+'px';const bh=b.offsetHeight;
 let bx=Math.min(vw-bw-8,Math.max(8,x+w/2-bw/2)),by;
 if(y+hh+10+bh<vh-6)by=y+hh+10;else if(y-10-bh>6)by=y-10-bh;else by=Math.max(8,vh-bh-10);
 b.style.left=bx+'px';b.style.top=by+'px'}
function coEnd(done){if(done&&CO.key)coSet(CO.key);
 CO.on=0;clearInterval(CO.tick);if(CO.el)CO.el.hidden=true}
addEventListener('resize',()=>{if(CO.on)coPlace()});
document.addEventListener('keydown',ev=>{if(document.getElementById('cguide')&&ev.key==='Escape'){ev.stopPropagation();coGuideClose();return}
 if(CO.on&&ev.key==='Escape'){ev.stopPropagation();coEnd(true)}},true);

// когда показывать: свой ход в бою, ничего не выбрано, подсказки не выключены, не телевизор
const coReady=()=>{const S=b2S();return!!(S&&b2mine(S)&&!S.busy&&S.B.ph==='me'&&S.sel==null&&!S.info&&document.querySelector('#sheet .b2hand'))};
function coCheck(){if(CO.on||CO.pend||UI.tv||tipsCfg().off||document.getElementById('cguide')||!coReady())return;
 const c=coCfg();let go=null;
 if(!c.tour)go=()=>coStart(CO_TOUR,'tour');
 else for(const k of['rule','el','adds','talk'])if(!c[k]&&coVis(CO_ONE[k].s)){go=()=>coStart([CO_ONE[k]],k);break}
 if(!go)return;CO.pend=setTimeout(()=>{CO.pend=0;if(!CO.on&&coReady())go()},c.tour?600:1900)}
{const base=renderSheet;renderSheet=function(...a){const r=base(...a);try{if(CO.on)requestAnimationFrame(coPlace);else coCheck()}catch(e){console.warn(e)}return r}}

/* ---------- справка «Как сражаться» ---------- */
function coGuideHTML(){const li=(a,b)=>`<li><b>${a}</b> — ${b}</li>`,sec=(t,x)=>`<section><h3>${t}</h3>${x}</section>`;
 return`<div class="cgp" role="dialog" aria-modal="true" aria-label="Как сражаться"><button class="btn ghost cgx" data-co="close" aria-label="Закрыть">✕</button>
 <h2>Как сражаться</h2>
 ${sec('Цель','<p>Снимите врагу всё здоровье. Когда падает главный, его приспешники разбегаются.</p>')}
 ${sec('Ваш ход по шагам',`<ol><li>Посмотрите под врагом: что он сделает сейчас и что потом. <b class="c-atk">⚔</b> под героем — сколько прилетит ему.</li>
  <li>Нажмите карту. Игра покажет, что изменится. Подходит — «Сыграть».</li>
  <li>Играйте, пока хватает заряда: 2 в первый ход, 3 во второй, дальше 4. Несыгранные карты остаются, рука добирается до 5.</li>
  <li>«Конец хода» — бьёт враг. Щит гасит удар и спадает к следующему вашему ходу.</li></ol>`)}
 ${sec('Стили боя',`<p class="small mut">Выбирается в первый ход, у шкалы заряда.</p><ul>${Object.values(B2STY).map(s=>li(s.i+' '+s.n,s.x)).join('')}</ul>`)}
 ${sec('Инициатива ♦','<p>Три очка на бой. «+1» у шкалы добавляет заряд, раз за ход. «Усилить ♦» делает карту в полтора раза сильнее. Если выносливость на карте полная, бой начнётся с лишним очком.</p>')}
 ${sec('Стихии',`<p>${Object.values(B2EL).map(e=>e[0]+' '+e[1]).join(', ')}. Удар в слабое место на треть больнее, в стойкость — на треть слабее. Стихию ударам даёт оружие с особым свойством, защиту — остальная одежда.</p>`)}
 ${sec('Плохая рука?','<p>В первый ход, пока вы ничего не сыграли, любые карты в руке можно бесплатно заменить: «Заменить карты в руке», отметьте лишние — и придут другие. Один раз за бой, у каждого героя свой.</p>')}
 ${sec('Характеристики','<p><b>Сила</b> — удары и здоровье. <b>Ловкость</b> — щит от карт и щит сам собой каждый ход. <b>Разум</b> — раны, молнии, туман и сила поля, которое вы меняете. <b>Обаяние</b> — лечение и приспешники. Дорогие карты берут от характеристик больше. Точные числа — в карточке героя и по нажатию на бойца.</p>')}
 ${sec('Звери, поле и молнии','<p>На каждом поле приспешникам своя польза: в роще они сильнее и лечатся, на болоте ранят, в руинах получают щит, во мгле их труднее убить. На поле родной стихии зверь бьёт ещё сильнее: «Родная земля» сменит поле под него. Цепная молния скачет по врагам, а ваш приспешник рядом и Грозовой фронт дают лишний скачок. «Глубже в землю» удваивает силу поля.</p>')}
 ${sec('Поле, секреты, подготовка','<p><b>Поле.</b> Карты поля меняют землю под ногами для всех, на три раунда: болото травит тех, кто без щита, роща лечит, гроза бьёт цепной молнией за каждую третью карту. Новое поле сменяет прежнее. Стройте колоду так, чтобы поле помогало вам, а не врагу.</p><p><b>🂠 Секреты.</b> Ложатся рубашкой вверх и ждут своего часа: удара по вам, чужого приспешника, третьей карты соперника. Соперник видит только, что секрет есть. Разом — не больше трёх.</p><p><b>⏳ Подготовка.</b> Играется первой и занимает весь ход, а срабатывает в начале следующего — сильно. Оглушение её срывает.</p><p><b>Связки.</b> «Смазать клинок», «Щит как молот» и другие действуют до конца хода: сначала они, потом остальные карты. Бирюзовая рамка — связка сработает прямо сейчас.</p>')}
 ${sec('Что уже сыграли','<p>Под полем — лента последних карт: бирюзовая рамка — ваши, красная — вражеские. Нажмите на карту или на «Журнал», и увидите, кто что сыграл и что из этого вышло, в том числе сработавшие секреты.</p>')}
 ${sec('Колоды и печати','<p>У героя до восьми колод, у каждой свой стиль боя. Соберите в колоде достаточно карт одной темы — получите её печать, прибавку на весь бой; действуют не больше двух. «Собрать за меня» сложит колоду вокруг выбранной темы из ваших карт.</p>')}
 ${sec('Легендарные карты','<p>✦ Карты в золотой рамке не продаются. Они выпадают изредка в награду: с боссов поручений в экспедиции, с хозяев лабиринтов угрозы III и IV, а на глубине 7 и дальше — изредка и с обычных врагов. У героя каждая легенда может быть только одна.</p>')}
 ${sec('Необычные карты','<p>💣 Мина взрывается в конце хода врага через указанное число ходов, щит её принимает. 🌵 Колючки и 🪤 капкан отвечают тому, кто вас ударит. 🔁 Эхо повторяет следующую карту хода. 🪙 и 🎲 решает жребий: исход не виден заранее. 🕯 «Вторая жизнь» спасает от одного смертельного удара. Все такие состояния видны значками под героем — нажмите на него, чтобы прочитать.</p>')}
 ${sec('Слабость копится','<p>⬇ Чем больше слабости наложено, тем слабее удары: 1 — на треть, 2 — на 43%, 3 — вдвое, 4 — на 60%, 5 — на две трети. Больше пяти не бывает, у боссов — больше трёх, и каждый раунд спадает на 1. На вас она действует так же, поэтому держите карту, которая её снимает.</p>')}
 ${sec('Враги ранят','<p>Осы, пауки, грибы и хозяева с ядом травят: яд проходит сквозь щит. Когти, клинки и огонь ранят, только если удар пробил щит. Рана отнимает здоровье в конце каждого раунда и слабеет на 1. Что сделает враг, написано на поле: «яд 3», «кровь 4», «ожог 5». Снять рану помогут «Тугая повязка», «Живая вода» и «Общий лазарет», а «Оберег путника» не пустит следующую. Защита от яда и огня на вещах делает раны меньше.</p>')}
 ${sec('Приспешник','<p>Карты вызова ставят рядом помощника. На стороне он один: новый сменит прежнего. Он бьёт в конце вашего хода и принимает на себя одиночные удары врага, а вам достаётся только остаток. Чем дороже карта, тем он сильнее; обаяние героя тоже ему помогает. Всё, чем вы его прокачали, остаётся с ним до конца боя и перейдёт к новому, если позвать его поверх живого. Погибнет — прокачка пропадёт. Значок 📈 — удар растёт каждый ход.</p>')}
 ${sec('Состояния',`<ul class="cgst">${Object.values(B2ST).map(s=>li(s[1]+' '+s[0],s[2])).join('')}</ul>`)}
 ${sec('Боссы',`<p>У каждого своё правило: оно на плашке над полем, а перед боем — в разведке. На двух третях и на трети здоровья босс зовёт приспешников. Приём объявляется за ход: закройтесь щитом, ослабьте врага или оглушите — это отложит удар. Чем дальше экспедиция сезона и глубже лабиринт, тем сильнее враги. Угрозу IV без подготовки не пройти.</p>`)}
 ${sec('Не только драться','<ul><li><b>Договориться</b> — людей, мертвецов и Безликих можно уговорить: 2 заряда, раз в ход.</li><li><b>Отступить</b> — вверху поля. Раны врага останутся, только босс залечит половину.</li></ul>')}
 ${sec('Простой план','<ul><li>Враг готовит приём или закрывается — бейте или копите заряд.</li><li>⚔ под вами не меньше здоровья — нужен щит, слабость или оглушение.</li><li>В отряде прикрывайте того, по кому бьют: щит можно отдать товарищу.</li><li>Перед боссом посмотрите разведку и смените оружие и колоду.</li></ul>')}
 <div class="cgb"><button class="btn" data-co="tour">Пройти обучение заново</button><button class="btn pri" data-co="close">Понятно</button></div></div>`}
function coGuide(){coEnd(false);coGuideClose();const el=document.createElement('div');el.id='cguide';el.innerHTML=coGuideHTML();document.body.appendChild(el);
 el.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target===el)return coGuideClose();const b=ev.target.closest('[data-co]');if(!b)return;const k=b.dataset.co;
  if(k==='close')coGuideClose();
  else if(k==='tour'){const c=coCfg();delete c.tour;LS.set('tk.coach2',c);const t=tipsCfg();if(t.off){t.off=0;LS.set('tk.tips',t)}coGuideClose();
   if(b2idle())render();else toast('Обучение начнётся в следующем бою, на вашем ходу.')}});
 setTimeout(()=>el.querySelector('.cgx')?.focus({preventScroll:true}),30)}
function coGuideClose(){document.getElementById('cguide')?.remove()}
A.fguide=()=>coGuide();NORENDER.add('fguide');
// в меню — справка; «показать подсказки заново» возвращает и тур
{const base=sheetHTML;sheetHTML=function(S,...a){let s=base(S,...a);if(S&&S.kind==='menu')s=s.replace('<button class="opt" data-a="tipsreset">','<button class="opt" data-a="fguide">Как сражаться<span class="ch">справка по бою</span></button><button class="opt" data-a="tipsreset">');return s}}
if(A.tipsreset){const base=A.tipsreset;A.tipsreset=function(...a){LS.set('tk.coach2',{});return base.apply(this,a)}}
