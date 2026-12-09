// Туманный Компас — рост сложности с уровнем и боссы поручений.
// Враги растут со средним уровнем отряда медленнее, чем сам отряд: каждый уровень даёт героям больше, чем врагам.
// Проверки в сценах тоже растут: +1 к сложности за каждые два уровня отряда сверх первого — меньше, чем очко
// характеристики за каждый уровень, поэтому в целом становится чуть легче. Но не всегда: примерно каждая пятая
// встреча трудная (+1 к проверкам), и примерно каждый пятый враг матёрый (на 20% крепче, бьёт на 15% сильнее).
DIFF.hpL=.2;DIFF.atkL=.11;
const dcAdj=e=>(G?Math.floor((partyLvl()-1)/2):0)+(e&&e.hard?1:0);
{const base=epStart;epStart=function(...a){base(...a);const e=G&&G.enc&&G.enc.e;
 if(e&&!e.plot&&!/^(dil|pl|gate|act|mid|end|urg)/.test(e.ep||'')&&Math.random()<.2)e.hard=1}}
{const base=startFight;startFight=function(i,k){const resumed=!!(G.cells[i]&&G.cells[i].ez);base(i,k);const f=G.fight;
 if(!f||f.cell!==i||resumed)return;const F=foeOf(f);if(F.boss||F.qb||Math.random()>=(typeof ftOf==='function'&&ftOf()>=7?.35:.2))return;
 f.el=1;f.zm=f.zm.map((v,j)=>F.z[j].t==='skl'?v:Math.round(v*1.2));f.foe.z.forEach((z,j)=>{if(!z.done&&F.z[j].t!=='skl')z.v=Math.round(z.v*1.2)});
 f.am=+(f.am*1.15).toFixed(2);fl(f,'Матёрый противник: крепче и бьёт сильнее обычного.')}}

// ---------- боссы поручений ----------
// Появляются, только если поручение довести до схватки: напасть у цели или проиграть разговор. У каждого две фазы,
// приём, который нужно сбивать, и добыча с редкой вещью. Номера 18–22 (после людей заказчиков 15–17).
const QB0=FOES.length;
FOES.push(
 {qb:1,name:'Начальник охраны буровой',art:'dng-4',z:[{n:'Карабин',t:'atk',hp:15,act:{atk:5}},{n:'Охрана',t:'def',hp:13,act:{atk:2,hits:2}},{n:'Приказ',t:'skl',n2:2,act:{weak:1},ult:{n:'Залп по команде',atk:5,hits:3}}],
  p2:{name:'Начальник охраны, последний патрон',x:'Карабин пуст. Начальник охраны бросает его и достаёт ракетницу: «Консорциум не прощает свидетелей».',z:[{n:'Ракетница',t:'atk',hp:11,act:{atk:7}},{n:'Рация',t:'skl',n2:2,act:{},ult:{n:'Вызов подкрепления',heal:6,atk:4}}]}},
 {qb:1,name:'Хранитель эфира',art:'dng-7',z:[{n:'Пустое лицо',t:'atk',hp:14,act:{atk:5}},{n:'Пальто 1931 года',t:'def',hp:12,act:{atk:3}},{n:'Чужой голос',t:'skl',n2:2,act:{vuln:1},ult:{n:'Голос зовёт вас по имени',atk:6,sn:-2}}],
  p2:{name:'Эфир без голоса',x:'Микрофон падает. Часовой больше не говорит чужим голосом — и от этой тишины становится только страшнее.',z:[{n:'Помехи',t:'atk',hp:11,act:{atk:4,hits:2}},{n:'Тишина',t:'skl',n2:2,act:{},ult:{n:'Мёртвый эфир',atk:9,vuln:1}}]}},
 {qb:1,name:'Профессор Вальд и его пленница',art:'dlg-2',z:[{n:'Профессор',t:'atk',hp:11,act:{atk:4}},{n:'Носильщики',t:'def',hp:13,act:{atk:2,hits:2}},{n:'Клетка',t:'skl',n2:2,act:{weak:1},ult:{n:'Профессор открывает клетку',atk:8,weak:1}}],
  p2:{name:'Ингрид на свободе',x:'Клетка ломается. Существо встаёт между вами и профессором, и вы не знаете, кого оно защищает.',z:[{n:'Руки из тумана',t:'atk',hp:13,act:{atk:5,weak:1}},{n:'Имя',t:'skl',n2:2,act:{},ult:{n:'Она вспоминает своё имя',atk:10,sn:-1}}]}},
 {qb:1,name:'Часовые зелёного неба',art:'evt-0',z:[{n:'Строй часовых',t:'atk',hp:15,act:{atk:4,hits:2}},{n:'Зелёное сияние',t:'def',hp:12,act:{atk:3}},{n:'Пустое место',t:'skl',n2:2,act:{weak:1},ult:{n:'Пустое место зовёт',atk:6,sn:-2,weak:1}}],
  p2:{name:'Последний часовой',x:'Строй распадается. Остаётся один, самый старый, и сияние над ним гаснет, как лампа без керосина.',z:[{n:'Холод поста',t:'atk',hp:12,act:{atk:6}},{n:'Вечный пост',t:'skl',n2:2,act:{},ult:{n:'Вечный пост',atk:11,vuln:1}}]}},
 {qb:1,name:'Утопленник с отмели',art:'dil-7',z:[{n:'Мёртвые руки',t:'atk',hp:14,act:{atk:5}},{n:'Вода по колено',t:'def',hp:12,act:{atk:3}},{n:'Отлив',t:'skl',n2:2,act:{vuln:1},ult:{n:'Отмель уходит из-под ног',atk:8,weak:1}}],
  p2:{name:'Двое на отмели',x:'Из воды поднимается второй — человек в форме Консорциума, уже без лица. Они стоят плечом к плечу.',z:[{n:'Двое',t:'atk',hp:12,act:{atk:4,hits:2}},{n:'Срок',t:'skl',n2:2,act:{},ult:{n:'Срок вышел',atk:10,sn:-1}}]}});
