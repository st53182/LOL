// Туманный Компас — лабиринты: головоломки и экран. Правила ходьбы и комнат — в dungeon.js.
/* ---------- головоломки: G.dun.ev.pz = {k вид, …} ---------- */
// 0 плиты (зажечь все), 1 шифр из четырёх знаков, 2 тропа (безопасные плиты видит товарищ), 3 световод, 4 загадка со словом, 5 три двери
const PZN=[['Плиты','Нажатая плита меняет себя и соседей сверху, снизу и по бокам. Зажгите все девять.'],['Шифр из четырёх знаков','Соберите знаки в верном порядке. После попытки замок отвечает: ● — знак на своём месте, ○ — знак есть, но место другое.'],
 ['Тропа по плитам','Безопасные плиты видит только товарищ. Идите снизу вверх по его словам: ошибка стоит 1 здоровья.'],['Световод','Поворачивайте камни нажатием: луч должен пройти от солнца слева до ока справа.'],['Говорящая стена','Стена задаёт вопрос. Ответьте одним словом или числом.'],['Три двери','Выход только за одной. Войти можно один раз.']];
const PZX=i=>[i,...(i%3?[i-1]:[]),...(i%3<2?[i+1]:[]),...(i>2?[i-3]:[]),...(i<6?[i+3]:[])];
const rnd=n=>Math.floor(Math.random()*n);
function dunPzNew(D,r){let k=r.k%6;
 if(k===0){let g;do{g=Array(9).fill(1);for(let q=0;q<4+Math.min(4,D.d);q++)PZX(rnd(9)).forEach(j=>g[j]^=1)}while(g.every(x=>x));return{k,g,n:0}}
 if(k===1)return{k,sol:Array.from({length:4},()=>rnd(6)),tr:[],cur:[]};
 if(k===2){const p=[15+rnd(4)-3+0];p[0]=16+rnd(4);let i=p[0];while(i>=4){const x=i%4,c=[i-4,i-4];if(x>0&&!p.includes(i-1))c.push(i-1);if(x<3&&!p.includes(i+1))c.push(i+1);i=c[rnd(c.length)];p.push(i)}return{k,path:p,n:0,er:0,bad:[]}}
 if(k===3){const a=rnd(4),g=Array.from({length:16},()=>Math.random()<.6?3:5);let x=0,y=a,from=8;for(;;){const o=[];if(from!==2)o.push(2);if(y>0&&from!==1)o.push(1);if(y<3&&from!==4)o.push(4);const back=from;const to=o.filter(q=>q!==back)[rnd(o.filter(q=>q!==back).length)];g[y*4+x]=back|to;if(to===2){if(x===3)break;x++;from=8}else if(to===1){y--;from=4}else{y++;from=1}}
  const pz={k,g:g.map(m=>{for(let q=rnd(4);q>0;q--)m=pzRot(m);return m}),a,b:y,n:0};if(pzFlow(pz).ok)pz.g[a*4]=pzRot(pz.g[a*4]);return pz}
 if(k===4)return{k,r:rnd(RID.length),er:0};
 // три надписи, верна ровно одна
 const T=[(i)=>i,(i)=>-1-i];for(;;){const s=rnd(3),st=[0,1,2].map(i=>{const x=rnd(3);return Math.random()<.5?[0,x]:[1,x]}),truth=d=>st.filter(([t,x])=>t?d!==x:d===x).length,w=1+rnd(2);
  if([0,1,2].filter(d=>truth(d)===w).length===1&&truth(s)===w&&new Set(st.map(String)).size===3)return{k:5,st,s,w}}}
const pzRot=m=>((m<<1)&15)|(m>>3);
// куда дошёл свет: вход слева в строку a, выход справа из строки b
function pzFlow(z){const lit=Array(16).fill(0);if(!(z.g[z.a*4]&8))return{lit,ok:false};const Q=[z.a*4];lit[z.a*4]=1;while(Q.length){const i=Q.pop(),x=i%4,y=i>>2;for(let q=0;q<4;q++){if(!(z.g[i]&(1<<q)))continue;const nx=x+DDX[q],ny=y+DDY[q];if(nx<0||ny<0||nx>3||ny>3)continue;const j=ny*4+nx;if(!lit[j]&&z.g[j]&(1<<((q+2)%4))){lit[j]=1;Q.push(j)}}}
 return{lit,ok:!!(lit[z.b*4+3]&&z.g[z.b*4+3]&2)}}
