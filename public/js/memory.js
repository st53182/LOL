// Туманный Компас — мир помнит экспедиции и шкала тумана.

/* ---------- шкала тумана ---------- */
// G.ft от 0 до 10. Туман густеет каждую ночь и от шума (бой, обвал в раскопе), редеет от разгаданных загадок,
// головоломок на двоих, побед над боссами и сигнального костра на привале. Чем гуще — тем чаще наступает туман,
// тем чаще попадаются матёрые враги, а на 10 приходит прилив тумана.
const FT_MAX=10,FT_L=[[0,'Тихо','Туман спит. Всё как обычно.'],[4,'Беспокойно','Туман наступает на день раньше.'],[7,'Густо','Туман наступает на два дня раньше, матёрые враги попадаются чаще.'],[10,'Прилив','Туман накрывает всё: прячет места, будит опасности и бьёт по рассудку. Потом откатывается.']];
const ftOf=()=>G?Math.max(0,Math.min(FT_MAX,G.ft|0)):0;
const ftLvl=()=>{const v=ftOf();let L=FT_L[0];for(const x of FT_L)if(v>=x[0])L=x;return L};
function ftAdd(d,why){if(!G||G.sortie||!d)return;const b=ftOf();G.ft=Math.max(0,Math.min(FT_MAX,b+d));
 if(G.ft!==b&&why)log('Туман '+(d>0?'густеет':'редеет')+' ('+why+'): '+G.ft+' из '+FT_MAX+'.');
 if(G.ft>=FT_MAX)ftSurge()}
function ftSurge(){const n=typeof fogBack==='function'?fogBack(5):0;G.heroes.forEach(h=>snAdd(h,-1,null));
 const dk=G.cells.filter(c=>c.t==='danger').map(c=>c.k),cand=G.cells.map((c,i)=>c.t==='none'&&!c.wk&&c.dil==null&&!G.heroes.some(h=>here(h)&&dist(h.pos,i)<=1)?i:-1).filter(i=>i>=0);
 for(let j=0;j<2&&dk.length&&cand.length;j++){const i=cand.splice(Math.floor(Math.random()*cand.length),1)[0];Object.assign(G.cells[i],{t:'danger',k:dk[Math.floor(Math.random()*dk.length)],done:false})}
 G.ft=6;log('Прилив тумана! Скрыто мест: '+n+', проснулись опасности, рассудок у всех −1. Туман откатывается.');toast('Прилив тумана')}
{const base=nightFall;nightFall=function(){base();ftAdd(1,'ночь')}}
{const base=startFight;startFight=function(...a){base(...a);const f=G.fight;if(f&&f.round===1&&!f.ft){f.ft=1;ftAdd(1,'шум боя')}}}
{const base=winFight;winFight=function(f,...a){base(f,...a);const F=foeOf(f);if(F.qb||F.boss)ftAdd(-2,'босс повержен')}}
function ftFire(){const h=act();if(!G||!myTurn()||G.enc||G.fight)return;const c=G.cells[h.pos];if(!c||!['camp','start'].includes(c.t)){toast('Сигнальный костёр зажигают на привале');return}
 if(G.ftc===G.day){toast('Костёр уже горит сегодня');return}const own=G.heroes.filter(x=>here(x)&&x.pos===h.pos);const tot=own.reduce((s,x)=>s+(x.oil||0),0);if(tot<2){toast('Нужно 2 керосина');return}
 let need=2;for(const x of own.sort((a,b)=>(b.oil||0)-(a.oil||0))){const t=Math.min(need,x.oil||0);x.oil-=t;need-=t;if(!need)break}
 G.ftc=G.day;ftAdd(-2,'сигнальный костёр');commit();render()}
