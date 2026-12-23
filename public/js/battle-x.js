// Туманный Компас — бой: колодостроение. Поле, секреты, подготовка, связки и печати колоды. Ядро — в battle.js, карты — PACK_X в pack.js.
// Поле B.F={k,n}: k — какое, n — сколько ещё раундов (в дуэли — ходов обоих). Объект общий: в дуэли это D.F. Новое поле сменяет прежнее.
// Секреты U.sec=[[карта, метки]]: соперник видит только рубашку; срабатывает один раз, когда случится условие (ключ sec у карты).
// Подготовка U.chn=[карта, усилена, цель]: разыгрывается первой за ход, занимает его целиком и срабатывает в начале следующего.
// Связки «до конца хода»: env рана от каждого удара, shb щит ещё и бьёт (процент), hlb лечение ещё и бьёт, pk зверь растёт от каждой карты, dis следующая карта дешевле.

/* ---------- поле ---------- */
const B2FD={
 bog:{i:'🫧',n:'Ядовитое болото',el:'poison',v:3,x:'кто кончает ход без щита, получает рану 3; раны от карт больше на 2',p:'укусы приспешников наносят рану'},
 ember:{i:'🌋',n:'Выжженная земля',el:'fire',v:5,x:'в конце хода каждый теряет 5 здоровья; огненные карты бьют сильнее на 5',p:'приспешники бьют сильнее на 3'},
 frost:{i:'🧊',n:'Ледяное поле',el:'cold',v:1,x:'четвёртая карта за ход ослабляет того, кто её сыграл; холод бьёт сильнее на 5, враги в походе бьют на четверть слабее',p:'удары приспешников ослабляют'},
 grove:{i:'🌿',n:'Живая роща',el:'',v:5,x:'в начале хода герои лечатся на 5; лечение от карт больше на 3',p:'приспешники бьют сильнее на 4 и лечатся на 5 каждый ход'},
 storm:{i:'⛈',n:'Грозовой фронт',el:'bolt',v:9,x:'каждая третья карта хода бьёт врага цепной молнией на 9; молнии сильнее на 5 и перескакивают лишний раз',p:'удар приспешника перескакивает молнией на ещё одну цель'},
 ruins:{i:'🗿',n:'Руины Колосса',el:'',v:6,x:'щит не спадает целиком, половина остаётся; щиты от карт больше на 4',p:'приспешники получают 6 щита каждый ход'},
 fog:{i:'🌫',n:'Белая мгла',el:'mist',v:7,x:'первый удар каждого за ход слабее на 7; туман бьёт сильнее на 5, секреты дешевле на 1',p:'приспешникам достаётся половина урона'},
 core:{i:'🌀',n:'Сердцевина тумана',el:'',x:'все удары в полтора раза сильнее, в начале хода каждый герой берёт ещё карту',v:1,p:'приспешники бьют дважды'}};
