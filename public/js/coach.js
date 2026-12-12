// Туманный Компас — обучение боёвке.
// 1) Тур в первом бою: экран затемняется, подсвечивается одна часть поля и коротко объясняется (враг, зоны, вы, карты, розыгрыши, выносливость, приём, конец хода).
// 2) Разовые подсказки, когда впервые появляется приём врага, стойка или подручные.
// 3) Справка «Как сражаться» — кнопка «?» на поле боя и пункт в меню.
// 4) Строка-совет 💡 над картами: что разумно сыграть сейчас и почему; карта и цель подсвечиваются.
const CO={on:0,steps:[],i:0,key:'',el:null,pend:0,tick:0};
const coCfg=()=>{const c=LS.get('tk.coach',null);return c&&typeof c==='object'?c:{}};
const coSet=(...ks)=>{const c=coCfg();ks.forEach(k=>c[k]=1);LS.set('tk.coach',c)};
const advOn=()=>LS.get('tk.fadv',true)!==false;

const CO_TOUR=[
 {s:'#sheet #u-foe',t:'Враг',x:'Полоса под ним — его здоровье: сумма всех зон внизу. Закроете все зоны — победа.'},
 {s:'#sheet .zones',t:'Зоны врага',x:'Каждая зона — часть врага и его удар. <b class="c-atk">Красные — атака</b>: в ход врага бьют на число со значком, закрываются уроном карт атаки. <b class="c-def">Бирюзовые — защита</b>: их продавливают картами защиты. Закрытая зона больше не бьёт.'},
 {s:'#sheet .unit.me.big2',t:'Это вы',x:'Значок <b class="c-atk">⚔ число</b> — сколько урона прилетит вам в ход врага. Броня 🛡 из карт защиты его гасит. Нажмите на любого героя или врага — увидите его состояния.'},
 {s:'#sheet .fhand',t:'Карты в руке',x:'<b class="c-atk">Красные</b> — атака, <b class="c-def">бирюзовые</b> — защита (броня), <b class="c-skl">жёлтые</b> — хитрости: ослабить, оглушить, сорвать приём. Нажмите карту — появятся «Сыграть» и «Усилить». Цель меняется нажатием на подсвеченную зону.'},
 {s:'#sheet .fbar .en',t:'Розыгрыши',x:'За ход — 2 карты. Несыгранные остаются в руке, и в начале хода рука добирается до 3.'},
 {s:'#sheet .fbar .sta',t:'Выносливость ⚡',x:'«Усилить» карту: числа ×1,5, состояния +1, а у некоторых карт — ещё розыгрыш. Цена — число ⚡ в углу карты. Выносливость возвращается отдыхом на карте.'},
 {s:'#sheet .ulw',t:'Приём и стойка врага',x:'Плашка ⚠ — сильный удар по всему отряду, объявлен заранее. Сорвать его: набейте урон по шкале, сыграйте хитрость (+4) или оглушите врага — тогда он пропустит ход. Стойка 🌵🧱💢 меняет правила раунда, следующая видна заранее.'},
 {s:'#sheet .fadv',t:'Совет',x:'Строка 💡 подсказывает разумный ход: какую карту и куда. Карта и цель подсвечены. Следовать необязательно.'},
 {s:'#sheet .fctl',t:'Конец хода',x:'Сыграли — нажмите здесь. Затем ходит враг: каждая открытая зона и подручный бьют того, на кого указывают.'},
 {s:'#sheet [data-a="fguide"]',t:'Справка',x:'Всё о бое коротко — под кнопкой «?». Обучение можно пройти заново там же.'}];
