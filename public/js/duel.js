// Туманный Компас — дуэль один на один по сети. Карты, заряд, стихии и состояния — те же, что в бою с врагами (battle.js),
// только напротив стоит герой другого игрока и ходят по очереди.
// Дуэль живёт в комнате отдельно от экспедиции: NET.room.duel = D. Ход считает телефон того, чья очередь, и отправляет итог;
// D.x — последнее событие {seq, t, a, …}, по нему остальные экраны повторяют анимацию. Раны, опыт и вещи дуэль не меняет.
// D = {id, eq, ph:'on'|'end', cur, first, win, why, sd, mod, L, u:[боец, боец], sc:{pid: побед}, x}
// eq — «Равный бой»: одинаковая сумма характеристик, здоровье — по призванию (AR), а кто пришёл с колодой слабее, получает его больше.
// Числа DU подобраны прогонами ботов: SEC и лишняя ♦ — фора второму, EV — сумма характеристик в равном бою, STR — доля здоровья за единицу силы, SM и POW — потолок характеристики и доля усилений «до конца боя», HOT — после этого хода удары крепчают, CMB — прибавка «Серии» с третьей карты (в дуэли её нет), CAP — больше этой доли здоровья одна карта не снимет, DRY — ход, после которого душит туман (DRYV — доля здоровья за каждый ход сверх).
// Здоровье и туман подобраны так, чтобы дуэль почти всегда длилась от 9 до 20 ходов
const DU={HP:262,CAP:1/5,SER:.84,HPK:.35,EV:8,HC:.07,HCM:.2,SEC:1,IM:3,XP:6,XPT:5,DRY:15,HOT:4,POW:.5,SM:5,STR:.035,DRYV:.03,CMB:0,AR:{blade:.97,bard:.72,seer:1.02,ranger:1.15,keeper:1.36}};
// рана в дуэли заживает на треть за ход (не меньше чем на 1): иначе она копится без предела, а щит от неё не спасает. В походе — на 1.
const duHeal=s=>s-Math.ceil(s/3),duWdAll=s=>{let a=0;while(s>0){a+=s;s=duHeal(s)}return a};
const DUST={wound:'в конце своего хода теряет столько здоровья, потом рана заживает на треть',weak:'удары слабее: 1 — на треть, 3 — вдвое, 5 — на две трети; каждый ход спадает на 1',vuln:'получает в полтора раза больше урона; число — сколько ходов',stun:'пропустит следующий ход; потом три хода его не оглушить',regen:'в конце своего хода лечится на это число, потом оно падает на 1'};
// стили в дуэли: у «Серии» нет прибавки, у остальных больше инициативы
const DUSTX={combo:'первая карта ценой 1 за ход бесплатна; заряд не копится, прибавки за третью карту в дуэли нет',even:'переносится 1 заряд, инициативы на две больше',heavy:'переносится до 3 зарядов, карты ценой 3 и больше сильнее на треть, инициативы на одну больше'};
// базовая колода: 30 карт без самых сильных, одинаково хороша для новичка и для бывалого. К ней — по две карты призвания (B2: 4 × 2)
const DU_BASE=['strike','strike','strike','strike','guard','guard','guard','feint','m_wolf','m_slug','n_spear','r_crossfire','r_pick','n_parry','n_turtle','n_moss','n_joke','n_curse','n_tesla','r_kerosene','q_gauze','b_howl'];
const duBase=h=>{const c=ARCH_CARDS[h.arch]||[];return[...DU_BASE,...c,...c].filter(id=>CARDS[id])};
// какой колодой герой выйдет на дуэль: 1 — базовой. Только если игрок сам её выбрал: иначе в руке окажутся карты, которых у героя нет
const duDk=h=>{const m=LS.get('tk.dudk',{}),v=m&&m[h.id];return v==='base'?1:0};
const DUMOD={storm:'в конце хода молния бьёт того, кто ходил',heat:'раны от карт на 1 сильнее',night:'первый удар за ход сильнее на 3'};

/* ---------- правила ---------- */
const duStorm=D=>3+Math.round(D.L*.6);
// сила колоды и вещей без уровня — для форы в равном бою
const duGear=h=>h.db?eqList(h).filter(id=>IT[id].r).length*.35:b2pow(h)-(h.lvl||1);
function duFighter(p,name,eq,ref){const h=p.hero,U=b2hero({...h,name},b2sty(h));Object.assign(U,{pid:p.pid,pt:h.ph||'',im:0,tn:0,sl:0});if(h.db){U.draw=shuffle(duBase(h));U.seal=b2seals(U.draw);U.bd=1}if(U.sty!=='combo')U.ini++;
 if(eq){const t=Object.values(U.b).reduce((a,v)=>a+v,0);if(t)for(const k in U.b)U.b[k]=Math.min(DU.SM,Math.round(U.b[k]*DU.EV/t));U.max=Math.round(DU.HP*(DU.AR[h.arch]||1)*(1+DU.STR*(U.b.str||0))*(U.sty==='combo'?DU.SER:1)*(1+(h.db?0:Math.min(DU.HCM,Math.max(0,ref-duGear(h))*DU.HC))))}else U.max=Math.round(DU.HP*(DU.AR[h.arch]||1)*(1-DU.HPK+DU.HPK*hpMax(h)/15));
 U.cap=Math.round(U.max*DU.CAP);U.hp=U.max;return U}
// ps — два игрока комнаты, o — {eq, first, sc}
function duNew(ps,o){const nn=partyNames(ps),ref=Math.max(...ps.map(p=>duGear(p.hero))),mods=Object.keys(DUMOD),D={id:rid(),eq:o.eq?1:0,ph:'on',win:-1,why:'',sd:Math.floor(Math.random()*4294967296)|0,mod:Math.random()<.5?mods[Math.floor(Math.random()*mods.length)]:'',
  L:Math.max(1,Math.round(ps.reduce((a,p)=>a+(p.hero.lvl||1),0)/2)),u:ps.map((p,i)=>duFighter(p,nn[i],o.eq,ref)),sc:o.sc||{},first:o.first!=null?o.first:Math.random()<.5?0:1};
 D.cur=D.first;D.u[1-D.cur].ini++;for(const U of D.u){U.i0=U.ini;U.ini=0}b2take(D.u[1-D.cur],B2.HAND,b2rnd(D));duTurn(D);D.x={seq:0,t:'new',a:D.cur,ev:[]};return D}
