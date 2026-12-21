// Туманный Компас — бой на картах по зонам. У врага 2–4 зоны, каждая в ход врага делает своё действие.
// Зону атаки закрывает урон, зону защиты — броня карт защиты, сыгранных на неё, зону приёма — карты приёмов.
// Закрытая зона больше не действует. Победа — когда закрыты все зоны.
// Состояние боя лежит в G.fight, поэтому по сети его видят все. В бою весь отряд, кто сейчас на этой земле:
// герои ходят по очереди (f.cur), у каждого своя рука, броня и статусы (f.ps), карты играет его телефон.
// Каждая зона врага в его ход бьёт одного героя, сработавший приём — всех. Враг крепче с каждым героем в бою.
// Каждое действие кладёт в f.fx список событий, поле боя их проигрывает.
const ARCH_ALLY={blade:'ally_blade',ranger:'ally_ranger',seer:'ally_seer',bard:'ally_bard'};
// f.pi — номера героев в G.heroes (−1 — тот, чей ход: так читаются старые сохранения), f.ps — их руки и статусы
const ME=f=>f.ps[f.cur];
if(UI.stOpen==null)UI.stOpen=!!LS.get('tk.stopen',0);
const fhOf=(f,p)=>{const i=f.pi[p];return i>=0&&G.heroes[i]?G.heroes[i]:act()};
const fh=f=>fhOf(f,f.cur);
const fAlive=f=>f.pi.map((_,p)=>p).filter(p=>!f.ps[p].dn&&fhOf(f,p).hp>0);
const uid=p=>'p'+p;
// кто управляет текущим героем боя: его игрок, а если он не в сети — тот, чей ход
function myFight(){const f=G&&G.fight;if(!f||f.over)return false;if(!online())return true;const h=fh(f);return h.pid===NET.pid||(!(NET.online||[]).includes(h.pid)&&myTurn())}
const PLAYS0=2;
// Погода боя (f.mod): у каждой земли своя, бывает не всегда. Меняет правила и видна на поле.
const FIELDS={storm:{n:'Гроза',i:'⛈',x:'в начале хода врага молния бьёт случайного врага на 3; молнии героев бьют на 2 сильнее'},
 fog:{n:'Густой туман',i:'🌫',x:'подручные врага в тумане промахиваются — примерно каждый третий удар мимо'},
 heat:{n:'Зной',i:'☀',x:'горение от карт героев на 2 сильнее'},
 night:{n:'Ночь',i:'🌙',x:'первая карта атаки каждого героя за раунд бьёт на 3 сильнее — удар из темноты'}};
const FIELD_BY={valley:['fog','night','storm'],desert:['heat','night','storm'],isles:['storm','fog','heat'],under:['night','fog']};
const PSTATE=deck=>({draw:shuffle(deck),hand:[],disc:[],energy:PLAYS0,block:0,st:ST0(),dn:0,redo:0,ini:0,nt:0});
// чем больше героев в бою, тем крепче враг: здоровье +75% и удар +30% за каждого героя сверх первого
const partyMul=n=>({h:1+.75*(Math.max(1,n)-1),a:1+.3*(Math.max(1,n)-1)});
const eff=(h,s)=>h.stats[s]+bonus(h,s)[0];
const strB=h=>Math.max(0,eff(h,'str')-2);
// каждая характеристика выше 2 усиливает свою часть карт: сила — урон, ловкость — броню, разум — яд и кровотечение, обаяние — лечение
const statB=(h,s)=>h?Math.max(0,eff(h,s)-2):0;
function heroD(d,h){if(!h)return d;const o={...d};if(o.block)o.block+=statB(h,'agi');if(o.poison)o.poison+=statB(h,'mind');if(o.burn)o.burn+=statB(h,'mind');if(o.bleed)o.bleed+=statB(h,'mind');if(o.heal)o.heal+=statB(h,'cha');if(o.regen)o.regen+=statB(h,'cha');return o}
// В руке 3 карты, за раунд каждый герой разыгрывает 2 (ME(f).energy — оставшиеся розыгрыши).
// Любую карту можно усилить за выносливость героя (h.sta): числа ×1.5, статусы +1. Выносливость возвращается только отдыхом.
const handSize=h=>3,PLAYS=2;
const boostCost=c=>Math.max(1,c.c||0);
function boostD(d){const o={...d};for(const k of ['dmg','block','heal','poison','bleed','regen','thorns','burn'])if(o[k])o[k]=Math.ceil(o[k]*1.5);for(const k of ['weak','vuln','fury'])if(o[k])o[k]+=1;return o}
function defTarget(f,id){const tl=targetsOf(f,id);if(!tl.length)return null;const c=CARDS[id];if(UI.aim!=null&&tl.includes(UI.aim))return UI.aim;return c.t==='def'?'me':tl[0]}
// колода героя: основа и призвание плюс найденные карты, минус отложенные в запас, с улучшениями (h.dk = {a: найдены, r: в запасе, u: улучшены}).
// В бой идёт не больше DK_MAX карт: карты артефактов, комплектов, спутников и посвящения входят всегда, лишние найденные остаются за бортом.
const DK_MAX=30;
// Этот же список показывает редактор: что в нём — то и в бою, и отложенное в запас в бой не попадёт
const dkCore=h=>{const cl=ARCH_CARDS[h.arch]||[];return['strike','strike','strike','guard','guard','guard','feint',...cl,...cl.slice(0,2)]};
function deckParts(h){const d=dkCore(h),dk=h.dk||{};
 d.push(...(dk.a||[]).filter(id=>CARDS[id]));for(const id of dk.r||[]){const j=d.indexOf(id);if(j>=0)d.splice(j,1)}
 for(const id of dk.u||[]){const j=d.indexOf(id);if(j>=0&&CARDS[id+'_up'])d[j]=id+'_up'}
 const ex=[...(G&&G.heroes&&G.heroes.includes(h)?comps().map(k=>COMP[k].card):[])];for(const id of eqList(h))if(IT[id].r&&IT[id].card)ex.push(IT[id].card);ex.push(...setCards(h));if(h.title&&TITLES[h.title])ex.push(TITLES[h.title].card,...(TITLES[h.title].sp||[]));return{core:d,ex:ex.filter(id=>CARDS[id])}}
function deckOf(h){const{core,ex}=deckParts(h);return[...core.slice(0,Math.max(8,DK_MAX-ex.length)),...ex]}
function drawN(f,n,m){m=m||ME(f);for(let k=0;k<n;k++){if(!m.draw.length){if(!m.disc.length)break;m.draw=shuffle(m.disc);m.disc=[]}m.hand.push(m.draw.pop())}}
function fl(f,t){f.log.unshift(t);f.log.length=Math.min(f.log.length,4)}
// У некоторых врагов две фазы: когда здоровье первой кончается, враг встаёт снова с новыми зонами (F.p2).
// Приём врага — не зона, а объявленная угроза (F.ult = {n, src, a}): копится ULT_CD ходов врага и бьёт весь отряд.
// За два хода до удара он объявлен, и его можно сорвать: набрать урон по врагу (шкала f.ul.br/need) или оглушить.
// Хитрости (карты типа skl) добавляют к срыву. Сорванный приём — враг оглушён на ход. Зоны остаются только атаки и защиты.
function foeNorm(F){if(!F||F._n)return F;F._n=1;const S=(F.z||[]).filter(Z=>Z.t==='skl');if(S.length){const Z=S[0];F.ult={n:(Z.ult&&Z.ult.n)||Z.n,src:Z.n,a:Z.ult||Z.act}}
 F.z=(F.z||[]).filter(Z=>Z.t!=='skl');if(F.p2)foeNorm(F.p2);return F}
const foeOf=f=>{const F=foeNorm(FOES[f.k]||FOES[0]);return f.ph===2&&F.p2?{...F,name:F.p2.name,x:F.p2.x,z:F.p2.z,ult:F.p2.ult||F.ult,ph2:1}:F};
const ULW=2; // за сколько ходов врага приём объявлен и его можно сорвать
const ulLeft=f=>f.ul?ULT_CD-(f.ul.c||0):99;
const ulOpen=f=>!!(f.ul&&!f.ul.off&&foeOf(f).ult&&ulLeft(f)<=ULW&&!f.over);
const ulNeed=f=>Math.max(6,Math.round(foeHp(f)[1]*.35));
// урон по врагу и хитрости копятся в срыв; набрали — приём сорван, враг оглушён
function ulAdd(f,v,ev,at,why){if(!ulOpen(f)||v<=0)return;f.ul.br=(f.ul.br||0)+v;if(f.ul.br<f.ul.need)return;
 f.ul.c=0;f.ul.br=0;f.foe.st.stun=Math.max(1,f.foe.st.stun||0);ev.push({t:'st',who:'foe',k:'приём сорван!',d:(at||0)+150});fl(f,'Приём «'+foeOf(f).ult.n+'» сорван'+(why?' '+why:'')+'! Враг оглушён и пропустит ход.')}
/* ---------- стойки: у боссов, матёрых врагов и в логовах ---------- */
// Стойки — у боссов, боссов поручений и в логовах. Стойка действует весь раунд; следующую видно заранее, чтобы подобрать карты.
const STANCES={thorns:{n:'Шипы',i:'🌵',x:'каждый удар картой атаки по врагу ранит ударившего на 2'},
 guard:{n:'Глухая оборона',i:'🧱',x:'урон по врагу вдвое меньше, зато щит продавливает его защиту в полтора раза сильнее'},
 rage:{n:'Ярость',i:'💢',x:'враг бьёт на треть сильнее, но и сам получает на треть больше урона'}};
const staOn=f=>{const F=foeOf(f);return!!(F.boss||F.qb||f.lair)};
function staNext(cur){const ks=Object.keys(STANCES).filter(k=>k!==cur);return ks[Math.floor(Math.random()*ks.length)]}
function staInit(f){if(!f||f.sta||!staOn(f))return;f.sta=staNext(null);f.nsta=staNext(f.sta)}
const staDmg=(f,v)=>f.sta==='guard'?Math.ceil(v*.5):f.sta==='rage'?Math.round(v*1.33):v;
// Приём врага копится: каждый ход врага +1 к подготовке, на ULT_CD он срабатывает (F.z[j].ult). Карта приёма сбивает подготовку на 1.
const ULT_CD=3;
const fightKey=()=>G&&G.fight?G.fight.cell+':'+G.fight.round+':'+(G.fight.over||''):'';
const ST0=()=>({weak:0,vuln:0,poison:0,bleed:0,stun:0,fury:0,thorns:0,regen:0,keep:0,burn:0});
const FOE_ST=['weak','vuln','poison','bleed','stun','burn'];
const foeStatusCount=f=>FOE_ST.filter(k=>f.foe.st[k]>0).length;
const ZT={atk:['Атака','i-danger','уроном карт атаки'],skl:['Хитрость','i-event','хитростями'],def:['Защита','i-quest','картами защиты: ваш щит продавливает их щит']};
const zMax=Z=>Z.t==='skl'?Z.n2:Z.hp;
// Сила врагов растёт со средним уровнем отряда, который ушёл в экспедицию: здоровье зон и урон.
// Базовые множители держат бои на пределе: после победы у героя обычно остаётся меньше половины здоровья.
const DIFF={hp:1.3,hpL:.26,atk:1.28,atkL:.15};
const partyLvl=()=>G&&G.heroes&&G.heroes.length?G.heroes.reduce((s,h)=>s+(h.lvl||1),0)/G.heroes.length:1;
function foeScale(){const L=partyLvl(),x=G&&G.camp&&G.camp.hard?1.15:1;return{h:(DIFF.hp+DIFF.hpL*(L-1))*x,a:(DIFF.atk+DIFF.atkL*(L-1))*x,n:L>=4?1:0,L:Math.max(1,Math.round(L))}}
const zMaxF=(f,j)=>f.zm&&f.zm[j]||zMax(foeOf(f).z[j]);
const zmOf=(F,sc)=>{const bk=F.boss?0.75:1;return F.z.map(Z=>Z.t==='skl'?Z.n2+sc.n:Math.max(4,Math.round(Z.hp*sc.h*bk)))};
const zOpenT=(f,t)=>f.foe.z.map((z,j)=>!z.done&&foeOf(f).z[j].t===t?j:-1).filter(j=>j>=0);
// враг повержен, когда закрыты все зоны со здоровьем (атака и защита); недоделанные приёмы срываются сами
// подручные (f.adds): {t: вид из ADDS, v, mx, done, fled, frz — скован льдом, burn — горит, tg — кого ударит}
const addsOf=k=>{const F=FOES[k]||{},a=FOE_ADDS[k]||(F.qb?['thug',1]:null);return a&&ADDS[a[0]]?a:null};
const addsOpen=f=>(f.adds||[]).map((a,i)=>a.done?-1:i).filter(i=>i>=0);
// все живые цели врага: зоны со здоровьем и подручные (номер зоны или 'a0'…)
const enemyTs=f=>{const F=foeOf(f);return[...f.foe.z.map((z,j)=>!z.done&&F.z[j].t!=='skl'?j:-1).filter(j=>j>=0),...addsOpen(f).map(i=>'a'+i)]};
const tgName=(f,t)=>typeof t==='number'?'«'+foeOf(f).z[t].n+'»':/^a\d$/.test(t||'')?ADDS[f.adds[+t.slice(1)].t].n:'';
// кого ударит каждая зона и каждый подручный в ход врага: выбирается заранее, чтобы было видно и можно было прикрыть
function rollTg(f){const al=fAlive(f);if(!al.length)return;const pick=()=>al[Math.floor(Math.random()*al.length)],F=foeOf(f);
 f.foe.z.forEach((z,j)=>{if(!z.done&&F.z[j].t!=='skl')z.tg=pick()});(f.adds||[]).forEach(a=>{if(!a.done)a.tg=pick()})}