function ftHTML(){const v=ftOf(),L=ftLvl(),h=G&&act(),c=h&&G.cells[h.pos],camp=c&&['camp','start'].includes(c.t);
 return`<div class="tag">Шкала тумана</div><h2>${esc(L[1])} · ${v} из ${FT_MAX}</h2><div class="ftbar big">${Array.from({length:FT_MAX},(_,k)=>`<i class="${k<v?'on':''} ${k>=7?'hi':k>=4?'mid':''}"></i>`).join('')}</div>
 <p>${esc(L[2])}</p>
 <ul class="small"><li><b>Густеет:</b> каждую ночь +1, каждый бой +1 (шум). Некоторые последствия прошлых экспедиций тоже.</li>
 <li><b>Редеет:</b> разгаданная загадка −1, головоломка на двоих −1, побеждённый босс −2, сигнальный костёр на привале −2 (2 керосина, раз в день).</li>
 <li><b>Пороги:</b> с 4 туман наступает на день раньше, с 7 — на два и матёрые враги чаще, на 10 — прилив: туман прячет места, будит опасности и бьёт по рассудку, потом откатывается до 6.</li></ul>
 ${camp&&myTurn()&&!G.enc&&!G.fight?`<button class="btn pri" data-a="ftfire" style="width:100%" ${G.ftc===G.day?'disabled':''}>${G.ftc===G.day?'Костёр уже горит сегодня':'Зажечь сигнальный костёр · −2 тумана, 2 керосина'}</button>`:''}
 <button class="btn" data-a="close" style="width:100%;margin-top:8px">Понятно</button>`}
const ftChip=()=>{if(!G||G.sortie)return'';const v=ftOf(),L=ftLvl();return`<button class="ftchip ${v>=7?'hi':v>=4?'mid':''}" data-a="ftinfo" aria-label="Шкала тумана: ${esc(L[1])}, ${v} из ${FT_MAX}"><span class="ftbar">${Array.from({length:FT_MAX},(_,k)=>`<i class="${k<v?'on':''}"></i>`).join('')}</span><b>${esc(L[1])}</b></button>`};