// бой глазами бойца me: он — единственный герой, соперник — единственный враг. Объекты общие: правила меняют их прямо в D
function duView(D,me){return{d:1,id:D.id,k:0,L:D.L,r:Math.max(1,D.u[me].tn),ph:D.ph==='end'?(D.win===me?'win':'lose'):D.cur===me?'me':'foe',cur:0,seq:0,sd:D.sd,mod:D.mod,ix:me,H:D.H||(D.H=[]),F:D.F||(D.F={}),hs:[D.u[me]],es:[D.u[1-me],...b2petsOf(D.u[1-me])]}}
const duTn=U=>{U.tn++;if(U.tn===2){U.ini=U.i0;U.i0=0}if(U.tn>DU.HOT)U.pow++};
// начало хода: щит спадает, заряд и карты приходят; второй в свой первый ход получает лишний заряд.
// Инициатива открывается со второго хода: иначе усиленная карта сносит полздоровья до первого ответа
// ev — куда сложить события начала хода (поле, печати, подготовленная карта), mir — ходил другой, и его глазами стороны меняются
function duTurn(D,ev,mir){const U=D.u[D.cur];duTn(U);U.sh=b2keep({F:D.F},U);U.hold=0;U.pl=U.dd=U.de=U.ic=U.nh=U.fr=U.thr=U.trp=U.ec=U.rf=0;U.h1=U.h0||U.hp;U.h0=U.hp;for(const x of D.u)if(x!==U)x.sl=x.sl===1?1:0;if(U.sl===1)U.sl=2;else U.sl=0;U.fz=[];U.en=Math.max(0,b2en(U.tn)+Math.min(B2STY[U.sty].carry,U.en)+(U.tn===1&&D.cur!==D.first?DU.SEC:0)+(U.nx||0));U.nx=0;
 b2take(U,Math.max(0,B2.HAND-U.hand.length),b2rnd(D));
 // соперник сковал руку: самые дорогие карты замерзают на этот ход
 if(U.nfz){U.fz=U.hand.map((_,q)=>q).sort((a,b)=>b2card(U.hand[b]).c-b2card(U.hand[a]).c).slice(0,U.nfz);U.nfz=0}
 const B=duView(D,D.cur),e=[];B.ph='me';b2begin(B,0,e);D.sd=B.sd;if(ev)ev.push(...(mir?duEv(e,1):e));if(B.ph==='win')duOver(D,D.cur,'hp');else if(B.ph==='lose')duOver(D,1-D.cur,'hp')}
// конец хода: у ходившего тикают раны и состояния, бьёт гроза, с DRY-го хода обоих душит туман — и ходит соперник
const duDry=U=>Math.round(Math.max(0,U.tn-DU.DRY)*DU.DRYV*U.max);
// w — кто: h0 — ходивший, e0 — соперник; их приспешники — m0…m2 и e1…e3
function duTick(D,U,w,ev){const s=U.st,lose=(v,x)=>{const l=Math.min(U.hp,v);if(l>0){U.hp-=l;ev.push({w,t:'dmg',v:l,b:0,...x})}};
 b2fdTick({F:D.F,L:D.L,d:1},U,ev,w);lose(s.wound,{wd:1});if(s.wound)s.wound=duHeal(s.wound);if(s.regen&&U.hp>0&&U.hp<U.max){const b=U.hp;U.hp=Math.min(U.max,U.hp+s.regen);s.regen--;ev.push({w,t:'heal',v:U.hp-b})}
 if(D.mod==='storm')lose(duStorm(D),{st:1});lose(duDry(U),{fog:1});if(s.weak)s.weak--;if(s.vuln)s.vuln--;if(U.im)U.im--;
 b2petsOf(U).forEach((P,z)=>{if(P.dn)return;const q=P.st,pw=w==='h0'?'m'+z:'e'+(z+1);if(q.wound){const l=Math.min(P.hp,q.wound);P.hp-=l;q.wound=duHeal(q.wound);ev.push({w:pw,t:'dmg',v:l,b:0,wd:1});if(P.hp<=0){P.dn=1;ev.push({w:pw,t:'dead'})}}if(q.weak)q.weak--;if(q.vuln)q.vuln--});
 b2bomb(U,ev,w);b2doom(U,ev,w);b2saved(U,ev,w,D.u.find(x=>x!==U),w==='h0'?'e0':'h0');if(U.hp<=0){U.dn=1;ev.push({w,t:'dead'})}return U.dn}
function duPass(D){for(const x of D.u)delete x.pf;for(const x of D.u)for(const P of b2petsOf(x))if(P.dn&&!P.gone){x.lp=JSON.parse(JSON.stringify(P));P.gone=1}const c=D.cur,U=D.u[c],E=D.u[1-c],B=duView(D,c),ev=b2petsAct(B);if(B.ph==='win'){duOver(D,c,'hp');return ev}
 if(duTick(D,U,'h0',ev)){duOver(D,1-c,'hp');return ev}
 b2fdEnd({F:D.F||(D.F={}),d:1},ev,'h0');
 // оглушённый пропускает ход целиком и теряет то, что готовил: щит при нём остаётся, но раны и туман своё берут
 if(E.st.stun){E.st.stun=0;ev.push({w:'e0',t:'skip'});if(E.chn){E.chn=null;ev.push({w:'e0',t:'broken'})}duTn(E);if(duTick(D,E,'e0',ev)){duOver(D,c,'hp');return ev}E.im=DU.IM;E.sl=1;duTurn(D,ev,0);return ev}
 D.cur=1-c;duTurn(D,ev,1);return ev}
// награда победителю: опыт и случайная карта из колоды соперника (не вещи, не посвящения и не основа)
function duLoot(D){const L=D.u[1-D.win],W=D.u[D.win];if(Math.max(L.tn,W.tn)<DU.XPT)return;const ok=new Set([...RWD,...Object.values(ARCH_CARDS).flat()]),pool=[...new Set([...L.draw,...L.hand,...L.disc,...L.cat].map(id=>CARDS[id].base||id))].filter(id=>ok.has(id));D.lo={xp:DU.XP,c:pool.length?pool[Math.floor(b2rnd(D)()*pool.length)]:''}}
function duOver(D,win,why){D.ph='end';D.win=win;D.why=why;if(win>=0){const p=D.u[win].pid;D.sc[p]=(D.sc[p]||0)+1;duLoot(D)}}

// раны, туман и поле в конце хода — отдельной записью журнала
{const base=duPass;duPass=function(D){const V={d:1,ix:D.cur,H:D.H||(D.H=[]),r:D.u[D.cur].tn},L=b2logNew(V,'end','h0'),ev=base(D);b2logFill(V,L,ev);b2logDrop(V,L);return ev}}

