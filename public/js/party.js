// Туманный Компас — отряд: связь героев и доверие, сложность, разбор экспедиции и награды;
// ощущения: живые кости и сигнал «Ваш ход».

/* ---------- связь героев ---------- */
// В начале экспедиции каждый герой отвечает на вопрос о товарище. Ответы задают доверие и попадают в летопись.
let bqOf=q=>BQ[q],bondQ=p=>BQ[p.q].q.replace('{B}',(heroById(p.t)||{}).name||'');
const BQ=[
 {q:'{B}. Что вас связывает?',a:[['Долг жизни. Однажды в ледяной реке именно эта рука вытащила меня наверх.',1],['Просто работа. Пара общих экспедиций и общие счета за бензин.',0],['Старая обида. В прошлый раз этот человек ушёл с нашей долей и даже не извинился.',-1]]},
 {q:'{B}. Что вы знаете об этом человеке такого, чего не знают остальные?',a:[['Ночами этот человек не спит и пишет письма, которые никогда не отправляет.',1],['Ничего особенного. И это само по себе подозрительно.',0],['Когда-то этот человек работал на Консорциум. И, кажется, работает до сих пор.',-1]]},
 {q:'{B}. Что вы так и не простили этому человеку?',a:[['Ничего. Всё давно прощено, и об этом знают оба.',1],['Одно слово, сказанное при всех. Мелочь, но до сих пор жжёт.',0],['Похороны, на которые этот человек не пришёл.',-1]]},
 {q:'{B}. Почему вы пошли в туман вместе?',a:[['Потому что с этим человеком не страшно.',1],['Так распределил Консорциум. Никто не выбирал.',0],['Чтобы присматривать. Мне не нравится то, что этот человек ищет за стеной.',-1]]},
 {q:'{B}. Что вы сделаете, если этот человек не вернётся из тумана?',a:[['Пойду следом. Без вопросов.',1],['Отвезу вещи семье и расскажу, как всё было.',0],['Заберу карту и доведу дело до конца. Сантименты потом.',-1]]},
 {q:'{B}. Какая тайна у вас одна на двоих?',a:[['Однажды в тумане мы видели одно и то же лицо и договорились никому не говорить.',1],['Никакой. И это, пожалуй, к лучшему.',0],['Та, которую этот человек обещал унести в могилу. И, кажется, начинает проговариваться.',-1]]}];
function bondInit(){G.trust=0;G.bond=null;const n=G.heroes.length;if(n<2)return;const qs=shuffle(BQ.map((_,i)=>i));
 G.bond={p:G.heroes.map((h,j)=>({h:h.id,t:G.heroes[(j+1)%n].id,q:qs[j%qs.length]})),a:{}}}
const bondP=hid=>G&&G.bond?G.bond.p.find(p=>p.h===hid):null;
const heroById=id=>G?G.heroes.find(h=>h.id===id):null;
function bondNext(){if(!G||!G.bond||UI.scr!=='game'||G.fight||G.fin)return null;const open=G.bond.p.filter(p=>G.bond.a[p.h]==null);if(!open.length)return null;
 if(online()){const me=G.heroes.find(h=>h.pid===NET.pid),p=me&&open.find(x=>x.h===me.id);return p&&UI.bondSent!==G.seed+':'+p.h?p:null}
 return open[0]}
function bondHTML(p){const A=heroById(p.h),B=heroById(p.t),Q=bqOf(p.q);if(!A||!B||!Q)return'';
 return`<div class="tag">Связь героев · до начала пути</div><h2>${esc(A.name)} и ${esc(B.name)}</h2>
 <p class="small mut">Отвечает ${esc(A.name)}.${online()?'':' Можно прочитать ответ вслух, а можно оставить при себе.'}</p><p>${esc(bondQ(p))}</p>
 <div class="bondo">${Q.a.map((a,k)=>`<button class="btn" data-a="bond" data-h="${esc(p.h)}" data-k="${k}">${esc(a[0])}</button>`).join('')}</div>
 <p class="small mut">Ответы задают доверие в отряде. Летописец вспомнит их в эпилоге.</p>`}
function bondAnswer(hid,k){const p=bondP(hid);k=+k;if(!p||G.bond.a[hid]!=null||!bqOf(p.q).a[k])return;
 if(online()){const h=heroById(hid);if(!h||h.pid!==NET.pid)return;if(!myTurn()){wsSend({t:'bond',k});UI.bondSent=G.seed+':'+hid;render();return}}
 bondApply(hid,k)}
