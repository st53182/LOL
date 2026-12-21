// Туманный Компас — контракты: генератор поручений. Заказчик × цель × условие × развязка — почти четыре тысячи сочетаний.
// Доска контрактов висит в лагере, на метеостанциях и в факториях: три предложения, меняются каждые четыре дня. Взять можно два сразу.
// Состояние: G.ct = {q номер последнего, off: {b, L}, ac: [{s зерно, n сделано, d день, st, cell, land}]}. Всё остальное считается из зерна.
const CTW=[ // заказчики по порядку DWHO: как говорит, чем недоволен
 'Она не плачет, а говорит ровно, и от этого тяжелее. ','«Тысяча благодарностей, — он уже считает на пальцах. — Вы пока ничего не сделали? Тогда пятьсот». ','Она засыпает на полуслове и тут же просыпается. ','Он не поднимает глаз от чертежей: «Консорциум это не финансирует. Это финансирую я». ',
 'Он говорит слишком громко, потому что себя почти не слышит. ','Сумка у него пустая, кроме одного конверта. ','Он молчит минуту, потом чертит веслом на песке. ','Она смеётся, хотя новости у неё плохие. ',
 '«Руку? Об этом потом». Он оглядывается на дверь. ','Она записывает каждое ваше слово. ','Они говорят по очереди и всё равно спорят. ','Из палатки говорит голос. Внутрь он просит не заходить. '];
// цели: текст с подстановками, сколько нужно, трудность
const CTG=[
 {id:'hunt',n:'Охота',x:c=>`Туман нынче кусается. Победите врагов: ${c.need}. Любых, лишь бы их стало меньше.`,need:R=>2+Math.floor(R()*2),p:1},
 {id:'beast',n:'Особый зверь',x:c=>`На этой земле объявился ${FOES[c.k].name.toLowerCase()}. Место отмечено на карте. Сделайте так, чтобы он больше не объявлялся.`,need:()=>1,p:2},
 {id:'herbs',n:'Сборы',x:c=>`Нужно вот что: «${IT[c.ing].n}», штук: ${c.need}. Принесите к любой доске. Зачем — лучше не спрашивайте.`,need:R=>2+Math.floor(R()*2),p:1},
 {id:'maze',n:'Вниз и обратно',x:()=>'Спуститесь в любой лабиринт и пройдите его. Мне нужен не лабиринт, мне нужен тот, кто вернётся и расскажет.',need:()=>1,p:3},
 {id:'skill',n:'Показать класс',x:c=>`Слухи о вас ходят разные. Докажите: пройдите проверки с навыком «${SKN[c.sk]}», раз: ${c.need}.`,need:R=>2+Math.floor(R()*2),p:1},
 {id:'puz',n:'Головой, а не руками',x:c=>`Нужны люди, которые думают. Разгадайте загадки или механизмы: ${c.need}.`,need:()=>2,p:2},
 {id:'place',n:'Место на карте',x:()=>'Отметка на карте — и больше ничего сказать не могу. Дойдите и разберитесь. На месте поймёте.',need:()=>1,p:1.5},
 {id:'far',n:'За край земли',x:c=>`Место отмечено, но не здесь: ${MAPS[c.land]?MAPS[c.land].n:'другая земля'}. Дойдите и разберитесь, что там осталось.`,need:()=>1,p:3}];
const CTC=[ // условия
 {n:'',x:''},{n:'Срок',x:'Шесть дней, потом поздно.',days:6,m:1.3},{n:'Хрупкое дело',x:'Одно поражение или бегство из боя — и договор разорван.',frag:1,m:1.35},
 {n:'Слежка',x:'За вами уже идут: кто-то ещё хочет того же.',spy:1,m:1.2},{n:'Залог',x:'4 золота вперёд. Вернутся вдвое.',pay:4,m:1},{n:'Дурной знак',x:'Дело проклятое: каждому −1 рассудок сразу, зато и награда — артефакт.',curse:1,m:1.1}];