/* ---------- комната и состояние экрана ---------- */
const duRoom=()=>online()&&NET.room&&NET.room.code===NET.code?NET.room:null,duD=()=>{const R=duRoom();return R&&R.duel||null},duOn=()=>{const D=duD();return!!D&&D.ph!=='end'};
const duIx=D=>UI.tv?-1:D.u.findIndex(u=>u.pid===NET.pid),duMine=()=>{const D=duD();return!!D&&D.ph!=='end'&&!D.ask&&duIx(D)===D.cur&&connected()};
// S.me — чьими глазами смотрим (зритель и телевизор — глазами первого), S.w — просто смотрим
function duS(){const D=duD();if(!D){if(UI.b2&&UI.b2.d)UI.b2=null;return null}let S=UI.b2;
 if(!S||!S.d||S.key!==D.id){const i=duIx(D);S=UI.b2={d:1,key:D.id,me:Math.max(0,i),w:i<0,seq:D.x.seq,q:[],sel:null,t:0,busy:0,info:null,hp:{},fresh:1};S.B=duView(D,S.me)}return S}
{const base=b2S;b2S=function(){return UI.scr==='duel'?duS():base()}}
const duSend=D=>{const R=NET.room;R.duel=D;wsSend({t:'duel',v:R.v,D});R.v++;saveSnap()};
// мой ход: считаем на копии, отправляем и показываем
function duAct(t,fn){const S=duS();if(!S||S.busy||!duMine())return;const N=JSON.parse(JSON.stringify(duD())),x=fn(N);if(!x)return;N.x={...x,t:x.t2||t,a:S.me,seq:N.x.seq+1};delete N.x.t2;duSend(N);S.q.push(N);duNext(S)}
// события записаны глазами ходившего: h0 — он, e0 — его соперник
const duEv=(ev,mir)=>mir?(ev||[]).map(e=>({...e,w:({h0:'e0',e0:'h0',w0:'w1',w1:'w0'})[e.w]||(e.w[0]==='m'?'e'+(+e.w[1]+1):e.w[0]==='e'?'m'+(e.w[1]-1):e.w)})):ev||[];
// показать следующее событие очереди. Свои карты не ждут, чужие идут одна за другой
function duNext(S){if(!S||S.busy||UI.b2!==S||!S.q.length)return;if(S.q.length>4)S.q=S.q.slice(-1);const N=S.q.shift(),x=N.x,pre=S.B,B=duView(N,S.me),mir=x.a!==S.me,ev=duEv(x.ev,mir),live=()=>b2alive(S)&&S===UI.b2,end=N.ph==='end';S.seq=x.seq;S.mir=mir?1:0;S.sel=null;if(mir||x.t==='turn')S.info=null;
 const done=()=>{if(!live())return;S.busy=0;S.mir=0;if(end)duFin(S);render();duNext(S)},hold=ms=>{S.busy=1;setTimeout(done,b2red()?Math.min(ms,300):ms)};
 if(!live()){S.B=B;return}
 // карта повисла: соперник решает, ответить ли
 if(x.t==='ask'){S.B=B;S.ask=null;S.sel=null;render();b2cap('<small>'+(mir?esc(N.u[N.cur].name)+' играет':'Соперник может ответить')+'</small>'+esc(b2card(x.id).n),'big stc',0,1700);S.mir=0;if(duAskMe())turnSignal();return}
 if(x.t==='card'){const c=b2card(x.id),t1=x.t1>0&&x.t1<4&&!c.aoe,tg=x.t1===9&&c.dmg?(mir?'wp':'we'):c.foe?(mir?(t1?'m'+(x.t1-1):'p0'):t1?'a'+(x.t1-1):'foe'):mir?'foe':'p0';
  if(sfTier(x.id,x.bst)>1&&b2bf()&&!(ev[0]&&ev.some(e=>e.t==='countered'))){sfStage(S,pre,B,{id:x.id,tg,i:0,bst:x.bst,ev,then:()=>{S.mir=0;if(end){hold(900);return}if(mir)hold(700);else duNext(S)}});render();sfRun(S);return}
  S.B=B;if(mir||end)S.busy=1;render();const lead=b2throw(x.id,tg,0,x.bst);if(x.bst)b2cap('Усилено ♦','brk',350,1300);try{sfxCard(CARDS[x.id],lead,0)}catch(e){}const far=b2fx(ev,lead,true),sx=ev.some(e=>['secret','resp','circle'].includes(e.t));if(mir||end||sx)hold((sx?far+500:lead)+(end?1100:950));else S.mir=0;return}
 S.B=B;render();if(x.t==='ch'){b2fx(ev);S.mir=0;if(mir)hold(500);return}
 if(x.t==='quit'){hold(300);return}
 const f=ev.length?b2fx(ev,60):0,sk=ev.find(e=>e.t==='skip'&&/^[he]0$/.test(e.w));if(sk)b2cap('<small>Оглушение</small>'+(sk.w==='h0'&&!S.w?'Вы пропускаете ход':esc((sk.w==='h0'?B.hs[0]:B.es[0]).name)+': ход пропущен'),'big stc',250,1900);if(ev.some(e=>e.fog))b2cap('Туман душит','big warn',200,1500);if(end){hold(900+f);return}
 const at=ev.length?500+f:60,me=B.ph==='me';setTimeout(()=>{if(!live())return;b2cap(me&&!S.w?'Ваш ход':'Ходит '+esc(N.u[N.cur].name),me&&!S.w?'big stc':'en',0,1300);if(me&&!S.w){b2deal();turnSignal()}},at);hold(at+(me?250:500))}
function duFin(S){if(S.fin)return;S.fin=1;if(S.B.ph==='win'&&!S.w)duClaim(duD());const ok=S.B.ph==='win'||S.w;try{sfx(ok?'win':'lose',300,.9);setTimeout(()=>fanfare(ok?'win':'lose'),500)}catch(e){}}
// вступление: бойцы выходят, подписи — кто с кем, погода, кто первый
function duIntro(S){const D=duD();if(!S||!D||b2red()||!b2bf())return;document.querySelectorAll('#sheet .unit').forEach(u=>u.classList.add('enter'));b2deal();
 b2cap('<small>'+(D.eq?'Равный бой':'Дуэль')+'</small>'+esc(D.u[S.me].name)+' и '+esc(D.u[1-S.me].name),'big stc',400,2200);if(D.mod)b2cap('<small>Погода боя</small>'+FIELDS[D.mod].i+' '+FIELDS[D.mod].n,'fld',2400,2600);
 setTimeout(()=>{if(UI.b2===S&&!S.seq&&b2alive(S))b2cap(duMine()?'Вы ходите первым':'Первым ходит '+esc(D.u[D.cur].name),'big stc',0,1700)},D.mod?4600:2500);if(duMine())turnSignal()}

/* ---------- награда победителю ---------- */
// опыт приходит сразу и один раз за дуэль; карту победитель берёт или оставляет — до выбора она ждёт на этом телефоне
function duClaim(D){if(!D||!D.lo)return;const done=LS.get('tk.duclaim',[])||[],me=D.u[D.win];if(done.includes(D.id)||me.pid!==NET.pid)return;const L=localGame(),hs=[roster.find(x=>x.id===me.id),L&&!L.fin&&L.heroes.find(x=>x.id===me.id)].filter(Boolean);LS.set('tk.duclaim',[...done,D.id].slice(-40));if(!hs.length)return;
 let lv=0;for(const h of hs){h.xp+=D.lo.xp;while(h.xp>=h.lvl*10){h.xp-=h.lvl*10;h.lvl++;h.pts++;h.spts=(h.spts||0)+1;if(h===hs[0])lv=h.lvl}}if(L&&hs.length>1)LS.set(KG,L);saveR();syncPick(hs[0]);if(D.lo.c)LS.set('tk.dulo',[...duPend(),{id:D.id,hid:me.id,c:D.lo.c}].slice(-12));UI.duLv={id:D.id,lv}}
// карты, которые победитель ещё не решил, брать ли: сами в колоду они не попадают
const duPend=()=>{const p=LS.get('tk.dulo',null);return(Array.isArray(p)?p:p?[p]:[]).filter(x=>x&&CARDS[x.c]&&roster.some(h=>h.id===x.hid))};
// взять карту: в колоду, а если она полна — в запас
function duTake(yes){const Q=duPend(),p=Q.pop();LS.set('tk.dulo',Q);if(!p||!yes||!CARDS[p.c])return;const L=localGame(),hs=[roster.find(x=>x.id===p.hid),L&&!L.fin&&L.heroes.find(x=>x.id===p.hid)].filter(Boolean);if(!hs.length)return;if(dkOf(hs[0]).a.length>=DK_MAXA){toast('У героя уже '+DK_MAXA+' найденных карт — больше не унести');return}
 const full=dkFull(hs[0]);for(const h of hs){const d=dkOf(h);d.a.push(p.c);if(full)d.r.push(p.c)}if(L&&hs.length>1)LS.set(KG,L);saveR();syncPick(hs[0]);toast('Карта «'+CARDS[p.c].n+'» — '+(full?'в запасе: колода полна':'в колоде'))}
