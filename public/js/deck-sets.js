// Туманный Компас — готовые колоды и советы: что взять к картам, которые уже есть.
// DK_SET — списки карт («id2» — две штуки). Всё из них продаётся в лавке, недостающее докупается разом со скидкой. y — стиль боя, how — как играть.
const DKS_CUT=.8;
const DK_SET={
 kin:{i:'🔆',n:'Отдача',y:'even',x:'Щит принимает удары и копит отдачу, потом вы возвращаете её одним взмахом.',how:'Первые ходы — только щит. Когда отдачи станет 15 и больше, бейте «Отдать с лихвой» или «Волной».',d:'t_take2 t_ring2 t_par2 t_back2 t_wave2 r_brace2 n_parry2 n_turtle2 n_trench1 y_fort1 q_bash1 r_crossfire2 n_uppercut1 n_shot2 t_blast1'},
 fort:{i:'🏯',n:'Живая крепость',y:'even',x:'Щит не спадает, растёт с каждым ходом и сам становится оружием.',how:'Удержите щит «Стеной щитов» или «Окопаться», удвойте его и ударьте «Щитом в лоб». «Взорвать щит» — последним.',d:'r_brace2 n_trench2 t_twice2 q_bash2 t_blast2 y_fort1 n_turtle2 t_take2 t_back2 r_crossfire2 n_shot2 r_pick2 e_c05-1'},
 parry:{i:'🤺',n:'Парирование',y:'combo',x:'Заставьте соперника ударить в щит — он получит сдачи и откроется.',how:'Заканчивайте ход с щитом и парированием. Если удар пришёл в щит, следующим ходом бейте «Рипостом» и тяжёлыми ударами.',d:'t_par2 t_eye2 t_rip2 w_wire2 w_trap1 n_parry2 n_mirror2 n_turtle1 r_crossfire2 r_pick2 n_uppercut2 n_shot2 r_brace1 n_spear1'},
 hush:{i:'🔇',n:'Гаситель чар',mage:1,y:'even',x:'Против магов: чары срываются, возвращаются в хозяина или лечат вас.',how:'Держите ответы в руке на его ходу. Круги стирайте «Разорвать круг», а «Печать молчания» ставьте перед большим заклинанием.',d:'t_void2 t_mir2 t_drink2 t_sil2 t_circ2 t_hunt2 e_p19-2 q_gauze1 r_crossfire2 n_shot2 r_pick2 n_bite2 r_brace1'},
 turn:{i:'🎭',n:'Ход соперника',y:'even',x:'Вы играете в чужой ход: ответы, секреты и стойка, которая даёт ответить дважды.',how:'«Стойка ответа» и карты-ответы в руке. В походе ответ сработает сам, когда враг ударит.',d:'t_std2 e_c18-2 e_c16-2 e_f16-2 e_b18-2 e_p18-2 t_void2 t_mir2 x_vanish1 r_crossfire2 n_shot2 r_pick2 n_uppercut1'},
 fire:{i:'🔥',n:'Маг огня',el:'fire',y:'combo',x:'Замыкаете круг огня снова и снова: каждое замыкание поджигает врага.',how:'Дешёвые заклинания заводят круг, «Последний уголь» бьёт сильнее по заведённому.',d:'e_f06-2 e_f03-2 e_fire2 e_f12-2 e_f14-2 e_f02-2 e_f07-2 e_f01-2 y_ember2 f_ember1 e_f18-1 e_f16-2 e_f19-2 n_oil1'},
 ice:{i:'❄',n:'Маг льда за стеной',el:'cold',y:'combo',x:'Ледяная стена держит удары, а холод сковывает врага.',how:'Стену ставьте первой. «Расколоть лёд» — когда круг уже заведён.',d:'e_c21-2 e_c12-1 e_c14-1 e_ice2 e_c01-2 e_c18-1 e_c16-1 e_c19-2 e_c05-1 e_c03-2 e_c09-2 e_c04-2 f_frost1 n_shot2 r_crossfire2'},
 venom:{i:'🩸',n:'Чума',y:'combo',x:'Раны растут от каждой карты и добивают врага, пока вы прячетесь.',how:'Сначала раны, потом «Разбередить» и «Вскрыть вены»: они бьют тем сильнее, чем больше ран.',d:'n_curse2 n_rune1 n_acid2 e_venom2 e_p02-2 e_p05-1 q_rip2 e_p08-1 e_p03-1 e_p10-1 e_p19-2 n_spider2 n_smoke2 n_parry2 r_brace1'},
 pack:{i:'🐾',n:'Вожак и стая',y:'even',x:'Три зверя, и каждая ваша карта делает их сильнее.',how:'Зверь бьёт со следующего хода, поэтому зовите рано и берегите заслоном.',d:'m_wolf2 m_mole2 m_miner1 m_moss1 m_guide1 b_fangs2 b_feed2 b_howl2 b_shield1 b_train1 v_body1 b_duo2 v_pack1 n_parry2 r_brace1 r_crossfire2'},
 siege:{i:'🏰',n:'Осада',y:'even',x:'Бьёте из-за своей стены, а потом обрушиваете её на врага.',how:'Стена, «Из-за укрытия», «Таран». Когда стена треснет — «Обвалить стену».',d:'h_stone2 h_perch2 h_fix1 h_fall2 h_ram2 n_shot2 r_crossfire2 r_pick2 n_uppercut2 n_spear2 n_turtle2 n_parry2 r_brace1'}};
