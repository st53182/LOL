// Туманный Компас — Правила: генерация карты, награды, встречи, летописец, очистка данных, ход.
/* ---------- game ---------- */
function log(t){G.log.unshift(t);G.log.length=Math.min(G.log.length,30)}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2600)}
function genMap(seed){
 const R=mulberry(seed),ri=n=>Math.floor(R()*n);
 // местность постоянная (цельная карта долины), случайны только события
 const cells=LAND.valley.ter.map(tr=>({tr,t:null,k:0,rev:false,done:false}));
 const start=LAND.valley.start,gate=LAND.valley.gate;
 Object.assign(cells[start],{t:'start',done:true,rev:true});Object.assign(cells[gate],{t:'gate',rev:true});
 const free=()=>cells.map((c,i)=>c.t?-1:i).filter(i=>i>=0);
 const quests=shuffle(QT.map((_,i)=>i),R).slice(0,3).map((tpl,n)=>{
  const fg=free().filter(i=>xy(i)[1]>=3&&dist(i,start)>=2),giver=fg[ri(fg.length)];
  Object.assign(cells[giver],{t:'qg',q:n,rev:true});
  let prev=giver;const steps=[];
  QT[tpl].st.forEach((_,si)=>{let f=free().filter(i=>dist(i,prev)>=3);if(!f.length)f=free();const c=f[ri(f.length)];Object.assign(cells[c],{t:'qs',q:n,s:si});steps.push(c);prev=c});
  return{tpl,giver,steps,step:-1,done:false}});
 const bag={dialog:7,riddle:6,dig:6,art:4,danger:8,event:6,camp:2},list=[];
 for(const k in bag)for(let j=0;j<bag[k];j++)list.push(k);
 const order=shuffle(list,R),pools={dialog:DLG,riddle:RID,dig:DIG,art:ART,danger:DNG,event:EVT},sp={},used={};
 for(const k in pools)sp[k]=shuffle(pools[k].map((_,i)=>i),R);
 // в долине — только её дикие враги: без финального Стража, сюжетных людей и боссов поручений
 sp.danger=shuffle(VDNG.slice(),R);
 free().forEach((i,n)=>{const t=order[n%order.length];cells[i].t=t;if(sp[t]){used[t]=used[t]||0;cells[i].k=sp[t][used[t]++%sp[t].length]}});
 // Обсерватория с загадкой Спящего, Радиомаяк и три знака загадки
 const normal=i=>['dialog','riddle','dig','art','event','danger','camp'].includes(cells[i].t);
 const pick=(fs)=>{for(const f of fs){const c=cells.map((_,i)=>i).filter(f);if(c.length)return c[ri(c.length)]}return null};
 const obs=pick([i=>normal(i)&&xy(i)[1]>=2&&xy(i)[1]<=5&&dist(i,start)>=3,i=>normal(i)]);Object.assign(cells[obs],{t:'obs',k:0,rev:true});
 const beacon=pick([i=>normal(i)&&xy(i)[1]<=1&&dist(i,gate)>=3,i=>normal(i)&&xy(i)[1]<=2&&dist(i,gate)>=2,i=>normal(i)]);Object.assign(cells[beacon],{t:'beacon',k:0,rev:true});
 const fr=[],gfT=['dialog','riddle','dig','art','event'];
 for(let j=0;j<1;j++){const g=pick([i=>gfT.includes(cells[i].t)&&cells[i].gf==null&&dist(i,obs)>=2&&fr.every(q=>dist(q,i)>=3),i=>gfT.includes(cells[i].t)&&cells[i].gf==null]);if(g!=null){cells[g].gf=j;fr.push(g)}}
 shuffle(Object.keys(TITLES),R).slice(0,2).forEach((k,n)=>{const t=pick([i=>normal(i)&&cells[i].gf==null&&xy(i)[1]>=1&&xy(i)[1]<=6&&dist(i,start)>=2&&dist(i,obs)>=2,i=>normal(i)&&cells[i].gf==null]);if(t!=null)Object.assign(cells[t],{t:'totem',k:n,tk:k})});
 // фактория старателей: торговля вещами и ингредиентами
 {const gearC=COMMON.filter(x=>IT[x].sl);for(let j=0;j<2;j++){const t=pick([i=>normal(i)&&cells[i].gf==null&&xy(i)[1]>=1&&xy(i)[1]<=6&&dist(i,start)>=2&&cells.every((c,q)=>c.t!=='trade'||dist(q,i)>=3),i=>normal(i)&&cells[i].gf==null]);
  if(t!=null)Object.assign(cells[t],{t:'trade',k:j,rev:true,stock:[...shuffle(gearC,R).slice(0,4),RARE[ri(RARE.length)]]})}}
 // тихие места: здесь ничего нет; спящие клетки: оживают по условию
 const plain=i=>['dialog','riddle','dig','art','event','danger'].includes(cells[i].t)&&cells[i].gf==null&&cells[i].sq==null;
 // побочные задания: заказчик выглядит как событие, цель спит до взятия задания
 SQ.forEach((q,n)=>{const g=pick([i=>plain(i)&&!cells[i].wk&&cells[i].t!=='danger'&&dist(i,start)>=2,i=>plain(i)&&!cells[i].wk]);if(g==null)return;Object.assign(cells[g],{t:'event',k:cells[g].k%EVT.length,sq:n,sr:'g'});
  if(q.land!=='valley')return;const t=pick([i=>plain(i)&&!cells[i].wk&&dist(i,g)>=3,i=>plain(i)&&!cells[i].wk]);if(t!=null)Object.assign(cells[t],{t:'event',k:cells[t].k%EVT.length,sq:n,sr:'t',wk:{c:'kwid',v:'sq'+n+'_t'}})});
 for(let j=0;j<6;j++){const e=pick([plain]);if(e!=null)Object.assign(cells[e],{t:'none',k:0})}
 const WK=[{c:'day',v:5},{c:'day',v:9},{c:'seal',v:1},{c:'sign',v:1},{c:'title',v:1},{c:'kw',v:1}];
 shuffle(WK,R).slice(0,5).forEach(w=>{const d=pick([i=>plain(i)&&!cells[i].wk]);if(d!=null)cells[d].wk={...w}});
 const nums=shuffle(Array.from({length:89},(_,q)=>q+11),R);cells.forEach((c,q)=>c.n=nums[q]);
 const sol=shuffle(GSYM.map((_,i)=>i),R).slice(0,3);
 const vc={};for(const v of ['airship','sub']){const t=pick([i=>plain(i)&&!cells[i].wk&&cells[i].t!=='danger'&&dist(i,start)>=2&&dist(i,start)<=4,i=>plain(i)&&!cells[i].wk]);if(t!=null){Object.assign(cells[t],{t:v,k:0,rev:true,done:false});vc[v]=t}}
 placeDil(cells,R,'valley');
 return{cells,start,gate,quests,vc,gr:{sol,f:[0,0,0],done:0,tries:0}};
}
function revealAround(i){G.cells[i].rev=true;nbrs(i).forEach(n=>G.cells[n].rev=true)}
function revealRandom(n){const f=shuffle(G.cells.map((c,i)=>c.rev?-1:i).filter(i=>i>=0)).slice(0,n);f.forEach(i=>G.cells[i].rev=true);return f.length}
// по сети без аккаунта у всех одни и те же базовые герои: одинаковых в экспедиции зовут по-разному (в списке героев имя прежнее)
const ALTN={'Мира':['Ада','Нора','Вета'],'Хьюго':['Оскар','Эмиль','Густав']};
function partyNames(list){const used=new Set(),n={};
 return list.map(({hero})=>{let nm=hero.name;if(used.has(nm)){nm=(ALTN[hero.name]||[]).find(x=>!used.has(x))||'';n[hero.name]=(n[hero.name]||1)+1;
  if(!nm)nm=hero.name+' '+['','','II','III','IV'][Math.min(4,n[hero.name])]}used.add(nm);return nm})}