function bondApply(hid,k){const p=bondP(hid);if(!p||G.bond.a[hid]!=null||!bqOf(p.q).a[k])return;G.bond.a[hid]=k;const A=heroById(hid),a=bqOf(p.q).a[k];
 log('Связь: '+A.name+' — «'+a[0]+'»');if(a[1])trustAdd(a[1],a[1]>0?'старая дружба':'старая обида');commit();render()}
const bondLines=()=>G&&G.bond?G.bond.p.filter(p=>G.bond.a[p.h]!=null).map(p=>({a:(heroById(p.h)||{}).name||'',b:(heroById(p.t)||{}).name||'',x:bqOf(p.q).a[G.bond.a[p.h]][0]})):[];

/* ---------- доверие ---------- */
// От −3 до +3 на весь отряд. Крепкое доверие усиливает помощь в бою, трещина — товарищи не приходят на подмогу.
const trustOf=()=>G&&Number.isFinite(+G.trust)?+G.trust:0;
const TRN=v=>v>=2?'крепкое':v>=1?'тёплое':v<=-2?'трещина':v<=-1?'настороженное':'ровное';
function trustAdd(d,why,chips){if(!G||G.heroes.length<2||!d)return;const b=trustOf();G.trust=Math.max(-3,Math.min(3,b+d));if(G.trust===b)return;
 const t='Доверие в отряде: '+TRN(G.trust)+' ('+(G.trust>0?'+':'')+G.trust+')'+(why?' — '+why:'');if(chips)chips.push({t,c:d>0?'g':'b'});else toast(t);log(t+'.');
 if(G.trust<=-2&&b>-2)mom('В отряде трещина: товарищи перестают прикрывать друг друга.');if(G.trust>=2&&b<2)mom('Отряд сработался: доверие стало крепким.')}
// забота и подарки поднимают доверие не чаще раза в день
function trustDay(why){if(G.tc===G.day)return;G.tc=G.day;trustAdd(1,why)}
// голосование: решили вместе — доверие растёт; ходящий пошёл против единого мнения остальных — падает
function voteTrust(e,k){const V0=voteOf(e);if(!V0)return;const me=act().pid,o=Object.entries(V0.v).filter(([p])=>p!==me).map(([,v])=>v);if(!o.length)return;
 if(o.every(v=>v===k))trustAdd(1,'решили вместе');else if(o.every(v=>v===o[0]))trustAdd(-1,'решение через голову отряда')}
function trustHTML(){if(!G||G.heroes.length<2)return'';const v=trustOf(),L=bondLines();
 return`<h3 class="h3">Доверие в отряде · ${TRN(v)} (${v>0?'+':''}${v})</h3><p class="small mut">Растёт, когда вы решаете вместе, выручаете и делитесь. Падает, когда ходящий решает через голову отряда. На +2 и выше товарищи в бою помогают сильнее. На −2 и ниже не приходят на подмогу, а ночи у костра проходят в ссорах.</p>
 ${L.length?`<div class="items">${L.map(b=>`<div class="item"><div><b>${esc(b.a)} → ${esc(b.b)}</b><div class="small mut">${esc(b.x)}</div></div></div>`).join('')}</div>`:''}`}
// взять рану на себя: раз в ход до 2 здоровья товарищу рядом
const covKey=()=>G.day*10+G.turn;
function coverHTML(h){if(!G||G.heroes.length<2||!myTurn())return'';const ms=nearMates(h).filter(x=>x.hp<hpMax(x));if(!ms.length)return'';const used=G.cov===covKey();
 return`<div class="agbox"><b>Взять рану на себя</b><p class="small mut">Раз в ход: вы теряете до 2 здоровья, а товарищ рядом их получает.${used?' В этот ход вы уже помогли.':''}</p><div class="row">${ms.map(x=>`<button class="btn sm" data-a="cover" data-h="${esc(x.id)}" ${used||h.hp<=2?'disabled':''}>${esc(x.name)}: ${x.hp} из ${hpMax(x)}</button>`).join('')}</div></div>`}
