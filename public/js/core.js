// Туманный Компас — Общие помощники, герои и хранилище.
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const xy=i=>[i%W,Math.floor(i/W)],at=(x,y)=>y*W+x;
// лимита дней нет: 28 — ориентир, за сколько стоит уложиться
// длина экспедиции: сколько печатей нужно для Врат и ориентир по дням. Весь мир доступен в любой длине.
const LENS={short:{n:'Короткая',t:'15–30 минут',seals:1,days:10,d:'Для Врат хватит одной печати.'},normal:{n:'Обычная',t:'около часа',seals:2,days:20,d:'Для Врат нужны две печати.'},long:{n:'Долгая',t:'2–3 часа',seals:3,days:28,d:'Для Врат нужны все три печати.'}};
const lenOf=g=>LENS[g&&g.len]?g.len:'long';
const needS=()=>LENS[lenOf(G)].seals;
const maxDay=n=>28;
const dist=(a,b)=>{const[ax,ay]=xy(a),[bx,by]=xy(b);return Math.max(Math.abs(ax-bx),Math.abs(ay-by))};
const nbrs=i=>{const[x,y]=xy(i),r=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if((dx||dy)&&nx>=0&&nx<W&&ny>=0&&ny<H)r.push(at(nx,ny))}return r};
const shuffle=(a,R=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// здоровье: сила даёт полтора за единицу, уровень — два
const hpMax=h=>10+Math.floor(h.stats.str*1.5)+2*h.lvl+(typeof talB==='function'?talB(h,'hp'):0);
// Снаряжение: бонусы дают только надетые вещи, в сумме не больше +3 к характеристике; надетые трофеи хозяев поднимают предел до +5.
const BCAP=3;
// выносливость: тратится на усиление карт в бою, восстанавливается только отдыхом
const staMax=h=>3+(h.stats.agi+bonus(h,'agi')[0]>=3?1:0)+(h.title==='storm'?1:0)+Math.floor(((h.lvl||1)-1)/3)+(typeof talB==='function'?talB(h,'sta'):0);
const eqList=h=>SLOTS.map(([k])=>h.eq&&h.eq[k]).filter(Boolean);
// вещь «своего» призвания даёт дополнительный бонус (cb)
const itB=(h,i,s)=>{const it=IT[i];if(!it)return 0;return(it.b?.[s]||0)+(it.cls&&h&&it.cls===h.arch?it.cb?.[s]||0:0)};
const bonus=(h,s)=>{let b=0;const n=[];for(const i of eqList(h)){const v=itB(h,i,s);if(v){b+=v;n.push(IT[i].n)}}const cap=BCAP+Math.min(2,eqList(h).reduce((a,i)=>a+(IT[i]&&IT[i].lord&&IT[i].b[s]?IT[i].lord:0),0));const sb=setB(h,s);if(sb){b+=sb;n.push('комплект')}return[Math.min(b,cap),n.join(', ')]};
const itemScore=id=>Object.values(IT[id]?.b||{}).reduce((a,v)=>a+v,0);
const bstr=it=>it.b?[...Object.entries(it.b).map(([s,v])=>SN[s]+' +'+v),...(it.pw&&typeof pwStr==='function'?[pwStr(it.pw)]:[])].join(', '):it.use?'восстанавливает '+it.use+' здоровья':it.ing?'ингредиент':'';
const clsStr=it=>it&&it.cls&&it.cb?ARCH[it.cls].n+': ещё '+Object.entries(it.cb).map(([s,v])=>SN[s].toLowerCase()+' +'+v).join(', '):'';
function normHero(h){if(!h||typeof h!=='object')return h;if(!Array.isArray(h.inv))h.inv=[];h.inv=h.inv.filter(i=>IT[i]);
 const fresh=!h.eq||typeof h.eq!=='object';const e=fresh?{}:h.eq;h.eq={};
 for(const[k]of SLOTS){const id=e[k];if(id&&IT[id]&&IT[id].sl===k)h.eq[k]=id;else{h.eq[k]=null;if(id&&IT[id])h.inv.push(id)}}
 cleanSkills(h);
 if(fresh){const pack=h.inv.slice().sort((a,b)=>itemScore(b)-itemScore(a));h.inv=[];for(const id of pack){const sl=IT[id].sl;if(sl&&!h.eq[sl])h.eq[sl]=id;else h.inv.push(id)}}
 return h}
// Навыки и инициатива
const skillOf=(h,k)=>((h.sk&&h.sk[k])||0)+(typeof talB==='function'?talB(h,k):0)+(k==='lore'?Math.min(2,h.scars||0):0)+(typeof compSk==='function'&&G&&G.heroes&&G.heroes.includes(h)?compSk(k):0);
const iniMax=h=>Math.min(6,3+Math.floor(((h.lvl||1)-1)/2)+(typeof talB==='function'?talB(h,'ini'):0));
const skNeed=lv=>3*(lv+1);
function practice(h,k,out){if(!k||!SKN[k])return;h.skx=h.skx||{};h.sk=h.sk||{};if(skillOf(h,k)>=SK_MAX)return;h.skx[k]=(h.skx[k]||0)+1;
 if(h.skx[k]>=skNeed(skillOf(h,k))){h.skx[k]=0;h.sk[k]=skillOf(h,k)+1;out&&out.push({t:'Навык «'+SKN[k]+'» вырос до '+h.sk[k],c:'s'})}}
function cleanSkills(h){const s=h.sk&&typeof h.sk==='object'?h.sk:null,x=h.skx&&typeof h.skx==='object'?h.skx:{};
 h.sk={};h.skx={};for(const[k]of SKILLS){const v=s?Math.round(+s[k]||0):((ARCH_SK[h.arch]||{})[k]||0);if(v>0)h.sk[k]=Math.max(0,Math.min(SK_MAX,v));const e=Math.round(+x[k]||0);if(e>0)h.skx[k]=Math.min(99,e)}
 h.spts=s?Math.max(0,Math.min(99,Math.round(+h.spts||0))):Math.max(0,(h.lvl||1)-1)}
function cleanLook(l){if(!l||typeof l!=='object')return null;const o={};
 for(const k of ['sex','age','skin','hair','hc']){const v=String(l[k]);o[k]=LOOK[k].some(x=>x[0]===v)?v:LOOK[k][0][0]}
 o.ex=Array.isArray(l.ex)?[...new Set(l.ex)].filter(x=>LOOK.ex.some(y=>y[0]===x)).slice(0,3):[];return o}
const randomLook=()=>{const r=a=>a[Math.floor(Math.random()*a.length)][0];return{sex:r(LOOK.sex),age:r(LOOK.age),skin:r(LOOK.skin),hair:r(LOOK.hair),hc:r(LOOK.hc),ex:[]}};
function equip(h,k){const id=h.inv[k],sl=IT[id]&&IT[id].sl;if(!sl)return null;h.inv.splice(k,1);const old=h.eq[sl];h.eq[sl]=id;if(old)h.inv.push(old);return id}
function unequip(h,sl){const id=h.eq&&h.eq[sl];if(!id)return null;h.eq[sl]=null;h.inv.push(id);return id}
const chance=(h,s,dc,sk,spend)=>Math.max(0,Math.min(6,7-(dc-h.stats[s]-bonus(h,s)[0]-skillOf(h,sk)-2*(spend||0)+(typeof anx==='function'?anx(h):0))))/6;
const iniDots=h=>`<span class="ini" aria-label="Инициатива ${h.ini||0} из ${iniMax(h)}">${Array.from({length:iniMax(h)},(_,k)=>`<i class="${k<(h.ini||0)?'on':''}"></i>`).join('')}</span>`;

const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let roster=LS.get(KR,null);
function mkHero(name,arch,ci,free){const s={...ARCH[arch].s};if(free)s[free]++;return{id:'h'+rid(),name,arch,color:COLORS[ci],stats:s,lvl:1,xp:0,pts:0,gold:3,inv:[],eq:null,runs:0,wins:0}}
// Без аккаунта доступны только базовые герои, и их прогресс не сохраняется (после перезагрузки — снова новые).
// Свои герои, созданные раньше на этом устройстве, откладываются и переходят в аккаунт при входе.
function baseHeroes(){const ids=LS.get('tk.baseids',null)||['h'+rid(),'h'+rid()];LS.set('tk.baseids',ids);
 const a=mkHero('Мира','ranger',1,'mind'),b=mkHero('Хьюго','blade',0,'str');a.id=ids[0];b.id=ids[1];a.inv=['rope','potion','goggles'];b.inv=['gauntlet','jacket'];a.sample=b.sample=1;return[a,b]}
{const au=LS.get('tk.auth',null);if(!(au&&au.token)){const own=(roster||[]).filter(h=>!h.sample);
 if(own.length){const p=LS.get('tk.pending',[]);LS.set('tk.pending',[...p.filter(x=>!own.some(o=>o.id===x.id)),...own])}roster=null}}
if(!roster||!roster.length)roster=baseHeroes();
roster.forEach(normHero);
const saveR=()=>{LS.set(KR,roster);if(typeof acctPush==='function')acctPush()};
saveR();
const fixG=g=>{if(g)g.maxDay=LENS[lenOf(g)].days;return g};

