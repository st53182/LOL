// Туманный Компас — несколько земель: Долина, Пустыня Шёпота, Туманные острова.
// Активная карта лежит в G.cells и G.start, остальные — в G.maps[id] (без копии активной).
// Между землями возят дирижабль (пустыня) и подводная лодка (острова): их чинят ингредиентами, каждый рейс изнашивает.
const MAPS={valley:{n:'Долина'},desert:{n:'Пустыня Шёпота',ter:[7,7,7,3,2,6],veh:'airship',dng:[4,5,7,6],relic:'mirage'},isles:{n:'Туманные острова',ter:[8,8,8,1,0,4],veh:'sub',dng:[1,2,3,7],relic:'pearl'}};
const VEH={airship:{n:'Дирижабль «Буревестник»',to:'desert',x:'У причальной мачты покачивается старый дирижабль. Оболочка в заплатах, мотор кашляет. Если залатать — долетит до Пустыни Шёпота за хребтом.',need:{g_resin:2,g_iron:1},gold:4},
 sub:{n:'Подводная лодка «Наутилус-2»',to:'isles',x:'У пристани под брезентом — маленькая исследовательская подлодка. Корпус цел, но мёртвые аккумуляторы. Если починить — довезёт до Туманных островов.',need:{g_iron:2,g_glass:1,g_battery:1},gold:4}};
const here=x=>(x.map||'valley')===(G&&G.cur||'valley');
const mapName=id=>(MAPS[id]||MAPS.valley).n;
function setMap(id){if(!G||!MAPS[id]||G.cur===id)return;G.maps=G.maps||{};const cur=G.cur||'valley';
 G.maps[cur]={...(G.maps[cur]||{}),cells:G.cells,start:G.start};const nx=G.maps[id];G.cells=nx.cells;G.start=nx.start;G.maps[id]={...nx,cells:null};G.cur=id;UI.peek=null}
// где лежит клетка с условием — на любой карте
function findCell(fn){const res=[];const cur=G.cur||'valley';G.cells.forEach((c,i)=>{if(fn(c))res.push({map:cur,i,c})});
 for(const id in (G.maps||{}))if(id!==cur&&G.maps[id].cells)G.maps[id].cells.forEach((c,i)=>{if(fn(c))res.push({map:id,i,c})});return res}