const CTS=[ // что ждёт на отмеченном месте: текст, варианты [подпись, характеристика, навык, сложность], удача, неудача
 ['Ящик с печатью, вросший в землю. Он тёплый и тикает.',[['Разобрать замок','mind','mech',7],['Вырвать из земли','str','climb',8],['Послушать и дождаться паузы','agi','stealth',7]],'Внутри — письма, ни одно не отправлено. И ходики.','Тиканье ускоряется. Вы успеваете отбежать, почти.'],
 ['Дом без дверей. В окне горит лампа, и кто-то машет вам — слишком размеренно.',[['Залезть через крышу','agi','climb',7],['Помахать в ответ и заговорить','cha','pers',7],['Сосчитать взмахи','mind','lore',8]],'Это механическая кукла. В руке у неё то, за чем вас послали.','Кукла машет другой рукой. В другой руке — кочерга.'],
 ['Радиомачта посреди поля поёт человеческим голосом. Вокруг лежат птицы, живые, просто слушают.',[['Настроиться на волну','mind','nav',7],['Допеть вторым голосом','cha','pers',8],['Срубить провод','str','mech',7]],'Песня заканчивается. В аппаратной вы находите запись — ровно то, что искали.','Мачта берёт такую ноту, что из носа идёт кровь.'],
 ['Свежая могила с вашей фамилией. Лопата воткнута рядом, как приглашение.',[['Копать','str','surv',7],['Прочитать даты','mind','lore',7],['Уйти и тихо вернуться сзади','agi','stealth',8]],'В могиле чемодан, а в чемодане всё, что нужно заказчику. И записка: «Не опоздайте».','Земля осыпается под ногами. Впору оказалось.'],
 ['Караван стоит, как стоял: чай разлит, папиросы дымятся. Людей нет, и вьюки не тронуты.',[['Найти следы','mind','surv',7],['Позвать их по именам из журнала','cha','pers',8],['Быстро взять нужное и уйти','agi','stealth',7]],'Один отзывается — из тумана, спокойно: «Берите. Нам уже хватает».','Отзываются все сразу. Вы бежите, пока не кончается дыхание.'],
 ['Столб с сотней указателей, и все показывают на вас.',[['Повернуть нужный','mind','nav',7],['Выдернуть столб','str','climb',8],['Спросить дорогу','cha','pers',7]],'Указатели разом отворачиваются, и за столбом открывается тайник.','Указатель бьёт вас по затылку. Направление верное.']];
