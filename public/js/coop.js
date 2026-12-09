// Туманный Компас — кооператив: общая цель отряда, совместные проверки, общий керосин,
// загадки на двоих, спасение товарища, действия призваний, решения на время, записки и след на карте.

/* ---------- общая цель отряда ---------- */
const AGD=['Отряд подписал контракт: экспедиция должна кончиться пробуждением Колосса.','Отряд знает, что внизу. Экспедиция должна кончиться колыбельной: Колосс спит дальше.',
 'Кто-то из отряда должен остаться часовым у Врат.','Дома ждут. Вернитесь по Радиомаяку или закончите экспедицию, уложившись в ориентир по дням.',
 'Отряд пишет книгу о Халворсене: к концу нужно не меньше 4 страниц его дневника.','Отряд обещал старателям защиту: их доверие к концу должно быть 3 и выше.',
 'Отряд работает на Диспетчера лично: доверие Консорциума к концу должно быть 3 и выше.','Дед одного из вас был в экспедиции 1931 года: Голоса 1931 должны доверять отряду на 3 и выше.'];
AG.forEach((a,i)=>{if(AGD[i])a.d=AGD[i]});
agInit=function(){G.ag={};if(G.heroes.length<2)return;const k=Math.floor(Math.random()*AG.length);G.heroes.forEach(h=>G.ag[h.id]=k)};
agHTML=function(h){if(!G||!G.ag||G.ag[h.id]==null)return'';const A=AG[G.ag[h.id]];
 return`<div class="agbox"><b>Цель отряда: ${esc(A.n)}</b><p>${esc(A.d)}</p><p class="small mut">Цель общая. Выполните её вместе, и каждый получит 6 опыта и 3 золота.</p></div>`};

/* ---------- совместные проверки ---------- */
// Товарищ рядом тратит 1 инициативу: бросаются два кубика, берётся лучший; при крепком доверии ещё +1.
// Сюда же — подсказка Учёного («Прочесть знаки»): +2 к следующей проверке дня.
function jointRoll(e,h){let J=null;const U=UI.jt;
 if(U&&U.k===encKey()){const x=heroById(U.id);UI.jt=null;if(x&&x!==h&&nearMates(h).includes(x)&&(x.ini||0)>=1){x.ini--;stat(x,'help');J={n:x.name,r2:1+Math.floor(Math.random()*6),b:trustOf()>=2?1:0}}}
 if(G.hintD===G.day){G.hintD=0;J=J||{n:null,r2:null,b:0};J.b+=2;J.hint=1}
 return J}
function jointHTML(h){if(!G||G.heroes.length<2)return'';const ms=nearMates(h).filter(x=>(x.ini||0)>=1);const on=UI.jt&&UI.jt.k===encKey()?UI.jt.id:null;
 return`${G.hintD===G.day?'<p class="small" style="color:var(--gold)">Знаки прочитаны: +2 к этой проверке.</p>':''}${ms.length?`<div class="inirow"><span class="small">Вместе:</span>${ms.map(x=>`<button class="btn sm ${on===x.id?'pri':''}" data-a="joint" data-id="${esc(x.id)}">${on===x.id?'✓ ':''}${esc(x.name)}</button>`).join('')}<span class="small mut">товарищ тратит 1 инициативу: два кубика, берётся лучший${trustOf()>=2?', и +1 за доверие':''}</span></div>`:''}`}
const jointTxt=L=>L&&(L.jt||L.jb)?`${L.jt?' · вместе с '+esc(L.jt)+': кубики '+(+L.r1)+' и '+(+L.r2):''}${L.jb?' · +'+(+L.jb)+' (доверие и подсказки)':''}`:'';

/* ---------- общий керосин ---------- */
// В отряде, который идёт вместе, керосин общий: он делится поровну, и фонарь горит у всех, пока есть что жечь.
const partyOil=()=>G.heroes.reduce((s,x)=>s+(x.oil||0),0);
{const base=groupSync;groupSync=function(){base();if(!grouped()||G.fin)return;const t=partyOil(),n=G.heroes.length;G.heroes.forEach((h,j)=>{h.oil=Math.floor(t/n)+(j<t%n?1:0)})}}

