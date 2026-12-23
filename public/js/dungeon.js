// Туманный Компас — лабиринты: каждый раз новый план комнат, цель, причуды и хозяин. Содержимое — в dun-data.js.
// Состояние — G.dun, поэтому по сети его видят все. Ведёт отряд тот, чей ход: после каждой комнаты ведущим становится следующий герой.
// Входов два: клетка «Подземелье» на карте экспедиции и отдельный забег с главного экрана (G.run).
// Комната: {t вид, k случайное число комнаты, c проходы (1 вверх, 2 вправо, 4 вниз, 8 влево), v были, s видна, d пройдена}.
const DR={start:['🚪','Вход'],empty:['·','Пустой зал'],fight:['⚔','Обитатель'],elite:['💀','Матёрый обитатель'],trap:['🪤','Ловушка'],puz:['🧩','Механизм'],evt:['❔','Кто-то здесь'],chest:['📦','Сундук'],
 altar:['🕯','Алтарь'],rest:['🔥','Место для привала'],trade:['🪙','Подземный торговец'],stairs:['⬇','Лестница вниз'],boss:['👑','Зал хозяина'],exit:['🌅','Выход'],gate:['🚧','Запертый зал'],
 shard:['💠','Осколок печати'],lost:['🧍','Пропавший'],seal:['⚙','Древний механизм'],vault:['🗝','Запертая кладовая'],sneak:['🤫','Спящий зал']};

/* ---------- обитатели и сборные боссы ---------- */
while(DNG.length<FOES.length)DNG.push({t:'Враг',x:'',o:[],xp:4,g:2,d:2});while(LOOT.length<FOES.length)LOOT.push([]);
const DF0=FOES.length;
const dfFx=s=>{const o={};for(const w of(s||'').trim().split(/\s+/)){const m=w.match(/^([a-z]+)(\d+)$/);if(m)o[m[1]]=m[1]==='sn'?-m[2]:+m[2]}return o};
for(const[k,[n,a,hp,atk,hits]]of Object.entries(DADDS))ADDS[k]={n,art:'df-'+a,hp,atk,...(hits?{hits}:{})};
DUN_FOES.trim().split('\n').forEach((l,i)=>{const p=l.split('|'),A=p[1].split(','),D=p[2].split(','),U=p[3].split(','),ad=p[4].split(','),k=DF0+i;
 FOES.push({name:p[0],art:'df-'+i,z:[{n:A[0],t:'atk',hp:+A[1],act:{atk:+A[2],...(+A[3]>1?{hits:+A[3]}:{}),...dfFx(A[4])}},{n:D[0],t:'def',hp:+D[1],act:{atk:+D[2]}},
  {n:U[0],t:'skl',n2:2,act:{},ult:{n:U[1],atk:+U[2],...(+U[3]>1?{hits:+U[3]}:{}),...dfFx(U[4])}}]});
 FOE_ADDS[k]=[ad[0],+ad[1]];DNG.push({t:p[0],x:'',o:[],xp:4,g:3,d:2});LOOT.push([{l:'Трофей: '+p[0].toLowerCase(),r:{gold:5}},{l:'То, что он охранял',r:{item:'c'}},{l:'Запас масла',r:{oil:3}}])});
const DMIM=FOES.length;
FOES.push({name:'Сундук с зубами',art:'dr-mimic',z:[{n:'Крышка-челюсть',t:'atk',hp:15,act:{atk:7}},{n:'Окованные бока',t:'def',hp:12,act:{atk:2}},{n:'Аппетит',t:'skl',n2:2,act:{},ult:{n:'Проглатывает целиком',atk:11}}]});
DNG.push({t:'Сундук с зубами',x:'',o:[],xp:5,g:6,d:3});LOOT.push([{l:'Прошлый искатель сокровищ',r:{item:'r'}},{l:'Непереваренное золото',r:{gold:8}},{l:'Железный зуб',r:{ing:'any2'}}]);
const DB0=FOES.length;
DBODY.forEach((B,b)=>DHOUR.forEach(H=>{const z=(a,t)=>({n:a[0],t,hp:Math.round(a[1]*.76),act:{atk:Math.max(2,Math.round(a[2]*.88)),...(a[3]>1?{hits:a[3]}:{}),...dfFx(a[4])}}),k=FOES.length;
 FOES.push({qb:1,gen:1,name:B.n+' '+H.n,art:'db-'+b,z:[z(B.a,'atk'),z(B.d,'def'),{n:H.src,t:'skl',n2:2,act:{},ult:{...H.u}}],
  p2:{name:B.p[0],x:B.x,z:[z(B.p[1],'atk'),z(B.p[2],'def'),{n:H.src,t:'skl',n2:2,act:{},ult:{...H.u,...(H.u.atk?{atk:H.u.atk+1}:{})}}]}});
 FOE_ADDS[k]=FOE_ADDS[DF0+b*3];DNG.push({t:B.n+' '+H.n,x:'',o:[],xp:10,g:10,d:4});
 LOOT.push([{l:'Сокровище хозяина',r:{item:'r'}},{l:'Казна лабиринта',r:{gold:12}},{l:'Знание хозяина',r:{xp:8}}])}));
// «час» хозяина зависит от глубины: чем глубже, тем он страшнее (threat.js)
const dunBoss=(D)=>{const t=thrDep(D.d),H=THR_H.map((v,i)=>v===t?i:-1).filter(i=>i>=0);return DB0+D.th*DHOUR.length+H[Math.floor(mulberry((D.s^0x77b1)>>>0)()*H.length)]};

