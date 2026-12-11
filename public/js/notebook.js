// Туманный Компас — блокнот отряда: слухи о местах поблизости, кодовые слова с их смыслом и поручения.
// Слухи приходят каждое утро (и два — в начале экспедиции): о неисследованных местах этой земли — с номером места,
// направлением и расстоянием. Так в открытом мире всегда понятно, куда стоит идти.
const RUM_SRC=['Старатель у костра божится, что','В эфире на минуту проскочило:','На полях дневника 1931 года приписано:','Торговка на фактории шепчет, что','Следы на тропе подсказывают:','Ила видела с воздуха:'];
const RUM_T={riddle:'там камень с загадкой, и за верный ответ он открывает тайник',dig:'там старый раскоп — копни глубже, если не боишься',art:'там лежит странная находка, которую стерегут',
 duo:'там головоломка, которую в одиночку не решить',gq:'там человек, которому нужна помощь, и он щедро платит',camp:'там можно переночевать в тепле и пересобрать колоду',
 trade:'там торгуют снаряжением и керосином',obs:'там Обсерватория — ключ к Спящему',beacon:'там Радиомаяк: путь домой',relic:'там лежит что-то очень древнее',secret:'там тайна этой земли',dialog:'там ждёт встреча, после которой многое станет яснее'};
const DIRN=(dx,dy)=>{const a=Math.atan2(-dy,dx)*180/Math.PI,k=Math.round(((a+360)%360)/45)%8;return['к востоку','к северо-востоку','к северу','к северо-западу','к западу','к юго-западу','к югу','к юго-востоку'][k]};
function rumKind(c){if(c.duo)return'duo';if(c.gq&&c.gq.r==='g')return'gq';if(c.relic)return'relic';if(c.clue||c.sec)return'secret';if(RUM_T[c.t])return c.t;return null}
function rumAdd(n){if(!G||G.sortie)return;G.rum=Array.isArray(G.rum)?G.rum:[];const h=act(),L=G.cur||'valley',known=new Set(G.rum.map(r=>r.m+':'+r.i));
 const cand=G.cells.map((c,i)=>({c,i})).filter(({c,i})=>!c.done&&!c.rev&&!c.wk&&rumKind(c)&&!known.has(L+':'+i)&&dist(i,h.pos)>=2);
 for(let j=0;j<n&&cand.length;j++){const {c,i}=cand.splice(Math.floor(Math.random()*cand.length),1)[0];G.rum.push({i,m:L,k:rumKind(c),s:Math.floor(Math.random()*RUM_SRC.length),d:G.day})}
 G.rum=G.rum.slice(-8)}
const rumOpen=r=>{const cells=r.m===(G.cur||'valley')?G.cells:G.maps&&G.maps[r.m]&&G.maps[r.m].cells;const c=cells&&cells[r.i];return!!c&&!c.done};
{const base=nightFall;nightFall=function(){base();try{rumAdd(1)}catch(e){}}}
{const base=makeGame;makeGame=function(...a){const r=base(...a);try{if(G&&!UI.sortie)rumAdd(2)}catch(e){}return r}}
function notebookHTML(){const h=act(),here=G.cur||'valley',R=(G.rum||[]).filter(rumOpen).slice().reverse();
 const rum=R.length?R.map(r=>{const c=(r.m===here?G.cells:G.maps[r.m].cells)[r.i],[hx,hy]=xy(h.pos),[cx,cy]=xy(r.i),d=dist(h.pos,r.i);
   return`<div class="rum"><b>Место ${c.n}${r.m!==here?' · '+esc(mapName(r.m)):''}</b> <span class="small mut">${r.m===here?(d?d+' '+(d===1?'шаг':d<5?'шага':'шагов')+' '+DIRN(cx-hx,cy-hy):'вы здесь'):'в другой земле'}</span><p class="small">${esc(RUM_SRC[r.s%RUM_SRC.length])} ${esc(RUM_T[r.k]||'там что-то есть')}.</p></div>`}).join('')
  :'<p class="small mut">Пока ни одного слуха. Новый приходит каждое утро.</p>';
 const kws=[...new Set([...(G.kw||[]),...G.heroes.flatMap(x=>x.kw||[])])].filter(k=>KW[k]&&!/^(gq|jq)\d+_/.test(k));
 const kw=kws.length?kws.map(k=>`<div class="rum"><b>✦ ${esc(KW[k])}</b>${typeof KW_MEAN!=='undefined'&&KW_MEAN[k]?`<p class="small">${esc(KW_MEAN[k])}</p>`:''}</div>`).join('')+'<p class="small mut">Кодовые слова открывают особые варианты (✦) в сценах, где они к месту.</p>':'<p class="small mut">Кодовых слов пока нет: они появляются после важных встреч.</p>';
 const gq=typeof gqJournal==='function'?gqJournal():'';
 return`<div class="tag">Блокнот отряда · день ${G.day}</div><h2>Слухи и заметки</h2>
 <h3 class="h3">Слухи</h3>${rum}
 <h3 class="h3">Кодовые слова</h3>${kw}
 ${gq?`<h3 class="h3">Поручения</h3><div class="items">${gq}</div>`:''}
 <div class="ctl2" style="margin-top:10px"><button class="btn" data-a="journal">Летопись и задания</button><button class="btn" data-a="close">Закрыть</button></div>`}