A.dutake=d=>duTake(+d.v);
function duLootHTML(){const Q=duPend(),p=Q[Q.length-1],h=p&&roster.find(x=>x.id===p.hid);if(!h||!CARDS[p.c])return'';return`<div class="dulo"><p class="small"><b>${esc(h.name)}</b> может перенять у соперника карту:</p><div class="dkrow one"><div class="dkc">${cardHTML(p.c,0,h,null,false)}</div></div><div class="ctl2"><button class="btn pri" data-a="dutake" data-v="1">Взять карту</button><button class="btn" data-a="dutake" data-v="0">Не брать</button></div>${Q.length>1?`<p class="small mut">Ещё ждут решения: ${Q.length-1}</p>`:''}</div>`}

/* ---------- приём чужого состояния ---------- */
function cleanDuel(D){if(!D||typeof D!=='object'||!Array.isArray(D.u)||D.u.length!==2||!D.x)return null;const c=cleanB2({hs:D.u,F:D.F,es:[{}],id:D.id,sd:D.sd});if(!c||c.hs.length!==2)return null;
 const x=D.x,X={seq:int(x.seq,0,1e6,0),t:['new','card','ch','turn','quit','ask'].includes(x.t)?x.t:'turn',a:x.a?1:0,ev:cleanB2x({t:'ch',ev:Array.isArray(x.ev)?x.ev:[]}).ev.map((e,i)=>x.ev[i]&&x.ev[i].fog?{...e,fog:1}:e)};if(X.t==='card'||X.t==='ask'){if(!CARDS[x.id])X.t='ch';else{X.id=x.id;X.bst=x.bst?1:0;X.t1=x.t1===9||x.t1===8?x.t1:int(x.t1,0,3,0)}}
 const pid=p=>String(p||'').replace(/[^a-z0-9]/gi,'').slice(0,40),sc={};for(const k in D.sc||{})if(pid(k)===k&&Object.keys(sc).length<8)sc[k]=int(D.sc[k],0,999,0);
 return{id:c.id,F:c.F,H:b2logClean(D.H),eq:D.eq?1:0,ph:D.ph==='end'?'end':'on',cur:D.cur?1:0,first:D.first?1:0,win:int(D.win,-1,1,-1),why:['hp','quit','off'].includes(D.why)?D.why:'',ask:D.ask&&CARDS[D.ask.id]?{ci:int(D.ask.ci,0,11,0),id:D.ask.id,t:int(D.ask.t,0,9,0),b:D.ask.b?1:0,...(D.ask.p!=null?{p:int(D.ask.p,0,2,0)}:{})}:null,sd:c.sd,mod:DUMOD[D.mod]?D.mod:'',L:int(D.L,1,99,1),sc,x:X,
  u:c.hs.map((U,i)=>{const o=D.u[i]||{};return{...U,pid:pid(o.pid),pt:/^[a-f0-9]{16,64}$/.test(o.pt)?o.pt:'',cap:int(o.cap,0,9999,0),i0:int(o.i0,0,9,0),im:int(o.im,0,9,0),bd:o.bd?1:0,tn:int(o.tn,0,999,0),sl:int(o.sl,0,2,0)}}),...(D.lo&&typeof D.lo==='object'?{lo:{xp:int(D.lo.xp,0,DU.XP,0),c:CARDS[D.lo.c]?D.lo.c:''}}:{})}}
{const base=cleanRoom;cleanRoom=function(r){const d=r&&r.duel,k=r&&r.kind;r=base(r);if(r){r.duel=cleanDuel(d);r.kind=k==='duel'?'duel':''}return r}}
// новое состояние комнаты: началась дуэль — открыть поле, пришёл чужой ход — показать, дуэль отменили — вернуться в комнату
{const base=onMsg;onMsg=function(m){if(!m||m.t!=='room')return base(m);const was=UI.scr==='duel',had=was&&UI.b2&&UI.b2.d&&!UI.b2.fin;if(m.conflict&&(m.room&&m.room.kind==='duel'||had||m.room&&m.room.duel))m.conflict=false;
 const r=base(m),D=duD();if(!NET.room)return r;
 if(!D){if(was){UI.scr=UI.tv?'tv':'room';UI.b2=null;if(had&&!UI.tv)toast('Дуэль отменена: соперник вышел из комнаты');render()}return r}
 if(!was){const live=D.ph!=='end',f=live&&(['room','end','home','duel'].includes(UI.scr)||UI.tv);if(f){duOpen()}else if(live&&!online())toast('Вас вызвали на дуэль — откройте комнату');return r}
 const S=UI.b2;if(!S||!S.d||S.key!==D.id){duOpen();return r}
 const last=S.q.length?S.q[S.q.length-1].x.seq:S.seq;if(D.x.seq>last){S.q.push(D);duNext(S)}else if(D.x.seq<last){S.q=[];S.seq=D.x.seq;S.hold=null;S.busy=0;S.sel=null;S.B=duView(D,S.me);render()}return r}}
function duOpen(){UI.b2=null;UI.scr='duel';UI.sheet=null;UI.end=null;const S=duS();try{sfxLoad()}catch(e){}render();if(!S)return;S.fresh=0;try{sfWarmB({hs:[...S.B.hs,...S.B.es]})}catch(e){}if(S.B.ph==='win'||S.B.ph==='lose'){S.fin=1;if(S.B.ph==='win'&&!S.w){duClaim(duD());render()}}else if(!S.seq)duIntro(S);else if(duMine())turnSignal()}

/* ---------- экран ---------- */

const duBack=n=>`<span class="dubk" aria-hidden="true">${Array.from({length:Math.min(8,n)},(_,q)=>`<i style="--q:${q-(Math.min(8,n)-1)/2}"></i>`).join('')}</span>`;
function duUnit(U,N,S,w,D){const foe=w==='foe',act=D.ph!=='end'&&S.B.ph===(foe?'foe':'me');return`<div class="unit ${U.chn?'chn':''} ${foe?'foe big':'me big2'} ${U.dn?'dead':''} ${act?'act':''} ${foe&&duAim(S)?'tgt '+(S.t===0||S.t===8?'aim':''):''}" id="u-${w}" style="--hc:${col(U.color)}" data-a="${foe?'b2e':'duinfo'}" data-i="0" data-w="${foe?'e0':'h0'}" role="button" tabindex="0" aria-label="${esc(U.name)}: здоровье ${U.hp} из ${U.max}, карт в руке ${U.hand.length}"><div class="ti"><img src="${esc(portraitSrc({id:U.id,ph:U.pt,arch:U.arch}))}" data-fb="${AP}arch-${U.arch}.webp" alt="" decoding="async">${b2blk(N||U)}</div>${foe||S.w?duBack(U.hand.length):''}
 <div class="un">${esc(U.name)}</div>${b2bar(U,N,w,S,foe?'fhp':'')}<div class="usts">${b2sts(N||U)}${U.im&&!U.st.stun?'<span class="sti b2s" title="Пока не оглушить">💫✕</span>':''}</div></div>`}
