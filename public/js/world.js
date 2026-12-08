// Туманный Компас — несколько земель: Долина, Пустыня Шёпота, Туманные острова.
// Активная карта лежит в G.cells и G.start, остальные — в G.maps[id] (без копии активной).
// Между землями возят дирижабль (пустыня) и подводная лодка (острова): их чинят ингредиентами, каждый рейс изнашивает.
const MAPS={valley:{n:'Долина'},desert:{n:'Пустыня Шёпота',ter:[3,3,2,6],veh:'airship',dng:[4,5,7,6],relic:'mirage'},isles:{n:'Туманные острова',ter:[5,5,1,0,4],veh:'sub',dng:[1,2,3,7],relic:'pearl'}};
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
 const rl=pick(i=>plain(i)&&dist(i,start)>=4);if(rl!=null)Object.assign(cells[rl],{t:'art',relic:M.relic});
 const gf=pick(i=>plain(i)&&['dialog','riddle','dig','event'].includes(cells[i].t)&&dist(i,start)>=3);if(gf!=null)cells[gf].gf=kind==='desert'?1:2;
 SQ.forEach((q,n)=>{if(q.land!==kind)return;const t=pick(i=>plain(i)&&cells[i].t!=='danger'&&dist(i,start)>=2);if(t!=null)Object.assign(cells[t],{t:'event',k:cells[t].k%EVT.length,sq:n,sr:'t',wk:{c:'kwid',v:'sq'+n+'_t'}})});
 [{c:'day',v:7},{c:'seal',v:1},{c:'title',v:1}].forEach(w=>{const d=pick(i=>plain(i)&&!cells[i].wk);if(d!=null)cells[d].wk={...w}});
 if(kind==='desert')for(let j=0;j<2;j++){const d=pick(i=>cells[i].t==='dig'&&!cells[i].bat);if(d!=null)cells[d].bat=1}
 const nums=shuffle(Array.from({length:89},(_,q)=>q+11),R);cells.forEach((c,q)=>c.n=nums[q]);
 cells[start].rev=true;nbrs(start).forEach(n=>cells[n].rev=true);
 return{cells,start}}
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
 const pax=G.heroes.filter(x=>here(x)&&x.pos===cell);S.hp--;G.enc=null;
 const destCell=S.at[dest];pax.forEach(x=>{x.map=dest;x.pos=x.prev=destCell});setMap(dest);revealAround(destCell);
 log(pax.map(x=>x.name).join(', ')+' отправляются: '+mapName(dest)+'. Исправность: '+S.hp+' из '+S.max+'.');toast('Вы прибыли: '+mapName(dest));actDone()}
function cleanWorld(g,cleanCells){const ids=['valley','desert','isles'];g.cur=ids.includes(g.cur)?g.cur:'valley';
 const maps={};if(g.maps&&typeof g.maps==='object')for(const id of ids){if(id===g.cur)continue;const m=g.maps[id];if(m&&Array.isArray(m.cells)&&m.cells.length===W*H){cleanCells(m.cells);maps[id]={cells:m.cells,start:int(m.start,0,W*H-1,0)}}}
 g.maps=maps;if(g.maps[g.cur])delete g.maps[g.cur];
 const vh={};if(g.veh&&typeof g.veh==='object')for(const v of ['airship','sub']){const s=g.veh[v];if(!s)continue;const at={};for(const id of ids)if(s.at&&s.at[id]!=null)at[id]=int(s.at[id],0,W*H-1,0);vh[v]={hp:int(s.hp,0,9,0),max:int(s.max,1,9,3),at}}
 g.veh=vh;g.heroes.forEach(h=>{h.map=ids.includes(h.map)?h.map:'valley'})}
