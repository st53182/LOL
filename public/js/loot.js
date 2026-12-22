// Туманный Компас — добыча без повторов и порядок в рюкзаке.
// Находка: сначала то, чего нет ни у героя, ни у товарищей; чем выше уровень, тем чаще вещи с особым свойством (gear.js).
// Рюкзак: аптечки складываются в стопку, лишнее продаётся одной кнопкой где угодно, нужное помечается замком (h.lock).

/* ---------- что лучше ---------- */
const gscore=(h,id)=>{const it=IT[id];if(!it||!it.sl)return 0;return ST.reduce((a,s)=>a+itB(h,id,s),0)+(it.rk?it.rk*.4:0)+(it.r?.3:0)+(it.sup||it.craft?.5:0)};
// вещи, без которых не пройти местность или сцену: последнюю такую не продаём
function needIt(){if(needIt.s)return needIt.s;const s=new Set();Object.values(HAZ).forEach(z=>z.it.forEach(x=>s.add(x)));
 Object.values(EP).forEach(e=>Object.values(e.n||{}).forEach(n=>(n.opts||[]).forEach(o=>{if(o.item)s.add(o.item)})));return needIt.s=s}
const isLock=(h,id)=>(h.lock||[]).includes(id);
// лишнее: не лучше надетого на том же месте (или в рюкзаке уже есть три вещи лучше), не под замком, не реликвия и не последняя нужная в пути
function junkOf(h){const out=[],left={},best=new Set(Object.values(fitBest(h).eq));allIt(h).forEach(x=>{const b=baseIt(x);left[b]=(left[b]||0)+1});
 h.inv.map((id,k)=>({id,k})).filter(({id})=>IT[id].sl&&!IT[id].sup&&!isLock(h,id)&&!best.has(id)).sort((a,b)=>gscore(h,a.id)-gscore(h,b.id)).forEach(o=>{
  const b=baseIt(o.id),w=h.eq&&h.eq[IT[o.id].sl];const s=gscore(h,o.id),sl=IT[o.id].sl;if((!w||s>gscore(h,w))&&h.inv.filter((x,q)=>q!==o.k&&IT[x].sl===sl&&gscore(h,x)>s).length<3)return;if(needIt().has(b)&&left[b]<2)return;left[b]--;out.push(o)});return out}
function sellJunk(h){const L=junkOf(h);if(!L.length)return false;const g=L.reduce((a,o)=>a+sellPrice(o.id),0),ks=new Set(L.map(o=>o.k));
 h.inv=h.inv.filter((_,k)=>!ks.has(k));h.gold+=g;if(h.gain)h.gain.gold+=g;toast('Продано вещей: '+L.length+', +'+g+' золота');if(UI.sheet&&UI.sheet.kind==='bag')log(h.name+' продаёт лишнее: вещей — '+L.length+', +'+g+' зол.');UI.junk=0;return true}
const LOCK_MAX=60;
function lockIt(h,id){if(!IT[id])return false;h.lock=isLock(h,id)?h.lock.filter(x=>x!==id):[...(h.lock||[]),id].slice(-LOCK_MAX);return true}
A.junk=()=>{UI.junk=UI.junk?0:1};A.junkgo=()=>gearDo(sellJunk);
A.lockit=d=>gearDo(h=>lockIt(h,d.id));A.asell=()=>gearDo(h=>{h.asl=h.asl?0:1;return true});
{const base=cleanHero;cleanHero=function(h){h=base(h);if(!h)return h;h.lock=Array.isArray(h.lock)?[...new Set(h.lock)].filter(x=>typeof x==='string'&&IT[x]).slice(-LOCK_MAX):[];if(!h.lock.length)delete h.lock;if(h.asl)h.asl=1;else delete h.asl;return h}}