function makeGame(list,seed0,len){
 const seed=seed0!=null?seed0:Math.floor(Math.random()*2**31),m=genMap(seed),usedC=new Set(),names=partyNames(list);
 const heroes=list.map(({hero,pid},i)=>{const h=JSON.parse(JSON.stringify(hero));normHero(h);if(pid)h.pid=pid;h.name=names[i];
  if(usedC.has(h.color))h.color=COLORS.find(c=>!usedC.has(c))||h.color;usedC.add(h.color);
  h.pos=h.prev=m.start;h.oil=OIL_START;h.hp=hpMax(h);h.ini=iniMax(h);h.sta=staMax(h);h.gain={xp:0,gold:0,items:[]};return h});
 const L=LENS[len]?len:'normal';
 G={seed,day:1,turn:0,len:L,maxDay:LENS[L].days,heroes,...m,seals:0,log:[],enc:null,fin:null,cur:'valley',plot:{act:0,pg:[],pl:{},d2:0,log:[]},rep:{comp:0,set:0,v31:0}};heroes.forEach(h=>{h.sn=snMax(h)});delete G.vc;heroes.forEach(h=>h.map='valley');
 G.maps={desert:genSub(seed,'desert'),isles:genSub(seed,'isles')};
 G.sec={desert:[0,0],isles:[0,0,0],done:{desert:0,isles:0}};
 G.veh={airship:{hp:0,max:3,at:{valley:m.vc.airship,desert:G.maps.desert.start}},sub:{hp:0,max:3,at:{valley:m.vc.sub,isles:G.maps.isles.start}}};
 G.diff=DIFFS[UI.diff]?UI.diff:'normal';G.group=1;heroes.forEach(h=>{h.oil=Math.min(OIL_MAX,Math.max(0,OIL_START+DIFFS[G.diff].oil+talB(h,'oil')))});
 placeGQ(seed);G.comp=[];campInit();agInit();bondInit();ch2Place();startUnl();
 revealAround(m.start);startTurn();
 if(heroes.some(h=>eqList(h).includes('selfmap')))revealRandom(4);
 log('Экспедиция начинается. Путей домой три: печати и Врата, Ключ Спящего из Обсерватории или Радиомаяк.');
 UI.scr='game';UI.sheet=null;UI.hideEnc=null}
// готовая история, которую никто в отряде ещё не играл: карта по её seed и тексты без запроса к нейросети
async function fetchModule(heroes){if(!NET_OK)return null;const played=[...new Set(heroes.flatMap(h=>h.played||[]))];
 try{const r=await fetch('/api/module?played='+encodeURIComponent(played.join(',')));if(!r.ok)return null;const j=await r.json();return j&&Number.isFinite(+j.seed)&&j.story?j:null}catch(e){return null}}
function uploadModule(){const s=STORY();if(!NET_OK||!G||!s||G.mod)return;const seed=G.seed;
 fetch('/api/module',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seed,story:s})}).then(r=>r.json()).then(j=>{if(j&&j.id&&G&&G.seed===seed){G.mod=j.id;commit()}}).catch(()=>{})}
async function newGame(ids){const list=ids.map(id=>({hero:roster.find(x=>x.id===id)}));const mod=await fetchModule(list.map(x=>x.hero));
 makeGame(list,mod?+mod.seed:null,UI.len);if(mod){G.mod=mod.id;setStory({...mod.story,seed:G.seed})}commit();render();
 if(mod){showIntro();if(G&&!UI.sheet)toast('Первым ходит '+act().name);return}
 const st=await startStory();if(st&&G&&G.seed===st.seed&&!online()){setStory(st);render();showIntro();runEps(st.seed,st).then(uploadModule)}
 if(G&&!UI.sheet)toast('Первым ходит '+act().name)}
async function newGameOnline(){if(!isHost()||!connected()||UI.gen)return;const mod=await fetchModule(NET.room.players.map(p=>p.hero));if(!online()||!isHost())return;
 makeGame(NET.room.players,mod?+mod.seed:null,UI.len);
 if(mod){G.mod=mod.id;commit(true);setStory({...mod.story,seed:G.seed});render();showIntro();if(!UI.sheet)toast('Экспедиция началась. Первым ходит '+act().name);return}
 const st=await startStory();if(!online()||!G||!isHost())return;
 commit(true);if(st)setStory(st);render();if(st){showIntro();runEps(st.seed,st).then(uploadModule)}
 if(!UI.sheet)toast('Экспедиция началась. Первым ходит '+act().name)}
function gainXP(h,n,out){h.xp+=n;h.gain.xp+=n;out.push({t:'+'+n+' опыта',c:'g'});while(h.xp>=h.lvl*10){h.xp-=h.lvl*10;h.lvl++;h.pts++;h.spts=(h.spts||0)+1;h.hp+=2;out.push({t:'Новый уровень: '+h.lvl+' · очко навыка',c:'s'})}}
// Одинаковых вещей у героя не бывает: повтор продаётся. Ингредиенты и расходники складываются.
const owned=(h,id)=>h.inv.includes(id)||eqList(h).includes(id);
const uniqueIt=id=>IT[id]&&!IT[id].use&&!IT[id].ing;
function addItem(h,id,out){
 if(id==='r'||id==='c'){const pool=(id==='r'?RARE:COMMON).filter(x=>!(uniqueIt(x)&&owned(h,x)));
  if(!pool.length){const g=id==='r'?6:3;h.gold+=g;h.gain.gold+=g;out&&out.push({t:'Всё такое уже есть — +'+g+' золота',c:'g'});return}id=pool[Math.floor(Math.random()*pool.length)]}
 else if(uniqueIt(id)&&owned(h,id)){const g=IT[id].r?5:2;h.gold+=g;h.gain.gold+=g;out&&out.push({t:'«'+IT[id].n+'» уже есть — продано за '+g+' зол.',c:'g'});return}
 if(IT[id].ing){h.inv.push(id);out&&out.push({t:'Ингредиент: '+IT[id].n,c:'g'});return}const sl=IT[id].sl,wear=!!(sl&&h.eq&&!h.eq[sl]);if(wear)h.eq[sl]=id;else h.inv.push(id);h.gain.items.push(id);out&&out.push({t:(IT[id].r?'Артефакт: ':'Предмет: ')+IT[id].n+(wear?' — надето':''),c:IT[id].r?'s':'g'});
 if(sl&&typeof UI!=='undefined'&&(!online()||h.pid===NET.pid))(UI.got=UI.got||[]).push({id,hid:h.id,wear})}
function apply(h,r){const out=[];if(!r)return out;
 if(r.xp)gainXP(h,r.xp,out);
 if(r.gold){const g=Math.max(-h.gold,r.gold);h.gold+=g;h.gain.gold+=g;if(g)out.push({t:(g>0?'+':'−')+Math.abs(g)+' золота',c:g>0?'g':'b'})}
 if(r.hp){const before=h.hp;h.hp=Math.max(0,Math.min(hpMax(h),h.hp+r.hp));const d=h.hp-before;if(d||r.hp<0)out.push({t:(r.hp>0?'+':'−')+Math.abs(r.hp)+' здоровья',c:r.hp>0?'g':'b'})}
 if(r.full){h.hp=hpMax(h);out.push({t:'Здоровье восстановлено',c:'g'})}
 if(r.ini&&h.ini<iniMax(h)){h.ini=iniMax(h);out.push({t:'Инициатива восстановлена',c:'g'})}
 if(r.item)addItem(h,r.item,out);
 if(r.ing){const LI=ING_MAP[G&&G.cur||'valley']||ING,rnd=()=>LI[Math.floor(Math.random()*LI.length)];const list=r.ing==='any'?[rnd()]:r.ing==='any2'?[rnd(),rnd()]:[].concat(r.ing);list.filter(x=>IT[x]&&IT[x].ing).forEach(x=>addItem(h,x,out))}
 if(r.sta){const b=h.sta||0;h.sta=staMax(h);if(h.sta>b)out.push({t:'Выносливость восстановлена',c:'g'})}
 if(r.reveal){const n=revealRandom(r.reveal);if(n)out.push({t:'Туман рассеян: '+n+' кл.',c:'g'})}
 if(r.seal){G.seals++;out.push({t:'Печать Врат '+G.seals+' из '+needS(),c:'s'});pgAdd(h,out)}
 if(r.sn)snAdd(h,r.sn,out);
 if(r.oil){const b=h.oil||0;h.oil=Math.min(OIL_MAX,b+r.oil);if(h.oil>b)out.push({t:'+'+(h.oil-b)+' керосин',c:'g'})}
 if(r.sp){h.spts=(h.spts||0)+r.sp;out.push({t:'+'+r.sp+' очко навыка',c:'s'})}
 return out}
