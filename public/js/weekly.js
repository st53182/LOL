// Туманный Компас — испытание недели: одна карта и одно условие года для всех, короткая экспедиция обычной сложности.
// Карта строится из зерна недели (сервер), и вся случайность построения тоже из него — у всех один и тот же мир.
// Результат (исход, дни, печати) уходит на сервер, очки считает он: победа 1000 − 25 за день, побег 600 − 25 за день, +100 за печать.
const WK={d:null,load:0,err:''};
function wkLoad(){if(!NET_OK||WK.load)return;WK.load=1;fetch('/api/weekly').then(r=>r.json()).then(j=>{WK.d=j&&j.week?j:null;WK.load=0;WK.err=WK.d?'':'нет ответа';render()}).catch(()=>{WK.load=0;WK.err='сервер не отвечает';render()})}
const RESN={win:'Колосс разбужен',lull:'Колосс убаюкан',watch:'остался на часах',escape:'побег на гидроплане',quit:'не дошли',lose:'не дошли'};
function weeklyHTML(){if(!NET_OK)return'<h2>Испытание недели</h2><p class="small mut">Испытание работает на сайте игры.</p>';
 if(!WK.d){wkLoad();return`<div class="tag">Испытание недели</div><h2>Загружаем…</h2>${WK.err?`<p class="small bad">${esc(WK.err)}</p>`:''}<button class="btn" data-a="close">Закрыть</button>`}
 const D=WK.d,sel=UI.sel.filter(id=>roster.some(h=>h.id===id&&!h.watch)),LG=localGame();
 return`<div class="tag">Испытание недели · ${esc(D.week)}</div><h2>Одна карта для всех</h2>
 <p>На этой неделе у всех одна и та же земля: те же места, те же враги и то же условие года. Короткая экспедиция, обычная сложность. Кто дойдёт до Врат быстрее и с большим числом печатей — тот выше в таблице.</p>
 <p class="small mut">Очки: победа — 1000 минус 25 за каждый день, побег на гидроплане — 600 минус 25 за день, плюс 100 за каждую печать. Новая карта — каждый понедельник.</p>
 <h3 class="h3">Таблица недели</h3>
 ${D.board&&D.board.length?`<ol class="wkb">${D.board.map(r=>`<li><b>${esc(r.name)}</b> <span class="small mut">${esc(RESN[r.res]||r.res)} · дней ${r.days} · печатей ${r.seals}</span><span class="wks">${r.score}</span></li>`).join('')}</ol>`:'<p class="small mut">Пока никто не прошёл испытание этой недели. Будьте первыми.</p>'}
 ${LG?'<p class="small"><b>Сначала закончите текущую экспедицию на этом телефоне.</b></p>':''}
 <button class="btn pri" data-a="wkgo" style="width:100%;margin-top:10px" ${LG||!sel.length?'disabled':''}>${sel.length?'Начать испытание · '+sel.length+' '+heroesWord(sel.length):'Отметьте героев во вкладке «На одном телефоне»'}</button>
 <button class="btn" data-a="close" style="width:100%;margin-top:6px">Закрыть</button>`}
async function weeklyStart(){if(G||!WK.d||online())return;const ids=UI.sel.filter(id=>roster.some(h=>h.id===id&&!h.watch));if(!ids.length){toast('Отметьте героев во вкладке «На одном телефоне»');return}
 const list=ids.map(id=>({hero:roster.find(x=>x.id===id)})),seed=WK.d.seed;UI.sheet=null;introOpen();
 // вся случайность построения мира — из зерна недели, чтобы у всех вышел один и тот же мир
 // личных преимуществ в испытании нет: ни даров прошлого, ни спутника с первого дня, ни перемен «мир помнит»
 const R0=Math.random,d0=UI.diff,b0=UI.boon,c0=UI.comp0;Math.random=mulberry((seed^0x5eed)>>>0);UI.diff='normal';UI.boon='';UI.comp0='';UI.wkStart=1;
 try{makeGame(list,seed,'short')}finally{Math.random=R0;UI.diff=d0;UI.boon=b0;UI.comp0=c0;UI.wkStart=0}
 G.wk=WK.d.week;log('Испытание недели '+WK.d.week+': та же карта, что у всех.');commit();render();
 const st=await startStory();if(st&&G&&G.seed===st.seed&&!online()){setStory(st);render();showIntro();runEps(st.seed,st)}
 if(G&&!UI.sheet)toast('Испытание недели началось. Первым ходит '+act().name)}
// конец экспедиции: результат уходит в таблицу недели
{const base=handleFin;handleFin=function(){const F=G&&G.fin,wk=G&&G.wk;
 if(F&&wk&&!F.wkSent&&NET_OK){F.wkSent=1;const body={week:wk,name:G.heroes.map(h=>h.name).join(' и '),heroes:G.heroes.map(h=>({n:h.name,a:h.arch,l:h.lvl})),res:F.res,days:F.day,seals:F.seals};
  fetch('/api/weekly',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()).then(j=>{if(j&&j.ok){WK.d=WK.d&&WK.d.week===wk?{...WK.d,board:j.board}:WK.d;toast('Испытание недели: '+j.score+' очков'+(j.place?' · место '+j.place:''))}else if(j&&j.error)toast(j.error)}).catch(()=>toast('Результат недели не отправлен: нет связи'))}
 base()}}