/* ---------- план яруса ---------- */
const DDX=[0,1,0,-1],DDY=[-1,0,1,0];
const dunNb=(D,i,q)=>{const x=i%D.w+DDX[q],y=Math.floor(i/D.w)+DDY[q];return x<0||y<0||x>=D.w||y>=D.h?-1:y*D.w+x};
const dunExits=(D,i)=>[0,1,2,3].filter(q=>D.r[i].c&(1<<q)).map(q=>dunNb(D,i,q));
function dunDist(D,a){const d=Array(D.r.length).fill(-1),Q=[a];d[a]=0;while(Q.length){const i=Q.shift();for(const j of dunExits(D,i))if(d[j]<0){d[j]=d[i]+1;Q.push(j)}}return d}
const dmod=(D,id)=>D.md.some(m=>DMOD[m].id===id);
function dunFloor(D){const R=mulberry((D.s^((D.fl+1)*0x9e37))>>>0),ri=n=>Math.floor(R()*n),last=D.fl>=D.nf-1;
 D.w=D.d>=4?5:4;D.h=D.d>=2?5:4;const n=D.w*D.h,st=(D.h-1)*D.w+Math.floor(D.w/2);
 D.r=Array.from({length:n},()=>({t:'empty',k:ri(1000),c:0,v:0,s:0,d:0}));
 const link=(i,q)=>{const j=dunNb(D,i,q);D.r[i].c|=1<<q;D.r[j].c|=1<<((q+2)%4)};
 const seen=new Set([st]),S=[st];while(S.length){const i=S[S.length-1],qs=[0,1,2,3].filter(q=>{const j=dunNb(D,i,q);return j>=0&&!seen.has(j)});if(!qs.length){S.pop();continue}const q=qs[ri(qs.length)];link(i,q);const j=dunNb(D,i,q);seen.add(j);S.push(j)}
 for(let i=0;i<n;i++)for(const q of [1,2]){const j=dunNb(D,i,q);if(j>=0&&!(D.r[i].c&(1<<q))&&R()<.13)link(i,q)}
 const ds=dunDist(D,st),by=D.r.map((_,i)=>i).filter(i=>i!==st).sort((a,b)=>ds[b]-ds[a]||a-b),free=new Set(by);
 const put=(i,t)=>{if(i==null)return;D.r[i].t=t;free.delete(i)};D.r[st].t='start';D.r[st].v=D.r[st].s=D.r[st].d=1;
 const far=by[0];
 if(!last)put(far,'stairs');else if(D.g==='boss')put(far,'boss');else if(D.g==='flood')put(far,'exit');else if(D.g==='seal')put(far,'gate');else put(far,D.g==='save'?'lost':'shard');
 const some=(k,f)=>{const L=[...free].filter(f||(()=>true));for(let q=0;q<k&&L.length;q++)put(L.splice(ri(L.length),1)[0],some.t)};
 if(last&&D.g==='shard'){some.t='shard';some(2,i=>ds[i]>=2)}
 if(last&&D.g==='seal'){some.t='seal';some(3,i=>ds[i]>=2)}
 // запертая кладовая в тупике; ключ у матёрого обитателя
 const dead=[...free].filter(i=>dunExits(D,i).length===1&&ds[i]>=2);if(dead.length){put(dead[ri(dead.length)],'vault');some.t='elite';some(1,i=>ds[i]>=2)}
 some.t='rest';some(D.d>=4&&n>20?2:1,i=>ds[i]>=2);
 const W=[['fight',dmod(D,'quiet')?3:7],['trap',dmod(D,'snare')?6:3],['puz',dmod(D,'quiet')?5:3],['evt',4],['chest',dmod(D,'rich')?5:2],['altar',1.2],['trade',.8],['sneak',1.4],['empty',2.5]];
 const cnt={};for(const i of shuffle([...free],R)){let w=W.map(([t,v])=>['altar','trade','sneak'].includes(t)&&cnt[t]?0:v),x=R()*w.reduce((a,b)=>a+b,0),q=0;while(q<W.length-1&&(x-=w[q])>=0)q++;const t=W[q][0];cnt[t]=(cnt[t]||0)+1;D.r[i].t=t}
 D.p=D.pv=st;D.st0=st;D.hu=dmod(D,'hunt')?far:-1;D.key=0;D.mv=0;D.got=D.got||0;dunSee(D)}
function dunSee(D){for(const j of dunExits(D,D.p))D.r[j].s=1}
// o: {d глубина, th тема, g цель, run, cell}
function dunNew(o){const s=o.s!=null?o.s:Math.floor(Math.random()*2**31),R=mulberry((s^0x51ab)>>>0),ks=Object.keys(DGOAL),d=Math.max(1,o.d||1);
 const L=DMOD.map((_,i)=>i),md=[];for(let q=0;q<(d>=6?3:d>=4?2:d>=2?1:0);q++)md.push(L.splice(Math.floor(R()*L.length),1)[0]);
 const D={s,d,th:o.th!=null?o.th:Math.floor(R()*DTH.length),g:DGOAL[o.g]?o.g:R()<.4?'boss':ks[Math.floor(R()*ks.length)],md,nf:d>=7?3:d>=3?2:1,fl:0,st:'gate',ev:null,got:0,key:0,bo:{f:0,b:0,r:0},fol:-1,wet:0,tir:-1,
  run:o.run?1:0,cell:o.cell==null?-1:o.cell,t0:G.turn,pi:G.heroes.map((h,i)=>here(h)?i:-1).filter(i=>i>=0),fg:0,n:0,log:[]};
 D.lm=D.li=11+Math.min(4,D.pi.length)-(md.some(m=>DMOD[m].id==='dark')?4:0);dunFloor(D);return D}

/* ---------- ход по лабиринту ---------- */
const dunHs=D=>D.pi.map(i=>G.heroes[i]).filter(Boolean);
const dunLog=(D,t)=>{D.log.unshift(t);D.log.length=Math.min(D.log.length,4)};
const dunMine=()=>!!(G&&G.dun&&myTurn()&&!G.fight);
const dunHurt=(h,v)=>{h.hp=Math.max(1,h.hp-v)};
// ведёт следующий герой отряда
function dunPass(D){if(D.pi.length>1){const j=D.pi.indexOf(G.turn);G.turn=D.pi[(j+1)%D.pi.length];if(!online())toast('Ведёт '+act().name+(D.pi.length>1?' — передайте телефон':''))}}
const dunWater=(D,mv)=>D.g==='flood'&&D.fl===D.nf-1?Math.floor(((mv==null?D.mv:mv)-5)/1.7):-1;
const DWET=4; // столько раз можно зайти в воду: на последний поход окончен
// комнаты, где отряд наглотается воды, если шагнёт туда сейчас: вода поднимается вместе с шагом
const dunSoak=(D,i)=>{const W=dunWater(D,D.mv+1);return W>=0&&D.r[i].t!=='exit'&&dunDist(D,D.st0)[i]<=W};
const dunOpenR=(D,i)=>{const r=D.r[i];return r.t==='vault'&&!r.d&&!r.v?D.key>0:r.t==='gate'?D.got>=3:true};
function dunGo(i){const D=G&&G.dun;if(!dunMine()||D.st!=='go'||D.ev||!dunExits(D,D.p).includes(i))return;const r=D.r[i],P=dunHs(D);
 if(!dunOpenR(D,i)){toast(r.t==='vault'?'Заперто. Ключ носит матёрый обитатель этого яруса':'Заперто. Запустите механизмы: '+D.got+' из 3');return}
 const first=!r.v;D.pv=D.p;D.p=i;D.mv++;r.v=r.s=1;dunSee(D);
 if(first){D.n++;if(r.t==='vault')D.key--;
  if(D.li>0)D.li--;else{P.forEach(h=>snAdd(h,-1,null));dunLog(D,'Света нет: темнота давит, рассудок −1 каждому.')}
  if(dmod(D,'air')&&D.n%5===0){P.forEach(h=>dunHurt(h,1));dunLog(D,'Дурной воздух: −1 здоровья каждому.')}}
 // вода идёт следом
 const W=dunWater(D);if(W>=0&&r.t!=='exit'&&dunDist(D,D.st0)[i]<=W){D.wet++;P.forEach(h=>dunHurt(h,2));dunLog(D,'Вода по грудь! −2 здоровья каждому. Так долго не протянуть ('+D.wet+' из '+DWET+').');toast('🌊 Вода по грудь: −2 здоровья каждому. Уже '+D.wet+' из '+DWET);if(D.wet>=DWET){dunEnd('lose','Вода смыкается над головой. Последнее, что вы помните, — чьи-то руки, вытащившие вас наружу.');return}}
 // охотник делает шаг раз в два хода отряда
 if(D.hu>=0){if(D.mv%2===0&&D.hu!==D.p){const ds=dunDist(D,D.p);D.hu=dunExits(D,D.hu).sort((a,b)=>ds[a]-ds[b])[0]}
  if(D.hu===D.p&&r.t!=='boss'){D.hu=-1;dunLog(D,'Охотник настиг вас.');dunFight(DF0+D.th*3+1,{el:1,hunt:1});return}}
 if(!r.d){dunOpen(D);commit();render();return}
 if((D.fol>=0&&Math.random()<.14)||(D.li<=0&&Math.random()<.2)){dunLog(D,D.fol>=0?'За вашим спутником пришли.':'Из темноты кто-то прыгает на вас.');dunFight(DF0+D.th*3+Math.floor(Math.random()*3),{amb:1});return}
 if(r.t==='start'&&(D.got>=3&&D.g==='shard'||D.fol>=0)){dunOpen(D);commit();render();return}
 commit();render()}