const CO_ONE={
 ul:{s:'#sheet .ulb:not(.calm)',t:'Враг объявил приём',x:'Через указанное число ходов он ударит весь отряд. Сорвите: урон по врагу наполняет шкалу, хитрость даёт +4, оглушение срывает сразу. Сорванный приём — враг пропустит ход. Не успеваете — закройтесь бронёй.'},
 stn:{s:'#sheet .stn',t:'Стойка врага',x:'Сильные враги меняют стойку каждый раунд, следующая видна заранее.<br>🌵 <b>Шипы</b> — удар картой атаки ранит вас на 2.<br>🧱 <b>Глухая оборона</b> — урон вдвое меньше, зато щит продавливает сильнее.<br>💢 <b>Ярость</b> — враг бьёт сильнее, но и получает больше.'},
 adds:{s:'#sheet .adds',t:'Подручные',x:'Мелкие враги бьют отдельно, у каждого своя цель. Их можно бить картами атаки. Бой выигран, когда закрыты зоны главного врага.'}};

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
function coEnd(done){if(done&&CO.key){coSet(CO.key);if(CO.key==='tour'){const s=document.querySelector('#sheet .fight');coSet(...['ul','stn','adds'].filter(k=>s&&document.querySelector(CO_ONE[k].s)))}}
 CO.on=0;clearInterval(CO.tick);if(CO.el)CO.el.hidden=true}
addEventListener('resize',()=>{if(CO.on)coPlace()});
document.addEventListener('keydown',ev=>{if(document.getElementById('cguide')&&ev.key==='Escape'){ev.stopPropagation();coGuideClose();return}
 if(CO.on&&ev.key==='Escape'){ev.stopPropagation();coEnd(true)}},true);

// когда показывать: свой ход в бою, ничего не выбрано, подсказки не выключены, не телевизор
function coCheck(){if(CO.on||CO.pend||UI.tv||tipsCfg().off||document.getElementById('cguide'))return;
 const f=G&&G.fight;if(!f||f.over||!myFight()||UI.csel||!document.querySelector('#sheet .fight .fhand'))return;
 const c=coCfg();let go=null;
 if(!c.tour)go=()=>coStart(CO_TOUR,'tour');
 else for(const k of['ul','stn','adds'])if(!c[k]&&coVis(CO_ONE[k].s)){go=()=>coStart([CO_ONE[k]],k);break}
 if(!go)return;CO.pend=setTimeout(()=>{CO.pend=0;const g=G&&G.fight;if(g&&!g.over&&myFight()&&!UI.csel&&!CO.on&&document.querySelector('#sheet .fight .fhand'))go()},c.tour?400:1100)}