function checkDown(h){if(h.hp>0)return;h.hp=Math.ceil(hpMax(h)/2);h.pos=h.prev=G.start;const g=Math.min(2,h.gold);h.gold-=g;h.gain.gold-=g;log(h.name+' без сил и возвращается в лагерь экспедиции.');toast(h.name+' без сил — возвращение в лагерь')}

// Навыки к вариантам и особые варианты по навыку: добавляются до текстов летописца.
function baseEnc(i){const e=rawEnc(i),c=G.cells[i];
 e.opts.forEach(o=>{if(!o.sk&&OPT_SKILL[o.l])o.sk=OPT_SKILL[o.l]});
 let key=null;if(['dialog','dig','art','event'].includes(c.t))key=c.t+'-'+c.k;else if(c.t==='qs'){const q=G.quests[c.q];if(q.step===c.s)key='q'+q.tpl+'-'+c.s}
 const sp=key&&SPECIAL[key];
 if(sp){const at=e.opts.findIndex(o=>o.leave||o.retreat);const o={l:'['+SKN[sp.req[0]]+' '+sp.req[1]+'] '+sp.l,req:sp.req,sk:sp.req[0],special:1,qstep:sp.qstep,fd:0,
   win:{x:sp.win.x,r:{...(sp.win.r||(sp.qstep?{xp:2}:{}))}},fail:{x:'',r:{}}};e.opts.splice(at<0?e.opts.length:at,0,o)}
 return e}
function rawEnc(i){
 const c=G.cells[i],leave={l:'Уйти',leave:1};
 switch(c.t){
 case 'dialog':{const d=DLG[c.k%DLG.length];return{tag:'Встреча',col:TY.dialog[2],title:d.t,text:d.x,opts:[...d.o.map(o=>({...o})),leave]}}
 case 'riddle':{const r=RID[c.k%RID.length];return{tag:'Загадка',col:TY.riddle[2],title:ASK[c.k%ASK.length],text:'«'+r.q+'» Введите ответ сами: одно слово или число. Неверный ответ ранит, после трёх ошибок камень замолкает до следующего раза.',riddle:1,tries:0,opts:[{l:'Подумать подольше',s:'mind',sk:'lore',dc:6,hint:1},{l:'Сдаться',giveup:1}]}}
 case 'dig':{const d=DIG[c.k%DIG.length];const w=x=>({x:'Вы бережно извлекаете находку.',r:{xp:2,item:Math.random()<x?'r':'c',ing:c.bat?'g_battery':'any',oil:Math.random()<.5?2:0}}),f={x:'Свод осыпается, вас присыпает землёй. Здесь больше нечего искать.',r:{hp:-2}};
  return{tag:'Раскопка',col:TY.dig[2],title:d.t,text:d.x,opts:[{l:'Копать вглубь',s:'str',dc:7,win:w(.25),fail:f},{l:'Изучить слои и знаки',s:'mind',dc:7,win:w(.25),fail:f},{l:'Разбирать по камешку — шанс на артефакт',s:'agi',dc:8,win:w(.6),fail:f},leave]}}
 case 'art':{const a=ART[c.k%ART.length];return{tag:c.relic?'Реликвия · '+mapName(G.cur):'Артефакт',col:TY.art[2],title:c.relic?IT[c.relic].n:a.t,text:c.relic?'Здесь хранится реликвия этой земли — то, что не найти больше нигде. '+a.x:a.x,opts:[...a.o.map(([l,s,dc])=>({l,s,dc,fd:0,win:{x:'Артефакт ваш!',r:{xp:3,item:c.relic||'r'}},fail:{x:'Не вышло, и это было больно. Можно попробовать снова.',r:{hp:-2}}})),leave]}}
 case 'danger':{const z=DNG[c.k];return{tag:'Опасность',col:TY.danger[2],title:z.t,text:z.x,opts:[...z.o.map(([l,s,dc])=>({l,s,dc,fd:0,push:1,win:{x:'Путь свободен.',r:{xp:z.xp,gold:z.g}},fail:{x:'Вас отбрасывает назад. Попробуйте снова или ищите обход.',r:{hp:-z.d}}})),{l:'Отступить',retreat:1}]}}
 case 'event':{const e=EVT[c.k%EVT.length];return{tag:'Событие',col:TY.event[2],title:e.t,text:e.x,opts:[...e.o.map(o=>({...o})),{l:'Пройти мимо',leave:1}]}}
 case 'camp':case 'start':return{tag:'Привал',col:TY.camp[2],title:c.t==='start'?'Базовый лагерь':'Заброшенная метеостанция',text:c.t==='start'?'Палатки, радиостанция и гидроплан у причала. Здесь можно выспаться, прийти в себя и пополнить запасы, а в карточке героя — пересобрать колоду.':'Деревянный домик метеостанции: печка, нары и ящик с припасами, которые экспедиции оставляют друг другу. За столом у печки можно пересобрать колоду — в карточке героя.',opts:[{l:'Отдохнуть у огня',wd:0,win:{x:'Вы спите без снов и просыпаетесь отдохнувшим. Туман за стенками палатки кажется дальше, чем вчера.',r:{hp:4,ini:1,sta:1,sn:2}}},{l:'Купить аптечку — 3 золота',cost:3,wd:0,win:{x:'Аптечка ложится в рюкзак.',r:{item:'potion'}}},{l:'Заправить фонарь — 1 золото',cost:1,wd:0,win:{x:'Вы заливаете керосин в фонарь и прячете запасную флягу в рюкзак.',r:{oil:4}}},{l:'Идти дальше',leave:1}]};
 case 'gate':{const need=needS(),key=hasKey(act()),ready=G.seals>=need||(key&&G.seals>=1);
  if(!ready)return{tag:'Врата',col:TY.gate[2],title:'Врата Спящего Колосса',text:'Огромная арка в скале. Для этой экспедиции нужно печатей: '+need+', сейчас у отряда '+G.seals+'. '+(key?'Ключ Спящего на вашей шее теплеет: с ним хватит и одной печати.':'Печати дают задания (клетки со щитом). Говорят, Ключ Спящего из Обсерватории открывает Врата и с одной печатью.')+' Есть и другой путь домой — Радиомаяк.',opts:[{l:'Вернуться к поискам',leave:1}]};
  const o=[{l:key&&G.seals<need?'Вложить печать и Ключ, разбудить Колосса':'Вложить печати и разбудить Колосса',boss:1}];
  if(key)o.push({l:'Пропеть Песнь Ключа и пройти без боя',s:'mind',sk:'lore',dc:8,final:1,bossfail:1,win:{x:'Ключ поёт сам, вы лишь вторите ему. Страж опускает каменную голову, Колосс открывает глаза, и туман уходит в землю. Дорога домой ясна.',r:{}},fail:{x:'Голос срывается на середине песни. Камень Стража трескается — он просыпается!',r:{hp:-2}}});
  o.push({l:'Подготовиться ещё',leave:1});
  return{tag:'Финал',col:TY.gate[2],title:'Врата Спящего Колосса',text:(G.seals>=need?'Печати в ваших руках начинают светиться.':'Ключ Спящего и печать светятся в унисон.')+' Камень Врат дышит. У арки дремлет Страж — каменный великан, которого не хочется будить.'+(key?' Ключ шепчет: Страж помнит древнюю песню.':''),opts:o}}
 case 'obs':return obsEnc();
 case 'totem':return totemEnc(i);
 case 'none':return quietEnc(i,0);
 case 'airship':case 'sub':case 'lift':return vehEnc(i);
 case 'secret':return secretEnc(i);
 case 'trade':return{tag:'Фактория',col:TY.trade[2],title:'Фактория старателей',text:'Бревенчатые склады, причал для лодок и лавка, где пахнет керосином и кофе. Старатели скупают находки и продают снаряжение. Ассортимент у каждой фактории свой.',opts:[{l:'Торговать',shop:1},{l:'Купить керосин — 1 золото',cost:1,wd:0,win:{x:'Старатель отливает вам керосин из бочки и не берёт сдачи.',r:{oil:4}}},{l:'Уйти',leave:1}]};
 case 'beacon':return beaconEnc(i);
 case 'qg':{const q=G.quests[c.q],T=QX(c.q);
  if(q.step<0)return{tag:'Задание',col:T.c,title:T.g.t,text:T.g.x,opts:[{l:'Взяться за дело',accept:1,wd:0,win:{x:'Нужное место отмечено на карте буквой '+QL[c.q]+'.',r:{xp:1}}},{l:'Не сейчас',leave:1}]};
  if(q.step<q.steps.length)return{tag:'Задание · '+T.n,col:T.c,title:T.g.t,text:'«Ну что? Я жду вестей». Цель: '+T.st[q.step].t+' (буква '+QL[c.q]+').',opts:[{l:'Идти дальше',leave:1}]};
  return{tag:'Задание · '+T.n,col:T.c,title:T.g.t,text:'Вы возвращаетесь с находкой.',opts:[{l:'Рассказать, что нашли',complete:1,win:{x:T.back,r:{...T.r,seal:1}}}]}}
 case 'qs':{const q=G.quests[c.q],T=QX(c.q);
  if(q.step===c.s){const S=T.st[c.s];return{tag:'Задание · '+T.n,col:T.c,title:S.t,text:S.x,opts:[...S.o.map(([l,s,dc])=>({l,s,dc,fd:0,qstep:1,win:{x:S.w,r:{xp:2}},fail:{x:S.f,r:S.fr}})),leave]}}
  return{tag:q.step<0?'Тайна':'Задание · '+T.n,col:T.c,title:q.step<0?'Странное место':T.st[c.s].t,text:q.step<0?'Здесь явно что-то важное, но непонятно, что искать. Кто-то в этих краях знает об этом месте больше.':'Сначала нужно разобраться с другим местом этого задания: '+T.st[q.step].t+'.',opts:[{l:'Идти дальше',leave:1}]}}}
}
/* ---------- летописец ---------- */
const STORY=()=>{const s=online()?NET.room&&NET.room.story:G&&G.story;return s&&G&&s.seed===G.seed?s:null};
const inValley=()=>(G&&G.cur||'valley')==='valley';
function encFor(i,raw){const e=baseEnc(i);if(raw)return e;const s=STORY(),sc=inValley()&&s&&s.cells&&s.cells[i],se=epStory(i);if(se&&se.t)e.title=se.t;
 if(sc&&['dialog','dig','art','danger','event'].includes(G.cells[i].t)){if(sc.title)e.title=sc.title;if(sc.text)e.text=sc.text;
  let k=0;e.opts.forEach(o=>{if(o.leave||o.retreat||o.hint||o.special)return;const so=sc.options&&sc.options[k++];if(!so)return;if(so.label)o.l=so.label;if(so.win)o.win={...o.win,x:so.win};if(so.fail&&o.fail)o.fail={...o.fail,x:so.fail}})}
 return e}