function dunOpen(D){const r=D.r[D.p];D.ev={ph:'pick',h:G.turn,x:'',chips:[],ok:0,roll:0,n:0,pz:null,st:[]};
 if(r.t==='puz'||r.t==='seal'||(r.t==='shard'&&r.k%3===1))D.ev.pz=dunPzNew(D,r);
 if(r.t==='trade'){const h=act();for(let q=0;q<3;q++){const id=rollLoot(h,q===2);if(id&&IT[id]&&!D.ev.st.includes(id))D.ev.st.push(id)}}
 if(r.t==='empty'){r.d=1;const h=act();if(r.k%4===0){D.ev.ph='res';D.ev.ok=1;D.ev.x=DEMPTY[r.k%DEMPTY.length]+' В пыли блестит монета.';D.ev.chips=apply(h,{gold:1+r.k%3})}else{D.ev=null;dunLog(D,r.k%2?DEMPTY[r.k%DEMPTY.length]:DTH[D.th].fl[r.k%4])}}}
// награда: опыт — всем, остальное — герою, который справился
function dunGive(D,h,r,out){dunHs(D).forEach(x=>{if(x!==h&&r&&r.xp>0)gainXP(x,r.xp,[])});const q={...(r||{})};let dm=0;if(q.hp<0){dm=-q.hp;delete q.hp}const ini=q.ini||0;delete q.ini;out.push(...apply(h,q));
 if(ini)h.ini=Math.min(iniMax(h),(h.ini||0)+ini);if(dm){const b=h.hp;dunHurt(h,dm);out.push({t:'−'+(b-h.hp)+' здоровья: '+h.name,c:'b'})}}
function dunXtra(D,x,out){if(!x)return;if(x.li){const b=D.li;D.li=Math.max(0,Math.min(D.lm+6,D.li+x.li));out.push({t:(x.li>0?'+':'−')+Math.abs(D.li-b)+' света',c:x.li>0?'g':'b'})}
 if(x.key){D.key++;out.push({t:'Ключ от кладовой',c:'s'})}if(x.rv){const L=shuffle(D.r.map((r,i)=>r.s?-1:i).filter(i=>i>=0)).slice(0,x.rv);L.forEach(i=>D.r[i].s=1);out.push({t:'На плане новых комнат: '+L.length,c:'g'})}
 if(x.got){D.got++;out.push({t:(D.g==='seal'?'Механизм запущен: ':'Осколок печати: ')+D.got+' из 3',c:'s'})}}
function dunDc(D,dc,i){return dc+dcAdj(null)+Math.floor((D.d-1)/3)} // сложность под героя — в trials.js