function hurtAdd(f,i,v,ev,at,kind){const a=f.adds&&f.adds[i];if(!a||a.done||v<=0)return 0;const l=Math.min(a.v,v);a.v-=l;
 ev.push({t:'dmg',who:'a'+i,v:l,b:0,k:kind||'',d:at});if(a.v<=0){a.done=true;ev.push({t:'close',who:'a'+i,d:at+160})}return l}
const hurtT=(f,t,v,ev,at,kind)=>typeof t==='number'?hurtZone(f,t,v,ev,at,kind):/^a\d$/.test(t||'')?hurtAdd(f,+t.slice(1),v,ev,at,kind):0;
// что ждёт героя в ход врага: сумма ударов зон и подручных, нацеленных на него, и приёма, который вот-вот сработает
function incoming(f,p){if(f.over)return 0;const F=foeOf(f),fo=f.foe,m=f.ps[p];let n=0;
 if(!fo.st.stun&&ulOpen(f)&&ulLeft(f)<=1){const u=F.ult.a;if(u.atk)n+=foeHit(f,u.atk,m)*(u.hits||1)}
 if(!fo.st.stun)fo.z.forEach((z,j)=>{const Z=F.z[j];if(z.done)return;if(Z.t==='skl')return;if(z.tg===p&&Z.act.atk)n+=foeHit(f,Z.act.atk,m)*(Z.act.hits||1)});
 (f.adds||[]).forEach(a=>{if(a.done||a.frz||a.tg!==p)return;const A=ADDS[a.t];n+=foeHit(f,A.atk,m)*(A.hits||1)});return n}
const allClosed=f=>{const F=foeOf(f);return f.foe.z.every((z,j)=>z.done||F.z[j].t==='skl')};
const foeHp=f=>{const F=foeOf(f);let v=0,m=0;F.z.forEach((Z,j)=>{if(Z.t==='skl')return;v+=f.foe.z[j].done?0:f.foe.z[j].v;m+=zMaxF(f,j)});return[v,m]};
function foeDown(f,h,ev,at){const F=FOES[f.k]||FOES[0];
 if(F.p2&&f.ph!==2){f.ph=2;const sc=foeScale(),P=foeOf(f),pm=partyMul(f.np||1);f.zm=zmOf(P,sc).map((v,j)=>P.z[j].t==='skl'?v:Math.round(v*pm.h));if(f.el)f.zm=f.zm.map((v,j)=>P.z[j].t==='skl'?v:Math.round(v*1.2));if(f.adds&&f.adds.length)f.zm=f.zm.map((v,j)=>P.z[j].t==='skl'?v:Math.max(4,Math.round(v*.8)));f.foe.z=f.zm.map(v=>({v,done:false,c:0}));f.foe.st=ST0();rollTg(f);if(foeOf(f).ult)f.ul={c:0,br:0,need:ulNeed(f),off:0};else f.ul=null;
  fl(f,'Вторая фаза! '+F.p2.x);log(fh(f).name+': враг поднимается снова — «'+F.p2.name+'».');ev.push({t:'phase',who:'foe',k:'Фаза 2',d:at+200});return}
 f.foe.z.forEach((z,j)=>{if(!z.done){z.done=true;ev.push({t:'close',who:'z'+j,d:at})}});winFight(f,h,ev,at)}
// имя врага: своё у сильных, у диких — из списка опасностей (засада может случиться на клетке с другим событием)
const foeTitle=f=>foeOf(f).name||(G.cells[f.cell]&&G.cells[f.cell].t==='danger'?encFor(f.cell).title:DNG[f.k]&&DNG[f.k].t)||encFor(f.cell).title;
const foeArt=f=>AP+(foeOf(f).art||'dng-'+f.k)+'.webp';
function foeHit(f,base,m){let v=Math.round(base*(f.am||1)*(f.sta==='rage'?1.3:1));if(f.foe.st.weak)v=Math.floor(v*.75);if((m||ME(f)).st.vuln)v=Math.floor(v*1.5);return v}
function atkVal(f,h,base){const m=f&&ME(f);let v=base+strB(h)+(m?m.st.fury:0);if(m&&m.st.weak)v=Math.floor(v*.75);if(f&&f.foe.st.vuln)v=Math.floor(v*1.5);return Math.max(0,v)}
const zoneBlk=(f,b)=>f&&f.foe.st.vuln?Math.floor(b*1.5):b;
function dmgTo(t,a){const b=Math.min(t.block,a);t.block-=b;a-=b;t.hp=Math.max(0,t.hp-a);return[a,b]}
const setFx=(f,ev,extra)=>{f.fx={seq:((f.fx&&f.fx.seq)||0)+1,ev,...(extra||{})}};
// Куда можно сыграть карту: номера зон или 'me'. Пустой список — карта играется без цели.
function targetsOf(f,id){const c=CARDS[id];if(!c||!f)return[];const d=c.d;
 if(c.t==='atk'&&d.dmg){if(c.aoe||d.rnd)return[];const a=zOpenT(f,'atk'),ad=addsOpen(f).map(i=>'a'+i);return[...(a.length?a:zOpenT(f,'def')),...ad]}
 if(d.all)return[];
 if(c.t==='def'&&d.block)return['me',...fAlive(f).filter(p=>p!==f.cur).map(uid),...zOpenT(f,'def')];
 if(c.t==='skl')return zOpenT(f,'skl');
 return[]}

function startFight(i,k){const c=G.cells[i],h=act();c.seen=true;if(k==null)k=c.k;const F=foeNorm(FOES[k]||FOES[0]);
 const party=[h,...G.heroes.filter(x=>x!==h&&here(x)&&x.hp>0)],n=party.length;
 if(FEAR.has(k)||k===BOSS){const d=rep('v31')<=-2&&k===7?-2:-1;party.forEach(x=>snAdd(x,d,null));log((n>1?'Отряд':h.name)+': от этого зрелища стынет кровь, рассудок '+d+'.')}
 const ph=c.ez&&c.ez.k===k&&c.ez.p===2&&F.p2?2:1;const FP=ph===2?foeOf({k,ph}):F;
 const sv=c.ez&&c.ez.k===k&&!c.ez.b&&(c.ez.p||1)===ph&&Array.isArray(c.ez.v)&&c.ez.v.length===FP.z.length?c.ez.v:null;
 const AD=addsOf(k),sc=foeScale(),pm=partyMul(n),zm=zmOf(FP,sc).map((v,j)=>FP.z[j].t==='skl'?v:Math.max(4,Math.round(v*pm.h*(AD?.8:1))));
 const f={cell:i,k,ph,round:1,over:null,res:null,log:[],exh:[],np:n,
  zm,am:+(sc.a*pm.a*(F.boss?0.85:1)*(AD?.9:1)).toFixed(2),tl:sc.L,
  foe:{z:FP.z.map((Z,j)=>{const v=sv?Math.min(sv[j],zm[j]):zm[j];return{v,done:v<=0,c:0}}),st:ST0()},
  pi:party.map(x=>G.heroes.indexOf(x)),cur:0,ps:party.map(x=>PSTATE(deckOf(x)))};
 {const fl0=FIELD_BY[G.cur||'valley']||FIELD_BY.valley;f.mod=Math.random()<.6?fl0[Math.floor(Math.random()*fl0.length)]:'';if(f.mod)fl(f,FIELDS[f.mod].i+' '+FIELDS[f.mod].n+': '+FIELDS[f.mod].x+'.')}
 if(AD){const A=ADDS[AD[0]],hp=Math.max(3,Math.round(A.hp*sc.h*(1+.35*(n-1))));f.adds=Array.from({length:Math.min(3,n<2?Math.max(1,AD[1]-1):AD[1]+(n>=3?1:0))},()=>({t:AD[0],v:hp,mx:hp,done:false,fled:0,frz:0,burn:0,tg:0}))}
 rollTg(f);
 if(ph===1&&F.boss&&party.some(x=>x.title==='priest')){const j=F.z.findIndex(Z=>Z.n==='Сердце');if(j>=0){f.foe.z[j]={v:0,done:true};fl(f,'Жрец Тумана усыпляет зону «Сердце».')}}
 if(foeOf(f).ult)f.ul={c:0,br:0,need:ulNeed(f),off:0};
 if(ph===1&&F.boss&&party.some(x=>hasKey(x))&&f.ul&&F.ult&&F.ult.src==='Печати'){f.ul.off=1;fl(f,'Ключ Спящего запечатывает «Печати»: Страж не сможет ударить своим приёмом.')}
 staInit(f);
 // трещина в отряде: товарищи дерутся вполсилы первый раунд
 if(n>1&&trustOf()<=-2)f.ps.forEach((m,p)=>{if(p)m.st.weak=1});
 party.forEach((x,p)=>{const m=f.ps[p];if(eff(x,'cha')>=3)m.hand.push('parley');drawN(f,handSize(x)-m.hand.length,m)});
 fl(f,'Снимите врагу здоровье: зоны атаки бьются уроном, зоны защиты продавливаются картами защиты.'+(foeOf(f).ult?' Приём врага объявляется за два хода — сорвите его уроном, хитростями или оглушением.':''));if(f.adds)fl(f,'С врагом подручные: '+f.adds.length+' × «'+ADDS[f.adds[0].t].n+'». Их можно бить картами атаки, заклинания задевают всех. Когда главный враг падёт, подручные разбегутся.');if(F.p2)fl(f,'У этого врага две фазы.');
 if(n>1)fl(f,'В бою весь отряд: '+party.map(x=>x.name).join(', ')+'. Ходите по очереди, враг бьёт каждого, а приём — всех сразу.'+(trustOf()<=-2?' В отряде трещина: товарищи начинают ослабленными.':''));
 setFx(f,[],{deal:1,intro:1});
 G.fight=f;G.enc=null;UI.hideFight=null;UI.csel=null;UI.aim=null;UI.uinfo=null;commit();render()}

function addsFlee(f,ev,at){(f.adds||[]).forEach((a,i)=>{if(a.done)return;a.done=true;a.fled=1;if(ev)ev.push({t:'close',who:'a'+i,k:'flee',d:at})})}
function winFight(f,h,ev,at){const c=G.cells[f.cell];f.over='win';
 // остаток регенерации не пропадает: после победы она долечивает героя
 f.ps.forEach((m,p)=>{const x=fhOf(f,p),n=m.st.regen;if(!n||m.dn||x.hp<=0)return;const b=x.hp;x.hp=Math.min(hpMax(x),x.hp+n*(n+1)/2);m.st.regen=0;if(x.hp>b)ev.push({t:'heal',who:uid(p),v:x.hp-b,d:at+300})});delete c.ez;addsFlee(f,ev,at);
 const others=f.pi.map((_,p)=>fhOf(f,p)).filter(x=>x!==h);
 if(foeOf(f).boss){const chips=apply(h,{xp:6});others.forEach(x=>apply(x,{xp:6}));if(others.length)chips.push({t:'Опыт отряду: +6 каждому',c:'g'});chips.unshift({t:'Страж повержен',c:'s'});f.res={chips};G.over='win';
  fl(f,'Страж рассыпается. Колосс открывает глаза, туман уходит в землю, и дорога домой ясна.');log(h.name+' побеждает Стража Спящего Колосса!')}
 else{const z=DNG[f.k]||DNG[0];const chips=apply(h,{xp:z.xp,gold:z.g});others.forEach(x=>apply(x,{xp:z.xp}));if(others.length)chips.push({t:'Опыт отряду: +'+z.xp+' каждому',c:'g'});c.done=true;
  if(f.fr)chips.push(...apply(h,f.fr));
  for(const k of f.wkw||[]){G.kw=G.kw||[];if(!G.kw.includes(k)){G.kw.push(k);chips.push({t:'Кодовое слово: '+KW[k],c:'s'})}}
  const pool=shuffle([...(LOOT[f.k]||[]),...LOOT_ANY]).slice(0,3).map(x=>({l:x.l,r:{...x.r},open:0,took:0}));
  if(typeof dkOffer==='function')dkOffer(f);
  f.res={chips,loot:pool,n:Math.min(3,(skillOf(h,'surv')>=2?2:1)+(h.title==='hunter'?1:0)+(others.length?1:0))};fl(f,'Победа! Все зоны закрыты. Обыщите место боя.');log((others.length?'Отряд':h.name)+' побеждает: '+foeTitle(f)+'.')}
 ev.push({t:'win',who:'foe',d:at+250})}