/* ---------- действия призваний ---------- */
// Раз в день каждый герой может помочь отряду своим ремеслом. Действие не тратит ход.
const ROLE={blade:{n:'Проложить тропу',d:'Сегодня трудная местность не ранит отряд.'},ranger:{n:'Разведка с воздуха',d:'Открывает всё в двух клетках вокруг.'},
 seer:{n:'Прочесть знаки',d:'Следующая проверка сегодня — у любого героя — получит +2.'},bard:{n:'Байки у костра',d:'Каждый в отряде получает +1 к рассудку.'},
 keeper:{n:'Зажечь фонарь часового',d:'Отряд получает +2 керосина, а ночь не пугает: +1 к рассудку тому, у кого его меньше всех.'}};
function roleBtn(h){const R=ROLE[h.arch];if(!R||!myTurn()||h.rd===G.day)return'';return`<button class="btn" data-a="role" title="${esc(R.d)}">${esc(R.n)}</button>`}
function roleAct(){const h=act(),R=ROLE[h.arch];if(!R||!myTurn()||h.rd===G.day)return;h.rd=G.day;stat(h,'help');const out=[];
 if(h.arch==='blade')G.path=G.day;
 if(h.arch==='ranger'){G.cells.forEach((c,i)=>{if(dist(i,h.pos)<=2)c.rev=true});revealAround(h.pos)}
 if(h.arch==='seer')G.hintD=G.day;
 if(h.arch==='bard')G.heroes.forEach(x=>snAdd(x,1,out));
 if(h.arch==='keeper'){h.oil=Math.min(OIL_MAX,(h.oil||0)+2);const w=G.heroes.slice().sort((a,b)=>snOf(a)-snOf(b))[0];snAdd(w,1,out)}
 log(h.name+': «'+R.n+'». '+R.d);toast(R.n);commit();render()}
{const base=hazEnter;hazEnter=function(h,i){if(G.path===G.day&&hazOf(G.cells[i])){log('Отряд идёт по тропе, которую проложил проводник.');return false}return base(h,i)}}

/* ---------- загадка на двоих ---------- */
// На камне четыре знака; ключ к ним — в дневнике, который виден только товарищам. Решить можно, только описывая друг другу то, что видишь.
const freeCell=(c,i)=>(c.t==='none'||c.t==='event')&&c.q==null&&c.sq==null&&!c.gq&&!c.relic&&!c.wk&&!c.clue&&c.dil==null&&c.urg==null&&!c.duo&&dist(i,G.start)>=2;
const DSYM=['◬','⟁','⌖','✣','◍','⊛','⋈','⌬'];
function duoPlace(){if(G.heroes.length<2)return;const put=(cells,n)=>{const cand=cells.map((c,i)=>freeCell(c,i)?i:-1).filter(i=>i>=0);
  for(let j=0;j<n&&cand.length;j++){const i=cand.splice(Math.floor(Math.random()*cand.length),1)[0];Object.assign(cells[i],{t:'event',duo:1,done:false})}};
 put(G.cells,2);for(const id of ['desert','isles'])if(G.maps[id]&&G.maps[id].cells)put(G.maps[id].cells,1)}
