// Туманный Компас — новый бой внутри партии: лабиринты. Бой остаётся G.fight (награды, контракты, телевизор, сеть), а его ход — G.fight.b2.
// G.fight.b2x — последнее событие {seq, t, …}: по нему остальные телефоны повторяют анимацию. Ход врага считается сразу и целиком,
// а показывается по копии «до» (b2x.from): случайность берётся из зерна боя, поэтому у всех получается одно и то же.
// По сети герои ходят по очереди, на одном телефоне — в любом порядке. В бою здоровье вдвое крупнее, чем на карте (B2.HP).

/* ---------- начало боя ---------- */
// f — только что созданный бой: его состояния (алтари, засада, тревога, трещина в отряде) переносим на новые правила
function b2join(f,D){const L=f.pi.map((_,p)=>fhOf(f,p)),t=thrDep(D.d),st={};L.forEach(h=>st[h.id]=b2sty(h));
 const B=b2new(L,f.k,0,st,{th:t,dep:D.d,el:f.el,str:dmod(D,'strong')?1:0,swarm:dmod(D,'swarm')?1:0});B.id=rid();
 B.hs.forEach((H,p)=>{const h=L[p],m=f.ps[p].st;H.hp=Math.max(1,Math.min(H.max,h.hp*B2.HP));H.pow+=(m.fury||0)*2;H.sh+=Math.round((f.ps[p].block||0)*1.2);H.st.regen+=m.regen||0;if(m.weak)H.st.weak=1;if(m.vuln)H.st.vuln=1;
  // бодрость: с полной выносливостью инициативы на одну больше; каждый бой её тратит
  if((h.sta||0)>=staMax(h))H.ini++;h.sta=Math.max(0,(h.sta||0)-1)});
 f.b2=B;f.b2x={seq:0,t:'new'};f.cur=B.cur;f.adds=[];f.ul=null;f.sta=null}
// итог каждого действия — героям партии; конец боя — старыми правилами наград
function b2sync(f){const B=f.b2;B.hs.forEach((H,p)=>{const h=fhOf(f,p);if(B.ph==='win'&&!H.dn&&H.st.regen){H.hp=Math.min(H.max,H.hp+H.st.regen*(H.st.regen+1)/2);H.st.regen=0}
  h.hp=H.dn?0:Math.max(1,Math.min(hpMax(h),Math.ceil(H.hp/B2.HP)));f.ps[p].dn=H.dn?1:0;f.ps[p].st.regen=0});f.cur=B.cur;f.round=B.r;if(f.over)return;
 if(B.ph==='win'){winFight(f,act(),[],0);f.log[0]=B.es[0].name+' — повержен. Обыщите место боя.'}else if(B.ph==='lose'){f.over='lose';fightLost(f,act());f.res={chips:[{t:f.pi.length>1?'Отряд без сил':'Вы без сил',c:'b'}]};fl(f,f.pi.length>1?'Отряд теряет силы.':'Вы теряете силы.')}}
function b2push(S,x){const f=G.fight;if(!f||!f.b2)return;b2sync(f);f.b2x={...x,seq:((f.b2x&&f.b2x.seq)|0)+1};S.seq=f.b2x.seq;S.mine=myFight();commit()}

/* ---------- экран ---------- */
// состояние экрана: в партии бой берём из G, в «Пробном бою» — из UI.b2
function b2S(){if(UI.scr==='b2')return UI.b2;const f=UI.scr==='game'&&G&&G.fight,B=f&&f.b2;if(!B){if(UI.b2&&UI.b2.g)UI.b2=null;return null}
 let S=UI.b2;if(!S||!S.g||S.key!==B.id)S=UI.b2={g:1,key:B.id,B,sel:null,t:0,busy:0,info:null,hp:{},fresh:1,seq:0,mine:false};
 if(!S.busy&&S.B!==B){S.B=B;S.sel=null;S.q=0}return S}