const dkSetIds=s=>DK_SET[s].l||(DK_SET[s].l=DK_SET[s].d.split(' ').flatMap(x=>{const q=+x.slice(-1),id=x.slice(0,-1).replace(/-$/,'');return Array(q).fill(id)}));

/* ---------- что с чем играет ---------- */
// связка: первая карта ищет вторую. w — насколько важна, t — почему
const dkHit=c=>!!(c.dmg&&c.c<=1),DKL=[
 [c=>c.kdm||c.ktd,c=>c.sh>=6||c.ka,1.1,'щит копит для неё отдачу','тратит отдачу вашего щита'],
 [c=>c.rip,c=>c.par,2,'даёт парирование для «Рипоста»','сильнее после вашего парирования'],
 [c=>c.par,c=>c.sh>=6,.6,'щит нужен, чтобы парировать','возвращает удар, который принял ваш щит'],
 [c=>c.dsh||c.shb||c.shx||c.dsx,c=>c.sh>=6||c.hold,1,'щит станет оружием','бьёт вашим щитом'],
 [c=>c.rsx,c=>c.rsp,1.6,'ответ для вашей стойки','даёт отвечать дважды'],
 [c=>c.pb||c.pat||c.pk||c.pbn||c.fac,c=>c.pet||c.egg,1.4,'зверь для карт усиления','усиливает ваших зверей'],
 [c=>c.fon||c.fex||c.fbx,c=>c.fld,1.6,'меняет поле','сильнее на вашем поле'],
 [c=>c.won||c.wfx||c.wbm||c.wtk,c=>c.wal,1.6,'стена для ваших карт','нужна к вашей стене'],
 [c=>c.pw||c.det,c=>c.wound,1,'раны для ваших добивающих карт','сильнее от ран, которые вы наносите'],
 [c=>c.env||c.cmb||c.gw,dkHit,.5,'дешёвый удар для серии','разгоняет ваши дешёвые удары'],
 [c=>c.dmg>=9,c=>c.vuln,.6,'открывает врага под тяжёлый удар','тяжёлый удар по уязвимому'],
 [c=>c.self,c=>c.ls||c.heal,.8,'вернёт здоровье, которым вы платите','удар в обмен на здоровье'],
 [c=>c.low,c=>c.self,.6,'помогает опуститься до слабого здоровья','сильнее, когда вы ранены']],
 DKLE=(a,b)=>B2ELS.includes(a.el)&&a.el===b.el&&!a.pet&&!b.pet;