function duoStart(i){const k=shuffle([1,2,3,4,5,6,7,8]),s=Array.from({length:4},()=>Math.floor(Math.random()*8));G.duo={cell:i,s,k,tries:0};log(act().name+' находит камень со знаками. Ключ — у товарищей.');commit();render()}
function duoHTML(){const D=G.duo,h=act(),mine=myTurn(),stone=`<div class="duo">${D.s.map(j=>`<span>${DSYM[j]}</span>`).join('')}</div>`,
 key=`<div class="duok">${DSYM.map((s,j)=>`<div><span>${s}</span><b>${D.k[j]}</b></div>`).join('')}</div>`;
 const head=`<div class="tag">Загадка на двоих</div><h2>Камень со знаками</h2>`;
 if(online()&&!mine)return head+`<p>Это страница из дневника Халворсена: ключ к знакам. Камень видит только ${esc(h.name)}. Расскажите, какой знак что значит, — словами, не показывая экран.</p>${key}<p class="small mut">Ответ вводит ${esc(h.name)}.</p>`;
 if(!online()&&UI.duoKey)return head+`<p><b>Это видит только товарищ ${esc(h.name)}.</b> Ключ к знакам из дневника. Опишите его словами и верните телефон.</p>${key}<button class="btn pri" data-a="duokey" style="width:100%">Спрятать ключ</button>`;
 return head+`<p>Четыре знака, высеченные в камне. Под ними — гнёзда для цифр. Ключ к знакам у товарищей: опишите им знаки словами и соберите код.</p>${stone}
 ${D.tries?`<p class="small bad">Неверно: ${D.tries} из 3. Каждая ошибка стоит рассудка.</p>`:''}
 ${mine?`<div class="row"><input id="duoin" inputmode="numeric" maxlength="4" placeholder="Код из 4 цифр" aria-label="Код" style="flex:1"><button class="btn pri" data-a="duogo">Проверить</button></div>
 ${online()?'':'<button class="btn" data-a="duokey" style="width:100%;margin-top:6px">Показать ключ товарищу</button>'}<button class="btn" data-a="duoleave" style="width:100%;margin-top:6px">Уйти и вернуться позже</button>`:''}`}
function duoGo(){const D=G.duo,h=act();if(!D||!myTurn())return;const v=((document.getElementById('duoin')||{}).value||'').replace(/\D/g,'');if(v.length!==4){toast('Нужно 4 цифры');return}
 const ok=v===D.s.map(j=>D.k[j]).join(''),c=G.cells[D.cell];
 if(ok){const ch=apply(h,{xp:4,gold:3});G.heroes.forEach(x=>{if(x!==h)gainXP(x,2,[])});trustAdd(1,'разгадали вместе');mom(h.name+' и товарищи вместе открывают камень со знаками.');
  if(Math.random()<.5)pgAdd(h,ch);if(typeof ftAdd==='function')ftAdd(-1,'камень открыт вместе');c.done=true;G.duo=null;toast('Камень открылся: '+ch.map(x=>x.t).join(', '));log('Камень со знаками открыт вместе.');actDone();return}
 D.tries++;const o=[];snAdd(h,-1,o);toast('Камень молчит. '+(o[0]?o[0].t:''));if(D.tries>=3){c.done=true;G.duo=null;log('Знаки гаснут: камень больше не откроется.');actDone();return}commit();render()}
function duoLeave(){if(!myTurn())return;G.duo=null;G.ph.s='act';commit();render()}
{const base=enter;enter=function(i){const c=G.cells[i];if(c&&c.duo&&!c.done&&G.heroes.length>1){duoStart(i);return}base(i)}}

/* ---------- спасение товарища ---------- */
// Если в отряде кто-то падает без сил, это сцена: товарищ бросается на помощь, и от броска зависит, с чем герой встанет.
{const base=checkDown;checkDown=function(h){if(!grouped()||h.hp>0||G.heroes.length<2||G.rescue)return base(h);
 h.hp=1;const by=G.heroes.filter(x=>x!==h).sort((a,b)=>(b.stats.str+b.stats.mind)-(a.stats.str+a.stats.mind))[0];G.rescue={hid:h.id,by:by.id};mom(h.name+' падает без сил. '+by.name+' бросается на помощь.');log(h.name+' без сил. '+by.name+' спешит на помощь.')}}
