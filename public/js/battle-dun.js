// Туманный Компас — бой внутри партии: на карте и в лабиринтах. Бой остаётся G.fight (награды, контракты, телевизор, сеть), а его ход — G.fight.b2.
// G.fight.b2x — последнее событие {seq, t, …}: по нему остальные телефоны повторяют анимацию. Ход врага считается сразу и целиком,
// а показывается по копии «до» (b2x.from): случайность берётся из зерна боя, поэтому у всех получается одно и то же.
// По сети герои ходят по очереди, на одном телефоне — в любом порядке. В бою здоровье вдвое крупнее, чем на карте (B2.HP).

/* ---------- начало боя ---------- */
// f — только что созданный бой: его состояния (алтари, засада, тревога, трещина в отряде) переносим на новые правила.
// D — лабиринт; без него это бой на карте: угрозу даёт номер экспедиции, а сложность, условие года и прошлый исход — поправку mul
const b2mul=()=>DIFFS[diffOf()].foe*(G.camp&&G.camp.hard?1.15:1)*(yrOf()==='restless'?1.15:1);
function b2join(f,D){const L=f.pi.map((_,p)=>fhOf(f,p)),st={},c=G.cells[f.cell]||{},z=!D&&c.ez&&c.ez.k===f.k?c.ez:null;L.forEach(h=>st[h.id]=b2sty(h));
 if(z&&z.e)f.el=1;
 const B=b2new(L,f.k,0,st,D?{th:thrDep(D.d),dep:D.d,el:f.el,str:dmod(D,'strong')?1:0,swarm:dmod(D,'swarm')?1:0}:{camp:1,th:thrNow(),el:f.el,swarm:f.lair?1:0,mul:b2mul()}),M=B.es[0];B.id=rid();if(!D)B.mod=B2MOD[f.mod]?f.mod:'';
 // раны с прошлого раза: доля здоровья; у боя, начатого по старым правилам, — доля целых зон
 {let r=1;if(z&&z.b)r=z.v[0]/100;else if(f.foe&&f.zm){let v=0,m=0;f.foe.z.forEach((q,j)=>{v+=q.done?0:q.v;m+=f.zm[j]||0});if(m)r=v/m*(f.ph===2?.45:1)}if(r<1){M.hp=Math.max(1,Math.round(M.hp*r));if(z)fl(f,'Враг ещё не оправился от прошлого боя.')}}
 if(!D&&f.k===BOSS){if(L.some(h=>h.title==='priest')){M.hp=Math.max(1,Math.round(M.hp*.85));fl(f,'Жрец Тумана усыпляет сердце Стража: здоровья меньше на 15%.')}
  if(L.some(h=>hasKey(h))){M.rule='';delete M.ht;fl(f,'Ключ Спящего держит Стража в полусне: «Пробуждение» не действует.')}}
 B.hs.forEach((H,p)=>{const h=L[p],m=f.ps[p].st;if(f.ps[p].dn||h.hp<=0){H.dn=1;H.hp=0;H.hand=[];return}H.hp=Math.max(1,Math.min(H.max,h.hp*B2.HP));H.pow+=(m.fury||0)*2;H.sh+=Math.round((f.ps[p].block||0)*1.2);H.st.regen+=m.regen||0;if(m.weak)H.st.weak=1;if(m.vuln)H.st.vuln=1;
  // бодрость: с полной выносливостью инициативы на одну больше; каждый бой её тратит
  if((h.sta||0)>=staMax(h))H.ini++;h.sta=Math.max(0,(h.sta||0)-1)});
 {const al=b2live(B.hs);if(al.length&&B.hs[B.cur].dn)B.cur=al[0];B.es.forEach(E=>{if(al.length&&!al.includes(E.tg))E.tg=al[0]})}
 f.b2=B;f.b2x={seq:0,t:'new'};f.cur=B.cur;f.adds=[];f.ul=null;f.sta=null;f.ph=1;f.talk=f.talk||0}