// поле, родное для стихии зверя: на нём он бьёт сильнее на B2NAT
const B2FEL2={fire:'ember',cold:'frost',poison:'bog',bolt:'storm',mist:'fog',steel:'ruins'},B2NAT=4;
// сила поля: разум того, кто его сменил (F.p), и «Глубже в землю» (F.x — вдвое)
const b2fv=(B,v)=>(v+Math.floor((B.F&&B.F.p||0)*(v<4?.34:1)))*(B.F&&B.F.x?2:1);
const b2petF=(B,P)=>{const k=b2fk(B);return k?(k==='grove'?b2fv(B,4):k==='ember'?b2fv(B,3):0)+(B2FEL2[P.el]===k?B2NAT*(B.F.x?2:1):0):0};
// духи поля: кто приходит по «Зову земли»
const B2SPIR={ember:['Дух огня','df-19','fire'],frost:['Дух льда','df-17','cold'],bog:['Дух болота','df-2','poison'],grove:['Дух рощи','df-0','poison'],storm:['Дух грозы','df-13','bolt'],ruins:['Дух руин','dng-6','steel'],fog:['Дух мглы','df-21','mist'],core:['Дух сердцевины','df-14','mist'],'':['Блуждающий дух','df-14','mist']};
// цепная молния: скачет по живым врагам, каждый скачок слабее; некуда — бьёт того же вполсилы. На грозовом поле не слабеет
function b2chain(B,from,v,n,el,ev){let c=from;for(let q=0;q<n;q++){const L=b2live(B.es).filter(j=>B.es[j].hp>0),O=L.filter(j=>j!==c);if(!L.length)return;if(O.length){c=O[q%O.length];v*=b2fk(B)==='storm'?1:.7}else{c=L[0];v*=.5}let d=Math.round(b2elm(B.es[c],v,el));if(d<1)return;d=b2wlVia(B,d,el,ev);ev.push({w:'e'+c,t:'arc'});b2raw(B.es[c],d,ev,'e'+c)}}
// «Пульс земли»: поле бьёт сразу
function b2pulse(B,i,ev){const k=b2fk(B),U=B.hs[i],j=B.d?0:b2live(B.es).find(q=>B.es[q].hp>0),E=B.es[j],w='e'+j,h='h'+i;ev.push({w:h,t:'pulse'});if(!E||j==null)return;if(k==='bog')b2add(E,'wound',b2fv(B,4),ev,w);else if(k==='ember')b2raw(E,b2elm(E,b2fv(B,13),'fire'),ev,w);else if(k==='frost'){b2add(E,'weak',2,ev,w);b2raw(E,b2elm(E,b2fv(B,5),'cold'),ev,w)}else if(k==='grove'){const b=U.hp;U.hp=Math.min(U.max,U.hp+b2fv(B,13));ev.push({w:h,t:'heal',v:U.hp-b})}else if(k==='storm'){b2raw(E,b2elm(E,b2fv(B,9),'bolt'),ev,w);b2chain(B,j,b2fv(B,9),1,'bolt',ev)}else if(k==='ruins'){const v=b2sk(B,b2fv(B,13));U.sh+=v;ev.push({w:h,t:'sh',v})}else if(k==='fog'){U.wrd=Math.min(3,(U.wrd||0)+1);ev.push({w:h,t:'ward',v:1});b2raw(E,b2elm(E,b2fv(B,7),'mist'),ev,w)}else if(k==='core')b2take(U,2,b2rnd(B));else b2raw(E,5,ev,w)}
const B2FDK=Object.keys(B2FD),b2F=B=>B.F||(B.F={}),b2fk=B=>B.F&&B.F.n>0?B.F.k:'',b2rounds=B=>Math.ceil((B.F&&B.F.n||0)/(B.d?2:1));
function b2fdSet(B,k,ev,U,w){const F=b2F(B);F.k=k;F.x=0;F.p=Math.floor((U&&U.b&&U.b.mind||0)/2);F.n=(3+(b2seal(U,'land')?1:0))*(B.d?2:1);ev.push({w,t:'field',v:B2FDK.indexOf(k)})}
const b2fdEnd=(B,ev,w)=>{const F=b2F(B);if(F.n>0&&!--F.n){F.k='';F.x=F.p=0;ev.push({w,t:'fdend'})}};
// конец хода бойца на этом поле
function b2fdTick(B,U,ev,w){const k=b2fk(B);if(!k||U.hp<=0)return;if(k==='bog'&&!U.sh)b2add(U,'wound',b2fv(B,3),ev,w);if(k==='ember'){const v=Math.min(U.hp,b2fv(B,5)+(U.hand?0:Math.round((B.L||1)*.5)));U.hp-=v;ev.push({w,t:'dmg',v,b:0,wd:1})}}
// сколько щита остаётся к новому ходу
const b2keep=(B,U)=>U.hold?U.sh:b2fk(B)==='ruins'?Math.floor(U.sh/2):0;