/* ---------- совет: что сыграть сейчас ---------- */
function fAdvice(f){if(!f||f.over||!myFight())return null;const h=fh(f),me=ME(f);if(!me||me.dn||!(me.energy>0))return null;
 const F=foeOf(f),hand=me.hand.map((id,k)=>({id,k,c:CARDS[id]})).filter(o=>o.c);if(!hand.length)return null;
 const nm=o=>'«'+o.c.n+'»',dm=o=>o.c.d.dmg?cardDmg(o.c,f,h)*(o.c.d.hits||1):0;
 const atk=hand.filter(o=>o.c.t==='atk'&&o.c.d.dmg).sort((a,b)=>dm(b)-dm(a)),def=hand.filter(o=>o.c.t==='def'&&o.c.d.block),skl=hand.filter(o=>o.c.t==='skl');
 const stun=hand.find(o=>o.c.d.stun),hp=Math.max(0,h.hp),inc=Math.max(0,incoming(f,f.cur)-(me.block||0)),stunned=f.foe.st.stun>0;
 const ul=ulOpen(f)&&!stunned,L=ul?ulLeft(f):99,need=ul?Math.max(0,(f.ul.need||0)-(f.ul.br||0)):0,un=ul?'«'+F.ult.n+'»':'';
 const zHit=j=>{const a=F.z[j].act||{};return a.atk?foeHit(f,a.atk,me)*(a.hits||1):0};
 const tName=t=>typeof t==='number'?'«'+F.z[t].n+'»':/^a\d$/.test(t||'')?ADDS[f.adds[+t.slice(1)].t].n.toLowerCase():'';
 const tHp=t=>typeof t==='number'?f.foe.z[t].v:/^a\d$/.test(t||'')?f.adds[+t.slice(1)].v:99;
 const tHit=t=>typeof t==='number'?zHit(t):/^a\d$/.test(t||'')?(f.adds[+t.slice(1)].frz?0:foeHit(f,ADDS[f.adds[+t.slice(1)].t].atk,me)*(ADDS[f.adds[+t.slice(1)].t].hits||1)):0;
 const second=()=>def.length&&me.energy>=2&&inc>0&&inc>=hp*.5?` Вторым — ${nm(def[0])} на броню: прилетит ${inc}.`:'';
 // 1. приём вот-вот ударит
 if(ul&&L<=1){
  if(stun)return{k:stun.k,t:`Приём ${un} ударит в этот ход врага. ${nm(stun)} оглушит врага — приём сорвётся, и враг пропустит ход.`};
  const fin=[...atk].reverse().find(o=>dm(o)>=need&&(targetsOf(f,o.id).some(t=>typeof t==='number')||o.c.aoe));
  if(fin)return{k:fin.k,t:`Приём ${un} вот-вот ударит. Сорвите его: ${nm(fin)} нанесёт ${dm(fin)}, а до срыва осталось ${need}.`};
  if(skl.length&&need<=4*Math.min(skl.length,me.energy)+(atk[0]&&me.energy>1?dm(atk[0]):0))return{k:skl[0].k,t:`Приём ${un} вот-вот ударит. Хитрость ${nm(skl[0])} даст +4 к срыву, осталось ${need}.`};
  if(def.length)return{k:def[0].k,t:`Приём ${un} уже не сорвать — закройтесь: ${nm(def[0])}, «Броня себе».`}}
 // 2. смертельный удар по вам
 if(hp>0&&inc>=hp)for(const o of atk){const t=targetsOf(f,o.id).filter(t=>typeof t==='number'?f.foe.z[t].tg===f.cur:/^a\d$/.test(t)&&f.adds[+t.slice(1)].tg===f.cur).find(t=>tHp(t)<=dm(o)&&inc-tHit(t)<hp);
  if(t!=null)return{k:o.k,z:t,t:`В ход врага вам прилетит ${inc}, а здоровья ${hp}. ${nm(o)} добьёт ${tName(t)} — её удара (${tHit(t)}) не будет.`}}
 if(def.length&&hp>0&&inc>=hp)return{k:def[0].k,t:`В ход врага вам прилетит ${inc}, а здоровья ${hp}. Сыграйте ${nm(def[0])} — «Броня себе».`};
 // 3. приём объявлен — копите срыв
 if(ul){if(skl.length)return{k:skl[0].k,t:`Враг готовит ${un}. Хитрость ${nm(skl[0])} даст +4 к срыву; урон по врагу тоже наполняет шкалу (осталось ${need}).`};
  if(atk.length)return{k:atk[0].k,t:`Враг готовит ${un}. Бейте: каждый урон по врагу наполняет шкалу срыва (осталось ${need}). Сильнее всех — ${nm(atk[0])}.`+second()}}
 // 4. атака: добить зону или бить самую больную
 if(atk.length){const aoe=atk.find(o=>o.c.aoe||o.c.d.rnd||o.c.d.chain);if(aoe&&enemyTs(f).length>=3)return{k:aoe.k,t:`Врагов много — ${nm(aoe)} заденет сразу нескольких.`+second()};
  const o=atk[0],ts=targetsOf(f,o.id);
  if(ts.length){const kill=ts.filter(t=>tHp(t)<=dm(o)).sort((a,b)=>tHit(b)-tHit(a))[0];
   if(kill!=null&&tHit(kill)>0){const cheap=[...atk].reverse().find(x=>dm(x)>=tHp(kill)&&targetsOf(f,x.id).includes(kill))||o;
    return{k:cheap.k,z:kill,t:`${nm(cheap)} добьёт ${tName(kill)} (осталось ${tHp(kill)}) — она больше не ударит.`+second()}}
   const big=[...ts].sort((a,b)=>tHit(b)-tHit(a))[0];
   if(tHit(big)>0)return{k:o.k,z:big,t:`Бейте ${tName(big)} — бьёт сильнее всех (${tHit(big)}): ${nm(o)}, ${dm(o)} урона.`+second()};
   return{k:o.k,z:ts[0],t:`Зоны атаки закрыты — добивайте ${tName(ts[0])}: ${nm(o)}, ${dm(o)} урона.`}}
  return{k:o.k,t:`${nm(o)} — ${dm(o)} урона.`+second()}}
 // 5. защита: броня или продавить
 if(def.length){const dz=zOpenT(f,'def');
  if(inc>0)return{k:def[0].k,t:`В ход врага прилетит ${inc}. ${nm(def[0])} — «Броня себе» — погасит удар.`};
  if(dz.length)return{k:def[0].k,z:dz[0],t:`${nm(def[0])}: выберите «Продавить» ${tName(dz[0])} — так закрывают зоны защиты.`}}
 if(skl.length)return{k:skl[0].k,t:`${nm(skl[0])} — хитрость: ${cardFx(skl[0].c,h,f)}.`};
 return{k:hand[0].k,t:`Сыграйте ${nm(hand[0])}.`}}