function dunPzClean(z){if(!z||typeof z!=='object')return null;const k=int(z.k,0,5,0),A=(a,n,lo,hi)=>(Array.isArray(a)?a:[]).slice(0,n).map(x=>int(x,lo,hi,lo));
 if(k===0){const g=A(z.g,9,0,1);return g.length===9?{k,g,n:int(z.n,0,999,0)}:null}
 if(k===1)return{k,sol:A(z.sol,4,0,5),cur:A(z.cur,4,0,5),tr:(Array.isArray(z.tr)?z.tr:[]).slice(0,8).map(t=>A(t,6,0,5))};
 if(k===2)return{k,path:A(z.path,20,0,19),n:int(z.n,0,20,0),er:int(z.er,0,99,0),bad:A(z.bad,20,0,19)};
 if(k===3){const g=A(z.g,16,0,15);return g.length===16?{k,g,a:int(z.a,0,3,0),b:int(z.b,0,3,0),n:int(z.n,0,999,0)}:null}
 if(k===4)return{k,r:int(z.r,0,RID.length-1,0),er:int(z.er,0,9,0)};
 return{k:5,st:(Array.isArray(z.st)?z.st:[]).slice(0,3).map(t=>[int(t&&t[0],0,1,0),int(t&&t[1],0,2,0)]),s:int(z.s,0,2,0),w:int(z.w,1,2,1)}}
function dunPzEnd(ok,x){const D=G.dun,e=D.ev,r=D.r[D.p],h=G.heroes[e.h]||act(),seal=r.t==='seal'||r.t==='shard';r.d=1;e.pz=null;e.ph='res';e.ok=ok?1:0;
 if(ok){dunGive(D,h,{xp:4+Math.floor(D.d/2),...(D.d>=3&&r.k%3===0?{item:'r'}:{item:'c'})},e.chips);if(typeof ctHook==='function')ctHook('puz')}else dunGive(D,h,{hp:-3-(seal?2:0)-Math.floor(D.d/4)},e.chips);
 if(seal)dunXtra(D,{got:1},e.chips);e.x=x+(!ok&&seal?' Зато дело сделано.':'');dunLog(D,h.name+' · механизм: '+(ok?'решён.':'сломан.'));log(h.name+' · лабиринт, механизм: '+(ok?'решён':'не вышло')+'.');commit();render()}
function dunPz(i){const D=G&&G.dun,e=D&&D.ev,z=e&&e.pz;if(!dunMine()||!z||e.ph!=='pick')return;const h=G.heroes[e.h]||act();
 if(z.k===0){if(i<0||i>8)return;PZX(i).forEach(j=>z.g[j]^=1);z.n++;if(z.g.every(x=>x)){dunPzEnd(true,'Все плиты горят ровным светом. За стеной что-то довольно вздыхает.');return}}
 if(z.k===1){if(i===9){z.cur.pop()}else if(z.cur.length<4&&i<6){z.cur.push(i);if(z.cur.length===4){const s=z.sol.slice(),c=z.cur;let ex=0,mi=0;c.forEach((v,q)=>{if(v===s[q]){ex++;s[q]=-1}});c.forEach((v,q)=>{if(v===z.sol[q])return;const j=s.indexOf(v);if(j>=0){mi++;s[j]=-1}});z.tr.push([...c,ex,mi]);z.cur=[];
   if(ex===4){dunPzEnd(true,'Замок щёлкает четыре раза, и каждый щелчок звучит как похвала.');return}if(z.tr.length>=8){dunPzEnd(false,'Замок устал ждать и выстрелил иглой. Знаки были: '+z.sol.map(q=>DSYM[q]).join(' ')+'.');return}}}}
 if(z.k===2){const cur=z.n?z.path[z.n-1]:-1,ok=z.n===0?i>=16:Math.abs(i%4-cur%4)+Math.abs((i>>2)-(cur>>2))===1;if(!ok||z.path.slice(0,z.n).includes(i))return;
  if(z.path[z.n]===i){z.n++;if(z.n>=z.path.length){dunPzEnd(true,z.er?'Дошли. Не изящно, но дошли.':'Ни одной ошибки. Плиты за спиной гаснут с уважением.');return}}else if(!z.bad.includes(i)){z.bad.push(i);z.er++;dunHurt(h,1);toast('Плита проваливается: −1 здоровья');if(z.er>=6){dunPzEnd(false,'Плиты кончились. Обратно пришлось прыгать.');return}}}
 if(z.k===3){if(i<0||i>15)return;z.g[i]=pzRot(z.g[i]);z.n++;if(pzFlow(z).ok){dunPzEnd(true,'Луч добегает до ока, и око моргает.');return}}
 if(z.k===5){if(i===z.s)dunPzEnd(true,'За дверью сквозняк и тайник. Надписи обиженно гаснут.');else dunPzEnd(false,'За дверью стена. На стене — кулак. Каменный.');return}
 commit();render()}
