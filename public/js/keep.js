// Туманный Компас — то, ради чего хочется вернуться: профиль игрока (атлас, открытия, письма, база),
// крючок в конце экспедиции, таланты призвания, связь героев через экспедиции.

/* ---------- профиль игрока ---------- */
// Живёт в браузере (tk.prof) и, если есть аккаунт, на сервере. Слияние только «вверх»: открытое не закрывается.
const ATLK=['e','f','n','p','c','l'];
function cleanProf(p){p=p&&typeof p==='object'?p:{};const a=p.atl&&typeof p.atl==='object'?p.atl:{},atl={};
 for(const k of ATLK)atl[k]=[...new Set((Array.isArray(a[k])?a[k]:[]).map(x=>String(x).slice(0,40)))].slice(0,400);
 const cc={};if(p.cc&&typeof p.cc==='object')for(const k of Object.keys(COMP))if(p.cc[k])cc[k]=int(p.cc[k],0,999,0);
 const base={};if(p.base&&typeof p.base==='object')for(const k of Object.keys(p.base).slice(0,12))base[String(k).slice(0,12)]=int(p.base[k],0,5,0);
 const mail=(Array.isArray(p.mail)?p.mail:[]).filter(m=>m&&m.id).slice(-40).map(m=>({id:String(m.id).slice(0,40),f:String(m.f||'').slice(0,40),t:String(m.t||'').slice(0,80),x:String(m.x||'').slice(0,700),at:int(m.at,0,9e15,0),r:m.r?1:0}));
 const dn=p.dun&&typeof p.dun==='object'?p.dun:{};
 return{atl,cc,base,mail,dun:{best:int(dn.best,0,99,0),n:int(dn.n,0,99999,0),last:String(dn.last||'').slice(0,40)},runs:int(p.runs,0,99999,0),gift:int(p.gift,0,99,0),upd:int(p.upd,0,9e15,0)}}
let PROF=cleanProf(LS.get('tk.prof',null));
function profMerge(a,b){a=cleanProf(a);b=cleanProf(b);const o={atl:{},cc:{},base:{},mail:[],dun:{best:Math.max(a.dun.best,b.dun.best),n:Math.max(a.dun.n,b.dun.n),last:a.upd>=b.upd?a.dun.last:b.dun.last},runs:Math.max(a.runs,b.runs),gift:Math.max(a.gift,b.gift),upd:Math.max(a.upd,b.upd)};
 for(const k of ATLK)o.atl[k]=[...new Set([...a.atl[k],...b.atl[k]])];
 for(const k of new Set([...Object.keys(a.cc),...Object.keys(b.cc)]))o.cc[k]=Math.max(a.cc[k]||0,b.cc[k]||0);
 for(const k of new Set([...Object.keys(a.base),...Object.keys(b.base)]))o.base[k]=Math.max(a.base[k]||0,b.base[k]||0);
 const m=new Map();for(const x of [...a.mail,...b.mail]){const y=m.get(x.id);m.set(x.id,y?{...x,r:y.r||x.r}:x)}o.mail=[...m.values()].sort((x,y)=>x.at-y.at).slice(-40);return o}
let profT=null;
function saveProf(){PROF.upd=Date.now();LS.set('tk.prof',PROF);if(typeof acctOn!=='function'||!acctOn()||!NET_OK)return;clearTimeout(profT);
 profT=setTimeout(()=>fetch('/api/profile',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+AUTH.token},body:JSON.stringify({profile:PROF})}).catch(()=>{}),800)}
function profFromServer(p){if(!p)return;PROF=profMerge(PROF,p);LS.set('tk.prof',PROF);saveProf()}

/* ---------- атлас тумана ---------- */
const ATLAS_EP=()=>Object.keys(EP).filter(k=>/^(dil|pl|act|gate|sq)-/.test(k)&&EP[k].title);
// сборные боссы лабиринтов в атласе не считаются: их слишком много
const atlFoe=k=>!!DNG[+k]&&!(FOES[+k]&&FOES[+k].gen);
const ATL_N=()=>ATLAS_EP().length+DNG.filter((_,k)=>atlFoe(k)).length+4+PAGES.length+Object.keys(COMP).length+3;
const atlHas=(k,v)=>PROF.atl[k].includes(String(v));
const atlCount=()=>{const e=new Set(ATLAS_EP());return PROF.atl.e.filter(x=>e.has(x)).length+PROF.atl.f.filter(atlFoe).length+PROF.atl.n.filter(x=>['win','lull','watch','escape'].includes(x)).length+PROF.atl.p.length+PROF.atl.c.filter(x=>COMP[x]).length+PROF.atl.l.length};
// за экспедицию копим увиденное в G.atl, в финале оно уходит в профиль каждого игрока отряда
function atlMark(k,v){if(!G)return;G.atl=G.atl&&typeof G.atl==='object'?G.atl:{};const a=G.atl[k]=Array.isArray(G.atl[k])?G.atl[k]:[];v=String(v);if(!a.includes(v)){a.push(v);if(a.length>200)a.shift()}}
{const base=epStart;epStart=function(i,key){if(/^(dil|pl|act|gate|sq)-/.test(key))atlMark('e',key);base(i,key)}}
{const base=plotStart;plotStart=function(key){atlMark('e',key);base(key)}}
{const base=startFight;startFight=function(i,boss){base(i,boss);if(G&&G.fight)atlMark('f',G.fight.k)}}
{const base=setMap;setMap=function(id){base(id);if(G&&G.cur)atlMark('l',G.cur)}}
function atlFin(F){if(!F||F.atlDone)return 0;const before=atlCount(),a=F.atl||{};
 for(const k of ATLK)for(const v of Array.isArray(a[k])?a[k]:[])if(!atlHas(k,v))PROF.atl[k].push(String(v));
 if(['win','lull','watch','escape'].includes(F.res)&&!atlHas('n',F.res))PROF.atl.n.push(F.res);
 for(const c of F.comp||[]){if(!atlHas('c',c))PROF.atl.c.push(c);PROF.cc[c]=(PROF.cc[c]||0)+1}
 PROF.runs++;F.atlDone=1;F.atlNew=atlCount()-before;saveProf();return F.atlNew}