/* ---------- что выпадает ---------- */
const wpick=(L,w,R=Math.random)=>{const W=L.map(w),t=W.reduce((a,v)=>a+v,0);if(!(t>0))return null;let x=R()*t;for(let i=0;i<L.length;i++)if((x-=W[i])<0)return L[i];return L[L.length-1]};
const rankFor=(lvl,R=Math.random)=>{const x=R();return lvl>=10?(x<.55?3:x<.9?2:1):lvl>=5?(x<.1?3:x<.65?2:1):lvl>=3&&x<.2?2:1};
const GCOM=Object.keys(GBASE).filter(b=>!IT[b].r),GRAR=Object.keys(GBASE).filter(b=>IT[b].r);
function rollGear(h,rare){const mates=G&&G.heroes&&G.heroes.includes(h)?G.heroes.filter(x=>x!==h):[],r=rankFor(Math.max(1,(h.lvl||1)+(G?(thrNow()-2)*3:0)));
 const b=wpick(rare?GRAR:GCOM,b=>(hasBase(h,b)?1:5)*(mates.some(x=>hasBase(x,b))?1:3)*(IT[b].cls===h.arch?2:1));
 const L=Object.keys(GAFF).map(a=>b+'~'+a+(r>1?r:'')).filter(id=>!owned(h,id)&&!mates.some(x=>owned(x,id)));
 return L.length?wpick(L,id=>allIt(h).some(x=>affOf(x)===IT[id].af)?1:3):null}
function rollLoot(h,rare){const mates=G&&G.heroes&&G.heroes.includes(h)?G.heroes.filter(x=>x!==h):[];
 // припасы — изредка и только пока их мало
 if(!rare&&Math.random()<.12){const L=['potion','berries'].filter(x=>h.inv.filter(y=>y===x).length<3);if(L.length)return L[Math.floor(Math.random()*L.length)]}
 const pool=[...(rare?RARE:COMMON),...(rare?RARE2:COMMON2)].filter(x=>uniqueIt(x)&&!hasBase(h,x)),p=Math.min(rare?.35:.75,(rare?.05:.2)+.05*(h.lvl||1));
 if(pool.length&&Math.random()>=p)return wpick(pool,x=>(mates.some(m=>hasBase(m,x))?1:4)*(IT[x].cls===h.arch?2:1)*(IT[x].set&&setCnt(h)[IT[x].set]?3:1));
 return rollGear(h,rare)||(pool.length?pool[Math.floor(Math.random()*pool.length)]:null)}
{const base=addItem;addItem=function(h,id,out){if(id==='r'||id==='c')id=rollLoot(h,id==='r')||id;
  // такая же вещь, но лучше, уже есть — новая сразу уходит в продажу
  const it=IT[id];if(it&&it.sl&&!it.sup&&!owned(h,id)){const b=baseIt(id),s=gscore(h,id),w=h.eq&&h.eq[it.sl];
   const same=allIt(h).find(x=>baseIt(x)===b&&gscore(h,x)>s),weak=h.asl&&w&&s<=gscore(h,w)&&!(needIt().has(b)&&!hasBase(h,b));
   if(same||weak){const g=sellPrice(id);h.gold+=g;h.gain.gold+=g;out&&out.push({t:'«'+it.n+'» слабее, чем «'+IT[same||w].n+'», — продано за '+g+' зол.',c:'g'});return}
   base(h,id,out);
   // новая лучше прежней того же вида, лежащей в рюкзаке, — прежняя продаётся
   const j=h.inv.findIndex(x=>x!==id&&baseIt(x)===b&&!isLock(h,x)&&gscore(h,x)<s);
   if(j>=0){const o=h.inv[j],g=sellPrice(o);h.inv.splice(j,1);h.gold+=g;h.gain.gold+=g;out&&out.push({t:'Прежняя вещь «'+IT[o].n+'» продана за '+g+' зол.',c:'g'})}
   return}
  base(h,id,out)}}
// в лавках — ещё две вещи с особым свойством; зерно карты не трогаем, чтобы готовые истории ложились на те же клетки
{const base=makeGame;makeGame=function(...a){const r=base(...a);if(!G)return r;const lvl=Math.max(...G.heroes.map(h=>h.lvl||1));
 const put=(cs,z)=>(cs||[]).forEach((c,i)=>{if(!c||c.t!=='trade'||!Array.isArray(c.stock))return;const R=mulberry((G.seed^(z*7919+i*104729))>>>0);
  for(let q=0;q<2;q++){const L=q&&R()<.4?GRAR:GCOM,rk=rankFor(lvl,R),aa=Object.keys(GAFF);c.stock.push(L[Math.floor(R()*L.length)]+'~'+aa[Math.floor(R()*aa.length)]+(rk>1?rk:''))}c.stock=[...new Set(c.stock)].slice(0,8)});
 put(G.cells,1);Object.values(G.maps||{}).forEach((m,z)=>put(m.cells,z+2));return r}}