function QX(n){const q=G.quests[n],T=QT[q.tpl],s=STORY(),g=s&&s.quests&&s.quests.find(x=>x.n===n);if(!g)return T;
 return{...T,n:g.name||T.n,g:{t:g.giver||T.g.t,x:g.hook||T.g.x},back:g.resolution||T.back,
  st:T.st.map((S,k)=>{const z=g.steps&&g.steps[k];if(!z)return S;return{...S,t:z.place||S.t,x:z.scene||S.x,w:z.win||S.w,f:z.fail||S.f,o:S.o.map((o,j)=>[(z.options&&z.options[j])||o[0],o[1],o[2]])}})}}
let REG={seed:null,list:[]};
function regionsOf(){if(REG.seed===G.seed)return REG.list;const seen=new Array(W*H).fill(-1),all=[];
 for(let i=0;i<W*H;i++){if(seen[i]>=0)continue;const tr=G.cells[i].tr,st=[i],cells=[];seen[i]=all.length;
  while(st.length){const c=st.pop();cells.push(c);const[x,y]=xy(c);[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)return;const n=at(nx,ny);if(seen[n]<0&&G.cells[n].tr===tr){seen[n]=all.length;st.push(n)}})}
  all.push({id:all.length,tr,cells})}
 REG={seed:G.seed,list:all.filter(r=>r.cells.length>=3).slice(0,10)};return REG.list}
function fx(r,push){const p=[];if(!r)return'ничего';
 if(r.item)p.push(r.item==='r'?'редкий артефакт':r.item==='c'?'полезная вещь':'предмет «'+IT[r.item].n+'»');
 if(r.xp)p.push('опыт');if(r.gold>0)p.push('золото');if(r.gold<0)p.push('потеря золота');
 if(r.hp>0)p.push('лечение');if(r.hp<0)p.push('рана');if(r.full)p.push('полное исцеление');if(r.reveal)p.push('открывает местность на карте');
 if(push)p.push('героя отбрасывает назад');return p.join(', ')||'ничего'}
// отряд без имён: истории переиспользуются другими отрядами
const party=()=>G.heroes.map(h=>({calling:ARCH[h.arch].n,level:h.lvl}));
function skMain(){return{party:party(),
 regions:regionsOf().map(r=>({id:r.id,terrain:TER[r.tr].n,size:r.cells.length})),
 quests:G.quests.map((q,n)=>{const T=QT[q.tpl];return{n,template:T.n,giver:T.g.t,hook:T.g.x,returnToGiver:!T.noBack,
  steps:T.st.map(S=>({place:S.t,scene:S.x,options:S.o.map(([l,s])=>({label:l,stat:SN[s]})),win:S.w,fail:S.f})),resolution:T.back}})}}
function skCells(main){const cells=[];
 G.cells.forEach((c,i)=>{if(!['dialog','dig','art','danger','event'].includes(c.t)||EP[c.t+'-'+c.k]||c.dil!=null)return;const e=encFor(i,true);
  cells.push({i,type:TY[c.t][0],terrain:TER[c.tr].n,title:e.title,text:e.text,
   options:e.opts.filter(o=>!o.leave&&!o.retreat&&!o.hint&&!o.special).map(o=>({label:o.l,stat:o.s?SN[o.s]:'без проверки',effectWin:fx(o.win.r),effectFail:o.s?fx(o.fail.r,o.push):'—'}))})});
 return{expedition:main?{title:main.title,intro:main.intro}:null,party:party(),cells}}
async function storyReq(part,sk,signal){const r=await fetch('/api/story',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({part,sk}),signal});
 const j=await r.json().catch(()=>null);if(!r.ok||!j)throw new Error((j&&j.error)||'Летописец не ответил');return j}