const CTT=[ // развязки: текст, варианты [подпись, текст, золото×, опыт×, вещь, отношения, рассудок]
 ['«Вы и правда это сделали». Похоже, на вас ставили — и ставили против.',[['Взять плату','Вам отсчитывают честно, до монеты.',1,1,''],['Потребовать долю выигрыша','Вас уважают. Не любят, но уважают.',1.6,.8,'',{comp:-1}],['Отдать плату проигравшему','Он запомнит. Такое в тумане стоит дороже денег.',0,1.8,'c',{set:1}]]],
 ['Заказчик открывает свёрток и бледнеет: это не то. Это лучше — и гораздо хуже.',[['Не спрашивать','Меньше знаешь — крепче спишь. Платят хорошо.',1.4,.8,''],['Спросить','Вам рассказывают. Ночью вы долго не гасите фонарь.',1,1.8,'',{v31:1},-1],['Забрать находку себе','Заказчик почти рад.',.3,1,'r']]],
 ['На доске уже нет вашего контракта. «Какой контракт? — удивляется заказчик. — Я вас впервые вижу».',[['Показать расписку','Он читает собственный почерк и молча достаёт кошель.',1.2,1,''],['Рассмеяться и уйти','Через час вас догоняет мальчишка с пакетом: «Вам велели передать».',.6,1.2,'r'],['Объяснить ему, кто он','Он садится. «Опять, значит». Туман забирает не только дороги.',.8,1.8,'',{v31:1}]]],
 ['Расплатиться заказчику нечем. Он говорит это сразу и смотрит в глаза.',[['Простить долг','За вас замолвят слово там, где это важно.',0,1.6,'c',{set:2}],['Взять вещами','Вещь хорошая. На ней ещё чьё-то имя.',0,1,'r',{},-1],['Дать отработать','Он чинит вам снаряжение всю ночь.',.5,1.4,'c']]],
 ['Рядом с заказчиком стоит человек Консорциума и вежливо улыбается: «Мы заплатим вдвое. Только отчёт — нам».',[['Отдать Консорциуму','Деньги пахнут типографской краской.',2,.8,'',{comp:2,set:-1}],['Отдать заказчику','Человек Консорциума записывает ваши имена. Аккуратным почерком.',1,1.2,'c',{comp:-1,set:1}],['Отдать обоим по половине','Недовольны все. Значит, честно.',1.3,1.3,'']]],
 ['Заказчик не пришёл. Вместо него — конверт с вашими именами и ключ.',[['Открыть конверт','Плата и три слова: «Теперь ваша очередь».',1.2,1.2,'c'],['Найти то, что открывает ключ','Ящик под половицей фактории. Кто-то собирал это для вас годами.',0,1.2,'r'],['Сжечь конверт','Он горит зелёным. Вам почему-то легче.',.2,1.8,'',{},2]]],
 ['«Я соврал, — говорит заказчик. — Не про деньги. Про то, зачем». И рассказывает.',[['Принять деньги','Правда у каждого своя, а деньги общие.',1.4,.8,''],['Принять правду','Она укладывается в дневник ровно на пустую страницу.',.5,2,'',{v31:1}],['Дать ему в зубы','Заказчик кивает: «Заслужил». Платит.',1,1,'c',{set:-1}]]],
 ['Заказчик обнимает вас. Долго. Отпускает и говорит: «Последний, кого я туда отправил, был мой брат».',[['Рассказать, что видели','Вы рассказываете почти всё.',1,1.6,'c',{set:1}],['Соврать, что видели его живым','Он вам не верит. Он вам благодарен.',1.3,1,'',{},-1],['Молча взять плату','Иногда молчать — самое честное.',1.2,1.1,'']]]];

function ctOf(s){const R=mulberry((s^0x6b43)>>>0),ri=n=>Math.floor(R()*n),c={s,w:ri(DWHO.length),g:ri(CTG.length),c:R()<.35?0:1+ri(CTC.length-1),t:ri(CTT.length),sc:ri(CTS.length)};
 const G0=CTG[c.g];c.need=G0.need(R);c.sk=SKILLS[ri(SKILLS.length)][0];c.kf=R();c.ingf=R();c.lf=R();c.lvl=Math.max(1,Math.round(partyLvl()));
 const L=ING_MAP[G.cur||'valley']||ING;c.ing=L[Math.floor(c.ingf*L.length)];const C=CTC[c.c],m=C.m||1;c.gold=Math.round((4+G0.p*3+c.lvl*.6)*m);c.xp=Math.round((4+G0.p*2)*m);c.item=C.curse||G0.p>=3?'r':G0.p>=2?'c':'';c.k=DF0+Math.floor(c.kf*24);return c}
// взятый контракт: то, что зависело от земли и уровня, записано при заключении
const ctA=a=>{const c=ctOf(a.s);return{...c,gold:a.gold,xp:a.xp,ing:a.ing||c.ing,k:a.k!=null&&FOES[a.k]?a.k:c.k,land:a.land||'valley',cell:a.cell}};
const ctB=()=>{G.ct=G.ct&&typeof G.ct==='object'?G.ct:{off:null,ac:[]};if(!Array.isArray(G.ct.ac))G.ct.ac=[];return G.ct};
const ctBoard=()=>{const h=act(),c=G.cells[h.pos];return!!c&&['start','camp','trade'].includes(c.t)&&here(h)};
const ctBlk=()=>Math.floor((G.day-1)/4);
function ctOffers(){const T=ctB(),b=ctBlk();const R=mulberry((G.seed^(b*7717+0x33))>>>0),L=[];let gs=new Set(),n=0;while(L.length<3&&n++<60){const s=Math.floor(R()*2**31),c=ctOf(s);if(gs.has(c.g)||(c.g===7&&ctLands().length<1))continue;gs.add(c.g);L.push(s)}
 return L.filter(s=>!(T.tk||[]).includes(s))}