/* ---------- печати колоды ---------- */
// Колода, собранная вокруг одной темы, получает печать: постоянную прибавку. Разом действуют не больше двух — самые полные.
const b2fams=c=>{const f=[];if(!c)return f;if(c.wound||c.env||c.dbl||c.det||c.pw)f.push('venom');if(c.sh||c.csh||c.shb||c.dsh||c.rf||c.wal||c.wfx||c.wbm||c.won)f.push('wall');if(c.wal||c.wfx||c.wbm||c.won||c.wtk)f.push('mason');if(c.pet||c.pb||c.pat||c.pk||c.rz||c.psf||c.pbn||c.egg||c.fpet)f.push('pack');if(c.fld||c.fon||c.fex||c.fbx||c.fpet||c.psf||c.fdb||c.fpl||c.fac)f.push('land');if(c.sec)f.push('trick');if(B2ELS.includes(c.el)&&(c.dmg||c.wound||c.weak)||c.prm||c.rx)f.push('elem');if(c.heal||c.regen||c.cl||c.hlb||c.ls||c.rwd)f.push('light');if(c.el==='bolt'&&(c.dmg||c.chl)||c.chl||c.ach||c.pb&&c.pb.ch)f.push('spark');if(c.weak||c.vuln||c.stun||c.ice||c.drn)f.push('ctrl');if(b2kinCard(c)||c.par||c.rip||c.rsp||c.rsx||c.shx||c.dsx||c.sil||c.cbr||c.afs||c.thr||c.rf)f.push('repel');if(c.c>=3)f.push('giant');if(c.c<=1)f.push('swift');return f};
const B2SEAL={
 venom:{i:'🩸',n:'Яд и кровь',q:9,x:'раны от ваших карт больше на 1'},
 wall:{i:'🛡',n:'Крепость',q:10,x:'каждый ход начинаете с 4 щита, в дуэли — с 8'},
 mason:{i:'🧱',n:'Зодчий',q:4,x:'ваши стены прочнее на треть и стоят на ход дольше; пока стоит ваша стена, заклинания и чары бьют сильнее на 4, лечение больше на 4, щит от карт — на 3 (в дуэли на 8 и 6)'},
 pack:{i:'🐾',n:'Стая',q:7,x:'ваши приспешники приходят с +6 здоровья и +1 к удару'},
 land:{i:'🗺',n:'Хозяин земли',q:5,x:'поле держится на раунд дольше'},
 trick:{i:'🂠',n:'Тайник',q:4,x:'секреты дешевле на 1'},
 light:{i:'❤',n:'Милосердие',q:7,x:'лечение от карт больше на 2'},
 ctrl:{i:'🎯',n:'Дурман',q:9,x:'первая слабость или уязвимость за ход держится на 1 дольше'},
 spark:{i:'⚡',n:'Громовержец',q:6,x:'цепные молнии перескакивают лишний раз, молнии бьют сильнее на 2'},
 elem:{i:'🔮',n:'Стихии',q:9,x:'стихийные реакции сильнее в полтора раза, в дуэли — на четверть'},
 repel:{i:'🔆',n:'Отпор',q:8,x:'отдача копится в полтора раза быстрее, парирование сильнее на 3'},
 giant:{i:'🔨',n:'Тяжёлая рука',q:7,x:'карты ценой 3 и больше сильнее на 3 (урон и щит)'},
 swift:{i:'🌀',n:'Вихрь',q:18,x:'третья карта хода даёт взять ещё одну'}};
const b2sealN=ids=>{const n={};for(const id of ids)for(const f of b2fams(b2card(id)))n[f]=(n[f]||0)+1;return n};
const b2seals=ids=>{const n=b2sealN(ids);return Object.keys(B2SEAL).filter(k=>(n[k]||0)>=B2SEAL[k].q).sort((a,b)=>n[b]/B2SEAL[b].q-n[a]/B2SEAL[a].q).slice(0,2)};
const b2seal=(U,k)=>!!(U&&U.seal&&U.seal.includes(k));

/* ---------- поправки к карте: поле, печати, связки ---------- */
function b2effX(B,U,c,o,bst){const k=b2fk(B),f=k&&B2FD[k];
 if(b2seal(U,'venom')&&o.wound)o.wound++;if(b2seal(U,'light')&&o.heal)o.heal+=2;if(b2seal(U,'giant')&&c.c>=3){if(o.dmg)o.dmg+=3;if(o.sh)o.sh+=3}
 if(c.psf){const S=B2SPIR[k]||B2SPIR[''],q=b2stat(U,'cha',c.c),m=(k?1:.6)*(bst?B2.BST:1),b=c.psf>1?[48,13]:[22,6];o.pet={n:S[0],art:S[1],el:S[2],...(k==='ruins'?{grd:2}:{}),hp:Math.round((b[0]*m+q*1.5)*(B.d?1:1+.05*((B.L||1)-1))),atk:Math.round((b[1]*m+q/2)*(B.d?1:1+.05*((B.L||1)-1)))}}
 if(b2seal(U,'spark')&&o.el==='bolt'&&o.dmg)o.dmg+=2;if(c.gel)o.dmg+=c.gel*Math.min(8,U.cat.filter(x=>(b2card(x)||{}).el==='bolt').length);
 if(o.pet&&b2seal(U,'pack'))o.pet={...o.pet,hp:o.pet.hp+6,atk:o.pet.atk+1};
 if(!U.ctl&&b2seal(U,'ctrl')){if(o.weak)o.weak++;else if(o.vuln)o.vuln++}
 if(c.syn&&((U.tg||[]).includes(c.syn)||f&&f.el===c.syn)){o.son=1;if(c.syd)o.dmg+=c.syd;if(c.sye){if(!U.de)o.en=(o.en||0)+1;o.draw=(o.draw||0)+1}}
 if(f){const m=B.F.x?2:1;if(f.el&&f.el===o.el&&o.dmg)o.dmg+=5*m;if(k==='bog'&&o.wound)o.wound+=2*m;if(k==='ruins'&&o.sh)o.sh+=4*m;if(k==='grove'&&o.heal)o.heal+=3*m;if(k==='fog'&&o.dmg&&!U.nh&&o.el!=='mist')o.dmg=Math.max(1,o.dmg-7);if(k==='core'&&o.dmg)o.dmg=Math.ceil(o.dmg*1.5);if(c.fon)o.dmg+=c.fon;if(c.fbx)o.dmg=c.fbx*b2rounds(B)}
 else if(c.fbx)o.dmg=6;
 if(c.sec)o.c=Math.max(0,o.c-(b2seal(U,'trick')?1:0)-(k==='fog'?1:0));if(U.dis&&!c.xen)o.c=Math.max(0,o.c-U.dis);return o}