DNG.push({t:'Начальник охраны буровой',x:'',o:[],xp:6,g:6,d:3},{t:'Хранитель эфира',x:'',o:[],xp:7,g:3,d:3},{t:'Профессор Вальд',x:'',o:[],xp:6,g:5,d:3},{t:'Часовые зелёного неба',x:'',o:[],xp:8,g:2,d:3},{t:'Утопленник с отмели',x:'',o:[],xp:7,g:3,d:3});
LOOT.push(
 [{l:'Сейф охраны',r:{gold:8}},{l:'Трофейное снаряжение',r:{item:'r'}},{l:'Журнал буровой',r:{xp:4,reveal:3}}],
 [{l:'Оборванный микрофон',r:{item:'r'}},{l:'Жетон 1931 года',r:{xp:5}},{l:'Тишина в эфире',r:{sn:2,hp:3}}],
 [{l:'Дневник опытов',r:{xp:5}},{l:'Полевая аптечка профессора',r:{item:'potion',hp:4}},{l:'Странный образец',r:{item:'r'}}],
 [{l:'Осколок зелёного неба',r:{item:'r'}},{l:'Пустое место',r:{sn:2,xp:3}},{l:'Иней с поста',r:{ing:'any',gold:3}}],
 [{l:'Свитер 1931 года',r:{item:'r'}},{l:'Жетон Консорциума',r:{gold:6}},{l:'Отмель отпускает',r:{sn:2,hp:4}}]);
[QB0+1,QB0+3,QB0+4].forEach(k=>FEAR.add(k));

// ---------- бои в долине: на старте 3–4 опасности ----------
// Поручения и задания занимают клетки, и в долине нередко оставалось 0–2 боя. Добираем тихими клетками подальше от лагеря.
// Случайность — от зерна карты, чтобы готовые истории ложились на те же клетки.
function valleyDanger(){const R=mulberry((G.seed^0x0d4a)>>>0),cs=G.cells,cur=cs.filter(c=>c.t==='danger'&&!c.wk).length,want=3+(R()<.5?1:0);
 // сначала пустые клетки, потом обычные события и встречи без особой роли (не задания, не загадки, не дилеммы)
 const free=(c,i)=>!c.wk&&!c.rev&&c.dil==null&&!c.gq&&c.q==null&&c.sq==null&&!c.duo&&!c.relic&&!c.clue&&!c.mid&&c.urg==null&&c.gf==null&&dist(i,G.start)>=2;
 const pick=t=>cs.map((c,i)=>c.t===t&&free(c,i)?i:-1).filter(i=>i>=0);let cand=pick('none');if(cand.length<want)cand=cand.concat(pick('event'),pick('dialog'));
 for(let n=cur;n<want&&cand.length;n++){const j=cand.findIndex(i=>cs[i].t==='none');const i=cand.splice(j>=0?j:Math.floor(R()*cand.length),1)[0];Object.assign(cs[i],{t:'danger',k:VDNG[Math.floor(R()*VDNG.length)],done:false})}}
{const base=makeGame;makeGame=function(...a){const r=base(...a);try{if(G&&!UI.sortie)valleyDanger()}catch(e){console.warn('бои долины:',e.message)}return r}}
// ---------- засады в тумане ----------
// Долина забита поручениями и сюжетом, свободных клеток под бои почти нет. Поэтому дикий враг этой земли может выйти
// из тумана, когда отряд идёт по пустой или уже пройденной клетке: 15% за шаг, не чаще раза в два дня, не в первый день
// и не рядом с лагерем. В густом тумане (шкала 7+) — 25%.
{const base=moveTo;moveTo=function(i){base(i);try{if(!G||G.sortie||G.enc||G.fight||G.over||!myTurn())return;const h=act(),c=G.cells[h.pos];
 if(!c||!(c.t==='none'||c.done)||['camp','start','gate'].includes(c.t)||G.day<2||(G.amb&&G.day-G.amb<2)||dist(h.pos,G.start)<2)return;
 const p=typeof ftOf==='function'&&ftOf()>=7?.25:.15;if(Math.random()>=p)return;
 const L=G.cur||'valley',pool=L==='valley'?VDNG:(MAPS[L]&&MAPS[L].dng)||VDNG,k=pool[Math.floor(Math.random()*pool.length)];
 G.amb=G.day;G.ph.s='act';log(h.name+': из тумана выходит '+(DNG[k]?DNG[k].t.toLowerCase():'враг')+' — засада!');toast('Засада в тумане!');startFight(h.pos,k)}catch(e){console.warn('засада:',e.message)}}}