// откуда карта: основа, призвание, находка, вещь… h — герой, base — играет базовой колодой
function duSrc(h,base){const m={},put=(L,t)=>{for(const id of L)if(!m[id])m[id]=t};if(base)put(duBase({arch:h.arch}),'базовая колода');put(['strike','guard','feint'],'основа');put(ARCH_CARDS[h.arch]||[],'призвание «'+ARCH[h.arch].n+'»');
 for(const id of eqList(h))if(IT[id].r&&IT[id].card)put([IT[id].card],'артефакт «'+IT[id].n+'»');put(setCards(h),'комплект вещей');if(h.title&&TITLES[h.title])put([TITLES[h.title].card,...(TITLES[h.title].sp||[])],'посвящение');put(dkOf(h).a,'найдена или куплена');return m}
const duRoot=id=>CARDS[id]&&CARDS[id].base||id;
// вся моя колода в этой дуэли — список с пометкой, откуда карта
function duDeckHTML(U){const h=roster.find(x=>x.id===U.id);if(!h)return'';const m=duSrc(h,U.bd),n=dkCnt([...U.hand,...U.draw,...U.disc]),g={};for(const id in n){const s=m[duRoot(id)]||'украдены у соперника';(g[s]=g[s]||[]).push(esc(CARDS[id].n)+(n[id]>1?' ×'+n[id]:''))}
 return`<div class="b2gl">${Object.keys(g).map(s=>b2g(s[0].toUpperCase()+esc(s.slice(1)),g[s].join(', '))).join('')}</div>`}
function duField(S,P){const B=S.B,D=duD(),U=B.hs[0],E=B.es[0],over=B.ph==='win'||B.ph==='lose',mine=!S.w&&B.ph==='me',off=p=>!(NET.online||[]).includes(p),act=B.ph==='me'?U:E,nm=(H,me)=>me&&!S.w?'Вы':esc(H.name),z=(H,me)=>{const on=!over&&H===act;return`<div class="zone b2z ${on?'z-def':'z-skl nx'}" data-a="duinfo" data-w="${me?'h0':'e0'}" role="button" tabindex="0"><span class="zh">${on?'▶ ':''}${nm(H,me)}${off(H.pid)?' · не в сети':''}</span><span class="zi">⚡ ${H.en} · 🃏 ${H.hand.length} · ♦ ${H.ini} <small>${B2STY[H.sty].i} ${B2STY[H.sty].n}</small></span></div>`};
 return`<div class="bf ar" style="${arBg(B)}">${arAir(B)}${b2fdHTML(P?P.X:B)}
  <div class="wtop"><div class="wtl"><span class="tag">Дуэль · ход ${Math.max(U.tn,E.tn)}</span><b>${over?(D.win>=0?'Победа: '+esc(D.u[D.win].name):'Ничья'):mine?'Ваш ход':'Ходит '+esc(act.name)}</b></div>${over?'':`<div class="zones">${z(U,1)}${z(E,0)}</div>`}${over||S.w?'':`<button class="btn ghost flee" data-a="duquit">${S.q1?'Точно?':'Сдаться'}</button>`}${UI.tv?'':'<button class="btn ghost fq" data-a="fguide" aria-label="Как сражаться: справка">?</button>'}</div>
  <div class="ulw"><span class="stn dusc">${duScore(D,S.me)}</span>${D.mod?`<button class="stn" data-a="duinfo" data-w="mod">${FIELDS[D.mod].i} ${FIELDS[D.mod].n}</button>`:''}${b2fdChip(B,'duinfo')}${duDry(act)?`<span class="stn">🌫 туман −${duDry(act)}</span>`:''}</div>
  ${b2row('',duUnit(U,P&&P.X.hs[0],S,'p0',D),b2petsHTML(B,S,P),B.es.some((x,q)=>q&&!x.gone)?`<div class="wcol adds">${B.es.map((x,q)=>q&&!x.gone?duPetE(x,S,P,q):'').join('')}</div>`:'',duUnit(E,P&&P.X.es[0],S,'foe',D),b2wlHTML(U.wall,P?P.X.hs[0].wall:U.wall,'wp',S)+b2wlHTML(E.wall,P?P.X.es[0].wall:E.wall,'we',S))}</div>`}
// чужой приспешник: пока выбрана карта атаки, его можно назначить целью
const duAim=S=>{const B=S.B,id=S.sel!=null&&B.hs[0].hand[S.sel],c=id&&b2card(id);return!!(c&&c.foe&&!c.aoe&&b2can(B,0,S.sel)&&B.es.some((x,q)=>q&&!x.dn))};
function duPetE(E,S,P,q){const a=duAim(S)&&!E.dn,N=P&&P.X.es[q];return`<div class="unit add ${b2guards(E)?'grd':''} ${E.dn?'dead':''} ${a?'tgt':''} ${a&&(S.t===q||S.t===8)?'aim':''}" id="u-a${q-1}" data-a="b2e" data-i="${q}" role="button" tabindex="0" aria-label="${esc(E.name)}: здоровье ${E.hp} из ${E.max}, удар ${E.atk}"><div class="ti"><img src="${AP}${E.art}.webp" alt="" decoding="async">${b2blk(E)}</div><div class="un">${esc(E.name)}</div>${b2bar(E,N,'a'+(q-1),S)}<div class="ain">${b2petAin(E)}</div><div class="usts">${b2sts(N||E)}</div></div>`}
const duScore=(D,me)=>(D.sc[D.u[me].pid]||0)+' : '+(D.sc[D.u[1-me].pid]||0);
function duInfo(S,w){const B=S.B,D=duD();if(w==='fd')return b2fdInfo(B);if(w==='mod')return D.mod?`<div class="b2t"><b>${FIELDS[D.mod].i} ${FIELDS[D.mod].n}</b> — ${DUMOD[D.mod]}${D.mod==='storm'?' на '+duStorm(D):''}.</div>`:'';if(w==='sty'){const v=B.hs[0].sty;return`<div class="b2t"><b>Стиль «${B2STY[v].n}»</b> — ${DUSTX[v]}. Выбирается в комнате перед дуэлью.</div>`}if(/^(m\d|e[1-3])$/.test(w))return b2petInfo(w[0]==='m'?b2pets(B)[w[1]]:B.es[w[1]]).replace('В конце вашего хода',w[0]==='m'?'В конце вашего хода':'В конце хода соперника');if(w!=='e0'&&w!=='h0')return b2infoHTML(B,w);
 const V=w==='e0'?B.es[0]:B.hs[0],r=b2resT(V.res),st=Object.keys(B2ST).filter(k=>V.st[k]).map(k=>b2g(B2ST[k][1]+' '+B2ST[k][0]+(k==='stun'?'':' '+V.st[k])+b2wkT(k,V.st[k]),b2stx(k))).join('');
 return`<div class="b2t"><b>${esc(V.name)}</b> · ${ARCH[V.arch].n} · стиль «${B2STY[V.sty].n}»<div class="b2gl">${b2g('Удары',V.wel?B2EL[V.wel][0]+' стальные карты бьют: '+B2EL[V.wel][1]:'обычная сталь, стихии — у отдельных карт')}${b2g('Защита',r||'от стихий нет')}${b2g('Карты','в руке '+V.hand.length+', в колоде '+V.draw.length+', в сбросе '+V.disc.length)}${V.sh?b2g('🛡 Щит '+V.sh,'принимает урон, спадает в начале следующего хода владельца'):''}${V.pow?b2g('💪 +'+V.pow,'столько прибавляется к каждому удару'):''}${b2sx(V)}${st}</div><details class="dubase"><summary>Что дают характеристики</summary>${b2statHTML(V.b,1)}</details>${w==='h0'&&!S.w?'<p class="small" style="margin:8px 0 2px"><b>Ваша колода в этой дуэли: '+(V.bd?'базовая':'своя')+'</b></p>'+duDeckHTML(V):V.bd?'<p class="small mut">Играет базовой колодой.</p>':''}</div>`}