const ctLands=()=>['valley','desert','isles'].filter(l=>l!==(G.cur||'valley')&&(l==='valley'||(G.maps&&G.maps[l]&&G.maps[l].cells)));
const ctCells=l=>l===(G.cur||'valley')?G.cells:(G.maps[l]&&G.maps[l].cells)||[];
function ctSpot(cs,start){const L=cs.map((c,i)=>(c.t==='none'||(c.done&&['event','dialog','dig','art','danger'].includes(c.t)))&&!c.roam&&!c.ctm&&dist(i,start)>=2&&!c.wk?i:-1).filter(i=>i>=0);if(L.length)return L[rnd(L.length)];
 const M=cs.map((c,i)=>['event','danger','dig'].includes(c.t)&&!c.roam&&!c.ctm&&dist(i,start)>=2?i:-1).filter(i=>i>=0);return M.length?M[rnd(M.length)]:-1}
function ctTake(s){const T=ctB();if(!myTurn()||!ctBoard()||T.ac.filter(a=>a.st==='on'||a.st==='done').length>=2||!ctOffers().includes(s))return;const c=ctOf(s),C=CTC[c.c],h=act();if(C.pay&&h.gold<C.pay){toast('Залог — '+C.pay+' золота');return}
 const a={s,n:0,d:G.day,st:'on',gold:c.gold,xp:c.xp},g=CTG[c.g].id;if(g==='herbs')a.ing=c.ing;
 if(g==='beast'||g==='place'||g==='far'){const l=g==='far'?ctLands()[Math.floor(c.lf*ctLands().length)]:G.cur||'valley',cs=ctCells(l),st=l==='valley'?LAND.valley.start:G.maps[l]&&G.maps[l].start!=null?G.maps[l].start:G.start,i=ctSpot(cs,st);if(i<0){toast('Сейчас отметить некуда — возьмите другой');return}
  a.land=l;a.cell=i;cs[i].rev=true;if(g==='beast'){a.k=c.k;cs[i].roam={k:c.k}}else cs[i].ctm=1}
 if(C.pay){h.gold-=C.pay;h.gain.gold-=C.pay}if(C.curse)G.heroes.forEach(x=>snAdd(x,-1,null));T.ac.push(a);T.tk=[...(T.tk||[]),s].slice(-12);if(C.spy&&typeof roamSpawn==='function')roamSpawn(1);
 log('Контракт взят: '+CTG[c.g].n+' ('+DWHO[c.w][0]+').');toast('Контракт взят');commit();render()}
const ctLate=a=>{const C=CTC[ctOf(a.s).c];return C.days&&G.day>a.d+C.days};
const ctHerb=c=>act().inv.filter(x=>x===c.ing).length;
// события игры, которые двигают контракты
function ctHook(kind,x){if(!G||!G.ct||G.spar||G.sortie)return;let ch=0;for(const a of G.ct.ac){if(a.st!=='on')continue;const c=ctA(a),g=CTG[c.g].id,C=CTC[c.c];
  if(kind==='bad'&&C.frag){a.st='fail';ctDrop(a);toast('Контракт разорван: '+CTG[c.g].n);log('Контракт «'+CTG[c.g].n+'» разорван: дело было хрупкое.');ch=1;continue}
  if((g==='hunt'&&kind==='win')||(g==='beast'&&kind==='win'&&x===a.k)||(g==='maze'&&kind==='dun')||(g==='skill'&&kind==='sk'&&x===c.sk)||(g==='puz'&&kind==='puz')||((g==='place'||g==='far')&&kind==='spot'&&x===a.s)){a.n++;ch=1;
   if(a.n>=c.need){a.st='done';ctDrop(a);toast('Контракт выполнен — за наградой к любой доске');log('Контракт «'+CTG[c.g].n+'» выполнен. Награда ждёт в лагере, на метеостанции или в фактории.')}else toast('Контракт «'+CTG[c.g].n+'»: '+a.n+' из '+c.need)}}return ch}