function cover(hid){const h=act(),x=heroById(hid);if(!myTurn()||!x||!nearMates(h).includes(x)||G.cov===covKey()||h.hp<=2)return;const n=Math.min(2,hpMax(x)-x.hp,h.hp-2);if(n<=0)return;
 h.hp-=n;x.hp+=n;G.cov=covKey();stat(h,'help');mom(h.name+' берёт на себя чужую рану, и '+x.name+' снова на ногах.');log(h.name+' берёт на себя рану товарища: −'+n+' здоровья себе, +'+n+' для '+x.name+'.');toast(x.name+': +'+n+' здоровья');trustDay('забота о товарище');commit();render()}
{const base=giveItem;giveItem=function(k,hid){const h=act(),n=h.inv.length;base(k,hid);if(h.inv.length<n){stat(h,'help');trustDay('поделились');render()}}}
// ночь: при трещине ссора у костра, при крепком доверии — разговор до утра
{const base=nightFall;nightFall=function(){base();if(!G.night||G.heroes.length<2)return;const v=trustOf(),N=G.night,add=(h,o)=>{const z=N.ch.find(c=>c.n===h.name);if(z)z.c.push(...o)};
 if(v<=-2){N.x+=' У костра вспыхивает ссора: старые обиды, чужая доля, решения через голову. Спать ложатся молча, спиной друг к другу.';G.heroes.forEach(h=>{const o=[];snAdd(h,-1,o);add(h,o)})}
 else if(v>=2){const h=G.heroes[Math.floor(Math.random()*G.heroes.length)],o=[];N.x+=' Двое не спят до утра и говорят о доме. Туман в эту ночь держится поодаль.';snAdd(h,1,o);add(h,o)}}}

/* ---------- сложность ---------- */
const DIFFS={story:{n:'Сюжетная',d:'Враги слабее, керосина больше, туман наступает реже. Для спокойного вечера.',foe:.8,oil:2,fog:2},
 normal:{n:'Обычная',d:'Как задумано.',foe:1,oil:0,fog:0},
 hard:{n:'Суровая',d:'Враги сильнее, керосина меньше, туман наступает чаще. Для тех, кто уже знает туман.',foe:1.2,oil:-1,fog:-1}};
const diffOf=g=>{g=g||G;return g&&DIFFS[g.diff]?g.diff:'normal'};
if(!DIFFS[UI.diff])UI.diff=LS.get('tk.diff','normal');if(!DIFFS[UI.diff])UI.diff='normal';
function diffPick(){const cur=UI.diff;return`<div class="lens" role="radiogroup" aria-label="Сложность">${Object.entries(DIFFS).map(([k,D])=>`<button class="lenb ${k===cur?'on':''}" data-a="diff" data-v="${k}" role="radio" aria-checked="${k===cur}"><b>${D.n}</b></button>`).join('')}</div><p class="small mut lend">${esc(DIFFS[cur].d)}</p>`}
{const base=foeScale;foeScale=function(){const s=base(),x=DIFFS[diffOf()].foe;return{...s,h:s.h*x,a:s.a*x}}}

/* ---------- тайные цели, которые сталкиваются ---------- */
// иногда двум героям достаются цели, которые не могут выполниться вместе
const AG_X=[[0,1],[6,5],[2,1]];
agInit=function(){G.ag={};if(G.heroes.length<2)return;let ks=shuffle(AG.map((_,i)=>i));
 if(Math.random()<.5){const p=AG_X[Math.floor(Math.random()*AG_X.length)];ks=[...shuffle(p),...ks.filter(i=>!p.includes(i))]}
 shuffle(G.heroes).forEach((h,j)=>G.ag[h.id]=ks[j%ks.length])};
const agClash=list=>{const ks=(list||[]).map(a=>a.k);return AG_X.filter(([a,b])=>ks.includes(a)&&ks.includes(b))};

/* ---------- разбор экспедиции ---------- */
// счётчики героев (G.st) и ключевые моменты (G.mom) копятся за экспедицию; в финале у каждого своя награда
function stat(h,k,n){if(!G||!h)return;G.st=G.st&&typeof G.st==='object'?G.st:{};const s=G.st[h.id]=G.st[h.id]||{};s[k]=(s[k]||0)+(n||1)}
function mom(t){if(!G)return;G.mom=Array.isArray(G.mom)?G.mom:[];G.mom.push({d:G.day,t:String(t).slice(0,160)});if(G.mom.length>14)G.mom.shift()}
function rollNote(h,roll,ok,title){stat(h,ok?'ok':'bad');title=String(title||'').toLowerCase();
 if(roll===6&&ok)mom(h.name+' выбрасывает шестёрку: '+title+'.');else if(roll===1&&!ok)mom(h.name+': единица в самый неподходящий момент — '+title+'.');
 setTimeout(()=>navigator.vibrate?.(ok?40:[70,60,70]),650)}
const AW=[['ok','Твёрдая рука','больше всех удачных проверок'],['fx','Клинок отряда','больше всех побед в бою'],['ex','Первопроходец','больше всех исследованных мест'],
 ['help','Плечо товарища','больше всех помощи товарищам'],['sn','Видел лишнее','больше всех потерянного рассудка'],['oil','Держал фонарь, пока все спали','больше всех керосина к концу пути'],['bad','Любимец тумана','больше всех неудач — и всё равно до конца']];