/* ---------- что в комнате: заголовок, картинка, текст, варианты ---------- */
// вариант: {l подпись, s, sk, dc проверка, cost, dis, go(ok, герой, список чипов) → текст}
function dunRoom(D){const r=D.r[D.p],T=DTH[D.th],O=(l,s,sk,dc,go,x)=>({l,s,sk,dc,go,...(x||{})}),back=O('Отступить',null,null,0,null,{back:1}),k=r.k;
 const foe=DF0+D.th*3+k%3,done=()=>{r.d=1};
 const FT=(kk,el,ttl,a)=>({t:ttl||foeName(kk),a:a||FOES[kk].art,x:el?'Этот старше и злее остальных. На поясе у него ключ — ещё тёплый.':'Обитатель лабиринта ещё не заметил вас. Можно ударить первым, а можно и не знакомиться.',o:[O('В бой',null,null,0,null,{fight:kk,el}),
  ...(el?[]:[O('Прокрасться мимо','agi','stealth',7,(ok,h,c)=>{if(ok){done();dunGive(D,h,{xp:2},c);return'Вы проходите так тихо, что слышите, как он дышит.'}return 0},{ff:kk}),...(k%5<2?[O('Заговорить с ним','cha','pers',9,(ok,h,c)=>{if(ok){done();dunGive(D,h,{xp:4,item:'c'},c);return'Оказалось, с ним просто давно никто не разговаривал. Он уступает дорогу и отдаёт то, что ему ни к чему.'}return 0},{ff:kk})]:[])]),back]});
 if(D.g==='shard'&&r.t==='start'&&D.got>=3)return{t:'Три осколка у вас',a:'dr-exit',x:'Осколки сходятся в печать, и дверь наружу узнаёт её.',o:[O('Выйти на свет',null,null,0,null,{win:'Печать собрана. Лабиринт отпускает вас — почти вежливо.'})]};
 if(D.fol>=0&&r.t==='start')return{t:'Свет впереди',a:'dr-exit',x:DNEED[D.fol][0]+' щурится: «Это что, день?»',o:[O('Выйти вместе',null,null,0,null,{win:'Вы вывели человека, которого уже перестали ждать. Наверху ему наливают чай, и руки у него ещё долго дрожат.'})]};
 switch(r.t){
 case'fight':return FT(foe,0);
 case'elite':return FT(foe,1);
 case'boss':{const b=dunBoss(D),H=DHOUR[(b-DB0)%DHOUR.length];return{t:FOES[b].name,a:FOES[b].art,x:'Хозяин лабиринта знал, что вы придёте. '+(H?'Осторожно: '+H.x+'.':'')+' Перед боем загляните в разведку: у него своё правило и слабое место.',o:[O('Бросить вызов',null,null,0,null,{fight:b}),back]}}
 case'trap':{const t=DTRAP[k%DTRAP.length];return{t:'Ловушка',a:'dr-trap',x:t[0],o:t[1].map(o=>O(o[0],o[1],o[2],o[3],(ok,h,c)=>{done();if(ok){dunGive(D,h,{xp:3,...(k%3===0?{gold:3}:{})},c);return'Ловушка осталась голодной.'}
   const v=Math.max(3+Math.floor(D.d/3),Math.round(hpMax(h)*(.13+.012*Math.min(10,D.d))));dunGive(D,h,{hp:-v},c);dunHs(D).forEach(x=>{if(x!==h)dunHurt(x,1)});if(D.pi.length>1)c.push({t:'−1 здоровья остальным',c:'b'});return t[2]}))}}
 case'evt':{const e=DEVT[k%DEVT.length];return{t:e.t,a:e.a,x:e.x,o:[...e.o.map(o=>O(o[0],o[1],o[2],o[3],(ok,h,c)=>{done();dunGive(D,h,ok?o[5]:o[7],c);if(ok)dunXtra(D,o[8],c);return ok?o[4]:o[6]},{cost:o[8]&&o[8].cost})),O('Пройти мимо',null,null,0,()=>{done();return'Не каждая дверь здесь — ваша.'})]}}
 case'chest':case'vault':{const v=r.t==='vault',mim=!v&&k%100<(dmod(D,'rich')?42:22);return{t:v?'Кладовая':'Сундук',a:'dr-chest',x:v?'Ключ поворачивается, как будто ждал. Внутри то, ради чего сюда ходили все остальные.':'Сундук стоит посреди зала. Слишком посреди. Вокруг — ни пылинки.',o:v?[O('Забрать всё',null,null,0,(ok,h,c)=>{done();dunGive(D,h,{item:'r',gold:6+2*D.d,xp:4},c);const m=dunHs(D).filter(x=>x!==h);m.forEach(x=>{const q=[];addItem(x,'c',q);q.forEach(z=>c.push({...z,t:x.name+': '+z.t}))});return'Никто не проклял вас и не укусил. Подозрительно, но приятно.'})]
  :[O('Открыть',null,null,0,(ok,h,c)=>{done();dunGive(D,h,k%4===0?{item:'r'}:{item:'c',gold:3},c);return'Крышка скрипит. Это просто сундук.'},mim?{fight:DMIM}:{}),
   O('Сначала осмотреть','mind','mech',7,(ok,h,c)=>{done();if(ok&&mim){dunGive(D,h,{item:'r',xp:4},c);return'У сундука есть зубы. Были. Вы заклинили ему челюсть и спокойно выгребли всё, что он не доел.'}if(ok){dunGive(D,h,{item:'r',gold:4,xp:2},c);return'Двойное дно! Главное лежало под ним.'}dunGive(D,h,{hp:-2,item:'c'},c);return'Игла в замке. Зато открыто.'}),O('Не трогать',null,null,0,()=>{done();return'Сундук смотрит вам вслед. Или кажется.'})]}}
 case'altar':{const L=shuffle([['Отдать кровь: −4 здоровья','Ярость +1 в начале каждого боя здесь',(h,c)=>{dunGive(D,h,{hp:-4},c);D.bo.f++}],['Отдать 6 золота','Каждый бой начинается с 5 брони',(h)=>{D.bo.b+=5},6],['Отдать свет: −3','Регенерация 2 в начале каждого боя',(h,c)=>{dunXtra(D,{li:-3},c);D.bo.r+=2}],['Отдать воспоминание: −2 рассудка','Артефакт',(h,c)=>dunGive(D,h,{sn:-2,item:'r'},c)],['Отдать усталость','Выносливость всему отряду',(h,c)=>dunHs(D).forEach(x=>{x.sta=staMax(x)})]],mulberry(D.s+D.p*31+D.fl)).slice(0,3);
  return{t:'Алтарь',a:'dr-altar',x:'Камень тёплый. Он не требует, он предлагает — и это хуже. Взять можно что-то одно.',o:[...L.map(a=>O(a[0]+' → '+a[1].toLowerCase(),null,null,0,(ok,h,c)=>{done();a[2](h,c);c.push({t:a[1],c:'s'});return'Сделка принята. Камень остывает.'},{cost:a[3]})),O('Не торговаться с камнями',null,null,0,(ok,h,c)=>{done();return'Мудро. Камень, кажется, обижен.'})]}}
 case'rest':return{t:'Место для привала',a:'dr-rest',x:'Сухо, одна дверь, и её можно подпереть. Хватит времени на что-то одно.',o:[O('Поспать: половина здоровья и вся выносливость каждому',null,null,0,(ok,h,c)=>{done();dunHs(D).forEach(x=>{x.hp=Math.min(hpMax(x),x.hp+Math.ceil(hpMax(x)/2));x.sta=staMax(x)});c.push({t:'Отряд выспался',c:'g'});return'Никто не дежурил. Никто и не пришёл. Повезло.'}),
  O('Сделать факелы: +6 света',null,null,0,(ok,h,c)=>{done();dunXtra(D,{li:6},c);return'Чья-то старая палатка отлично горит.'}),O('Разобрать приёмы: улучшить карту каждому',null,null,0,(ok,h,c)=>{done();dunHs(D).forEach(x=>{const u=dkOf(x).u,L=shuffle([...new Set(deckParts(x).core)].filter(id=>!CARDS[id].up&&CARDS[id+'_up']));if(L[0]){u.push(L[0]);c.push({t:x.name+': «'+CARDS[L[0]].n+' +»',c:'s'})}});return'Вы вполголоса разбираете последний бой. Помогает.'})]};
 case'trade':return{t:'Подземный торговец',a:'dr-trade',x:'«Живые? Редкость. Для живых скидок нет».',shop:1,o:[O('Свет: +4 за 3 золота',null,null,0,null,{cost:3,buyLi:1}),O('Идти дальше',null,null,0,()=>{done();return'«Заходите ещё, — говорит торговец. — Если будет чем заходить».'})]};
 case'stairs':return{t:'Лестница вниз',a:'dr-stairs',x:'Ступени стёрты посередине: ходили здесь много, и почти все — вниз. Дальше ярус '+(D.fl+2)+' из '+D.nf+'. Вернуться не получится.',o:[O('Спуститься · отряд переводит дух: +4 здоровья',null,null,0,null,{down:1}),O('Ещё осмотреться',null,null,0,null,{stay:1})]};
 case'exit':return{t:'Выход',a:'dr-exit',x:'Впереди серый утренний свет, самый красивый на свете.',o:[O('Выбраться',null,null,0,null,{win:'Вода бьётся в закрытую дверь за вашей спиной. Опоздала.'})]};
 case'gate':return{t:'Запертый зал',a:'dr-door',x:'Три механизма гудят в лад. Дверь, которую никто не открывал со дня постройки, открывается.',o:[O('Войти',null,null,0,null,{win:'В зале пусто, и только на стене — план всех выходов. Строители тоже терялись.'})]};
 case'lost':{const N=DNEED[k%DNEED.length];return{t:N[0],a:'dr-npc',x:N[1],o:[O('«Держитесь за нами»',null,null,0,(ok,h,c)=>{done();D.fol=k%DNEED.length;c.push({t:'Выведите человека ко входу',c:'s'});return'Теперь вас на одного больше. Обитатели это тоже чувствуют.'}),O('Перевязать и успокоить','mind','med',7,(ok,h,c)=>{done();D.fol=k%DNEED.length;c.push({t:'Выведите человека ко входу',c:'s'});if(ok){dunGive(D,h,{xp:3,item:'c'},c);return'Руки перестают дрожать. В благодарность вам отдают то, что нашли здесь.'}dunGive(D,h,{sn:-1},c);return'Успокоить не вышло. Зато идти согласны.'})]}}
 case'sneak':{const L=[{gold:3},{item:'c'},{gold:5},{item:'r'},{xp:8}],n=D.ev?D.ev.n:0,p=dunWake(D,n);return{t:'Спящий зал',a:'dr-sneak',x:(n?'Шагов сделано: '+n+'. Он ворочается во сне. ':'Посреди зала спит нечто огромное, а вокруг него — всё, что оно когда-то отобрало. ')+(n<5?'Чем ближе, тем ценнее — и тем чутче сон.':'Больше брать нечего.'),
  o:[...(n<5?[O('Ещё шаг: '+['3 золота','полезная вещь','5 золота','артефакт','8 опыта'][n]+' · проснётся с шансом '+Math.round(p*100)+'%',null,null,0,null,{snk:L[n]})]:[]),O(n?'Уйти с добычей':'Обойти стороной',null,null,0,()=>{done();return n?'Вы уходите на цыпочках. Сзади кто-то причмокивает во сне.':'Пусть спит.'})]}}
 case'shard':{if(k%3===0){const f=FT(foe,1);f.x='Осколок печати лежит у него под лапой. Он на нём спит, и сон у него плохой.';return f}if(k%3===2){const t=DTRAP[(k>>2)%DTRAP.length];return{t:'Осколок под охраной',a:'dr-trap',x:'Осколок лежит на виду. '+t[0],o:t[1].map(o=>O(o[0],o[1],o[2],o[3]+1,(ok,h,c)=>{done();dunXtra(D,{got:1},c);if(ok){dunGive(D,h,{xp:4},c);return'Осколок ваш, и он тёплый.'}dunGive(D,h,{hp:-5-Math.floor(D.d/3)},c);return t[2]+' Но осколок у вас.'}))}}break}
 }
 return{t:r.t==='seal'?'Древний механизм':r.t==='shard'?'Осколок в механизме':'Механизм',a:'dr-puzzle',x:'',o:[]}}