function dunAns(){const D=G&&G.dun,e=D&&D.ev,z=e&&e.pz,el=document.getElementById('dunin');if(!dunMine()||!z||z.k!==4||!el||!normA(el.value))return;const R=RID[z.r];
 if(ansOk(el.value,[...(R.ok||[]),R.a[0]])){dunPzEnd(true,'«Да, — говорит стена. — Сколько лет я ждала, чтобы это сказали вслух».');return}
 z.er++;if(z.er>=3){dunPzEnd(false,'Стена вздыхает: «'+R.a[0].replace(/[«»]/g,'')+'». И роняет на вас кирпич.');return}toast('Неверно. Осталось попыток: '+(3-z.er));commit();render()}
function dunGive_up(){const D=G&&G.dun,e=D&&D.ev;if(!dunMine()||!e||!e.pz)return;dunPzEnd(false,'Вы просто ломаете механизм. Он успевает сломать что-то в ответ.')}
function dunPeek(){UI.dkey=Date.now()+3500;render();setTimeout(()=>{if(UI.dkey&&Date.now()>=UI.dkey-20){UI.dkey=0;render()}},3550)}

function dunPzHTML(D,e,mine){const z=e.pz,P=PZN[z.k],solo=dunHs(D).length<2,dis=mine?'':'disabled';let b='';
 if(z.k===0)b=`<div class="pz p0">${z.g.map((v,i)=>`<button class="${v?'on':''}" data-a="dpz" data-i="${i}" ${dis} aria-label="Плита ${i+1}: ${v?'горит':'темно'}"></button>`).join('')}</div><p class="small mut">Нажатий: ${z.n}</p>`;
 if(z.k===1){const row=(t,x)=>`<div class="pzr">${[0,1,2,3].map(q=>`<span>${t[q]!=null?DSYM[t[q]]:'·'}</span>`).join('')}<b>${x||''}</b></div>`;
  b=`<div class="pz1">${z.tr.map(t=>row(t,'●'.repeat(t[4])+'○'.repeat(t[5])||'—')).join('')}${row(z.cur,'попытка '+(z.tr.length+1)+' из 8')}</div>${mine?`<div class="pzk">${[0,1,2,3,4,5].map(i=>`<button data-a="dpz" data-i="${i}" aria-label="Знак ${i+1}">${DSYM[i]}</button>`).join('')}<button data-a="dpz" data-i="9" aria-label="Стереть">⌫</button></div>`:''}`}
 if(z.k===2){const see=!UI.tv&&((online()&&!mine)||(UI.dkey&&Date.now()<UI.dkey));
  b=`${see&&online()?'<p class="small"><b>Эту тропу видите только вы.</b> Подскажите словами, куда шагать.</p>':''}<div class="pz p2">${Array.from({length:20},(_,i)=>{const on=z.path.slice(0,z.n).includes(i);return`<button class="${on?'on':''} ${see&&z.path.includes(i)?'see':''} ${z.bad.includes(i)?'bad':''} ${on&&z.path[z.n-1]===i?'me':''}" data-a="dpz" data-i="${i}" ${dis} aria-label="Плита, ряд ${5-(i>>2)}, место ${i%4+1}"></button>`}).join('')}</div>
  ${mine&&!online()?`<button class="btn" data-a="dpeek">${solo?'Осветить тропу на 3 секунды':'Показать тропу товарищу (3 секунды)'}</button>`:''}${mine&&online()&&solo?`<button class="btn" data-a="dpeek">Осветить тропу на 3 секунды</button>`:''}<p class="small mut">Ошибок: ${z.er} из 6</p>`}
 if(z.k===3){const F=pzFlow(z),ln=(m,l)=>`<svg viewBox="0 0 40 40" aria-hidden="true">${[[20,0],[40,20],[20,40],[0,20]].map(([x,y],q)=>m&(1<<q)?`<path d="M20 20L${x} ${y}" stroke="${l?'#ffd76a':'#6f8790'}" stroke-width="9" stroke-linecap="round"/>`:'').join('')}</svg>`;
  b=`<div class="pz3"><div class="pzs">${[0,1,2,3].map(y=>`<i>${y===z.a?'☀':''}</i>`).join('')}</div><div class="pz p3">${z.g.map((m,i)=>`<button class="${F.lit[i]?'on':''}" data-a="dpz" data-i="${i}" ${dis} aria-label="Камень ${i+1}, повернуть">${ln(m,F.lit[i])}</button>`).join('')}</div><div class="pzs">${[0,1,2,3].map(y=>`<i>${y===z.b?'👁':''}</i>`).join('')}</div></div>`}
 if(z.k===4)b=`<p class="pzq">«${esc(RID[z.r].q)}»</p>${mine?`<div class="row"><input id="dunin" autocomplete="off" placeholder="Ваш ответ" aria-label="Ответ" style="flex:1"><button class="btn pri" data-a="dans">Ответить</button></div>`:''}<p class="small mut">Попыток осталось: ${3-z.er}</p>`;
 if(z.k===5)b=`<p>${z.w===1?'Правду говорит ровно одна надпись.':'Правду говорят ровно две надписи.'}</p><div class="pz5">${z.st.map(([t,x],i)=>`<button data-a="dpz" data-i="${i}" ${dis}><b>${['I','II','III'][i]}</b><span>${x===i?(t?'Выход не здесь':'Выход здесь'):'Выход '+(t?'не ':'')+'за дверью '+['I','II','III'][x]}</span></button>`).join('')}</div>`;
 return`<h3 class="h3">${P[0]}</h3><p class="small">${z.k===2&&solo?'Безопасную тропу можно осветить ненадолго. Идите снизу вверх: ошибка стоит 1 здоровья.':P[1]}</p>${b}${mine?'<button class="btn ghost" data-a="dgive" style="width:100%;margin-top:8px">Сломать механизм (больно)</button>':''}`}