function closeZone(f,j,ev,at){const z=f.foe.z[j];if(z.done)return;z.done=true;z.v=0;ev.push({t:'close',who:'z'+j,d:at});fl(f,'Зона «'+foeOf(f).z[j].n+'» закрыта.')}
// урон зоне с очками (атака/защита); у зоны приёма очков нет
function hurtZone(f,j,v,ev,at,kind){const z=f.foe.z[j],Z=foeOf(f).z[j];if(!z||z.done||Z.t==='skl'||v<=0)return 0;const l=Math.min(z.v,v);z.v-=l;ulAdd(f,l,ev,at);
 ev.push({t:'dmg',who:'z'+j,v:l,b:0,k:kind||'',d:at});if(z.v<=0)closeZone(f,j,ev,at+180);return l}

function cardDmg(c,f,h){const d=c.d;if(!d.dmg)return 0;let base=d.dmg;if(f&&f.mod==='storm'&&c.fx==='storm')base+=2;if(f&&f.mod==='night'&&c.t==='atk'&&ME(f)&&!ME(f).nt)base+=3;if(d.if&&d.if.dmg&&f&&f.foe.st[d.if.st]>0)base+=d.if.dmg;if(d.pst&&f)base+=d.pst*foeStatusCount(f);return atkVal(f,h,base)}
const solo0=(c,ai)=>ai>=0&&!c.aoe&&!(c.d&&(c.d.rnd||c.d.chain));
function playCard(k,tg,boost){const f=G.fight;if(!f||f.over)return;UI.uinfo=null;const h=fh(f),me=ME(f);if(!(me.energy>0))return;const id=me.hand[k],c0=CARDS[id];if(!c0)return;
 boost=!!boost&&(h.sta||0)>=boostCost(c0);const c={...c0,d:{...heroD(boost?boostD(c0.d):c0.d,h)}};if(f.mod==='heat'&&c.d.burn)c.d.burn+=2;
 const tl=targetsOf(f,id);if(tl.length){if(!tl.includes(tg))tg=tl[0]}else tg=null;
 me.energy--;if(boost)h.sta-=boostCost(c0);me.hand.splice(k,1);if(c.x)f.exh.push(id);else me.disc.push(id);
 const d=c.d,p=[],ev=[],fo=f.foe,F=foeOf(f),cond=d.if&&fo.st[d.if.st]>0,zi=typeof tg==='number'?tg:-1,ai=typeof tg==='string'&&/^a\d$/.test(tg)?+tg.slice(1):-1,zn=zi>=0?'«'+F.z[zi].n+'»':ai>=0?tgName(f,tg):'',mu=uid(f.cur);
 // у заклинаний удар приходит чуть позже: сначала на поле летит само заклинание
 let t=c.fx&&(c.aoe||d.chain||d.rnd)?420:0;const t0=t;
 const ally=typeof tg==='string'&&/^p\d$/.test(tg)?+tg.slice(1):-1;const hitAdds=new Set();
 let zh=0;if(d.dmg){const per=staDmg(f,cardDmg(c,f,h));let tot=0;if(c.t==='atk')me.nt=1;
  const hit=(x,at)=>{const v=hurtT(f,x,per,ev,at,c.fx||'');tot+=v;if(typeof x==='string')hitAdds.add(+x.slice(1));else if(v>0)zh++;return v};
  if(c.aoe){const L=enemyTs(f);L.forEach((x,q)=>hit(x,t0+q*90));t=t0+L.length*90;p.push(tot+' урона по всем: целей '+L.length)}
  else if(d.rnd){let n=0;for(;n<d.rnd;n++){const L=enemyTs(f);if(!L.length)break;hit(L[Math.floor(Math.random()*L.length)],t0+n*300)}t=t0+n*300;p.push(n+' удара по случайным врагам, всего '+tot)}
  else if(d.chain&&(zi>=0||ai>=0)){const seen=[tg];hit(tg,t0);for(let n=1;n<d.chain;n++){const L=enemyTs(f).filter(x=>!seen.includes(x));if(!L.length)break;const x=L[Math.floor(Math.random()*L.length)];seen.push(x);hit(x,t0+n*160)}t=t0+seen.length*160;p.push('молния бьёт '+seen.length+(seen.length>1?' цели':' цель')+': '+tot+' урона')}
  else if(zi>=0||ai>=0){for(let n=0;n<(d.hits||1)&&(zi>=0?!fo.z[zi].done:!f.adds[ai].done);n++){hit(tg,t);t+=170}p.push(tot+' урона по '+zn)}
  else p.push('бить некуда')}
 const b=(d.block||0)+(cond&&d.if.block||0);
 if(d.all){const al=fAlive(f);al.forEach(q=>{const m=f.ps[q],x=fhOf(f,q),w=uid(q);
   if(b){m.block+=b;ev.push({t:'blk',who:w,v:b,d:t0+80})}
   if(d.heal){const b0=x.hp;x.hp=Math.min(hpMax(x),x.hp+d.heal);if(x.hp>b0)ev.push({t:'heal',who:w,v:x.hp-b0,d:t0+140})}
   if(d.fury){m.st.fury+=d.fury;ev.push({t:'st',who:w,k:'ярость +'+d.fury,d:t0+200})}
   for(const[k2,n]of [['regen','регенерация'],['thorns','шипы']])if(d[k2]){m.st[k2]+=d[k2];ev.push({t:'st',who:w,k:n+' +'+d[k2],d:t0+240})}
   if(d.keep)m.st.keep=1});
  p.push('весь отряд: '+[b?'+'+b+' брони':'',d.heal?'+'+d.heal+' здоровья':'',d.fury?'ярость +'+d.fury:'',d.regen?'регенерация +'+d.regen:'',d.thorns?'шипы +'+d.thorns:''].filter(Boolean).join(', '))}
 else if(b){if(c.t==='def'&&zi>=0){const l=hurtZone(f,zi,Math.round(zoneBlk(f,b)*(f.sta==='guard'?1.5:1)),ev,0,'press');p.push(zn+' прижата на '+l)}
  else if(ally>=0&&f.ps[ally]){f.ps[ally].block+=b;p.push(fhOf(f,ally).name+' под прикрытием: +'+b+' брони');ev.push({t:'blk',who:uid(ally),v:b,d:0})}
  else{me.block+=b;p.push('+'+b+' брони');ev.push({t:'blk',who:mu,v:b,d:0})}}
 if(c.t==='skl'&&ulOpen(f)){const was=f.ul.br;ulAdd(f,4,ev,t,'хитростью');if(f.ul.br>was||f.foe.st.stun)p.push('помеха приёму +4');}
 if(d.stun&&!solo0(c,ai)&&ulOpen(f)){f.ul.c=0;f.ul.br=0;p.push('оглушение срывает приём');ev.push({t:'st',who:'foe',k:'приём сорван!',d:t+150})}
 if(zh&&f.sta==='thorns'&&c.t==='atk'){const o={hp:h.hp,block:me.block};const[l,b2]=dmgTo(o,2*zh);h.hp=o.hp;me.block=o.block;ev.push({t:'dmg',who:mu,v:l,b:b2,k:'thorns',d:t+120});if(l||b2)p.push('шипы: −'+(l+b2))}
 if(c.t==='skl'&&zi>=0&&!fo.z[zi].done){fo.z[zi].v--;fo.z[zi].c=Math.max(0,(fo.z[zi].c||0)-1);ev.push({t:'tick',who:'z'+zi,d:60});p.push('приём '+zn+' сбит');if(fo.z[zi].v<=0)closeZone(f,zi,ev,240)}
 if(d.keep){me.st.keep=1;p.push('броня останется');ev.push({t:'st',who:mu,k:'броня держится',d:120})}
 if(d.heal&&!d.all){const b0=h.hp;h.hp=Math.min(hpMax(h),h.hp+d.heal);p.push('+'+(h.hp-b0)+' здоровья');ev.push({t:'heal',who:mu,v:h.hp-b0,d:0})}
 for(const[k2,n]of [['fury','ярость'],['thorns','шипы'],['regen','регенерация']])if(d[k2]&&!d.all){me.st[k2]+=d[k2];p.push(n+' +'+d[k2]);ev.push({t:'st',who:mu,k:n+' +'+d[k2],d:120})}
 // статусы ложатся на главного врага; оглушение по подручному сковывает только его
 const solo=ai>=0&&!c.aoe&&!d.rnd&&!d.chain;if(d.stun&&solo&&!f.adds[ai].done){f.adds[ai].frz=1;ev.push({t:'st',who:'a'+ai,k:'оглушён',d:t+80});p.push(tgName(f,tg)+' оглушён')}
 for(const[k2,n]of [['weak','ослаблен'],['vuln','уязвим'],['poison','яд'],['bleed','кровотечение'],['stun','оглушён'],['burn','горит']])if(d[k2]&&!(k2==='stun'&&solo)&&!allClosed(f)){fo.st[k2]+=d[k2];p.push('враг: '+n);ev.push({t:'st',who:'foe',k:n+(k2==='stun'?'':' '+d[k2]),d:t+80})}
 if(d.burn)(c.aoe||d.rnd||d.chain?[...hitAdds]:ai>=0?[ai]:[]).forEach(i=>{const a=f.adds[i];if(a&&!a.done){a.burn+=d.burn;ev.push({t:'st',who:'a'+i,k:'горит '+d.burn,d:t+60})}});
 if(d.frz){const L=addsOpen(f);L.forEach(i=>{f.adds[i].frz=1;ev.push({t:'st',who:'a'+i,k:'скован льдом',d:t+100})});if(L.length)p.push('подручные скованы льдом')}
 if(d.en){me.energy++;p.push('+1 розыгрыш')}
 if(boost&&c0.be){me.energy++;p.push('усиление: ещё розыгрыш')}
 if(boost)ev.push({t:'st',who:mu,k:'усиление!',d:0});
 const dr=(d.draw||0)+(cond&&d.if.draw||0);if(dr)drawN(f,dr);
 fl(f,(f.pi.length>1?h.name+' · ':'')+(boost?'Усилено! ':'')+c.n+': '+(p.join(', ')||'готово')+(c.x?'. Карта сгорела.':'.'));
 if(allClosed(f))foeDown(f,act(),ev,t+200);
 setFx(f,ev,{card:id,tgt:zi>=0?'z'+zi:ai>=0?'a'+ai:ally>=0?uid(ally):c.aoe||d.rnd?'foe':tg==='me'||d.all||!FOE_ST.some(s=>d[s])?mu:'foe'});
 commit();render()}

// «Конец хода» в бою: ход переходит к следующему герою, после последнего ходит враг
function endHero(){const f=G.fight;if(!f||f.over)return;UI.csel=null;const me=ME(f);
 const nx=fAlive(f).find(p=>p>f.cur);
 if(nx!=null){f.cur=nx;fl(f,'Ходит '+fh(f).name+'.');setFx(f,[],{deal:1});commit();render();return}
 endRound()}