const dunWake=(D,n)=>Math.max(.04,.08+.13*n+.01*D.d-.05*Math.max(...dunHs(D).map(h=>skillOf(h,'stealth'))));
const foeName=k=>FOES[k]&&FOES[k].name||'Обитатель';
// выбор варианта
function dunPick(q){const D=G&&G.dun,e=D&&D.ev;if(!dunMine()||!e||e.ph!=='pick'||e.pz)return;const V=dunRoom(D),o=V.o[q],h=G.heroes[e.h]||act(),r=D.r[D.p];if(!o||(o.cost&&h.gold<o.cost))return;
 if(o.back){D.p=D.pv;D.ev=null;commit();render();return}
 if(o.stay){D.ev=null;r.d=0;D.stay=1;commit();render();return}
 if(o.win){dunEnd('win',o.win);return}
 if(o.down){D.fl++;dunHs(D).forEach(x=>{x.hp=Math.min(hpMax(x),x.hp+4)});D.li=Math.min(D.lm+6,D.li+5);D.ev=null;dunFloor(D);dunLog(D,'Ярус '+(D.fl+1)+'. '+DTH[D.th].fl[D.fl%4]);dunPass(D);commit();render();return}
 if(o.cost){h.gold-=o.cost;if(h.gain)h.gain.gold-=o.cost}
 if(o.buyLi){dunXtra(D,{li:4},[]);toast('+4 света');commit();render();return}
 if(o.snk){if(Math.random()<dunWake(D,e.n)){dunLog(D,'Он просыпается!');r.d=1;D.ev=null;dunFight(DF0+D.th*3+1,{amb:1});return}
  e.n++;const c=[];dunGive(D,h,o.snk,c);toast(c.map(x=>x.t).join(', ').slice(0,90)||'Тихо…');commit();render();return}
 let ok=true;if(o.s){const roll=1+Math.floor(Math.random()*6),dc=dunDc(D,o.dc,e.h);ok=roll===6||roll+h.stats[o.s]+bonus(h,o.s)[0]+skillOf(h,o.sk)-anx(h)>=dc;e.roll=roll;D.tir=e.h;if(typeof rollNote==='function')rollNote(h,roll,ok,V.t);if(ok&&o.sk)practice(h,o.sk,e.chips)}
 if(o.fight!=null&&!o.s){D.ev=null;dunFight(o.fight,{el:o.el});return}
 if(!ok&&o.ff!=null){D.ev=null;dunLog(D,h.name+': не вышло. Вас заметили.');dunFight(o.ff,{amb:1});return}
 e.x=String(o.go?o.go(ok,h,e.chips)||'':'');e.ok=ok?1:0;e.l=o.l;e.ph='res';dunLog(D,h.name+' · '+V.t+(o.s?(ok?': получилось.':': неудача.'):'.'));log(h.name+' · лабиринт, '+V.t.toLowerCase()+(o.s?(ok?': успех':': неудача'):'')+'.');commit();render()}