/* ---------- экран лабиринта ---------- */
// как победить: по цели; те же слова на входе и под «Как пройти»
const DHOW={boss:'Хозяин ждёт в самой дальней от входа комнате последнего яруса. Перед ним стоит найти привал и вылечиться.',
 shard:'Осколки лежат на последнем ярусе, один из них — в самой дальней комнате. Соберите три и вернитесь к началу этого яруса.',
 save:'Человек ждёт в самой дальней комнате последнего яруса. Найдите его и отведите к началу этого яруса.',
 seal:'Механизмы стоят на последнем ярусе. Запустите три и идите в запертый зал: он в самой дальней комнате.',
 flood:'Вода поднимается только на последнем ярусе, с каждым вашим шагом. Там не осматривайте всё подряд: идите к выходу, он в самой дальней от входа комнате. Лечитесь и собирайте вещи раньше, пока сухо.'};
const dunHow=D=>`<b>Как победить.</b> ${DHOW[D.g]} <b>Поход проигран</b>, если отряд падает в бою${D.g==='flood'?' или '+DWET+' раза заходит в залитые комнаты':''}.`;
// вода: сколько осталось до неё и сколько раз отряд уже наглотался
function dunWaterHTML(D){if(D.g!=='flood'||D.st!=='go'||D.fl!==D.nf-1)return'';const W=dunWater(D),q=dunDist(D,D.st0)[D.p]-W,n=5-D.mv,t=W<0?'Пока сухо. Вода появится через '+n+' '+(n===1?'шаг':n<5?'шага':'шагов'):q>0?'Вода за спиной: до неё '+q+' '+(q===1?'комната':q<5?'комнаты':'комнат'):'Вы в воде. Уходите дальше от входа';
 return`<div class="dwater ${W>=0&&q<=2||D.wet?'hot':''}"><b>🌊 ${t}</b><span class="dwp" role="img" aria-label="Наглотались воды: ${D.wet} из ${DWET}">${Array.from({length:DWET},(_,i)=>`<i class="${i<D.wet?'on':''}"></i>`).join('')}</span><small>${D.wet===DWET-1?'Ещё один заход в воду — и поход окончен.':D.wet?'Наглотались воды: '+D.wet+' из '+DWET+'. На '+DWET+'-й раз поход окончен.':'Комнаты с 💧 зальёт, как только вы войдёте: −2 здоровья каждому. На '+DWET+'-й раз поход окончен.'}</small></div>`}