// ход врага: каждая открытая зона бьёт одного героя, сработавший приём — всех
function endRound(){const f=G.fight,h=act();if(!f||f.over)return;const fo=f.foe,F=foeOf(f),ev=[];let t=0;UI.csel=null;
 if(f.mod==='storm'){const L=enemyTs(f);if(L.length){const x=L[Math.floor(Math.random()*L.length)],l=hurtT(f,x,3,ev,0,'storm');fl(f,'⛈ Молния бьёт '+(typeof x==='number'?'«'+F.z[x].n+'»':ADDS[f.adds[+x.slice(1)].t].n)+': '+l+'.');t=480}}
 if(fo.st.poison){const hz=fo.z.map((z,j)=>!z.done&&F.z[j].t!=='skl'?j:-1).filter(j=>j>=0).sort((a,b)=>fo.z[a].v-fo.z[b].v);
  if(hz.length){const l=hurtZone(f,hz[0],fo.st.poison,ev,0,'poison');fl(f,'Яд разъедает «'+F.z[hz[0]].n+'»: '+l+'.');t=380}fo.st.poison--}
 // горение: огонь бьёт самую крепкую зону врага и горящих подручных
 if(fo.st.burn){const hz=fo.z.map((z,j)=>!z.done&&F.z[j].t!=='skl'?j:-1).filter(j=>j>=0).sort((a,b)=>fo.z[b].v-fo.z[a].v);
  if(hz.length){const l=hurtZone(f,hz[0],fo.st.burn,ev,t,'burn');fl(f,'Огонь жжёт «'+F.z[hz[0]].n+'»: '+l+'.');t+=380}fo.st.burn--}
 (f.adds||[]).forEach((a,i)=>{if(a.done||!a.burn)return;hurtAdd(f,i,a.burn,ev,t,'burn');a.burn--;t+=200});
 if(allClosed(f)){foeDown(f,h,ev,t);setFx(f,ev,{en:1});commit();render();return}
 const lost={},stunned=fo.st.stun>0;let back=0;
 const strike=(w,a,p,j)=>{const x=fhOf(f,p),m=f.ps[p];
  if(a.atk)for(let n=0;n<(a.hits||1)&&x.hp>0;n++){const o={hp:x.hp,block:m.block};const[l,b]=dmgTo(o,foeHit(f,a.atk,m));x.hp=o.hp;m.block=o.block;lost[p]=(lost[p]||0)+l;ev.push({t:'dmg',who:uid(p),v:l,b,d:t});
   if(m.st.thorns)back+=j>=0?hurtZone(f,j,m.st.thorns,ev,t+120,'thorns'):hurtAdd(f,+w.slice(1),m.st.thorns,ev,t+120,'thorns');
   if(fo.st.bleed&&j>=0)back+=hurtZone(f,j,fo.st.bleed,ev,t+160,'bleed');t+=240}
  if(a.weak){m.st.weak+=a.weak;ev.push({t:'st',who:uid(p),k:'ослаблен',d:t})}
  if(a.vuln){m.st.vuln+=a.vuln;ev.push({t:'st',who:uid(p),k:'уязвим',d:t})}
  if(x.hp<=0&&!m.dn){m.dn=1;if(f.pi.length>1){ev.push({t:'st',who:uid(p),k:'выбывает',d:t});fl(f,x.name+' выбывает из боя.')}}};
 if(fo.st.stun){fo.st.stun--;fl(f,'Враг оглушён и пропускает ход.');ev.push({t:'st',who:'foe',k:'пропускает ход',d:t+100});t+=500}
 else{
  fo.z.forEach((z,j)=>{const al=fAlive(f);if(z.done||!al.length)return;const Zj=F.z[j],w='z'+j;let a=Zj.act,area=false;
   if(Zj.t==='skl'){z.c=(z.c||0)+1;if(z.c<ULT_CD){ev.push({t:'st',who:w,k:'готовит: '+z.c+'/'+ULT_CD,d:t});t+=200;return}
    z.c=0;a=Zj.ult||Zj.act;area=true;ev.push({t:'ult',who:w,k:(Zj.ult&&Zj.ult.n||Zj.n).slice(0,30),d:t});t+=650;fl(f,'Приём «'+Zj.n+'» срабатывает: '+(Zj.ult&&Zj.ult.n||'')+'!');
    if(a.sn)al.forEach(p=>{snAdd(fhOf(f,p),a.sn,null);ev.push({t:'st',who:uid(p),k:'рассудок '+a.sn,d:t})});
    if(a.heal){fo.z.forEach((x,q)=>{if(x.done||F.z[q].t==='skl')return;const b0=x.v;x.v=Math.min(zMaxF(f,q),b0+Math.round(a.heal*(f.am||1)));if(x.v>b0)ev.push({t:'heal',who:'z'+q,v:x.v-b0,d:t})});a={...a,heal:0}}}
   ev.push({t:'lunge',who:w,d:t});t+=260;
   const tg=area?al:[al.includes(z.tg)?z.tg:al[Math.floor(Math.random()*al.length)]];
   for(const p of tg){if(z.done)break;strike(w,a,p,j)}
   if(a.heal){const hz=fo.z.map((x,q)=>!x.done&&F.z[q].t!=='skl'&&x.v<zMaxF(f,q)?q:-1).filter(q=>q>=0).sort((p,q)=>(zMaxF(f,q)-fo.z[q].v)-(zMaxF(f,p)-fo.z[p].v));
    if(hz.length){const q=hz[0],b0=fo.z[q].v;fo.z[q].v=Math.min(zMaxF(f,q),b0+Math.round(a.heal*(f.am||1)));ev.push({t:'heal',who:'z'+q,v:fo.z[q].v-b0,d:t})}}
   t+=120});
  // приём врага: копится, за два хода объявлен, на ULT_CD срабатывает по всему отряду
  if(f.ul&&!f.ul.off&&F.ult){f.ul.c=(f.ul.c||0)+1;const left=ULT_CD-f.ul.c,al=fAlive(f);
   if(left<=0&&al.length){const a=F.ult.a,j0=fo.z.findIndex(x=>!x.done);ev.push({t:'ult',who:'foe',k:F.ult.n.slice(0,30),d:t});t+=650;fl(f,'Приём «'+F.ult.n+'» срабатывает!');
    if(a.sn)al.forEach(p=>{snAdd(fhOf(f,p),a.sn,null);ev.push({t:'st',who:uid(p),k:'рассудок '+a.sn,d:t})});
    if(a.heal)fo.z.forEach((x,q)=>{if(x.done)return;const b0=x.v;x.v=Math.min(zMaxF(f,q),b0+Math.round(a.heal*(f.am||1)));if(x.v>b0)ev.push({t:'heal',who:'z'+q,v:x.v-b0,d:t})});
    if(a.atk||a.weak||a.vuln){ev.push({t:'lunge',who:'foe',d:t});t+=260;for(const p of al)strike('foe',a,p,j0)}
    f.ul.c=0;f.ul.br=0;t+=150}
   else if(left===ULW){f.ul.br=0;f.ul.need=ulNeed(f);ev.push({t:'st',who:'foe',k:'готовит «'+F.ult.n.slice(0,22)+'»',d:t});fl(f,'Враг готовит приём «'+F.ult.n+'»: сработает через '+left+' хода. Сорвите его уроном, хитростями или оглушением.');t+=300}}}
 // подручные бьют после главного врага; скованные льдом пропускают удар
 (f.adds||[]).forEach((a,i)=>{const al=fAlive(f),w='a'+i;if(a.done||!al.length)return;
  if(a.frz){a.frz=0;ev.push({t:'st',who:w,k:'скован — пропуск',d:t});t+=260;return}
  if(f.mod==='fog'&&Math.random()<1/3){ev.push({t:'lunge',who:w,d:t});ev.push({t:'st',who:w,k:'промах в тумане',d:t+240});t+=420;return}
  ev.push({t:'lunge',who:w,d:t});t+=240;strike(w,ADDS[a.t],al.includes(a.tg)?a.tg:al[Math.floor(Math.random()*al.length)],-1);t+=100});
 if(!stunned||Object.keys(lost).length){t+=200;const ls=Object.entries(lost).filter(([,v])=>v>0).map(([p,v])=>(f.pi.length>1?fhOf(f,+p).name+' −':'вы теряете ')+v).join(', ');
  fl(f,'Ход врага: '+(ls||'никто не ранен')+(f.pi.length>1?'':' здоровья')+(back?', враги получают '+back+' в ответ':'')+'.')}
 f.ps.forEach((m,p)=>{const x=fhOf(f,p);if(m.dn||x.hp<=0)return;
  if(m.st.regen&&x.hp<hpMax(x)){const b=x.hp;x.hp=Math.min(hpMax(x),x.hp+m.st.regen);m.st.regen--;if(x.hp>b){ev.push({t:'heal',who:uid(p),v:x.hp-b,d:t});t+=200}}
  for(const s of ['weak','vuln'])if(m.st[s])m.st[s]--});
 for(const s of ['weak','vuln'])if(fo.st[s])fo.st[s]--;
 if(fo.st.bleed)fo.st.bleed--;
 if(allClosed(f)){foeDown(f,h,ev,t);setFx(f,ev,{en:1});commit();render();return}
 const al=fAlive(f);
 if(!al.length){f.over='lose';fightLost(f,h);f.res={chips:[{t:f.pi.length>1?'Отряд без сил':'Вы без сил',c:'b'}]};fl(f,f.pi.length>1?'Отряд теряет силы.':'Вы теряете силы.');ev.push({t:'lose',who:uid(f.cur),d:t+200});setFx(f,ev,{en:1});commit();render();return}
 f.round++;
 // несыгранные карты остаются в руке; рука добирается до трёх (если добрали больше — лишние остаются)
 f.ps.forEach((m,p)=>{if(m.dn)return;if(m.st.keep)m.st.keep=0;else m.block=0;if(m.hand.length>8)m.disc.push(...m.hand.splice(8));m.energy=PLAYS;m.redo=0;m.nt=0;drawN(f,Math.max(0,handSize(fhOf(f,p))-m.hand.length),m)});f.cur=al[0];rollTg(f);
 if(f.sta){f.sta=f.nsta||staNext(f.sta);f.nsta=staNext(f.sta)}
 setFx(f,ev,{deal:1,dealAt:t+100,en:1,stc:f.sta||''});commit();render()}

function takeLoot(k){const f=G.fight,h=act();if(!f||f.over!=='win'||!f.res||!f.res.loot)return;const L=f.res.loot[k];if(!L||L.open||!(f.res.n>0))return;
 L.open=1;L.took=1;f.res.n--;const ch=apply(h,L.r);f.res.chips.push(...ch.map(c=>({...c,t:'Добыча: '+c.t})));
 if(f.res.n<=0)f.res.loot.forEach(x=>x.open=1);log(h.name+' забирает добычу: '+L.l+'.');setFx(f,[{t:'st',who:'me',k:L.l,d:0}]);commit();render()}
function lootHTML(f,mine){const R=f.res;if(!R||!R.loot)return'';
 return(mine&&R.n>0?tipHTML('loot'):'')+`<h3 class="h3">Добыча${R.n>0?` · можно взять ${R.n}`:''}</h3><div class="loot">${R.loot.map((L,k)=>L.open?`<div class="lc ${L.took?'took':'miss'}"><svg><use href="#${L.took?'i-check':'i-art'}"/></svg><b>${esc(L.l)}</b><span class="small">${L.took?'взято':'осталось'}</span></div>`
  :`<button class="lc back" ${mine&&R.n>0?`data-a="loot" data-k="${k}"`:'disabled'} aria-label="Закрытая находка ${k+1}"><svg><use href="#i-riddle"/></svg><b>Обыскать</b></button>`).join('')}</div>`}
function redoHand(){const f=G.fight;if(!f||f.over)return;const h=fh(f),me=ME(f);if(me.redo||eff(h,'mind')<3)return;UI.csel=null;const n=me.hand.length;me.disc.push(...me.hand);me.hand=[];drawN(f,n);me.redo=1;fl(f,'Вы пересдаёте руку.');setFx(f,[],{deal:1});commit();render()}
function iniFight(){const f=G.fight;if(!f||f.over)return;const h=fh(f),me=ME(f);if(me.ini===f.round||!(h.ini>0))return;h.ini--;me.ini=f.round;me.energy++;fl(f,'Инициатива: +1 розыгрыш.');setFx(f,[{t:'st',who:'me',k:'+1 розыгрыш',d:0}]);commit();render()}
// раны врага после отступления: доля здоровья в процентах (b). Боссы успевают зализать половину ран
const saveZones=f=>{if(f.b2){const E=f.b2.es[0],p=Math.round(100*E.hp/E.max);G.cells[f.cell].ez={k:f.k,p:1,b:1,...(f.el?{e:1}:{}),v:[Math.max(1,Math.min(99,E.boss?Math.round((100+p)/2):p))]};return}
 G.cells[f.cell].ez={k:f.k,p:f.ph===2?2:1,v:f.foe.z.map(z=>z.done?0:z.v)}};
function partyUp(f,h){(f.pi||[]).forEach((_,p)=>{const x=fhOf(f,p);if(x!==h&&x.hp<=0)x.hp=Math.max(1,Math.ceil(hpMax(x)/4))})}
function fleeFight(){const f=G.fight,h=act();if(!f||f.over)return;saveZones(f);partyUp(f,h);if(h.hp<=0)h.hp=1;h.pos=h.prev;G.fight=null;UI.csel=null;log(h.name+' отступает из боя.');actDone()}
function fightNext(more){const f=G.fight,h=act();if(!f||!f.over)return;UI.csel=null;
 if(f.over==='lose'){saveZones(f);h.pos=h.prev}
 G.fight=null;partyUp(f,h);if(f.over==='win'&&h.hp<=0)h.hp=1;checkDown(h);
 if(G.over==='win'){endGame('win');return}
 if(more&&f.over==='win'&&h.ini>0){h.ini--;G.ph={s:'move',noX:0};log(h.name+' тратит инициативу и действует снова.');commit();render();return}
 actDone()}