function duSay(S,P){const B=S.B,U=B.hs[0],E=B.es[0],D=duD(),mine=B.ph==='me'&&!S.w;
 if(S.info)return b2infX(duInfo(S,S.info),'duinfo',S.info);if(S.w)return'<p class="b2t">Вы смотрите дуэль. Карты в руках скрыты.</p>';
 if(S.sel!=null&&U.hand[S.sel]){const hr=roster.find(x=>x.id===U.id),from=hr&&(duSrc(hr,U.bd)[duRoot(U.hand[S.sel])]||'украдена у соперника в этой дуэли');if(mine)return b2say(B,S,P).replace('<div class="b2gl">',(from?'<p class="small mut" style="margin:4px 0">Откуда карта: '+esc(from)+'</p>':'')+'<div class="b2gl">');const c=b2eff(B,0,U.hand[S.sel]);return`<div class="b2t ${S.more?'more':''}" data-a="wmore"><p class="b2w"><b>${esc(c.n)}</b> · цена ${c.c} · ${esc(b2words(c))}</p><div class="b2gl">${b2gloss(c)}</div></div>`}
 const off=!(NET.online||[]).includes(E.pid);
 if(!mine)return`<p class="b2t">${off?esc(E.name)+' не в сети. Дуэль подождёт: когда соперник вернётся, она продолжится с этого места.':'Ходит '+esc(E.name)+'. Пока можно рассмотреть свои карты и нажать на соперника.'}</p>${off?`<button class="btn" data-a="duoff">${S.q2?'Точно закончить?':'Закончить без победителя'}</button>`:''}`;
 const free=U.hand.some((_,q)=>b2can(B,0,q)),car=Math.min(B2STY[U.sty].carry,U.en),nd=duDry(U);if(U.lk)return`<p class="b2t">Вы готовите «${esc(b2card(U.chn[0]).n)}»: она сработает в начале вашего следующего хода. Заканчивайте ход.</p>`;
 return`<p class="b2t">${U.sl===2?'Вы были оглушены и пропустили ход. ':E.sl===1?esc(E.name)+' оглушён — вы ходите ещё раз. ':''}${U.tn===DU.HOT+1?'Бой накаляется: теперь удары обоих каждый ход сильнее на 1. ':''}${nd?'Туман душит: в конце хода потеряете '+nd+' здоровья, дальше больше. ':''}${U.st.wound?'Рана отнимет '+Math.min(U.hp,U.st.wound)+' в конце хода. ':''}${!free?'Заряда больше ни на что не хватает.'+(car?' В следующий ход перейдёт '+car+'.':''):U.tn===1?'Щит держится весь ход соперника и спадает к вашему следующему. Инициатива ♦ откроется со второго хода.':E.sh?'У соперника щит '+E.sh+'. Рана и состояния проходят сквозь него.':'Нажмите на карту — увидите, что изменится. На соперника — кто он и чем защищён.'}</p>`}
function duHTML(){const S=duS();if(!S)return'';const B=S.B,D=duD(),mine=!S.w&&B.ph==='me'&&duMine(),P=mine&&!S.busy?b2look(S):null,U=B.hs[0],over=B.ph==='win'||B.ph==='lose',free=U.hand.some((_,q)=>b2can(B,0,q)),W=D.win>=0?D.u[D.win]:null,L=W&&D.u[1-D.win];
 if(over)return`<div class="fight b2 wd wover du">${duField(S,null)}${b2strip(B)}<div class="b2end"><h3 class="h3 ${B.ph==='win'||S.w?'':W?'bad':''}">${!W?'Ничья':S.w?'Победа: '+esc(W.name):B.ph==='win'?'Вы победили':'Победа за соперником'} · счёт ${duScore(D,S.me)}</h3>
  <p class="small">${!W?'Дуэль прервана, счёт не изменился.':D.why==='quit'?esc(L.name)+' сдаётся.':esc(W.name)+' остаётся на ногах: здоровье '+W.hp+' из '+W.max+'.'} ${D.lo?S.B.ph==='win'&&!S.w?` <b>+${D.lo.xp} опыта</b>${UI.duLv&&UI.duLv.id===D.id&&UI.duLv.lv?' · новый уровень: '+UI.duLv.lv:''}.`:` ${esc(W.name)} получает ${D.lo.xp} опыта${D.lo.c?' и может перенять карту «'+esc(CARDS[D.lo.c].n)+'»':''}.`:W?' Награды нет: дуэль кончилась слишком быстро.':''}${D.lo&&S.B.ph==='win'&&!S.w&&typeof acctOn==='function'&&!acctOn()?' <span class="mut">Без аккаунта награда пропадёт, когда закроете игру.</span>':''}</p>${S.w?'':duLootHTML()}
  ${UI.tv?'':S.w?'<button class="btn pri" data-a="duroom">В комнату</button>':`<button class="btn pri" data-a="durev" ${connected()&&(NET.online||[]).includes(B.es[0].pid)?'':'disabled'}>Реванш${(NET.online||[]).includes(B.es[0].pid)?'':' · соперник не в сети'}</button><button class="btn" data-a="duroom">В комнату: сменить героя, стиль или колоду</button>`}</div></div>`;
 return`<div class="fight b2 wd du ${mine?'':'wait'} ${S.sel!=null&&U.hand[S.sel]?'csel':S.info?'cinf':''}">${duField(S,P)}
 ${b2strip(B)}<div class="b2say">${connected()||UI.tv?duSay(S,P):'<p class="b2t">Связь пропала, переподключаемся…</p>'}</div>${S.w?(UI.tv?'':'<button class="btn" data-a="duroom">К комнате</button>'):`
 ${b2enHTML(B,S,P,mine&&!S.busy)}
 <div class="whand"><div class="b2hand n${U.hand.length}">${U.hand.map((_,q)=>b2face(B,0,q,S)).join('')}</div></div>
 <button class="btn ${free&&mine?'':'pri'} b2endt" data-a="b2end" ${mine&&!S.busy?'':'disabled'}>${mine||B.ph==='me'?'Конец хода':'Ход соперника'}</button>`}</div>`}
{const base=b2HTML;b2HTML=function(){return UI.scr==='duel'?duHTML():base()}}
{const base=curSheet;curSheet=function(){return UI.scr==='duel'&&(UI.tv||!UI.sheet)?{kind:'b2'}:base()}}
{const base=renderCore;renderCore=function(){if(UI.tv&&duD()&&UI.scr!=='duel'&&duOn()){duOpen();return}
 if(UI.scr==='duel'){if(duS()){if($('#app').innerHTML)$('#app').innerHTML='';renderSheet();renderReveal();b2lag();return}UI.scr=UI.tv?'tv':online()?'room':'home'}base()}}