const sstr=(v,m)=>typeof v==='string'?v.slice(0,m):'';
function cleanStory(s){if(!s||typeof s!=='object')return null;const o={seed:+s.seed,title:sstr(s.title,80),intro:sstr(s.intro,1200),twist:sstr(s.twist,700),regions:[],quests:[],cells:{}};
 (Array.isArray(s.regions)?s.regions:[]).slice(0,12).forEach(r=>{if(r&&Number.isInteger(r.id))o.regions.push({id:r.id,name:sstr(r.name,60)})});
 (Array.isArray(s.quests)?s.quests:[]).slice(0,3).forEach(q=>{if(!q||!Number.isInteger(q.n))return;o.quests.push({n:q.n,name:sstr(q.name,60),giver:sstr(q.giver,80),hook:sstr(q.hook,1200),resolution:sstr(q.resolution,800),
  steps:(Array.isArray(q.steps)?q.steps:[]).slice(0,3).map(z=>({place:sstr(z&&z.place,70),scene:sstr(z&&z.scene,800),win:sstr(z&&z.win,500),fail:sstr(z&&z.fail,300),options:(z&&Array.isArray(z.options)?z.options:[]).slice(0,4).map(x=>sstr(x,60))}))})});
 const cs=s.cells&&typeof s.cells==='object'?s.cells:{};Object.keys(cs).slice(0,W*H).forEach(k=>{const c=cs[k],i=+k;if(!c||!Number.isInteger(i)||i<0||i>=W*H)return;
  o.cells[i]={title:sstr(c.title,70),text:sstr(c.text,800),options:(Array.isArray(c.options)?c.options:[]).slice(0,4).map(x=>({label:sstr(x&&x.label,60),win:sstr(x&&x.win,500),fail:sstr(x&&x.fail,300)}))}});
 const es=s.eps&&typeof s.eps==='object'?s.eps:{};o.eps={};Object.keys(es).slice(0,W*H).forEach(k=>{const c=es[k],i=+k;if(!c||!Number.isInteger(i)||i<0||i>=W*H)return;
  const n={},op={};if(c.n&&typeof c.n==='object')Object.keys(c.n).slice(0,20).forEach(id=>{if(/^[a-z0-9]{1,8}$/.test(id))n[id]=sstr(c.n[id],600)});
  if(c.o&&typeof c.o==='object')Object.keys(c.o).slice(0,40).forEach(key=>{if(/^[a-z0-9]{1,8}\.\d{1,2}$/.test(key))op[key]=sstr(c.o[key],70)});
  o.eps[i]={t:sstr(c.t,70),n,o:op}});
 o.lands={};const ls=s.lands&&typeof s.lands==='object'?s.lands:{};for(const L of ['desert','isles']){const src=ls[L]&&ls[L].eps;if(!src||typeof src!=='object')continue;const eps={};
  Object.keys(src).slice(0,W*H).forEach(k=>{const c=src[k],i=+k;if(!c||!Number.isInteger(i)||i<0||i>=W*H)return;const n={},op={};
   if(c.n&&typeof c.n==='object')Object.keys(c.n).slice(0,20).forEach(id=>{if(/^[a-z0-9]{1,8}$/.test(id))n[id]=sstr(c.n[id],600)});
   if(c.o&&typeof c.o==='object')Object.keys(c.o).slice(0,40).forEach(key=>{if(/^[a-z0-9]{1,8}\.\d{1,2}$/.test(key))op[key]=sstr(c.o[key],70)});eps[i]={t:sstr(c.t,70),n,o:op}});
  o.lands[L]={eps}}
 return Number.isFinite(o.seed)?o:null}
function setStory(s){s=cleanStory(s);if(!s)return;if(online()){if(NET.room){NET.room.story=s;saveSnap();wsSend({t:'story',story:s})}}else if(G&&G.seed===s.seed){G.story=s;commit()}}
async function runMain(){const ctl=new AbortController(),t0=Date.now();UI.gen={ctl,t0};UI.sheet={kind:'gen'};render();
 const tick=setInterval(()=>{const el=$('#gent');if(el)el.textContent=Math.round((Date.now()-t0)/1000)+' с'},1000);
 const to=setTimeout(()=>ctl.abort(),100000);let main=null;
 try{main=await storyReq('main',skMain(),ctl.signal)}catch(e){console.warn('летописец:',e)}
 clearTimeout(to);clearInterval(tick);UI.gen=null;if(UI.sheet&&UI.sheet.kind==='gen')UI.sheet=null;return main}
function runCells(seed,main){storyReq('cells',skCells(main)).then(r=>{const s=STORY();if(!G||G.seed!==seed||!s)return;const cells={};(r.cells||[]).forEach(c=>{cells[c.i]=c});setStory({...s,cells});if(UI.scr==='game')render()}).catch(e=>console.warn('летописец, встречи:',e))}
function showIntro(){const s=STORY();if(!s||!s.intro)return;if(LS.get('tk.intro',null)===s.seed)return;LS.set('tk.intro',s.seed);if(!UI.sheet){UI.sheet={kind:'intro'};render()}}
async function startStory(){if(!NET.storyOn||!G)return;const seed=G.seed,main=await runMain();if(!G||G.seed!==seed)return null;if(!main){render();return null}
 return{...main,seed,cells:{}}}