function atlasHTML(){const eps=ATLAS_EP(),LN={valley:'Долина',desert:'Пустыня Шёпота',isles:'Туманные острова',under:'Подземье'};
 const sec=(t,list)=>{const n=list.filter(x=>x.ok).length;return`<h3 class="h3">${t} · ${n} из ${list.length}</h3><div class="atl">${list.map(x=>`<span class="chip ${x.ok?'s':'atq'}" title="${esc(x.h||'')}">${x.ok?esc(x.n):'? '+esc(x.h||'')}</span>`).join('')}</div>`};
 const epN=k=>{const m=k.match(/^dil-(\d+)/);if(m){const d=+m[1];return d>=9?'Глава вторая сезона':d<3?LN.valley:d<6?LN.desert:LN.isles}const p=k.match(/^pl-(\w+)-(\d)/);if(p)return'Личная история: '+(ARCH[p[1]]?ARCH[p[1]].n:'')+', глава '+(+p[2]+1);if(/^act-/.test(k))return'Сюжет';if(/^gate/.test(k))return'Врата';return'Встреча'};
 return`<div class="tag">Атлас тумана</div><h2>Открыто ${atlCount()} из ${ATL_N()}</h2><p class="small mut">Всё, что ваши отряды видели за стеной. Неоткрытое отмечено знаком «?» и подсказкой, где его искать.</p>
 ${sec('Концовки',['win','lull','watch','escape'].map(k=>({ok:atlHas('n',k),n:END_T[k][0],h:'Финал у Врат или Радиомаяк'})))}
 ${sec('Сцены и выборы',eps.map(k=>({ok:atlHas('e',k),n:EP[k].title,h:epN(k)})))}
 ${sec('Существа',DNG.map((d,i)=>atlFoe(i)?{ok:atlHas('f',i),n:d.t,h:i>=DF0?'обитатель лабиринтов':'опасность на карте'}:null).filter(Boolean))}
 ${sec('Страницы дневника',PAGES.map((_,i)=>({ok:atlHas('p',i),n:'Страница '+(i+1),h:'дневник Халворсена'})))}
 ${sec('Спутники',Object.keys(COMP).map(k=>({ok:atlHas('c',k),n:COMP[k].n.split(',')[0],h:'встреча в пути'})))}
 ${sec('Земли',['valley','desert','isles','under'].map(k=>({ok:atlHas('l',k)||k==='valley'&&PROF.runs>0,n:LN[k],h:k==='desert'?'дирижабль':k==='under'?'шахтная клеть, после победы над Стражем':'подводная лодка'})))}
 <h3 class="h3">Открытия</h3><div class="items">${UNL.map(u=>{const ok=u.ok();return`<div class="item"><div><b class="${ok?'':'mut'}">${ok?'✓ ':''}${esc(u.n)}</b><div class="small mut">${esc(u.d)}${ok?'':' — '+esc(u.how())}</div></div></div>`}).join('')}</div>
 <button class="btn" data-a="close" style="width:100%;margin-top:10px">Закрыть</button>`}
{const base=pgAdd;pgAdd=function(h,chips){const n=G&&G.plot?G.plot.pg.length:0;base(h,chips);if(G&&G.plot)for(const p of G.plot.pg)atlMark('p',p)}}

/* ---------- открытия: дары прошлого и спутники с первого дня ---------- */
// Открываются сюжетом: концовками и дорогами со спутниками. Перед экспедицией можно взять один дар и одного спутника.
const BOON={
 win:{n:'Премия Консорциума',d:'Каждый герой начинает с +3 золота.',fx:h=>{h.gold+=3}},
 lull:{n:'Колыбельная',d:'Каждый герой начинает с +1 к рассудку сверх обычного.',fx:h=>{h.sn=(h.sn||0)+1}},
 watch:{n:'Фонарь часового',d:'Каждый герой начинает с +2 керосина.',fx:h=>{h.oil=Math.min(OIL_MAX,(h.oil||0)+2)}},
 escape:{n:'Маяк в кармане',d:'Радиомаяк обходится на 3 золота дешевле.',fx:null}};