// «?» на поле и строка-совет над картами
{const base=fightHTML;fightHTML=function(...a){let s=base(...a);const f=G&&G.fight;if(!f||UI.tv)return s;
 s=s.replace(/(<div class="bf-top">[\s\S]*?)(<\/div>)/,'$1<button class="btn ghost fq" data-a="fguide" aria-label="Как сражаться: справка" title="Как сражаться">?</button>$2');
 if(advOn()&&!curSel(f)){const A2=fAdvice(f);if(A2){UI.fadv=A2;s=s.replace('<div class="hand2 fhand">',`<p class="fadv" role="note"><span aria-hidden="true">💡</span> ${esc(A2.t)}</p><div class="hand2 fhand">`)}else UI.fadv=null}else UI.fadv=null;
 return s}}
{const base=renderSheet;renderSheet=function(...a){const r=base(...a);try{
  const A2=UI.fadv;if(A2&&document.querySelector('#sheet .fadv')){document.querySelector(`#sheet .fhand .card2[data-k="${A2.k}"]`)?.classList.add('adv');
   if(A2.z!=null)document.getElementById('u-'+(typeof A2.z==='number'?'z'+A2.z:A2.z))?.classList.add('adv')}
  if(CO.on)requestAnimationFrame(coPlace);else coCheck()}catch(e){console.warn(e)}return r}}
// сыграли карту — подсказка «fight» больше не нужна: её заменил тур
TIPS.fight='';