const RESC=[{l:'Вынести на себе',s:'str',sk:'surv',dc:8},{l:'Перевязать на месте',s:'mind',sk:'med',dc:8},{l:'Отдать аптечку',it:'potion'}];
function rescueHTML(){const R=G.rescue,h=heroById(R.hid),b=heroById(R.by);if(!h||!b){G.rescue=null;return''}const mine=myTurn(),pot=G.heroes.find(x=>x.inv.includes('potion'));
 return`<div class="tag">Спасение</div><h2>${esc(h.name)} без сил</h2><p>${esc(b.name)} бросается на помощь. От того, как пройдёт спасение, зависит, с чем ${esc(h.name)} встанет на ноги.</p>
 <div class="opts">${RESC.map((o,k)=>{if(o.it&&!pot)return'';const ch=o.s?Math.round(chance(b,o.s,o.dc,o.sk,0)*100)+'%':'без проверки';return`<button class="opt" data-a="rescue" data-k="${k}" ${mine?'':'disabled'}>${esc(o.l)}<span class="ch">${o.s?esc(SN[o.s])+' · '+ch:ch}</span></button>`}).join('')}</div>
 ${mine?'':'<p class="small mut">Решает тот, чей сейчас ход.</p>'}`}
function rescueGo(k){const R=G.rescue,o=RESC[+k];if(!R||!o||!myTurn())return;const h=heroById(R.hid),b=heroById(R.by),out=[];let ok=true,roll=null;
 if(o.it){const x=G.heroes.find(y=>y.inv.includes('potion'));if(!x)return;x.inv.splice(x.inv.indexOf('potion'),1)}
 else{roll=1+Math.floor(Math.random()*6);ok=roll+b.stats[o.s]+bonus(b,o.s)[0]+skillOf(b,o.sk)>=o.dc;rollNote(b,roll,ok,'спасение')}
 if(ok){h.hp=Math.ceil(hpMax(h)*.6);trustAdd(1,'вытащили своего');stat(b,'help');mom(b.name+' спасает '+h.name+'.')}
 else{h.hp=Math.ceil(hpMax(h)*.3);snAdd(h,-1,out);const g=Math.min(2,h.gold);h.gold-=g;h.gain.gold-=g}
 G.rescue=null;toast(ok?h.name+' снова на ногах':h.name+' едва держится на ногах'+(roll?' (кубик '+roll+')':''));log(b.name+': «'+o.l+'» — '+(ok?'удача':'с трудом')+'.');commit();render()}