const FX_T=['dmg','blk','heal','st','lunge','win','lose','close','tick','phase','ult'];
function cleanFight(f){if(!f||typeof f!=='object')return null;
 const cards=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&CARDS[x]).slice(0,60):[];
 const st=o=>{o=o&&typeof o==='object'?o:{};const r=ST0();for(const k in r)r[k]=int(o[k],0,99,0);return r};
 const fo=f.foe||{},me=f.me||{},fx=f.fx&&typeof f.fx==='object'?f.fx:null,k=int(f.k,0,FOES.length-1,0),ph=f.ph===2&&FOES[k].p2?2:1,F=foeOf({k,ph});
 const zs=Array.isArray(fo.z)?fo.z:[];
 const who=w=>typeof w==='string'&&/^(me|foe|z[0-3]|p[0-3]|a[0-2])$/.test(w)?w:'p0';
 return{...(()=>{if(typeof cleanB2!=='function')return f.b2?{b2:f.b2,b2x:f.b2x}:{};const b=cleanB2(f.b2);return b?{b2:b,b2x:cleanB2x(f.b2x)}:{}})(),mod:FIELDS[f.mod]?f.mod:'',lair:f.lair?1:0,ul:f.ul&&typeof f.ul==='object'?{c:int(f.ul.c,0,ULT_CD,0),br:int(f.ul.br,0,999,0),need:int(f.ul.need,1,999,10),off:f.ul.off?1:0}:null,sta:STANCES[f.sta]?f.sta:null,nsta:STANCES[f.nsta]?f.nsta:null,adds:(Array.isArray(f.adds)?f.adds:[]).slice(0,3).filter(a=>a&&ADDS[a.t]).map(a=>{const mx=int(a.mx,1,999,1),v=int(a.v,0,mx,0);return{t:a.t,mx,v,done:!!a.done||v<=0,fled:a.fled?1:0,frz:a.frz?1:0,burn:int(a.burn,0,99,0),tg:int(a.tg,0,3,0)}}),
  ph,talk:int(f.talk,0,9,0),cell:int(f.cell,0,W*H-1,0),k,round:int(f.round,1,999,1),over:f.over==='win'||f.over==='lose'?f.over:null,exh:cards(f.exh),np:int(f.np,1,4,1),
  fr:f.fr&&typeof f.fr==='object'?(()=>{const r=f.fr,o={};for(const k of ['gold','xp','hp'])if(r[k])o[k]=int(r[k],-20,20,0);if(typeof r.item==='string'&&(IT[r.item]||r.item==='c'||r.item==='r'))o.item=r.item;return o})():null,wkw:(Array.isArray(f.wkw)?f.wkw:[]).filter(k=>KW[k]),
  allies:(Array.isArray(f.allies)?f.allies:[]).slice(0,3).map(s=>String(s).slice(0,18)),ast:(Array.isArray(f.ast)?f.ast:[]).slice(0,3).map(s=>String(s).slice(0,18)),log:(Array.isArray(f.log)?f.log:[]).slice(0,4).map(s=>String(s).slice(0,200)),
  res:f.res&&Array.isArray(f.res.chips)?{chips:f.res.chips.slice(0,14).map(c=>({t:String(c&&c.t||'').slice(0,80),c:['g','b','s'].includes(c&&c.c)?c.c:''})),peace:f.res.peace?1:0,n:int(f.res.n,0,3,0),
   loot:Array.isArray(f.res.loot)?f.res.loot.slice(0,3).map(L=>{const r=L&&L.r||{},o={};for(const k of ['gold','xp','hp'])if(r[k])o[k]=int(r[k],-20,20,0);if(typeof r.item==='string'&&(IT[r.item]||r.item==='c'||r.item==='r'))o.item=r.item;return{l:String(L&&L.l||'').slice(0,40),r:o,open:L&&L.open?1:0,took:L&&L.took?1:0}}):undefined}:null,
  zm:F.z.map((Z,j)=>int(Array.isArray(f.zm)?f.zm[j]:zMax(Z),1,999,zMax(Z))),am:Math.max(.5,Math.min(4,+f.am||1)),el:f.el?1:0,tl:int(f.tl,1,20,1),
  foe:{z:F.z.map((Z,j)=>{const z=zs[j]||{},mx=int(Array.isArray(f.zm)?f.zm[j]:zMax(Z),1,999,zMax(Z)),v=int(z.v,0,mx,mx);return{v,done:!!z.done||v<=0,c:int(z.c,0,ULT_CD,0),tg:int(z.tg,0,3,0)}}),st:st(fo.st)},
  ...(()=>{const pi=(Array.isArray(f.pi)&&f.pi.length?f.pi:[-1]).slice(0,4).map(x=>int(x,-1,3,-1)),src=Array.isArray(f.ps)&&f.ps.length?f.ps:[me],n=Math.max(1,Math.min(pi.length,src.length));
   return{pi:pi.slice(0,n),cur:int(f.cur,0,n-1,0),ps:src.slice(0,n).map(m=>{m=m&&typeof m==='object'?m:{};return{draw:cards(m.draw),hand:cards(m.hand),disc:cards(m.disc),energy:int(m.energy,0,30,0),block:int(m.block,0,999,0),st:st(m.st),dn:m.dn?1:0,redo:m.redo?1:0,ini:int(m.ini,0,999,0),nt:m.nt?1:0}})}})(),
  fx:fx?{seq:int(fx.seq,0,1e6,0),card:CARDS[fx.card]?fx.card:null,tgt:who(fx.tgt),deal:!!fx.deal,en:!!fx.en,stc:STANCES[fx.stc]?fx.stc:'',dealAt:int(fx.dealAt,0,9000,0),intro:!!fx.intro,
   ev:(Array.isArray(fx.ev)?fx.ev:[]).slice(0,40).filter(e=>e&&FX_T.includes(e.t)).map(e=>({t:e.t,who:who(e.who),v:int(e.v,0,999,0),b:int(e.b,0,999,0),d:int(e.d,0,9000,0),k:typeof e.k==='string'?e.k.slice(0,30):''}))}:null}}

/* ---------- поле боя и карты ---------- */
const ST_N={weak:'ослаблен',vuln:'уязвим',poison:'яд',bleed:'кровотечение',stun:'оглушён',burn:'горит',fury:'ярость',thorns:'шипы',regen:'регенерация',keep:'броня держится'};
const GOOD_ST=['fury','thorns','regen','keep'];
// значок и смысл каждого состояния: на бойце — значок с числом, под полем — расшифровка
const ST_I={weak:'⇩',vuln:'◎',poison:'☠',bleed:'🩸',stun:'💫',fury:'⚔',thorns:'✴',regen:'✚',keep:'🛡',burn:'🔥',frz:'❄'};
const ST_X={weak:'бьёт на четверть слабее',vuln:'получает в полтора раза больше урона',poison:'в ход врага яд разъедает самую слабую зону на своё число, потом слабеет',
 burn:'в ход врага огонь бьёт на своё число (у главного врага — самую крепкую зону), потом слабеет',bleed:'каждый удар врага ранит его самого на это число, потом слабеет',stun:'пропускает ход',
 fury:'столько урона прибавляет каждой карте атаки до конца боя',thorns:'кто ударит героя, получит столько урона в ответ',regen:'после удара врага лечит на своё число, потом слабеет на 1; при полном здоровье не тратится, а остаток долечивает после победы',
 keep:'броня не сгорает в конце раунда',frz:'скован льдом и пропустит следующий удар'};
const ST_R={weak:1,vuln:1};
const stPills=o=>Object.keys(ST_N).map(k=>o[k]?`<span class="stp ${GOOD_ST.includes(k)?'g':'b'} s-${k}" title="${esc(ST_N[k]+': '+ST_X[k]+(ST_R[k]?'; раундов: '+o[k]:''))}">${ST_I[k]} ${ST_N[k]}${k==='keep'||k==='stun'?'':' '+o[k]}</span>`:'').join('');
// на бойце — только значки с числом; подробности — по нажатию на бойца
const stIcons=o=>Object.keys(ST_I).map(k=>o[k]?`<span class="sti ${GOOD_ST.includes(k)?'g':'b'}" title="${esc((k==='frz'?'скован':ST_N[k])+': '+ST_X[k])}">${ST_I[k]}${k==='keep'||k==='stun'||k==='frz'?'':o[k]}</span>`:'').join('');
const stRows=o=>Object.keys(ST_X).filter(k=>o[k]).map(k=>`<li class="${GOOD_ST.includes(k)?'g':'b'}"><b>${ST_I[k]} ${k==='frz'?'скован':ST_N[k]}${k==='keep'||k==='stun'||k==='frz'?'':' '+o[k]}</b> — ${ST_X[k]}${ST_R[k]?' (раундов: '+o[k]+')':''}.</li>`).join('');
// карточка бойца: здоровье, что сделает в ход врага, его состояния с объяснением
function uinfoHTML(f,w){if(!w||f.over)return'';let name='',hp='',act='',st={};
 if(w==='foe'){const[v,m]=foeHp(f);name=foeTitle(f);hp=v+' из '+m;st=f.foe.st;const FF=foeOf(f);act=(FF.ult&&f.ul&&!f.ul.off?`<li><b>⚠ Приём «${esc(FF.ult.n)}»</b>: ${ulOpen(f)?'через '+ulLeft(f)+' хода, сорвать: '+f.ul.br+' из '+f.ul.need:'объявит через '+(ulLeft(f)-ULW)+' хода'}.</li>`:'')+(STANCES[f.sta]?`<li><b>${STANCES[f.sta].i} Стойка «${STANCES[f.sta].n}»</b>: ${STANCES[f.sta].x}.</li>`:'')+foeOf(f).z.map((Z,j)=>f.foe.z[j].done?'':`<li><b>${esc(Z.n)}</b>: ${esc(zoneActText(f,j))}${Z.t!=='skl'&&f.pi.length>1&&f.ps[f.foe.z[j].tg]?' → '+esc(fhOf(f,f.foe.z[j].tg).name):''}</li>`).join('')}
 else if(/^a\d$/.test(w)){const a=f.adds&&f.adds[+w.slice(1)];if(!a||a.done)return'';const A=ADDS[a.t],x=f.ps[a.tg]?fhOf(f,a.tg):null;name=A.n+' · подручный';hp=a.v+' из '+a.mx;st={burn:a.burn,frz:a.frz};
  act=a.frz?'<li>Скован льдом — пропустит удар.</li>':`<li>Ударит на ${foeHit(f,A.atk)}${A.hits>1?' два раза':''}${x?' — '+esc(x.name):''}${A.weak?', ослабит':''}${A.vuln?', сделает уязвимым':''}.</li>`}
 else if(/^p\d$/.test(w)){const p=+w.slice(1),x=fhOf(f,p),m=f.ps[p];if(!m)return'';name=x.name;hp=Math.max(0,x.hp)+' из '+hpMax(x)+(m.block?' · броня '+m.block:'');st=m.st;const n=incoming(f,p);act=n?`<li>В ход врага по нему придётся до ${n} урона (до брони).</li>`:'<li>В ход врага по нему никто не целится.</li>'}
 const rows=stRows(st);
 return`<div class="uinfo" data-a="uinfo" data-w="" role="dialog" aria-label="${esc(name)}"><div class="uih"><b>${esc(name)}</b><span>здоровье ${hp}</span><span class="uix">✕</span></div><ul>${act}${rows||'<li class="mut">Состояний нет.</li>'}</ul></div>`}
// расшифровка всех состояний в бою: у кого, что и на сколько
function stListHTML(f){if(f.over)return'';if(!UI.stOpen){const W=FIELDS[f.mod],ic=[];const all=[f.foe.st,...f.ps.map(m=>m.st),...(f.adds||[]).filter(a=>!a.done).map(a=>({burn:a.burn,frz:a.frz}))];for(const k of Object.keys(ST_I))if(all.some(o=>o[k]))ic.push(ST_I[k]);
  return`<button class="stsum" data-a="stopen" aria-expanded="false">${W?`<b>${W.i} ${W.n}</b>`:''}${ic.length?`<span>Состояния: ${ic.join(' ')}</span>`:'<span class="mut">Состояний нет</span>'}<span class="mut">подробнее ▾</span></button>`}const W=FIELDS[f.mod],by={},put=(who,o)=>{for(const k of Object.keys(ST_X))if(o[k]){by[k]=by[k]||[];by[k].push(who+(k==='keep'||k==='stun'||k==='frz'?'':' '+o[k]))}};
 put(foeTitle(f),f.foe.st);(f.adds||[]).forEach(a=>{if(!a.done)put(ADDS[a.t].n,{burn:a.burn,frz:a.frz})});
 f.pi.forEach((_,p)=>{const m=f.ps[p];if(!m.dn)put(fhOf(f,p).name,m.st)});
 const SS0=STANCES[f.sta],rows=(W?[`<li class="fld"><b>${W.i} ${W.n}</b><span class="mut"> — ${W.x}.</span></li>`]:[]).concat(SS0?[`<li class="b"><b>${SS0.i} Стойка: ${SS0.n}</b><span class="mut"> — ${SS0.x}.${STANCES[f.nsta]?' Дальше: '+STANCES[f.nsta].n+'.':''}</span></li>`]:[]).concat(Object.keys(by).map(k=>{const c={};by[k].forEach(x=>c[x]=(c[x]||0)+1);
  return`<li class="${GOOD_ST.includes(k)?'g':'b'}"><b>${ST_I[k]} ${k==='frz'?'скован':ST_N[k]}</b>: ${Object.keys(c).map(x=>esc(x)+(c[x]>1?' ×'+c[x]:'')).join(' · ')}<span class="mut"> — ${ST_X[k]}${ST_R[k]?' (число — сколько раундов осталось)':''}.</span></li>`}));
 return`<div class="stopen"><button class="stsum on" data-a="stopen" aria-expanded="true"><span>Погода, состояния, подсказки</span><span class="mut">свернуть ▴</span></button>${rows.length?`<ul class="stlist small" aria-label="Состояния в бою">${rows.join('')}</ul>`:''}<div class="zleg small"><span class="za">Атака — бейте уроном</span><span class="zd">Защита — давите картами защиты</span><span class="zs">Приём врага — объявляется за 2 хода: сорвите уроном, хитростями или оглушением</span></div><p class="small mut">Нажмите на бойца на поле — покажет, что с ним и что он сделает. Поверните телефон — бой разложится горизонтально.</p>${typeof f3dSwHTML==='function'?f3dSwHTML():''}</div>`}