function genSub(seed,kind){const M=MAPS[kind],R=mulberry((seed^(kind==='desert'?0x2f6b:0x7a31))>>>0),ri=n=>Math.floor(R()*n);
 const pts=Array.from({length:7},()=>({x:R()*W,y:R()*H,t:M.ter[ri(M.ter.length)]})),cells=[];
 for(let i=0;i<W*H;i++){const[x,y]=xy(i);let b=0,bd=1e9;pts.forEach((p,k)=>{const d=(p.x-x-.5)**2+(p.y-y-.5)**2;if(d<bd){bd=d;b=k}});cells.push({tr:pts[b].t,t:null,k:0,rev:false,done:false})}
 const start=at(ri(W),H-1);Object.assign(cells[start],{t:M.veh,done:false,rev:true});
 const bag={dialog:5,riddle:4,dig:6,art:4,danger:7,event:6,camp:2,none:9},list=[];for(const k in bag)for(let j=0;j<bag[k];j++)list.push(k);
 const order=shuffle(list,R),pools={dialog:DLG,riddle:RID,dig:DIG,art:ART,event:EVT};
 cells.forEach((c,i)=>{if(c.t)return;const t=order.pop()||'none';c.t=t;if(t==='danger')c.k=M.dng[ri(M.dng.length)];else if(pools[t])c.k=ri(pools[t].length)});
 const plain=i=>['dialog','riddle','dig','art','event','danger'].includes(cells[i].t)&&cells[i].gf==null&&cells[i].sq==null&&!cells[i].relic;
 const pick=f=>{const c=cells.map((_,i)=>i).filter(f);return c.length?c[ri(c.length)]:null};
 // фактория, реликвия земли, знак Спящего, цель побочного задания, спящие места
 const tr=pick(i=>plain(i)&&dist(i,start)>=2);if(tr!=null)Object.assign(cells[tr],{t:'trade',k:9,rev:false,stock:[...shuffle(COMMON.filter(x=>IT[x].sl),R).slice(0,3),RARE[ri(RARE.length)],...(kind==='desert'?['g_battery']:[])]});
 const rl=pick(i=>plain(i)&&dist(i,start)>=4);if(rl!=null)Object.assign(cells[rl],{t:'art',k:ri(ART.length),relic:M.relic});
 const gf=pick(i=>plain(i)&&['dialog','riddle','dig','event'].includes(cells[i].t)&&dist(i,start)>=3);if(gf!=null)cells[gf].gf=kind==='desert'?1:2;
 SQ.forEach((q,n)=>{if(q.land!==kind)return;const t=pick(i=>plain(i)&&cells[i].t!=='danger'&&dist(i,start)>=2);if(t!=null)Object.assign(cells[t],{t:'event',k:cells[t].k%EVT.length,sq:n,sr:'t',wk:{c:'kwid',v:'sq'+n+'_t'}})});
 [{c:'day',v:7},{c:'seal',v:1},{c:'title',v:1}].forEach(w=>{const d=pick(i=>plain(i)&&!cells[i].wk);if(d!=null)cells[d].wk={...w}});
 if(kind==='desert')for(let j=0;j<2;j++){const d=pick(i=>cells[i].t==='dig'&&!cells[i].bat);if(d!=null)cells[d].bat=1}
 const nums=shuffle(Array.from({length:89},(_,q)=>q+11),R);cells.forEach((c,q)=>c.n=nums[q]);
 // секрет земли: спит, пока не найдены все подсказки
 const sc=pick(i=>plain(i)&&!cells[i].wk&&dist(i,start)>=4);if(sc!=null){Object.assign(cells[sc],{t:'secret',sl:kind,k:0,wk:{c:'sec',v:kind}});
  for(let j=0;j<(kind==='desert'?2:3);j++){const cl=pick(i=>plain(i)&&!cells[i].wk&&!cells[i].clue&&cells[i].t!=='danger'&&dist(i,sc)>=2);if(cl!=null)cells[cl].clue={l:kind,j}}}
 cells[start].rev=true;nbrs(start).forEach(n=>cells[n].rev=true);
 return{cells,start}}
const PASS=['ПР','ИЛ','ИВ'];
function clueText(c){const L=c.clue.l,j=c.clue.j;if(L==='desert'){const sc=G.cells.findIndex(x=>x.t==='secret');const n=String(sc>=0?G.cells[sc].n:0).padStart(2,'0');
  return'На обломке камня выбита цифра «'+n[j]+'» и знак колодца — '+(j?'вторая':'первая')+' из двух. Так древние отмечали номер места.'}
 return'Обрывок вахтенного журнала смотрителя маяка: «…пароль — '+PASS[j]+'…» Это '+(j+1)+'-я часть из трёх.'}
function secretEnc(i){const c=G.cells[i],L=c.sl;
 if(c.done)return{tag:'Тайна земли',col:TY.secret[2],title:L==='desert'?'Колодец без дна':'Затонувший маяк',text:'Тайна этой земли уже раскрыта.',opts:[{l:'Уйти',leave:1}]};
 if(L==='desert')return{tag:'Тайна земли · '+mapName(L),col:TY.secret[2],title:'Колодец без дна',text:'Среди песка — каменный зев колодца, ступени спиралью уходят вниз, к золотому свету. Цифры с камней совпали: это то самое место.',
  opts:[{l:'Спуститься по ступеням',s:'agi',sk:'climb',dc:8,secret:'desert',fd:0,win:{x:'На дне — зал, где солнце светит из-под камня. На алтаре лежит бронзовый диск, тёплый, как полдень.',r:{xp:6,item:'sundisk'}},fail:{x:'Ступень крошится, вы срываетесь и чудом цепляетесь за край. Попробуйте снова.',r:{hp:-3}}},
   {l:'Спуститься по стене',req:['climb',2],secret:'desert',win:{x:'Вы спускаетесь без единой ошибки. На дне — бронзовый диск, тёплый, как полдень.',r:{xp:6,item:'sundisk'}},fail:{x:'',r:{}}},{l:'Уйти',leave:1}]};
 return{tag:'Тайна земли · '+mapName(L),col:TY.secret[2],title:'Затонувший маяк',text:'Из моря поднимается маяк, фонарь светится зелёным. Дверь заперта, и из-за неё глухой голос спрашивает пароль смотрителя. Введите его сами.',pass:1,opts:[{l:'Уйти',leave:1}]}}