const UNL=[...Object.entries(BOON).map(([k,b])=>({k:'b-'+k,n:'Дар: '+b.n,d:b.d,ok:()=>atlHas('n',k),how:()=>'откроется после концовки «'+END_T[k][0]+'»'})),
 ...Object.keys(COMP).map(k=>({k:'c-'+k,n:'Спутник с первого дня: '+COMP[k].n.split(',')[0],d:'Может идти с отрядом с самого начала.',ok:()=>(PROF.cc[k]||0)>=2,how:()=>'дойдите с этим спутником до конца двух экспедиций ('+(PROF.cc[k]||0)+' из 2)'}))];
const unlOk=k=>{const u=UNL.find(x=>x.k===k);return!!u&&u.ok()};
if(!unlOk('b-'+UI.boon))UI.boon=LS.get('tk.boon','');if(!unlOk('b-'+UI.boon))UI.boon='';
if(!unlOk('c-'+UI.comp0))UI.comp0=LS.get('tk.comp0','');if(!unlOk('c-'+UI.comp0))UI.comp0='';
function startPick(){const bs=Object.keys(BOON).filter(k=>unlOk('b-'+k)),cs=Object.keys(COMP).filter(k=>unlOk('c-'+k));if(!bs.length&&!cs.length)return'';
 const row=(t,a,list,cur,name)=>list.length?`<div class="small mut" style="margin-top:6px">${t}</div><div class="lens">${[['','Без']].concat(list.map(k=>[k,name(k)])).map(([k,n])=>`<button class="lenb ${k===cur?'on':''}" data-a="${a}" data-v="${k}"><b>${esc(n)}</b></button>`).join('')}</div>`:'';
 return row('Дар прошлого',  'boon',bs,UI.boon,k=>BOON[k].n)+(UI.boon?`<p class="small mut lend">${esc(BOON[UI.boon].d)}</p>`:'')+row('Спутник с первого дня','comp0',cs,UI.comp0,k=>COMP[k].n.split(',')[0])}
function startUnl(){if(UI.boon&&unlOk('b-'+UI.boon)){G.boon=UI.boon;const fx=BOON[UI.boon].fx;if(fx)G.heroes.forEach(fx);log('Дар прошлого: '+BOON[UI.boon].n+'.')}
 if(UI.comp0&&unlOk('c-'+UI.comp0))compJoin(UI.comp0,null)}

/* ---------- таланты призвания ---------- */
// С каждым новым уровнем — выбор одного из двух талантов. Шесть на призвание.
const TAL={
 blade:[['b1','Тропа','+1 к Выживанию',{surv:1}],['b2','Ледоруб','+1 к Альпинизму',{climb:1}],['b3','Закалка','+3 к здоровью',{hp:3}],['b4','Второе дыхание','+1 к выносливости в бою',{sta:1}],['b5','Охотничья доля','+2 золота за каждую победу в бою',{wg:2}],['b6','Ночной дозор','+1 керосин в начале экспедиции',{oil:1}]],
 ranger:[['r1','Штурман','+1 к Навигации',{nav:1}],['r2','Золотые руки','+1 к Механике',{mech:1}],['r3','Реакция','+1 к инициативе',{ini:1}],['r4','Форсаж','+1 к выносливости в бою',{sta:1}],['r5','Запасная канистра','+2 керосина в начале экспедиции',{oil:2}],['r6','Хладнокровие','+1 к рассудку',{sn:1}]],
 seer:[['s1','Мёртвые языки','+1 к Древним языкам',{lore:1}],['s2','Полевой врач','+1 к Медицине',{med:1}],['s3','Ясный ум','+2 к рассудку',{sn:2}],['s4','Методичность','+1 к инициативе',{ini:1}],['s5','Полевая закалка','+2 к здоровью',{hp:2}],['s6','Образцы','+2 золота за каждую победу в бою',{wg:2}]],
 bard:[['d1','Свой человек','+1 к Убеждению',{pers:1}],['d2','Тень','+1 к Скрытности',{stealth:1}],['d3','Крепкие нервы','+1 к рассудку',{sn:1}],['d4','Гонорар','+2 золота за каждую победу в бою',{wg:2}],['d5','Чутьё','+1 к инициативе',{ini:1}],['d6','Живучесть','+2 к здоровью',{hp:2}]]};
const talAll=h=>TAL[h&&h.arch]||[];
const talB=(h,k)=>{if(!h||!Array.isArray(h.tal))return 0;let s=0;for(const t of talAll(h))if(h.tal.includes(t[0]))s+=t[3][k]||0;return s};
const talPts=h=>Math.max(0,Math.min(talAll(h).length,(h.lvl||1)-1)-((h.tal||[]).length));
// пара на выбор: первые два ещё не взятых в порядке, который у каждого героя свой
function talOffer(h){const R=mulberry([...String(h.id)].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)+(h.tal||[]).length*101);return shuffle(talAll(h).filter(t=>!(h.tal||[]).includes(t[0])),R).slice(0,2)}
function talHTML(h,busy){const L=talAll(h),mine=L.filter(t=>(h.tal||[]).includes(t[0])),pts=talPts(h);
 return`<h3 class="h3">Таланты · ${mine.length} из ${L.length}</h3>${mine.length?`<div class="chips">${mine.map(t=>`<span class="chip s" title="${esc(t[2])}">${esc(t[1])}: ${esc(t[2])}</span>`).join('')}</div>`:'<p class="small mut">Каждый новый уровень даёт выбор одного из двух талантов призвания.</p>'}
 ${pts?(busy?'<p class="small"><b>Новый талант ждёт выбора</b> — после экспедиции.</p>':`<p class="small"><b>Выберите талант</b>${pts>1?' (ещё '+pts+')':''}:</p><div class="bondo">${talOffer(h).map(t=>`<button class="btn" data-a="tal" data-id="${esc(h.id)}" data-t="${t[0]}"><b>${esc(t[1])}</b> — ${esc(t[2])}</button>`).join('')}</div>`):''}`}