/* ---------- место на герое: что туда подойдёт ---------- */
const slotFit=(h,sl)=>h.inv.map((id,k)=>({id,k})).filter(x=>IT[x.id]&&IT[x.id].sl===sl).sort((a,b)=>fitOf(h,sl,b.id)-fitOf(h,sl,a.id)||gscore(h,b.id)-gscore(h,a.id));
const slotBadge=(h,sl)=>{const L=slotFit(h,sl),L0=L[0];if(!L0)return'';const up=fitUp(h,L0.id);return`<span class="slb ${up?'up':''}" aria-hidden="true">${up?'▲ ':''}${L.length}</span>`};
// чем станет герой, если надеть id (или снять, если пусто): разница по характеристикам, здоровью и силе вещей
function slotDiff(h,sl,id){const q={...h,eq:{...h.eq,[sl]:id||null},inv:[]},o=[],P=b2power(h),Q=b2power(q),put=(n,v,u)=>{if(v)o.push(`<span class="${v>0?'up':'lo'}">${n} ${v>0?'+':'−'}${Math.abs(v)}${u||''}</span>`)};
 for(const s of ST)put(SN[s],bonus(q,s)[0]-bonus(h,s)[0]);put('Здоровье',hpMax(q)-hpMax(h));for(const k in B2PX)put(B2PX[k].n,(Q[k]||0)-(P[k]||0),'%');return o.join(', ')}
function slotHTML(h,sl,can){const w=h.eq&&h.eq[sl],L=slotFit(h,sl),line=(id,btn,on)=>{const it=IT[id],e=b2itEl(id),cd=it.card&&CARDS[it.card],d=on?'':slotDiff(h,sl,id),p=on?0:Math.round(fitPct(h,sl,id)),y=fitWhy(h,id);
  return`<div class="slrow ${on?'on':''} ${it.r?'r':''}">${aimg('item-'+id,'iico')}<div><b>${esc(it.n)}</b><div class="small mut">${on?'надето · ':''}${bstr(it)||'без прибавок'}${e?' · '+B2EL[e][0]+(sl==='hand'?' удары: ':' защита: ')+B2EL[e][1]:''}</div>${cd?`<div class="small mut">карта «${esc(cd.n)}»: ${esc(cardFx(cd,h,null))}</div>`:''}${on?'':`<div class="small sld">${d||'<span class="mut">характеристики не изменятся</span>'}</div>${w&&p?`<div class="small sld"><span class="${p>0?'up':'lo'}">Ваша колода ${p>0?'сильнее':'слабее'} примерно на ${Math.abs(p)}%</span></div>`:''}`}${y?`<div class="small mut">Помогает: ${y}</div>`:''}</div>${btn}</div>`};
 return`<div class="slbox" id="slbox"><div class="slh"><b>${SLN[sl]}</b><button class="btn sm ghost" data-a="slotx">Свернуть</button></div>
 ${w?line(w,can?`<button class="btn sm" data-a="uneq" data-s="${sl}">Снять</button>`:'',1):'<p class="small mut">Сейчас пусто.</p>'}
 ${L.length?`<p class="small mut">Подойдёт из рюкзака: ${L.length}. Сверху то, что лучше подходит вашей колоде.</p>${L.map(({id})=>line(id,can?`<button class="btn sm pri" data-a="sleq" data-id="${id}" aria-label="Надеть: ${esc(IT[id].n)}">Надеть</button>`:'')).join('')}`:'<p class="small mut">В рюкзаке нет вещей для этого места. Они попадаются в сундуках, у торговцев и после боёв.</p>'}${can||!L.length?'':'<p class="small mut">Сейчас переодеться нельзя.</p>'}</div>`}