/* ---------- нажатия ---------- */
for(const[k,fn]of Object.entries({
 b2c(d,S){const i=+d.i;S.info=null;S.more=0;S.q1=S.q2=0;S.sel=S.sel===i?null:i;S.t=0;S.pt=null;{const c=S.sel!=null&&b2card(S.B.hs[0].hand[i]);if(c&&(c.vsp||c.pst||c.unb))S.t=Math.max(0,S.B.es.findIndex((x,q)=>q&&!x.dn))}if(S.sel!=null)try{sfx('card',0,.25)}catch(e){}render()},
 b2go(d,S){duPlay(S,0)},b2bst(d,S){duPlay(S,1)},b2info(d,S){A.duinfo(d)},
 b2e(d,S){const i=+d.i;if(duAim(S)&&duMine()&&!S.busy){if(S.t===i)duPlay(S,0);else{S.t=i;render()}return}A.duinfo({w:'e'+i})},
 b2ch(d,S){duAct('ch',N=>{const ev=b2charge(duView(N,N.cur),0);return ev.length?{ev}:null})},
 b2end(d,S){S.info=null;S.q1=S.q2=0;duAct('turn',N=>({ev:duPass(N)}))}})){const base=A[k];A[k]=function(d,t){if(UI.scr!=='duel')return base.call(this,d,t);const S=duS();if(S&&!S.hold&&(k==='b2c'||k==='b2info'||k==='b2e'||!S.busy))fn(d,S)}}
function duPlay(S,bst){const ci=S.sel;if(ci==null||!duMine())return;const t=S.t===9&&b2wlAim(S)?9:S.t===8&&b2swSel(S)?8:duAim(S)&&S.t>0&&S.t<4&&S.B.es[S.t]&&!S.B.es[S.t].dn?S.t:0,pt=S.pt;flyFrom(document.querySelector('.b2c.on'));S.info=null;S.q1=S.q2=0;
 duAct('card',N=>{const B=duView(N,N.cur),id=B.hs[0].hand[ci];if(!id||!b2can(B,0,ci))return null;if(pt!=null)B.hs[0].pf=pt;else delete B.hs[0].pf;const b=bst&&B.hs[0].ini>0?1:0;if((NET.online||[]).includes(N.u[1-N.cur].pid)&&t!==9&&b2rspList(N.u[1-N.cur],id,t===8).length){N.ask={ci,id,t,b,...(pt!=null?{p:pt}:{})};return{id,bst:b,t1:t,ev:[],t2:'ask'}}const ev=b2play(B,0,ci,t,b);N.sd=B.sd;if(B.ph==='win')duOver(N,N.cur,'hp');else if(B.ph==='lose')duOver(N,1-N.cur,'hp');return{id:b2card(id).sec?'_sec':id,bst:b,t1:t,ev}})}
Object.assign(A,{
 duinfo(d){const S=duS();if(!S||S.hold)return;S.sel=null;S.info=S.info===d.w?null:d.w;render()},
 duquit(){const S=duS(),D=duD();if(!S||S.w||!duOn()||!connected())return;if(!S.q1){S.q1=1;render();return}S.q1=0;duStop(S,D,1-S.me,'quit')},
 duoff(){const S=duS(),D=duD();if(!S||S.w||!duOn()||!connected()||(NET.online||[]).includes(D.u[1-S.me].pid))return;if(!S.q2){S.q2=1;render();return}duStop(S,D,-1,'off')},
 durev(){const D=duD(),R=duRoom();if(!D||D.ph!=='end'||!connected())return;const ps=D.u.map(u=>R.players.find(p=>p.pid===u.pid));if(ps.some(p=>!p)){toast('Соперник вышел из комнаты');return}duGo(ps,{eq:D.eq,first:1-D.first,sc:D.sc})},
 duroom(){UI.b2=null;UI.sheet=null;UI.scr='room';render()},
 dueq(){LS.set('tk.dueq',!duEq())},
 dugo(d){const R=duRoom();if(!R||!isHost()||!connected()||duOn()||(R.G&&!R.G.fin))return;const ps=String(d.p||'0,1').split(',').map(i=>R.players[+i]);if(ps.length!==2||ps.some(p=>!p)||ps.some(p=>!NET.online.includes(p.pid))){toast('Оба соперника должны быть в сети');return}
  const D=R.duel,same=D&&D.u.every(u=>ps.some(p=>p.pid===u.pid)),sc=same?D.sc:{};duGo(ps,{eq:duEq(),sc,first:same?ps.findIndex(p=>p.pid===D.u[1-D.first].pid):null})},
 dudk(d){const m=LS.get('tk.dudk',{})||{};m[d.id]=d.v==='base'?'base':'own';LS.set('tk.dudk',m);const h=roster.find(x=>x.id===d.id);if(h)syncPick(h)},
 dusty(d){if(!B2STY[d.v])return;const m=LS.get('tk.b2s',{})||{};m[d.id]=d.v;LS.set('tk.b2s',m);const h=roster.find(x=>x.id===d.id);if(h)syncPick(h)},
 mkduel(){NET.code=null;NET.room=null;LS.del('tk.snap');UI.lv=0;goOnline({t:'create',pid:NET.pid,hero:strip(myHero()),kind:'duel'})}});
for(const k of ['duinfo','duquit','duoff','durev','duroom','dugo','mkduel'])NORENDER.add(k);
const duEq=()=>LS.get('tk.dueq',true)!==false;
function duGo(ps,o){duSend(duNew(ps,o));duOpen()}
function duStop(S,D,win,why){const N=JSON.parse(JSON.stringify(D));N.ask=null;duOver(N,win,why);N.x={t:'quit',a:S.me,seq:D.x.seq+1,ev:[]};duSend(N);S.hold=null;S.busy=0;S.q=[N];duNext(S)}
// открыть комнату, где дуэль уже идёт, — сразу на поле
{const base=A.openroom;A.openroom=function(d,t){base.call(this,d,t);if(duOn())duOpen()}}

/* ---------- главный экран и комната ---------- */
function duTabHTML(){const me=myHero();if(!NET_OK)return'<p class="small mut">Дуэль работает на сайте игры.</p>';
 return`<section class="tog in"><p class="small mut">Два телефона, два героя: сражаетесь друг с другом картами из своих колод. Раны и вещи дуэль не меняет. Победитель получает опыт и может перенять одну случайную карту соперника.</p>
 <ol class="steps"><li><b>Один</b> создаёт комнату и отправляет сопернику ссылку или код.</li><li><b>Второй</b> открывает ссылку или вводит код.</li><li>Каждый выбирает героя и стиль, хозяин нажимает «Начать дуэль».</li></ol>
 ${NET.code?`<div class="cont"><div><b>Вы в комнате ${esc(NET.code)}</b></div><button class="btn pri" data-a="openroom">Открыть комнату</button></div>`
 :`<div class="togb"><button class="btn pri" data-a="mkduel" ${me?'':'disabled'}>Создать комнату для дуэли</button>
  <div class="join"><label class="sr" for="rcode">Код комнаты</label><input type="text" id="rcode" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="Код из 4 цифр" value="${esc(UI.codeDraft)}"><button class="btn" data-a="joinroom" ${me?'':'disabled'}>Войти по коду</button></div></div>`}
 <p class="small mut">${me?'Вы выйдете героем <b>'+esc(me.name)+'</b> — сменить можно в комнате.':'Сначала создайте героя.'}</p>${me?`<div class="dkmy">${dkMyBtn('',me)}</div>`:''}</section>`}