function talPick(hid,tid){const h=roster.find(x=>x.id===hid);if(!h||heroBusy(h)||!talPts(h)||!talOffer(h).some(t=>t[0]===tid))return;h.tal=[...(h.tal||[]),tid];saveR();
 if(NET.room&&NET.room.players.some(p=>p.pid===NET.pid&&p.hero.id===h.id))wsSend({t:'pick',hero:strip(h)});toast(h.name+': новый талант');render()}
const cleanTal=h=>{const ok=new Set(talAll(h).map(t=>t[0]));return[...new Set(Array.isArray(h.tal)?h.tal:[])].filter(x=>ok.has(x)).slice(0,Math.max(0,(h.lvl||1)-1))};
{const base=winFight;winFight=function(f,h,ev,at){base(f,h,ev,at);const g=talB(h,'wg');if(g&&!foeOf(f).boss){h.gold+=g;h.gain.gold+=g;if(f.res&&f.res.chips)f.res.chips.push({t:'+'+g+' золота (талант)',c:'g'})}}}

/* ---------- связь героев через экспедиции ---------- */
// У героя hero.bd[id товарища] = {n: сколько экспедиций вместе, x: последний ответ}. Новый вопрос растёт из прошлого ответа.
const BQF=[
 {q:'{B}. В прошлый раз вы сказали: «{X}» Что изменилось после той экспедиции?',a:[['Стало только крепче. Теперь ясно, на что этот человек готов ради отряда.',1],['Ничего. Люди не меняются за одну дорогу.',0],['Тогда была ошибка. После того, что было в тумане, смотрю иначе.',-1]]},
 {q:'{B}. Уже не первая дорога вместе. Что вы так и не решились сказать этому человеку?',a:[['Спасибо. За ту ночь, о которой мы оба молчим.',1],['Что пора бы научиться готовить. Остальное и так понятно.',0],['Что я видел, куда этот человек ходил ночью. И кто ждал там, в тумане.',-1]]},
 {q:'{B}. Если бы отряд распался завтра, что бы вы забрали на память об этом человеке?',a:[['Ничего. Мы ещё увидимся — в этом нет сомнений.',1],['Карту с пометками на полях. Почерк ни с чем не спутать.',0],['Свою долю. И больше ничего.',-1]]}];
bqOf=q=>q>=100?BQF[(q-100)%BQF.length]:BQ[q];
bondInit=function(){G.trust=0;G.bond=null;const n=G.heroes.length;if(n<2)return;const qs=shuffle(BQ.map((_,i)=>i));
 G.bond={p:G.heroes.map((h,j)=>{const t=G.heroes[(j+1)%n],prev=h.bd&&h.bd[t.id];return{h:h.id,t:t.id,q:prev?100+((prev.n-1)%BQF.length):qs[j%qs.length]}}),a:{}}};
bondQ=p=>{const Q=bqOf(p.q),A=heroById(p.h),B=heroById(p.t),prev=A&&B&&A.bd&&A.bd[B.id];return Q.q.replace('{B}',B?B.name:'').replace('{X}',prev&&prev.x||'…')};
// в конце экспедиции ответы ложатся в историю пары
function bondPersist(){if(!G||!G.bond)return;for(const p of G.bond.p){const k=G.bond.a[p.h];if(k==null)continue;const A=heroById(p.h);if(!A)continue;
 const old=A.bd&&A.bd[p.t]||{n:0};A.bd={...(A.bd||{}),[p.t]:{n:Math.min(99,old.n+1),x:bqOf(p.q).a[k][0].slice(0,160)}}}}
const cleanBd=b=>{const o={};if(b&&typeof b==='object')for(const k of Object.keys(b).slice(0,12)){const v=b[k];if(v&&typeof v==='object')o[String(k).slice(0,40)]={n:int(v.n,1,99,1),x:String(v.x||'').slice(0,160)}}return o};

/* ---------- крючок: что ждёт в следующий раз ---------- */
const NEXT_T={win:'Под старым лагерем открылся колодец, и из него доносится стук, похожий на сердце. Консорциум уже везёт взрывчатку, а у края сидит старик и ждёт сына.',
 lull:'На фактории вас ждёт курьер Консорциума с повесткой. И с предложением, от которого трудно отказаться честному человеку.',
 watch:'У ручья в долине лежит тёплый камень. Если приложить к нему ухо, слышно голос того, кто остался на посту.',
 escape:'На опоре, где садился гидроплан, кто-то приколол ножом записку: «Вы улетели. Мы остались».',
 quit:'Туман сомкнулся за спиной. Кросс уже собирает новый отряд, и в списке есть ваши имена.',lose:'Туман сомкнулся за спиной. Кросс уже собирает новый отряд, и в списке есть ваши имена.'};