function cardFx(c,h,f){const d={...heroD(c.d,h)},p=[];if(f&&f.mod==='heat'&&d.burn)d.burn+=2;c={...c,d};
 if(d.dmg)p.push(cardDmg(c,f,h)+' урона'+(d.hits>1?' ×'+d.hits:'')+(c.aoe?' по всем врагам':d.rnd?' ×'+d.rnd+' по случайным врагам':d.chain?', молния бьёт до '+d.chain+' целей':''));
 if(d.all)p.push('всему отряду:');
 if(d.block)p.push(d.block+' брони');if(d.keep)p.push('броня останется на след. раунд');if(d.heal)p.push('лечение '+d.heal);
 if(d.fury)p.push('ярость +'+d.fury);if(d.thorns)p.push('шипы '+d.thorns);if(d.regen)p.push('регенерация '+d.regen);
 if(d.burn)p.push('поджечь '+d.burn);if(d.frz)p.push('сковать льдом подручных');if(d.weak)p.push('ослабить '+d.weak);if(d.vuln)p.push('уязвимость '+d.vuln);if(d.poison)p.push('яд '+d.poison);if(d.bleed)p.push('кровотечение '+d.bleed);if(d.stun)p.push('оглушить');
 if(d.en)p.push('+1 розыгрыш');if(d.draw)p.push('взять '+d.draw);
 if(d.if)p.push('если враг '+ST_N[d.if.st]+': '+(d.if.dmg?'+'+d.if.dmg+' урона':d.if.draw?'взять ещё '+d.if.draw:'+'+d.if.block+' брони'));
 if(d.pst)p.push('+'+d.pst+' урона за каждый статус врага');
 if(c.t==='skl')p.push('помеха приёму врага: +4 к срыву');
 if(c.be)p.push('с усилением — ещё розыгрыш');
 if(c.x)p.push('сгорает');return p.join(', ')}
function cardHTML(id,k,h,f,can,sel){const c=CARDS[id],fx=cardFx(c,h,f),ok=can&&f&&ME(f).energy>0;
 const fb=c.it?` data-fb="${AP}item-${c.it}.webp"`:c.ally?` data-fb="${AP}arch-${c.ally}.webp"`:c.art?` data-fb="${AP}card-${c.art}.webp"`:'';
 const art=`<span class="cartw"><svg><use href="#${ZT[c.t][1]}"/></svg><img class="cart" src="${AP}${c.pic||'card-'+(c.img||id)}.webp"${fb} alt="" loading="lazy" decoding="async"></span>`;
 return`<button class="card2 t-${c.t} ${c.it?'it':''} ${c.ally?'al':''} ${c.x?'ex':''} ${sel?'sel':''}" style="--i:${k}" ${ok?`data-a="play" data-k="${k}"`:'disabled'} aria-pressed="${sel?'true':'false'}" aria-label="${esc(c.n)}, ${ZT[c.t][0].toLowerCase()}, усиление за ${boostCost(c)} выносливости: ${fx}"><span class="cc" title="Усиление стоит ${boostCost(c)} выносливости">⚡${boostCost(c)}</span>${art}<b>${esc(c.n)}</b><span class="ctx">${fx}</span>${c.it?'<span class="ctag">вещь</span>':c.ally?'<span class="ctag al">подмога</span>':''}</button>`}
const ultTxt=(f,u)=>{const p=[];if(!u)return'';if(u.atk)p.push('удар '+foeHit(f,u.atk)+(u.hits>1?'×'+u.hits:''));if(u.weak)p.push('ослабит');if(u.vuln)p.push('уязвит');if(u.heal)p.push('лечит все зоны на '+Math.round(u.heal*(f.am||1)));if(u.sn)p.push('рассудок '+u.sn);return p.join(', ')};
const ultIn=(f,j)=>ULT_CD-(f.foe.z[j].c||0);
function zoneAct(f,j){const Z=foeOf(f).z[j];if(Z.t==='skl'){const n=ultIn(f,j);return`<b class="zult ${n<=1?'now':''}">${n<=1?'⚠ сработает в этот ход':'⏳ через '+n+' хода'}</b>`}const a=Z.act,p=[];
 if(a.atk)p.push(`<svg><use href="#i-danger"/></svg><b>${foeHit(f,a.atk)}${a.hits>1?'×'+a.hits:''}</b>`);
 if(a.weak)p.push('<b class="zs">ослабит</b>');if(a.vuln)p.push('<b class="zs">уязвит</b>');if(a.heal)p.push(`<b class="zh2">+${Math.round(a.heal*(f.am||1))} зонам</b>`);return p.join('')}
function zoneActText(f,j){const Z=foeOf(f).z[j];if(Z.t==='skl'){const n=ultIn(f,j);return'копит приём «'+((Z.ult&&Z.ult.n)||Z.n)+'»: '+(n<=1?'сработает в этот ход врага':'сработает через '+n+' хода врага')+' — '+ultTxt(f,Z.ult||Z.act)+'. Каждая карта приёма сбивает подготовку на ход'}const a=Z.act,p=[];if(a.atk)p.push('удар '+foeHit(f,a.atk)+(a.hits>1?' два раза':''));if(a.weak)p.push('ослабит вас');if(a.vuln)p.push('сделает вас уязвимым');if(a.heal)p.push('залечит зону на '+Math.round(a.heal*(f.am||1)));return p.join(', ')}
function zoneHTML(f,j,tg,aim,click){const Z=foeOf(f).z[j],z=f.foe.z[j],mx=zMaxF(f,j),w=Math.round(z.v/mx*100),T=ZT[Z.t];
 const meter=Z.t==='skl'?`<span class="zpips">${Array.from({length:mx},(_,q)=>`<i class="${q<mx-z.v?'on':''}"></i>`).join('')}</span>`
  :`<span class="ubar zb"><i class="lag" data-w="${w}"></i><i class="now" style="width:${w}%"></i><span>${z.v}/${mx}</span></span>`;
 const lab=`${Z.n}, ${T[0].toLowerCase()}: ${z.done?'закрыта':(Z.t==='skl'?'чтобы сорвать совсем, нужно ещё '+z.v+' карт приёма':'осталось '+z.v)+'. Закрывается '+T[2]+'. В ход врага: '+zoneActText(f,j)+(Z.t!=='skl'&&f.pi.length>1&&f.ps[z.tg]?', цель — '+fhOf(f,z.tg).name:'')}`;
 return`<div class="zone z-${Z.t} ${z.done?'done':''} ${tg?'tgt':''} ${aim?'aim':''}" id="u-z${j}" ${click&&!z.done?`data-a="ztarget" data-z="${j}" role="button" tabindex="0"`:''} aria-label="${esc(lab)}${aim?'. Выбрана целью':''}">${aim?'<span class="zaim" aria-hidden="true"></span>':''}
  <span class="zh"><svg><use href="#${T[1]}"/></svg>${esc(Z.n)}</span>${meter}
  <span class="zi">${z.done?'<b>закрыта</b>':f.foe.st.stun?'<b>пропуск</b>':zoneAct(f,j)}</span>${!z.done&&!f.over&&Z.t!=='skl'&&f.pi.length>1&&f.ps[z.tg]&&!f.foe.st.stun?`<span class="ztg" style="--hc:${col(fhOf(f,z.tg).color)}" title="В ход врага ударит этого героя">→ ${esc(fhOf(f,z.tg).name)}</span>`:''}${z.done?'<span class="zok"><svg><use href="#i-check"/></svg></span>':''}</div>`}
// подручный: маленький портрет, здоровье, чем и кого ударит в ход врага
function addHTML(f,i,tg,aim){const a=f.adds[i],A=ADDS[a.t],w=Math.round(a.v/a.mx*100),many=f.pi.length>1,x=f.ps[a.tg]?fhOf(f,a.tg):null;
 const it=a.done?(a.fled?'сбежал':'повержен'):a.frz?'❄ скован':`<svg><use href="#i-danger"/></svg>${foeHit(f,A.atk)}${A.hits>1?'×'+A.hits:''}${many&&x?` <span class="ztg" style="--hc:${col(x.color)}">→ ${esc(x.name)}</span>`:''}`;
 const lab=`${A.n}, подручный: здоровье ${a.v} из ${a.mx}. ${a.done?(a.fled?'Сбежал.':'Повержен.'):a.frz?'Скован и пропустит удар.':'В ход врага ударит на '+foeHit(f,A.atk)+(A.hits>1?' два раза':'')+(many&&x?' — '+x.name:'')+'.'}`;
 return`<div class="unit add ${a.done?'dead':''} ${tg?'tgt':''} ${aim?'aim':''}" id="u-a${i}" style="--hc:#d0603e" ${tg?`data-a="ztarget" data-z="a${i}" role="button" tabindex="0"`:a.done?'':`data-a="uinfo" data-w="a${i}" role="button" tabindex="0"`} aria-label="${esc(lab)}${tg?'. Можно выбрать целью':''}${aim?'. Выбран целью':''}">
  <div class="ti"><img src="${AP}${A.art}.webp" data-fb="${AP}dng-0.webp" alt="" decoding="async"></div><div class="un">${esc(A.n)}</div>
  <div class="ubar"><i class="lag" data-w="${w}"></i><i class="now" style="width:${w}%"></i><span>${a.v}/${a.mx}</span></div><div class="ain">${it}</div>${a.burn&&!a.done?`<div class="usts">${stIcons({burn:a.burn})}</div>`:''}</div>`}
const incHTML=(f,p)=>{const n=incoming(f,p);return n>0?`<span class="uinc" title="Столько урона прилетит в ход врага, до брони">⚔ ${n}</span>`:''};
// над полем: стойка врага (и следующая) и его приём — отсчёт и шкала срыва
function ulHTML(f){if(f.over)return'';const F=foeOf(f),b=[];
 if(STANCES[f.sta]){const S=STANCES[f.sta],N=STANCES[f.nsta];b.push(`<div class="stn" title="${esc(S.n+': '+S.x)}">${S.i} <b>${S.n}</b>${N?`<span class="mut"> · дальше ${N.i} ${N.n}</span>`:''}</div>`)}
 if(F.ult&&f.ul&&!f.ul.off){const L=ulLeft(f),a=F.ult.a||{},dm=a.atk?'удар '+foeHit(f,a.atk)+(a.hits>1?'×'+a.hits:'')+' всем':a.heal?'залечит раны':a.sn?'бьёт по рассудку':'';
  b.push(ulOpen(f)?`<div class="ulb ${L<=1?'now':''}" title="Сорвите приём: урон по врагу, хитрости (+4) или оглушение. Сорванный приём — враг пропустит ход."><b>⚠ «${esc(F.ult.n)}»</b> ${L<=1?'в этот ход врага':'через '+L+' хода'}${dm?' · '+dm:''}<span class="ulbar"><i style="width:${Math.round(Math.min(1,(f.ul.br||0)/f.ul.need)*100)}%"></i><span>сорвать ${f.ul.br||0}/${f.ul.need}</span></span></div>`
   :`<div class="ulb calm">⏳ Копит «${esc(F.ult.n)}» · объявит через ${Math.max(1,L-ULW)}</div>`)}
 return b.length?`<div class="ulw">${b.join('')}</div>`:''}
function unitHTML(who,name,img,fb,st,col2,big,bar,extra,tg,aim){return`<div class="unit ${who} ${big?'big':''} ${tg?'tgt':''} ${aim?'aim':''}" id="u-${who}" style="--hc:${col2}" ${tg?'data-a="ztarget" data-z="me" role="button" tabindex="0" aria-label="Цель: вы сами"':`data-a="uinfo" data-w="${who}" role="button" tabindex="0"`}>
 ${extra||''}<div class="ti"><img src="${esc(img)}"${fb?` data-fb="${fb}"`:''} alt="" decoding="async">${st.blk?`<span class="ublk"><svg><use href="#i-quest"/></svg>${st.blk}</span>`:''}</div>
 <div class="un">${esc(name)}</div>${bar||''}<div class="usts">${stIcons(st)}</div></div>`}