function dunNext(){const D=G&&G.dun;if(!dunMine()||!D.ev||D.ev.ph!=='res')return;D.ev=null;dunPass(D);commit();render()}
function dunBuy(id){const D=G&&G.dun,e=D&&D.ev;if(!dunMine()||!e||e.ph!=='pick'||!e.st.includes(id))return;const h=G.heroes[e.h]||act(),p=dunPrice(id);if(h.gold<p||(uniqueIt(id)&&owned(h,id)))return;h.gold-=p;if(h.gain)h.gain.gold-=p;e.st=e.st.filter(x=>x!==id);addItem(h,id,[]);log(h.name+' покупает в лабиринте «'+IT[id].n+'».');commit();render()}
const dunPrice=id=>Math.round(price(id)*1.25);
function dunWho(i){const D=G&&G.dun;if(!dunMine()||!D.ev||!D.pi.includes(i)||D.ev.n)return;D.ev.h=i;commit();render()}
// зажечь керосин из запаса героя
function dunOil(){const D=G&&G.dun;if(!dunMine())return;const h=dunHs(D).filter(x=>(x.oil||0)>0).sort((a,b)=>b.oil-a.oil)[0];if(!h){toast('Керосина не осталось');return}h.oil--;D.li=Math.min(D.lm+6,D.li+3);dunLog(D,h.name+' доливает керосин: +3 света.');commit();render()}
function dunQuit(){const D=G&&G.dun;if(!dunMine()||D.ev)return;if(D.p!==D.st0||D.fl>0){toast('Выйти можно только через вход первого яруса или пройдя лабиринт');return}if(!UI.dq){UI.dq=1;render();return}UI.dq=0;dunEnd('out','Вы выбираетесь наружу. Лабиринт никуда не денется, а вот вы могли.')}

/* ---------- бои ---------- */
function dunFight(k,o){const D=G.dun,h=act(),c=G.cells[h.pos];D.fg={k,el:o.el?1:0,amb:o.amb?1:0,hunt:o.hunt?1:0,cd:c.done?1:0};delete c.ez;D.ev=null;G.ph={s:'act',noX:0};
 // обычный бой собираем молча: отправим и покажем уже новый (battle-dun.js)
 {const c0=commit,r0=render;commit=render=()=>{};try{startFight(h.pos,k)}finally{commit=c0;render=r0}}const f=G.fight;if(!f)return;
 const F=foeOf(f);
 if(o.el&&!f.el){f.el=1;f.zm=f.zm.map((v,j)=>F.z[j].t==='skl'?v:Math.round(v*1.2));f.foe.z.forEach((z,j)=>{z.v=f.zm[j]});f.am=+(f.am*1.12).toFixed(2);if(f.ul)f.ul.need=ulNeed(f)}
 if(dmod(D,'swarm')&&f.adds&&f.adds.length&&f.adds.length<3){const a=f.adds[0];f.adds.push({...a,v:a.mx,done:false,frz:0,burn:0});rollTg(f)}
 f.ps.forEach(m=>{m.st.fury+=D.bo.f;m.block+=D.bo.b;m.st.regen+=D.bo.r;if(o.amb)m.st.vuln+=1});if(o.amb)fl(f,'Вас застали врасплох: первый раунд отряд уязвим.');b2join(f,D);commit();render()}
{const base=foeScale;foeScale=function(){const s=base(),D=G&&G.dun;if(!D)return s;const m=1+.06*(D.d-1),st=dmod(D,'strong')?1.15:1;return{...s,h:s.h*m*st,a:s.a*(1+.03*(D.d-1))*st}}}
{const base=winFight;winFight=function(f,h,ev,at){base(f,h,ev,at);const D=G&&G.dun;if(!D||!D.fg)return;G.cells[f.cell].done=!!D.fg.cd;
 if(dmod(D,'strong')&&f.res&&f.res.chips){dunHs(D).forEach(x=>gainXP(x,2,[]));f.res.chips.push({t:'Старшие: ещё +2 опыта каждому',c:'g'})}}}
{const base=fightNext;fightNext=function(more){const D=G&&G.dun,f=G&&G.fight;if(!D||!f||!f.over)return base(more);const h=act(),g=D.fg||{};UI.csel=null;G.fight=null;partyUp(f,h);if(h.hp<=0)h.hp=1;delete G.cells[f.cell].ez;D.fg=0;
 if(f.over==='lose'){dunEnd('lose','Темнота смыкается. Отряд приходит в себя у входа — кто-то вытащил вас и сложил рядом, аккуратно, как дрова.');return}
 const r=D.r[D.p];if(!g.hunt)r.d=1;dunLog(D,'Победа: '+foeName(f.k)+'.');
 if(r.t==='boss'&&f.k>=DB0){dunEnd('win','Хозяин повержен, и лабиринт выдыхает. Стены расходятся, показывая самый короткий путь наверх.');return}
 if(!g.hunt&&!g.amb){if(r.t==='elite'){D.key++;toast('Ключ от кладовой у вас')}if(r.t==='shard'){D.got++;toast('Осколок печати: '+D.got+' из 3')}}
 else if(r.t==='shard'&&!g.hunt)D.got++;
 dunPass(D);commit();render()}}
{const base=fleeFight;fleeFight=function(){const D=G&&G.dun,f=G&&G.fight;if(!D||!f||f.over)return base();partyUp(f,act());if(act().hp<=0)act().hp=1;delete G.cells[f.cell].ez;G.fight=null;UI.csel=null;D.fg=0;D.p=D.pv;dunLog(D,'Отряд отступает в соседний зал.');commit();render()}}

/* ---------- итог ---------- */
function dunEnd(res,x){const D=G.dun,P=dunHs(D),out=[];D.ev=null;D.st=res;D.x=x;
 if(res==='win'){const xp=6+3*D.d,g=5+2*D.d;P.forEach(h=>{gainXP(h,xp,[]);h.gold+=g;if(h.gain)h.gain.gold+=g;const q=[];addItem(h,'r',q);if(D.d>=4)addItem(h,'r',q);if(D.g==='boss')lordDrop(h,D.th,thrDep(D.d),q);q.forEach(c=>out.push({...c,t:h.name+': '+c.t}));snAdd(h,1,null)});out.unshift({t:'+'+xp+' опыта и +'+g+' золота каждому',c:'g'});log('Лабиринт пройден: '+DTH[D.th].n+', глубина '+D.d+'.');if(typeof ctHook==='function')ctHook('dun',D)}
 if(res==='lose'){P.forEach(h=>{const g=Math.min(10,Math.floor(h.gold*.25));h.gold-=g;if(h.gain)h.gain.gold-=g;h.hp=Math.max(1,Math.ceil(hpMax(h)/3));snAdd(h,-1,null);if(g)out.push({t:h.name+': −'+g+' золота',c:'b'})});out.push({t:'−1 рассудок каждому',c:'b'});log('Лабиринт победил: '+DTH[D.th].n+'.')}
 D.chips=out.slice(0,14);commit();render()}