function teaser(E){const x=[];
 if(E.season)x.push('Начнётся новый сезон. Мир станет прежним, но герои будут помнить всё.');else x.push(NEXT_T[E.res]||NEXT_T.quit);
 for(const s of E.heroes){const h=roster.find(r=>r.id===s.id)||s,n=h.pl||0,ep=EP['pl-'+h.arch+'-'+n];if(n<3&&ep&&(!online()||s.pid===NET.pid))x.push(h.name+': личная история, глава '+(n+1)+' — «'+ep.title+'».')}
 for(const s of E.heroes){const h=roster.find(r=>r.id===s.id);if(h&&talPts(h)&&(!online()||s.pid===NET.pid))x.push(h.name+': новый уровень, выберите талант в карточке героя.')}
 const near=UNL.filter(u=>!u.ok()&&/^c-/.test(u.k)&&(PROF.cc[u.k.slice(2)]||0)===1)[0];if(near)x.push('Ещё одна экспедиция с этим спутником — и откроется «'+near.n+'».');
 if(E.atlNew)x.push('В атлас тумана добавлено записей: '+E.atlNew+'. Всего открыто '+atlCount()+' из '+ATL_N()+'.');
 return`<div class="agend tease"><h3 class="h3">Что ждёт в следующий раз</h3>${x.map(t=>`<p class="small">${esc(t)}</p>`).join('')}<button class="btn" data-a="atlas">Атлас тумана</button></div>`}
{const base=endGame;endGame=function(res){try{bondPersist()}catch(e){}base(res)}}
{const base=handleFin;handleFin=function(){const F=G&&G.fin;if(F)try{atlFin(F)}catch(e){}base()}}

/* ---------- письма между экспедициями ---------- */
// После экспедиции на радиостанцию лагеря приходят радиограммы о последствиях решений — не сразу, а через часы.
const LETTERS=[
 {k:'res-win',f:'Сейсмостанция у стены',ok:F=>F.res==='win',x:'Самописцы третью неделю рисуют одно и то же: толчки раз в сутки, ровно в полночь, всё глубже и всё сильнее. Консорциум велел ленты не хранить. Мы храним. Если пойдёте за стену снова — загляните к старому колодцу у лагеря.'},
 {k:'res-lull',f:'Канцелярия Консорциума',ok:F=>F.res==='lull',x:'Уведомляем: по факту срыва экспедиции заведено дело. Повестка направлена на ближайшую факторию. Просим явиться лично. Отказ от явки будет истолкован не в вашу пользу.'},
 {k:'res-watch',f:'Без подписи',ok:F=>F.res==='watch',x:'Вчера у стены горел фонарь, хотя там никого не было. Утром у фонаря лежал тёплый камень. Мы не знаем, кому его отдать. Кажется, вам.'},
 {k:'res-escape',f:'Пилот гидроплана',ok:F=>F.res==='escape',x:'Я тогда взял на борт всех, кого смог. Не всех. Одна женщина осталась на причале — повариха из лагеря. Я до сих пор вижу её лицо. Если будете в тех местах, проверьте старую опору.'},
 {k:'set-up',f:'Старатели с дальнего прииска',ok:F=>(F.rep||{}).set>=2,x:'Новую штольню назвали в честь вашего отряда. Названия вы не одобрите, но поверьте — это от сердца. Если нужен будет проводник, спросите у любого костра.'},
 {k:'set-down',f:'Старатели с дальнего прииска',ok:F=>(F.rep||{}).set<=-2,x:'Не приходите больше на прииск. Мы помним, кому вы помогли, а кому нет.'},
 {k:'comp-up',f:'Диспетчер Кросс',ok:F=>(F.rep||{}).comp>=2,x:'Ваш отчёт принят без правок, что бывает редко. Совет директоров интересуется: готовы ли вы к экспедиции, о которой не пишут в газетах? Ответ можно дать устно.'},
 {k:'comp-down',f:'Отдел кадров Консорциума',ok:F=>(F.rep||{}).comp<=-2,x:'Ваш допуск отозван. Снаряжение просим вернуть. Того, что вы видели за стеной, вы не видели.'},
 {k:'v31',f:'Ночной эфир, частота 31',ok:F=>(F.rep||{}).v31>=2,x:'Спасибо. Мы спим. Пожалуйста, не будите нас.'},
 {k:'boy',f:'Посёлок у брода',ok:F=>(F.kws||[]).includes('boy_fog'),x:'Мальчик, которого вы вывели из тумана, впервые заговорил. Он сказал: «Они ждут, когда вы вернётесь». Больше он ничего не говорит.'},
 {k:'pravda',f:'Редакция «Вестника факторий»',ok:F=>(F.kws||[]).includes('pravda')||(F.kws||[]).includes('zapis_pub'),x:'Ваш эфир переписывают от руки и передают дальше. Консорциум ищет того, кто это начал. Будьте осторожны.'},
 {k:'jonas',f:'Йонас, механик',ok:F=>(F.kws||[]).includes('jonas')||(F.comp||[]).includes('jonas'),x:'Мотор держит, руки помнят. Если ваш вездеход опять закашляет — я рядом. Только не говорите базе, где я.'},
 {k:'felix',f:'Феликс, радист',ok:F=>(F.comp||[]).includes('felix'),x:'Поймал в эфире то, чего не должно быть: позывной экспедиции 1931 года. Он повторяется каждую ночь, всё ближе к стене. Записал. Приходите слушать.'},
 {k:'ila',f:'Ила, лётчица',ok:F=>(F.comp||[]).includes('ila'),x:'Видела с воздуха: над архипелагом туман сложился в спираль. Красиво и жутко. Полечу ещё раз — составите компанию?'},
 {k:'bruno',f:'Бруно',ok:F=>(F.comp||[]).includes('bruno'),x:'Старатели спрашивают, когда вы снова пойдёте. Я сказал — скоро. Не подведите меня.'},
 {k:'kross',f:'Аурелия Кросс',ok:F=>(F.kws||[]).includes('kross')||(F.comp||[]).includes('kross'),x:'Я ушла из Консорциума. Ищу отца за стеной — он был в той экспедиции 1931 года. Если найдёте его следы, вы знаете, как меня найти.'}];