function curSel(f){const s=UI.csel;if(!s||!myFight()||f.over||ME(f).hand[s.k]!==s.id||!(ME(f).energy>0))return null;const tl=targetsOf(f,s.id);const t=tl.includes(s.t)?s.t:defTarget(f,s.id);return{...s,tl,t}}
// панель выбранной карты: цель, «Сыграть», «Усилить»
function cactHTML(f,h,sel){const c=CARDS[sel.id],n=boostCost(c),can=(h.sta||0)>=n,F=foeOf(f),b=heroD(c.d,h).block||0;
 const tn=sel.t==='me'?'на себя':typeof sel.t==='number'?'цель: '+F.z[sel.t].n:/^a\d$/.test(sel.t||'')?'цель: '+tgName(f,sel.t):typeof sel.t==='string'?'прикрыть: '+fhOf(f,+sel.t.slice(1)).name:c.aoe?'по всем врагам':c.d.rnd?'по случайным врагам':c.d.all?'на весь отряд':'без цели';
 // карта защиты: явный выбор — закрыться самому или продавить щит врага
 const defPick=c.t==='def'&&sel.tl.length>1?`<div class="cpick">${sel.tl.map(t=>t==='me'?`<button class="btn sm ${sel.t==='me'?'on':''}" data-a="ztarget" data-z="me">🛡 Броня себе +${b}</button>`:typeof t==='string'?`<button class="btn sm ${sel.t===t?'on':''}" data-a="ztarget" data-z="${t}">🛡 Прикрыть: ${esc(fhOf(f,+t.slice(1)).name)} +${b}</button>`
  :`<button class="btn sm ${sel.t===t?'on':''}" data-a="ztarget" data-z="${t}">Продавить «${esc(F.z[t].n)}» −${zoneBlk(f,b)}</button>`).join('')}</div><div class="small mut">Броня гасит удары врага в его ход — себе или товарищу. Продавить — ваш щит теснит защиту врага и снимает ей здоровье, но никого не прикроет.</div>`
  :`<div class="small"><b>«${esc(c.n)}»</b> · ${esc(tn)}${sel.tl.length>1?' · нажмите на другую подсвеченную цель, чтобы сменить':''}</div>`;
 return`<div class="cact">${defPick}
  <div class="cact-b"><button class="btn pri" data-a="cplay">Сыграть</button><button class="btn boost" data-a="cboost" ${can?'':'disabled'}>Усилить ⚡${n}</button><button class="btn ghost" data-a="ccancel" aria-label="Отменить выбор">✕</button></div>
  <div class="small mut">Обычно: ${esc(cardFx(c,h,f))}.<br><b class="gold">С усилением</b> (−${n} выносливости из ${h.sta||0}, числа ×1,5, статусы +1): ${esc(cardFx({...c,d:boostD(c.d)},h,f))}.</div></div>`}
function fightHTML(){const f=G.fight,h=fh(f),me=ME(f),mine=myFight(),can=mine&&!f.over,own=myTurn(),F=foeOf(f),sel=curSel(f),many=f.pi.length>1;
 const hpBar=x=>{const w=Math.round(Math.max(0,x.hp)/hpMax(x)*100);return`<div class="ubar"><i class="lag" data-w="${w}"></i><i class="now" style="width:${w}%"></i><span>${Math.max(0,x.hp)}/${hpMax(x)}</span></div>`};
 const [fv,fm]=foeHp(f),fw=Math.round(fv/Math.max(1,fm)*100),F0=FOES[f.k]||FOES[0];
 const foeBar=`<div class="ubar fhp" title="Здоровье врага: сумма зон атаки и защиты"><i class="lag" data-w="${fw}"></i><i class="now" style="width:${fw}%"></i><span>${fv}/${fm}</span></div><div class="zcount">${F.boss?'Босс · ':''}${F0.p2?'фаза '+(f.ph===2?2:1)+' из 2':'здоровье врага'}</div>`;
 const stun=f.foe.st.stun&&!f.over?'<div class="intent3 st"><svg><use href="#i-event"/></svg><b>оглушён</b></div>':'';
 const selC=sel&&CARDS[sel.id];
 // герой, чей сейчас ход в бою, — крупно; остальные участники — маленькими портретами (по ним тоже бьют, их можно прикрыть)
 const big=`<div class="unit me big2 ${me.dn?'down':''}" id="u-${uid(f.cur)}" style="--hc:${col(h.color)}" ${sel&&sel.tl.includes('me')?'data-a="ztarget" data-z="me" role="button" tabindex="0" aria-label="Цель: вы сами"':`data-a="uinfo" data-w="${uid(f.cur)}" role="button" tabindex="0"`}>
  <div class="ti"><img src="${esc(portraitSrc(h))}" data-fb="${AP}arch-${h.arch}.webp" alt="" decoding="async">${me.block?`<span class="ublk"><svg><use href="#i-quest"/></svg>${me.block}</span>`:''}</div>
  <div class="un">${esc(h.name)}</div>${hpBar(h)}<div class="usts">${stIcons(me.st)}</div>${me.dn?'':incHTML(f,f.cur)}</div>`;
 const mini=many?`<div class="pmini">${f.pi.map((_,p)=>{if(p===f.cur)return'';const x=fhOf(f,p),m=f.ps[p],t='p'+p,tg=sel&&sel.tl.includes(t),aim=sel&&sel.t===t;
   return`<div class="unit pm ${m.dn||x.hp<=0?'down':''} ${tg?'tgt':''} ${aim?'aim':''} ${online()&&!(NET.online||[]).includes(x.pid)?'off':''}" id="u-${t}" style="--hc:${col(x.color)}" ${tg?`data-a="ztarget" data-z="${t}" role="button" tabindex="0" aria-label="Прикрыть: ${esc(x.name)}"`:`data-a="uinfo" data-w="${t}" role="button" tabindex="0" aria-label="${esc(x.name)}: здоровье ${Math.max(0,x.hp)} из ${hpMax(x)}${m.block?', броня '+m.block:''}${m.dn?', выбыл':''}"`}>
    <div class="ti"><img src="${esc(portraitSrc(x))}" data-fb="${AP}arch-${x.arch}.webp" alt="" decoding="async">${m.block?`<span class="ublk"><svg><use href="#i-quest"/></svg>${m.block}</span>`:''}</div>
    <div class="un">${esc(x.name)}</div>${hpBar(x)}${m.dn||x.hp<=0?'':incHTML(f,p)}</div>`}).join('')}</div>`:'';
 const order=many?`<div class="porder small">${f.pi.map((_,p)=>{const x=fhOf(f,p),m=f.ps[p];return`<span class="${p===f.cur?'cur':m.dn||x.hp<=0?'dn':p<f.cur?'done':''}">${esc(x.name)}</span>`}).join(' → ')} → враг</div>`:'';
 const waitTxt=many?(fh(f).pid===NET.pid||!online()?'':'Ходит '+esc(h.name)+(online()&&!(NET.online||[]).includes(h.pid)?' — не в сети.':'. Ваша очередь — следом.')):'Сражается '+esc(h.name)+'.';
 return`<div class="fight"><div class="bf ${F.boss?'boss':''} ${f.ph===2?'ph2':''}" style="background-image:linear-gradient(180deg,rgba(6,12,15,.2),rgba(6,12,15,.1) 30%,rgba(6,12,15,.92) 78%),url('${foeArt(f)}')"><div class="bf-floor" aria-hidden="true"></div>
  <div class="bf-top"><span class="tag" title="Сила врагов растёт со средним уровнем отряда и с числом героев в бою">${F.boss?'Финал':F.qb?'Босс':'Бой'}${f.lair?' · логово':f.el?' · матёрый':''} · раунд ${f.round} · угроза ${f.tl||1}${many?' · героев '+f.pi.length:''}</span><b>${esc(foeTitle(f))}</b>${mine&&!f.over?'<button class="btn ghost flee" data-a="flee">Отступить</button>':''}</div>
  ${ulHTML(f)}${mini}${big}${f.over&&typeof fendHTML==='function'?fendHTML(f):''}
  ${unitHTML('foe',foeTitle(f),foeArt(f),'',f.foe.st,'#ff6b4a',1,foeBar,stun,false)}
  ${f.adds&&f.adds.length?`<div class="adds">${f.adds.map((a,i)=>addHTML(f,i,sel&&sel.tl.includes('a'+i),sel?sel.t==='a'+i:UI.aim==='a'+i&&!a.done)).join('')}</div>`:''}
  ${mine&&!f.over&&!UI.uinfo?tipHTML(sel&&selC.t==='def'?'csel':'fight'):''}${uinfoHTML(f,UI.uinfo)}
  <div class="zones" style="--n:${F.z.length}">${F.z.map((Z,j)=>zoneHTML(f,j,sel&&sel.tl.includes(j),sel?sel.t===j:UI.aim===j&&!f.foe.z[j].done,can)).join('')}</div>
 </div>${f.over?(typeof f3dSwHTML==='function'?f3dSwHTML():''):stListHTML(f)+order}
 ${f.over?`<div class="fres"><h3 class="h3">${f.over==='win'?(F.boss?'Врата открыты':f.res&&f.res.peace?'Мир':'Победа'):many?'Отряд без сил':'Вы без сил'}</h3><p class="small mut">${esc(f.log[0]||'')}</p><div class="chips">${(f.res?f.res.chips:[]).map(c=>`<span class="chip ${c.c}">${esc(c.t)}</span>`).join('')}</div>${f.over==='win'&&G.dko&&typeof dkOfferHTML==='function'?f.pi.map((_,p)=>dkOfferHTML(fhOf(f,p))).join(''):''}${f.over==='win'?lootHTML(f,own):''}
  ${own?`<div class="ctl2"><button class="btn pri" data-a="fnext">${F.boss&&f.over==='win'?'Завершить экспедицию':'Дальше'}</button>${f.over==='win'&&!F.boss&&(act().ini||0)>0?'<button class="btn" data-a="fmore">Ещё действие · −1 инициатива</button>':''}</div>`:`<p class="small mut">Ждём, пока ${esc(act().name)} продолжит.</p>`}</div>`
 :`<div class="fbar"><div class="en" aria-label="Розыгрышей осталось: ${me.energy}" title="Розыгрыши">${'<span></span>'.repeat(Math.min(me.energy,4))}<b>${me.energy}</b></div>
   <div class="sta" aria-label="Выносливость ${h.sta||0} из ${staMax(h)}" title="Выносливость: тратится на усиление, возвращается отдыхом">⚡<b>${h.sta||0}</b>/${staMax(h)}</div>
   ${mine&&(h.ini||0)>0&&me.ini!==f.round?`<button class="btn sm" data-a="fini" aria-label="Потратить инициативу: +1 розыгрыш">+1 розыгрыш ${iniDots(h)}</button>`:''}${mine&&eff(h,'mind')>=3&&!me.redo?'<button class="btn sm" data-a="redo">Пересдать</button>':''}${mine&&canTalk(f)&&me.energy>0?`<button class="btn sm talkb" data-a="ftalk" title="Розыгрыш на разговор: Обаяние + Убеждение + кубик против сложности. Нужно удач: ${talkNeed(f)}">Говорить ${f.talk||0}/${talkNeed(f)} · ${Math.round(Math.max(0,Math.min(6,7-(talkDc(f)-talkB(f,h))))/6*100)}%</button>`:''}
   <span class="small mut decks">${many?esc(h.name)+' · ':''}колода ${me.draw.length} · сброс ${me.disc.length}${f.exh.length?' · сгорело '+f.exh.length:''}</span></div>
  ${sel?cactHTML(f,h,sel):`<p class="flog">${me.energy>0?esc(f.log[0]||''):'Розыгрыши кончились — нажмите «'+(many&&fAlive(f).some(p=>p>f.cur)?'Передать ход':'Конец хода')+'».'}</p>`}
  <div class="hand2 fhand">${me.hand.map((id,k)=>cardHTML(id,k,h,f,can,sel&&sel.k===k)).join('')||'<p class="mut">Рука пуста.</p>'}</div>
  ${mine&&!sel?`<div class="ctl2 fctl"><button class="btn pri" data-a="endround">${many&&fAlive(f).some(p=>p>f.cur)?'Передать ход: '+esc(fhOf(f,fAlive(f).find(p=>p>f.cur)).name):'Конец хода — ходит враг'}</button></div>`:mine?''
  :`<div class="ctl2"><span class="small mut" style="flex:1">${waitTxt}</span><button class="btn" data-a="hidefight">Смотреть карту</button></div>`}`}</div>`}