/* ---------- решения на время ---------- */
// В самых острых сценах на выбор 20 секунд. Не успели — решает туман.
Object.assign(EP,{
 'urg-0':{title:'Обвал',tag:'Решать быстро',start:'a',n:{
  a:{tm:20,tmo:3,x:'Над тропой трещит склон. Камни уже катятся, а внизу, прямо под осыпью, старатель с мулом — он не видит, что сверху. До него десять шагов. До укрытия — пять.',opts:[
   {l:'Рвануть к старателю',s:'agi',sk:'climb',dc:8,ok:'b',fail:'c'},{l:'Крикнуть и показать, куда бежать',s:'cha',dc:7,ok:'d',fail:'c'},{l:'Отвести отряд в укрытие',go:'e'},{l:'Замереть',go:'f'}]},
  b:{x:'Вы сбиваете старателя с ног и катитесь вместе под карниз. Осыпь проносится в метре. Он долго молчит, потом отдаёт вам свою флягу и уводит мула.',r:{xp:4},rep:{set:2},done:1},
  c:{x:'Вы не успеваете. Когда пыль оседает, на тропе только мул. Старатель лежит у обочины живой, со сломанной рукой, и не смотрит в вашу сторону.',r:{hp:-2,sn:-1},rep:{set:-1},done:1},
  d:{x:'Он слышит, оборачивается и бросается за скалу. Обвал проходит мимо. Вечером на фактории вам наливают бесплатно.',r:{xp:3},rep:{set:1},done:1},
  e:{x:'Отряд цел. Старатель тоже — ему повезло. Но вы видели его глаза, когда он понял, что вы смотрели и не пошли.',r:{sn:-1},done:1},
  f:{x:'Вы стоите и смотрите, как катятся камни. Туман решил за вас: осыпь прошла стороной, но в памяти она катится до сих пор.',r:{sn:-2},done:1}}},
 'urg-1':{title:'Песчаный вал',tag:'Решать быстро',start:'a',n:{
  a:{tm:20,tmo:3,x:'Горизонт темнеет: на караванную тропу идёт песчаный вал. Рядом брошенная повозка с водой и девочка-погонщица, которая пытается поднять упавшего верблюда.',opts:[
   {l:'Помочь поднять верблюда',s:'str',sk:'surv',dc:8,ok:'b',fail:'c'},{l:'Забрать девочку и бежать',go:'d'},{l:'Укрыться за повозкой всем вместе',s:'mind',sk:'surv',dc:7,ok:'e',fail:'c'},{l:'Растеряться',go:'f'}]},
  b:{x:'Верблюд встаёт, повозка трогается, и вы уходите от вала в последний момент. Девочка смеётся, будто это была игра. Вам не смешно, но тепло.',r:{xp:4,oil:1},rep:{set:1},done:1},
  c:{x:'Песок накрывает всех. Вы выкапываетесь через час, обдирая руки. Повозка цела, верблюда нет. Девочка молча гладит пустую упряжь.',r:{hp:-2,sn:-1},done:1},
  d:{x:'Вы уносите девочку. Верблюд и вода остаются песку. Она не плачет — только спрашивает, чем теперь поить младших.',r:{xp:2,sn:-1},rep:{set:1},done:1},
  e:{x:'Вы ставите повозку боком и ложитесь за ней вповалку, закрыв лица. Вал проходит над головой. Все живы, даже верблюд.',r:{xp:4},rep:{set:1},done:1},
  f:{x:'Вы медлите. Вал решает сам: накрывает тропу, и когда он уходит, повозки нет. Девочку вы находите позже, у колодца.',r:{sn:-2},done:1}}},
 'urg-2':{title:'Человек за бортом',tag:'Решать быстро',start:'a',n:{
  a:{tm:20,tmo:3,x:'Лодку ловцов жемчуга переворачивает волна. Двое держатся за днище, третий уходит под воду в холодное течение. На берегу — верёвка и ваш рюкзак.',opts:[
   {l:'Нырнуть за тонущим',s:'str',sk:'surv',dc:9,ok:'b',fail:'c'},{l:'Бросить верёвку тем, кто на днище',s:'agi',dc:7,ok:'d',fail:'c'},{l:'Позвать на помощь с берега',s:'cha',sk:'pers',dc:8,ok:'e',fail:'c'},{l:'Не успеть решить',go:'f'}]},
  b:{x:'Ледяная вода сжимает грудь. Вы находите его на ощупь и вытаскиваете за ворот. Он дышит. Ловцы сажают вас к огню и не отпускают до утра.',r:{xp:5,hp:-2},rep:{set:2},done:1},
  c:{x:'Течение сильнее. Вы вытаскиваете двоих, третьего море не отдаёт. Ловцы благодарят — тихо, так, что лучше бы молчали.',r:{sn:-2},done:1},
  d:{x:'Верёвка ложится точно. Двоих вы вытягиваете, а третий успевает схватиться за них. Все на берегу, мокрые и живые.',r:{xp:4},rep:{set:1},done:1},
  e:{x:'С соседней лодки слышат ваш крик и успевают. Вы стоите на берегу, и руки трясутся так, будто это вы были в воде.',r:{xp:3,sn:-1},rep:{set:1},done:1},
  f:{x:'Вы смотрите на воду, и мгновение растягивается. Когда вы приходите в себя, ловцы уже сами выбрались. Кроме одного.',r:{sn:-3},done:1}}}});