function secretWin(h,L,chips){const v=L==='desert'?'airship':'sub';G.sec.done[L]=1;if(G.veh&&G.veh[v]){G.veh[v].max+=2;G.veh[v].hp+=2;chips.push({t:VEH[v].n+': прочность +2',c:'s'})}log(h.name+' раскрывает тайну земли: '+mapName(L)+'!')}
function passAnswer(txt){const S=G.enc,e=S&&S.e,h=act(),c=S&&G.cells[S.cell];if(!e||!e.pass||e.phase!=='pick'||!normA(txt))return;
 if(ansOk(txt,['прилив'])){const chips=apply(h,{xp:6,item:'tidebell'});secretWin(h,'isles',chips);c.done=true;e.phase='res';e.res={ok:true,roll:null,s:null,x:'Дверь со скрипом открывается. Наверху, у зелёного фонаря, висит маленький бронзовый колокол — он звенит голосом моря.',chips,l:'Пароль: «'+String(txt).slice(0,20)+'»'}}
 else{apply(h,{hp:-2});e.note='Голос молчит, а волна окатывает вас ледяной водой (−2 здоровья). Пароль собирают из обрывков журнала.';checkDown(h)}
 commit();render()}
function secretsHTML(){if(!G.sec)return'';const s=G.sec;
 return`<div class="item"><div><b>Тайны земель</b><div class="small mut">Пустыня — колодец без дна: подсказок ${s.desert.filter(Boolean).length} из 2${s.done.desert?' · раскрыта':''}. Острова — затонувший маяк: обрывков пароля ${s.isles.filter(Boolean).length} из 3${s.done.isles?' · раскрыта':''}. Подсказки прячутся в событиях и встречах этих земель.</div></div></div>`}
// транспорт: ремонт и рейс
function vehAt(c){return c&&(c.t==='airship'||c.t==='sub')?c.t:null}
function vehEnc(i){const v=vehAt(G.cells[i]),V=VEH[v],S=G.veh&&G.veh[v],h=act();if(!S)return{tag:'Транспорт',title:V.n,text:V.x,opts:[{l:'Уйти',leave:1}]};
 const dest=(G.cur||'valley')==='valley'?V.to:'valley',here2=G.heroes.filter(x=>here(x)&&x.pos===i);
 const can=hasNeed(h,V.need)&&h.gold>=V.gold,full=S.hp>=S.max;
 return{tag:'Транспорт · исправность '+S.hp+' из '+S.max,col:'#9be3ff',title:V.n,
  text:((G.cur||'valley')==='valley'?V.x:'Ваш '+(v==='airship'?'дирижабль':'батискаф')+' ждёт там, где вы его оставили.')+' Каждый рейс изнашивает машину на 1. Ремонт возвращает исправность до '+S.max+': '+needText(V.need)+' и '+V.gold+' золота. В рейс отправляются все герои на этой клетке: '+here2.map(x=>x.name).join(', ')+'.',
  opts:[{l:'Починить',repair:v,wd:0,lock:full?'исправен':can?'':'нужно: '+needText(V.need)+', '+V.gold+' зол.',win:{x:'Вы латаете, паяете и проверяете каждый шов. Машина готова к рейсам.',r:{xp:2}}},
   {l:'Отправиться: '+mapName(dest),travel:v,lock:S.hp>0?'':'сначала почините'},{l:'Уйти',leave:1}]}}