function dunMapHTML(D,mine){const ex=dunExits(D,D.p),W0=dunWater(D),ds=W0>=0?dunDist(D,D.st0):null;
 return`<div class="dmap" style="--dc:${DTH[D.th].c};grid-template-columns:repeat(${D.w},1fr)">${D.r.map((r,i)=>{if(!r.s&&!r.v)return'<span class="dr hid"></span>';const go=ex.includes(i),T=DR[r.t],me=D.p===i,wet=ds&&ds[i]>=0&&ds[i]<=W0,soak=!wet&&go&&W0>=-1&&D.st==='go'&&dunSoak(D,i),known=r.v||['stairs','exit','gate','vault','start','boss'].includes(r.t)||(G.dun&&dunHs(D).some(h=>skillOf(h,'nav')>=2||skillOf(h,'surv')>=2)),op=[1,2,4,8].map((b,q)=>r.c&b?'o'+q:'').join(' ');
  const re=me&&!r.d;return`<button class="dr ${op} ${r.v?'v':''} ${r.d?'d':''} ${me?'me':''} ${go?'go':''} ${wet?'wet':''} ${soak?'soak':''}" ${mine&&(go||re)&&!D.ev?`data-a="${me?'dhere':'dgo'}" data-i="${i}"`:'disabled'} aria-label="${me?'Вы здесь: ':go?'Идти: ':''}${known?T[1]:'неизвестная комната'}${r.d?', пройдено':''}${wet?', залита водой':soak?', зальёт при входе':''}">${go&&(wet||soak)&&r.t!=='exit'?'<s>💧</s>':''}${D.hu===i&&(r.s||r.v)?'<em>👁</em>':''}<i>${me?'':known?(r.d&&r.t!=='start'&&r.t!=='stairs'?'':T[0]):'?'}</i>${me?`<span class="dme">${tok(act())}</span>`:''}</button>`}).join('')}</div>`}