/* ---------- данные от других игроков: только чистые значения ---------- */
const col=c=>/^#[0-9a-fA-F]{6}$/.test(c)?c:'#9db0ac';
const int=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):d};
// колода героя: найденные карты (до 10), убранные из основы (до 4), улучшенные
// v: 2 — колода уже считается по новому списку. Раньше редактор не показывал третьи удар и защиту и вторые карты призвания:
// если игрок убрал в запас всё, что видел, убираем и их
function dkFix(d,arch){if(!d||d.v===2||!ARCH[arch])return d;const cl=(ARCH_CARDS[arch]||[]).slice(0,2),n=(a,x)=>a.filter(y=>y===x).length;for(const x of ['strike','guard',...cl]){const own=(cl.includes(x)?1:2)+n(d.a,x);if(n(d.r,x)>=own)d.r.push(x)}d.v=2;return d}
function cleanDk(d){if(!d||typeof d!=='object')return null;const ids=(a,n)=>(Array.isArray(a)?a:[]).filter(x=>typeof x==='string'&&CARDS[x]).slice(0,n);
 const o={a:ids(d.a,2000),r:ids(d.r,2000),u:ids(d.u,2000).filter(x=>CARDS[x+'_up'])};if(d.v===2)o.v=2;if(Array.isArray(d.s)&&d.s.length){o.s=d.s.filter(x=>x&&typeof x==='object').slice(0,8).map(x=>({n:String(x.n||'Колода').replace(/[<>&"'`\\]/g,'').slice(0,22)||'Колода',y:['combo','even','heavy'].includes(x.y)?x.y:'even',d:ids(x.d,120)}));o.i=int(d.i,0,o.s.length-1,0)}return o.a.length||o.r.length||o.u.length||o.s?o:null}
function cleanHero(h){if(!h||typeof h!=='object')return null;
 h.id=String(h.id||'');h.name=String(h.name||'?').slice(0,18);h.color=col(h.color);if(!ARCH[h.arch])h.arch='blade';
 const s=h.stats&&typeof h.stats==='object'?h.stats:{};h.stats={};ST.forEach(k=>h.stats[k]=int(s[k],0,30,1));
 h.lvl=int(h.lvl,1,99,1);h.xp=int(h.xp,0,99999,0);h.pts=int(h.pts,0,99,0);h.gold=int(h.gold,0,99999,0);h.runs=int(h.runs,0,99999,0);h.wins=int(h.wins,0,99999,0);
 h.inv=Array.isArray(h.inv)?h.inv.filter(i=>typeof i==='string'&&IT[i]).slice(0,120):[];
 if(h.eq&&typeof h.eq==='object'){const e=h.eq;h.eq={};SLOTS.forEach(([k])=>{const id=e[k];h.eq[k]=typeof id==='string'&&IT[id]&&IT[id].sl===k?id:null})}else delete h.eq;normHero(h);
 if('ini' in h)h.ini=int(h.ini,0,9,0);
 h.kw=Array.isArray(h.kw)?[...new Set(h.kw)].filter(k=>KW[k]):[];
 if(h.title&&!TITLES[h.title])delete h.title;h.played=Array.isArray(h.played)?h.played.filter(x=>typeof x==='string'&&/^[a-f0-9]{12}$/.test(x)).slice(-100):[];if('sta' in h)h.sta=int(h.sta,0,20,0);
 h.dk=dkFix(cleanDk(h.dk),h.arch);if(!h.dk)delete h.dk;delete h.pt;h.ph=typeof h.ph==='string'&&/^[a-f0-9]{16,64}$/.test(h.ph)?h.ph:null;h.look=cleanLook(h.look);
 h.scars=int(h.scars,0,3,0);if(typeof cleanTal==='function'){h.tal=cleanTal(h);if(h.bd)h.bd=cleanBd(h.bd)}if(h.cmp)h.cmp=cleanCmp(h.cmp);if(h.chron)h.chron=cleanChron(h.chron);h.scx=h.scx?1:0;h.pl=int(h.pl,0,3,0);h.watch=h.watch?1:0;if('sn' in h)h.sn=int(h.sn,0,20,0);if('oil' in h)h.oil=int(h.oil,0,OIL_MAX,0);
 if(!['combo','even','heavy'].includes(h.b2s))delete h.b2s;if('hp' in h)h.hp=int(h.hp,0,999,1);if('pos' in h){h.pos=int(h.pos,0,W*H-1,0);h.prev=int(h.prev,0,W*H-1,h.pos)}
 if(h.gain){const g=h.gain;h.gain={xp:int(g.xp,-99999,99999,0),gold:int(g.gold,-99999,99999,0),items:Array.isArray(g.items)?g.items.filter(i=>IT[i]):[]}}
 return h}
function cleanG(g){if(!g||typeof g!=='object'||!Array.isArray(g.cells)||g.cells.length!==W*H)return null;if(typeof midBuild==='function'){g.mid=midBuild(g.mid);if(!g.mid)delete g.mid}
 g.heroes=(Array.isArray(g.heroes)?g.heroes:[]).map(cleanHero).filter(Boolean);if(!g.heroes.length)return null;
 g.cells.forEach(c=>{if(!TY[c.t])c.t='event';c.tr=int(c.tr,0,TER.length-1,0);c.k=int(c.k,0,199,0)});
 g.turn=int(g.turn,0,g.heroes.length-1,0);g.day=int(g.day,1,999,1);g.seals=int(g.seals,0,9,0);if(!LENS[g.len])g.len='long';g.maxDay=LENS[g.len].days;
 g.start=int(g.start,0,W*H-1,0);g.log=Array.isArray(g.log)?g.log.slice(0,30).map(String):[];
 g.kw=Array.isArray(g.kw)?g.kw.filter(k=>KW[k]):[];
 if(g.enc&&g.enc.e&&g.enc.e.ep){g.enc.e=cleanEp(g.enc.e);if(!g.enc.e)g.enc=null}
 else if(g.enc&&!(g.enc.e&&Array.isArray(g.enc.e.opts)))g.enc=null;if(g.enc){g.enc.e.col=col(g.enc.e.col);g.enc.cell=int(g.enc.cell,0,W*H-1,0)}
 const cleanCells=cs=>{cs.forEach(c=>{if(!TY[c.t])c.t='event';c.tr=int(c.tr,0,TER.length-1,0);c.k=int(c.k,0,199,0);if(c.relic&&!IT[c.relic])delete c.relic;c.bat=c.bat?1:0;if(c.clue){c.clue=['desert','isles'].includes(c.clue.l)?{l:c.clue.l,j:int(c.clue.j,0,2,0)}:undefined;if(!c.clue)delete c.clue}if(c.t==='secret'&&!['desert','isles'].includes(c.sl))c.t='none';if(c.gq){const q=c.gq;c.gq=GQT[q.a]&&(q.r==='g'||q.r==='t'||(q.r==='m'&&GQT[q.a].m))&&MAPS[q.l]?{n:int(q.n,0,GQN-1,0),a:int(q.a,0,GQT.length-1,0),r:q.r,l:q.l}:undefined;if(!c.gq)delete c.gq}});cs.forEach((c,q)=>{c.n=int(c.n,1,99,q+1);if(c.wk){const w=c.wk;c.wk=!WKN[w.c]?undefined:w.c==='kwid'?(KW[w.v]?{c:'kwid',v:w.v}:undefined):{c:w.c,v:int(w.v,0,99,1)};if(!c.wk)delete c.wk}if(c.sq!=null&&SQ[c.sq]&&(c.sr==='g'||c.sr==='t'))c.sq=int(c.sq,0,SQ.length-1,0);else{delete c.sq;delete c.sr}c.woke=!!c.woke;c.seen=!!c.seen;if(c.gf!=null)c.gf=int(c.gf,0,2,0);else delete c.gf;if(c.t==='totem'&&!TITLES[c.tk])c.t='event';if(c.t!=='totem')delete c.tk;if(c.t==='trade')c.stock=(Array.isArray(c.stock)?c.stock:[]).filter(x=>IT[x]).slice(0,8);else delete c.stock})};cleanCells(g.cells);cleanWorld(g,cleanCells);
 // местность у каждой земли постоянная (цельная карта); старые экспедиции получают её при загрузке
 g.cells.forEach((c,i)=>{c.tr=LAND[g.cur||'valley'].ter[i]});for(const id in g.maps)if(g.maps[id].cells)g.maps[id].cells.forEach((c,i)=>{c.tr=LAND[id].ter[i]});
 if(g.sec&&typeof g.sec==='object'){const z=g.sec;g.sec={desert:[0,1].map(j=>Array.isArray(z.desert)&&z.desert[j]?1:0),isles:[0,1,2].map(j=>Array.isArray(z.isles)&&z.isles[j]?1:0),done:{desert:z.done&&z.done.desert?1:0,isles:z.done&&z.done.isles?1:0}}}else g.sec=null;delete g.clueNote;g.gq=(Array.isArray(g.gq)?g.gq:[]).slice(0,GQN).filter(q=>q&&q.g&&q.t&&MAPS[q.g.l]&&MAPS[q.t.l]).map(q=>({n:int(q.n,0,GQN-1,0),a:int(q.a,0,GQT.length-1,0),g:{l:q.g.l,i:int(q.g.i,0,W*H-1,0)},t:{l:q.t.l,i:int(q.t.i,0,W*H-1,0)},...(q.m&&MAPS[q.m.l]?{m:{l:q.m.l,i:int(q.m.i,0,W*H-1,0)}}:{})}));g.mod=typeof g.mod==='string'&&/^[a-f0-9]{12}$/.test(g.mod)?g.mod:null;if(g.trip&&typeof g.trip==='object'&&VEH[g.trip.v]&&MAPS[g.trip.to])g.trip={seq:int(g.trip.seq,0,1e6,0),v:g.trip.v,to:g.trip.to,t:int(g.trip.t,0,9e15,0)};else delete g.trip;
 if(g.gr&&typeof g.gr==='object'){const r=g.gr,s=Array.isArray(r.sol)?r.sol:[];g.gr={sol:[0,1,2].map(j=>int(s[j],0,GSYM.length-1,j)),f:[0,1,2].map(j=>Array.isArray(r.f)&&r.f[j]?1:0),done:r.done?1:0,tries:int(r.tries,0,99,0)}}else g.gr=null;
 if(!['win','escape','lose','quit','lull','watch'].includes(g.over))delete g.over;
 g.plot=cleanPlot(g.plot)||{act:0,pg:[],pl:{},d2:0,log:[]};g.rep=cleanRep(g.rep);delete g.vote;g.night=cleanNight(g.night);delete g.tut;g.camp=g.camp?{...cleanCmp(g.camp),fogN:g.camp.fogN===5?5:undefined,hard:g.camp.hard?1:undefined}:null;g.comp=(Array.isArray(g.comp)?g.comp:[]).filter(k=>COMP[k]).slice(0,2);g.gone=(Array.isArray(g.gone)?g.gone:[]).filter(k=>COMP[k]);if(g.ag&&typeof g.ag==='object'){const a={};for(const h of g.heroes)if(g.ag[h.id]!=null)a[h.id]=int(g.ag[h.id],0,AG.length-1,0);g.ag=a}else g.ag={};if(typeof g.watch!=='string')delete g.watch;
 cleanParty(g);const dilc=cs=>cs.forEach(c=>{if(c.dil!=null){c.dil=int(c.dil,0,12,0);if(!EP['dil-'+c.dil])delete c.dil}});dilc(g.cells);for(const id in g.maps||{})if(g.maps[id].cells)dilc(g.maps[id].cells);
 g.fight=cleanFight(g.fight);g.tev=cleanTev(g.tev,g.heroes.length);g.ph={s:g.ph&&PH.includes(g.ph.s)?g.ph.s:'move',noX:g.ph&&g.ph.noX?1:0};if(g.tev)g.ph.s='event';else if(g.ph.s==='event')g.ph.s='move';g.lastTev=int(g.lastTev,-1,999,-1);g.tq=(Array.isArray(g.tq)?g.tq:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<TEV.length).slice(-20);g.cells.forEach(c=>{delete c.ehp;if(c.ez){const v=Array.isArray(c.ez.v)?c.ez.v.slice(0,4).map(x=>int(x,0,99,0)):[];c.ez=v.length?{k:int(c.ez.k,0,FOES.length-1,0),v:v.map(x=>c.ez.b?Math.max(1,x):x),p:c.ez.p===2?2:1,...(c.ez.b?{b:1}:{}),...(c.ez.e?{e:1}:{})}:undefined;if(!c.ez)delete c.ez}});
 if(g.fin){g.fin.heroes=(Array.isArray(g.fin.heroes)?g.fin.heroes:[]).map(cleanHero).filter(Boolean);g.fin.day=int(g.fin.day,1,999,1);g.fin.seals=int(g.fin.seals,0,9,0)}
 return g}
function cleanRoom(r){if(!r||typeof r!=='object')return null;r.code=String(r.code||'').replace(/\D/g,'').slice(0,4);r.v=int(r.v,0,1e9,0);
 r.players=(Array.isArray(r.players)?r.players:[]).filter(p=>p&&typeof p.pid==='string').map(p=>({pid:p.pid,hero:cleanHero(p.hero)})).filter(p=>p.hero);
 r.G=cleanG(r.G);r.story=cleanStory(r.story);return r}

/* ---------- ход ---------- */
function encKey(){return G&&G.enc?[G.day,G.turn,G.enc.cell,G.enc.e.ep?G.enc.e.node:G.enc.e.phase,G.enc.e.opts?G.enc.e.opts.length:0].join('.'):''}
function enter(i){const c=G.cells[i];
 if(c.clue&&G.sec&&G.sec[c.clue.l]&&!G.sec[c.clue.l][c.clue.j]){G.sec[c.clue.l][c.clue.j]=1;const t=clueText(c);log(act().name+': '+t);toast('Подсказка к тайне земли найдена');G.clueNote={cell:i,t}}
 if(c.wk&&!awake(c)){G.enc={cell:i,e:{...quietEnc(i,1),phase:'pick'}};commit();render();return}
 if(c.gf!=null&&G.gr&&!G.gr.f[c.gf]){G.gr.f[c.gf]=1;const t='знак Спящего: '+(c.gf+1)+'-й — «'+GSYM[G.gr.sol[c.gf]]+'»';log(act().name+' находит '+t+'.');toast('Найден '+t)}
 if(c.t==='gate'&&gateReady()&&plotOf().act<3){plotStart('act-3');commit();render();return}
 const ek=!c.done&&epKey(c);if(ek){epStart(i,ek);return}
 if(c.t==='danger'&&!c.done){startFight(i);return}
 if(c.t==='camp'||c.t==='start'||c.t==='gate'||!c.done){G.enc={cell:i,e:{...encFor(i),phase:'pick'}};commit();render();return}
 log(act().name+': здесь уже всё исследовано.');actDone()}
function moveTo(i){const h=act(),ph=phase();UI.peek=null;
 // ход на две клетки: идём через соседнюю, обходя видимые опасности; скрытая опасность на пути — засада
 if(dist(h.pos,i)===2){const mids=nbrs(h.pos).filter(m=>nbrs(m).includes(i)),safe=mids.filter(m=>shownT(G.cells[m])!=='danger');const mid=(safe.length?safe:mids)[0];
  if(mid!=null){h.prev=h.pos;h.pos=mid;revealAround(mid);if(hazEnter(h,mid))return;const mc=G.cells[mid];if(mc.t==='danger'&&!mc.done&&!(mc.wk&&!awake(mc))){G.ph.s='act';log(h.name+' попадает в засаду по дороге: '+encFor(mid).title+'.');enter(mid);return}}}
 const c=G.cells[i];h.prev=h.pos;h.pos=i;revealAround(i);if(hazEnter(h,i))return;
 if(c.t==='danger'&&!c.done&&!(c.wk&&!awake(c))){G.ph.s='act';log(h.name+' попадает в засаду: '+encFor(i).title+'.');enter(i);return}
 if(ph==='extra'){log(h.name+' делает ещё шаг.');actDone();return}
 G.ph.s='act';commit();render()}
function choose(k){
 const S=G.enc,e=S.e,o=e.opts[k],h=act(),c=G.cells[S.cell];
 if(!o||e.phase!=='pick'||(o.cost&&h.gold<o.cost))return;
 if(o.leave){G.enc=null;G.ph.s='act';commit();render();return}
 if(o.shop){UI.sheet={kind:'shop',cell:S.cell};render();return}
 if(o.travel){if(o.lock)return;vehTravel(S.cell,o.travel);return}
 if(o.boss){log(h.name+' вкладывает печати во Врата. Пробуждается Страж!');startFight(S.cell,BOSS);return}
 if(o.lock)return;
 if(o.retreat){h.pos=h.prev;log(h.name+' отступает.');actDone();return}
 let ok=true,roll=null;
 if(o.req&&skillOf(h,o.req[0])<o.req[1])return;
 const spend=o.s&&!o.hint?Math.min(e.spend||0,h.ini||0):0;
 let J=null,r1=0;if(o.s){J=o.hint?null:jointRoll(e,h);r1=1+Math.floor(Math.random()*6);roll=J&&J.r2?Math.max(r1,J.r2):r1;ok=roll+h.stats[o.s]+bonus(h,o.s)[0]+skillOf(h,o.sk)+2*spend-anx(h)+(J?J.b:0)>=o.dc+dcAdj(e);if(spend){h.ini-=spend;e.spend=0}if(!o.hint)rollNote(h,roll,ok,e.title)}
 if('ans' in o)ok=o.ans;
 if(o.hint&&(e.riddle||e.obs)){e.opts.splice(k,1);e.note=ok?'Кубик '+roll+': '+(e.riddle?riddleHint(S.cell):obsHint()):'Кубик '+roll+': мысли путаются. Придётся думать самому.';commit();render();return}
 if(o.giveup){const r=RID[c.k%RID.length];c.done=true;e.phase='res';e.res={ok:false,roll:null,s:null,x:'Камень гаснет. Ответ был: «'+r.a[0]+'».',chips:[],l:'Сдаться'};log(h.name+' · загадка: сдаётся.');commit();render();return}
 if(o.hint){e.opts.splice(k,1);if(ok){const w=e.opts.findIndex(x=>x.ans===false);if(w>=0)e.opts.splice(w,1);e.note='Кубик '+roll+': один ответ точно неверный, вы его отбрасываете.'}else e.note='Кубик '+roll+': мысли путаются. Придётся выбирать так.';commit();render();return}
 if(o.cost){h.gold-=o.cost;h.gain.gold-=o.cost}
 const res=ok?o.win:o.fail,chips=apply(h,res.r);let x=res.x;
 if(ok&&o.sk&&(o.s||o.special))practice(h,o.sk,chips);
 if(ok&&o.accept){const q=G.quests[c.q];q.step=0;q.steps.forEach(n=>G.cells[n].rev=true);log(h.name+' берётся за задание «'+QX(c.q).n+'».')}
 else if(ok&&o.complete){const q=G.quests[c.q];q.done=true;c.done=true;log('Задание «'+QX(c.q).n+'» выполнено. Печатей: '+G.seals+'.')}
 else if(ok&&o.qstep){const q=G.quests[c.q],T=QX(c.q);q.step++;c.done=true;
  if(q.step>=q.steps.length){if(T.noBack){q.done=true;G.cells[q.giver].done=true;chips.push(...apply(h,{...T.r,seal:1}));x+=' '+T.back;log('Задание «'+T.n+'» выполнено. Печатей: '+G.seals+'.')}else x+=' Возвращайтесь: '+T.g.t+' (буква '+QL[c.q]+').'}
  else x+=' Следующая цель: '+T.st[q.step].t+'.'}
 else if(ok&&o.final)G.over='win';
 else if(ok&&o.rite){const T=TITLES[o.rite];for(const[k,n]of Object.entries(T.need))for(let q=0;q<n;q++){const j=h.inv.indexOf(k);if(j>=0)h.inv.splice(j,1)}h.title=o.rite;if(o.rite==='storm')h.sta=staMax(h);chips.push({t:'Посвящение: '+T.n,c:'s'},{t:'Новые карты: '+[T.card,...(T.sp||[])].map(id=>CARDS[id].n).join(', '),c:'s'});log(h.name+' проходит обряд и становится: '+T.n+'.')}
 else if(ok&&o.secret){secretWin(h,o.secret,chips);pgAdd(h,chips)}
 else if(ok&&o.repair){if(o.lock)return;vehRepair(h,o.repair)}
 else if(ok&&o.gkey){G.gr.done=1;c.done=true;pgAdd(h,chips);log(h.name+' разгадывает загадку Спящего и получает Ключ!')}
 else if(ok&&o.beacon){let need=beaconCost();for(const x of [h,...G.heroes.filter(y=>y!==h&&here(y)&&y.pos===S.cell)]){const g=Math.min(need,x.gold);x.gold-=g;x.gain.gold-=g;need-=g}G.over='escape';log('Гидроплан летит за отрядом!')}
 else if(ok?o.wd!==0:o.fd!==0)c.done=true;
 if(!ok&&o.push)h.pos=h.prev;
 if(!ok&&o.gtry&&G.gr)G.gr.tries++;
 if(!ok&&o.bossfail){log(h.name+': песня сорвалась, Страж просыпается!');startFight(S.cell,BOSS);G.fight.log.unshift(res.x);return}
 e.phase='res';e.res={jt:J&&J.n||null,r1,r2:J&&J.r2||0,jb:J?J.b:0,ok,roll,s:o.s,st:o.s?h.stats[o.s]:0,b:o.s?bonus(h,o.s)[0]:0,sk:o.s?o.sk||null:null,skl:o.s?skillOf(h,o.sk):0,ini:spend,dc:o.dc,x,chips,l:o.l};
 log(h.name+' · '+e.title+': '+(o.s?(ok?'успех':'неудача'):o.l.toLowerCase())+'.');
 commit();render()}
// действие хода сделано: ход заканчивает только сам игрок кнопкой «Закончить ход»
function actDone(){G.enc=null;G.fight=null;if(!G.ph)G.ph={s:'done',noX:0};G.ph.s='done';commit();render()}
function endTurn(){const n=G.heroes.length;G.enc=null;G.fight=null;G.turn=(G.turn+1)%n;if(G.turn===0)G.day++;setMap(act().map||'valley');if(G.turn===0){nightFall();if(fogDue())fogAdvance()}
 startTurn();commit();render();
 if(n>1&&!online())toast('Ходит '+act().name+' — передайте телефон')}
function endGame(res){
 const CF=campFin(res),AGR=agFin(res);
 const prem=res==='win'&&rep('comp')>=1&&!hasKw('radio_off')?6:0;
 if(res==='win')G.heroes.forEach(h=>{gainXP(h,8,[]);addItem(h,'r');if(prem){h.gold+=prem;h.gain.gold+=prem}});
 if(res==='lull')G.heroes.forEach(h=>{gainXP(h,7,[]);addItem(h,'r')});
 if(res==='watch')G.heroes.forEach(h=>{gainXP(h,10,[]);addItem(h,'r')});
 if(res==='escape')G.heroes.forEach(h=>gainXP(h,4,[]));
 // третья и четвёртая экспедиции сезона кончаются трофеем одного из хозяев
 if(['win','lull','watch'].includes(res)&&!G.sortie)G.heroes.forEach(h=>lordDrop(h,Math.floor(Math.random()*DBODY.length),thrCamp(),[]));
 G.enc=null;G.over=res;
 G.fin={res,seed:G.seed,day:G.day,seals:G.seals,need:needS(),max:G.maxDay,len:lenOf(G),prem,rep:{...(G.rep||{})},plog:(G.plot&&G.plot.log||[]).slice(-20),act:G.plot?G.plot.act:0,pages:G.plot?G.plot.pg.length:0,kws:[...new Set([...(G.kw||[]),...G.heroes.flatMap(h=>h.kw||[])])],watch:res==='watch'?G.watch||null:null,cmp:CF.cmp,season:CF.season,ag:AGR,camp:G.camp?{s:G.camp.s,n:G.camp.n}:null,comp:comps(),aw:awards(),atl:G.atl||{},mom:(G.mom||[]).slice(-12),trust:trustOf(),bonds:bondLines(),diff:diffOf(),heroes:G.heroes.map(h=>({...strip(h),pid:h.pid,gain:h.gain}))};
 statsSend(G.fin);commit();handleFin()}
// прогресс экспедиции переходит в героев списка (только с аккаунтом)
function applyFin(F,seed,mod){const applied=LS.get('tk.applied',[]);
 for(const fh of F.heroes){
  if(online()&&fh.pid!==NET.pid)continue;
  const key=seed+':'+fh.id,r=roster.find(x=>x.id===fh.id);
  if(!r||applied.includes(key))continue;
  Object.assign(r,{xp:fh.xp,lvl:fh.lvl,pts:fh.pts,gold:fh.gold,inv:fh.inv.slice(),eq:{...fh.eq},sk:{...fh.sk},skx:{...fh.skx},spts:fh.spts||0,kw:(fh.kw||[]).slice(),scars:fh.scars||0,pl:fh.pl||0,lock:fh.lock,asl:fh.asl});if(fh.dk)r.dk=cleanDk(fh.dk);else delete r.dk;if(fh.bd)r.bd=cleanBd(fh.bd);if(F.cmp)r.cmp=cleanCmp(F.cmp);if(['win','lull','watch','escape'].includes(F.res)){const ce=chronEntry(F,seed);r.chron=[ce,...(r.chron||[]).filter(x=>x.id!==ce.id)].slice(0,12)}if(fh.title)r.title=fh.title;if(F.watch&&F.watch===fh.id)r.watch=1;if(mod){r.played=[...new Set([...(r.played||[]),mod])].slice(-100)}r.runs++;if(['win','escape','lull','watch'].includes(F.res))r.wins++;applied.push(key);
  if(online())wsSend({t:'pick',hero:strip(r)})}
 LS.set('tk.applied',applied.slice(-200));saveR()}
function handleFin(){
 const F=G.fin;
 if(typeof acctOn==='function'&&!acctOn()){F.guest=1;UI.pendFin={F,seed:G.seed,mod:G.mod||null};LS.set('tk.pendfin',UI.pendFin)}
 else applyFin(F,G.seed,G.mod||null);
 UI.finSeen=G.seed;UI.end=F;UI.scr='end';UI.sheet=null;
 if(!online()){G=null;commit()}
 render()}