function vehRepair(h,v){const V=VEH[v],S=G.veh[v];for(const[g,n]of Object.entries(V.need))for(let q=0;q<n;q++)h.inv.splice(h.inv.indexOf(g),1);h.gold-=V.gold;h.gain.gold-=V.gold;S.hp=S.max;log(h.name+' чинит: '+V.n+'.')}
function vehTravel(cell,v){const S=G.veh[v],V=VEH[v],from=G.cur||'valley',dest=from==='valley'?V.to:'valley';
 const pax=G.heroes.filter(x=>here(x)&&x.pos===cell);S.hp--;G.enc=null;G.trip={seq:((G.trip&&G.trip.seq)||0)+1,v,to:dest,t:Date.now()};
 const destCell=S.at[dest];pax.forEach(x=>{x.map=dest;x.pos=x.prev=destCell});setMap(dest);revealAround(destCell);
 log(pax.map(x=>x.name).join(', ')+' отправляются: '+mapName(dest)+'. Исправность: '+S.hp+' из '+S.max+'.');toast('Вы прибыли: '+mapName(dest));actDone()}
function cleanWorld(g,cleanCells){const ids=['valley','desert','isles'];g.cur=ids.includes(g.cur)?g.cur:'valley';
 const maps={};if(g.maps&&typeof g.maps==='object')for(const id of ids){if(id===g.cur)continue;const m=g.maps[id];if(m&&Array.isArray(m.cells)&&m.cells.length===W*H){cleanCells(m.cells);maps[id]={cells:m.cells,start:int(m.start,0,W*H-1,0)}}}
 g.maps=maps;if(g.maps[g.cur])delete g.maps[g.cur];
 const vh={};if(g.veh&&typeof g.veh==='object')for(const v of ['airship','sub']){const s=g.veh[v];if(!s)continue;const at={};for(const id of ids)if(s.at&&s.at[id]!=null)at[id]=int(s.at[id],0,W*H-1,0);vh[v]={hp:int(s.hp,0,9,0),max:int(s.max,1,9,3),at}}
 g.veh=vh;g.heroes.forEach(h=>{h.map=ids.includes(h.map)?h.map:'valley'})}

function clueNote(i){const n=G.clueNote;if(!n||n.cell!==i||!G.cells[i].clue)return'';return`<div class="gfn"><svg><use href="#i-eye"/></svg><span><b>Подсказка к тайне земли.</b> ${esc(n.t)}</span></div>`}

/* ---------- анимация рейса: сцена с плывущей картинкой, транспортом и облаками или пузырями ---------- */
function tripShow(){const T=G&&G.trip;if(!T||UI.tripSeen===T.seq)return;UI.tripSeen=T.seq;if(Date.now()-T.t>20000)return;
 const air=T.v==='airship',el=document.createElement('div');el.className='trip '+(air?'air':'sea');el.setAttribute('role','dialog');el.setAttribute('aria-label','Рейс: '+mapName(T.to));
 const fx=air?Array.from({length:7},(_,i)=>`<i class="cl" style="--y:${10+i*12}%;--d:${5+i%3*2}s;--s:${.6+i%3*.3}"></i>`).join(''):Array.from({length:16},(_,i)=>`<i class="bb" style="--x:${(i*37)%100}%;--d:${2+i%4}s;--w:${6+i%3*5}px"></i>`).join('');
 el.innerHTML=`<div class="tbg" style="background-image:url('${AP}travel-${T.v}.webp'),${air?'linear-gradient(180deg,#f6c98a 0%,#d98d5a 35%,#7aa8bf 62%,#e0b46a 100%)':'linear-gradient(180deg,#5fb3c9 0%,#1f6f8c 30%,#0c3b52 70%,#06202e 100%)'}"></div>${fx}<svg class="tveh" aria-hidden="true"><use href="#i-${T.v}"/></svg>
  <div class="ttx"><span>${air?'Дирижабль поднимается над туманом':'Подлодка уходит под воду'}</span><b>${esc(mapName(T.to))}</b><em>нажмите, чтобы пропустить</em></div>`;
 document.body.appendChild(el);const close=()=>{el.classList.add('out');setTimeout(()=>el.remove(),400)};el.addEventListener('click',close);setTimeout(close,matchMedia('(prefers-reduced-motion: reduce)').matches?1500:4600)}
