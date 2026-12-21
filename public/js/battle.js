// Туманный Компас — новый бой: правила. Экран — в battle-ui.js. Пока живёт только в «Пробном бою» рядом со старым.
// Враг — одно существо: здоровье, щит и намерение, которое видно заранее. У героя 5 карт в руке и один ресурс — заряд.
// Заряд: в первый ход 3, дальше на 1 больше, не выше 6; до двух непотраченных переносятся. Рука добирается до пяти.
// Состояний пять: рана (яд, кровь, огонь), слабость, уязвимость, оглушение, регенерация. Всё тикает раз в раунд, после хода врага.
// Состояние боя B — обычный объект без функций: его можно копировать (так считается предсказание хода) и потом слать по сети.
const B2={EN0:3,ENM:6,CARRY:2,HAND:5,HMAX:8,HP:2,     // герой: заряд, рука, во сколько раз больше здоровья, чем в старом бою
 FHP:1.75,FHPL:.16,FDMG:2.45,FDMGL:.13,PHP:1.2,PDMG:.85,GRD:.45,ULT:1.55,RAGE:.17,BOSS:1.35}; // враг: здоровье и удар, их рост с уровнем и с числом героев
const B2ST={wound:['Рана','🩸','в конце раунда теряет столько здоровья, потом рана слабеет на 1'],weak:['Слабость','⬇','бьёт на треть слабее; число — сколько раундов'],
 vuln:['Уязвимость','🎯','получает в полтора раза больше урона; число — сколько раундов'],stun:['Оглушение','💫','пропускает ход'],regen:['Регенерация','✚','в конце раунда лечится на это число, потом оно падает на 1; при полном здоровье не тратится']};
const B2FX={dmg:['⚔','урона'],sh:['🛡','щита'],heal:['❤','здоровья'],wound:['🩸','раны'],weak:['⬇','слабости'],vuln:['🎯','уязвимости'],stun:['💫','оглушение'],regen:['✚','регенерации'],draw:['🃏','карт взять'],en:['⚡','заряда'],pow:['💪','к ударам до конца боя']};

/* ---------- карты ---------- */
// основа и карты призваний написаны заново: c цена, dmg урон, sh щит, cmb +урон за каждую сыгранную в этот ход карту,
// ifv прибавка к урону по уязвимому, per +урон за каждое состояние врага, hold щит не спадёт, x сгорает, aoe по всем врагам, all всему отряду
const B2CARDS={
 strike:{c:1,dmg:6},guard:{c:1,sh:6},feint:{c:1,weak:1,draw:1},
 smash:{c:3,dmg:15,ifv:6},roar:{c:1,pow:2},hack:{c:2,dmg:8,wound:3},fury:{c:3,pow:4,draw:1,x:1},
 dash:{c:0,dmg:3,draw:1},dodge:{c:1,sh:4,draw:1},loop:{c:2,dmg:5,cmb:3},boost:{c:0,en:2,x:1},
 weakspot:{c:1,vuln:2,draw:1},reckon:{c:1,draw:2},reagent:{c:2,wound:5},analysis:{c:2,sh:10,draw:1},
 flash:{c:3,stun:1,x:1},talk:{c:1,weak:2,sh:3},scoop:{c:2,dmg:9,per:4},inspire:{c:2,regen:2,sh:3,pow:1},
 k_ward:{c:2,sh:9,dmg:5},k_vigil:{c:2,sh:7,hold:1},k_flash:{c:3,stun:1,weak:1,x:1},k_steady:{c:1,dmg:5,draw:1}};