/* ---------- стихийные реакции ---------- */
// Любая карта огня, холода, молнии, яда или тумана оставляет на враге метку своей стихии (E.em). Следующая карта другой стихии
// вступает с меткой в реакцию и стирает её. Удары, которым стихию дало оружие, меток не ставят. Сила реакции растёт от разума.
const B2ELS=['fire','cold','bolt','poison','mist'],B2REA={'cold+fire':{i:'♨',n:'Пар',x:'удар паром и слабость 1'},'fire+poison':{i:'💥',n:'Взрыв газа',x:'взрыв по всем врагам'},'bolt+fire':{i:'🔆',n:'Перегрузка',x:'сильный удар'},'bolt+cold':{i:'🔷',n:'Сверхпроводимость',x:'цепная молния и уязвимость 1'},'cold+poison':{i:'🧪',n:'Ледяной яд',x:'рана 4'},'bolt+poison':{i:'🩸',n:'Разряд в крови',x:'двойной урон от раны врага'},mist:{i:'🌀',n:'Марево',x:'вам щит и карта'}},B2REK=Object.keys(B2REA);
const b2reaK=(a,b)=>a==='mist'||b==='mist'?'mist':[a,b].sort().join('+');
function b2react(B,i,j,c,id,ev){const E=B.es[j],U=B.hs[i],el=(b2card(id)||{}).el,w='e'+j;if(!E||E.dn||E.hp<=0)return;if(c.prm){E.em='any';ev.push({w,t:'mark'});return}if(!B2ELS.includes(el)||!(c.dmg||c.wound||c.weak||c.vuln))return;
 const a=E.em;if(!a||a===el||B.d&&(U.rxn||0)>=1){if(a!==el)ev.push({w,t:'mark'});E.em=el;return}
 const k=a==='any'?({fire:'bolt+fire',cold:'cold+fire',bolt:'bolt+cold',poison:'cold+poison',mist:'mist'})[el]:b2reaK(a,el),p=Math.floor((U.b.mind||0)*(B.d?.3:.7))+(B.d?0:Math.round((B.L||1)*.4)),q=(c.rx||1)*(b2seal(U,'elem')?B.d?1.25:1.5:1)*(B.d?.42:1),n=v=>Math.round((v+p)*q);E.em='';U.rxn=(U.rxn||0)+1;ev.push({w,t:'react',v:B2REK.indexOf(k)});
 if(k==='cold+fire'){b2raw(E,n(8),ev,w);if(E.hp>0)b2add(E,'weak',1,ev,w)}else if(k==='bolt+fire')b2raw(E,n(13),ev,w);else if(k==='fire+poison')B.es.forEach((O,z)=>{if(!O.dn&&O.hp>0)b2raw(O,n(9),ev,'e'+z)});else if(k==='bolt+cold'){b2raw(E,n(4),ev,w);b2chain(B,j,n(7),2,'bolt',ev);if(E.hp>0)b2add(E,'vuln',1,ev,w)}else if(k==='cold+poison')b2add(E,'wound',Math.round((4+p*.34)*q),ev,w);else if(k==='bolt+poison')b2raw(E,n(Math.min(12,E.st.wound)*2),ev,w);else{const v=b2sk(B,n(6));U.sh+=v;ev.push({w:'h'+i,t:'sh',v});b2take(U,1,b2rnd(B))}}