function dunGoalTxt(D){return D.g==='shard'?'Осколки: '+D.got+' из 3'+(D.got>=3?' — возвращайтесь ко входу':''):D.g==='seal'?'Механизмы: '+D.got+' из 3'+(D.got>=3?' — запертый зал открыт':''):D.g==='save'?(D.fol>=0?DNEED[D.fol][0]+' с вами — ко входу!':'Найдите пропавшего'):D.g==='flood'?(D.fl<D.nf-1?'Спешите вниз':'Идите к выходу: он в самой дальней от входа комнате'):'Хозяин: '+FOES[dunBoss(D)].name}
function dunHTML(){const D=G.dun,T=DTH[D.th],mine=myTurn()&&!UI.tv,h=act(),P=dunHs(D),e=D.ev;if(D.st==='win')dunRecord(D);
 const hd=(a,small)=>`<div class="dhead ${small?'sm':''}">${aimg(a,'dart','',1)}<div><div class="tag">${esc(T.n)} · глубина ${D.d}${D.nf>1?' · ярус '+(D.fl+1)+' из '+D.nf:''}</div></div></div>`;
 const mods=D.md.length?`<div class="chips">${D.md.map(m=>`<span class="chip b" title="${esc(DMOD[m].x)}">${DMOD[m].i} ${DMOD[m].n}</span>`).join('')}</div>`:'';
 if(D.st==='gate')return hd('dun-'+T.id)+`<h2>${esc(T.n)}</h2><p>${esc(T.x)}</p><p><b>${DGOAL[D.g].n}.</b> ${DGOAL[D.g].x}</p>
  ${D.md.length?`<ul class="small dmods">${D.md.map(m=>`<li>${DMOD[m].i} <b>${DMOD[m].n}</b> — ${DMOD[m].x}</li>`).join('')}</ul>`:''}
  <p class="small dhow">${dunHow(D)}</p>
  <p class="small">${D.g==='boss'?(thrDep(D.d)>=3?'С хозяина '+(thrDep(D.d)>3?'наверняка':'в половине случаев')+' падает трофей.':'Трофеи хозяев начинаются с глубины 5.'):'<b>'+thrTxt(thrDep(D.d))+'.</b> Добыча: '+(thrDep(D.d)>=3?'находки лучше обычных':'обычная')+'.'}${P.length>1?' Враги усилены под отряд из '+P.length+'.':''} Раны после боя остаются, здоровье в бою вдвое крупнее.</p>
  <p class="small mut">Каждая новая комната сжигает 1 свет. Без света теряется рассудок. Ведёте по очереди: после каждой комнаты ведущим становится следующий. Проверку может пройти любой герой, но дважды подряд одному труднее.</p>
  ${mine?`<div class="ctl2"><button class="btn pri" data-a="dbegin">Спуститься</button><button class="btn ghost" data-a="dskip">Не сейчас</button></div>`:`<p class="mut">Решает ${esc(h.name)}.</p>`}`;
 if(D.st!=='go'){const W={win:['Лабиринт пройден','g'],lose:['Лабиринт победил','bad'],out:['Вы вышли наружу','']}[D.st];return hd(D.st==='win'?'dr-exit':'dr-dark')+`<h2 class="${W[1]}">${W[0]}</h2><p>${esc(D.x)}</p>${D.st==='lose'?`<p class="small dhow"><b>Почему поход окончен.</b> ${D.wet>=DWET?'Отряд '+DWET+' раза зашёл в залитые комнаты. Когда прибывает вода, на последнем ярусе идите сразу к выходу: он в самой дальней от входа комнате.':'Отряд проиграл бой: раны в лабиринте переходят из комнаты в комнату. Перед боем лечитесь на привале, а от сильного врага можно отступить.'}</p>`:''}<div class="chips">${(D.chips||[]).map(c=>`<span class="chip ${c.c}">${esc(c.t)}</span>`).join('')}</div>
  <p class="small mut">Комнат открыто: ${D.n}.${D.st==='win'&&D.run?' Теперь открыта глубина '+(D.d+1)+'.':''}</p>${mine?`<button class="btn pri" data-a="dleave" style="width:100%">Наверх</button>`:`<p class="mut">Ждём ${esc(h.name)}.</p>`}`}
 const hp=`<div class="dparty">${P.map(x=>`<div class="${x===h?'on':''}">${tok(x)}<span><b>${esc(x.name)}</b><i class="dhp"><u style="width:${Math.round(x.hp/hpMax(x)*100)}%"></u></i><small>❤ ${x.hp}/${hpMax(x)} · ⚡${x.sta||0}</small></span></div>`).join('')}</div>`;
 const li=`<div class="dli ${D.li<=2?'low':''}" title="Свет"><span>🔦 Свет ${D.li}</span><i><u style="width:${Math.min(100,Math.round(D.li/D.lm*100))}%"></u></i>${D.key?`<span>🗝 ${D.key}</span>`:''}</div>`;
 if(e){const V=dunRoom(D),c=G.heroes[e.h]||h;
  const wt=D.wet?dunWaterHTML(D):'';if(e.ph==='res')return hd(V.a||'dun-'+T.id)+wt+`<h2>${esc(V.t)}</h2>${e.l?`<p class="mut small">${esc(e.l)}${e.roll?' · кубик '+e.roll+(e.ok?' — получилось':' — неудача'):''}</p>`:''}<p>${esc(e.x)}</p><div class="chips">${e.chips.map(x=>`<span class="chip ${x.c}">${esc(x.t)}</span>`).join('')}</div>${mine?'<button class="btn pri" data-a="dnext" style="width:100%">Дальше</button>':`<p class="mut">Ждём ${esc(h.name)}.</p>`}`;
  if(e.pz)return hd('dr-puzzle',1)+wt+dunPzHTML(D,e,mine)+hp;
  const chk=V.o.some(o=>o.s||o.cost)||V.shop,who=chk&&P.length>1?`<div class="dwho"><span class="small">Кто берётся:</span>${P.map(x=>{const i=G.heroes.indexOf(x);return`<button class="btn sm ${e.h===i?'pri':''}" data-a="dwho" data-i="${i}" ${mine?'':'disabled'}>${esc(x.name)}${D.tir===i?' · устал, +1 к сложности':''}</button>`}).join('')}</div>`:'';
  return hd(V.a||'dun-'+T.id)+wt+`<h2>${esc(V.t)}</h2><p>${esc(V.x)}</p>${who}
   ${V.shop?`<div class="items">${e.st.map(id=>`<div class="item gitem ${IT[id].r?'r':''}">${aimg('item-'+id,'iico')}<div><b>${esc(IT[id].n)}</b><div class="small mut">${esc(bstr(IT[id]))}${IT[id].card?' · карта «'+esc(CARDS[IT[id].card].n)+'»: '+esc(cardFx(CARDS[IT[id].card],c,null)):''}</div></div><button class="btn" data-a="dbuy" data-id="${id}" ${mine&&c.gold>=dunPrice(id)&&!(uniqueIt(id)&&owned(c,id))?'':'disabled'}>${dunPrice(id)} зол.</button></div>`).join('')}</div><p class="small mut">Платит ${esc(c.name)}, золота: ${c.gold}.</p>`:''}
   <div class="opts">${V.o.map((o,q)=>{let r='';if(o.s){const dc=dunDc(D,o.dc,e.h);r=`${SN[o.s]}${o.sk?' · '+SKN[o.sk]:''} · сл. ${dc}<br><b>${Math.round(Math.max(1/6,chance(c,o.s,dc,o.sk,0))*100)}%</b>`}else if(o.cost)r=`<b>${o.cost} зол.</b>`;return`<button class="opt" data-a="dpick" data-k="${q}" ${mine&&!(o.cost&&c.gold<o.cost)?'':'disabled'}><span>${esc(o.l)}</span>${r?`<span class="ch">${r}</span>`:''}</button>`}).join('')}</div>${mine?'':`<p class="small mut">Ведёт ${esc(h.name)}. Советуйте.</p>`}${hp}`}
 return hd('dun-'+T.id,1)+(UI.tv?dunMapHTML(D,false):'')+`<p class="dgoal"><b>${DGOAL[D.g].n}.</b> ${esc(dunGoalTxt(D))}</p>${dunWaterHTML(D)}${mods}${li}${UI.tv?'':dunMapHTML(D,mine)}
  <p class="small dlead">${mine?'Ведёт <b>'+esc(h.name)+'</b>: выберите соседнюю комнату.':'Ведёт '+esc(h.name)+'.'}</p>
  ${mine?`<div class="ctl2"><button class="btn" data-a="bag">Вещи</button>${dkMyBtn('',h)}<button class="btn" data-a="doil">Долить керосин${P.some(x=>x.oil>0)?' · есть '+P.reduce((a,x)=>a+(x.oil||0),0):''}</button>${D.p===D.st0&&!D.fl?`<button class="btn ghost" data-a="dquit">${UI.dq?'Точно выйти?':'Выйти'}</button>`:''}</div>`:''}
  ${hp}${D.log.length?`<ul class="log dlog">${D.log.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}${UI.tv?'':`<p class="small mut dhow">${dunHow(D)}</p>`}`}
{const base=sheetHTML;sheetHTML=function(S){return S&&S.kind==='dun'?(G&&G.dun?dunHTML():''):base(S)}}
{const base=curSheet;curSheet=function(){if(UI.scr==='game'&&G&&G.dun&&!G.fight&&!UI.sheet){const h=G.dko&&G.heroes.find(x=>G.dko[x.id]&&dkMine(x)&&!(UI.dkSent&&UI.dkSent[x.id]));return h?{kind:'dkoffer',id:h.id}:{kind:'dun'}}return base()}}
/* ---------- вкладка «Лабиринт» на главном экране ---------- */
function dunTabHTML(roster0,LG){const b=dunBest(),d=dunDep();
 return`<p class="small mut">Без экспедиции: только лабиринт: первые глубины — минут 15–20, дальше дольше. Каждый раз новый план, цель, причуды и хозяин. Пройдёте глубину — откроется следующая, злее и щедрее. Находки, опыт и раны рассудка остаются. ${LG?'<b>Сначала закончите текущую экспедицию.</b>':'Отметьте 1–4 героев.'}</p>${roster0}
 <div class="ddep"><button class="btn" data-a="ddep" data-v="-1" ${d<=1?'disabled':''} aria-label="Мельче">−</button><div><b>Глубина ${d}</b><span class="small mut">${b?'пройдено до '+b+'-й':'первый спуск'}</span></div><button class="btn" data-a="ddep" data-v="1" ${d>=b+1?'disabled':''} aria-label="Глубже">+</button></div>
 <p class="small mut"><b>${thrTxt(thrDep(d))}</b>: ${thrLoot(thrDep(d))}. Чем глубже и чем больше героев в отряде, тем сильнее враги.</p>
 <button class="btn pri hgo" data-a="drun" ${LG||!UI.sel.length?'disabled':''}>${UI.sel.length?'Спуститься · '+UI.sel.length+' '+heroesWord(UI.sel.length):'Отметьте героев'}</button>`}
// последний глоток: в залитую комнату — только вторым нажатием
function dunTap(i){const D=G&&G.dun;if(dunMine()&&D.st==='go'&&!D.ev&&D.wet>=DWET-1&&dunExits(D,D.p).includes(i)&&dunOpenR(D,i)&&dunSoak(D,i)){const k=D.s+'.'+D.mv+'.'+i;if(UI.dwet!==k){UI.dwet=k;toast('🌊 Там вода, и это последний раз: поход закончится. Нажмите ещё раз, если всё равно идёте');return}}dunGo(i)}
const DUN_A={dgo(d){dunTap(+d.i)},dhere(){const D=G&&G.dun;if(!dunMine()||D.ev||D.st!=='go'||D.r[D.p].d)return;dunOpen(D);commit();render()},dpick(d){dunPick(+d.k)},dnext(){dunNext()},dwho(d){dunWho(+d.i)},dpz(d){dunPz(+d.i)},dans(){dunAns()},dgive(){dunGive_up()},dpeek(){dunPeek()},doil(){dunOil()},dquit(){dunQuit()},dleave(){dunLeave()},dbuy(d){dunBuy(d.id)},
 dbegin(){const D=G&&G.dun;if(!dunMine()||D.st!=='gate')return;D.st='go';dunLog(D,DTH[D.th].fl[0]);commit();render()},
 dskip(){const D=G&&G.dun;if(!dunMine()||D.st!=='gate')return;if(D.run){D.st='out';dunLeave();return}G.dun=null;G.ph={s:'act',noX:0};commit();render()},
 ddep(d){UI.dep=Math.max(1,Math.min(dunBest()+1,dunDep()+ +d.v));LS.set('tk.dep',UI.dep);render()},
 drun(){if(localGame()){toast('Сначала закончите текущую экспедицию');return}dunRun(UI.sel.map(id=>roster.find(x=>x.id===id)).filter(x=>x&&!x.watch).slice(0,4).map(h=>({hero:h})),dunDep());commit();render()},
 drunnet(){if(!isHost()||!connected()||UI.gen||(NET.room.G&&!NET.room.G.fin))return;dunRun(NET.room.players,dunDep());commit(true);render()}};
/* ---------- запасные картинки ---------- */
// Пока новую картинку не нарисовали (scripts/gen-sheets.js), показываем похожую из старых.
const FB_SLOT={head:'helmet',body:'jacket',hand:'machete',off:'lantern',neck:'ring',feet:'boots'},FB_CARD={atk:'card-strike',def:'card-guard',skl:'card-feint'};
const FB_DR={'dr-trap':'dig-2','dr-puzzle':'ask-1','dr-door':'ask-2','dr-sneak':'dng-1','dr-npc':'dlg-6','dr-altar':'totem-priest','dr-chest':'art-0','dr-mimic':'art-2','dr-rest':'tile-camp','dr-trade':'trade-0','dr-bridge':'dig-3','dr-stairs':'sec-desert','dr-statue':'art-5','dr-fungus':'evt-2','dr-dark':'dng-7','dr-exit':'evt-0'},FB_DUN={root:'tile-0-1',arch:'sec-isles',salt:'sec-desert',hive:'dng-2',towr:'obs-0',ice:'dig-1',forg:'travel-lift',spir:'ask-3'};
function artFb(src){const m=String(src).match(/\/([a-z]+-[^/]*?)\.webp/);if(!m)return'';const id=m[1],p=id.split('-')[0],r=id.slice(p.length+1);
 if(p==='item')return IT[r]&&IT[r].sl?'item-'+FB_SLOT[IT[r].sl]:'';if(p==='card'){const c=CARDS[r];return c?(FB_CARD[c.t]||''):''}
 if(p==='df')return'dng-'+[1,5,3,3,5,3,6,5,7,2,5,2,7,0,2,3,1,2,6,3,4,7,6,7][+r]||'dng-0';if(p==='db')return'tile-gate';if(p==='dr')return FB_DR[id]||'';if(p==='dun')return FB_DUN[r]||'';if(p==='who')return'dlg-'+(+r%10);return''}
