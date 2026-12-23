// Туманный Компас — бой: правила. Экран — в battle-ui.js, бой внутри партии (карта, лабиринты) — в battle-dun.js.
// Враг — одно существо: здоровье, щит и намерение, которое видно заранее. У героя 5 карт в руке, заряд и инициатива.
// Заряд: 2 в первый ход, 3 во второй, потом 4. Сколько карт играть — дело стиля (B2STY) и колоды: пять мелких или одна большая.
// Прибавка заряда от карт срабатывает раз за ход, добор — раз или два. Инициатива — три очка на весь бой: усилить карту или взять +1 заряд.
// Стихий шесть (B2EL). У врага есть чем он бьёт, слабое место и стойкость; у карты — своя стихия, у стальных её меняет оружие с особым
// свойством, а остальная одежда защищает от стихии (b2gear). Состояний пять: рана (яд, кровь, огонь), слабость, уязвимость, оглушение, регенерация. Всё тикает раз в раунд, после хода врага.
// Состояние боя B — обычный объект без функций: его можно копировать (так считается предсказание хода) и потом слать по сети.
const B2={EN0:2,ENM:4,HAND:5,HMAX:8,INI:3,BST:1.5,HP:2,   // герой: заряд, рука, инициатива, во сколько раз больше здоровья, чем в старом бою
 FHP:1.6,FHPL:.088,FDMG:2.6,FDMGL:.085,PHP:1.15,PDMG:.66,GRD:.4,ULT:1.55,RAGE:.17, // враг: здоровье и удар, их рост с силой отряда и с числом героев
 BHP:1.35,BDMG:1.23};                                               // поправки для боссов
// Стихии. weak — урон и раны по слабому месту, rs — по стойкости, cap — предел защиты героя
const B2EL={steel:['⚔','сталь','стали'],fire:['🔥','огонь','огня'],poison:['☠','яд','яда'],cold:['❄','холод','холода'],bolt:['⚡','молния','молнии'],mist:['🌫','туман','тумана']},B2EM={weak:1.35,rs:.65,cap:.55};
// кто чем бьёт, к чему слаб и к чему стоек: по теме лабиринта (порядок DTH) и отдельно для старых врагов
const B2FEL=[['poison','fire','poison'],['mist','bolt','fire'],['steel','poison','fire'],['poison','cold','bolt'],['bolt','mist','bolt'],['cold','fire','cold'],['fire','cold','fire'],['mist','bolt','mist']],
 B2OEL={0:['mist','fire','mist'],1:['steel','bolt','poison'],2:['poison','fire',''],3:['cold','bolt','cold'],4:['steel','fire',''],5:['steel','cold','steel'],6:['steel','bolt','poison'],7:['mist','fire','mist'],8:['mist','bolt','steel'],9:['steel','mist',''],10:['steel','bolt',''],11:['steel','poison',''],12:['steel','cold',''],13:['cold','fire','cold'],14:['bolt','mist','bolt'],15:['steel','fire',''],16:['steel','bolt',''],17:['steel','mist',''],18:['fire','poison','steel'],19:['bolt','fire','mist'],20:['mist','fire','poison'],21:['cold','fire','cold'],22:['poison','bolt','cold']};
const b2fel=k=>k>=DB0?B2FEL[Math.floor((k-DB0)/DHOUR.length)]:k>=DF0&&k<DF0+24?B2FEL[Math.floor((k-DF0)/3)]:B2OEL[k]||['steel','',''];
// что даёт вещь: особое свойство, комплект или сама её суть
const B2AF={fire:'fire',dawn:'fire',venom:'poison',moss:'poison',stone:'steel',frost:'cold',star:'bolt',wind:'bolt',fog:'mist',echo:'mist'},B2SET={tide:'cold',hive:'poison',root:'poison',star:'bolt',trick:'mist',ice:'cold',forge:'fire',dead:'mist',salt:'steel',bone:'steel'},
 B2IT={helmet:'steel',chainvest:'steel',shieldlid:'steel',scarabmail:'steel',nacreshield:'steel',gasmask:'poison',beemask:'poison',herbs:'poison',firstaid:'poison',labcoat:'poison',welder:'fire',apron:'fire',torch:'fire',lamp2:'fire',lantern:'mist',headlamp:'mist',compass:'mist',goggles:'mist',furhat:'cold',furcoat:'cold',sweater:'cold',woolcap:'cold',scarf:'cold',jacket:'cold',flightjacket:'cold',thermos:'cold',
  galoshes:'bolt',boots:'bolt',raincoat:'bolt',wetsuit:'bolt',poncho:'bolt',umbrella:'bolt',syringe:'poison',sickle:'poison',owlcloak:'mist',sunstone:'fire',mirror:'mist',feather:'bolt',u_gun:'fire',u_bee:'poison',u_moon:'mist',u_kite:'bolt',heart:'fire'};
const b2itEl=id=>{const it=IT[id];return!it||!it.sl?'':it.el?it.el:it.af?B2AF[it.af]||'':B2SET[it.set]||B2IT[id]||''},b2itRes=id=>{const it=IT[id];return it.lord?.2+.1*it.lord:it.set||it.r&&!it.af?.16:it.af?.08+.04*(it.rk||1):.1};
function b2gear(h){const res={};let wel='';for(const id of eqList(h)){const e=b2itEl(id);if(!e)continue;if(IT[id].sl==='hand')wel=e;else res[e]=Math.min(B2EM.cap,(res[e]||0)+b2itRes(id))}return{wel,res}}
// Стили боя: выбирает игрок перед боем. carry — сколько заряда переносится, dr — сколько раз за ход срабатывает добор
const B2STY={
 combo:{i:'🌀',n:'Серия',carry:0,dr:2,x:'первая карта ценой 1 за ход бесплатна, а начиная с третьей карты каждая сильнее на 3 (урон и щит); заряд не копится'},
 even:{i:'⚖',n:'Равновесие',carry:1,dr:1,x:'переносится 1 заряд, инициативы на одну больше'},
 heavy:{i:'🔨',n:'Замах',carry:3,dr:1,x:'переносится до 3 зарядов, а карты ценой 3 и больше сильнее на треть'}};
// Погода боя: видна на поле, действует просто
const B2MOD={storm:'в конце раунда молния бьёт случайного врага',fog:'подручные врага бьют на треть слабее',heat:'раны от ваших карт на 1 сильнее',night:'первый ваш удар за ход сильнее на 3'};
// Правила боссов: у каждого своё, под него и собирают колоду. b — номер тела в DBODY
const B2RULE={
 root:{b:0,i:'🌱',n:'Живые корни',x:'пока рядом есть ростки, в конце раунда лечится за каждый',h:'Сначала ростки: выручат удары по всем и серия мелких карт.'},
 salt:{b:2,i:'🧂',n:'Соляное зеркало',x:'половина урона, который принял его щит, возвращается вам',h:'Не бейте в щит: копите заряд, пока он закрыт, или кладите раны — они щит не замечают.'},
 watch:{b:4,i:'👁',n:'Он считает',x:'за каждую карту после второй бьёт в ответ',h:'«Серия» здесь больно аукнется: две сильные карты лучше пяти слабых.'},
 ice:{b:5,i:'❄',n:'Стужа',x:'каждый раунд замораживает самую дорогую карту в руке (на последней трети — две), а накопленный заряд тает',h:'«Замах» здесь замёрзнет: играйте дешёвыми картами.'},
 arch:{b:1,i:'📚',n:'Каталог',x:'всё записывает: карта, которую вы уже играли в этом бою, на треть слабее',h:'Нужна большая колода из разных карт: повторы он уже прочёл.'},
 hive:{b:3,i:'🐝',n:'Гвардия роя',x:'пока жива хоть одна оса, королева получает вдвое меньше урона; раз в четыре раунда прилетает новая',h:'Сначала осы — или раны: они достают королеву и сквозь гвардию.'},
 forge:{b:6,i:'🌡',n:'Перегрев',x:'каждый ход раскаляется и бьёт всё сильнее; холод и слабость сбивают жар',h:'Берите карты на слабость и оружие холода: каждая сбивает две ступени жара.'},
 sleep:{b:7,i:'😴',n:'Чуткий сон',x:'во сне бьёт слабее, но если за ход нанести ему слишком много урона, проснётся и ударит вдвое сильнее',h:'Бейте понемногу и кладите раны: они его не будят. Будите, только когда сможете закрыться.'}};
// Кошмар: босс, которого без подготовки не пройти. Завеса гасит всё, кроме слабого места; без защиты от его стихии он бьёт куда больнее;
// правил два — своё и чужое (r2). NEED — сколько защиты нужно
// обитатели лабиринта крепче одиночных врагов из «Пробного боя», чтобы к хозяину приходили потрёпанными
const B2DUN={h:1.2,d:1.41};
const B2THR={h:[0,.82,1.06,1.35,1.42],d:[0,.84,1.03,1.17,1.17]};
const B2NM={veil:.35,bare:1.5,NEED:.25,PHP:1.05,PDMG:.52,r2:{root:'forge',arch:'watch',salt:'root',hive:'arch',watch:'salt',ice:'hive',forge:'ice',sleep:'arch'}};
// Боссы кампании живут по тем же правилам, но зовутся по-своему: Страж у Врат (8) и боссы поручений (18–22). s — подпись на поле, w — «сработало»
const B2KR={8:'forge',18:'hive',19:'arch',20:'sleep',21:'ice',22:'root'};
const B2RT={8:{forge:{i:'🗿',n:'Пробуждение',s:'Просыпается',hot:'просыпается',cool:'засыпает',x:'каждый ход просыпается всё больше и бьёт сильнее; холод и слабость снова клонят его в сон',h:'Берите карты на слабость и оружие холода: каждая усыпляет его на две ступени.'},watch:{h:'Две сильные карты лучше пяти слабых.'}},
 18:{hive:{i:'🛡',n:'Охрана',s:'Охрана',x:'пока жив хоть один охранник, начальник получает вдвое меньше урона; раз в четыре раунда прибегает новый',h:'Сначала охрана — или раны: они достают начальника и за чужими спинами.'}},
 19:{arch:{i:'📻',n:'Эхо в эфире',x:'повторяет всё, что слышал: карта, которую вы уже играли в этом бою, на треть слабее',h:'Нужна колода из разных карт: повторы он уже знает.'}},
 20:{sleep:{i:'⛓',n:'Клетка',s:'Клетка',w:'Клетка сломана!',x:'пока клетка цела, бьёт слабее, но если за ход нанести слишком много урона, пленница вырвется и ударит вдвое сильнее',h:'Бейте понемногу и кладите раны: они клетку не ломают. Ломайте, только когда сможете закрыться.'}},
 21:{ice:{n:'Холод поста'}},
 22:{root:{i:'🌊',n:'Отмель',x:'пока рядом есть утопленники, в конце раунда вода лечит его за каждого',h:'Сначала утопленники: выручат удары по всем и серия мелких карт.'}}};
const b2rt=(r,k)=>({...B2RULE[r],...((B2RT[k]||{})[r]||{})});
// угроза босса: у хозяев лабиринтов — в самом имени, у боссов кампании — по номеру экспедиции
const b2lord=k=>{const F=FOES[k]||{};return!!(F.boss||F.qb)},b2th=k=>thrK(k)||(b2lord(k)&&G?thrNow():0),b2nmOf=k=>thrK(k)===4||(k===BOSS&&b2th(k)===4),b2r2=k=>!b2nmOf(k)?'':k===BOSS?'watch':B2NM.r2[b2rk(k)];
// Кампания: сила врагов по экспедициям сезона (угроза I–IV): h, d — обычные; bh, bd — Страж (четвёртый — с завесой, как хозяева угрозы IV); qb — боссы поручений
const B2CMP={h:[0,1.05,1.18,1.25,1.35],d:[0,1,1.27,1.48,1.62],bh:[0,.83,.98,1.05,1],bd:[0,.86,1.03,1.12,1],qb:.88};
const b2is=(E,x)=>!!E&&(E.rule===x||E.r2===x);
const b2rk=k=>{if(B2KR[k])return B2KR[k];const b=k>=DB0?Math.floor((k-DB0)/DHOUR.length):-1;return Object.keys(B2RULE).find(x=>B2RULE[x].b===b)||''};
const B2ST={wound:['Рана','🩸','в конце раунда теряет столько здоровья, потом рана слабеет на 1'],weak:['Слабость','⬇','удары слабее: 1 — на треть, 3 — вдвое, 5 — на две трети; каждый раунд спадает на 1'],
 vuln:['Уязвимость','🎯','получает в полтора раза больше урона; число — сколько раундов'],stun:['Оглушение','💫','пропускает ход'],regen:['Регенерация','✚','в конце раунда лечится на это число, потом оно падает на 1; при полном здоровье не тратится']};