const B2KEYS=['dmg','sh','heal','wound','weak','vuln','stun','regen','draw','en','pow'];
const b2c={};
// остальные карты пересчитываются из старых: одно число вместо серий, яд, кровь и огонь — рана, шипы — щит; цена — по силе карты
function b2card(id){if(b2c[id])return b2c[id];const C=CARDS[id];if(!C)return null;const base=C.base||id;let o;
 if(B2CARDS[base])o={...B2CARDS[base]};
 else{const s=(C.up&&CARDS[base]||C),d=s.d,n=v=>Math.max(0,Math.round(v));o={};const wide=s.aoe||d.rnd||d.chain;
  if(d.dmg)o.dmg=n(wide?d.dmg*(d.rnd?d.rnd*.55:d.chain?1.15:1.15):d.dmg*(d.hits||1)*(d.hits>1?.85:1)*1.1);if(wide&&d.dmg)o.aoe=1;
  const b=(d.block||0)+(d.thorns||0)*1.2+(d.if&&d.if.block?2:0);if(b)o.sh=n(b);if(d.keep)o.hold=1;if(d.heal)o.heal=n(d.heal*1.6);if(d.regen)o.regen=d.regen;
  const w=(d.poison||0)*.8+(d.bleed||0)*.9+(d.burn||0)*.9;if(w)o.wound=Math.max(1,n(w));if(wide&&!d.dmg)o.aoe=1;
  if(d.weak)o.weak=Math.min(3,d.weak);if(d.vuln)o.vuln=Math.min(3,d.vuln);if(d.stun){o.stun=1;o.x=1}if(d.frz)o.weak=(o.weak||0)+1;
  if(d.draw)o.draw=d.draw;if(d.en)o.en=d.en;if(d.fury)o.pow=d.fury;if(d.if&&d.if.dmg)o.ifv=d.if.dmg;if(d.pst)o.per=d.pst;if(d.all)o.all=1;if(s.x)o.x=1;
  // сильные карты (раньше их усиление стоило 2 и больше) — крупнее и дороже: на них стоит копить заряд
  const big=s.c>=3?1.9:s.c>=2?1.45:1;if(big>1)for(const k of ['dmg','sh','heal','wound'])if(o[k])o[k]=n(o[k]*big);
  if(!B2KEYS.some(k=>o[k]))o.draw=1;
  const v=(o.dmg||0)/6*(o.aoe?1.35:1)+(o.sh||0)/6.3*(o.all?1.5:1)*(o.hold?1.15:1)+(o.heal||0)/5*(o.all?1.5:1)+(o.wound||0)*((o.wound||0)+1)/2/7*(o.aoe?1.4:1)+(o.weak||0)*.55*(o.aoe?1.3:1)+(o.vuln||0)*.55+(o.stun||0)*2.6+(o.regen||0)*((o.regen||0)+1)/2/5.5*(o.all?1.5:1)+(o.draw||0)*.75+(o.en||0)*.9+(o.pow||0)*.8*(o.all?1.5:1)+(o.ifv||0)/14+(o.per||0)/5;
  o.c=Math.max(0,Math.min(6,Math.round(v*(o.x?.82:1)-.1)))}
 if(C.up)for(const k of ['dmg','sh','heal','wound','regen'])if(o[k])o[k]=Math.ceil(o[k]*1.3);
 if(C.up&&!['dmg','sh','heal','wound','regen'].some(k=>o[k])&&o.c>0)o.c--;
 o.n=C.n;o.id=id;o.foe=!!(o.dmg||o.wound||o.weak||o.vuln||o.stun);o.ally=!o.foe&&!o.all&&!!(o.sh||o.heal||o.regen);return b2c[id]=o}
// колода: основа, карты призвания (первые две по две), найденные; из вещей свои карты дают только артефакты
function b2deck(h){const cl=ARCH_CARDS[h.arch]||[],dk=h.dk||{},d=['strike','strike','strike','guard','guard','guard','feint',...cl,...cl.slice(0,2),...(dk.a||[]).filter(id=>CARDS[id])];
 for(const id of dk.r||[]){const j=d.indexOf(id);if(j>=0)d.splice(j,1)}for(const id of dk.u||[]){const j=d.indexOf(id);if(j>=0&&CARDS[id+'_up'])d[j]=id+'_up'}
 const ex=eqList(h).filter(id=>IT[id].r&&IT[id].card).map(id=>IT[id].card).concat(setCards(h));if(h.title&&TITLES[h.title])ex.push(TITLES[h.title].card);
 return[...d.slice(0,Math.max(8,30-ex.length)),...ex]}