function awards(){const hs=G.heroes,st=G.st||{},val=(h,k)=>k==='oil'?(h.oil||0):(st[h.id]||{})[k]||0,used=new Set(),out=[];
 const top=(h,k,strict)=>{const v=val(h,k);if(v<=0)return false;return hs.every(x=>x===h||(strict?val(x,k)<v:val(x,k)<=v))};
 for(const h of hs){let w=AW.find(([k])=>!used.has(k)&&top(h,k,true))||AW.find(([k])=>!used.has(k)&&top(h,k,false));
  if(w){used.add(w[0]);out.push({id:h.id,name:h.name,t:w[1],d:w[2],v:val(h,w[0])})}else out.push({id:h.id,name:h.name,t:'До конца пути',d:'и это уже немало',v:0})}
 return out}
{const base=winFight;winFight=function(f,h,ev,at){base(f,h,ev,at);stat(h,'fx');G.fw=G.fw||{};G.fw[f.k]=(G.fw[f.k]||0)+1;if(foeOf(f).boss)mom(h.name+' повергает Стража у Врат.')}}
function fightLost(f,h){G.fl=G.fl&&typeof G.fl==='object'?G.fl:{};G.fl[f.k]=(G.fl[f.k]||0)+1;mom(h.name+' проигрывает бой: '+encFor(f.cell).title+'.')}
{const base=snAdd;snAdd=function(h,d,out){const b=snOf(h),sc=h.scars||0;base(h,d,out);if(snOf(h)<b)stat(h,'sn',b-snOf(h));if((h.scars||0)>sc)mom(h.name+' получает шрам тумана — навсегда.')}}
{const base=enter;enter=function(i){const c=G.cells[i];if(c&&!c.done&&!['camp','start','gate'].includes(c.t))stat(act(),'ex');base(i)}}
{const base=plotLog;plotLog=function(e,l){base(e,l);if(/^(dil|gate)-/.test(e.ep))mom(act().name+' решает за отряд: '+(e.title||'')+' — '+String(l||'').toLowerCase()+'.')}}
{const base=checkDown;checkDown=function(h){if(h.hp<=0)mom(h.name+': без сил, отряд несёт товарища в лагерь.');base(h)}}
function debriefHTML(E){const aw=Array.isArray(E.aw)?E.aw:[],ms=Array.isArray(E.mom)?E.mom:[],bl=Array.isArray(E.bonds)?E.bonds:[],cl=agClash(E.ag);if(!aw.length&&!ms.length)return'';
 return`<div class="agend"><h3 class="h3">Разбор экспедиции</h3>${aw.map(a=>`<p class="small"><b>${esc(a.name)}</b> — «${esc(a.t)}»: ${esc(a.d)}${a.v?' ('+(+a.v)+')':''}.</p>`).join('')}
 ${E.heroes.length>1&&E.trust!=null?`<p class="small mut">Доверие в отряде к концу пути: ${TRN(+E.trust||0)} (${E.trust>0?'+':''}${+E.trust||0}).</p>`:''}
 ${cl.length?cl.map(([a,b])=>`<p class="small"><b>Цели столкнулись:</b> «${esc(AG[a].n)}» и «${esc(AG[b].n)}» не могли исполниться обе.</p>`).join(''):''}
 ${ms.length?`<h3 class="h3">Ключевые моменты</h3><ol class="moms">${ms.map(m=>`<li><span class="mut">день ${+m.d||1}</span> ${esc(m.t)}</li>`).join('')}</ol>`:''}
 ${bl.length?`<h3 class="h3">Что их связывало</h3>${bl.map(b=>`<p class="small"><b>${esc(b.a)} → ${esc(b.b)}:</b> ${esc(b.x)}</p>`).join('')}`:''}</div>`}