/* ---------- секреты ---------- */
const SECS=()=>SECS.L||(SECS.L=Object.keys(CARDS).filter(id=>!CARDS[id].up&&CARDS[id].b2&&CARDS[id].b2.sec)),CHNS=()=>CHNS.L||(CHNS.L=Object.keys(CARDS).filter(id=>!CARDS[id].up&&CARDS[id].b2&&CARDS[id].b2.chn));
const B2SON={hit:'когда враг ударит вас',big:'когда соперник сыграет карту ценой 3 и больше (враг в походе — применит приём)',third:'когда соперник сыграет третью карту за ход (враг в походе — начнёт готовить приём)',pet:'когда враг призовёт приспешника',debuff:'когда враг наложит рану, слабость или уязвимость',low:'когда у вас останется меньше половины здоровья',petdead:'когда погибнет ваш приспешник',guard:'когда враг закроется щитом, вылечится или сменит поле',death:'когда вы должны погибнуть'};
const b2secFull=(U,id)=>(U.sec||[]).length>=3||(U.sec||[]).some(x=>x[0]===(CARDS[id].base||id));
// удар не картой: щит принимает, предел дуэли действует
function b2raw(T,v,ev,w){if(T.cap)v=Math.min(v,T.cap);const b=Math.min(T.sh||0,v);T.sh=(T.sh||0)-b;const l=Math.min(T.hp,v-b);T.hp-=l;ev.push({w,t:'dmg',v:l,b})}
// H — чей секрет, S — кто вызвал; x — подробности: v удар, id карта, P приспешник; x.cancel — удар отменён
function b2trig(B,H,on,S,ev,hw,sw,x){x=x||{};const L=H.sec||[];if(!L.length||(H.hp<=0&&on!=='death'))return;for(let q=0;q<L.length;q++){const[root,fl]=L[q],c=b2card(root+(fl&2?'_up':''));if(!c||c.sec!==on||(c.min&&(x.v||0)<c.min))continue;L.splice(q,1);
  const m=(fl&1?B2.BST:1)*(B.d?1:1+.05*((B.L||1)-1)),n=v=>Math.round(v*m),st=ev.length,lg=b2logNew(B,'sec',hw,root,fl&1?{b:1}:null);ev.push({w:hw,t:'secret',v:SECS().indexOf(root),q:1});
  if(c.sca)x.cancel=1;if(c.spd&&x.P)b2raw(S,n(Math.max(6,x.P.atk*c.spd)),ev,sw);if(c.sd){const T=on==='pet'&&x.P?x.P:S;b2raw(T,n(c.sd),ev,on==='pet'&&x.pw?x.pw:sw)}
  if(c.sst&&x.P&&x.P.hp>0)b2add(x.P,'stun',1,ev,x.pw||sw);if(S&&S.hp>0){b2add(S,'wound',c.sw,ev,sw);b2add(S,'weak',c.sk,ev,sw)}
  if(c.srt&&S){for(const k of B2BAD)if(H.st[k]){const v=k==='wound'?Math.min(c.cw||4,H.st[k]):H.st[k];b2add(S,k,v,ev,sw);H.st[k]-=v}ev.push({w:hw,t:'clr',v:1})}
  if(c.sz&&S&&S.hand){S.en=0;ev.push({w:sw,t:'drn',v:9})}
  if(c.shl&&H.hp>0){const b=H.hp;H.hp=Math.min(H.max,H.hp+n(c.shl));ev.push({w:hw,t:'heal',v:H.hp-b})}if(c.ssh){const v=b2sk(B,n(c.ssh));H.sh+=v;ev.push({w:hw,t:'sh',v})}
  if(c.scp){if(x.id&&H.hand){if(H.hand.length<B2.HMAX)H.hand.push(x.id)}else H.nx=Math.min(6,(H.nx||0)+2)}if(c.sdr&&H.hand)b2take(H,c.sdr,b2rnd(B));if(x.cancel)ev.push({w:hw,t:'miss'});b2logFill(B,lg,ev.slice(st));return c}}