// характеристики: сила — удар, ловкость — щит, разум — рана, обаяние — лечение. Дорогая карта берёт от них больше.
const b2stat=(U,s,c)=>Math.floor((U.b[s]||0)*(.4+.3*Math.min(4,c)));
function b2eff(B,i,id){const U=B.hs[i],c=b2card(id),o={...c};if(o.dmg)o.dmg+=b2stat(U,'str',c.c)+(c.cmb||0)*U.pl;if(o.sh)o.sh+=b2stat(U,'agi',c.c);if(o.wound)o.wound+=Math.floor(b2stat(U,'mind',c.c)*.7);if(o.heal)o.heal+=b2stat(U,'cha',c.c);if(o.regen)o.regen+=Math.floor(b2stat(U,'cha',c.c)/3);return o}

/* ---------- враги ---------- */
const b2st0=()=>({wound:0,weak:0,vuln:0,stun:0,regen:0});
function b2moves(F,q){const z=F.z||[],hit=z.filter(Z=>Z.t==='atk'&&Z.act.atk),def=z.filter(Z=>Z.t==='def'),M=[];const mk=Z=>({i:'hit',n:Z.n,v:Math.max(3,Math.round(Z.act.atk*(Z.act.hits||1)*q.d)),weak:Z.act.weak||0,vuln:Z.act.vuln||0});
 const H=hit.map(mk);if(!H.length)H.push({i:'hit',n:def[0]?def[0].n:'Удар',v:Math.max(3,Math.round(5*q.d)),weak:0,vuln:0});
 const D=def.map(Z=>({i:'guard',n:Z.n,sh:Math.round(Z.hp*B2.GRD*q.h),v:Math.max(2,Math.round((Z.act.atk||2)*(Z.act.hits||1)*q.d*.55))}));
 const u=F.ult&&F.ult.a,U=u?{i:'ult',n:F.ult.n,all:1,v:u.atk?Math.round(u.atk*(u.hits||1)*(u.hits>1?.75:1)*q.d*B2.ULT*.72):0,weak:Math.min(2,(u.weak||0)+(u.sn?1:0)),vuln:Math.min(2,u.vuln||0),heal:u.heal?Math.round(u.heal*q.h*1.2):0}:null;
 // первый ход мягче: враг прикрывается и бьёт вполсилы — есть время осмотреться
 M.push(D[0]||{...H[0],v:Math.round(H[0].v*.6)},H[0],q.n>1?{...(H[1]||H[0]),all:1,v:Math.round((H[1]||H[0]).v*.72)}:H[1]||H[0]);if(U)M.push({i:'wind',n:U.n},U);if(D[1])M.push(D[1]);return M}
function b2form(F,name,art,q,k){const hp=(F.z||[]).filter(Z=>Z.t!=='skl').reduce((a,Z)=>a+Z.hp,0);return{name,art,hp:Math.max(10,Math.round(hp*q.h*k)),mv:b2moves(F,q)}}
function b2foes(k,L,n){const F=foeNorm(FOES[k]||FOES[0]),boss=!!(F.boss||F.qb),q={h:B2.FHP*(1+B2.FHPL*(L-1))*(1+B2.PHP*(n-1)),d:B2.FDMG*(1+B2.FDMGL*(L-1))*(1+B2.PDMG*(n-1))*(boss?B2.BOSS:1),n},A=addsOf(k),art=F.art||'dng-'+k,nm=F.name||(DNG[k]&&DNG[k].t)||'Враг';
 const fm=[b2form(F,nm,art,q,A&&!boss?.85:F.p2?.8:1)];if(F.p2)fm.push(b2form(F.p2,F.p2.name,art,q,.8));
 const U=(f,x)=>({name:f.name,art:f.art,hp:f.hp,max:f.hp,sh:0,st:b2st0(),pow:0,mv:f.mv,mi:0,tg:0,fm:[],dn:0,...x}),es=[U(fm[0],{fm:fm.slice(1),boss:boss?1:0})];
 if(A&&!boss){const a=ADDS[A[0]],m=Math.min(2,n<2?1:A[1]);for(let i=0;i<m;i++){const v=Math.max(2,Math.round(a.atk*(a.hits||1)*q.d*.6));es.push(U({name:a.n,art:a.art,hp:Math.round(a.hp*q.h*.8),mv:[{i:'hit',n:'Удар',v,weak:a.weak||0,vuln:a.vuln||0}]},{add:1}))}}return es}