function mailFin(F,seed){if(!F||F.mailDone)return;F.mailDone=1;const now=Date.now(),list=LETTERS.filter(L=>{try{return L.ok(F)}catch(e){return false}});
 const res=list.filter(L=>/^res-/.test(L.k)),rest=shuffle(list.filter(L=>!/^res-/.test(L.k))),pick=[...res,...rest].slice(0,3),gap=[2,7,18].map(h=>h*3600e3);
 const radio=(PROF.base.radio||0)?.5:1;pick.forEach((L,j)=>{const id=String(seed)+':'+L.k;if(PROF.mail.some(m=>m.id===id))return;PROF.mail.push({id,f:L.f,t:L.f,x:L.x,at:now+Math.round(gap[j]*radio),r:0})});
 PROF.mail=PROF.mail.slice(-40);saveProf()}
const mailNew=()=>PROF.mail.filter(m=>m.at<=Date.now()&&!m.r),mailWait=()=>PROF.mail.filter(m=>m.at>Date.now());
function mailHome(){const n=mailNew().length,w=mailWait().length,all=PROF.mail.filter(m=>m.at<=Date.now()).length;if(!n&&!w&&!all)return'';
 return`<button class="btn ${n?'pri':''}" data-a="mail">Радиограммы${n?' · новых: '+n:''}${w?' · ещё '+w+' в пути':''}</button>`}
function mailHTML(){const L=PROF.mail.filter(m=>m.at<=Date.now()).slice().reverse(),w=mailWait();
 const html=`<div class="tag">Радиостанция лагеря</div><h2>Радиограммы</h2>${L.map(m=>`<div class="mail ${m.r?'':'new'}"><b>${esc(m.f)}</b><p>${esc(m.x)}</p></div>`).join('')||'<p class="mut">Пока тихо.</p>'}
 ${w.length?`<p class="small mut">Ещё ${w.length} в пути. Следующая придёт ${new Date(Math.min(...w.map(m=>m.at))).toLocaleString('ru-RU',{weekday:'short',hour:'2-digit',minute:'2-digit'})}.</p>`:''}<button class="btn" data-a="close" style="width:100%;margin-top:10px">Закрыть</button>`;
 if(L.some(m=>!m.r)){PROF.mail.forEach(m=>{if(m.at<=Date.now())m.r=1});saveProf()}return html}

/* ---------- база отряда у стены ---------- */
// Постройки за золото героев. Действуют в экспедициях, которые начинает этот игрок.
const BASE={shop:{n:'Мастерская',d:l=>'+'+l+' керосин каждому герою в начале экспедиции',max:2},
 radio:{n:'Радиовышка',d:l=>'на старте открыто '+2*l+' мест на карте; радиограммы приходят '+(l?'вдвое ':'')+'быстрее',max:2},
 store:{n:'Склад',d:l=>'+'+2*l+' золота каждому герою в начале экспедиции',max:2},
 wall:{n:'Стена трофеев',d:()=>'+2 опыта каждому в конце любой экспедиции',max:1}};
const baseCost=l=>l?25:12;
function baseHTML(){const B=PROF.base;return`<div class="tag">Лагерь у стены</div><h2>База отряда</h2><p class="small mut">Постройки строятся на золото героев и помогают в каждой экспедиции, которую вы начинаете.</p>
 <div class="items">${Object.entries(BASE).map(([k,b])=>{const l=B[k]||0,c=baseCost(l),pay=l<b.max?roster.filter(h=>!heroBusy(h)&&h.gold>=c):[];
  return`<div class="item"><div style="flex:1"><b>${esc(b.n)} · уровень ${l} из ${b.max}</b><div class="small mut">${l?esc(b.d(l)):'Не построено.'}${l<b.max?' Следующий уровень: '+esc(b.d(l+1))+'. Цена '+c+' золота.':''}</div>
  ${l<b.max?`<div class="row">${pay.length?pay.map(h=>`<button class="btn sm" data-a="build" data-k="${k}" data-id="${esc(h.id)}">Платит ${esc(h.name)} (${h.gold})</button>`).join(''):'<span class="small mut">Ни у кого из героев не хватает золота.</span>'}</div>`:''}</div></div>`}).join('')}</div>
 <button class="btn" data-a="close" style="width:100%;margin-top:10px">Закрыть</button>`}