const b2mine=S=>!!S&&(!S.g||(!UI.tv&&myFight()&&(!online()||connected())));
const b2alive=S=>UI.b2===S&&(S.g?UI.scr==='game'&&!!(G&&G.fight&&G.fight.b2&&G.fight.b2.id===S.key):UI.scr==='b2');
{const base=curSheet;curSheet=function(){const s=base();return s&&s.kind==='fight'&&b2S()?{kind:'b2'}:s}}
// после отрисовки: вступление, след полосок и повтор чужого хода
function b2seen(){const S=b2S();if(!S||!document.querySelector('#sheet .b2'))return;b2lag();const x=G.fight.b2x||{seq:0};if(S.fresh){S.fresh=0;S.seq=x.seq;S.mine=myFight();if(!x.seq){try{sfxLoad()}catch(e){}b2intro()}return}
 if(S.busy)return;const m=myFight();if(x.seq!==S.seq){S.seq=x.seq;if(x.t==='card'&&CARDS[x.id]){const lead=b2throw(x.id,x.tg,x.i);if(x.bst)b2cap('Усилено ♦','brk',350,1300);b2fx(x.ev||[],lead)}else if(x.t==='foe'&&x.from){b2showFoe(S,JSON.parse(JSON.stringify(x.from)));return}else if(x.ev)b2fx(x.ev)}
 if(online()&&m&&!S.mine&&!UI.tv){toast('Ваш ход в бою!');turnSignal()}S.mine=m}
{const base=runFx;runFx=function(){if(G&&G.fight&&G.fight.b2){b2seen();return}base()}}
// конец боя: добыча, карты в колоду и «Дальше» — как в обычном бою
function b2resHTML(){const s=fightHTML(),i=s.indexOf('<div class="fres">');return i<0?'':s.slice(i,-6).replace(/<button class="btn" data-a="fmore">.*?<\/button>/,'')}
const b2wait4=S=>{const f=G.fight,h=fh(f);return`<p class="small mut b2wt4">Ходит ${esc(h.name)}${online()&&!(NET.online||[]).includes(h.pid)?' — не в сети'+(act()!==h?', за него сыграет '+esc(act().name):''):''}.${f.pi.some(i=>G.heroes[i]&&G.heroes[i].pid===NET.pid)&&!UI.tv?' Карты на руке видны и вам — советуйте.':''}</p>${dunTakeHTML()}`};

/* ---------- стиль — в первый ход ---------- */
const b2canSty=(S)=>{const U=S.B.hs[S.B.cur];return b2mine(S)&&S.g&&S.B.ph==='me'&&S.B.r===1&&!U.pl&&!U.ic};
A.b2swt=d=>{const S=b2idle();if(!S||!b2canSty(S)||!B2STY[d.v])return;const U=S.B.hs[S.B.cur];if(U.sty!==d.v){U.ini+=(d.v==='even'?1:0)-(U.sty==='even'?1:0);U.sty=d.v;const m=LS.get('tk.b2s',{})||{};m[U.id]=d.v;LS.set('tk.b2s',m);const h=G.heroes.find(x=>x.id===U.id);if(h)h.b2s=d.v;b2push(S,{t:'sty'})}render()};NORENDER.add('b2swt');

/* ---------- подготовка в лабиринте ---------- */
// вещи и колоду меняет владелец героя (на одном телефоне — за всех) в любом месте лабиринта, кроме боя
const dunPrep=h=>!!(G&&G.dun&&!G.fight&&h&&G.dun.pi.includes(G.heroes.indexOf(h))&&(!online()||(h.pid===NET.pid&&connected()))&&!UI.tv);
{const base=deckEdit;deckEdit=function(h){return UI.scr==='game'&&G&&G.dun?dunPrep(h):base(h)}}
{const base=gearDo;gearDo=function(fn){const S=UI.sheet;if(S&&S.kind==='bag'&&G&&G.dun){const h=(S.hid&&G.heroes.find(x=>x.id===S.hid))||act();if(dunPrep(h)&&fn(h)){h.hp=Math.min(h.hp,hpMax(h));commit()}return}return base(fn)}}
{const base=dunHTML;dunHTML=function(){let s=base();const D=G.dun,r=D.r[D.p],door=D.st==='go'&&D.ev&&D.ev.ph==='pick'&&r&&r.t==='boss'&&!r.d,k=(D.st==='gate'&&D.g==='boss')||door?dunBoss(D):null;
 if(k==null)return s;const box=b2scout(k,1)+dunHs(D).map(h=>`<div class="b2sty"><b>${esc(h.name)}</b>${b2kit(h,k,dunPrep(h)?'dun':'no')}</div>`).join('');
 return door?s.replace('<div class="opts">',box+'<div class="opts">'):s.replace('<p class="small mut">Каждая новая комната',box+'<p class="small mut">Каждая новая комната')}}