function duRoomHTML(R){const n=R.players.length,h=myHero(),v=h&&b2sty(h),nn=partyNames(R.players),D=R.duel,sc=D&&Object.keys(D.sc).length?D.u.map(u=>{const i=R.players.findIndex(p=>p.pid===u.pid);return esc(i<0?u.name:nn[i])+' '+(D.sc[u.pid]||0)}).join(' : '):'',on=i=>NET.online.includes(R.players[i].pid),pairs=[];for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)pairs.push([a,b]);
 return`<section class="duroom"><h3 class="h3">⚔ Дуэль один на один</h3>${duLootHTML()}${sc?`<p class="small">Счёт: <b>${sc}</b></p>`:''}
 ${h?`<div class="b2sty"><b>Стиль боя · ${esc(h.name)}</b><div class="b2sw" role="group" aria-label="Стиль боя">${Object.entries(B2STY).map(([k,t])=>`<button class="${v===k?'on':''}" data-a="dusty" data-id="${esc(h.id)}" data-v="${k}" aria-pressed="${v===k}">${t.i} ${t.n}</button>`).join('')}</div><p class="small mut">${DUSTX[v][0].toUpperCase()+DUSTX[v].slice(1)}.</p></div><div class="b2sty"><b>Колода</b>${dkMyBtn('sm',h)}<div class="b2sw two" role="group" aria-label="Колода для дуэли"><button class="${duDk(h)?'':'on'}" data-a="dudk" data-id="${esc(h.id)}" data-v="own" aria-pressed="${!duDk(h)}">Своя · ${b2deck(h).length}</button><button class="${duDk(h)?'on':''}" data-a="dudk" data-id="${esc(h.id)}" data-v="base" aria-pressed="${!!duDk(h)}">Базовая · 30</button></div>${duDk(h)?`<details class="dubase"><summary>30 карт без самых сильных. Посмотреть</summary><p class="small">${Object.entries(dkCnt(duBase(h))).map(([id,n])=>esc(CARDS[id].n)+(n>1?' ×'+n:'')).join(', ')}.</p></details>`:(b2deck(h).length<20?`<p class="small dkwarn">Своих карт пока ${b2deck(h).length}: колода быстро пойдёт по кругу. Базовая сильнее — её можно выбрать кнопкой выше, но карты в ней не ваши.</p>`:'')+b2kit(h,null,'')}</div>`:''}
 ${isHost()?`<button class="opt ${duEq()?'on':''}" data-a="dueq" role="switch" aria-checked="${duEq()}">${duEq()?'✓ Равный бой':'Герои как есть'}<span class="ch">${duEq()?'уровни уравнены, решают колода, вещи и стиль. Кто пришёл с колодой слабее, у того больше здоровья':'уровень и характеристики настоящие: сильный герой останется сильным'}</span></button>
 ${n<2?'<button class="btn pri hgo" disabled>Ждём соперника</button>':pairs.map(([a,b])=>`<button class="btn ${n>2?'':'pri hgo'}" data-a="dugo" data-p="${a},${b}" ${connected()&&on(a)&&on(b)?'':'disabled'}>${n>2?'Дуэль: ':'Начать дуэль · '}${esc(nn[a])} и ${esc(nn[b])}</button>`).join('')}`:`<p class="mut">${n<2?'Ждём соперника.':'Дуэль начинает хозяин комнаты.'}</p>`}</section>`}
// в комнате лежит копия героя: если колода или вещи с тех пор изменились, отправить свежую (один раз на каждое изменение)
let duSynced='';function duSync(R){const me=R.players.find(p=>p.pid===NET.pid),h=me&&roster.find(x=>x.id===me.hero.id);if(!h||!connected())return;const sig=x=>JSON.stringify([x.stats,x.lvl,x.eq,x.dk||0,x.title||0,x.b2s||0,x.db||0]),a=sig(cleanHero(JSON.parse(JSON.stringify(strip(h))))),b=sig(me.hero);if(a!==b&&a!==duSynced){duSynced=a;syncPick(h)}}
{const base=renderRoom;renderRoom=function(){base();const R=NET.room&&NET.room.code===NET.code?NET.room:null;if(!R||UI.tv||(R.G&&!R.G.fin))return;duSync(R);const kd=R.kind==='duel',pk=document.querySelector('#app .pick'),acts=pk&&pk.nextElementSibling,solo=document.querySelector('#app .solo');
 if(solo&&kd)solo.textContent='Вы пока один. Отправьте сопернику ссылку: он откроет её и появится ниже со своим героем.';if(!pk||!acts)return;
 const box=(h,sum)=>{const d=document.createElement('details');d.className='hopt duopt';d.open=!!UI[sum[1]];d.innerHTML='<summary>'+sum[0]+'</summary>';d.addEventListener('toggle',()=>{UI[sum[1]]=d.open?1:0});return d};
 if(kd){pk.insertAdjacentHTML('afterend',duRoomHTML(R));const d=box('',['Или отправиться в экспедицию вместе','duExp']);acts.before(d);d.appendChild(acts)}
 else{const d=box('',['⚔ Дуэль один на один','duBox']);acts.after(d);d.insertAdjacentHTML('beforeend',duRoomHTML(R))}}}
// справка: чем дуэль отличается от боя с врагами
{const base=coGuideHTML;coGuideHTML=function(){const s=base();if(UI.scr!=='duel')return s;return s.replace('<section>','<section><h3>Дуэль</h3><ul>'+['Ходите по очереди. Щит держится весь ход соперника и спадает к вашему следующему.','Одна карта не снимет больше пятой части здоровья, как её ни усиливай; только у нескольких карт с подготовкой предел выше.','В равном бою сумма характеристик у всех одинаковая, но разложены они по-своему: силач бьёт больнее и крепче здоровьем, ловкий каждый ход закрыт щитом.','Рана, слабость и уязвимость тикают в конце хода того, на ком висят.','Оглушённый пропускает ход целиком, но щит у него остаётся. Потом три хода его не оглушить.','Нажмите на своего героя: увидите всю колоду этой дуэли и откуда каждая карта.','🛡 Защитник заслоняет хозяина: пока он жив, удары картами достаются ему. Раны, удары по всем, мины и секреты проходят мимо него, а оглушённый он не защищает.','Приспешник бьёт в конце хода хозяина: сперва чужого приспешника, потом соперника. Чтобы ударить его самого, выберите карту и нажмите на него.','Кто ходит вторым, получает лишний заряд в первый ход и лишнюю ♦. Инициатива открывается со второго хода.','С '+(DU.HOT+1)+'-го хода бой накаляется: удары обоих каждый ход сильнее на 1. Усиления от карт в дуэли вдвое слабее.','С '+(DU.DRY+1)+'-го хода обоих душит туман, и каждый ход сильнее.'].map(x=>'<li>'+x+'</li>').join('')+'</ul></section><section>')}}
if(duOn()&&UI.scr==='room')duOpen();