function build(k,hid){const b=BASE[k],h=roster.find(x=>x.id===hid),l=PROF.base[k]||0,c=baseCost(l);if(!b||!h||l>=b.max||heroBusy(h)||h.gold<c)return;h.gold-=c;PROF.base[k]=l+1;saveR();saveProf();toast(b.n+': уровень '+(l+1))}
function baseApply(){const B=PROF.base;G.bs={shop:B.shop||0,radio:B.radio||0,store:B.store||0,wall:B.wall||0};
 for(const h of G.heroes){if(G.bs.shop)h.oil=Math.min(OIL_MAX,(h.oil||0)+G.bs.shop);if(G.bs.store){h.gold+=2*G.bs.store}}if(G.bs.radio)revealRandom(2*G.bs.radio)}

/* ---------- условия года ---------- */
const YEAR={dry:{n:'Сухой туман',d:'Видно дальше: на старте открыты 4 места. Но ночью вне лагеря фонарь сжигает 2 керосина.'},
 pay:{n:'Консорциум платит вдвое',d:'Золото за победы в бою удваивается.'},
 restless:{n:'Беспокойные мёртвые',d:'Враги сильнее на 15%, зато каждая победа даёт +2 опыта.'},
 calm:{n:'Тихий год',d:'Туман наступает на 2 дня реже.'},
 fair:{n:'Ярмарочный год',d:'В факториях всё на 1 золото дешевле.'}};
const yrOf=()=>G&&YEAR[G.yr]?G.yr:null;
function yearStart(){const ks=Object.keys(YEAR);G.yr=ks[Math.floor(Math.random()*ks.length)];if(G.yr==='dry')revealRandom(4);log('Условие года: '+YEAR[G.yr].n+'. '+YEAR[G.yr].d)}
{const base=nightFall;nightFall=function(){base();if(yrOf()!=='dry'||!G.night)return;for(const h of G.heroes)if(!safeCell(h)&&(h.oil||0)>0){h.oil--;const z=G.night.ch.find(c=>c.n===h.name);if(z)z.c.push({t:'сухой туман: ещё −1 керосин',c:'b'})}}}
{const base=winFight;winFight=function(f,h,ev,at){base(f,h,ev,at);if(foeOf(f).boss)return;const y=yrOf(),add=[];
 if(y==='pay'){const g=(DNG[f.k]||DNG[0]).g||0;if(g){h.gold+=g;h.gain.gold+=g;add.push({t:'+'+g+' золота (год)',c:'g'})}}
 if(y==='restless')add.push(...apply(h,{xp:2}));if(add.length&&f.res&&f.res.chips)f.res.chips.push(...add)}}
{const base=foeScale;foeScale=function(){const s=base();return yrOf()==='restless'?{...s,h:s.h*1.15,a:s.a*1.15}:s}}
function yearHTML(){const y=yrOf();return y?`<h3 class="h3">Условие года · ${esc(YEAR[y].n)}</h3><p class="small mut">${esc(YEAR[y].d)}</p>`:''}

/* ---------- вылазка на 10 минут ---------- */
// Один герой, три места поблизости за пять дней: первая — сцена, которой ещё нет в атласе, дальше — что встретится на карте.
// Между местами герой ходит, как в экспедиции. Опыт и находки сохраняются, как после экспедиции.
const SORTIE_N=3,SORTIE_D=5;
function sortieStart(){if(G)return;const h=roster.find(x=>UI.sel.includes(x.id)&&!x.watch)||roster.find(x=>!x.watch);if(!h){toast('Нет свободного героя');return}
 const pool=Object.keys(EP).filter(k=>/^dil-[0-8]$/.test(k)),fresh=pool.filter(k=>!atlHas('e',k)),k=(fresh.length?fresh:pool)[Math.floor(Math.random()*(fresh.length?fresh:pool).length)];
 UI.sortie=1;makeGame([{hero:h}],null,'short');UI.sortie=0;G.sortie=1;G.tev=null;G.ph={s:'act',noX:0};
 const a=act(),i=nbrs(a.pos).find(j=>!['gate','danger'].includes(G.cells[j].t))||nbrs(a.pos)[0];Object.assign(G.cells[i],{t:'event',dil:+k.split('-')[1],done:false});a.pos=a.prev=i;revealAround(i);
 G.sn=0;log(h.name+' уходит на короткую вылазку: три места поблизости за '+SORTIE_D+' дней.');epStart(i,k);commit();render()}