/* ---------- чистка общего состояния ---------- */
function cleanParty(g){g.trust=int(g.trust,-3,3,0);g.group=g.group?1:0;g.diff=DIFFS[g.diff]?g.diff:'normal';g.cov=int(g.cov,0,1e5,0);g.tc=int(g.tc,0,999,0);
 const ids=new Set(g.heroes.map(h=>h.id));
 if(g.bond&&typeof g.bond==='object'&&Array.isArray(g.bond.p)){const p=g.bond.p.filter(x=>x&&ids.has(x.h)&&ids.has(x.t)).slice(0,4).map(x=>({h:x.h,t:x.t,q:+x.q>=100?100+int(x.q-100,0,BQF.length-1,0):int(x.q,0,BQ.length-1,0)})),a={};
  for(const x of p){const v=g.bond.a&&g.bond.a[x.h];if(v!=null)a[x.h]=int(v,0,2,0)}g.bond=p.length?{p,a}:null}else g.bond=null;
 const st={};if(g.st&&typeof g.st==='object')for(const id of ids){const s=g.st[id];if(s&&typeof s==='object'){st[id]={};for(const k of ['ok','bad','fx','ex','help','sn'])if(s[k])st[id][k]=int(s[k],0,999,0)}}g.st=st;
 g.mom=(Array.isArray(g.mom)?g.mom:[]).slice(-14).map(m=>({d:int(m&&m.d,1,999,1),t:String(m&&m.t||'').slice(0,160)}));
 const cnt=o=>{const r={};if(o&&typeof o==='object')for(const k of Object.keys(o).slice(0,20))if(/^\d+$/.test(k))r[k]=int(o[k],0,99,0);return r};g.fl=cnt(g.fl);g.fw=cnt(g.fw)}

/* ---------- статистика партий ---------- */
// обезличенно: длина, сложность, исход, дни, состав по призваниям, какие бои проигрывались
function statsSend(F){if(!NET_OK||!G)return;const body={res:F.res,len:F.len,diff:diffOf(),days:F.day,n:G.heroes.length,arch:G.heroes.map(h=>h.arch),lvl:G.heroes.map(h=>h.lvl),act:F.act,pages:F.pages,trust:trustOf(),seals:F.seals,online:online()?1:0,fl:G.fl||{},fw:G.fw||{},ag:(F.ag||[]).map(a=>a.ok?1:0)};
 fetch('/api/stats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(()=>{})}

/* ---------- живые кости ---------- */
const DSEEN=new Set(),DT0=Date.now();let FXA=null;
function fxCtx(){try{FXA=FXA||new (window.AudioContext||window.webkitAudioContext)();if(FXA.state==='suspended')FXA.resume();return FXA}catch(e){return null}}
function tick(t,f,len,vol){const a=fxCtx();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(vol||.06,a.currentTime+t);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+(len||.05));o.connect(g).connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+(len||.05)+.02)}
function diceFx(){document.querySelectorAll('.die[data-k]').forEach(el=>{const k=el.dataset.k;if(DSEEN.has(k))return;DSEEN.add(k);if(Date.now()-DT0<1500)return;
 const v=el.textContent,box=el.closest('.roll');if(box)box.classList.add('rolling');let n=0;
 for(let j=0;j<7;j++)tick(j*.075,300+Math.random()*500,.04,.05);
 const t=setInterval(()=>{if(!el.isConnected){clearInterval(t);if(box)box.classList.remove('rolling');return}el.textContent=1+Math.floor(Math.random()*6);if(++n>=8){clearInterval(t);el.textContent=v;if(box){box.classList.remove('rolling');box.classList.add('landed')}
  const ok=box&&box.querySelector('.ok');tick(0,ok?660:180,.18,.08);if(ok)tick(.12,880,.2,.07)}},75)})}
{const base=render;render=function(){base();try{diceFx()}catch(e){}}}

/* ---------- сигнал «Ваш ход» ---------- */
let TBLINK=null;
function turnSignal(){navigator.vibrate?.([90,60,90]);tick(0,660,.14,.09);tick(.16,880,.22,.09);
 if(!document.hidden)return;
 if(!TBLINK){const base=document.title;let on=0;TBLINK=setInterval(()=>{if(!document.hidden){clearInterval(TBLINK);TBLINK=null;document.title=base;return}document.title=(on^=1)?'● Ваш ход!':base},900)}
 if('Notification' in window&&Notification.permission==='granted'){const o={body:'Ваш ход в экспедиции.',tag:'tk-turn',renotify:true};
  try{(navigator.serviceWorker&&navigator.serviceWorker.getRegistration?navigator.serviceWorker.getRegistration():Promise.resolve(null)).then(r=>{if(r)r.showNotification('Туманный Компас',o);else new Notification('Туманный Компас',o)}).catch(()=>{})}catch(e){}}}