const dkCir=c=>!!(c.cir||c.cbd||c.cbs||c.cbw);
// насколько карта ложится к списку C: счёт и главная причина
function dkFitTo(c,C){let v=0,top=0,why='';const add=(q,t)=>{v+=q;if(q>top){top=q;why=t}};
 for(const[a,b,w,ta,tb]of DKL){const A=a(c),Bb=b(c);if(!A&&!Bb)continue;const na=C.filter(x=>x!==c&&a(x)).length,nb=C.filter(x=>x!==c&&b(x)).length;if(Bb&&na)add(w*Math.min(4,na)/Math.max(1,nb/6),ta);if(A){if(nb>=(w>1.3?1:4))add(w*Math.min(6,nb)*.6/Math.max(1,na/3),tb);else v-=nb?1:2.5}}
 if(B2ELS.includes(c.el)&&!c.pet){const n=C.filter(x=>x!==c&&DKLE(c,x)).length;if(n>=3)add(Math.min(8,n)*(dkCir(c)||c.spl?.45:.3),'та же стихия: '+B2EON0(c.el))}
 if(c.syn){const n=C.filter(x=>x.el===c.syn&&!x.syn).length;if(n>=2)add(Math.min(5,n)*.5,'связка со стихией: '+B2EON0(c.syn));else v-=2}
 return{v,why,top}}
const B2EON0=e=>({fire:'огонь',cold:'лёд',bolt:'молния',poison:'яд',mist:'туман'})[e]||e;
const dkBuyOk=h=>UI.scr==='home'&&!heroBusy(h);
// что добавить к колоде: из запаса и из лавки. Лучшие q карт с причиной
function dkRec(h,q){const D=deckOf(h).map(b2card).filter(Boolean),cnt=dkCnt(deckOf(h).map(x=>CARDS[x].base||x)),res=dkCnt(dkRes(h)),L=[];const N=f=>D.filter(f).length,noA=N(c=>c.dmg||c.wound)<8,noD=N(c=>c.sh||c.csh||c.heal)<6;
 const seen=new Set(),put=(id,own)=>{if(seen.has(id)||(cnt[id]||0)>=2||['strike','guard','feint'].includes(id))return;const c=b2card(id);if(!c)return;seen.add(id);const f=dkFitTo(c,D);if(f.top<1.2)return;const need=noA&&(c.dmg||c.wound)?1:noD&&(c.sh||c.heal)?1:0;L.push({id,own,why:f.why,v:f.v+dkVal(c)*1.6+need*1.2+(own?1.2:0)+(CARDS[id].leg?1:0)-(c.c>=3?.6:0)-(cnt[id]?.5:0)})};
 Object.keys(res).forEach(id=>put(id,1));if(dkBuyOk(h))shopCards().forEach(id=>{if(shopOwn(h,id)<SHOP.max)put(id,0)});
 L.sort((a,b)=>b.v-a.v);const R=[],w={};for(const x of L){if((w[x.why]||0)>=2)continue;w[x.why]=(w[x.why]||0)+1;R.push(x);if(R.length>=q)break}return R}
// самая лишняя карта: её место займёт новая, если колода полна
function dkWorst(h){const D=deckOf(h),own=dkCnt(dkColl(h)),C=D.map(b2card),fix=new Set(deckParts(h).ex);let w=null;D.forEach((id,i)=>{const base=CARDS[id].base||id;if(!own[base]||fix.has(id)||CARDS[id].leg)return;const v=dkFitTo(C[i],C).v+dkVal(C[i])*1.6;if(!w||v<w.v)w={id:base,v}});return w&&w.id}

/* ---------- готовые колоды героя ---------- */
function dkSetInfo(h,s){const L=dkSetIds(s),have=dkCnt(dkColl(h)),need=dkCnt(L),miss=[];for(const id in need)for(let q=have[id]||0;q<need[id];q++)miss.push(id);
 const D=new Set(dkOf(h).a);let fit=0;for(const id in need)if(D.has(id))fit+=1;const f0=dkCnt(deckOf(h).map(x=>CARDS[x].base||x));for(const id in need)if(f0[id]&&D.has(id))fit+=1;
 return{s,n:L.length,miss,fit,gold:Math.ceil(miss.reduce((a,id)=>a+shopPrice(id),0)*DKS_CUT)}}
