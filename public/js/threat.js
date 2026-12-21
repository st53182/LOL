// Туманный Компас — угроза: насколько сильны враги и насколько хороша добыча. Игрок её не выбирает.
// В лабиринте угрозу задаёт глубина, в кампании — номер экспедиции в сезоне (первая слабая, четвёртая запредельная),
// в «Пробном бою» — сам хозяин: «час» в его имени и есть угроза (THR_H).
// С хозяев угрозы III и IV падают трофеи (LORD в gear.js) — больше их взять негде.
const THR=[null,{r:'I',n:'слабая',h:.88,a:.9,bh:.95,ba:.95},{r:'II',n:'обычная',h:1,a:1,bh:1,ba:1},{r:'III',n:'высокая',h:1.15,a:1.08,bh:1.15,ba:1.08},{r:'IV',n:'запредельная',h:1.35,a:1.18,bh:1.35,ba:1.18}];
const THR_H=[1,2,2,3,3,4],thrDep=d=>d>=7?4:d>=5?3:d>=3?2:1,thrK=k=>k>=DB0&&k<DB0+DBODY.length*DHOUR.length?THR_H[(k-DB0)%DHOUR.length]:0;
const thrCamp=()=>G&&G.camp&&!G.wk?Math.min(4,(G.camp.n|0)+1):2;
const thrNow=()=>!G?2:G.dun?thrDep(G.dun.d):G.spar?thrK(G.spar.k)||2:G.sortie?2:thrCamp();
const thrTxt=t=>'Угроза '+THR[t].r+' · '+THR[t].n;
// обычный бой: в лабиринте рост с глубиной уже есть, угроза добавляет силы самому хозяину; в кампании — всем врагам
{const base=foeScale;foeScale=function(){const s=base(),D=G&&G.dun,t=THR[thrNow()];if(D){const b=D.fg&&D.fg.k>=DB0;return b?{...s,h:s.h*t.bh,a:s.a*t.ba}:s}return{...s,h:s.h*t.h,a:s.a*t.a}}}

/* ---------- трофеи хозяев ---------- */
const lordOf=(th,t)=>['w','a'].map(s=>LORD_ID[th][s]+(t>=4?'2':''));
// трофей хозяина th угрозы t: сначала то, чего у героя ещё нет
function lordDrop(h,th,t,out){if(t<3||(t===3&&Math.random()<.5))return false;const L=lordOf(th,t),N=L.filter(id=>!owned(h,id)&&!owned(h,id+'2'));const id=(N.length?N:L)[Math.floor(Math.random()*(N.length||L.length))];addItem(h,id,out);return true}
const lordNames=(th,t)=>lordOf(th,t).map(id=>'«'+IT[id].n+'»').join(' и ');
// что обещает лабиринт этой глубины
const thrLoot=t=>t>=4?'с хозяина наверняка падает трофей высшей ступени, находки — третьего ранга':t===3?'с хозяина в половине случаев падает трофей, находки лучше обычных':t===2?'обычная добыча':'добыча скромная';
{const base=campLine;campLine=function(){const s=base();return s&&G.camp?s+thrTxt(thrCamp())+': с каждой экспедицией сезона враги сильнее, а добыча лучше. ':s}}