// бой на карте: старая заготовка собирается молча, показываем и отправляем уже новый бой. В лабиринте это делает dunFight
{const base=startFight;startFight=function(i,k){if(G&&G.dun)return base(i,k);const c0=commit,r0=render;commit=render=()=>{};try{base(i,k)}finally{commit=c0;render=r0}if(!G.fight)return;b2join(G.fight,null);commit();render()}}
// бой, начатый до обновления, переходит на новые правила у того, чей сейчас ход
{const base=renderCore;renderCore=function(){const f=G&&G.fight;if(f&&!f.b2&&!f.over&&UI.scr==='game'&&!UI.tv&&myTurn())try{b2join(f,G.dun||null);commit()}catch(e){console.warn('бой:',e)}base()}}
// итог каждого действия — героям партии; конец боя — старыми правилами наград
function b2sync(f){const B=f.b2;B.hs.forEach((H,p)=>{const h=fhOf(f,p);if(B.ph==='win'&&!H.dn&&H.st.regen){H.hp=Math.min(H.max,H.hp+H.st.regen*(H.st.regen+1)/2);H.st.regen=0}
  h.hp=H.dn?0:Math.max(1,Math.min(hpMax(h),Math.ceil(H.hp/B2.HP)));f.ps[p].dn=H.dn?1:0;f.ps[p].st.regen=0});f.cur=B.cur;f.round=B.r;if(f.over)return;
 if(B.ph==='win'){winFight(f,act(),[],0);if(f.k!==BOSS)f.log[0]='Враг повержен. Обыщите место боя.'}else if(B.ph==='lose'){f.over='lose';fightLost(f,act());f.res={chips:[{t:f.pi.length>1?'Отряд без сил':'Вы без сил',c:'b'}]};fl(f,f.pi.length>1?'Отряд теряет силы.':'Вы теряете силы.')}}
function b2push(S,x){const f=G.fight;if(!f||!f.b2)return;b2sync(f);f.b2x={...x,seq:((f.b2x&&f.b2x.seq)|0)+1};S.seq=f.b2x.seq;S.mine=myFight();commit()}

/* ---------- экран ---------- */
// состояние экрана: в партии бой берём из G, в «Пробном бою» — из UI.b2
function b2S(){if(UI.scr==='b2')return UI.b2;const f=UI.scr==='game'&&G&&G.fight,B=f&&f.b2;if(!B){if(UI.b2&&UI.b2.g)UI.b2=null;return null}
 let S=UI.b2;if(!S||!S.g||S.key!==B.id)S=UI.b2={g:1,key:B.id,B,sel:null,t:0,busy:0,info:null,hp:{},fresh:1,seq:0,mine:false};
 if(!S.busy&&S.B!==B){S.B=B;S.sel=null;S.q=0}return S}