/* ---------- приложение на телефоне и уведомления при закрытой игре ---------- */
const PUSH_OK=NET_OK&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent),STANDALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let INSTALL=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTALL=e;if(UI.scr==='home')render()});
if(NET_OK&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').then(()=>{if(LS.get('tk.push',0)&&Notification.permission==='granted')pushOn(true)}).catch(()=>{});
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function pushOn(quiet){try{const reg=await navigator.serviceWorker.ready;if(Notification.permission!=='granted'){const p=await Notification.requestPermission();if(p!=='granted'){if(!quiet)toast('Уведомления запрещены в настройках браузера');return false}}
 const k=await (await fetch('/api/push/key')).json();let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(k.key)});
 const r=await fetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pid:NET.pid,sub:sub.toJSON()})});if(!r.ok)throw new Error('сервер не принял подписку');
 LS.set('tk.push',1);if(!quiet){toast('Готово: телефон напомнит, когда придёт ваш ход');render()}return true}catch(e){if(!quiet)toast('Не удалось включить уведомления: '+(e.message||e));return false}}
const notifAsk=()=>PUSH_OK&&!(LS.get('tk.push',0)&&Notification.permission==='granted')&&Notification.permission!=='denied';
function notifHTML(){if(IOS&&!STANDALONE&&NET_OK)return'<p class="small mut">Чтобы iPhone напоминал о вашем ходе, добавьте игру на экран «Домой»: «Поделиться» → «На экран Домой», и откройте её оттуда.</p>';
 return notifAsk()?'<div class="row"><button class="btn" data-a="notif">Напоминать о моём ходе</button><span class="small mut">уведомление придёт, даже если игра закрыта</span></div>':''}
function appHTML(){const inst=INSTALL&&!STANDALONE?'<button class="btn" data-a="install">Установить игру на телефон</button>':'';const n=notifHTML();if(!inst&&!n)return'';
 return`<section class="appbox">${inst?`<div class="row">${inst}<span class="small mut">своя иконка и полный экран</span></div>`:''}${n}<p class="small mut">Играть можно и не в один вечер: каждый ходит, когда удобно, а комната с партией ждёт две недели.</p></section>`}

/* ---------- вторая глава сезона ---------- */
// Со второй экспедиции сезона в долине ждёт сцена, которая выросла из прошлого исхода.
const CH2={win:9,lull:10,watch:11,escape:12};
function ch2Place(){const L=campLast(),k=CH2[L];if(k==null||!EP['dil-'+k])return;
 const cand=G.cells.map((c,i)=>c.t==='none'&&!c.wk&&!c.clue&&c.dil==null&&dist(i,G.start)>=2?i:-1).filter(i=>i>=0);if(!cand.length)return;
 const i=cand[Math.floor(Math.random()*cand.length)];Object.assign(G.cells[i],{t:'event',k:k%EVT.length,dil:k})}