/* ---------- мир помнит экспедиции ---------- */
// Итоги глубоких поручений, побеждённые боссы и исход экспедиции записываются в профиль (PROF.wm, есть и на сервере).
// Последние перемены действуют в следующей экспедиции: отношения с фракциями, керосин, золото, густота тумана —
// и перечислены в сводке перед выходом.
const WFX={
 q6ok:{t:'Буровая работает в полную силу',x:'Тамаша вернули, журнал у Консорциума. Взрывы под долиной не прекращаются — туман беспокойнее.',fx:{ft:2,comp:1}},
 q6alt:{t:'Тамаш на фактории',x:'Беглец с буровой осел у старателей и делится с отрядом керосином.',fx:{set:1,oil:1}},
 q6y:{t:'Журнал замеров у Консорциума',x:'Цифры попали в контору. Буровая бьёт глубже.',fx:{comp:1,ft:1}},
 q7ok:{t:'Огонь на мысе погас',x:'Смотрительница ушла к голосу мужа. Маяк больше не светит — ночи темнее.',fx:{v31:1,ft:1}},
 q7alt:{t:'Эфир молчит',x:'Голос мужа смотрительницы больше не звучит. Безликие этого не забыли.',fx:{v31:-1}},
 q7y:{t:'Смотрительница на посту',x:'Маяк на мысе горит ярче прежнего: видно дальше.',fx:{reveal:3}},
 q8ok:{t:'Прииск у Зелёной жилы — одному брату',x:'Второй брат ушёл в туман без снаряжения. Старатели помнят, кто принёс заявку.',fx:{gold:2}},
 q8alt:{t:'Братья работают вместе',x:'Прииск у Зелёной жилы стал общим. Старатели вас уважают.',fx:{set:2}},
 q8y:{t:'Прииск продан Консорциуму',x:'На Зелёной жиле теперь вышки Консорциума.',fx:{comp:1,set:-1,ft:1}},
 q9ok:{t:'Белый мох вырван',x:'Фактория выздоровела, но тёплый камень остыл. Безликие помнят.',fx:{set:1,v31:-1}},
 q9alt:{t:'Мох по позволению',x:'Часовой у тёплого камня позволил взять горсть. Безликие запомнили вежливость.',fx:{v31:1}},
 q9y:{t:'Фактория в долгах',x:'Лекарства Консорциума вылечили факторию — и записали её в должники.',fx:{comp:1,set:-1}},
 q10ok:{t:'Профессор Вальд снова ставит ловушки',x:'Консорциум платит за его «открытие века».',fx:{comp:1}},
 q10alt:{t:'Ингрид на свободе',x:'Существо из тумана иногда приходит к костру и показывает тропы.',fx:{v31:1,reveal:2}},
 q10y:{t:'Дневник Вальда у вас',x:'Записи об Ингрид — первое доказательство, что безликие помнят имена.',fx:{v31:1}},
 q11ok:{t:'Лодка без огней',x:'Невеста уплыла к сыну смотрителя. Жених этого не простил.',fx:{set:-1}},
 q11alt:{t:'Свадьбу сыграли',x:'Фактория гуляла три дня. Вас вспоминают добрым словом.',fx:{set:1,gold:1}},
 q11y:{t:'Жених знает правду',x:'Свадьбу сыграли, но невеста на вас не смотрит.',fx:{set:1}},
 q12ok:{t:'Мальчик из тумана у брода',x:'Мальчик остался с матерью. Пустое место у часовых ждёт.',fx:{v31:1,ft:1}},
 q12alt:{t:'Пустое место затянуло',x:'Мальчик ушёл на пост. У брода стало тише.',fx:{ft:-1}},
 q12y:{t:'Одна ночь у костра',x:'Мать дождалась сына на одну ночь. Часовые сдержали слово.',fx:{v31:1}},
 q13ok:{t:'Участки отобраны',x:'Долговая книга у Консорциума. Три семьи остались без земли.',fx:{comp:1,set:-2}},
 q13alt:{t:'Долги сгорели',x:'Книги больше нет. Старатели угощают вас при встрече.',fx:{set:2,comp:-1}},
 q13y:{t:'Подделки раскрыты',x:'Старатели прочли книгу вслух — половина долгов оказалась выдумкой.',fx:{set:2,comp:-1}},
 q14ok:{t:'Проводник водит караваны',x:'Короткая тропа через жёлтую низину снова в ходу.',fx:{set:-1,ft:1}},
 q14alt:{t:'Указатель пустует',x:'Проводник ушёл. Караваны ходят длинной дорогой, зато все возвращаются.',fx:{set:1}},
 q14y:{t:'Люди из оврага вернулись',x:'Бывшие пленники проводника пришли на факторию и отблагодарили вас.',fx:{set:1,gold:2}},
 q15ok:{t:'Карел на причале',x:'Он вернулся с лицом, но по ночам стоит у воды.',fx:{comp:1}},
 q15alt:{t:'Часовой на отмели',x:'Карел остался стоять за того, кого убил.',fx:{v31:1}},
 q15y:{t:'Солдат ушёл за стену',x:'Напарник Карела оставил Консорциум.',fx:{comp:-1}},
 boss:{t:'О вас говорят у костров',x:'Победа над тем, кто держал округу в страхе, разошлась по факториям.',fx:{gold:2}},
 escape:{t:'Пилот помнит вас',x:'Гидроплан снова ждёт у причала — с запасным керосином.',fx:{oil:1}},
 lull:{t:'Колыбельная держится',x:'Спящий спит глубже. Туман спокойнее.',fx:{ft:-1}}};
{const bc=cleanProf;cleanProf=function(p){const o=bc(p),w=p&&p.wm&&typeof p.wm==='object'?p.wm:{};o.wm={log:(Array.isArray(w.log)?w.log:[]).filter(x=>x&&WFX[x.k]).slice(-12).map(x=>({k:x.k,at:int(x.at,0,9e15,0)}))};return o}}
{const bm=profMerge;profMerge=function(a,b){const o=bm(a,b),L=[...((a&&a.wm&&a.wm.log)||[]),...((b&&b.wm&&b.wm.log)||[])].filter(x=>x&&WFX[x.k]),m=new Map();L.forEach(x=>{const y=m.get(x.k);if(!y||x.at>y.at)m.set(x.k,x)});o.wm={log:[...m.values()].sort((x,y)=>x.at-y.at).slice(-12)};return o}}
PROF=cleanProf(PROF);
// что запомнить по итогам экспедиции
function wmRecord(F){if(!F||F.wmDone||!G||G.sortie)return;F.wmDone=1;const now=Date.now(),add=k=>{if(!WFX[k])return;PROF.wm.log=[...PROF.wm.log.filter(x=>x.k!==k),{k,at:now}].slice(-12)};
 for(const q of G.gq||[]){if(q.a<GQD)continue;const g=findCell(c=>c.gq&&c.gq.n===q.n&&c.gq.r==='g')[0];if(!g||!g.c.done)continue;
  const o=['ok','alt','y'].find(s=>hasKw('gq'+q.n+'_'+s));if(o)add('q'+q.a+o)}
 if((G.bk||[]).length)add('boss');if(F.res==='escape')add('escape');if(F.res==='lull')add('lull');saveProf()}
{const base=handleFin;handleFin=function(){try{wmRecord(G&&G.fin)}catch(e){console.warn('память мира:',e.message)}base()}}
{const base=winFight;winFight=function(f,...a){base(f,...a);const F=foeOf(f);if(F.qb){G.bk=[...new Set([...(G.bk||[]),f.k])]}}}
// в новой экспедиции действуют последние перемены (до четырёх)
const wmActive=()=>(PROF.wm&&PROF.wm.log||[]).slice(-4).map(x=>x.k).filter(k=>WFX[k]);
function wmApply(){if(!G||G.sortie)return;const L=wmActive();G.wfx=L;G.rep=G.rep||{comp:0,set:0,v31:0};
 for(const k of L){const f=WFX[k].fx;for(const r of ['comp','set','v31'])if(f[r])G.rep[r]=Math.max(-5,Math.min(5,(G.rep[r]||0)+f[r]));
  if(f.ft)G.ft=Math.max(0,Math.min(8,(G.ft|0)+f.ft));if(f.oil)G.heroes.forEach(h=>h.oil=Math.min(OIL_MAX,(h.oil||0)+f.oil));if(f.gold)G.heroes.forEach(h=>h.gold+=f.gold);if(f.reveal&&typeof revealRandom==='function')revealRandom(f.reveal)}
 if(L.length)log('Мир помнит прошлые экспедиции: '+L.map(k=>WFX[k].t).join('; ')+'.')}
{const base=makeGame;makeGame=function(...a){const r=base(...a);try{if(G&&!UI.sortie){G.ft=G.ft|0;if(!UI.wkStart)wmApply()}}catch(e){console.warn('память мира:',e.message)}return r}}
const fxTxt=f=>[f.comp?'Консорциум '+(f.comp>0?'+':'')+f.comp:'',f.set?'старатели '+(f.set>0?'+':'')+f.set:'',f.v31?'Голоса 1931 '+(f.v31>0?'+':'')+f.v31:'',f.ft?'туман '+(f.ft>0?'+':'')+f.ft:'',f.oil?'керосин +'+f.oil+' каждому':'',f.gold?'золото +'+f.gold+' каждому':'',f.reveal?'открыто мест: '+f.reveal:''].filter(Boolean).join(', ');
function wmBriefHTML(){const L=(G&&G.wfx)||[];if(!L.length)return'';
 return`<h3 class="h3">Что изменилось в тумане</h3>${L.map(k=>`<div class="wmi"><b>${esc(WFX[k].t)}</b><p class="small">${esc(WFX[k].x)}</p><span class="small mut">${esc(fxTxt(WFX[k].fx))}</span></div>`).join('')}`}