const b2mine=S=>!!S&&(!S.g||(!UI.tv&&myFight()&&(!online()||connected())));
const b2alive=S=>UI.b2===S&&(S.g?UI.scr==='game'&&!!(G&&G.fight&&G.fight.b2&&G.fight.b2.id===S.key):UI.scr===(S.d?'duel':'b2'));
// кто смотрел карту, того зовём обратно, как только пришла его очередь
{const base=curSheet;curSheet=function(){if(UI.hideFight&&G&&G.fight&&!UI.tv&&myFight())UI.hideFight=null;const s=base();return s&&s.kind==='fight'&&b2S()?{kind:'b2'}:s}}
// после отрисовки: вступление, след полосок и повтор чужого хода
function b2seen(){const S=b2S();if(!S||!document.querySelector('#sheet .b2'))return;b2lag();const x=G.fight.b2x||{seq:0};if(S.fresh){S.fresh=0;S.seq=x.seq;S.mine=myFight();if(!x.seq){try{sfxLoad()}catch(e){}b2intro()}return}
 if(S.busy)return;const m=myFight();if(x.seq!==S.seq){S.seq=x.seq;if(x.t==='card'&&CARDS[x.id]){const lead=b2throw(x.id,x.tg,x.i,x.bst);if(x.bst)b2cap('Усилено ♦','brk',350,1300);b2fx(x.ev||[],lead)}else if(x.t==='foe'&&x.from){b2showFoe(S,JSON.parse(JSON.stringify(x.from)));return}else{if(x.t==='talk')b2talkCap(x);if(x.ev)b2fx(x.ev)}}
 if(online()&&m&&!S.mine&&!UI.tv){toast('Ваш ход в бою!');turnSignal()}S.mine=m}
{const base=runFx;runFx=function(){if(G&&G.fight&&G.fight.b2){b2seen();return}base()}}
// конец боя: добыча, карты в колоду и «Дальше» — как в обычном бою
function b2resHTML(){const s=fightHTML(),i=s.indexOf('<div class="fres">');const t=i<0?'':s.slice(i,-6);return G.dun?t.replace(/<button class="btn" data-a="fmore">.*?<\/button>/,''):t}
const b2wait4=S=>{const f=G.fight,h=fh(f);return`<p class="small mut b2wt4">Ходит ${esc(h.name)}${online()&&!(NET.online||[]).includes(h.pid)?' — не в сети'+(act()!==h?', за него сыграет '+esc(act().name):''):''}.${f.pi.some(i=>G.heroes[i]&&G.heroes[i].pid===NET.pid)&&!UI.tv?' Карты на руке видны и вам — советуйте.':''}</p>${G.dun?dunTakeHTML():'<button class="btn" data-a="hidefight" style="width:100%">Смотреть карту</button>'}`};

/* ---------- стиль — в первый ход ---------- */
const b2canSty=(S)=>{const U=S.B.hs[S.B.cur];return b2mine(S)&&S.g&&S.B.ph==='me'&&S.B.r===1&&!U.pl&&!U.ic};
A.b2swt=d=>{const S=b2idle();if(!S||!b2canSty(S)||!B2STY[d.v])return;const U=S.B.hs[S.B.cur];if(U.sty!==d.v){U.ini+=(d.v==='even'?1:0)-(U.sty==='even'?1:0);U.sty=d.v;const m=LS.get('tk.b2s',{})||{};m[U.id]=d.v;LS.set('tk.b2s',m);const h=G.heroes.find(x=>x.id===U.id);if(h)h.b2s=d.v;b2push(S,{t:'sty'})}render()};NORENDER.add('b2swt');

/* ---------- разговор вместо боя ---------- */
// людей, мертвецов и Безликих можно уговорить: раз за ход героя, за B2TALK заряда. Удача ослабляет врага, нужное число удач — мир
const B2TALK=2,b2canTalk=S=>!!(S&&S.g&&G.fight&&!G.dun&&S.B.ph==='me'&&canTalk(G.fight)),b2talkP=()=>{const f=G.fight,h=fh(f);return Math.round(Math.max(0,Math.min(6,7-(talkDc(f)-talkB(f,h))))/6*100)};
function b2talkCap(x){b2cap('<small>'+(x.ok?'Слова доходят':'Слова не доходят')+'</small>'+esc(String(G.fight&&G.fight.log[0]||'').replace(/^Кубик \d+, итог -?\d+ из \d+\. | \(\d из \d\)$/g,'').slice(0,130)),x.ok?'big stc':'big warn',0,2600)}
A.b2talk=()=>{const S=b2mov();if(!b2canTalk(S))return;const B=S.B,f=G.fight,h=fh(f),U=B.hs[B.cur];if(U.en<B2TALK||U.tk)return;U.en-=B2TALK;U.tk=1;S.sel=null;S.info=null;
 const T=TALK_T[TALKF[f.k]],roll=1+Math.floor(Math.random()*6),v=roll+talkB(f,h),dc=talkDc(f),ok=v>=dc,ev=[];
 if(ok){f.talk=(f.talk||0)+1;b2add(B.es[0],'weak',1,ev,'e0');fl(f,'Кубик '+roll+', итог '+v+' из '+dc+'. '+T[0]+' ('+f.talk+' из '+talkNeed(f)+')');if(f.talk>=talkNeed(f)){peaceFight(f,h,T[2]);B.ph='win'}}
 else{snAdd(h,-1,null);fl(f,'Кубик '+roll+', итог '+v+' из '+dc+'. '+T[1]+' Рассудок −1.')}
 const x={t:'talk',ok:ok?1:0,ev};b2push(S,x);render();if(B.ph==='win'){try{fanfare('peace')}catch(e){}}else{b2talkCap(x);b2fx(ev)}};NORENDER.add('b2talk');