const dkSetsFor=h=>Object.keys(DK_SET).map(s=>dkSetInfo(h,s)).sort((a,b)=>b.fit-a.fit||a.gold-b.gold);
// собрать: купить недостающее (если просили и хватает золота), остальное заменить самыми подходящими картами героя
function dkSetGo(h,s,buy){const I=dkSetInfo(h,s),K=DK_SET[s],k=dkOf(h);if(!K)return false;dkSlots(h);dkKeep(h);if(buy){if(!dkBuyOk(h)||h.gold<I.gold)return false;h.gold-=I.gold;k.a.push(...I.miss)}
 const have=dkCnt(dkColl(h)),L=[],use={};for(const id of dkSetIds(s))if((use[id]||0)<(have[id]||0)){use[id]=(use[id]||0)+1;L.push(id)}
 const lack=dkSetIds(s).length-L.length;if(lack>0){const C=dkSetIds(s).map(b2card),P=dkColl(h).filter(id=>{if(use[id]>0){use[id]--;return false}return true}).map((id,q)=>({id,q,v:dkFitTo(b2card(id),C).v+dkVal(b2card(id))*2.2})).sort((a,b)=>b.v-a.v||a.q-b.q);const n={};L.forEach(id=>n[id]=(n[id]||0)+1);for(const x of P){if(L.length>=dkSetIds(s).length)break;if((n[x.id]||0)>=(['strike','guard'].includes(x.id)?3:2))continue;n[x.id]=(n[x.id]||0)+1;L.push(x.id)}}
 const S=dkSlots(h),old=S.findIndex(x=>x.n===K.n);if(old>=0)k.i=old;else if(S.length<DKS_MAX){S.push({n:K.n,y:K.y,d:[]});k.i=S.length-1}
 const c=S[k.i];c.n=K.n;c.y=K.y;c.d=L;dkLay(h,L.slice(0,DK_MAX-deckParts(h).ex.length));dkSty(h,K.y);UI.dkau=0;UI.dkv='deck';toast('Колода «'+K.n+'» готова: '+deckOf(h).length+' карт'+(lack>0&&!buy?', '+lack+' заменил вашими':''));return true}
const dkSetHTML=(h,I,best)=>{const K=DK_SET[I.s],open=UI.dkst===I.s,buy=dkBuyOk(h),m=I.miss.length,poor=buy&&m&&h.gold<I.gold,full=dkSlots(h).length>=DKS_MAX&&!dkSlots(h).some(x=>x.n===K.n);
 return`<div class="dkm dkst ${best?'best':''}">${best?'<em>Лучше всего к вашим картам</em>':''}<b>${K.i} ${K.n}${K.mage?' <i class="mg">против магов</i>':''}</b><span>${K.x}</span><small>${m?`Есть ${I.n-m} из ${I.n} карт`:'Все '+I.n+' карт уже ваши'} · ${B2STY[K.y].i} ${B2STY[K.y].n}</small>
 ${open?`<span class="how"><b>Как играть.</b> ${K.how}</span><ul class="dkli">${Object.entries(dkCnt(dkSetIds(I.s))).map(([id,q])=>{const g=dkCnt(dkColl(h))[id]||0;return`<li class="${g>=q?'':'lo'}"><span>${b2card(id).c}</span>${esc(CARDS[id].n)}${q>1?' ×'+q:''}${g>=q?'':' — нет '+(q-g)}</li>`}).join('')}</ul>`:''}
 <div>${!m?`<button class="btn sm pri" data-a="dkset" data-h="${esc(h.id)}" data-v="${I.s}">Собрать</button>`:`${buy?`<button class="btn sm pri" data-a="dkset" data-h="${esc(h.id)}" data-v="${I.s}" data-b="1" ${poor?'disabled':''}>${poor?`Не хватает ${I.gold-h.gold} золота`:`Докупить и собрать · ${I.gold}`}</button>`:''}<button class="btn sm" data-a="dkset" data-h="${esc(h.id)}" data-v="${I.s}">Из того, что есть</button>`}<button class="btn sm ghost" data-a="dkseto" data-v="${I.s}" aria-expanded="${open}">${open?'Свернуть':'Состав'}</button></div>${full?'<small class="lo">Все места заняты: заменит открытую колоду.</small>':''}</div>`};