const slShow=()=>setTimeout(()=>{const e=document.getElementById('slbox');if(e)e.scrollIntoView({block:'nearest',behavior:'smooth'})},60);
A.slot=d=>{UI.slot=UI.slot===d.s?'':d.s;if(UI.slot)slShow()};A.slotx=()=>{UI.slot='';if(UI.sheet&&UI.sheet.kind==='cshop')UI.sheet.it=''};
A.sleq=d=>gearDo(h=>{const k=h.inv.indexOf(d.id),n=k>=0&&IT[d.id].n;if(k<0||!equip(h,k))return false;if(G&&G.heroes&&G.heroes.includes(h))log(h.name+' надевает «'+n+'».');toast('Надето: '+n);return true});

/* ---------- рюкзак ---------- */
const byUse=h=>{const n={};h.inv.forEach((id,k)=>{if(IT[id].use)(n[id]=n[id]||[]).push(k)});return n};
function bagHTML(h,o){const J=junkOf(h),js=new Set(J.map(x=>x.k)),sum=J.reduce((a,x)=>a+sellPrice(x.id),0),can=o.eq,uses=byUse(h);
 const gear=h.inv.map((id,k)=>({id,k})).filter(x=>IT[x.id].sl).sort((a,b)=>SLOTS.findIndex(s=>s[0]===IT[a.id].sl)-SLOTS.findIndex(s=>s[0]===IT[b.id].sl)||gscore(h,b.id)-gscore(h,a.id));
 const row=({id,k})=>{const up=fitUp(h,id);
  const cd=IT[id].card&&CARDS[IT[id].card],t=cd?'карта «'+esc(cd.n)+'»':'';
  return itemRow(id,k,o).replace(t||'\0',t&&t+': '+esc(cardFx(cd,h,null))).replace('</b>','</b>'+(up?' <span class="gup" title="Лучше надетого для вашей колоды">▲</span>':'')).replace('class="item ','class="item gitem '+(js.has(k)&&UI.junk?'junk ':''))
   .replace(/<\/div>$/,can?`<button class="glk ${isLock(h,id)?'on':''}" data-a="lockit" data-id="${id}" aria-pressed="${isLock(h,id)}" aria-label="${isLock(h,id)?'Снять замок':'Не продавать'}: ${esc(IT[id].n)}" title="Замок: вещь не попадёт в «лишнее»">${isLock(h,id)?'🔒':'🔓'}</button></div>`:'</div>')};
 const sellBox=can&&J.length?`<div class="jbox">${UI.junk?`<p class="small">Уйдут вещи не лучше надетых и те, вместо которых уже есть три лучше (подходящие под колоду останутся), — ниже они отмечены. Нужную оставьте замком 🔓. Последняя верёвка, сапоги и другие вещи для трудной местности не продаются.</p><div class="ctl2"><button class="btn pri" data-a="junkgo">Продать ${J.length} за ${sum} зол.</button><button class="btn ghost" data-a="junk">Отмена</button></div>`
  :`<button class="btn" data-a="junk">Продать лишнее: ${J.length} · +${sum} зол.</button>`}</div>`:'';
 return`<h3 class="h3">Рюкзак</h3>${can?`<label class="asl"><input type="checkbox" data-a="asell" ${h.asl?'checked':''}> Слабые находки сразу продавать</label>`:''}${sellBox}
 <div class="items">${Object.entries(uses).map(([id,ks])=>itemRow(id,ks[0],o).replace('class="item ','class="item gitem ').replace('</b>',ks.length>1?` ×${ks.length}</b>`:'</b>')).join('')}${gear.map(row).join('')||(Object.keys(uses).length?'':'<p class="mut">Пусто.</p>')}</div>`}

/* ---------- кнопки лабиринтов и контрактов (actions.js загружен раньше этого файла) ---------- */
Object.assign(A,DUN_A,CT_A);for(const k in DUN_A)NORENDER.add(k);['cttake','ctpay','ctfail'].forEach(k=>NORENDER.add(k));
// на телевизоре лабиринт тоже виден
{const base=curSheet;curSheet=function(){if(UI.tv&&G&&G.dun&&!G.fight&&UI.scr==='game')return{kind:'dun'};return base()}}
{const base=renderGame;renderGame=function(){base();const m=$('#mapctl');if(m&&!G.sortie)m.insertAdjacentHTML('beforeend',ctMark())}}
// продолженная на этом телефоне экспедиция без спусков получает их сразу, не дожидаясь следующего хода
if(G&&!online())try{if(dunRefresh()){commit();render()}}catch(e){console.warn('спуски:',e.message)}