/* ---------- анимации боя ---------- */
function fxOne(e){const u=document.getElementById('u-'+e.who);if(!u)return;
 const pop=(txt,cls)=>{const s=document.createElement('span');s.className='pop '+cls;s.textContent=txt;s.style.setProperty('--x',(Math.random()*30-15).toFixed(0)+'px');u.appendChild(s);setTimeout(()=>s.remove(),1200)};
 const replay=c=>{u.classList.remove(c);void u.offsetWidth;u.classList.add(c)};
 if(e.t==='dmg'){if(e.v>0){pop('−'+e.v,e.k||'dmg');replay('hit')}if(e.b>0)pop('блок '+e.b,'blk')}
 else if(e.t==='blk'){pop('+'+e.v+' броня','blk');replay('shield')}
 else if(e.t==='heal'){if(e.v>0)pop('+'+e.v,'heal');replay('glow')}
 else if(e.t==='st'){pop(e.k,'stt');replay('glow')}
 else if(e.t==='tick'){pop('приём!','stt');replay('hit')}
 else if(e.t==='close'){if(/^a/.test(e.who)){u.classList.add('dead');if(e.k==='flee')pop('бежит','stt')}else replay('sealed')}
 else if(e.t==='lunge')replay('lunge');
 else if(e.t==='ult'){pop(e.k,'ult');replay('hit')}
 else if(e.t==='phase'){pop(e.k,'ult');replay('sealed');document.querySelector('.bf')?.classList.add('ph2')}
 else if(e.t==='win'||e.t==='lose')u.classList.add('dead');
 const bar=u.querySelector('.ubar .lag');if(bar&&(e.t==='dmg'||e.t==='heal'))setTimeout(()=>{bar.style.width=bar.dataset.w+'%'},250)}
function runFx(){const f=G&&G.fight;if(!f||!f.fx)return;const key=f.cell+':'+f.fx.seq;if(UI.fxSeq===key)return;
 const fresh=!UI.fxSeq||!String(UI.fxSeq).startsWith(f.cell+':');UI.fxSeq=key;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // полосы: стартуют с прошлого значения и догоняют
 const prev=UI.hpPrev||{};document.querySelectorAll('.unit,.zone').forEach(u=>{const who=u.id.slice(2),bar=u.querySelector('.ubar .lag');if(!bar)return;
  bar.style.width=(fresh||prev[who]==null?bar.dataset.w:prev[who])+'%';prev[who]=bar.dataset.w});UI.hpPrev=prev;
 if(reduce){document.querySelectorAll('.ubar .lag').forEach(b=>b.style.width=b.dataset.w+'%');return}
 if(fresh&&f.fx.intro){document.querySelector('#u-foe')?.classList.add('enter');document.querySelectorAll('.unit.me,.unit.pm').forEach(u=>u.classList.add('enter'));document.querySelectorAll('.zone').forEach((z,i)=>{z.style.animationDelay=(250+i*120)+'ms';z.classList.add('enter')})}
 // подпись: кто что сыграл или чей ход; на плоском поле — ещё и эффект заклинания
 const bf=document.querySelector('#sheet .bf'),cc=f.fx.card&&CARDS[f.fx.card];
 if(bf&&f.fx.intro&&f.mod&&FIELDS[f.mod]&&fresh){const cap=document.createElement('div');cap.className='fcap fld';cap.innerHTML=`<small>Погода боя</small>${FIELDS[f.mod].i} ${FIELDS[f.mod].n}`;cap.style.animationDelay='1.2s';bf.appendChild(cap);setTimeout(()=>cap.remove(),3200)}
 if(bf&&(cc||f.fx.en)){const cap=document.createElement('div');cap.className='fcap '+(cc?'t-'+cc.t+(cc.fx?' fx-'+cc.fx:''):'en');
  cap.innerHTML=cc?(f.pi.length>1?`<small>${esc(fhOf(f,f.cur).name)}</small>`:'')+esc(cc.n):'Ход врага';bf.appendChild(cap);setTimeout(()=>cap.remove(),1700)}
 if(bf){const big=(txt,cls,at)=>setTimeout(()=>{const b=document.querySelector('#sheet .bf');if(!b)return;const d=document.createElement('div');d.className='fcap big '+cls;d.innerHTML=txt;b.appendChild(d);setTimeout(()=>d.remove(),2100)},at);
  const lead0=cc?(UI.fly||myFight()?300:150):0;
  for(const e of f.fx.ev||[]){const at=lead0+(e.d||0);
   if(e.t==='ult')big('⚠ «'+esc(e.k)+'»!','ult',at);
   else if(e.t==='st'&&/^готовит/.test(e.k||''))big('<small>Враг готовит приём</small>'+esc(String(e.k).replace(/^готовит\s*/,'')),'warn',at+300);
   else if(e.t==='st'&&e.k==='приём сорван!')big('Приём сорван!<small>враг пропустит ход</small>','brk',at);}
  if(f.fx.stc&&STANCES[f.fx.stc])big('<small>Стойка врага</small>'+STANCES[f.fx.stc].i+' '+STANCES[f.fx.stc].n,'stc',lead0+(f.fx.dealAt||0));}
 if(bf&&cc&&cc.fx&&!bf.classList.contains('b3d')){const sp=document.createElement('div');sp.className='spfx sp-'+cc.fx;bf.appendChild(sp);setTimeout(()=>sp.remove(),1600);
  if(cc.fx==='blast'||cc.fx==='storm'){bf.classList.remove('bshake');void bf.offsetWidth;bf.classList.add('bshake')}}
 let lead=0;
 if(UI.fly&&f.fx.card){const r=UI.fly,tg=document.getElementById('u-'+f.fx.tgt);UI.fly=null;
  if(tg){const g=document.createElement('div');g.className='flycard';g.innerHTML=r.html;Object.assign(g.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});document.body.appendChild(g);
   const t=(tg.querySelector('.ti')||tg).getBoundingClientRect();
   g.animate([{transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},{transform:`translate(${(t.left+t.width/2-r.x-r.w/2).toFixed(0)}px,${(t.top+t.height/2-r.y-r.h/2).toFixed(0)}px) scale(.3) rotate(${/^p\d$/.test(f.fx.tgt)?-10:14}deg)`,opacity:.15}],{duration:360,easing:'cubic-bezier(.5,0,.7,1)'}).onfinish=()=>g.remove();lead=300}}
 else if(f.fx.card&&!myFight())lead=150;
 // герой делает выпад к врагу, когда играет карту атаки
 if(f.fx.card&&CARDS[f.fx.card]&&CARDS[f.fx.card].t==='atk'&&/^z/.test(f.fx.tgt||'')){const u=document.querySelector('.unit.me');if(u){u.classList.remove('strike');void u.offsetWidth;u.classList.add('strike')}}
 for(const e of f.fx.ev)setTimeout(()=>fxOne(e),lead+(e.d||0));
 const moved=new Set(f.fx.ev.filter(e=>e.t==='dmg'||e.t==='heal').map(e=>e.who));
 document.querySelectorAll('.unit,.zone').forEach(u=>{const b=u.querySelector('.ubar .lag');if(b&&!moved.has(u.id.slice(2)))b.style.width=b.dataset.w+'%'});
 if(f.fx.deal){const hd=document.querySelector('.fhand');if(hd)hd.scrollLeft=0}
 if(f.fx.deal)document.querySelectorAll('.hand2 .card2').forEach((c,i)=>{c.style.animationDelay=((f.fx.dealAt||0)+i*70)+'ms';c.classList.add('deal')})}
function deckLine(h){const n={};deckOf(h).forEach(id=>n[id]=(n[id]||0)+1);const ids=Object.keys(n),btn=typeof deckEdit==='function'?`<button class="btn" data-a="deck" data-id="${h.id}" style="margin:6px 0 10px">${deckEdit(h)?'Собрать колоду':'Колода и запас'}</button>`:'',rs=typeof dkRes==='function'?dkRes(h).length:0;
 return`<h3 class="h3">Колода боя · ${deckOf(h).length} из ${DK_MAX}${rs?' · в запасе '+rs:''}</h3><div class="hand2 mini">${ids.map(id=>cardHTML(id,0,h,null,false).replace('<b>',n[id]>1?`<span class="cn">×${n[id]}</span><b>`:'<b>')).join('')}</div>
 ${btn}<p class="small mut">В бою за раунд разыгрываются 2 карты; несыгранные остаются в руке, в начале раунда рука добирается до 3 (добранные сверх того тоже остаются). Некоторые карты с усилением дают ещё розыгрыш. Любую карту можно усилить за выносливость (⚡ на карте), выносливость возвращается отдыхом. Здоровье врага — его зоны атаки и защиты: атаку бьют уроном, защиту продавливают картами защиты. Приём врага объявляется за два хода: сорвите его уроном, хитростями или оглушением. Колоду собирают призвание, вещи и посвящение.${eff(h,'agi')>=3?' Ловкость 3+: +1 к выносливости.':''}${eff(h,'mind')>=3?' Разум 3+: раз за раунд можно пересдать руку.':''}${eff(h,'cha')>=3?' Обаяние 3+: бой начинается с «Переговоров» в руке.':''}${strB(h)?' Сила '+eff(h,'str')+': урон +'+strB(h)+'.':''}${statB(h,'agi')?' Ловкость: броня +'+statB(h,'agi')+'.':''}${statB(h,'mind')?' Разум: яд и кровотечение +'+statB(h,'mind')+'.':''}${statB(h,'cha')?' Обаяние: лечение +'+statB(h,'cha')+'.':''}</p>`}
/* ---------- разговор вместо боя ---------- */
// Людей, мертвецов и Безликих можно уговорить: за розыгрыш — проверка Обаяния с Убеждением. Нужно 2–3 удачи по ходу боя;
// каждая удача ослабляет врага (он бьёт вполсилы, пока слушает).
// Мирный исход: без добычи, зато доверие (старатели или Голоса 1931), а первый мирный исход с мёртвыми даёт страницу дневника.
const TALKF={3:'undead',4:'human',7:'faceless',9:'human',10:'human',11:'human',12:'human',13:'undead',14:'undead',15:'human'};
const TALK_T={human:['Вы говорите спокойно и по делу. Противник опускает оружие на ладонь ниже.','Слова не доходят: вас обрывают на полуслове.','Драться больше никто не хочет. Противник отступает, бормоча, что ещё встретитесь.'],
 undead:['Вы говорите с ним как с человеком, которым он был. Он замирает и слушает.','Мёртвые не слышат живых. Холод пробирает до костей.','Мертвец склоняет голову и уходит туда, откуда пришёл. Этот путь он больше не держит.'],
 faceless:['Вы называете своё имя и показываете пустые ладони. Гладкое лицо поворачивается к вам.','Туман глушит ваш голос. Безликий не слышит — или не хочет слышать.','Безликий отходит в сторону и встаёт на пост лицом наружу. Путь свободен.']};
const canTalk=f=>!!f&&!f.over&&!!TALKF[f.k]&&!foeOf(f).boss;
const talkNeed=f=>TALKF[f.k]==='human'?2:3;
const talkDc=f=>(TALKF[f.k]==='human'?6:7)+Math.max(0,(f.tl||1)-1);
const talkB=(f,h)=>eff(h,'cha')+skillOf(h,'pers')+(TALKF[f.k]!=='human'&&rep('v31')>=2?2:0)+(TALKF[f.k]==='human'&&rep('set')>=2?1:0)-anx(h);
function talkFight(){const f=G.fight;if(!canTalk(f))return;const h=fh(f),me=ME(f);if(!(me.energy>0))return;UI.csel=null;me.energy--;
 const T=TALK_T[TALKF[f.k]],roll=1+Math.floor(Math.random()*6),v=roll+talkB(f,h),dc=talkDc(f);
 if(v>=dc){f.talk=(f.talk||0)+1;f.foe.st.weak=(f.foe.st.weak||0)+1;fl(f,'Кубик '+roll+', итог '+v+' из '+dc+'. '+T[0]+' ('+f.talk+' из '+talkNeed(f)+')');if(f.talk>=talkNeed(f))peaceFight(f,h,T[2])}
 else{snAdd(h,-1,null);fl(f,'Кубик '+roll+', итог '+v+' из '+dc+'. '+T[1]+' Рассудок −1.')}
 commit();render()}
function peaceFight(f,h,x){const c=G.cells[f.cell],z=DNG[f.k]||DNG[0],type=TALKF[f.k];f.over='win';addsFlee(f);delete c.ez;c.done=true;
 const chips=apply(h,{xp:z.xp+1});chips.unshift({t:'Мирный исход',c:'s'});if(f.fr)chips.push(...apply(h,{...f.fr,item:undefined,gold:0}));
 for(const k of f.wkw||[]){G.kw=G.kw||[];if(!G.kw.includes(k)){G.kw.push(k);chips.push({t:'Кодовое слово: '+KW[k],c:'s'})}}
 repAdd(type==='human'?{set:1}:{v31:1},chips);
 if(type!=='human'&&G.plot&&!G.plot.tp){G.plot.tp=1;pgAdd(h,chips)}
 f.res={chips,peace:1};fl(f,x);log(h.name+' заканчивает бой миром: '+encFor(f.cell).title+'.')}
/* ---------- общий бой по сети ---------- */
// Раньше товарищ мог лишь подкинуть карту; теперь он сам в бою. Старое сообщение «assist» просто игнорируется.
function assistApply(){}