const URG_L={valley:0,desert:1,isles:2};
function urgPlace(){const put=(cells,k)=>{const cand=cells.map((c,i)=>freeCell(c,i)?i:-1).filter(i=>i>=0);if(!cand.length)return;const i=cand[Math.floor(Math.random()*cand.length)];Object.assign(cells[i],{t:'event',urg:k,done:false})};
 put(G.cells,0);for(const id of ['desert','isles'])if(G.maps[id]&&G.maps[id].cells)put(G.maps[id].cells,URG_L[id])}
{const base=epStart;epStart=function(i,key){base(i,key);if(/^urg-/.test(key)&&G.enc&&G.enc.e)G.enc.e.t0=Date.now()}}
function tmrHTML(e){const n=epNode(e);if(!n||!n.tm||!e.t0)return'';return`<div class="tmr" data-end="${e.t0+n.tm*1000}"><i></i><span></span></div>`}
setInterval(()=>{const el=document.querySelector('.tmr');if(!el)return;const end=+el.dataset.end,left=Math.max(0,end-Date.now());
 el.querySelector('i').style.width=(left/200)+'%';el.querySelector('span').textContent=Math.ceil(left/1000)+' с';
 if(left<=0&&G&&G.enc&&G.enc.e&&/^urg-/.test(G.enc.e.ep)&&G.enc.e.node==='a'&&myTurn()&&!UI.tmFired){UI.tmFired=1;const n=epNode(G.enc.e);toast('Время вышло — решил туман');epChoose(n.tmo);setTimeout(()=>UI.tmFired=0,500)}},250);

/* ---------- записки товарищу ---------- */
// Можно оставить записку тому, кто ходит следующим: она откроется у него в начале хода.
function noteHTML(h){if(!G||G.heroes.length<2||!myTurn())return'';const to=G.heroes[(G.turn+1)%G.heroes.length];
 return`<div class="agbox"><b>Записка для ${esc(to.name)}</b><p class="small mut">Откроется в начале следующего хода. Можно о планах, о находке или просто так.</p><textarea id="notein" maxlength="240" rows="2" style="width:100%" placeholder="Например: иду к маяку, держи аптечку"></textarea><button class="btn" data-a="note" style="width:100%;margin-top:6px">Оставить записку</button></div>`}
function noteSend(){const x=((document.getElementById('notein')||{}).value||'').trim().slice(0,240);if(!x||!myTurn())return;const h=act(),to=G.heroes[(G.turn+1)%G.heroes.length];
 G.notes=[...(Array.isArray(G.notes)?G.notes:[]),{id:rid(),f:h.name,to:to.id,x,d:G.day}].slice(-20);log(h.name+' оставляет записку для '+to.name+'.');toast('Записка оставлена');commit();render()}
function noteNext(){if(!G||!Array.isArray(G.notes)||G.fight||G.enc)return null;const seen=LS.get('tk.notes',[]),mine=online()?G.heroes.find(x=>x.pid===NET.pid):act();if(!mine||mine!==act())return null;
 return G.notes.find(n=>n.to===mine.id&&!seen.includes(n.id))||null}
function noteShow(n){return`<div class="tag">Записка · день ${+n.d||1}</div><h2>От ${esc(n.f)}</h2><p class="diary">${esc(n.x)}</p><button class="btn pri" data-a="noteok" data-id="${esc(n.id)}" style="width:100%">Прочитано</button>`}
function noteSeen(id){LS.set('tk.notes',[...LS.get('tk.notes',[]),id].slice(-60));render()}