const B2FX={dmg:['⚔','урона'],sh:['🛡','щита'],heal:['❤','здоровья'],wound:['🩸','раны'],weak:['⬇','слабости'],vuln:['🎯','уязвимости'],stun:['💫','оглушение'],regen:['✚','регенерации'],draw:['🃏','карт взять'],en:['⚡','заряда'],pow:['💪','к ударам до конца боя']};

/* ---------- карты ---------- */
// основа и карты призваний написаны заново: c цена, dmg урон, sh щит, cmb +урон за каждую сыгранную в этот ход карту,
// ifv прибавка к урону по уязвимому, per +урон за каждое состояние врага, hold щит не спадёт, x сгорает, aoe по всем врагам, all всему отряду
const B2CARDS={
 strike:{c:1,dmg:6},guard:{c:1,sh:6},feint:{c:1,weak:1,draw:1},
 smash:{c:3,dmg:15,ifv:6},roar:{c:1,pow:2},hack:{c:2,dmg:8,wound:3},fury:{c:3,pow:4,draw:1,x:1},
 dash:{c:0,dmg:3,draw:1},dodge:{c:1,sh:4,draw:1},loop:{c:2,dmg:5,cmb:3},boost:{c:0,en:2,x:1},
 weakspot:{c:1,vuln:2,draw:1},reckon:{c:1,draw:2},reagent:{c:2,wound:5},analysis:{c:2,sh:10,draw:1},
 flash:{c:3,stun:1,x:1},talk:{c:1,weak:2,sh:3},scoop:{c:2,dmg:9,per:4},inspire:{c:2,regen:2,sh:3,pow:1},
 k_ward:{c:2,sh:9,dmg:5},k_vigil:{c:2,sh:7,hold:1},k_flash:{c:3,stun:1,weak:1,x:1},k_steady:{c:1,dmg:5,draw:1}};
const B2KEYS=['dmg','sh','heal','wound','weak','vuln','stun','regen','draw','en','pow'];
// Новые карты (PACK_NEW в pack.js) описаны сразу числами боя — поле b2. Кроме обычных ключей у них есть:
// pb — что получает ваш приспешник: atk удар, hp здоровье, wound и heal свойства, act бьёт сейчас же, sac уходит, а его здоровье прибавляется к урону;
// ещё pb: weak, gr (удар растёт каждый ход), arm (каждый ход даёт хозяину щит), sh щит самому зверю, dbl удваивает удар (не больше чем на dbl), rev возвращает погибшего со всей прокачкой;
// pat — к урону прибавляется удар вашего приспешника; против чужих: vsp — урон сверх обычного, pst — пропустит удар, unb — теряет половину прокачки;
// необычные: bmb/bn — взрыв через bn ходов, ech — следующая карта хода сработает дважды, thr — ответный урон, trp — рана первому, кто ударит, stl — украсть щит,
// coin — 50 на 50: урон врагу или coin урона себе, dice — плюс столько за каждое очко кубика, ret — вернуть в руку прошлую карту, xen — тратит весь заряд, урон за каждый,
// gw — сильнее за каждый прошлый розыгрыш этой карты, lst — прибавка, если карта в руке последняя, ice — заморозить дорогие карты соперника (врага — ослабить),
// drn — отнять заряд следующего хода, sv — смертельный удар не убьёт, det — рана врага срабатывает вся сразу, cb — с третьей карты хода даёт ещё карту и заряд
// легендарные (PACK_LEG): swp — поменяться долей здоровья с врагом, rwd — вернуть здоровье начала прошлого хода, pick — украсть карту из руки соперника (врага — сбить с хода),
// chp — до конца боя все карты на 1 дешевле, spr — удвоить состояния врага и перекинуть их на его подручных, rz — поднять павшего приспешника,
// dm/dmp — приговор: через dm ходов враг теряет долю dmp здоровья, rf — первый одиночный удар вернётся бившему, bmr — карта возвращается в руку и дорожает
// cl — какие плохие состояния снимает ('all' или список; раны — до cw единиц), mir — отдаёт свои состояния врагу, wrd — столько следующих состояний не подействуют,
// brk — сначала срывает щит, dsh — доля своего щита к урону, pw — урон за каждую единицу раны врага, dbl — удваивает его рану (не больше чем на dbl),
// low — урон, если здоровья меньше половины, self — плата здоровьем, ls — доля урона возвращается здоровьем, nx — заряд в начале следующего хода, re — сменить руку и взять на столько больше
const B2BAD=['wound','weak','vuln'];
const b2c={};
// остальные карты пересчитываются из старых: одно число вместо серий, яд, кровь и огонь — рана, шипы — щит; цена — по силе карты
function b2card(id){if(b2c[id])return b2c[id];const C=CARDS[id];if(!C)return null;const base=C.base||id;let o;
 if(C.pet){const p=C.pet,k=C.up?1.3:1;o={c:p.c,pet:{n:p.n,art:p.art,el:p.el,hp:Math.round(p.hp*k),atk:Math.ceil(p.atk*k)}};for(const x of ['wound','weak','heal','gr','arm','grd'])if(p[x])o.pet[x]=x==='weak'||x==='gr'||x==='grd'?p[x]:Math.ceil(p[x]*k)}
 else if(C.b2){o={...C.b2};if(o.pet){const k=C.up?1.3:1;o.pet={...o.pet,hp:Math.round(o.pet.hp*k),atk:Math.ceil(o.pet.atk*k)}}if(C.up)for(const k of ['sd','shl','ssh','csh','fon','fbx','syd','gel','cbd','cbs','cbw','whp','wfx','won','ka','par','rip','cbr','afs'])if(o[k])o[k]=Math.ceil(o[k]*1.3);if(o.pb){o.pb={...o.pb};if(C.up)for(const k of ['atk','hp','wound','heal','sh','arm'])if(o.pb[k])o.pb[k]=Math.ceil(o.pb[k]*1.3)}}
 else if(B2CARDS[base])o={...B2CARDS[base]};
 else{const s=(C.up&&CARDS[base]||C),d=s.d,n=v=>Math.max(0,Math.round(v));o={};const wide=s.aoe||d.rnd||d.chain;
  if(d.dmg)o.dmg=n(wide?d.dmg*(d.rnd?d.rnd*.55:d.chain?1.15:1.15):d.dmg*(d.hits||1)*(d.hits>1?.85:1)*1.1);if(wide&&d.dmg)o.aoe=1;
  const b=(d.block||0)+(d.thorns||0)*1.2+(d.if&&d.if.block?2:0);if(b)o.sh=n(b);if(d.keep)o.hold=1;if(d.heal)o.heal=n(d.heal*1.6);if(d.regen)o.regen=d.regen;
  const w=(d.poison||0)*.8+(d.bleed||0)*.9+(d.burn||0)*.9;if(w)o.wound=Math.max(1,n(w));if(wide&&!d.dmg)o.aoe=1;
  if(d.weak)o.weak=Math.min(3,d.weak);if(d.vuln)o.vuln=Math.min(3,d.vuln);if(d.stun){o.stun=1;o.x=1}if(d.frz)o.weak=(o.weak||0)+1;
  if(d.draw)o.draw=d.draw;if(d.en)o.en=d.en;if(d.fury)o.pow=d.fury;if(d.if&&d.if.dmg)o.ifv=d.if.dmg;if(d.pst)o.per=d.pst;if(d.all)o.all=1;if(s.x)o.x=1;
  // сильные карты (раньше их усиление стоило 2 и больше) — крупнее и дороже: на них стоит копить заряд
  const big=s.c>=3?1.9:s.c>=2?1.45:1;if(big>1)for(const k of ['dmg','sh','heal','wound'])if(o[k])o[k]=n(o[k]*big);
  if(!B2KEYS.some(k=>o[k]))o.draw=1;
  const v=(o.dmg||0)/6*(o.aoe?1.35:1)+(o.sh||0)/6.3*(o.all?1.5:1)*(o.hold?1.15:1)+(o.heal||0)/5*(o.all?1.5:1)+(o.wound||0)*((o.wound||0)+1)/2/7*(o.aoe?1.4:1)+(o.weak||0)*.55*(o.aoe?1.3:1)+(o.vuln||0)*.55+(o.stun||0)*2.6+(o.regen||0)*((o.regen||0)+1)/2/5.5*(o.all?1.5:1)+(o.draw||0)*.75+(o.en||0)*.9+(o.pow||0)*.8*(o.all?1.5:1)+(o.ifv||0)/14+(o.per||0)/5;
  o.c=Math.max(0,Math.min(6,Math.round(v*(o.x?.82:1)-.1)))}
 if(C.up)for(const k of ['dmg','sh','heal','wound','regen','bmb','thr','trp','stl','xen'])if(o[k])o[k]=Math.ceil(o[k]*1.3);
 if(C.up&&!C.pet&&!o.pb&&!['dmg','sh','heal','wound','regen'].some(k=>o[k])&&o.c>0)o.c--;
 {const s=C.up&&CARDS[base]||C,d=s.d;o.el=C.b2?C.b2.el||'steel':base==='reagent'?'poison':s.fx==='frost'||d.frz?'cold':s.fx==='storm'||d.chain?'bolt':s.fx==='fire'||s.fx==='blast'||d.burn?'fire':['wraith','mist','spirit'].includes(s.fx)?'mist':d.poison?'poison':s.it&&IT[s.it]&&IT[s.it].sl!=='hand'?b2itEl(s.it)||'steel':s.it&&b2itEl(s.it)||'steel'}
 o.n=C.n;o.id=id;o.foe=!!(o.dmg||o.wound||o.weak||o.vuln||o.stun||o.mir||o.dbl||o.pst||o.unb||o.bmb||o.stl||o.ice||o.drn||o.det||o.swp||o.pick||o.spr||o.dm||o.fbx||o.chl||o.prm||o.wbr);if(o.sec)o.foe=false;o.ally=!o.foe&&!o.all&&!!(o.sh||o.heal||o.regen||o.cl||o.wrd);return b2c[id]=o}