function ctDrop(a){if(a.cell==null)return;const c=ctCells(a.land||'valley')[a.cell];if(c){delete c.ctm;if(a.k!=null&&c.roam&&c.roam.k===a.k&&a.st!=='on')delete c.roam}}
function ctPay(s,q){const T=ctB(),a=T.ac.find(z=>z.s===s);if(!a||!myTurn()||!ctBoard())return;const c=ctA(a),h=act(),g=CTG[c.g].id;
 if(g==='herbs'&&a.st==='on'){if(ctHerb(c)<c.need)return;for(let n=0;n<c.need;n++)h.inv.splice(h.inv.indexOf(c.ing),1);a.n=c.need;a.st='done'}
 if(a.st!=='done')return;const o=CTT[c.t][1][q];if(!o){UI.ctp=s;commit();render();return}
 const C=CTC[c.c],out=[],gold=Math.round(a.gold*o[2])+(C.pay?C.pay*2:0),xp=Math.max(1,Math.round(a.xp*o[3]));const r={xp,gold};if(o[6])r.sn=o[6];out.push(...apply(h,r));G.heroes.forEach(x=>{if(x!==h)gainXP(x,xp,[])});
 for(const it of [c.item,o[4]])if(it)addItem(h,it,out);if(o[5])repAdd(o[5],out);T.ac=T.ac.filter(z=>z!==a);UI.ctp=null;T.n=(T.n|0)+1;log('Контракт закрыт: '+CTG[c.g].n+'. '+o[0]+'.');
 UI.sheet={kind:'ct',res:{x:o[1],chips:out.map(z=>({t:String(z.t),c:z.c}))}};commit();render()}