/* ---------- ход боя ---------- */
function b2new(list,k){const L=Math.max(1,Math.round(list.reduce((a,h)=>a+(h.lvl||1),0)/list.length)),B={k,L,r:0,ph:'me',cur:0,seq:0,
 hs:list.map(h=>{const hp=hpMax(h)*B2.HP;return{id:h.id,name:h.name,arch:h.arch,color:h.color,hp,max:hp,sh:0,st:b2st0(),pow:0,en:0,pl:0,dn:0,hold:0,b:Object.fromEntries(ST.map(s=>[s,Math.max(0,eff(h,s)-2)])),draw:shuffle(b2deck(h)),hand:[],disc:[]}}),es:b2foes(k,L,list.length)};
 b2round(B);return B}
const b2live=a=>a.map((u,i)=>u.dn?-1:i).filter(i=>i>=0);
function b2take(U,n){for(let q=0;q<n&&U.hand.length<B2.HMAX;q++){if(!U.draw.length){if(!U.disc.length)return;U.draw=shuffle(U.disc);U.disc=[]}U.hand.push(U.draw.pop())}}
const b2en=r=>Math.min(B2.ENM,B2.EN0+r-1);
function b2round(B){B.r++;B.ph='me';for(const U of B.hs){if(U.dn)continue;if(!U.hold)U.sh=0;U.hold=0;U.pl=0;U.en=b2en(B.r)+Math.min(B2.CARRY,U.en);b2take(U,Math.max(0,B2.HAND-U.hand.length))}
 const al=b2live(B.hs);B.es.forEach(E=>{if(!E.dn)E.tg=al[Math.floor(Math.random()*al.length)]});if(B.hs[B.cur].dn)B.cur=al[0]}
const b2mv=E=>E.mv[E.mi%E.mv.length];
// сколько ударит с поправками: слабость бьющего, уязвимость цели
const b2val=(S,T,v)=>{v+=S.pow||0;if(S.st.weak)v=Math.floor(v*2/3);if(T&&T.st.vuln)v=Math.floor(v*1.5);return Math.max(0,v)};
function b2hit(S,T,v,ev,w){v=b2val(S,T,v);const b=Math.min(T.sh,v);T.sh-=b;const l=Math.min(T.hp,v-b);T.hp-=l;ev.push({w,t:'dmg',v:l,b});return l}
const b2add=(T,k,v,ev,w)=>{if(!v)return;T.st[k]=k==='weak'||k==='vuln'?Math.min(3,T.st[k]+v):T.st[k]+v;ev.push({w,t:k,v})};
// враг без здоровья: у босса — вторая жизнь, иначе падает; когда пал главный, подручные разбегаются
function b2dead(B,ev){B.es.forEach((E,i)=>{if(E.dn||E.hp>0)return;if(E.fm.length){const f=E.fm.shift();Object.assign(E,{name:f.name,hp:f.hp,max:f.hp,mv:f.mv,mi:0,sh:0,st:b2st0()});ev.push({w:'e'+i,t:'form'});return}E.dn=1;E.hp=0;ev.push({w:'e'+i,t:'dead'})});
 if(B.es[0].dn)B.es.forEach((E,i)=>{if(!E.dn){E.dn=1;ev.push({w:'e'+i,t:'flee'})}});if(!b2live(B.es).length&&b2live(B.hs).length)B.ph='win'}