// колода боя — ровно та, что в редакторе (deckParts в fight.js): основа, карты призвания (первые две по две), найденные; из вещей карты дают только артефакты
function b2deck(h){return deckOf(h)}
// что дают характеристики сверх двойки — цифрами; b — надбавки, d — дуэль
const b2statHTML=(b,d)=>{const U={b},q=(s,c)=>b2stat(U,s,c),ag=Math.floor((b.agi||0)*(d?1.2:.6)),L=[['str','удары +'+q('str',1)+', дорогие (цена 3) +'+q('str',3)+(d?'; здоровье +'+Math.round((b.str||0)*DU.STR*100)+'%':'; каждая единица — ещё полтора здоровья')],['agi','щит от карт +'+q('agi',1)+', дорогих +'+q('agi',3)+'; каждый ход сам даёт '+ag+' щита'],['mind','раны +'+Math.floor(q('mind',1)*.7)+', дорогие +'+Math.floor(q('mind',3)*.7)+'; молнии и туман бьют от разума, если он выше силы; ваше поле сильнее на '+Math.floor((b.mind||0)/2)],['cha','лечение +'+q('cha',1)+'; приспешники: +'+Math.round(q('cha',2)*1.5)+' здоровья и +'+Math.round(q('cha',2)/2)+' к удару']];return`<div class="b2gl">${L.map(([s,t])=>`<span class="b2g"><b>${SN[s]} ${2+(b[s]||0)}</b> — ${t}</span>`).join('')}</div>`};
// характеристики: сила — удар, ловкость — щит, разум — рана, обаяние — лечение. Дорогая карта берёт от них больше.
const b2stat=(U,s,c)=>Math.floor((U.b[s]||0)*(.6+.35*Math.min(4,c)));
// bst — карта усилена инициативой: числа в полтора раза больше, счётчики состояний на 1
function b2eff(B,i,id,bst){const U=B.hs[i],c=b2card(id),o={...c},Y=U.sty;if(c.xen){o.c=Math.max(1,U.en);o.dmg=c.xen*o.c}if(c.bmr)o.c=c.c+U.cat.filter(x=>x===(CARDS[id].base||id)).length;if(c.rwd)o.heal=Math.max(0,(U.h1||0)-U.hp);if(c.gw)o.dmg+=c.gw*U.cat.filter(x=>x===(CARDS[id].base||id)).length;if(c.lst&&U.hand.length===1)o.dmg+=c.lst;if(c.cb&&U.pl>1){o.draw=(o.draw||0)+1;o.en=(o.en||0)+1}if(o.bmb)o.bmb+=b2stat(U,'str',c.c);if(o.dmg){o.dmg+=Math.max(b2stat(U,'str',c.c),['bolt','mist'].includes(c.el)?b2stat(U,'mind',c.c):0)+(c.cmb||0)*U.pl;if(c.dsh)o.dmg+=Math.round(U.sh*c.dsh/(B.d?1:B.sk||1));if(c.low&&U.hp*2<U.max)o.dmg+=c.low;if(c.pb&&c.pb.sac&&b2pet(B))o.dmg+=Math.round(b2pet(B).hp*c.pb.sac);if(c.pat&&b2pet(B))o.dmg+=Math.round(b2pet(B).atk*c.pat)}if(o.sh)o.sh+=b2stat(U,'agi',c.c);if(o.wound)o.wound+=Math.floor(b2stat(U,'mind',c.c)*.7);if(o.heal)o.heal+=b2stat(U,'cha',c.c);if(o.regen)o.regen+=Math.floor(b2stat(U,'cha',c.c)/3);if(o.wound&&B.mod==='heat')o.wound++;
 if(Y==='combo'){if(c.c===1&&!U.fr&&!c.xen)o.c=0;if(U.pl>1){const v=B.d?DU.CMB:3;if(o.dmg)o.dmg+=v;if(o.sh)o.sh+=v}}else if(Y==='heavy'&&c.c>=3)for(const k of ['dmg','sh','heal','wound'])if(o[k])o[k]=Math.ceil(o[k]*1.33);
 if(bst){for(const k of ['dmg','sh','heal','wound','bmb','thr','trp','stl'])if(o[k])o[k]=Math.ceil(o[k]*B2.BST);for(const k of ['weak','vuln','regen','pow','draw','wrd'])if(o[k])o[k]++}
 if(o.el==='steel'&&U.wel)o.el=U.wel;
 if(b2is(B.es[0],'arch')&&U.cat.includes(CARDS[id].base||id)){o.old=1;for(const k of ['dmg','sh','wound','heal'])if(o[k])o[k]=Math.max(1,Math.round(o[k]*.67))}
 if(o.pet){const q=b2stat(U,'cha',c.c),k=(Y==='heavy'&&c.c>=3?1.33:1)*(bst?B2.BST:1)*(o.old?.67:1),l=B.d?1:1+.05*(B.L-1);o.pet={...c.pet,hp:Math.round((c.pet.hp+q*1.5)*k*l),atk:Math.round((c.pet.atk+q/2)*k*l)}}
 if(o.pb){const q=b2stat(U,'cha',c.c),k=(Y==='heavy'&&c.c>=3?1.33:1)*(bst?B2.BST:1)*(o.old?.67:1),l=B.d?1:1+.05*(B.L-1),p=o.pb={...o.pb};if(p.hp)p.hp=Math.round((p.hp+q)*k*l);if(p.sh)p.sh=Math.round((p.sh+q)*k*l);if(p.atk)p.atk=Math.max(1,Math.round((p.atk+q/3)*k*l))}
 if(U.chp&&!c.xen&&!c.bmr&&o.c>1)o.c--;
 if(B.d&&o.pow)o.pow=Math.ceil(o.pow*DU.POW);if(U.dd>=B2STY[Y].dr&&o.draw)o.draw=0;if(U.de&&o.en&&!c.chn)o.en=0;return b2shK(B,b2effX(B,U,c,o,bst))}
// Щит в походе растёт вместе с ударами врага: B.sk считается в начале боя по его обычному удару (B2SK). В дуэли щит не меняется
const B2SK={from:18,per:32,max:2.3,camp:.4},b2skOf=(es,camp)=>{const v=(es[0]&&es[0].mv||[]).filter(m=>m.v&&m.i!=='ult').map(m=>m.v),h=v.length?Math.max(...v):0;return Math.round(Math.min(B2SK.max,1+Math.max(0,h-B2SK.from)/B2SK.per*(camp?B2SK.camp:1))*100)/100},b2sk=(B,v)=>B.d||!(B.sk>1)?v:Math.round(v*B.sk);
function b2shK(B,o){if(B.d||!(B.sk>1))return o;if(o.sh)o.sh=b2sk(B,o.sh);if(o.csh)o.csh=b2sk(B,o.csh);if(o.pb&&(o.pb.sh||o.pb.arm))o.pb={...o.pb,...(o.pb.sh?{sh:b2sk(B,o.pb.sh)}:{}),...(o.pb.arm?{arm:b2sk(B,o.pb.arm)}:{})};return o}