function ctFail(s){const T=ctB(),a=T.ac.find(z=>z.s===s);if(!a||!myTurn())return;if(UI.ctq!==s){UI.ctq=s;render();return}UI.ctq=null;a.st='fail';ctDrop(a);T.ac=T.ac.filter(z=>z!==a);log('Контракт отменён.');commit();render()}
// отмеченное место: сцена с проверкой
function ctScene(i){const T=G.ct;if(!T)return false;const L=G.cur||'valley',a=T.ac.find(z=>z.st==='on'&&z.cell===i&&(z.land||'valley')===L&&['place','far'].includes(CTG[ctOf(z.s).g].id));if(!a)return false;const c=ctA(a),S=CTS[c.sc];
 G.ph.s='act';G.enc={cell:i,e:{tag:'Контракт · '+CTG[c.g].n,col:'#e0a8ff',title:'Отмеченное место',text:S[0],ct:a.s,phase:'pick',opts:[...S[1].map(o=>({l:o[0],s:o[1],sk:o[2],dc:o[3],fd:0,win:{x:S[2],r:{xp:2}},fail:{x:S[3]+' Можно попробовать ещё раз.',r:{hp:-2}}})),{l:'Уйти',leave:1}]}};commit();render();return true}
{const base=moveTo;moveTo=function(i){base(i);try{if(!G||G.sortie||G.enc||G.fight||G.over||!myTurn())return;const c=G.cells[act().pos];if(c&&c.ctm)ctScene(act().pos)}catch(e){console.warn('контракт:',e.message)}}}
{const base=enter;enter=function(i){if(G.cells[i].ctm&&ctScene(i))return;return base(i)}}
{const base=choose;choose=function(k){const S=G&&G.enc,s=S&&S.e&&S.e.ct,was=s!=null&&G.cells[S.cell].done;base(k);if(s==null||!G||!S.e.res)return;G.cells[S.cell].done=!!was;if(S.e.res.ok&&!S.e.ctd){S.e.ctd=1;ctHook('spot',s);commit();render()}}}
{const base=fightNext;fightNext=function(more){const f=G&&G.fight;if(f&&f.over&&!G.spar){if(f.over==='win')ctHook('win',f.k);else ctHook('bad')}return base(more)}}
{const base=fleeFight;fleeFight=function(){if(G&&G.fight&&!G.fight.over&&!G.spar)ctHook('bad');return base()}}
{const base=practice;practice=function(h,k,out){base(h,k,out);if(G&&G.ct&&G.heroes.includes(h))ctHook('sk',k)}}
{const base=riddleAnswer;riddleAnswer=function(t){const S=G.enc;base(t);if(S&&S.e&&S.e.res&&S.e.res.ok&&!S.e.ctd){S.e.ctd=1;if(ctHook('puz'))commit()}}}
{const base=startTurn;startTurn=function(){base();if(!G||!G.ct||G.sortie)return;for(const a of G.ct.ac)if(a.st==='on'&&ctLate(a)){a.st='fail';ctDrop(a);log('Срок контракта «'+CTG[ctOf(a.s).g].n+'» вышел.');toast('Срок контракта вышел')}G.ct.ac=G.ct.ac.filter(a=>a.st!=='fail')}}
{const base=cleanG;cleanG=function(g){g=base(g);if(!g)return g;if(g.enc&&g.enc.e&&g.enc.e.ct!=null)g.enc.e.ct=int(g.enc.e.ct,0,2**31,0);if(!g.ct||typeof g.ct!=='object'){delete g.ct;return g}
 const T=g.ct;g.ct={n:int(T.n,0,9999,0),tk:(Array.isArray(T.tk)?T.tk:[]).slice(-12).map(x=>int(x,0,2**31,0)),ac:(Array.isArray(T.ac)?T.ac:[]).slice(0,3).filter(a=>a&&typeof a==='object').map(a=>({s:int(a.s,0,2**31,0),n:int(a.n,0,99,0),d:int(a.d,1,999,1),st:['on','done','fail'].includes(a.st)?a.st:'on',gold:int(a.gold,0,99,5),xp:int(a.xp,0,99,5),
  ...(IT[a.ing]&&IT[a.ing].ing?{ing:a.ing}:{}),...(a.k!=null?{k:int(a.k,0,FOES.length-1,0)}:{}),...(a.cell!=null?{cell:int(a.cell,0,W*H-1,0),land:MAPS[a.land]?a.land:'valley'}:{})}))};return g}}
{const base=markerSVG;markerSVG=function(c,X,Y){return base(c,X,Y)+(c.ctm?flag(X+TT/2-10,Y+TT/2-34,'#e0a8ff','К'):'')}}

/* ---------- доска ---------- */
function ctRow(c,a){const C=CTC[c.c];return`<div class="ctr">${aimg('who-'+c.w,'ctp')}<div><b>${esc(CTG[c.g].n)}</b> <span class="small mut">· ${esc(DWHO[c.w][0])}</span><p class="small">${esc(CTW[c.w])}${esc(CTG[c.g].x(c))}</p>${C.n?`<p class="small ctc"><b>${C.n}.</b> ${esc(C.x)}</p>`:''}
 <p class="small mut">Награда: около ${a?a.gold:c.gold} золота, ${a?a.xp:c.xp} опыта каждому${c.item==='r'?', артефакт':c.item?', полезная вещь':''}. Последнее слово — при расчёте.</p></div></div>`}