/* ---------- справка «Как сражаться» ---------- */
function coGuideHTML(){const st=Object.keys(ST_X).map(k=>`<li><b>${ST_I[k]||''} ${esc(ST_N[k]||(k==='frz'?'скован':k))}</b> — ${esc(ST_X[k])}</li>`).join('');
 const sta=Object.values(STANCES).map(S=>`<li><b>${S.i} ${S.n}</b> — ${S.x}</li>`).join('');
 return`<div class="cgp" role="dialog" aria-modal="true" aria-label="Как сражаться"><button class="btn ghost cgx" data-co="close" aria-label="Закрыть">✕</button>
 <h2>Как сражаться</h2>
 <section><h3>Цель</h3><p>Враг состоит из <b>зон</b>. Его полоса здоровья — сумма всех зон. Закройте все зоны — победа. Подручные бьют отдельно, но для победы их добивать не обязательно.</p></section>
 <section><h3>Ваш ход по шагам</h3><ol>
  <li>Посмотрите, что сделает враг: число <b class="c-atk">⚔</b> на зонах — их удар, <b class="c-atk">⚔</b> над героем — сколько прилетит ему.</li>
  <li>Нажмите карту, при нужде — цель (подсвеченную зону или героя), затем <b>«Сыграть»</b> или <b>«Усилить»</b>.</li>
  <li>За ход — <b>2 карты</b>. Инициатива даёт +1 розыгрыш (кнопка над картами).</li>
  <li><b>«Конец хода»</b> — бьёт враг. Несыгранные карты остаются, рука добирается до 3.</li></ol></section>
 <section><h3>Карты</h3><ul class="cgcards">
  <li><i class="k-atk"></i><span><b class="c-atk">Атака</b> — урон по красной зоне атаки или подручному. Закрытая зона больше не бьёт.</span></li>
  <li><i class="k-def"></i><span><b class="c-def">Защита</b> — «Броня себе» или товарищу гасит удары врага в его ход; «Продавить» снимает здоровье бирюзовой зоне защиты, но не прикрывает.</span></li>
  <li><i class="k-skl"></i><span><b class="c-skl">Хитрость</b> — ослабить, уязвить, оглушить врага; каждая даёт +4 к срыву приёма.</span></li></ul>
  <p class="small mut">На картах бывает: «взять 1» — добрать карту; «с усилением — ещё розыгрыш»; «сгорает» — после розыгрыша уходит до конца боя. Заклинания посвящённых бьют сразу нескольких врагов.</p></section>
 <section><h3>Усиление ⚡</h3><p>«Усилить» — числа ×1,5, состояния +1, у части карт ещё розыгрыш. Цена — число ⚡ в углу карты. Выносливость возвращается отдыхом на карте. Берегите её для добивания или срыва приёма.</p></section>
 <section><h3>Ход врага</h3><p>Каждая открытая зона атаки бьёт героя, на которого указывает (→ имя), подручные тоже. Броня гасит удар, потом сгорает. Оглушённый враг пропускает ход.</p></section>
 <section><h3>Приём врага ⚠</h3><p>Сильный удар по всему отряду. Плашка над полем объявляет его за два хода. Сорвать: урон по врагу наполняет шкалу, хитрость +4, оглушение срывает сразу. Сорванный приём — враг пропустит ход. Не успеваете — броня всем, кто может.</p></section>
 <section><h3>Стойки врага</h3><p class="small mut">У боссов и в логовах; меняются каждый раунд, следующая видна заранее.</p><ul>${sta}</ul></section>
 <section><h3>Состояния</h3><p class="small mut">Значки под героями и врагом. Нажмите на фигуру — увидите все.</p><ul class="cgst">${st}</ul></section>
 <section><h3>Простой план</h3><ul>
  <li>Сначала закрывайте зону, которая бьёт больнее всего, или ту, что добьёте одним ударом.</li>
  <li>⚔ над вами не меньше здоровья — сыграйте защиту на себя.</li>
  <li>Объявлен приём — берегите хитрости и усиление для срыва.</li>
  <li>В отряде прикрывайте бронёй того, по кому бьют сильнее.</li>
  <li>Совсем плохо — «Отступить» вверху поля.</li></ul></section>
 <div class="cgb"><button class="btn" data-co="tour">Пройти обучение заново</button><button class="btn" data-co="adv">Совет 💡 над картами: ${advOn()?'вкл':'выкл'}</button><button class="btn pri" data-co="close">Понятно</button></div></div>`}
function coGuide(){coEnd(false);coGuideClose();const el=document.createElement('div');el.id='cguide';el.innerHTML=coGuideHTML();document.body.appendChild(el);
 el.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target===el)return coGuideClose();const b=ev.target.closest('[data-co]');if(!b)return;const k=b.dataset.co;
  if(k==='close')coGuideClose();
  else if(k==='adv'){LS.set('tk.fadv',!advOn());b.textContent='Совет 💡 над картами: '+(advOn()?'вкл':'выкл');render()}
  else if(k==='tour'){const c=coCfg();delete c.tour;LS.set('tk.coach',c);const t=tipsCfg();if(t.off){t.off=0;LS.set('tk.tips',t)}coGuideClose();
   const f=G&&G.fight;if(f&&!f.over&&myFight()){UI.csel=null;render()}else toast('Обучение начнётся в следующем бою, на вашем ходу.')}});
 setTimeout(()=>el.querySelector('.cgx')?.focus({preventScroll:true}),30)}
function coGuideClose(){document.getElementById('cguide')?.remove()}
A.fguide=()=>coGuide();NORENDER.add('fguide');
// в меню — справка; «показать подсказки заново» возвращает и тур
{const base=sheetHTML;sheetHTML=function(S,...a){let s=base(S,...a);if(S&&S.kind==='menu')s=s.replace('<button class="opt" data-a="tipsreset">','<button class="opt" data-a="fguide">Как сражаться<span class="ch">справка по бою</span></button><button class="opt" data-a="tipsreset">');return s}}
if(A.tipsreset){const base=A.tipsreset;A.tipsreset=function(...a){LS.set('tk.coach',{});return base.apply(this,a)}}