const b2talkHTML=S=>{if(!b2canTalk(S)||!b2mine(S))return'';const f=G.fight,U=S.B.hs[S.B.cur];return`<button class="btn talkb b2tk" data-a="b2talk" ${U.en>=B2TALK&&!U.tk?'':'disabled'}>Договориться · ${B2TALK} заряда · шанс ${b2talkP()}%<small>${U.tk?'в этот ход вы уже говорили':'удач '+(f.talk||0)+' из '+talkNeed(f)+'; промах стоит 1 рассудка'}</small></button>`};

/* ---------- подготовка к бою ---------- */
// перед боссом кампании сцена с выбором открыта: какой босс ждёт (или null)
function b2gate(){const E=G&&!G.dun&&!G.fight&&G.enc,e=E&&E.e;if(!e)return null;if(e.ep){const n=epNode(e),o=n&&(n.opts||[]).find(o=>o.fight!=null&&b2lord(o.fight));return o?o.fight:null}
 return e.phase==='pick'&&(e.opts||[]).some(o=>o.boss)?BOSS:null}
// вещи и колоду меняет владелец героя (на одном телефоне — за всех) в любом месте лабиринта, кроме боя, и на пороге босса кампании
const prepZone=()=>!!(G&&!G.fight&&(G.dun||b2gate()!=null));
const dunPrep=h=>!!(prepZone()&&h&&(G.dun?G.dun.pi.includes(G.heroes.indexOf(h)):here(h))&&(!online()||(h.pid===NET.pid&&connected()))&&!UI.tv);
{const base=deckEdit;deckEdit=function(h){return UI.scr==='game'&&prepZone()?dunPrep(h):base(h)}}
{const base=gearDo;gearDo=function(fn){const S=UI.sheet;if(S&&S.kind==='bag'&&prepZone()){const h=(S.hid&&G.heroes.find(x=>x.id===S.hid))||act();if(dunPrep(h)&&fn(h)){h.hp=Math.min(h.hp,hpMax(h));commit()}return}return base(fn)}}
{const base=dunHTML;dunHTML=function(){let s=base();const D=G.dun,r=D.r[D.p],door=D.st==='go'&&D.ev&&D.ev.ph==='pick'&&r&&r.t==='boss'&&!r.d,k=(D.st==='gate'&&D.g==='boss')||door?dunBoss(D):null;
 if(k==null)return s;const box=b2scout(k,1)+dunHs(D).map(h=>`<div class="b2sty"><b>${esc(h.name)}</b>${b2kit(h,k,dunPrep(h)?'dun':'no')}</div>`).join('');
 return door?s.replace('<div class="opts">',box+'<div class="opts">'):s.replace('<p class="small mut">Каждая новая комната',box+'<p class="small mut">Каждая новая комната')}}

// разведка босса кампании — прямо в сцене, где решают, драться ли
{const base=sheetHTML;sheetHTML=function(S){const s=base(S);if(!S||S.kind!=='enc')return s;const k=b2gate();if(k==null)return s;
 const box='<h3 class="h3">Разведка</h3>'+b2scout(k,1)+G.heroes.filter(h=>here(h)&&h.hp>0).map(h=>`<div class="b2sty"><b>${esc(h.name)}</b>${b2kit(h,k,dunPrep(h)?'dun':'no')}</div>`).join(''),i=s.indexOf('<div class="opts">');return i<0?s+box:s.slice(0,i)+box+s.slice(i)}}