/* ---------- след отряда на карте ---------- */
{const base=moveTo;moveTo=function(i){base(i);if(!G)return;const h=act(),m=h.map||G.cur||'valley';G.tr=G.tr&&typeof G.tr==='object'?G.tr:{};const a=G.tr[m]=Array.isArray(G.tr[m])?G.tr[m]:[];if(a[a.length-1]!==h.pos){if(!a.length)a.push(h.prev);a.push(h.pos);if(a.length>80)a.shift()}}}
{const base=plotLog;plotLog=function(e,l){base(e,l);if(!G||!G.enc)return;const m=G.cur||'valley';G.mk=G.mk&&typeof G.mk==='object'?G.mk:{};const a=G.mk[m]=Array.isArray(G.mk[m])?G.mk[m]:[];if(!a.some(x=>x.i===G.enc.cell))a.push({i:G.enc.cell,t:String(e.title||'').slice(0,40)});if(a.length>20)a.shift()}}
function trailSVG(){const m=G.cur||'valley',a=G.tr&&G.tr[m]||[],k=G.mk&&G.mk[m]||[];if(!a.length&&!k.length)return'';const P=i=>{const[x,y]=xy(i);return[MG+x*TT+TT/2,MG+y*TT+TT/2]};
 const pts=a.map(P).map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ');
 return`<g pointer-events="none">${a.length>1?`<polyline points="${pts}" fill="none" stroke="#f2c14e" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`:''}${k.map(z=>{const[x,y]=P(z.i);return`<g transform="translate(${(x+TT/2-16).toFixed(1)} ${(y-TT/2+16).toFixed(1)})"><path d="M0 -9L9 0L0 9L-9 0Z" fill="#f2c14e" stroke="#1a1410" stroke-width="2"><title>${esc(z.t)}</title></path></g>`}).join('')}</g>`}
{const base=dynSVG;dynSVG=function(h,m){return trailSVG()+base(h,m)}}

/* ---------- старт и чистка ---------- */
{const base=startUnl;startUnl=function(){base();if(UI.sortie)return;urgPlace();duoPlace()}}
function cleanCoop(g){const ids=new Set(g.heroes.map(h=>h.id));
 if(g.duo&&typeof g.duo==='object'){const d=g.duo,cell=int(d.cell,0,W*H-1,0),tries=int(d.tries,0,3,0),cl=a=>(Array.isArray(a)?a:[]).slice(0,6).map(c=>({k:['at','not','in','out','left'].includes(c&&c.k)?c.k:'in',s:int(c&&c.s,0,4,0),n:int(c&&c.n,0,2,0),o:int(c&&c.o,0,4,0)}));if(d.t==='path'&&typeof d.m==='string'&&/^[ULR]{1,9}$/.test(d.m))g.duo={cell,t:'path',m:d.m,gx:int(d.gx,0,3,0),tries};else if(d.t==='safe'&&Array.isArray(d.sol)&&d.sol.length===3)g.duo={cell,t:'safe',sol:d.sol.map(x=>int(x,0,4,0)),a:cl(d.a),b:cl(d.b),tries};else if(Array.isArray(d.s)&&Array.isArray(d.k))g.duo={cell,t:'stone',s:d.s.slice(0,4).map(x=>int(x,0,7,0)),k:d.k.slice(0,8).map(x=>int(x,1,8,1)),tries};else delete g.duo}else delete g.duo;
 if(g.rescue&&ids.has(g.rescue.hid)&&ids.has(g.rescue.by))g.rescue={hid:g.rescue.hid,by:g.rescue.by};else delete g.rescue;
 g.notes=(Array.isArray(g.notes)?g.notes:[]).slice(-20).filter(n=>n&&ids.has(n.to)).map(n=>({id:String(n.id||'').slice(0,30),f:String(n.f||'').slice(0,18),to:n.to,x:String(n.x||'').slice(0,240),d:int(n.d,1,999,1)}));
 const cl=(o,fn)=>{const r={};if(o&&typeof o==='object')for(const k of ['valley','desert','isles','under'])if(Array.isArray(o[k]))r[k]=fn(o[k]);return r};
 g.tr=cl(g.tr,a=>a.slice(-80).map(i=>int(i,0,W*H-1,0)));g.mk=cl(g.mk,a=>a.slice(-20).map(z=>({i:int(z&&z.i,0,W*H-1,0),t:String(z&&z.t||'').slice(0,40)})));
 g.path=int(g.path,0,999,0);g.hintD=int(g.hintD,0,999,0)}
{const base=cleanParty;cleanParty=function(g){base(g);cleanCoop(g)}}