const dkSetsHTML=h=>{const L=dkSetsFor(h);return`<p class="small"><b>Готовые колоды.</b> Ближе к вашим картам — выше. Прежняя колода останется${dkBuyOk(h)?', недостающее докупаем со скидкой 20%':''}.</p><div class="dkmx">${L.map((I,i)=>dkSetHTML(h,I,!i&&I.fit>=4)).join('')}</div>`};
// «подойдёт к вашей колоде»
const dkRecHTML=h=>{const L=dkRec(h,6);if(!L.length)return'';const full=dkFull(h),out=full&&dkWorst(h);return`<h3 class="h3">Подойдёт к этой колоде</h3>${full&&out?`<p class="small mut">Колода полна: новая карта встанет вместо «${esc(CARDS[out].n)}», она подходит хуже всех.</p>`:''}<div class="dkgrid dkrc">${L.map(x=>{const p=shopPrice(x.id),no=!x.own&&h.gold<p||full&&!out;return dkCardHTML(h,x.id,1,`<span class="small why">${x.why}</span><button class="btn sm ${no?'':'pri'}" data-a="dkrec" data-h="${esc(h.id)}" data-c="${x.id}" data-b="${x.own?'':1}" ${no?'disabled':''}>${x.own?'В колоду':'Купить · '+p}</button>`)}).join('')}</div>`};
// пометка на карте в награде и в лавке
const dkWhy=(h,id)=>{const c=b2card(id);if(!c)return'';const f=dkFitTo(c,deckOf(h).map(b2card).filter(Boolean)),K=Object.keys(DK_SET).filter(s=>dkSetIds(s).includes(id)).map(s=>DK_SET[s].i+' '+DK_SET[s].n);return(f.top>=1.2?`<span class="small why">✓ ${f.why}</span>`:'')+(K.length?`<span class="small mut">${K.slice(0,2).join(' · ')}</span>`:'')};

/* ---------- кнопка «Моя колода» ---------- */
const dkMyHero=()=>{if(UI.scr==='game'&&G)return online()?G.heroes.find(x=>x.pid===NET.pid):act();const ok=h=>h&&!h.watch;return[roster.find(h=>h.id===UI.sel[0]),myHero(),shopHero()].find(ok)};
const dkMyBtn=(cls,h)=>{h=h||dkMyHero();return h?`<button class="btn ${cls||''}" data-a="mydeck" data-id="${esc(h.id)}">🎴 Моя колода</button>`:''};
// чья колода открыта: между экспедициями героя меняют прямо здесь
const dkWho=h=>{const L=UI.scr==='home'?roster.filter(x=>!x.watch):[];return L.length>1?`<div class="pick dkwho">${L.map(x=>`<button class="pk ${x===h?'on':''}" data-a="deck" data-id="${esc(x.id)}" aria-pressed="${x===h}"><b>${esc(x.name)}</b><span>${x.gold} золота</span></button>`).join('')}</div>`:''};
Object.assign(A,{
 mydeck(d){const h=(d&&d.id&&dkHero(d.id))||dkMyHero();if(!h){toast('Сначала создайте героя');return}UI.dkau=d&&d.v==='sets'?1:0;UI.dkst=null;UI.sheet={kind:'deck',id:h.id}},
 dkseto(d){UI.dkst=UI.dkst===d.v?null:d.v},
 dkset(d){const h=dkHero(d.h);if(!h||!deckEdit(h)||!DK_SET[d.v])return;if(dkSetGo(h,d.v,!!d.b)){try{sfx('buff',0,.6)}catch(e){}dkSave2(h)}},
 dkrec(d){const h=dkHero(d.h),id=d.c;if(!h||!deckEdit(h)||!CARDS[id])return;const k=dkOf(h),buy=!!d.b,full=dkFull(h),out=full&&dkWorst(h);if(full&&!out)return;
  if(buy){const p=shopPrice(id);if(!dkBuyOk(h)||!shopCards().includes(id)||h.gold<p||shopOwn(h,id)>=SHOP.max)return;h.gold-=p;k.a.push(id)}else{const j=k.r.indexOf(id);if(j<0||!dkRes(h).includes(id))return;k.r.splice(j,1)}
  if(out)k.r.push(out);toast('«'+CARDS[id].n+'» — в колоде'+(out?' вместо «'+CARDS[out].n+'»':''));dkSave2(h)}});