function ctHTML(S){const T=ctB(),mine=myTurn(),at=ctBoard(),on=T.ac.filter(a=>a.st!=='fail');
 if(S.res)return`<div class="tag">Контракт закрыт</div><h2>Расчёт</h2><p>${esc(S.res.x)}</p><div class="chips">${S.res.chips.map(c=>`<span class="chip ${['g','b','s'].includes(c.c)?c.c:''}">${esc(c.t)}</span>`).join('')}</div><button class="btn pri" data-a="ct" style="width:100%">К доске</button>`;
 const pay=UI.ctp!=null&&on.find(a=>a.s===UI.ctp&&a.st==='done');
 if(pay&&at&&mine){const c=ctA(pay);return`<div class="dhead">${aimg('who-'+c.w,'dart','',1)}<div><div class="tag">Расчёт · ${esc(DWHO[c.w][0])}</div></div></div><p>${esc(CTT[c.t][0])}</p><div class="opts">${CTT[c.t][1].map((o,q)=>`<button class="opt" data-a="ctpay" data-s="${pay.s}" data-q="${q}"><span>${esc(o[0])}</span></button>`).join('')}</div>`}
 const act0=on.map(a=>{const c=ctA(a),g=CTG[c.g].id,C=CTC[c.c],hv=g==='herbs'?Math.min(c.need,ctHerb(c)):a.n,rdy=a.st==='done'||(g==='herbs'&&hv>=c.need);
  return`<div class="ctbox ${rdy?'rdy':''}">${ctRow(c,a)}<p class="small"><b>${rdy?'Готово — за наградой':'Сделано '+hv+' из '+c.need}</b>${a.cell!=null&&a.st==='on'?' · место '+num(a.cell)+(a.land!==(G.cur||'valley')?', '+esc(MAPS[a.land]?MAPS[a.land].n:'Долина'):''):''}${C.days&&a.st==='on'?' · осталось дней: '+Math.max(0,a.d+C.days-G.day):''}</p>
  ${mine?`<div class="ctl2">${rdy?`<button class="btn pri" data-a="ctpay" data-s="${a.s}" ${at?'':'disabled'}>${at?'Рассчитаться':'Награда — у доски'}</button>`:''}<button class="btn ghost" data-a="ctfail" data-s="${a.s}">${UI.ctq===a.s?'Точно отменить?':'Отменить'}</button></div>`:''}</div>`}).join('');
 return`<div class="tag">Доска контрактов${T.n?' · закрыто: '+T.n:''}</div><h2>Контракты</h2>${tipCt()}${on.length?`<h3 class="h3">Взято · ${on.length} из 2</h3>${act0}`:''}
  <h3 class="h3">${at?'Предложения':'Доска'}</h3>${at?ctOffers().map(s=>`<div class="ctbox">${ctRow(ctOf(s))}${mine?`<button class="btn" data-a="cttake" data-s="${s}" ${on.length>=2?'disabled':''} style="width:100%">${on.length>=2?'Сначала закройте один из взятых':'Взять'}</button>`:''}</div>`).join('')||'<p class="mut">Пока всё разобрали. Новые появятся через несколько дней.</p>':'<p class="mut">Предложения висят в лагере, на метеостанциях и в факториях. Там же дают награду.</p>'}
  <button class="btn" data-a="close" style="width:100%;margin-top:8px">Закрыть</button>`}
const tipCt=()=>'<p class="small mut">Поручения со стороны: каждый раз другие. Новые появляются раз в четыре дня.</p>';
const ctMark=()=>{if(!G||G.sortie)return'';const T=G.ct,r=T&&T.ac&&T.ac.some(a=>a.st==='done');return`<button class="btn" data-a="ct">Контракты${r?' ✓':ctBoard()&&ctOffers().length&&!(T&&T.ac&&T.ac.length)?' •':''}</button>`};
{const base=sheetHTML;sheetHTML=function(S){return S&&S.kind==='ct'?ctHTML(S):base(S)}}
const CT_A={ct(){UI.ctp=null;UI.ctq=null;UI.sheet={kind:'ct'}},cttake(d){ctTake(+d.s)},ctpay(d){ctPay(+d.s,d.q==null?-1:+d.q)},ctfail(d){ctFail(+d.s)}};