/* ---------- приём чужого состояния ---------- */
// бой приходит по сети: числа — числа, строки — без разметки, карты и правила — только известные
function cleanB2(B){if(!B||typeof B!=='object'||!Array.isArray(B.hs)||!Array.isArray(B.es)||!B.hs.length||!B.es.length)return null;
 const n=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):d},s=(v,m)=>String(v==null?'':v).replace(/[<>&"'`\\]/g,'').slice(0,m||60),cards=(a,m)=>(Array.isArray(a)?a:[]).filter(x=>typeof x==='string'&&CARDS[x]).slice(0,m||90),ints=a=>(Array.isArray(a)?a:[]).slice(0,12).map(x=>n(x,0,20,0)),el=(v,d)=>B2EL[v]?v:d;
 const st=o=>{const r=b2st0();for(const k in r)r[k]=n(o&&o[k],0,99,0);return r},mv=a=>{const M=(Array.isArray(a)?a:[]).slice(0,8).filter(m=>m&&typeof m==='object').map(m=>({i:['hit','guard','ult','wind'].includes(m.i)?m.i:'hit',n:s(m.n),v:n(m.v,0,9999,0),sh:n(m.sh,0,9999,0),heal:n(m.heal,0,9999,0),weak:n(m.weak,0,3,0),vuln:n(m.vuln,0,3,0),all:m.all?1:0}));return M.length?M:[{i:'hit',n:'Удар',v:3}]};
 const foe=(E,sub)=>{E=E&&typeof E==='object'?E:{};const max=n(E.max!=null?E.max:E.hp,1,99999,1),o={name:s(E.name),art:s(E.art,40),hp:n(E.hp,0,max,max),max,mv:mv(E.mv),el:el(E.el,'steel'),wk:el(E.wk,''),rs:el(E.rs,''),add:E.add?1:0};if(sub)return o;
  Object.assign(o,{sh:n(E.sh,0,99999,0),st:st(E.st),pow:n(E.pow,0,9999,0),mi:n(E.mi,0,9999,0),tg:n(E.tg,0,3,0),dn:E.dn?1:0,im:n(E.im,0,9,0)});if(!E.add)Object.assign(o,{boss:E.boss?1:0,rule:B2RULE[E.rule]?E.rule:'',r2:B2RULE[E.r2]?E.r2:'',nm:E.nm?1:0,ph:n(E.ph,0,2,0),el1:E.el1?1:0});
  for(const k of ['gd','ht','hk','hurt','th'])if(E[k]!=null)o[k]=n(E[k],0,99999,0);if(E.p2)o.p2={n:s(E.p2.n),mv:mv(E.p2.mv)};if(E.sm)o.sm=foe(E.sm,1);return o};
 const hs=B.hs.slice(0,4).map(H=>{H=H&&typeof H==='object'?H:{};const max=n(H.max,1,9999,1),res={},b={};for(const k in B2EL){const v=+(H.res&&H.res[k]);if(v>0)res[k]=Math.min(B2EM.cap,v)}ST.forEach(k=>b[k]=n(H.b&&H.b[k],0,60,0));
  const o={id:s(H.id,40),name:s(H.name,18),arch:ARCH[H.arch]?H.arch:Object.keys(ARCH)[0],color:col(H.color),hp:n(H.hp,0,max,max),max,st:st(H.st),sty:B2STY[H.sty]?H.sty:'even',wel:el(H.wel,''),res,b,fz:ints(H.fz),cat:cards(H.cat,300),draw:cards(H.draw),hand:cards(H.hand,B2.HMAX),disc:cards(H.disc)};
  for(const[k,m]of [['sh',9999],['pow',999],['en',30],['pl',99],['dn',1],['hold',1],['ini',9],['dd',9],['de',1],['ic',1],['nh',1],['fr',1],['fw',1],['fv',1],['end',1],['ix',3]])o[k]=n(H[k],0,m,0);return o});
 return{id:s(B.id,40),k:n(B.k,0,FOES.length-1,0),L:n(B.L,1,99,1),r:n(B.r,1,999,1),ph:['me','foe','win','lose'].includes(B.ph)?B.ph:'me',cur:n(B.cur,0,hs.length-1,0),seq:0,sd:n(B.sd,-2147483648,2147483647,1),mod:B2MOD[B.mod]?B.mod:'',hs,es:B.es.slice(0,5).map(E=>foe(E))}}
const B2EV=['dmg','sh','heal','wound','weak','vuln','stun','regen','en','pow','come','form','dead','flee','gaze','wake','hot','cool','skip','wind','immune'];
function cleanB2x(x){if(!x||typeof x!=='object')return{seq:0,t:'new'};const n=v=>Math.max(0,Math.min(99999,Math.round(+v)||0)),o={seq:n(x.seq),t:['card','foe','ch','sty','pass','new'].includes(x.t)?x.t:'sty'};
 if(o.t==='card'){if(!CARDS[x.id])return{seq:o.seq,t:'sty'};o.id=x.id;o.tg=/^(foe|[ap]\d)$/.test(x.tg)?x.tg:'foe';o.i=Math.min(3,n(x.i));o.bst=x.bst?1:0}
 if(o.t==='foe'){o.from=cleanB2(x.from);if(!o.from)return{seq:o.seq,t:'sty'}}
 if(Array.isArray(x.ev))o.ev=x.ev.slice(0,40).filter(e=>e&&/^[eh]\d$/.test(e.w)&&B2EV.includes(e.t)).map(e=>{const q={w:e.w,t:e.t,v:n(e.v),b:n(e.b)};for(const k of ['wk','rs','mir','wd','st'])if(e[k])q[k]=n(e[k]);return q});return o}

/* ---------- карты вне боя ---------- */
// в лабиринте карта показана так, как сработает там; в остальных местах — обе строки
{const base=cardHTML;cardHTML=function(id,k,h,f,can,sel){const s=base(id,k,h,f,can,sel),c=!f&&b2card(id);if(!c)return s;const el=(c.dmg||c.wound)&&c.el!=='steel'?B2EL[c.el][0]+' ':'';
 if(G&&G.dun&&UI.scr==='game')return s.replace(/<span class="cc"[^>]*>[^<]*<\/span>/,'<span class="cc" title="Цена в зарядах">'+c.c+'</span>').replace(/<span class="ctx">[\s\S]*?<\/span>/,'<span class="ctx">'+el+esc(b2words(c))+'</span>');
 return s.replace(/(<span class="ctx">[\s\S]*?<\/span>)/,'$1<span class="ctx2">Лабиринт: цена '+c.c+' · '+el+B2KEYS.filter(q=>c[q]).map(q=>B2FX[q][0]+(q==='stun'?'':c[q])).join(' ')+(c.aoe?' всем':'')+'</span>')}}
{const base=deckHTML;deckHTML=function(id){return base(id).replace('<div class="dkhead">','<p class="small mut">В лабиринте к этой колоде добавляются удар, защита и две карты призвания, а карты обычных вещей не участвуют — только артефактов.</p><div class="dkhead">')}}

/* ---------- ведущий вышел из сети ---------- */
const dunLost=()=>!!(G&&G.dun&&online()&&connected()&&!UI.tv&&act().pid!==NET.pid&&!(NET.online||[]).includes(act().pid)&&G.dun.pi.some(i=>G.heroes[i]&&G.heroes[i].pid===NET.pid));
const dunTakeHTML=()=>dunLost()?`<button class="btn pri" data-a="dtake" style="width:100%;margin-top:8px">${esc(act().name)} не в сети · вести дальше самому</button>`:'';
A.dtake=()=>{if(!dunLost())return;const n=act().name,i=G.heroes.findIndex(x=>x.pid===NET.pid);G.turn=i;dunLog(G.dun,G.heroes[i].name+' ведёт вместо '+n+'.');commit();render()};NORENDER.add('dtake');
{const base=dunHTML;dunHTML=function(){return base()+dunTakeHTML()}}