function sortieEnd(why){if(!G||!G.sortie||G.fin)return;G.heroes.forEach(h=>gainXP(h,3+2*(G.sn||0),[]));toast(why);endGame('quit')}
// место засчитывается, когда герой в него вошёл (сцена, встреча или бой), а «Дальше» закрыл его
{for(const n of ['epStart','startFight','enter']){const base=window[n];if(typeof base!=='function')continue;window[n]=function(...a){if(G&&G.sortie)G.sx=1;return base(...a)}}}
{const base=actDone;actDone=function(){const had=!!(G&&(G.enc||G.fight||G.sx));if(G)G.sx=0;base();if(!G||!G.sortie||G.fin||G.enc||G.fight)return;
 if(had){G.sn=(G.sn||0)+1;const left=SORTIE_N-G.sn;if(left<=0){sortieEnd('Вылазка окончена: все три места пройдены.');return}toast('Вылазка: осталось мест — '+left+'. Идите дальше или закончите ход.');log('Вылазка: пройдено '+G.sn+' из '+SORTIE_N+'.');commit();render()}}}
{const base=startTurn;startTurn=function(){base();if(G&&G.sortie){G.tev=null;G.ph={s:'move',noX:0};if(G.day>SORTIE_D)sortieEnd('Вылазка окончена: пять дней прошли.')}}}

/* ---------- старт экспедиции и финал ---------- */
{const base=startUnl;startUnl=function(){if(UI.sortie)return;base();baseApply();yearStart()}}
{const base=endGame;endGame=function(res){if(G&&G.bs&&G.bs.wall&&!G.sortie)G.heroes.forEach(h=>gainXP(h,2,[]));base(res)}}
{const base=handleFin;handleFin=function(){const F=G&&G.fin,seed=G&&G.seed;if(F){F.sortie=G.sortie?1:0;if(!F.sortie)try{mailFin(F,seed)}catch(e){}}base()}}
{const base=statsSend;statsSend=function(F){if(G&&G.sortie)return;base(F)}}

/* ---------- открытка экспедиции ---------- */
function imgLoad(src){return new Promise(r=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
function wrapText(c,t,x,y,w,lh,max){const words=t.split(/\s+/);let line='',n=0;for(const wd of words){const tt=line?line+' '+wd:wd;if(c.measureText(tt).width>w&&line){c.fillText(line,x,y+n*lh);n++;line=wd;if(n>=max-1&&c.measureText(words.slice(words.indexOf(wd)).join(' ')).width>w){let s=words.slice(words.indexOf(wd)).join(' ');while(c.measureText(s+'…').width>w)s=s.slice(0,-1);c.fillText(s+'…',x,y+n*lh);return n+1}}else line=tt}if(line){c.fillText(line,x,y+n*lh);n++}return n}
async function postcard(E){const W2=1080,H2=1350,cv=document.createElement('canvas');cv.width=W2;cv.height=H2;const c=cv.getContext('2d');
 const art=await imgLoad(AP+(E.res==='escape'?'beacon-0.webp':'tile-gate.webp'));
 c.fillStyle='#0d171c';c.fillRect(0,0,W2,H2);if(art){const s=Math.max(W2/art.width,760/art.height);c.globalAlpha=.85;c.drawImage(art,(W2-art.width*s)/2,0,art.width*s,art.height*s);c.globalAlpha=1}
 const g=c.createLinearGradient(0,380,0,820);g.addColorStop(0,'rgba(13,23,28,0)');g.addColorStop(1,'#0d171c');c.fillStyle=g;c.fillRect(0,380,W2,440);
 const T=END_T[E.res]||END_T.quit,epi=E.epi&&E.epi.text?E.epi:null;
 c.fillStyle='#f2c14e';c.font='600 30px "Alegreya Sans",sans-serif';c.fillText('ТУМАННЫЙ КОМПАС · ЛЕТОПИСЬ',70,690);
 c.fillStyle='#f3eee0';c.font='700 72px "Alegreya SC",serif';const tl=wrapText(c,epi&&epi.title||T[0],70,780,940,80,2);
 const q=(epi?epi.text:T[1]).match(/[^.!?…]+[.!?…]/g)||[];c.font='italic 36px Georgia,serif';c.fillStyle='#d8d2bf';wrapText(c,'«'+q.slice(0,2).join(' ').trim()+'»',70,780+tl*80+30,940,48,5);
 const ps=E.heroes.slice(0,4),y0=1130;for(let j=0;j<ps.length;j++){const h=ps[j],x=70+j*240,im=await imgLoad(portraitSrc(h));c.save();c.beginPath();c.arc(x+60,y0+60,60,0,7);c.closePath();c.clip();if(im)c.drawImage(im,x,y0,120,120);else{c.fillStyle=col(h.color);c.fill()}c.restore();
  c.strokeStyle=col(h.color);c.lineWidth=5;c.beginPath();c.arc(x+60,y0+60,62,0,7);c.stroke();c.fillStyle='#f3eee0';c.font='600 30px "Alegreya Sans",sans-serif';c.fillText(h.name,x,y0+165)}
 c.fillStyle='#9db0ac';c.font='28px "Alegreya Sans",sans-serif';c.fillText('Дней в тумане: '+E.day+(E.camp?' · сезон '+E.camp.s:''),70,1325);
 return new Promise(r=>cv.toBlob(r,'image/jpeg',.9))}
async function postcardShare(){const E=UI.end;if(!E)return;toast('Рисуем открытку…');try{const b=await postcard(E);if(!b)throw new Error('нет картинки');const f=new File([b],'tumanny-kompas.jpg',{type:'image/jpeg'});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Туманный Компас'});return}catch(x){if(x&&x.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tumanny-kompas.jpg';document.body.appendChild(a);a.click();a.remove();toast('Открытка сохранена')}catch(e){toast('Не удалось нарисовать открытку')}}