function b2lost(B){for(const U of B.hs)if(!U.dn&&U.hp<=0){U.dn=1;U.hand=[]}if(!b2live(B.hs).length)B.ph='lose';else if(B.hs[B.cur].dn)B.cur=b2live(B.hs)[0]}
const b2can=(B,i,ci)=>{const U=B.hs[i],c=U&&!U.dn&&b2card(U.hand[ci]);return!!c&&B.ph==='me'&&c.c<=U.en};
// сыграть карту ci героя i. t — цель: номер врага у атак, номер героя у щита и лечения
function b2play(B,i,ci,t){const ev=[];if(!b2can(B,i,ci))return ev;const U=B.hs[i],id=U.hand[ci],c=b2eff(B,i,id);U.en-=c.c;U.hand.splice(ci,1);if(!c.x)U.disc.push(id);
 const L=b2live(B.es),T=c.foe?(c.aoe?L:[L.includes(t)?t:L[0]]):[];
 for(const j of T){const E=B.es[j],w='e'+j;if(c.dmg){let v=c.dmg;if(c.ifv&&E.st.vuln)v+=c.ifv;if(c.per)v+=c.per*Object.values(E.st).filter(x=>x>0).length;b2hit(U,E,v,ev,w)}
  b2add(E,'wound',c.wound,ev,w);b2add(E,'weak',c.weak,ev,w);b2add(E,'vuln',c.vuln,ev,w);if(c.stun){if(E.im)ev.push({w,t:'immune'});else b2add(E,'stun',1,ev,w)}}
 const A=c.all?b2live(B.hs):[c.ally&&B.hs[t]&&!B.hs[t].dn?t:i];
 for(const j of A){const H=B.hs[j],w='h'+j;if(c.sh){H.sh+=c.sh;ev.push({w,t:'sh',v:c.sh})}if(c.heal){const b=H.hp;H.hp=Math.min(H.max,H.hp+c.heal);ev.push({w,t:'heal',v:H.hp-b})}b2add(H,'regen',c.regen,ev,w);if(c.pow){H.pow+=c.pow;ev.push({w,t:'pow',v:c.pow})}if(c.hold)H.hold=1}
 U.pl++;if(c.en){U.en+=c.en;ev.push({w:'h'+i,t:'en',v:c.en})}if(c.draw)b2take(U,c.draw);b2dead(B,ev);return ev}
// ход одного врага
function b2act(B,i){const ev=[],E=B.es[i],al=b2live(B.hs);if(!E||E.dn||!al.length)return ev;const w='e'+i;E.sh=0;
 if(E.st.stun){E.st.stun=0;E.im=1;ev.push({w,t:'skip'});if(b2mv(E).i==='ult')E.mi++;return ev}E.im=0;
 const M=b2mv(E);E.mi++;
 // каждый полный круг ходов враг злее: отсидеться за щитом не выйдет
 if(E.mi%E.mv.length===0&&!E.add){const v=Math.max(1,Math.round(Math.max(...E.mv.map(m=>m.v||0))*B2.RAGE));E.pow+=v;ev.push({w,t:'pow',v})}
 if(M.i==='wind'){ev.push({w,t:'wind',n:M.n});return ev}
 if(M.sh){E.sh+=M.sh;ev.push({w,t:'sh',v:M.sh})}if(M.heal){const b=E.hp;E.hp=Math.min(E.max,E.hp+M.heal);ev.push({w,t:'heal',v:E.hp-b})}
 const T=M.all?al:[al.includes(E.tg)?E.tg:al[0]];for(const j of T){const H=B.hs[j];if(M.v)b2hit(E,H,M.v,ev,'h'+j);if(M.weak){H.st.weak=Math.min(3,H.st.weak+M.weak);H.fw=1;ev.push({w:'h'+j,t:'weak',v:M.weak})}if(M.vuln){H.st.vuln=Math.min(3,H.st.vuln+M.vuln);H.fv=1;ev.push({w:'h'+j,t:'vuln',v:M.vuln})}}
 b2lost(B);return ev}