// событие для всего отряда (в походе): срабатывает секрет одного из героев
const b2trigAll=(B,on,S,ev,sw,x)=>{if(B.d)return;for(const[j,H]of B.hs.entries())if(!H.dn&&b2trig(B,H,on,S,ev,'h'+j,sw,x))return};
// «Договор с тенью»: вместо гибели — четверть здоровья, а враг приговорён
function b2pact(U,ev,w,S,sw){const q=(U.sec||[]).findIndex(x=>x[0]==='L_pact');if(q<0||U.hp>0||U.dn)return false;U.sec.splice(q,1);U.hp=Math.max(1,Math.round(U.max*.25));if(ev)ev.push({w,t:'secret',v:SECS().indexOf('L_pact')},{w,t:'saved'});if(S&&!(S.dm&&S.dm[0])){S.dm=[3,20];if(ev&&sw)ev.push({w:sw,t:'doom',v:3})}return true}

/* ---------- начало хода: прибавки поля и печатей, подготовленная карта ---------- */
function b2begin(B,i,ev){const U=B.hs[i],k=b2fk(B),w='h'+i;U.rspn=U.rxn=U.env=U.shb=U.hlb=U.pk=U.dis=U.lk=U.ctl=U.ovr=U.wdr=0;U.tg=[];if(U.dn)return;
 // ловкость: щит каждый ход; «Кладка»: погибший зверь возвращается
 {const v=b2sk(B,Math.floor((U.b.agi||0)*(B.d?1.2:.6)));if(v>0){U.sh+=v;ev.push({w,t:'sh',v})}}
 {const O=b2pH(B),L=O.egg?b2petLost(B):null;if(L&&b2palive(B).length<B2PN){O.egg=0;const Q=b2petBack(B,L,{}),g=Q.g||{};for(const q of B2PG)if(g[q]){const v=Math.ceil(g[q]/2);if(q==='hp')Q.max-=v;else Q[q]=Math.max(q==='atk'?1:0,Q[q]-v);g[q]-=v}Q.hp=Math.max(1,Math.round(Q.max*.6));ev.push({w:b2pw(B,Q),t:'call'})}}
 if(b2seal(U,'wall')){const v=B.d?8:b2sk(B,4);U.sh+=v;ev.push({w,t:'sh',v})}if(k==='grove'&&U.hp<U.max){const b=U.hp;U.hp=Math.min(U.max,U.hp+b2fv(B,5));ev.push({w,t:'heal',v:U.hp-b})}if(k==='core')b2take(U,1,b2rnd(B));
 if(U.chn)b2release(B,i,ev)}
function b2release(B,i,ev){const U=B.hs[i],[id,bst,t]=U.chn;U.chn=null;if(!CARDS[id])return;U.ix=i;const c=b2eff(B,i,id,bst),st=ev.length,lg=b2logNew(B,'rel','h'+i,id,bst?{b:1}:null);ev.push({w:'h'+i,t:'release',v:CHNS().indexOf(CARDS[id].base||id)});B2REL.on=1;try{b2run(B,i,{...c,csh:0},id,t,ev)}finally{B2REL.on=0}
 if(c.en){U.en+=c.en;ev.push({w:'h'+i,t:'en',v:c.en})}if(c.draw)b2take(U,c.draw,b2rnd(B));b2dead(B,ev);b2lost(B,ev);b2logFill(B,lg,ev.slice(st))}
// после каждой сыгранной карты
function b2after(B,i,c,id,ev){const U=B.hs[i],w='h'+i,k=b2fk(B),foe=B.d?B.es[0]:null;U.tg=[...new Set([...(U.tg||[]),c.el,...b2fams(b2card(id))])].filter(Boolean).slice(0,14);if(c.weak||c.vuln)U.ctl=1;
 if(U.pl===3){if(b2seal(U,'swift'))b2take(U,1,b2rnd(B));if(foe)b2trig(B,foe,'third',U,ev,'e0',w)}
 if(k==='storm'&&U.pl%3===0){const j=B.es.findIndex(E=>!E.dn&&E.hp>0);if(j>=0){ev.push({w:'e'+j,t:'zap'});b2raw(B.es[j],b2elm(B.es[j],b2fv(B,9),'bolt'),ev,'e'+j);if(b2live(B.es).length>1)b2chain(B,j,b2fv(B,9)*.7,1,'bolt',ev)}}
 if(k==='frost'&&U.pl===4)b2add(U,'weak',1,ev,w);if(U.pk&&!c.pk&&b2pet(B)){{const Q=b2pets(B)[U.pk-1],P=Q&&!Q.dn?Q:b2pet(B);b2grow(P,'atk',1);ev.push({w:b2pw(B,P),t:'pow',v:1})}}}