// коротко о враге на карте: чем бьёт и чего боится
const b2peek=k=>{const f=b2fel(k);return' Бьёт: '+B2EL[f[0]][0]+' '+B2EL[f[0]][1]+(f[1]?', слаб к: '+B2EL[f[1]][0]+' '+B2EL[f[1]][1]:'')+'.'};

/* ---------- приём чужого состояния ---------- */
// бой приходит по сети: числа — числа, строки — без разметки, карты и правила — только известные
function cleanB2(B){if(!B||typeof B!=='object'||!Array.isArray(B.hs)||!Array.isArray(B.es)||!B.hs.length||!B.es.length)return null;
 const n=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):d},s=(v,m)=>String(v==null?'':v).replace(/[<>&"'`\\]/g,'').slice(0,m||60),cards=(a,m)=>(Array.isArray(a)?a:[]).filter(x=>typeof x==='string'&&CARDS[x]).slice(0,m||90),ints=a=>(Array.isArray(a)?a:[]).slice(0,12).map(x=>n(x,0,20,0)),el=(v,d)=>B2EL[v]?v:d;
 const st=o=>{const r=b2st0();for(const k in r)r[k]=n(o&&o[k],0,99,0);return r},mv=a=>{const M=(Array.isArray(a)?a:[]).slice(0,8).filter(m=>m&&typeof m==='object').map(m=>({i:['hit','guard','ult','wind'].includes(m.i)?m.i:'hit',n:s(m.n),v:n(m.v,0,9999,0),sh:n(m.sh,0,9999,0),heal:n(m.heal,0,9999,0),weak:n(m.weak,0,3,0),vuln:n(m.vuln,0,3,0),all:m.all?1:0,...(m.wound&&B2BT[m.wt]?{wound:n(m.wound,0,30,0),wt:m.wt}:{})}));return M.length?M:[{i:'hit',n:'Удар',v:3}]};
 const dmc=a=>Array.isArray(a)&&a[0]?[n(a[0],0,9,0),n(a[1],0,50,0)]:null;
 const emk=v=>v==='any'||B2ELS.includes(v);
 const bm=a=>(Array.isArray(a)?a:[]).slice(0,4).filter(Array.isArray).map(x=>[n(x[0],1,9,1),n(x[1],0,999,0)]);
 const wl=W=>W&&typeof W==='object'&&B2WL[W.k]&&W.hp>0?{k:W.k,hp:n(W.hp,1,999,1),max:n(W.max,1,999,1),v:n(W.v,0,99,0),n:n(W.n,1,9,1)}:null;
 const foe=(E,sub)=>{E=E&&typeof E==='object'?E:{};const max=n(E.max!=null?E.max:E.hp,1,99999,1),o={name:s(E.name),art:s(E.art,40),hp:n(E.hp,0,max,max),max,mv:mv(E.mv),el:el(E.el,'steel'),wk:el(E.wk,''),rs:el(E.rs,''),add:E.add?1:0};if(sub)return o;
  Object.assign(o,{sh:n(E.sh,0,99999,0),st:st(E.st),pow:n(E.pow,0,9999,0),mi:n(E.mi,0,9999,0),tg:n(E.tg,0,3,0),dn:E.dn?1:0,im:n(E.im,0,9,0)});if(!E.add)Object.assign(o,{boss:E.boss?1:0,rule:B2RULE[E.rule]?E.rule:'',r2:B2RULE[E.r2]?E.r2:'',nm:E.nm?1:0,ph:n(E.ph,0,2,0),el1:E.el1?1:0});
  for(const k of ['gd','ht','hk','hurt','th'])if(E[k]!=null)o[k]=n(E[k],0,99999,0);if(wl(E.wall))o.wall=wl(E.wall);if(E.wsp&&B2WL[E.wsp.k])o.wsp={k:E.wsp.k,hp:n(E.wsp.hp,1,999,1),v:n(E.wsp.v,0,99,0),c:n(E.wsp.c,0,9,0)};if(E.bm)o.bm=bm(E.bm);if(E.dm)o.dm=dmc(E.dm);if(E.raised)o.raised=1;if(E.nw)o.nw=1;if(emk(E.em))o.em=E.em;if(E.p2)o.p2={n:s(E.p2.n),mv:mv(E.p2.mv)};if(E.sm)o.sm=foe(E.sm,1);return o};
 const hs=B.hs.slice(0,4).map(H=>{H=H&&typeof H==='object'?H:{};const max=n(H.max,1,9999,1),res={},b={};for(const k in B2EL){const v=+(H.res&&H.res[k]);if(v>0)res[k]=Math.min(B2EM.cap,v)}ST.forEach(k=>b[k]=n(H.b&&H.b[k],0,60,0));
  const o={id:s(H.id,40),name:s(H.name,18),arch:ARCH[H.arch]?H.arch:Object.keys(ARCH)[0],color:col(H.color),hp:n(H.hp,0,max,max),max,st:st(H.st),sty:B2STY[H.sty]?H.sty:'even',wel:el(H.wel,''),res,b,fz:ints(H.fz),cat:cards(H.cat,300),draw:cards(H.draw),hand:cards(H.hand,B2.HMAX),disc:cards(H.disc)};
  for(const[k,m]of [['sh',9999],['pow',999],['en',30],['pl',99],['dn',1],['hold',1],['ini',9],['dd',9],['de',1],['ic',1],['nh',1],['fr',1],['fw',1],['fv',1],['tk',1],['end',1],['ix',3],['wrd',3],['ec',1],['thr',99],['trp',30],['sv',1],['nfz',3],['rf',1],['chp',1],['h0',9999],['h1',9999]])o[k]=n(H[k],0,m,0);if(H.dm)o.dm=dmc(H.dm);for(const[k,m]of [['lk',1],['env',9],['shb',200],['hlb',1],['pk',3],['dis',9],['ctl',1],['ach',1],['egg',1],['mull',1],['rxn',9],['rspn',3],['ovr',1],['wdr',1],['kin',KN.MAX],['par',99],['prd',1],['prn',1],['rsx',1],['sil',1],['sln',1],['spc',20]])if(H[k])o[k]=n(H[k],0,m,0);const kw=(a,m)=>(Array.isArray(a)?a:[]).filter(x=>typeof x==='string'&&/^[a-z]{2,8}$/.test(x)).slice(0,m);o.tg=kw(H.tg,14);o.seal=kw(H.seal,2).filter(x=>B2SEAL[x]);
  o.sec=(Array.isArray(H.sec)?H.sec:[]).filter(x=>Array.isArray(x)&&CARDS[x[0]]&&CARDS[x[0]].b2&&CARDS[x[0]].b2.sec).slice(0,3).map(x=>[x[0],n(x[1],0,3,0)]);if(Array.isArray(H.chn)&&CARDS[H.chn[0]])o.chn=[H.chn[0],n(H.chn[1],0,1,0),n(H.chn[2],0,5,0)];o.nx=n(H.nx,-3,9,0);if(H.bm)o.bm=bm(H.bm);if(wl(H.wall))o.wall=wl(H.wall);if(H.px&&typeof H.px==='object'){o.px={};for(const k in B2PX)if(H.px[k]>0)o.px[k]=n(H.px[k],0,B2PX[k].cap,0)}if(H.cir&&typeof H.cir==='object'){o.cir={};for(const k of B2CIRK)if(H.cir[k])o.cir[k]=n(H.cir[k],0,9,0)}if(emk(H.em))o.em=H.em;return o});
 const pet=P=>{if(!P||typeof P!=='object')return undefined;const max=n(P.max,1,9999,1);return{name:s(P.name),art:s(P.art,40),el:el(P.el,'steel'),hp:n(P.hp,0,max,max),max,atk:n(P.atk,0,999,1),wound:n(P.wound,0,99,0),weak:n(P.weak,0,3,0),heal:n(P.heal,0,99,0),sh:n(P.sh,0,9999,0),st:st(P.st),pow:n(P.pow,0,999,0),gr:n(P.gr,0,9,0),arm:n(P.arm,0,99,0),ch:n(P.ch,0,3,0),grd:n(P.grd,0,2,0),em:emk(P.em)?P.em:'',ls:n(P.ls,0,100,0),gone:P.gone?1:0,g:Object.fromEntries(B2PG.filter(k=>P.g&&P.g[k]>0).map(k=>[k,n(P.g[k],0,999,0)])),dn:P.dn?1:0,nw:P.nw?1:0,add:1}};
 const pets=H=>(Array.isArray(H.pets)?H.pets:H.pet?[H.pet]:[]).slice(0,B2PN).map(pet).filter(Boolean);
 hs.forEach((o,i)=>{const H=B.hs[i]||{},L=pets(H);if(L.length)o.pets=L;if(H.pf!=null)o.pf=n(H.pf,0,2,0);const q=pet(H.lp);if(q)o.lp=q});
 return{F:B.F&&B2FD[B.F.k]?{k:B.F.k,n:n(B.F.n,0,40,0),x:B.F.x?1:0,p:n(B.F.p,0,20,0)}:{},...(B.egg?{egg:1}:{}),...(Array.isArray(B.H)?{H:b2logClean(B.H)}:{}),...(Array.isArray(B.fev)?{fev:cleanB2x({t:'ch',ev:B.fev}).ev}:{}),...(pets(B).length?{pets:pets(B)}:{}),...(B.pf!=null?{pf:n(B.pf,0,2,0)}:{}),...(pet(B.lp)?{lp:pet(B.lp)}:{}),...(B.sk>1?{sk:Math.min(B2SK.max,Math.round(+B.sk*100)/100)}:{}),...(wl(B.wall)?{wall:wl(B.wall)}:{}),id:s(B.id,40),k:n(B.k,0,FOES.length-1,0),L:n(B.L,1,99,1),r:n(B.r,1,999,1),ph:['me','foe','win','lose'].includes(B.ph)?B.ph:'me',cur:n(B.cur,0,hs.length-1,0),seq:0,sd:n(B.sd,-2147483648,2147483647,1),mod:B2MOD[B.mod]?B.mod:'',hs,es:B.es.slice(0,5).map(E=>foe(E))}}
const B2EV=['dmg','sh','heal','wound','weak','vuln','stun','regen','en','pow','come','form','dead','flee','gaze','wake','hot','cool','skip','wind','immune','call','bite','clr','ward','wblk','brk','nx','unb','grow','boom','bomb','coin','dice','echo','thr','trap','saved','ret','ice','drn','stolen','swap','pick','doom','doomed','refl','rfon','chp','raise','field','fdend','secret','hide','chn','release','broken','miss','zap','eng','arc','evo','deep','egg','pulse','mull','block','mark','react','circle','resp','countered','wall','wdead','wfix','wtake','wleap','wfoil','kin','kout','parry','pary','stance','sil','uncir','fresh','sweep'];
function cleanB2x(x){if(!x||typeof x!=='object')return{seq:0,t:'new'};const n=v=>Math.max(0,Math.min(99999,Math.round(+v)||0)),o={seq:n(x.seq),t:['card','foe','ch','sty','pass','talk','new'].includes(x.t)?x.t:'sty'};
 if(o.t==='talk')o.ok=x.ok?1:0;
 if(o.t==='card'){if(!CARDS[x.id])return{seq:o.seq,t:'sty'};o.id=x.id;o.tg=/^(foe|m\d|we|wp|[ap]\d)$/.test(x.tg)?x.tg:'foe';o.i=Math.min(3,n(x.i));o.bst=x.bst?1:0}
 if(o.t==='foe'){o.from=cleanB2(x.from);if(!o.from)return{seq:o.seq,t:'sty'}}
 if(Array.isArray(x.ev))o.ev=x.ev.slice(0,80).filter(e=>e&&/^[ehmw]\d$/.test(e.w)&&B2EV.includes(e.t)).map(e=>{const q={w:e.w,t:e.t,v:n(e.v),b:n(e.b)};for(const k of ['wk','rs','mir','wd','st'])if(e[k])q[k]=n(e[k]);return q});return o}

/* ---------- карты вне боя ---------- */
// цена и действие карты показаны так, как она сработает в бою
{const base=cardHTML;cardHTML=function(id,k,h,f,can,sel){let s=base(id,k,h,f,can,sel);const c=!f&&b2card(id);if(!c)return s;if(CARDS[id].leg)s=s.replace('class="card2 ','class="card2 leg ').replace('<b>','<span class="lgt">✦ легенда</span><b>');const el=(c.dmg||c.wound)&&c.el!=='steel'?B2EL[c.el][0]+' ':'';
 return s.replace(/aria-label="[^"]*"/,'aria-label="'+esc(c.n+', цена '+c.c+'. '+b2words(c))+'"').replace(/<span class="cc"[^>]*>[^<]*<\/span>/,'<span class="cc" title="Цена в зарядах">'+c.c+'</span>').replace(/<span class="ctx">[\s\S]*?<\/span>/,'<span class="ctx">'+el+esc(b2words(c))+'</span>')}}
{const base=deckHTML;deckHTML=function(id){return base(id).replace('<div class="dkhead">','<p class="small mut">В бою будут ровно эти карты. Обычные вещи карт не дают — только характеристики, стихию и защиту.</p><div class="dkhead">')}}
// карточка героя: колода и что дают характеристики
deckLine=function(h){const n={};b2deck(h).forEach(id=>n[id]=(n[id]||0)+1);const rs=dkRes(h).length,s=k=>Math.max(0,eff(h,k)-2),L=[],bb=Object.fromEntries(ST.map(q=>[q,s(q)]));
 return`<h3 class="h3">Характеристики в бою</h3>${b2statHTML(bb,0)}<h3 class="h3">Колода боя · ${b2deck(h).length}${rs?' · в запасе '+rs:''}</h3>${b2kit(h,null,'no')}<div class="hand2 mini">${Object.keys(n).map(id=>cardHTML(id,0,h,null,false).replace('<b>',n[id]>1?`<span class="cn">×${n[id]}</span><b>`:'<b>')).join('')}</div>
 <button class="btn" data-a="deck" data-id="${h.id}" style="margin:6px 0 10px">${deckEdit(h)?'Собрать колоду':'Колода и запас'}</button><p class="small mut">В руке 5 карт, заряд растёт с 2 до 4 за ход, трижды за бой карту можно усилить инициативой. ${L.length?'Сильнее обычного: '+L.join(', ')+'. ':''}Оружие с особым свойством меняет стихию ударов, остальная одежда защищает от стихий. С полной выносливостью (⚡) бой начинается с лишней инициативой.</p>`};

/* ---------- ведущий вышел из сети ---------- */
const dunLost=()=>!!(G&&G.dun&&online()&&connected()&&!UI.tv&&act().pid!==NET.pid&&!(NET.online||[]).includes(act().pid)&&G.dun.pi.some(i=>G.heroes[i]&&G.heroes[i].pid===NET.pid));
const dunTakeHTML=()=>dunLost()?`<button class="btn pri" data-a="dtake" style="width:100%;margin-top:8px">${esc(act().name)} не в сети · вести дальше самому</button>`:'';
A.dtake=()=>{if(!dunLost())return;const n=act().name,i=G.heroes.findIndex(x=>x.pid===NET.pid);G.turn=i;dunLog(G.dun,G.heroes[i].name+' ведёт вместо '+n+'.');commit();render()};NORENDER.add('dtake');
{const base=dunHTML;dunHTML=function(){return base()+dunTakeHTML()}}