function dunLeave(){const D=G&&G.dun;if(!D||!myTurn()||D.st==='go'||D.st==='gate')return;
 if(D.run){G.runr={d:D.d,th:D.th,res:D.st};G.dun=null;endGame('quit');return}
 const c=G.cells[D.cell];if(c&&D.st==='win')c.done=true;G.turn=Math.min(D.t0,G.heroes.length-1);G.dun=null;actDone()}
{const base=handleFin;handleFin=function(){if(G&&G.fin&&G.runr)G.fin.run=G.runr;base()}}
// рекорд глубины у каждого игрока свой
function dunRecord(D){if(D.st!=='win'||UI.tv)return;const key=D.s+':'+D.d;PROF.dun=PROF.dun&&typeof PROF.dun==='object'?PROF.dun:{best:0,n:0,last:''};if(PROF.dun.last===key)return;PROF.dun.last=key;PROF.dun.n=(PROF.dun.n|0)+1;if(D.d>(PROF.dun.best|0))PROF.dun.best=D.d;saveProf()}
const dunBest=()=>PROF.dun&&PROF.dun.best|0;

/* ---------- вход с карты и забег с главного экрана ---------- */
TY.dun=['Вход в лабиринт','i-lift','#e0a8ff'];MF.dun='#5b3f86';PEEK_T.dun='Спуск в лабиринт: ловушки, загадки, добыча и хозяин внизу. План каждый раз новый.';
{const base=rawEnc;rawEnc=function(i){const c=G.cells[i];if(c.t!=='dun')return base(i);const T=DTH[int(c.dth,0,DTH.length-1,0)];return{tag:'Подземелье',col:TY.dun[2],title:T.n,text:T.x,opts:[{l:'Уйти',leave:1}]}}}
{const base=encArt;encArt=function(i){const c=G.cells[i];return c.t==='dun'?'dun-'+DTH[int(c.dth,0,DTH.length-1,0)].id:base(i)}}
{const base=enter;enter=function(i){const c=G.cells[i];if(c.t!=='dun'||c.done)return base(i);G.enc=null;G.dun=dunNew({d:Math.max(1,int(c.dd,1,99,1)),th:int(c.dth,0,DTH.length-1,0),cell:i});log(act().name+' находит спуск: '+DTH[G.dun.th].n+'.');commit();render()}}
// Спуски на картах экспедиции. В долине два, в остальных землях по одному; первый в каждой земле отмечен на карте сразу, даже в тумане.
// o: {R — случайность, n — сколько, show — виден сразу, any — можно и на открытых или пройденных местах}
function dunPut(cs,start,land,o){const R=o.R||Math.random,L=Math.max(1,Math.round(partyLvl()/2)),cur=land===(G.cur||'valley'),out=[];
 const ok=(c,i)=>freeCell({...c,t:'none'},i)&&!c.mid&&c.gf==null&&!c.bat&&!c.roam&&!c.ctm&&dist(i,start)>=2&&(o.any||(!c.done&&!c.rev))&&!(cur&&G.heroes.some(h=>h.pos===i)),find=f=>cs.map((c,i)=>f(c)&&ok(c,i)?i:-1).filter(i=>i>=0);
 for(let q=0;q<(o.n||1);q++){let P=find(c=>c.t==='none'||(o.any&&c.done&&['event','dialog','dig','danger','art','dun'].includes(c.t)));if(!P.length)P=find(c=>['event','dialog','dig'].includes(c.t));
  // земля занята почти вся: тогда вход встаёт на место одной из опасностей (кроме логова), загадок или находок
  if(!P.length)P=find(c=>['danger','riddle','art'].includes(c.t)&&!c.lair&&!c.relic);if(!P.length)break;
  const i=P[Math.floor(R()*P.length)],T=DTH.map((t,j)=>t.lands.includes(land)?j:-1).filter(j=>j>=0);
  Object.assign(cs[i],{t:'dun',dth:T[Math.floor(R()*T.length)],dd:Math.max(1,L+(land==='valley'?0:1)+(G.camp&&!G.wk?G.camp.n|0:0)),done:false});delete cs[i].seen;if(o.show&&!q)cs[i].rev=true;out.push(i)}
 return out}
const dunLands=()=>[[G.cur||'valley',G.cells,G.start],...Object.keys(G.maps||{}).filter(l=>l!==(G.cur||'valley')&&G.maps[l].cells).map(l=>[l,G.maps[l].cells,G.maps[l].start])];
function dunPlace(){const R=mulberry((G.seed^0x3d1c7)>>>0);for(const[l,cs,st]of dunLands())if(!dunPut(cs,st,l,{R,n:l==='valley'?2:1,show:1}).length&&!dunPut(cs,st,l,{R,any:1,show:1}).length){
  // совсем нет места: снимаем обычную встречу, которая ждала своего условия (c.wk), лучше не логово
  const P=cs.map((c,i)=>['riddle','art','dialog','dig','event','danger'].includes(c.t)&&dist(i,st)>=2&&!c.rev&&c.q==null&&c.sq==null&&c.dil==null&&c.urg==null&&c.gf==null&&!['gq','jq','duo','mid','relic','clue'].some(k=>c[k])?i:-1).filter(i=>i>=0).sort((a,b)=>(cs[a].lair||0)-(cs[b].lair||0));
  if(P.length){const c=cs[P[0]];delete c.wk;delete c.lair;c.t='none';dunPut(cs,st,l,{R,any:1,show:1})}}
 log('На карте отмечен спуск в лабиринт. Говорят, внизу есть чем поживиться — и кому.')}