Object.assign(EP,{
 'dil-9':{title:'Колодец, который стучит',tag:'Глава вторая · Тяжёлый выбор',start:'a',n:{
  a:{...V,x:'Там, где туман ушёл, в земле открылся колодец — гладкий, как горло. Из него тянет тёплым воздухом, и снизу доносится ровный стук, похожий на сердце. У края работает бригада Консорциума: бур, ящики со взрывчаткой, приказ «заглушить до зимы». Бригадир просит помочь заложить заряды. Рядом на камне сидит старый старатель: неделю назад его сын ушёл на стук, и рация до сих пор иногда зовёт отца с той стороны.',opts:[
   {l:'Помочь заложить заряды',go:'b'},{l:'Спуститься за сыном старика',s:'str',sk:'climb',dc:9,ok:'c',fail:'d'},{l:'Тайком перерезать провода',s:'agi',sk:'stealth',dc:8,ok:'e',fail:'f'}]},
  b:{x:'Взрыв обрушивает колодец. Стук стихает. Старик молча собирает вещи и уходит, не попрощавшись. Ночью рация на его волне в последний раз зовёт отца — и замолкает. Бригадир жмёт вам руку и пишет в отчёте ваши имена.',r:{xp:4,gold:4,sn:-2},rep:{comp:2,set:-2},done:1},
  c:{x:'Стены колодца тёплые и исписаны спиралями до самого дна, которого не видно. Сын старика сидит на уступе с открытыми глазами и слушает стук. Вы поднимаете его наверх. Он жив, но говорит только шёпотом и только одно: «Там внизу очень одиноко». Заряды бригада закладывает уже без вас.',r:{xp:5,hp:-2,sn:-2},rep:{set:2,v31:1},done:1},
  d:{x:'Верёвка проскальзывает, и вы долго висите над темнотой, прижавшись щекой к тёплому камню, и слушаете стук у самого уха. Когда вас вытаскивают, сына старика внизу уже не видно. С тех пор вы иногда замечаете, что отбиваете этот ритм пальцами.',r:{hp:-3,sn:-3},rep:{set:1},done:1},
  e:{x:'Провода перерезаны. Бригада ругается и уходит за новыми — неделя пути. Стук внизу продолжается. Никто не знает, что вы купили этой неделей: время для сына старика или время для того, что внизу.',r:{xp:4,sn:-1},rep:{comp:-2,set:1,v31:1},done:1},
  f:{x:'Вас ловят у проводов. Бригадир не поднимает шума. Он молча забирает у вас нож и долго смотрит в глаза: «У меня тоже есть дети. Я тоже хочу, чтобы они спали спокойно». Взрыв гремит к вечеру.',r:{hp:-1,sn:-2},rep:{comp:-2,set:-1},done:1}}},
 'dil-10':{title:'Повестка',tag:'Глава вторая · Тяжёлый выбор',start:'a',n:{
  a:{...V,x:'На фактории ждёт курьер Консорциума с повесткой: иск за сорванную экспедицию. Он предлагает сделку. Подпишите показания, что колыбельную у Врат пел один человек — проводник Матиас, который вёл вас туда. Тогда остальным иск простят. Матиас сидит в углу, всё слышит и молчит. У него трое детей и долг за лодку.',opts:[
   {l:'Подписать показания',go:'b'},{l:'Взять вину на весь отряд',go:'c'},{l:'Найти ошибку в бумагах',s:'mind',sk:'pers',dc:9,ok:'d',fail:'e'},{l:'Заплатить курьеру',cost:8,go:'f'}]},
  b:{x:'Матиаса увозят на базу в тот же вечер. Иск с вас снят, курьер даже извиняется за беспокойство. Старший сын Матиаса провожает катер до самого поворота реки, а потом долго смотрит на вас с причала.',r:{gold:3,sn:-3},rep:{comp:2,set:-3},done:1},
  c:{x:'Вы подписываете признание за весь отряд. Иск теперь висит над вами, и в каждой конторе Консорциума на вас смотрят как на должников. Матиас ничего не говорит. Утром в вашем рюкзаке лежит его карта тайных троп.',r:{reveal:5,xp:3},rep:{comp:-2,set:2},done:1},
  d:{x:'В повестке неверно указан номер экспедиции. Вы показываете это курьеру при свидетелях. Он бледнеет: такую бумагу нельзя вручать. Иск отложен — может быть, навсегда, а может быть, до первой ошибки уже с вашей стороны.',r:{xp:4},rep:{comp:-1,set:1},done:1},
  e:{x:'Курьер выслушивает вас и аккуратно записывает ваше имя в отдельную графу: «попытка давления на представителя». Матиас качает головой: «Зря вы. Теперь достанется всем».',r:{sn:-1},rep:{comp:-2},done:1},
  f:{x:'Деньги исчезают в кармане курьера, повестка — в печке. Все делают вид, что ничего не было. Матиас благодарит, но смотрит так, будто вы купили не его свободу, а свою.',r:{xp:2},rep:{set:1},done:1}}},
 'dil-11':{title:'Тёплый камень',tag:'Глава вторая · Тяжёлый выбор',start:'a',n:{
  a:{...V,x:()=>'У ручья лежит камень, тёплый, как ладонь. Если приложить к нему ухо, слышен голос с поста у Врат'+(wtName()?'. Вы узнаёте его сразу: '+wtName()+'':'')+'. Голос просит об одном: передать родным весть. Сказать правду — что с поста не возвращаются. Или солгать, что экспедиция затерялась, и пусть ждут. «Ожидание — тоже свет», — говорит камень. На том берегу стоит Безликий с фонарём и ждёт вашего ответа.',opts:[
   {l:'Сказать родным правду',go:'b'},{l:'Солгать: пусть ждут',go:'c'},{l:'Спросить камень, что внизу',s:'mind',sk:'lore',dc:9,ok:'d',fail:'e'}]},
  b:{x:'Правду выслушивают молча. Через месяц родные приходят к стене тумана с фонарём и стоят там всю ночь. Говорят, туман у стены в ту ночь поредел, будто кто-то с той стороны смотрел в ответ.',r:{xp:4,sn:-1},rep:{v31:2},done:1},
  c:{x:'Вы пишете письмо о пропавшей экспедиции и о том, что надежда есть. Родные ждут, ставят на стол лишнюю тарелку. Камень у ручья остывает, и голоса в нём больше нет. Безликий на том берегу гасит фонарь.',r:{xp:3,sn:-2},rep:{v31:-1,comp:1},done:1},
  d:{x:'Камень отвечает — долго, ровно, без интонаций. Внизу не зло, а голод: что-то очень большое и очень старое, которое помнит, как мир был тёплым. Часовые не держат его. Они его убаюкивают. Каждую ночь. Вы отнимаете ухо от камня и не можете вспомнить, сколько прошло времени.',r:{xp:6,sn:-2},rep:{v31:1},done:1},
  e:{x:'Голос обрывается на полуслове, и вместо него в камне начинается гул — низкий, на грани слуха. Он не прекращается и тогда, когда вы уходите от ручья. Он стихает только к утру.',r:{sn:-2,hp:-1},done:1}}},
 'dil-12':{title:'Записка на опоре',tag:'Глава вторая · Тяжёлый выбор',start:'a',n:{
  a:{...V,x:'На старом месте посадки гидроплана к опоре ножом приколота записка: «Вы улетели. Мы остались». Подписи нет. Через час из тумана выходит Хелена, повариха из прошлого лагеря: в тот раз ей не хватило места на борту. Она живая, худая и очень злая. Она хочет одного: чтобы вы бросили экспедицию и отвели её к стене прямо сейчас.',opts:[
   {l:'Заплатить старателю, чтобы отвёл её',cost:5,go:'b'},{l:'Взять её с собой в экспедицию',go:'c'},{l:'Отказать',go:'d'}]},
  b:{x:'Старатель берёт деньги и обещает довести её до стены. Хелена уходит не оглядываясь. Через неделю по рации приходит короткое: «Дошла. Не прощаю. Но дошла».',r:{xp:3,sn:1},rep:{set:1},done:1},
  c:{x:'Хелена идёт с отрядом. Готовит, молчит, считает дни на прикладе старого ружья. Где-то она достаёт керосин, о котором вы не спрашиваете. По ночам она сидит у огня спиной к палаткам и смотрит в туман, как часовой.',r:{oil:2,sn:-1},rep:{set:1,comp:-1},done:1},
  d:{x:'«Я так и знала», — говорит Хелена и уходит в туман одна. Через несколько ночей кто-то ходит вокруг ваших палаток. Шаги останавливаются у каждой — и идут дальше.',r:{sn:-2},rep:{set:-2},done:1}}}});