// случайность боя идёт из его зерна: любой телефон, повторив те же действия, получит то же самое
const b2rnd=B=>()=>{B.sd=(B.sd+0x6D2B79F5)|0;let t=Math.imul(B.sd^B.sd>>>15,1|B.sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* ---------- враги ---------- */
// o — условия: th угроза, el матёрый, swarm лишний подручный (логово, «Выводок»), mul поправка силы; лабиринт — dep глубина, str «Старшие»; кампания — camp
const b2st0=()=>({wound:0,weak:0,vuln:0,stun:0,regen:0});
// Чем враг ранит: p — яд (проходит сквозь щит), f — ожог, b — кровотечение (эти два — только если удар пробил щит).
// Метка по номеру врага, у хозяев лабиринтов — по стихии тела. Кого нет — не ранит.
const B2BITE={0:'b',2:'p',4:'b',5:'b',16:'b',18:'b',22:'p',23:'p',24:'b',25:'p',27:'b',29:'b',30:'p',32:'p',34:'p',36:'b',37:'p',38:'b',40:'p',41:'f',42:'p',43:'f',44:'b',45:'b'},
 B2BT={p:['☠','яд','poison','проходит сквозь щит; помогут защита от яда, «Оберег путника» или лечение','Яд'],f:['🔥','ожог','fire','только если удар пробьёт щит','Ожог'],b:['🩸','кровь','steel','только если удар пробьёт щит','Кровотечение']},
 B2WND={p:.13,f:.32,b:.32,MIN:2,MAX:{p:4,f:8,b:8},CUT:.85};
const b2bite=k=>B2BITE[k]||(k>=DB0?({poison:'p',fire:'f',steel:'b'})[b2fel(k)[0]]||'':'');
// яд слабее, потому что щит от него не спасает; первый обычный удар и приём ранят, за это сам удар чуть слабее
function b2arm(mv,t){if(!t)return mv;const H=mv.find(m=>m.i==='hit'),U=mv.find(m=>m.i==='ult'&&m.v);for(const m of [H,U])if(m){m.wound=Math.max(B2WND.MIN,Math.min(B2WND.MAX[t],Math.round(m.v*B2WND[t])));m.wt=t;m.v=Math.max(2,Math.round(m.v*B2WND.CUT))}return mv}
// сколько раны достанется герою: защита от стихии её уменьшает
const b2wnd=(H,M)=>M.wound?Math.max(1,Math.round(M.wound*(1-((H&&H.res||{})[B2BT[M.wt][2]]||0)))):0;
function b2moves(F,q){const z=F.z||[],hit=z.filter(Z=>Z.t==='atk'&&Z.act.atk),def=z.filter(Z=>Z.t==='def'),M=[];const mk=Z=>({i:'hit',n:Z.n,v:Math.max(3,Math.round(Z.act.atk*(Z.act.hits||1)*q.d)),weak:Z.act.weak||0,vuln:Z.act.vuln||0});
 const H=hit.map(mk);if(!H.length)H.push({i:'hit',n:def[0]?def[0].n:'Удар',v:Math.max(3,Math.round(5*q.d)),weak:0,vuln:0});
 const D=def.map(Z=>({i:'guard',n:Z.n,sh:Math.round(Z.hp*B2.GRD*q.h),v:Math.max(2,Math.round((Z.act.atk||2)*(Z.act.hits||1)*q.d*.55))}));
 const u=F.ult&&F.ult.a,U=u?{i:'ult',n:F.ult.n,all:1,v:u.atk?Math.round(u.atk*(u.hits||1)*(u.hits>1?.75:1)*q.d*B2.ULT*.72):0,weak:Math.min(2,(u.weak||0)+(u.sn?1:0)),vuln:Math.min(2,u.vuln||0),heal:u.heal?Math.round(u.heal*q.h*1.2):0}:null;
 // первый ход мягче: враг прикрывается и бьёт вполсилы — есть время осмотреться
 M.push(D[0]||{...H[0],v:Math.round(H[0].v*.6)},H[0],q.n>1?{...(H[1]||H[0]),all:1,v:Math.round((H[1]||H[0]).v*.72)}:H[1]||H[0]);if(U)M.push({i:'wind',n:U.n},U);if(D[1])M.push(D[1]);return M}
const b2hpOf=F=>(F.z||[]).filter(Z=>Z.t!=='skl').reduce((a,Z)=>a+Z.hp,0);
function b2foes(k,L,n,o){o=o||{};const F=foeNorm(FOES[k]||FOES[0]),boss=!!(F.boss||F.qb),nmr=b2nmOf(k)?1:0,G4=nmr?B2NM:B2,q={h:B2.FHP*(1+B2.FHPL*(L-1))*(1+G4.PHP*(n-1)),d:B2.FDMG*(1+B2.FDMGL*(L-1))*(1+G4.PDMG*(n-1))*(boss?B2.BDMG:1),n},A=addsOf(k),art=F.art||'dng-'+k,nm=F.name||(DNG[k]&&DNG[k].t)||'Враг';
 const rule=b2rk(k),[el,wk,rs]=b2fel(k),hk=thrK(k),th=hk||o.th||0,r2=b2r2(k),is=x=>rule===x||r2===x;if(o.camp&&!hk){q.h*=B2CMP[boss?'bh':'h'][th];q.d*=B2CMP[boss?'bd':'d'][th];if(boss&&k!==BOSS){q.h*=B2CMP.qb;q.d*=B2CMP.qb}}else if(th){q.h*=B2THR.h[th];q.d*=B2THR.d[th]}if(o.dep&&!hk){q.h*=B2DUN.h;q.d*=B2DUN.d}
 {const m=(o.mul||1)*(o.str?1.15:1)*(1+Math.max(0,(o.dep||0)-7)*.04);// матёрый в кампании набирает силу с экспедициями
  q.h*=m*(o.el?(o.camp?1.08+.05*th:1.25):1);q.d*=m*(o.el?(o.camp?1.03+.03*th:1.15):1)}
 const U=x=>({sh:0,st:b2st0(),pow:0,mi:0,tg:0,dn:0,im:0,el,wk,rs,...x,max:x.hp});
 const hp=Math.max(12,Math.round((Math.max(25,b2hpOf(F))+(F.p2?b2hpOf(F.p2)*.8:0))*q.h*(boss?B2.BHP:1)*(A&&!boss?.85:1))),bt=b2bite(k),mv=b2arm(b2moves(F,q),bt);if(is('salt'))mv.forEach(m=>{if(m.sh)m.sh=Math.round(m.sh*1.5)});
 // у босса одна длинная полоса: на двух третях и на трети зовёт приспешников, на трети ещё и меняет повадки
 const es=[U({name:nm,art,hp,mv,boss:boss?1:0,el1:o.el?1:0,rule,r2,nm:nmr,ph:0,...(F.p2?{p2:{n:F.p2.name,mv:b2arm(b2moves(F.p2,q),bt)}}:{})})];
 if(A){const a=ADDS[A[0]],v=Math.max(2,Math.round(a.atk*(a.hits||1)*q.d*(boss?.5:.6))),T={name:a.n,art:a.art,hp:Math.max(5,Math.round(a.hp*q.h*(boss?.7:.8))),add:1,mv:[{i:'hit',n:'Удар',v,weak:a.weak||0,vuln:a.vuln||0,...(['wolf','wasp'].includes(A[0])?{wound:1,wt:'b'}:{})}]};
  if(boss)es[0].sm={...T,el,wk,rs};for(let i=0;i<(boss?(is('root')||is('hive')?(n>2?2:1):0)+(o.swarm?1:0):Math.min(B2ADM,Math.min(2,n<2?1:A[1])+(th>=2?1:0)+(o.swarm?1:0)));i++)es.push(U(T))}
 const M=es[0];if(is('hive'))M.gd=es.length-1;if(is('forge')){M.ht=0;M.hk=Math.max(1,Math.round(Math.max(...mv.map(m=>m.v||0))*.09))}if(is('sleep')){M.hurt=0;M.th=Math.round(M.max*.11)}return es}
// подручных у врага не больше трёх; с угрозы II обычный враг приводит на одного больше, а босс на каждой трети зовёт ещё одного сверх прежнего
const B2ADM=3,b2sumMax=B=>B2ADM;
function b2summon(B,n,ev){const T=B.es[0].sm;if(!T)return;for(let q=0;q<n;q++){if(b2live(B.es).length-1>=b2sumMax(B))return;const al=b2live(B.hs),R=b2rnd(B),E={sh:0,st:b2st0(),pow:0,mi:0,dn:0,im:0,nw:1,...JSON.parse(JSON.stringify(T)),max:T.hp,tg:al[Math.floor(R()*al.length)]||0},j=B.es.findIndex((x,i)=>i&&x.dn);
  if(j>0)B.es[j]=E;else B.es.push(E);const q=j>0?j:B.es.length-1;ev.push({w:'e'+q,t:'come'});b2trigAll(B,'pet',E,ev,'e'+q,{P:E,pw:'e'+q})}b2gd(B)}
// гвардия роя: сколько ос прикрывает королеву
const b2gd=B=>{const M=B.es[0];if(b2is(M,'hive'))M.gd=b2live(B.es).filter(i=>i&&B.es[i].hp>0).length};

/* ---------- ход боя ---------- */
// сила героя: уровень, улучшенные карты и артефакты. d — надбавка сложности
const b2pow=h=>(h.lvl||1)+Math.min(14,((h.dk&&h.dk.u)||[]).length)*.3+eqList(h).filter(id=>IT[id].r).length*.35;
// боец из героя: здоровье, характеристики сверх двойки, стиль, стихии вещей, колода
function b2hero(h,s){const hp=hpMax(h)*B2.HP,g=b2gear(h),y=B2STY[s]?s:'even';return{id:h.id,name:h.name,arch:h.arch,color:h.color,hp,max:hp,sh:0,st:b2st0(),pow:0,en:0,pl:0,dn:0,hold:0,sty:y,ini:B2.INI+(y==='even'?1:0),seal:b2seals(b2deck(h)),sec:[],fz:[],cat:[],wel:g.wel,res:g.res,dd:0,de:0,ic:0,nh:0,fr:0,b:Object.fromEntries(ST.map(s=>[s,Math.max(0,eff(h,s)-2)])),draw:shuffle(b2deck(h)),hand:[],disc:[]}}
function b2new(list,k,d,sty,o){const L=Math.max(1,Math.round(list.reduce((a,h)=>a+b2pow(h),0)/list.length)+(d||0)),B={k,L,r:0,ph:'me',cur:0,seq:0,sd:Math.floor(Math.random()*4294967296)|0,
 mod:Math.random()<.6?['storm','fog','heat','night'][Math.floor(Math.random()*4)]:'',
 hs:list.map(h=>b2hero(h,sty&&sty[h.id])),es:b2foes(k,L,list.length,o),F:{},H:[]};B.sk=b2skOf(B.es,o&&o.camp);
 b2round(B);return B}
// размах: какая доля удара достаётся каждому (правила — sweep.js)
const B2SWG=.5;
const b2live=a=>a.map((u,i)=>u.dn?-1:i).filter(i=>i>=0);
function b2take(U,n,R){for(let q=0;q<n&&U.hand.length<B2.HMAX;q++){if(!U.draw.length){if(!U.disc.length)return;U.draw=shuffle(U.disc,R);U.disc=[]}U.hand.push(U.draw.pop())}}
const b2en=r=>Math.min(B2.ENM,B2.EN0+r-1);
function b2round(B){B.r++;B.ph='me';const fev=[];if(b2is(B.es[0],'sleep'))B.es[0].hurt=0;for(const U of B.hs){if(U.dn)continue;U.sh=b2keep(B,U);U.hold=0;U.pl=0;U.dd=U.de=U.ic=U.nh=U.fr=U.tk=U.thr=U.trp=U.ec=U.rf=0;U.h1=U.h0||U.hp;U.h0=U.hp;U.en=b2en(B.r)+(b2is(B.es[0],'ice')&&!B.es[0].dn?0:Math.min(B2STY[U.sty].carry,U.en))+(U.nx||0);U.nx=0;b2take(U,Math.max(0,B2.HAND-U.hand.length),b2rnd(B));U.end=0;
  // стужа: самые дорогие карты в руке замерзают на этот ход
  U.fz=b2is(B.es[0],'ice')&&!B.es[0].dn&&B.r>1?U.hand.map((id,q)=>q).sort((a,b)=>b2card(U.hand[b]).c-b2card(U.hand[a]).c).slice(0,B.es[0].ph>1?2:1):[]}
 const al=b2live(B.hs),R=b2rnd(B);B.es.forEach(E=>{if(!E.dn)E.tg=al[Math.floor(R()*al.length)]});if(B.hs[B.cur].dn)B.cur=al[0];
 // прибавки поля и печатей, подготовленные карты; что случилось — в B.fev, экран покажет
 const c0=B.cur;for(const i of al){if(B.ph!=='me')break;b2begin(B,i,fev)}if(B.ph==='me'&&!B.hs[c0].dn)B.cur=c0;if(fev.length)B.fev=fev;else delete B.fev}
const b2mv=E=>E.mv[E.mi%E.mv.length];
// сколько ударит с поправками: слабость бьющего, уязвимость цели
// el — стихия удара: у героя её несёт карта, у врага она своя
const b2elm=(T,v,el,S)=>!T||!el?v:T.res?Math.round(v*(1-(T.res[el]||0))*(S&&S.nm&&(T.res[el]||0)<B2NM.NEED?B2NM.bare:1)):T.nm&&T.wk!==el?Math.floor(v*B2NM.veil):T.wk===el?Math.ceil(v*B2EM.weak):T.rs===el?Math.floor(v*B2EM.rs):v;
// слабость копится: чем больше наложено, тем слабее удар. Доля, на которую он слабее, по числу слабости; предел 5, у боссов 3 — иначе отряд вчетвером держал бы их беспомощными
const B2WK=[0,1/3,.43,.52,.6,.67],b2wk=n=>B2WK[Math.min(B2WK.length-1,n||0)];
const b2val=(S,T,v,el)=>{v+=S.pow||0;if(b2is(S,'sleep'))v=Math.round(v*(S.hurt>S.th?1.6:.8));if(S.st.weak)v=Math.floor(v*(1-b2wk(S.st.weak))+1e-9);if(T&&T.st.vuln)v=Math.floor(v*1.5);v=b2elm(T,v,el||S.el,S);if(T&&T.gd&&S.hand)v=Math.ceil(v/2);return Math.max(0,v)};
function b2hit(S,T,v,ev,w,el){v=b2val(S,T,v,el);if(T.cap)v=Math.min(v,T.cap);const b=Math.min(T.sh,v);T.sh-=b;const l=Math.min(T.hp,v-b);T.hp-=l;ev.push({w,t:'dmg',v:l,b,...(S.hand&&T.wk&&T.wk===el?{wk:1}:S.hand&&(T.nm||T.rs&&T.rs===el)?{rs:T.nm?2:1}:{})});
 if(b2is(T,'sleep')){const o=T.hurt>T.th;T.hurt+=l;if(!o&&T.hurt>T.th&&T.hp>0)ev.push({w,t:'wake'})}
 if(b&&b2is(T,'salt')&&S.hand){const v2=Math.ceil(b/2),b2=Math.min(S.sh,v2);S.sh-=b2;S.hp=Math.max(0,S.hp-(v2-b2));ev.push({w:'h'+S.ix,t:'dmg',v:v2-b2,b:b2,mir:1})}return l}
const b2add=(T,k,v,ev,w)=>{if(!v)return;if(T.wrd&&(k==='stun'||B2BAD.includes(k))){T.wrd--;ev.push({w,t:'wblk'});return}T.st[k]=k==='weak'?Math.max(T.st[k],Math.min(T.boss?3:B2WK.length-1,T.st[k]+v)):k==='vuln'?Math.min(3,T.st[k]+v):T.st[k]+v;ev.push({w,t:k,v})};
// снять плохие состояния: L — 'all' или список
// рана снимается не вся, а до cw единиц: иначе одна повязка обесценивает целую колоду ран
function b2clear(H,L,cw,ev,w){let n=0;for(const k of L==='all'?B2BAD:L.split(' '))if(H.st[k]){H.st[k]-=k==='wound'?Math.min(cw,H.st[k]):H.st[k];n++}if(n)ev.push({w,t:'clr',v:n});return n}
// враг без здоровья падает; босс на двух третях и на трети зовёт приспешников; пал главный — подручные разбегаются
// отложенные взрывы: счётчик идёт в конце хода того, на ком мина; щит принимает удар
function b2bomb(U,ev,w){if(!U.bm||!U.bm.length)return;U.bm=U.bm.map(([n,v])=>[n-1,v]);for(const[n,v0]of U.bm)if(n<=0&&U.hp>0){let v=b2elm(U,v0,'fire');if(U.gd)v=Math.ceil(v/2);if(U.cap)v=Math.min(v,U.cap);const b=Math.min(U.sh,v);U.sh-=b;const l=Math.min(U.hp,v-b);U.hp-=l;ev.push({w,t:'boom'},{w,t:'dmg',v:l,b})}U.bm=U.bm.filter(x=>x[0]>0)}
// ответ на удар: колючки и капкан. T — кого ударили, S — кто бил
function b2thorn(T,S,ev,w){if(T.thr&&S.hp>0){const v=Math.min(S.hp,T.thr);S.hp-=v;ev.push({w,t:'dmg',v,b:0,mir:1})}if(T.trp&&S.hp>0){ev.push({w,t:'trap'});b2add(S,'wound',T.trp,ev,w);T.trp=0}}
// «Вторая жизнь»: один смертельный удар оставляет пятую часть здоровья
function b2saved(U,ev,w,S,sw){if(U.sec&&b2pact(U,ev,w,S,sw))return;if(!U.sv||U.hp>0||U.dn)return;U.sv=0;U.hp=Math.max(1,Math.round(U.max*.2));if(ev)ev.push({w,t:'saved'})}
function b2dead(B,ev){B.es.forEach((E,i)=>b2saved(E,ev,'e'+i,B.d?B.hs[0]:null,'h0'));const M=B.es[0];if(M.boss&&!M.dn&&M.hp>0){const p=M.hp<=M.max/3?2:M.hp<=M.max*2/3?1:0;if(p>M.ph){const n=p-M.ph;M.ph=p;if(M.sm)b2summon(B,n+(B.hs.length>2?1:0)+(b2th(B.k)>1||B.L>4?1:0),ev);if(p===2){if(M.p2){M.name=M.p2.n;M.mv=M.p2.mv;M.mi=0}ev.push({w:'e0',t:'form'})}}}
 B.es.forEach((E,i)=>{if(E.dn||E.hp>0)return;E.dn=1;E.hp=0;ev.push({w:'e'+i,t:'dead'})});b2gd(B);
 if(M.dn)B.es.forEach((E,i)=>{if(!E.dn){E.dn=1;ev.push({w:'e'+i,t:'flee'})}});if(!b2live(B.es).length&&b2live(B.hs).length)B.ph='win'}
function b2lost(B,ev){B.hs.forEach((U,i)=>b2saved(U,ev,'h'+i,B.es[0],'e0'));for(const U of B.hs)if(!U.dn&&U.hp<=0){U.dn=1;U.hand=[]}if(!b2live(B.hs).length)B.ph='lose';else if(B.hs[B.cur].dn)B.cur=b2live(B.hs)[0]}
const b2fog=(B,E,v)=>{if(B.mod==='fog'&&E.add)v=Math.ceil(v*2/3);const k=b2fk(B);return k==='frost'?Math.ceil(v*(B.F.x?.6:.75)):k==='fog'?Math.max(1,v-Math.round(Math.min(7,v*.3))):k==='core'?Math.ceil(v*1.5):v};
const b2can=(B,i,ci)=>{const U=B.hs[i],id=U&&!U.dn&&U.hand[ci],c=id&&b2eff(B,i,id);return!!c&&B.ph==='me'&&!U.lk&&c.c<=U.en&&!U.fz.includes(ci)&&!(c.chn&&U.pl)&&!(c.sec&&b2secFull(U,id))};
// инициатива: +1 заряд, раз за ход
const b2canCh=(B,i)=>{const U=B.hs[i];return!!U&&!U.dn&&B.ph==='me'&&U.ini>0&&!U.ic&&!U.lk};
function b2charge(B,i){if(!b2canCh(B,i))return[];const U=B.hs[i];U.ini--;U.ic=1;U.en++;return[{w:'h'+i,t:'en',v:1}]}
// сыграть карту ci героя i. t — цель: номер врага у атак, номер героя у щита и лечения
function b2play(B,i,ci,t,bst){const ev=[];if(!b2can(B,i,ci))return ev;const U=B.hs[i],id=U.hand[ci];bst=bst&&U.ini>0;let c=b2eff(B,i,id,bst);const sw=t===8&&b2swOk(B,id);if(bst)U.ini--;U.ix=i;if(sw)c={...c,aoe:1,swg:1};U.en-=c.c;U.dis=0;const lg=b2logNew(B,'card','h'+i,B.d&&c.sec?'_sec':id,{...(bst?{b:1}:{}),...(sw?{m:'размах'}:{})});if(sw)ev.push({w:'h'+i,t:'sweep'});U.hand.splice(ci,1);U.fz=U.fz.map(x=>x>ci?x-1:x);if(!c.x)U.disc.push(id);
 const foe=B.d?B.es[0]:null,ep=B.d?B.es.slice(1).filter(x=>!x.dn):[];if(foe&&b2card(id).c>=3)b2trig(B,foe,'big',U,ev,'e0','h'+i,{id});
 const R=foe&&B.rs?b2respond(B,i,id,ev):null,stop=!!(R&&R.stop)||U.hp<=0;
 if(stop);else if(c.sec){U.sec=[...(U.sec||[]),[CARDS[id].base||id,(bst?1:0)|(CARDS[id].up?2:0)]];ev.push({w:'h'+i,t:'hide'})}
 else if(c.chn){U.chn=[id,bst?1:0,t|0];U.lk=1;U.en=0;ev.push({w:'h'+i,t:'chn'});if(c.csh){U.sh+=c.csh;ev.push({w:'h'+i,t:'sh',v:c.csh})}}
 else b2run(B,i,c,id,t,ev);
 B.rcut=null;if(!stop)b2circle(B,i,c,id,ev,t);b2done(B,i,stop?{c:c.c,el:c.el,n:c.n}:c,id,ev);{const x=ep.find(q=>q.dn);if(x&&foe.hp>0)b2trig(B,foe,'petdead',U,ev,'e0','h'+i,{P:x})}
 if(foe&&foe.hp>0&&foe.hp*2<foe.max&&!foe.dn)b2trig(B,foe,'low',U,ev,'e0','h'+i);b2dead(B,ev);b2lost(B,ev);b2logFill(B,lg,ev);delete b2pH(B).pf;return ev}
// действие карты без цены и руки
function b2run(B,i,c,id,t,ev){const U=B.hs[i],foe=B.d?B.es[0]:null;if(c.fld){b2fdSet(B,c.fld,ev,U,'h'+i);if(c.ffv)B.F.n=40}if(c.fpet){const Q=b2pet(B);b2fdSet(B,B2FEL2[Q?Q.el:'']||'grove',ev,U,'h'+i)}if(c.fdb&&b2fk(B)){B.F.x=1;ev.push({w:'h'+i,t:'deep'})}if(c.ach){U.ach=1;ev.push({w:'h'+i,t:'eng'})}if(c.egg){(B.d?U:B).egg=1;ev.push({w:'h'+i,t:'egg'})}if(foe&&(c.fld||c.sh||c.heal))b2trig(B,foe,'guard',U,ev,'e0','h'+i);if(c.fex&&b2fk(B))B.F.n=Math.min(40,B.F.n+c.fex*(B.d?2:1));
 for(const k of ['env','shb','hlb','pk','dis'])if(c[k]){U[k]=k==='env'||k==='shb'?(U[k]||0)+c[k]:k==='pk'?b2petIx(B)+1||1:c[k];ev.push({w:'h'+i,t:'eng'})}
 const L=b2live(B.es),T=c.foe?(c.aoe?L:[L.includes(t)?t:L[0]]):[],aimW=t===9&&!c.aoe&&!!c.dmg&&!!b2wall(B,1);b2wallPre(B,i,c,ev);
 const times=U.ec&&!c.ech?2:1;if(times>1){U.ec=0;ev.push({w:'h'+i,t:'echo'})}
 for(let z=0;z<times;z++){
 // размах: всем достаётся доля удара, добавки карты — только первому
 const cA=c,sp=cA.swg?U.pow-Math.round(U.pow*B2SWG):0;U.pow-=sp;
 for(const j of T){const c=cA.swg&&j!==T[0]?b2swC(cA):cA,E=B.es[j],w='e'+j,X=B.d?B.es[0]:E;if(E.hp<=0)continue;
  if(B.d&&!j&&E.rf&&c.dmg){E.rf=0;const v=Math.min(U.hp,b2val(U,null,c.dmg));U.hp-=v;ev.push({w,t:'refl'},{w:'h'+i,t:'dmg',v,b:0,mir:1});continue}
  if(c.swp){const a=U.hp/U.max,b=E.hp/E.max,cap=Math.round(E.max*.35),eh=Math.max(1,Math.min(E.hp+cap,Math.max(E.hp-cap,Math.round(a*E.max)))),uh=Math.max(1,Math.round(b*U.max));if(eh<E.hp)ev.push({w,t:'dmg',v:E.hp-eh,b:0});else if(eh>E.hp)ev.push({w,t:'heal',v:eh-E.hp});if(uh>U.hp)ev.push({w:'h'+i,t:'heal',v:uh-U.hp});else if(uh<U.hp)ev.push({w:'h'+i,t:'dmg',v:U.hp-uh,b:0});E.hp=eh;U.hp=uh;ev.push({w,t:'swap'})}
  if(c.pick){if(X.hand){if(X.hand.length&&U.hand.length<B2.HMAX){const q=Math.floor(b2rnd(B)()*X.hand.length);U.hand.push(X.hand.splice(q,1)[0]);ev.push({w:'e0',t:'pick'})}}else if(!E.st.stun){E.st.stun=1;ev.push({w,t:'stun',v:1})}}
  if(c.dm&&!(X.dm&&X.dm[0])){X.dm=[c.dm,Math.round(c.dmp*100)];ev.push({w:B.d?'e0':w,t:'doom',v:c.dm})}
  if(c.coin){const ok=b2rnd(B)()<.5;ev.push({w:'h'+i,t:'coin',v:ok?1:0});if(!ok){const q=Math.min(U.hp-1,c.coin);U.hp-=q;if(q)ev.push({w:'h'+i,t:'dmg',v:q,b:0});continue}}
  if(c.stl&&E.sh){const s=Math.min(c.stl,E.sh);E.sh-=s;U.sh+=s;ev.push({w,t:'stolen',v:s},{w:'h'+i,t:'sh',v:s})}
  if(c.bmb){X.bm=[...(X.bm||[]),[c.bn||1,c.bmb]].slice(-4);ev.push({w:B.d?'e0':w,t:'bomb',v:c.bn||1})}
  if(c.ice){if(X.hand){X.nfz=Math.min(3,(X.nfz||0)+c.ice);ev.push({w:'e0',t:'ice',v:c.ice})}else b2add(E,'weak',1,ev,w)}if(c.drn&&X.hand){X.nx=Math.max(-2,(X.nx||0)-c.drn);ev.push({w:'e0',t:'drn',v:c.drn})}
  if(c.brk&&E.sh){E.sh=0;ev.push({w,t:'brk'})}if(c.dmg){let v=c.dmg;if(B.mod==='night'&&!U.nh)v+=3;if(c.ifv&&E.st.vuln)v+=c.ifv;if(c.per)v+=c.per*Object.values(E.st).filter(x=>x>0).length;if(c.vsp&&E.add)v+=c.vsp;if(c.dice){const r=1+Math.floor(b2rnd(B)()*6);v+=c.dice*r;ev.push({w:'h'+i,t:'dice',v:r})}if(c.pw)v+=Math.min(12,Math.round(c.pw*E.st.wound));if(c.swg)v=Math.max(1,Math.round(v*B2SWG));if(foe&&!j)v=b2rcut(B,v,ev,i);if(foe&&!j&&!v){ev.push({w,t:'miss'});continue}if(b2wall(B,1)){v=b2wallHit(B,i,v,c,ev,aimW);if(v<=0)continue}if(foe&&!j&&!c.aoe&&b2fgd(B)){const gq=b2fgd(B),G=B.es[gq];ev.push({w:'e'+gq,t:'block'});const l=b2hit(U,G,B.d&&b2fk(B)==='fog'?Math.ceil(v/2):v,ev,'e'+gq,c.el);if(U.env&&G.hp>0)b2add(G,'wound',U.env,ev,'e'+gq);if((c.ls||c.lsp)&&l){const b=U.hp;U.hp=Math.min(U.max,U.hp+Math.ceil(l*((c.ls||0)+(c.lsp||0))));if(U.hp>b)ev.push({w:'h'+i,t:'heal',v:U.hp-b})}}
  else{if(foe&&!j){const x={v:b2val(U,E,v,c.el)};b2trig(B,E,'hit',U,ev,'e0','h'+i,x);if(x.cancel)continue;}const pq=foe&&!j&&!c.aoe?B.es.findIndex((x,q)=>q&&!x.dn&&x.hp>0&&x.grd===1):-1;if(pq>0){const h=Math.floor(v/2);v-=h;b2hit(U,B.es[pq],h,ev,'e'+pq,c.el)}if(B.d&&E.add&&b2fk(B)==='fog')v=Math.ceil(v/2);const c0=E.cap;if(c.big&&c0)E.cap=Math.round(c0*c.big);const l=b2hit(U,E,v,ev,w,c.el);if(c0)E.cap=c0;const cn=(c.chl||0)+(U.ach?1:0);if(cn&&!c.aoe)b2chain(B,j,v,cn+(c.chl&&b2pet(B)?1:0)+(c.chl&&b2fk(B)==='storm'?1:0)+(c.chl&&b2seal(U,'spark')?1:0),c.el==='steel'?'bolt':c.el,ev);if(U.env&&E.hp>0)b2add(E,'wound',U.env,ev,w);if((c.ls||c.lsp)&&l){const b=U.hp;U.hp=Math.min(U.max,U.hp+Math.ceil(l*((c.ls||0)+(c.lsp||0))));if(U.hp>b)ev.push({w:'h'+i,t:'heal',v:U.hp-b})}if(B.d&&!j)b2thorn(E,U,ev,'h'+i)}}
  if(c.spr){for(const k of B2BAD)if(E.st[k])b2add(E,k,E.st[k],ev,w);for(const[q,O]of B.es.entries())if(O!==E&&!O.dn&&O.hp>0)for(const k of B2BAD)if(E.st[k])b2add(O,k,Math.ceil(E.st[k]/2),ev,'e'+q)}
  if(c.det&&E.st.wound&&E.hp>0){let v=B.d?duWdAll(E.st.wound):E.st.wound*(E.st.wound+1)/2;if(E.cap)v=Math.min(v,E.cap);v=Math.min(E.hp,v);E.hp-=v;E.st.wound=0;ev.push({w,t:'dmg',v,b:0,wd:1})}
  if(E.add&&!E.dn&&E.hp>0){if(c.unb)b2unboost(E,ev,w);if(c.pst)b2add(E,'stun',1,ev,w)}if(c.dbl)b2add(E,'wound',Math.min(c.dbl,E.st.wound),ev,w);if(c.mir){for(const k of B2BAD)if(U.st[k])b2add(E,k,k==='wound'?Math.min(c.cw,U.st[k]):U.st[k],ev,w);b2clear(U,'all',c.cw,ev,'h'+i)}
  b2add(E,'wound',c.wound?Math.max(1,b2elm(E,c.wound,c.el)):0,ev,w);if(E.ht>0&&(c.weak||(c.el==='cold'&&(c.dmg||c.wound)))){const n=Math.min(2,E.ht);E.ht-=n;E.pow=Math.max(0,E.pow-n*E.hk);ev.push({w,t:'cool',v:n})}b2add(E,'weak',c.weak,ev,w);b2add(E,'vuln',c.vuln,ev,w);if(c.stun){if(E.im)ev.push({w,t:'immune'});else b2add(E,'stun',1,ev,w)}if(!z)b2react(B,i,B.d&&!j&&c.dmg&&!c.aoe&&b2fgd(B)||j,c,id,ev);if(foe&&!j&&(c.wound||c.weak||c.vuln))b2trig(B,E,'debuff',U,ev,'e0','h'+i)}
 U.pow+=sp;
 const A=c.all?b2live(B.hs):[c.ally&&B.hs[t]&&!B.hs[t].dn?t:i];
 for(const j of A){const H=B.hs[j],w='h'+j;const back=v=>{const q=L.find(x=>B.es[x].hp>0&&!B.es[x].dn);if(q!=null&&v>0)b2raw(B.es[q],v,ev,'e'+q)};if(c.sh){H.sh+=c.sh;ev.push({w,t:'sh',v:c.sh});if(U.shb&&j===i)back(Math.ceil(c.sh*U.shb/100/(B.d?1:B.sk||1)))}if(c.heal){const b=H.hp;H.hp=Math.min(H.max,H.hp+c.heal);ev.push({w,t:'heal',v:H.hp-b});if(U.hlb)back(c.heal)}b2add(H,'regen',c.regen,ev,w);if(c.pow){H.pow+=c.pow;ev.push({w,t:'pow',v:c.pow})}if(c.hold)H.hold=1;if(c.cl)b2clear(H,c.cl,c.cw||0,ev,w);if(c.wrd){H.wrd=Math.min(3,(H.wrd||0)+c.wrd);ev.push({w,t:'ward',v:c.wrd})}if(c.thr){H.thr=(H.thr||0)+c.thr;ev.push({w,t:'thr',v:c.thr})}if(c.trp)H.trp=(H.trp||0)+c.trp;if(c.sv)H.sv=1;if(c.rf){H.rf=1;ev.push({w,t:'rfon'})}if(c.rwd){const n=H.st.wound;if(n){H.st.wound=0;ev.push({w,t:'clr',v:1})}}}
 }
 if(c.ech)U.ec=1;if(c.chp){U.chp=1;ev.push({w:'h'+i,t:'chp'})}if(c.rz)b2raise(B,ev);
 if(c.self){const v=Math.min(U.hp-1,c.self);if(v>0){U.hp-=v;ev.push({w:'h'+i,t:'dmg',v,b:0,wd:1})}}if(c.nx){U.nx=Math.min(6,(U.nx||0)+c.nx);ev.push({w:'h'+i,t:'nx',v:c.nx})}
 let np=null;if(c.pet){np=b2call(B,c.pet,ev);if(foe)b2trig(B,foe,'pet',U,ev,'e0','h'+i,{P:np,pw:b2pw(B,np)});if(np.dn||np.hp<=0)np=null}if(c.pb&&!(c.pet&&!np)&&(b2pet(B)||c.pb.rev))b2boost(B,c.pb,ev,np);
 if(c.pbn&&b2pet(B))for(let q=Math.min(3,Math.max(1,U.pl));q>0&&B.es[0].hp>0;q--)ev.push(...b2petAct(B,1));if(c.fac&&b2pet(B)&&b2fk(B)&&B.es[0].hp>0)ev.push(...b2petAct(B,1));if(c.fpl)b2pulse(B,i,ev);
 if(c.fbx){B.F={k:'',n:0};ev.push({w:'h'+i,t:'fdend'})}}
// после розыгрыша: счёт карт, заряд, добор
function b2done(B,i,c,id,ev){const U=B.hs[i];if(c.chn||c.sec)c={...c,dmg:0,en:0,draw:0};
 U.cat.push(CARDS[id].base||id);if(c.dmg)U.nh=1;U.pl++;if(U.sty==='combo'&&b2card(id).c===1)U.fr=1;if(c.en){U.en+=c.en;U.de=1;ev.push({w:'h'+i,t:'en',v:c.en})}if(c.draw){b2take(U,c.draw,b2rnd(B));U.dd++}if(c.re){const n=U.hand.length;U.disc.push(...U.hand);U.hand=[];U.fz=[];b2take(U,n+c.re,b2rnd(B))}
 if(c.bmr){const q=U.disc.lastIndexOf(id);if(q>=0&&U.hand.length<B2.HMAX){U.hand.push(U.disc.splice(q,1)[0]);ev.push({w:'h'+i,t:'ret'})}}
 if(c.ret){const self=CARDS[id].base||id,last=[...U.cat].reverse().find(x=>x!==self),q=last?U.disc.map(x=>CARDS[x].base||x).lastIndexOf(last):-1;if(q>=0&&U.hand.length<B2.HMAX){U.hand.push(U.disc.splice(q,1)[0]);ev.push({w:'h'+i,t:'ret'})}}
 b2dead(B,ev);const M=B.es[0];if(B.ph==='me'&&b2is(M,'watch')&&U.pl>2&&!M.dn&&!M.st.stun){ev.push({w:'e0',t:'gaze'});b2hit(M,U,b2gaze(M),ev,'h'+i)}
 b2lost(B,ev);if(B.ph==='me')b2after(B,i,c,id,ev)}
/* ---------- приспешники героев ---------- */
// До трёх на сторону (B2PN): в походе — на весь отряд (B.pets), в дуэли — у каждого свои (U.pets). Место в ряду не меняется: событие m0…m2 — это место.
// Бьют в конце хода героев. В походе заслоняют их: одиночный удар врага сперва достаётся одному из них, и только остаток — герою; удар по всем задевает каждого вполсилы.
// В дуэли каждый дерётся с тем, кто стоит напротив (то же место), а если там пусто — бьёт соперника; чужой защитник принимает удары на себя.
// pf — кого игрок выбрал для этой карты: кого усилить или, когда мест нет, кого сменить. Живёт один розыгрыш. Без выбора усиливаем самого сильного, сменяем самого слабого
const B2PN=3,b2pH=B=>B.d?B.hs[0]:B;
// бой, начатый до обновления, хранил одного: U.pet
const b2petsOf=H=>{if(H.pet){H.pets=[H.pet];delete H.pet}return H.pets||(H.pets=[])},b2pets=B=>b2petsOf(b2pH(B)),b2palive=B=>b2pets(B).filter(P=>!P.dn);
const b2petStr=P=>P.atk*3+P.hp*.2+(P.gr||0)*4,b2petKeep=P=>P.atk*2.5+P.hp*.5+(P.gr||0)*6+(P.heal||0)*3+(P.arm||0)*2+(P.grd===2?12:0),b2petIx=B=>{const L=b2pets(B),f=b2pH(B).pf;if(f!=null&&L[f]&&!L[f].dn)return f;let q=-1;L.forEach((P,i)=>{if(!P.dn&&(q<0||b2petStr(P)>b2petStr(L[q])))q=i});return q};
const b2pet=B=>b2pets(B)[b2petIx(B)]||null,b2pw=(B,P)=>'m'+Math.max(0,b2pets(B).indexOf(P));
// Прокачка (P.g — сколько прибавили карты и рост) не теряется, если звать четвёртого: он сменяет самого слабого и забирает её. Пропадает она только со смертью
const B2PG=['atk','hp','wound','heal','weak','gr','arm'];
function b2grow(P,k,v){if(!v)return;P.g=P.g||{};if(k==='weak')v=Math.min(v,Math.max(0,2-P.weak));if(k==='gr')v=Math.min(v,Math.max(0,3-P.gr));if(!v)return;P.g[k]=(P.g[k]||0)+v;if(k==='hp'){P.max+=v;P.hp+=v}else P[k]=(P[k]||0)+v}
// поставить в ряд: свободное место, потом место павшего, потом вместо самого слабого. Возвращает, кого сменил
function b2petPut(B,P){const L=b2pets(B),H=b2pH(B);if(L.includes(P))return null;let q=L.findIndex(x=>x.gone),O=null;if(q<0&&L.length<B2PN)q=L.length;if(q<0&&(q=L.findIndex(x=>x.dn))>=0)H.lp=L[q];if(q<0){q=b2petOut(B);O=L[q]}L[q]=P;return O}
// кто уйдёт, если звать четвёртого
function b2petOut(B){const L=b2pets(B),f=b2pH(B).pf;if(f!=null&&L[f]&&!L[f].dn)return f;let q=0;L.forEach((x,i)=>{if(b2petKeep(x)<b2petKeep(L[q]))q=i});return q}
// нужно ли для карты выбирать своего: call — кого сменить, boost — кого усилить
const b2ptMode=(B,c)=>{if(!c||c.chn)return'';const n=b2palive(B).length;return c.pet||c.psf||c.rz?n>=B2PN?'call':'':n>1&&(c.pb&&!c.pb.all&&!c.pb.rev||c.pat||c.pk||c.pbn||c.fpet)?'boost':''},b2ptIx=(B,c)=>{const m=b2ptMode(B,c);return m==='call'?b2petOut(B):m?b2petIx(B):-1};
// nw — только что призван: первый удар — в конце следующего хода хозяина. Кто пришёл из подготовленной карты, уже ждал ход и бьёт сразу
const B2REL={on:0};
function b2call(B,p,ev){const P={name:p.n,art:p.art,el:p.el,hp:p.hp,max:p.hp,atk:p.atk,wound:p.wound||0,weak:p.weak||0,heal:p.heal||0,gr:p.gr||0,arm:p.arm||0,ch:p.ch||0,grd:p.grd||0,ls:p.ls||0,sh:0,st:b2st0(),pow:0,dn:0,add:1,nw:B2REL.on?0:1,g:{}},O=b2petPut(B,P);if(O){P.ch=Math.max(P.ch,O.ch||0);P.grd=Math.max(P.grd,O.grd||0);P.ls=P.ls||O.ls||0;P.sh=O.sh||0;for(const k of B2PG)b2grow(P,k,(O.g||{})[k])}ev.push({w:b2pw(B,P),t:'call'});return P}
// последний погибший приспешник: павший ещё лежит в ряду или его запомнил хозяин (lp)
const b2petLost=B=>b2pets(B).filter(P=>P.dn&&!P.gone).pop()||b2pH(B).lp||null;
// вернуть павшего: с места в ряду он встаёт там же
function b2petBack(B,L,o){const H=b2pH(B),q=b2pets(B).indexOf(L),P={...JSON.parse(JSON.stringify(L)),dn:0,gone:0,nw:0,sh:0,st:b2st0(),pow:0,...o};if(H.lp===L||q<0)delete H.lp;if(q>=0)b2pets(B)[q]=P;else b2petPut(B,P);return P}
// «Зов павших»: в дуэли встаёт последний погибший приспешник (чужой или свой) со всей прокачкой, в походе — павший подручный врага, иначе груда костей
function b2raise(B,ev){let P=null;if(B.d){const E=B.es[0],e=B.es.slice(1).filter(x=>x.dn&&!x.gone).pop()||E.lp;if(e){P=JSON.parse(JSON.stringify(e));if(E.lp===e)delete E.lp;else e.gone=1}else{const L=b2petLost(B);if(L){P=b2petBack(B,L,{hp:L.max,nw:1});ev.push({w:b2pw(B,P),t:'call'},{w:b2pw(B,P),t:'raise'});return}}}
 else{const E=B.es.find((x,q)=>q&&x.dn&&x.add&&!x.raised);if(E){P={name:E.name,art:E.art,el:E.el||'mist',max:E.max,atk:Math.max(3,Math.round(((E.mv&&E.mv[0]&&E.mv[0].v)||6)*.7)),wound:0,weak:0,heal:0,gr:0,arm:0,g:{}};E.raised=1}}
 if(!P)P={name:'Груда костей',art:'df-22',el:'mist',max:18+B.L*2,atk:5+Math.round(B.L/2),wound:0,weak:0,heal:0,gr:1,arm:0,g:{}};Object.assign(P,{nw:1,hp:P.max,dn:0,gone:0,sh:0,st:b2st0(),pow:0,add:1});b2petPut(B,P);ev.push({w:b2pw(B,P),t:'call'},{w:b2pw(B,P),t:'raise'})}
// приговор: счётчик идёт в конце хода приговорённого, щит не спасает
function b2doom(U,ev,w){if(!U.dm||!U.dm[0]||U.hp<=0)return;U.dm[0]--;if(U.dm[0]>0)return;let v=Math.round(U.max*U.dm[1]/100);if(U.cap)v=Math.min(v,U.cap);v=Math.min(U.hp,v);U.hp-=v;U.dm=null;ev.push({w,t:'doomed'},{w,t:'dmg',v,b:0})}
// чужой зверь забывает половину того, чему его научили
function b2unboost(E,ev,w){const g=E.g||{};if(!B2PG.some(k=>g[k]))return;for(const k of B2PG)if(g[k]){const v=Math.ceil(g[k]/2);if(k==='hp'){E.max-=v;E.hp=Math.max(1,Math.min(E.hp,E.max))}else E[k]=Math.max(k==='atk'?1:0,E[k]-v);g[k]-=v}ev.push({w,t:'unb'})}
// карта для приспешника: крепнет, бьёт вне очереди или уходит, отдав силы. T — кому, без него — выбранному. all — всей стае разом
function b2boost(B,p,ev,T){let P=T||b2pet(B);
 if(p.rev){const L=b2petLost(B);if(L&&b2palive(B).length<B2PN){const Q=b2petBack(B,L,{hp:Math.max(1,Math.round(L.max*p.rev)),nw:1});ev.push({w:b2pw(B,Q),t:'call'})}return}
 if(!P)return;if(p.all){for(const Q of b2palive(B))b2boost(B,{...p,all:0},ev,Q);return}const w=b2pw(B,P);
 if(p.sac){P.dn=1;P.hp=0;ev.push({w,t:'dead'});return}
 const a=(p.atk||0)+(p.dbl?Math.min(p.dbl,P.atk):0);if(p.hp){b2grow(P,'hp',p.hp);ev.push({w,t:'heal',v:p.hp})}if(a){b2grow(P,'atk',a);ev.push({w,t:'pow',v:a})}if(p.evo){const g=P.g||{};b2grow(P,'hp',Math.min(24,g.hp||0));b2grow(P,'atk',Math.min(12,g.atk||0));ev.push({w,t:'evo'})}if(p.ch)P.ch=Math.min(3,(P.ch||0)+p.ch);if(p.grd)P.grd=Math.max(P.grd||0,p.grd);if(p.ls)P.ls=Math.max(P.ls||0,p.ls);for(const k of ['wound','heal','weak','gr','arm'])b2grow(P,k,p[k]);if(p.gr)ev.push({w,t:'grow'});if(p.sh){P.sh=(P.sh||0)+p.sh;ev.push({w,t:'sh',v:p.sh})}if(p.act&&B.es[0].hp>0)ev.push(...b2petAct(B,1,b2pets(B).indexOf(P)))}
// с кем дерётся приспешник на месте q: в походе — с главным врагом, в дуэли — с защитником, с тем, кто напротив, или с самим соперником
// самого соперника в дуэли звери бьют слабее, чем друг друга: втроём они иначе решают бой за три хода
const B2PH=.7,b2petVs=(B,q)=>{if(!B.d)return 0;const g=b2fgd(B),E=B.es[q+1];return g||(E&&!E.dn&&E.hp>0?q+1:0)};
// q — место в ряду, без него бьёт выбранный. extra — удар вне очереди: без роста и щита хозяину
function b2petAct(B,extra,q){const ev=[],L=b2pets(B);if(q==null)q=b2petIx(B);const P=L[q];if(!P||P.dn||B.es[0].dn||B.es[0].hp<=0)return ev;const me='m'+q;if(P.nw){if(!extra)P.nw=0;return ev}if(P.st.stun){P.st.stun=0;ev.push({w:me,t:'skip'});return ev}
 const k=b2fk(B),own=B.hs[B.d?0:B.cur]||B.hs[0];
 for(let z=0;z<(k==='core'?2:1);z++){const j=b2petVs(B,q),T=B.es[j],w='e'+j;if(!T||T.hp<=0)break;ev.push({w:me,t:'bite'});let pv=P.atk+b2petF(B,P);if(B.d&&!j)pv=Math.ceil(pv*B2PH);if(b2wall(B,1)){pv=b2wallPet(B,P,pv,ev);if(P.dn)break;if(pv<=0)continue}const l=b2hit({pow:P.pow,st:P.st,el:P.el},T,pv,ev,w,P.el),wd=(P.wound||0)+(k==='bog'?b2fv(B,1):0);
  if(wd)b2add(T,'wound',Math.max(1,b2elm(T,wd,P.el)),ev,w);if(P.weak||k==='frost')b2add(T,'weak',(P.weak||0)+(k==='frost'?1:0),ev,w);
  if(P.ls&&l&&own&&own.hp>0&&own.hp<own.max){const b=own.hp;own.hp=Math.min(own.max,own.hp+Math.ceil(l*P.ls/100));ev.push({w:'h'+B.hs.indexOf(own),t:'heal',v:own.hp-b})}
  const n=(P.ch||0)+(k==='storm'?1:0);if(n)b2chain(B,j,P.atk+b2petF(B,P),n,'bolt',ev)}
 if(P.heal){const A=b2live(B.hs).sort((a,b)=>B.hs[a].hp/B.hs[a].max-B.hs[b].hp/B.hs[b].max),H=B.hs[A[0]];if(H&&H.hp<H.max){const b=H.hp;H.hp=Math.min(H.max,H.hp+P.heal);ev.push({w:'h'+A[0],t:'heal',v:H.hp-b})}}
 if(!extra){if(P.arm){const H=B.hs[B.d?0:b2live(B.hs).sort((a,b)=>B.hs[a].hp/B.hs[a].max-B.hs[b].hp/B.hs[b].max)[0]];if(H){H.sh+=P.arm;ev.push({w:'h'+B.hs.indexOf(H),t:'sh',v:P.arm})}}if(P.gr){b2grow(P,'atk',P.gr);ev.push({w:me,t:'pow',v:P.gr})}
  if(k==='grove'&&P.hp<P.max){const b=P.hp;P.hp=Math.min(P.max,P.hp+b2fv(B,5));ev.push({w:me,t:'heal',v:P.hp-b})}if(k==='ruins'){const v=b2fv(B,6);P.sh=(P.sh||0)+v;ev.push({w:me,t:'sh',v})}}
 b2dead(B,ev);return ev}
// конец хода: бьют все по очереди
const b2petsAct=B=>{const ev=[];for(let q=0;q<b2pets(B).length;q++)ev.push(...b2petAct(B,0,q));return ev};
// защитник (grd 2) заслоняет хозяина целиком, пока жив и не оглушён. В походе он прикрывает и от ударов по всем — того, кому хуже
const b2guards=P=>!!P&&!P.dn&&P.hp>0&&P.grd===2&&!P.st.stun,b2wardIx=B=>b2pets(B).some(b2guards)?b2live(B.hs).sort((a,b)=>B.hs[a].hp/B.hs[a].max-B.hs[b].hp/B.hs[b].max)[0]:-1;
// номер чужого защитника в дуэли, 0 — нет
const b2fgd=B=>B.d?Math.max(0,B.es.findIndex((E,q)=>q&&b2guards(E))):0;
// кто примет удар врага: защитник, а без него — у кого больше здоровья
const b2tank=L=>L.find(b2guards)||L.filter(P=>!P.dn&&P.hp>0).sort((a,b)=>b.hp+(b.sh||0)-a.hp-(a.sh||0))[0]||null;
const b2petHurt=(B,P,v,k,ev)=>{const s=Math.min(P.sh||0,v);P.sh=(P.sh||0)-s;const fog=b2fk(B)==='fog',g=Math.min(fog?P.hp*2:P.hp,v-s);P.hp=Math.max(0,P.hp-(fog?Math.ceil(g/2):g));if(ev){const w=b2pw(B,P);ev.push({w,t:'dmg',v:g,b:s});if(P.hp<=0){P.dn=1;ev.push({w,t:'dead'})}}else if(P.hp<=0)P.dn=1;return v-s-g};
// удар врага сперва принимает приспешник; возвращает, сколько прошло дальше
function b2guard(B,v,ev){const P=b2tank(b2pets(B));return!P||!v?v:b2petHurt(B,P,v,0,ev)}
// удар по всем: каждый приспешник, кроме защитника, получает B2PAL удара
const B2PAL=.5,b2sweep=(B,L,v,ev)=>{const g=L.find(b2guards);for(const P of L)if(P!==g&&!P.dn&&P.hp>0&&v>0)b2petHurt(B,P,Math.ceil(v*B2PAL*(P.st.vuln?1.5:1)),0,ev)};
const b2gaze=M=>Math.max(2,Math.round(Math.max(...M.mv.map(m=>m.v||0))*.35));
// ход одного врага
function b2act(B,i){const ev=[],E=B.es[i],al=b2live(B.hs);if(!E||E.dn||!al.length)return ev;const w='e'+i;if(E.nw){E.nw=0;ev.push({w,t:'fresh'});return ev}E.sh=b2fk(B)==='ruins'?Math.floor(E.sh/2):0;
 // оглушённый босс приём не теряет, а откладывает; после этого два хода его не оглушить
 if(E.st.stun){E.st.stun=0;E.im=Math.max(E.im||0,E.boss?3:1);ev.push({w,t:'skip'});if(!E.boss&&b2mv(E).i==='ult')E.mi++;return ev}if(E.im)E.im--;
 let M=b2mv(E);E.mi++;
 // каждый полный круг ходов враг злее: отсидеться за щитом не выйдет
 if(E.mi%E.mv.length===0&&!E.add){const v=Math.max(1,Math.round(Math.max(...E.mv.map(m=>m.v||0))*B2.RAGE));E.pow+=v;ev.push({w,t:'pow',v})}
 if(M.i==='wind'){ev.push({w,t:'wind',n:M.n});b2trigAll(B,'third',E,ev,w);b2dead(B,ev);return ev}if(M.i==='ult')b2trigAll(B,'big',E,ev,w);
 if(M.i==='guard'&&b2wallFoe(B,E,ev))M={...M,sh:Math.round(M.sh*.4)};if(M.v&&b2wall(B,0)){M=b2wallSwing(B,E,M,w,ev);if(E.hp<=0){b2dead(B,ev);return ev}}if(M.sh){E.sh+=M.sh;ev.push({w,t:'sh',v:M.sh});b2trigAll(B,'guard',E,ev,w)}const pt=b2palive(B);if(M.heal){const b=E.hp;E.hp=Math.min(E.max,E.hp+M.heal);ev.push({w,t:'heal',v:E.hp-b})}
 if(M.v&&M.all)b2sweep(B,b2pets(B),b2val(E,null,b2fog(B,E,M.v)),ev);const T=M.all?al:[al.includes(E.tg)?E.tg:al[0]];for(const j of T){const H=B.hs[j],h0=H.hp;let hit=1;if(M.v){const x={v:b2val(E,H,b2fog(B,E,M.v))};b2trig(B,H,'hit',E,ev,'h'+j,w,x);if(x.cancel)continue;if(E.hp<=0)break}const RS=M.v&&H.rsx?b2stance(B,j,E,M,ev,w):null;if(E.hp<=0)break;if(M.v&&!M.all&&H.rf){H.rf=0;const v=Math.min(E.hp,b2val(E,null,b2fog(B,E,M.v)));E.hp-=v;ev.push({w:'h'+j,t:'refl'},{w,t:'dmg',v,b:0,mir:1});continue}if(M.v&&b2pet(B)&&(!M.all||b2wardIx(B)===j)){const v=b2guard(B,Math.min(RS?RS.cap:1e9,b2val(E,H,b2fog(B,E,M.v))),ev);hit=v>0;if(v){const b=Math.min(H.sh,v);H.sh-=b;const l=Math.min(H.hp,v-b);H.hp-=l;ev.push({w:'h'+j,t:'dmg',v:l,b});b2took(E,H,b,l,ev,'h'+j,B.sk)}}else if(M.v){if(RS)H.cap=Math.max(1,RS.cap);b2hit(E,H,b2fog(B,E,M.v),ev,'h'+j);if(RS)delete H.cap}if(M.v&&hit)b2thorn(H,E,ev,w);if(M.wound&&hit&&H.hp>0&&(M.wt==='p'||H.hp<h0))b2add(H,'wound',b2wnd(H,M),ev,'h'+j);if(M.weak){b2add(H,'weak',M.weak,ev,'h'+j);H.fw=1}if(M.vuln){b2add(H,'vuln',M.vuln,ev,'h'+j);H.fv=1}if(H.hp>0&&(H.st.wound||M.weak||M.vuln)&&(M.wound||M.weak||M.vuln))b2trig(B,H,'debuff',E,ev,'h'+j,w);if(H.hp>0&&H.hp*2<H.max)b2trig(B,H,'low',E,ev,'h'+j,w)}
 {const x=pt.find(P=>P.dn);if(x)b2trigAll(B,'petdead',E,ev,w,{P:x})}
 if(b2is(E,'forge')){E.ht++;E.pow+=E.hk;ev.push({w,t:'hot'})}
 b2lost(B,ev);if(B.ph!=='lose')b2dead(B,ev);return ev}
// конец раунда: раны, лечение, счётчики. То, что враг наложил в этом раунде, начинает убывать со следующего
function b2tick(B){const ev=[],M0=B.es[0],L0=b2live(B.es);if(B.mod==='storm'&&L0.length){const j=L0[Math.floor(b2rnd(B)()*L0.length)],E=B.es[j],v=Math.min(E.hp,3+Math.round(B.L*.6));E.hp-=v;ev.push({w:'e'+j,t:'dmg',v,b:0,st:1})}
 if(b2is(M0,'root')&&!M0.dn&&M0.hp>0){const a=B.es.filter((E,i)=>i&&!E.dn&&E.hp>0).length,b=M0.hp;if(a){M0.hp=Math.min(M0.max,M0.hp+a*b2root(M0));ev.push({w:'e0',t:'heal',v:M0.hp-b})}}
 if(b2is(M0,'hive')&&!M0.dn&&B.r%4===0)b2summon(B,1,ev);
 const one=(U,w)=>{if(U.dn)return;const s=U.st;b2fdTick(B,U,ev,w);b2bomb(U,ev,w);b2doom(U,ev,w);if(s.wound){const l=Math.min(U.hp,s.wound);U.hp-=l;s.wound--;ev.push({w,t:'dmg',v:l,b:0,wd:1})}if(s.regen&&U.hp>0&&U.hp<U.max){const b=U.hp;U.hp=Math.min(U.max,U.hp+s.regen);s.regen--;ev.push({w,t:'heal',v:U.hp-b})}
  if(s.weak&&!U.fw)s.weak--;if(s.vuln&&!U.fv)s.vuln--;U.fw=U.fv=0};
 B.es.forEach((E,i)=>one(E,'e'+i));b2dead(B,ev);if(B.ph==='win')return ev;B.hs.forEach((H,i)=>one(H,'h'+i));b2fdEnd(B,ev,'e0');b2lost(B,ev);return ev}
// весь ход врага разом: так считает тот, кто закончил ход, а экран показывает его по шагам
function b2foeAll(B){delete B.pf;B.ph='foe';b2petsAct(B);for(let i=0;i<B.es.length&&B.ph==='foe';i++)b2act(B,i);if(B.ph==='foe')b2tick(B);if(B.ph==='foe')b2round(B)}
const b2root=M=>Math.max(2,Math.round(M.max*.05));
// намерение словами и числом: что сделает враг и кого заденет
function b2int(B,i){if(B.d)return{i:'',s:'',v:0};const E=B.es[i],M=b2mv(E),many=B.hs.length>1;if(E.nw)return{i:'stun',s:'Только пришёл: ударит со следующего хода'};if(E.st.stun)return{i:'stun',s:'Оглушён: пропустит ход'};if(M.i==='wind'){const U=E.mv[(E.mi+1)%E.mv.length];return{i:'wind',n:M.n,s:'Готовит «'+M.n+'» — сработает через ход'+(U.v?': удар '+b2val(E,null,U.v)+(many?' каждому':''):'')}}
 const T=B.hs[E.tg],v=M.v?b2val(E,M.all?(many?null:B.hs[0]):T,b2fog(B,E,M.v)):0,p=[];if(M.v&&M.i!=='ult'&&b2wallHolds(B))p.push('ударит в стену на '+v);else if(M.v)p.push(many?'удар '+v+' → '+(M.all?'все':T.name):'ударит на '+v);if(M.v&&b2wall(B,0)&&(M.i==='ult'||!b2wallHolds(B)))p.push('стена погасит '+Math.round(b2wlCut(b2wall(B,0),E.el)*100)+'%');if(M.i==='guard'&&b2wallNext(B,E))p.push('поставит: '+B2WL[E.wsp.k].n.toLowerCase());if(M.sh)p.push(many?'щит '+M.sh:'закроется щитом '+M.sh);if(M.wound)p.push(B2BT[M.wt][1]+' '+b2wnd(M.all&&many?null:M.all?B.hs[0]:T,M));if(M.heal)p.push('вылечится на '+M.heal);if(M.weak)p.push('ослабит');if(M.vuln)p.push('сделает уязвимым'+(many&&M.all?'и':''));
 const s=p.join(', ')||'выжидает';return{i:M.i,n:M.n,v,wd:M.wound?B2BT[M.wt][0]+b2wnd(M.all?null:T,M):'',all:M.all?1:0,tg:E.tg,s:s[0].toUpperCase()+s.slice(1)}}
// сколько прилетит герою в этот ход врага, уже за вычетом щита
function b2inc(B,j){if(B.d)return 0;let n=0;const L=b2pets(B).map(P=>({...P})),take=v=>{const P=b2tank(L);return P?b2petHurt(B,P,v,0,null):v},H=B.hs[j],al=b2live(B.hs);const wq=b2wallQ(B);B.es.forEach((E,i)=>{if(E.dn||E.st.stun||E.nw)return;const M=wq(E,b2mv(E));if(!M.v)return;if(M.all){const v=b2val(E,H,b2fog(B,E,M.v)),gd=L.some(b2guards);b2sweep(B,L,b2val(E,null,b2fog(B,E,M.v)),null);n+=gd&&b2wardIx(B)===j?take(v):v;return}const t=al.includes(E.tg)?E.tg:al[0],v=take(b2val(E,B.hs[t],b2fog(B,E,M.v)));if(t===j)n+=v});return Math.max(0,n-H.sh)}
// бот для настройки баланса: перебирает ходы по одному (и с усилением) и берёт лучший
function b2bot(B){const i=B.cur,U=B.hs[i];const score=X=>{if(X.ph==='win')return 1e4;if(X.ph==='lose')return-1e4;let s=0;const root=b2is(X.es[0],'root');X.es.forEach((E,j)=>{if(E.dn){s+=j?14:25;return}s-=E.hp*(j?1.15:1);if(j&&root)s-=b2root(X.es[0])*2;if(j&&X.es[0].gd)s-=6;if(!j&&E.ht)s-=E.ht*2;if(!j&&E.wall)s-=E.wall.hp*.45+4;const w=E.st.wound;s+=Math.min(E.hp,w*(w+1)/2)*.8+E.st.vuln*2+E.st.weak*3+(E.st.stun?10:0)});
  if(X.wall)s+=Math.min(40,X.wall.hp)*.3+3;X.hs.forEach((H,j)=>{if(H.dn)return;const inc=b2inc(X,j),left=H.hp-inc;s-=inc*(left<=0?9:left<H.max*.35?2.2:1.35);s+=j===X.cur?b2palive(X).reduce((a,P)=>a+Math.min(40,P.hp)*.5+P.atk*2.5+(P.gr||0)*5+(P.arm||0)*2+Math.min(20,P.sh||0)*.4,0):0;s+=H.hp*1.2+H.pow*4+Math.min(H.max-H.hp,H.st.regen*(H.st.regen+1)/2)*.8+Math.min(B2STY[H.sty].carry,H.en)*(H.sty==='heavy'?3.2:2)+H.hand.length*.5+H.ini*5+(H.nx||0)*2-(H.st.wound*(H.st.wound+1)/2+H.st.weak*3+H.st.vuln*3)+(H.wrd||0)*1.5+(H.sec||[]).length*7+(H.chn?22:0)+b2ctrV(X,H)});return s};
 const b0=score(B);let best=null;const tryX=(ci,t,b,ch)=>{const X=JSON.parse(JSON.stringify(B));if(ch)b2charge(X,i);if(!b2can(X,i,ci))return;b2play(X,i,ci,t,b);const v=score(X)-b0;if(!best||v>best.v)best={v,ci,t,b,ch}};
 U.hand.forEach((id,ci)=>{const c=b2card(id),Ts=c.foe&&!c.aoe?b2live(B.es):c.ally?b2live(B.hs):[0];if(c.dmg&&!c.aoe&&B.es[0].wall)Ts.push(9);if(b2swOk(B,id))Ts.push(8);for(const t of Ts){if(b2can(B,i,ci)){tryX(ci,t,0,0);if(U.ini>0)tryX(ci,t,1,0)}else if(b2canCh(B,i)&&c.c===U.en+1)tryX(ci,t,0,1)}});return best&&best.v>0?best:null}