// экспедиции, начатые до появления лабиринтов, получают спуски на ходу; пройденный лабиринт через несколько дней сменяет новый
function dunRefresh(){if(!G||UI.mkG||G.sortie||G.spar||G.fin||G.dun)return false;let ch=0;
 for(const[l,cs,st]of dunLands()){const D=cs.filter(c=>c.t==='dun');if(!D.length)ch+=dunPut(cs,st,l,{any:1,show:1}).length;
  else if(l===(G.cur||'valley')&&G.turn===0&&G.day>1&&G.day%4===1&&D.every(c=>c.done)){const n=dunPut(cs,st,l,{any:1,show:1});if(n.length){ch++;log('Земля просела: на месте '+num(n[0])+' открылся новый спуск в лабиринт.');toast('Открылся новый спуск в лабиринт')}}}
 return ch>0}
{const base=startTurn;startTurn=function(){base();try{dunRefresh()}catch(e){console.warn('спуски:',e.message)}}}
{const base=makeGame;makeGame=function(...a){let r;UI.mkG=1;try{r=base(...a)}finally{UI.mkG=0}try{if(G&&!UI.sortie)dunPlace()}catch(e){console.warn('подземелья:',e.message)}return r}}
{const base=markerSVG;markerSVG=function(c,X,Y){return base(c,X,Y)+(c.t==='dun'&&!c.done&&c.rev?`<circle cx="${X+TT/2}" cy="${Y+TT/2+2}" r="34" fill="none" stroke="#e0a8ff" stroke-width="4" stroke-dasharray="7 6" class="wake"/>`:'')}}
{const base=exploreLabel;exploreLabel=function(c){return c.t==='dun'?'Спуститься в лабиринт':base(c)}}
{const base=peekHTML;peekHTML=function(){const h=base(),c=G&&UI.peek!=null&&G.cells[UI.peek];return h&&c&&c.t==='dun'&&c.rev&&!c.done?h.replace(PEEK_T.dun,esc(DTH[int(c.dth,0,DTH.length-1,0)].n)+', глубина '+int(c.dd,1,99,1)+'. '+PEEK_T.dun):h}}
{const base=notebookHTML;notebookHTML=function(){const L=G.sortie?[]:dunLands().flatMap(([l,cs])=>cs.map((c,i)=>c.t==='dun'&&c.rev&&!c.done?[l,c]:null).filter(Boolean));
 return base().replace('<h3 class="h3">Слухи</h3>',(L.length?'<h3 class="h3">Спуски в лабиринты</h3>'+L.map(([l,c])=>`<div class="rum"><b>Место ${int(c.n,1,99,1)}${l!==(G.cur||'valley')?' · '+esc(mapName(l)):''}</b><p class="small">${esc(DTH[int(c.dth,0,DTH.length-1,0)].n)}, глубина ${int(c.dd,1,99,1)}.</p></div>`).join(''):'')+'<h3 class="h3">Слухи</h3>')}}
function dunRun(list,d){if(!list.length)return;UI.sortie=1;try{makeGame(list,null,'short')}finally{UI.sortie=0}G.sortie=1;G.run=1;G.tev=null;G.enc=null;G.ph={s:'act',noX:0};G.dun=dunNew({d,run:1});UI.sheet=null;UI.scr='game'}
const dunDep=()=>Math.max(1,Math.min(dunBest()+1,UI.dep||LS.get('tk.dep',1)));

/* ---------- чистка чужих данных ---------- */
function cleanDun(D){if(!D||typeof D!=='object'||!G0ok(D))return null;const s=(x,n)=>String(x==null?'':x).slice(0,n),chips=a=>(Array.isArray(a)?a:[]).slice(0,16).map(c=>({t:s(c&&c.t,90),c:['g','b','s'].includes(c&&c.c)?c.c:''}));
 const w=int(D.w,3,6,4),h=int(D.h,3,6,4),n=w*h,rs=Array.isArray(D.r)?D.r:[];if(rs.length!==n)return null;
 const O={s:int(D.s,0,2**31,0),d:int(D.d,1,99,1),th:int(D.th,0,DTH.length-1,0),g:DGOAL[D.g]?D.g:'boss',md:(Array.isArray(D.md)?D.md:[]).slice(0,3).map(m=>int(m,0,DMOD.length-1,0)),nf:int(D.nf,1,3,1),fl:int(D.fl,0,2,0),st:['gate','go','win','lose','out'].includes(D.st)?D.st:'go',got:int(D.got,0,9,0),key:int(D.key,0,9,0),
  bo:{f:int(D.bo&&D.bo.f,0,9,0),b:int(D.bo&&D.bo.b,0,40,0),r:int(D.bo&&D.bo.r,0,9,0)},fol:int(D.fol,-1,DNEED.length-1,-1),wet:int(D.wet,0,9,0),tir:int(D.tir,-1,3,-1),run:D.run?1:0,cell:int(D.cell,-1,W*H-1,-1),t0:int(D.t0,0,3,0),pi:[...new Set((Array.isArray(D.pi)?D.pi:[0]).map(x=>int(x,0,3,0)))].slice(0,4),
  n:int(D.n,0,999,0),li:int(D.li,0,40,0),lm:int(D.lm,1,40,10),w,h,p:int(D.p,0,n-1,0),pv:int(D.pv,0,n-1,0),st0:int(D.st0,0,n-1,0),hu:int(D.hu,-1,n-1,-1),mv:int(D.mv,0,9999,0),log:(Array.isArray(D.log)?D.log:[]).slice(0,4).map(x=>s(x,200)),x:s(D.x,400),chips:chips(D.chips),
  fg:D.fg&&typeof D.fg==='object'?{k:int(D.fg.k,0,FOES.length-1,0),el:D.fg.el?1:0,amb:D.fg.amb?1:0,hunt:D.fg.hunt?1:0,cd:D.fg.cd?1:0}:0,
  r:rs.map(r=>({t:DR[r&&r.t]?r.t:'empty',k:int(r&&r.k,0,999,0),c:int(r&&r.c,0,15,0),v:r&&r.v?1:0,s:r&&r.s?1:0,d:r&&r.d?1:0}))};
 const e=D.ev;O.ev=e&&typeof e==='object'?{ph:e.ph==='res'?'res':'pick',h:int(e.h,0,3,0),x:s(e.x,500),l:s(e.l,120),chips:chips(e.chips),ok:e.ok?1:0,roll:int(e.roll,0,6,0),n:int(e.n,0,9,0),st:(Array.isArray(e.st)?e.st:[]).filter(x=>typeof x==='string'&&IT[x]).slice(0,4),pz:dunPzClean(e.pz)}:null;return O}
const G0ok=D=>Array.isArray(D.r);
{const base=cleanG;cleanG=function(g){g=base(g);if(!g)return g;if(g.dun){g.dun=cleanDun(g.dun);if(g.dun)g.dun.pi=g.dun.pi.filter(i=>i<g.heroes.length);if(!g.dun||!g.dun.pi.length)delete g.dun}g.run=g.run?1:0;if(!g.run)delete g.run;
 const cc=cs=>(cs||[]).forEach(c=>{if(c.t==='dun'){c.dth=int(c.dth,0,DTH.length-1,0);c.dd=int(c.dd,1,99,1)}});cc(g.cells);for(const id in g.maps||{})cc(g.maps[id].cells);return g}}