// конец раунда: раны, лечение, счётчики. То, что враг наложил в этом раунде, начинает убывать со следующего
function b2tick(B){const ev=[];const one=(U,w)=>{if(U.dn)return;const s=U.st;if(s.wound){const l=Math.min(U.hp,s.wound);U.hp-=l;s.wound--;ev.push({w,t:'dmg',v:l,b:0,wd:1})}if(s.regen&&U.hp>0&&U.hp<U.max){const b=U.hp;U.hp=Math.min(U.max,U.hp+s.regen);s.regen--;ev.push({w,t:'heal',v:U.hp-b})}
  if(s.weak&&!U.fw)s.weak--;if(s.vuln&&!U.fv)s.vuln--;U.fw=U.fv=0};
 B.es.forEach((E,i)=>one(E,'e'+i));b2dead(B,ev);if(B.ph==='win')return ev;B.hs.forEach((H,i)=>one(H,'h'+i));b2lost(B);return ev}
// намерение словами и числом: что сделает враг и кого заденет
function b2int(B,i){const E=B.es[i],M=b2mv(E),many=B.hs.length>1;if(E.st.stun)return{i:'stun',s:'Оглушён: пропустит ход'};if(M.i==='wind'){const U=E.mv[(E.mi+1)%E.mv.length];return{i:'wind',n:M.n,s:'Готовит «'+M.n+'» — сработает через ход'+(U.v?': удар '+b2val(E,null,U.v)+(many?' каждому':''):'')}}
 const T=B.hs[E.tg],v=M.v?b2val(E,M.all?(many?null:B.hs[0]):T,M.v):0,p=[];if(M.v)p.push(many?'удар '+v+' → '+(M.all?'все':T.name):'ударит на '+v);if(M.sh)p.push(many?'щит '+M.sh:'закроется щитом '+M.sh);if(M.heal)p.push('вылечится на '+M.heal);if(M.weak)p.push('ослабит');if(M.vuln)p.push('сделает уязвимым'+(many&&M.all?'и':''));
 const s=p.join(', ')||'выжидает';return{i:M.i,n:M.n,v,all:M.all?1:0,tg:E.tg,s:s[0].toUpperCase()+s.slice(1)}}
// сколько прилетит герою в этот ход врага, уже за вычетом щита
function b2inc(B,j){let n=0;const H=B.hs[j];B.es.forEach((E,i)=>{if(E.dn||E.st.stun)return;const M=b2mv(E);if(M.v&&(M.all||E.tg===j))n+=b2val(E,H,M.v)});return Math.max(0,n-H.sh)}
// бот для настройки баланса и подсказки: перебирает ходы по одному и берёт лучший
function b2bot(B){const i=B.cur;const score=X=>{if(X.ph==='win')return 1e4;let s=0;X.es.forEach((E,j)=>{if(E.dn){s+=25;return}s-=E.hp*1.0+E.fm.reduce((a,f)=>a+f.hp,0);const w=E.st.wound;s+=Math.min(E.hp,w*(w+1)/2)*.8+E.st.vuln*2.5+E.st.weak*3+(E.st.stun?10:0)});
  X.hs.forEach((H,j)=>{if(H.dn)return;const inc=b2inc(X,j),left=H.hp-inc;s-=inc*(left<=0?9:left<H.max*.35?2.2:1.35);s+=H.hp*1.1+H.pow*4+Math.min(H.max-H.hp,H.st.regen*(H.st.regen+1)/2)*.8+Math.min(B2.CARRY,H.en)*1.2+H.hand.length*.5});return s};
 const b0=score(B);let best=null;B.hs[i].hand.forEach((id,ci)=>{if(!b2can(B,i,ci))return;const c=b2card(id),Ts=c.foe&&!c.aoe?b2live(B.es):c.ally?b2live(B.hs):[0];for(const t of Ts){const X=JSON.parse(JSON.stringify(B));b2play(X,i,ci,t);const v=score(X)-b0;if(!best||v>best.v)best={v,ci,t}}});return best&&best.v>0?best:null}
