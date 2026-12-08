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
 return{atl,cc,base,mail,runs:int(p.runs,0,99999,0),upd:int(p.upd,0,9e15,0)}}
let PROF=cleanProf(LS.get('tk.prof',null));
function profMerge(a,b){a=cleanProf(a);b=cleanProf(b);const o={atl:{},cc:{},base:{},mail:[],runs:Math.max(a.runs,b.runs),upd:Math.max(a.upd,b.upd)};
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
const ATL_N=()=>ATLAS_EP().length+DNG.length+4+PAGES.length+Object.keys(COMP).length+3;
const atlHas=(k,v)=>PROF.atl[k].includes(String(v));
const atlCount=()=>{const e=new Set(ATLAS_EP());return PROF.atl.e.filter(x=>e.has(x)).length+PROF.atl.f.filter(x=>DNG[+x]).length+PROF.atl.n.filter(x=>['win','lull','watch','escape'].includes(x)).length+PROF.atl.p.length+PROF.atl.c.filter(x=>COMP[x]).length+PROF.atl.l.length};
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
function atlasHTML(){const eps=ATLAS_EP(),LN={valley:'Долина',desert:'Пустыня Шёпота',isles:'Туманные острова'};
 const sec=(t,list)=>{const n=list.filter(x=>x.ok).length;return`<h3 class="h3">${t} · ${n} из ${list.length}</h3><div class="atl">${list.map(x=>`<span class="chip ${x.ok?'s':'atq'}" title="${esc(x.h||'')}">${x.ok?esc(x.n):'? '+esc(x.h||'')}</span>`).join('')}</div>`};
 const epN=k=>{const m=k.match(/^dil-(\d+)/);if(m){const d=+m[1];return d>=9?'Глава вторая сезона':d<3?LN.valley:d<6?LN.desert:LN.isles}const p=k.match(/^pl-(\w+)-(\d)/);if(p)return'Личная история: '+(ARCH[p[1]]?ARCH[p[1]].n:'')+', глава '+(+p[2]+1);if(/^act-/.test(k))return'Сюжет';if(/^gate/.test(k))return'Врата';return'Встреча'};
 return`<div class="tag">Атлас тумана</div><h2>Открыто ${atlCount()} из ${ATL_N()}</h2><p class="small mut">Всё, что ваши отряды видели за стеной. Неоткрытое отмечено знаком «?» и подсказкой, где его искать.</p>
 ${sec('Концовки',['win','lull','watch','escape'].map(k=>({ok:atlHas('n',k),n:END_T[k][0],h:'Финал у Врат или Радиомаяк'})))}
 ${sec('Сцены и выборы',eps.map(k=>({ok:atlHas('e',k),n:EP[k].title,h:epN(k)})))}
 ${sec('Существа',DNG.map((d,i)=>({ok:atlHas('f',i),n:d.t,h:'опасность на карте'})))}
 ${sec('Страницы дневника',PAGES.map((_,i)=>({ok:atlHas('p',i),n:'Страница '+(i+1),h:'дневник Халворсена'})))}
 ${sec('Спутники',Object.keys(COMP).map(k=>({ok:atlHas('c',k),n:COMP[k].n.split(',')[0],h:'встреча в пути'})))}
 ${sec('Земли',['valley','desert','isles'].map(k=>({ok:atlHas('l',k)||k==='valley'&&PROF.runs>0,n:LN[k],h:k==='desert'?'дирижабль':'подводная лодка'})))}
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