/* ---------- отряд идёт вместе ---------- */
// В новых экспедициях (G.group) весь отряд стоит на одной клетке: в свой ход игрок решает, куда идёт группа,
// и что исследовать. Позиция ходящего после каждого действия переносится на всех.
const grouped=()=>!!(G&&G.group&&G.heroes.length>1);
function groupSync(){if(!grouped()||G.fin)return;const a=act();for(const h of G.heroes)if(h!==a){h.pos=a.pos;h.prev=a.prev;h.map=a.map}}
{const base=commit;commit=function(start){try{groupSync()}catch(e){}base(start)}}
// без сил: товарищи выхаживают героя на месте, а не отправляют одного в лагерь
{const base=checkDown;checkDown=function(h){if(!grouped()||h.hp>0)return base(h);if(h.hp<=0)mom(h.name+': без сил, отряд несёт товарища дальше на руках.');
 h.hp=Math.ceil(hpMax(h)/2);const g=Math.min(2,h.gold);h.gold-=g;h.gain.gold-=g;const o=[];snAdd(h,-1,o);log(h.name+' без сил: отряд выхаживает товарища на привале (−'+g+' золота, −1 рассудок).');toast(h.name+' без сил — отряд выхаживает')}}
// трудная местность: проводник с навыком ведёт всех; иначе платит каждый, у кого нет снаряжения
{const base=hazEnter;hazEnter=function(h,i){if(!grouped())return base(h,i);const c=G.cells[i],Z=hazOf(c);if(!Z||['start','camp','gate'].includes(c.t))return false;
 const guide=G.heroes.find(x=>skillOf(x,Z.sk)>=1);if(guide){if(!hazSafe(h,Z))log(guide.name+' ведёт отряд через трудную местность.');return false}
 const hurt=G.heroes.filter(x=>!Z.it.some(id=>hasBase(x,id)));if(!hurt.length)return false;
 const parts=hurt.map(x=>{const out=apply(x,Z.r);return x.name+': '+out.map(o=>o.t).join(', ')});log(Z.x+' '+parts.join('; ')+'.');toast(TER[c.tr].n+' — '+parts.join('; '));
 let down=false;for(const x of hurt)if(x.hp<=0){checkDown(x);if(x===h)down=true}if(down){actDone();return true}return false}}
