// Туманный Компас — колода, которая растёт.
// После победы каждый герой, бывший в бою, выбирает 1 карту из 3 в свою колоду (или отказывается).
// На привале (и между экспедициями) колоду можно пересобрать: бесплатно переложить карты между колодой и запасом
// (в колоде от DK_MIN до DK_MAX карт) и улучшить карту за золото. Колода живёт в h.dk и переходит из экспедиции в экспедицию.
// найденных карт и запаса у героя сколько угодно: в бой всё равно идёт не больше DK_MAX
const DK_UP=4,DK_MAXA=Infinity,DK_MIN=8;
const dkOf=h=>{h.dk=h.dk&&typeof h.dk==='object'?h.dk:{};for(const k of ['a','r','u'])if(!Array.isArray(h.dk[k]))h.dk[k]=[];return dkFix(h.dk,h.arch)};
// пул наград: находки и карты всех призваний (своё призвание чуть реже)
function dkPool(h){const pets=deckOf(h).some(id=>CARDS[id].pet),own=new Set(ARCH_CARDS[h.arch]||[]),cnt={};deckOf(h).forEach(id=>cnt[id]=(cnt[id]||0)+1);
 const all=[...RWD,...RWD,...Object.values(ARCH_CARDS).flat()].filter(id=>CARDS[id]&&!CARDS[id].it&&(pets||!CARDS[id].pb)&&(cnt[id]||0)<2&&!(own.has(id)&&Math.random()<.5));return[...new Set(shuffle(all))].slice(0,3)}
// легендарная карта: шанс за победу — над боссом поручения, над хозяином лабиринта (по угрозе) и над обычным врагом на большой глубине
const LEG_CH=f=>{const F=foeOf(f),th=thrK(f.k),dep=G&&G.dun?G.dun.d:0;return F.qb?.2:th>=4?.25:th>=3?.12:dep>=7?.04:0};
const legOf=h=>{const own=new Set(dkOf(h).a.map(x=>CARDS[x]&&CARDS[x].base||x));return LEG.filter(id=>!own.has(id))};
function dkOffer(f){if(!G||G.spar)return;G.dko=G.dko&&typeof G.dko==='object'?G.dko:{};const ch=LEG_CH(f);
 (f.pi||[-1]).forEach((_,p)=>{const h=fhOf(f,p);if(!h||(dkOf(h).a.length>=DK_MAXA))return;const o=dkPool(h),L=legOf(h);if(ch&&L.length&&Math.random()<ch)o[0]=L[Math.floor(Math.random()*L.length)];if(o.length)G.dko[h.id]=o})}
const dkMine=h=>!online()||h.pid===NET.pid;
// выбрать карту (или null — отказаться); товарищ по сети отправляет выбор ходящему
function dkPick(hid,card){const h=G&&G.heroes.find(x=>x.id===hid),o=G&&G.dko&&G.dko[hid];if(!h||!o)return;if(card&&!o.includes(card))return;
 if(online()&&!myTurn()){if(h.pid!==NET.pid)return;wsSend({t:'dk',card:card||'skip'});UI.dkSent=(UI.dkSent||{});UI.dkSent[hid]=1;toast(card?'Карта уходит в колоду':'Без новой карты');render();return}
 dkDo(h,card)}
function dkDo(h,card){const o=G.dko&&G.dko[h.id];if(!o)return;if(card&&o.includes(card)){const full=dkFull(h),dk=dkOf(h);dk.a.push(card);if(full)dk.r.push(card);
 log(h.name+(full?' кладёт в запас карту «':' берёт в колоду карту «')+CARDS[card].n+'».')}delete G.dko[h.id];commit();render()}
// колода полна: новая карта уже не войдёт в бой и ляжет в запас
function dkFull(h){const{core,ex}=deckParts(h);return core.length+ex.length>=DK_MAX}
function dkApply(pid,card){const h=G.heroes.find(x=>x.pid===pid);if(!h||!G.dko||!G.dko[h.id])return;dkDo(h,card==='skip'?null:card)}
function dkOfferHTML(h){const o=G&&G.dko&&G.dko[h.id];if(!o)return'';const mine=dkMine(h),sent=UI.dkSent&&UI.dkSent[h.id];
 const lg=o.some(id=>CARDS[id]&&CARDS[id].leg);
 return`<div class="dko">${lg?'<p class="dkleg">✦ Легендарная карта! Такие не продаются и выпадают редко ✦</p>':''}<b>${esc(h.name)}: новая карта в колоду</b><span class="small mut"> — выберите одну из трёх${dkFull(h)?'; колода полна, карта ляжет в запас':''}</span>
  <div class="dkrow">${o.map(id=>`<div class="dkc">${cardHTML(id,0,h,null,false)}<div class="dkb">${dkWhy(h,id)}</div>${mine&&!sent?`<button class="btn sm pri" data-a="dkpick" data-h="${h.id}" data-c="${id}">Взять</button>`:''}</div>`).join('')}</div>
  ${mine&&!sent?`<button class="btn ghost sm" data-a="dkpick" data-h="${h.id}" data-c="">Не брать</button>`:sent?'<p class="small mut">Выбор отправлен.</p>':`<p class="small mut">Выбирает ${esc(h.name)} на своём телефоне.</p>`}</div>`}
// незакрытые награды после боя — отдельным окном (у каждого своё)
{const base=curSheet;curSheet=function(){const s=base();if(s)return s;if(UI.scr!=='game'||!G||G.fight||!G.dko)return null;
 const h=G.heroes.find(x=>G.dko[x.id]&&dkMine(x)&&!(UI.dkSent&&UI.dkSent[x.id]));return h?{kind:'dkoffer',id:h.id}:null}}

/* ---------- пересборка колоды ---------- */
// В экспедиции — на привале (лагерь или метеостанция) в свой ход, между экспедициями — в карточке героя.
function deckEdit(h){if(!h)return false;if(UI.scr==='game'&&G){const c=G.cells[h.pos];return G.heroes.includes(h)&&myTurn()&&!G.enc&&!G.fight&&!!c&&['camp','start'].includes(c.t)}
 return roster.includes(h)&&!(typeof heroBusy==='function'&&heroBusy(h))}
const dkBase=h=>dkCore(h);
const dkCnt=a=>{const n={};a.forEach(x=>n[x]=(n[x]||0)+1);return n};
// все карты героя: основа, призвание и найденные
const dkColl=h=>[...dkBase(h),...dkOf(h).a.filter(id=>CARDS[id])];
// запас: отложенные карты, которые у героя действительно есть
function dkRes(h){const have=dkCnt(dkColl(h)),n={};return dkOf(h).r.filter(id=>{n[id]=(n[id]||0)+1;return n[id]<=(have[id]||0)})}
function dkCardHTML(h,x,n,btns){return`<div class="dkc">${cardHTML(x,0,h,null,false).replace('<b>',n>1?`<span class="cn">×${n}</span><b>`:'<b>')}<div class="dkb">${btns}</div></div>`}
function deckHTML(id){const h=dkHero(id);if(!h)return'';const can=deckEdit(h),d=deckOf(h),cnt=dkCnt(d),{core,ex}=deckParts(h);
 const own=dkCnt(dkColl(h)),res=dkRes(h),rc=dkCnt(res),cut=Math.max(0,core.length+ex.length-DK_MAX),fixed=new Set(ex);
 const inDeck=Object.keys(cnt).map(x=>{const c=CARDS[x],base=c.base||x,item=fixed.has(x)&&!own[base],canOut=can&&!item&&!!own[base]&&d.length>DK_MIN,canUp=can&&!item&&!c.up&&!!CARDS[x+'_up']&&h.gold>=DK_UP;
  return dkCardHTML(h,x,cnt[x],`${item?'<span class="small mut">карта вещи или посвящения</span>':''}${c.up?'<span class="small" style="color:var(--gold)">улучшена</span>':''}${canOut?`<button class="btn sm ghost" data-a="dkout" data-h="${h.id}" data-c="${base}">В запас</button>`:''}${canUp?`<button class="btn sm" data-a="dkup" data-h="${h.id}" data-c="${x}">Улучшить · ${DK_UP}</button>`:''}`)}).join('');
 const inRes=Object.keys(rc).map(x=>dkCardHTML(h,x,rc[x],can&&d.length<DK_MAX&&!cut?`<button class="btn sm pri" data-a="dkin" data-h="${h.id}" data-c="${x}">В колоду</button>`:'')).join('');
 return`<div class="tag">Колода · ${esc(h.name)}</div><h2>Собрать колоду</h2>
 <p class="small mut">В бой идёт колода: не больше ${DK_MAX} карт и не меньше ${DK_MIN}. Остальные карты героя лежат в запасе — перекладывайте их туда и обратно бесплатно. Тонкая колода чаще сдаёт сильные карты, толстая дольше держит бой. Карты артефактов, комплектов, спутников и посвящения входят в колоду сами, пока вы их носите. Улучшить карту — ${DK_UP} золота (у героя ${h.gold}), улучшенная бьёт и защищает почти на треть сильнее.${can?'':' <b>Менять колоду можно между экспедициями — в карточке героя, а в экспедиции — на привале (в лагере или на метеостанции) в свой ход.</b>'}</p>
 <div class="dkhead"><b>В колоде · ${d.length} из ${DK_MAX}</b><span class="dkmeter${d.length>=DK_MAX?' full':''}"><i style="width:${Math.min(100,d.length/DK_MAX*100)}%"></i></span></div>
 ${cut?`<p class="small dkwarn">Карт больше ${DK_MAX}: в бой не попадут ${cut} из найденных. Отложите лишние в запас.</p>`:''}
 <div class="dkgrid">${inDeck}</div>
 <div class="dkhead"><b>В запасе · ${res.length}</b></div>
 ${res.length?`<div class="dkgrid">${inRes}</div>`:'<p class="small mut">Запас пуст. Новые карты герой получает после побед — одну из трёх на выбор; когда колода полна, новая карта ложится в запас.</p>'}
 <button class="btn" data-a="close" style="width:100%;margin-top:10px">Готово</button>`}
// если карт больше DK_MAX (вещи добавили свои), лишние найденные сами уходят в запас
function dkFit(h){if(!h||!deckEdit(h))return;const dk=dkOf(h);let{core,ex}=deckParts(h),n=0;
 while(core.length+ex.length>DK_MAX&&core.length>DK_MIN){const x=core[core.length-1];dk.r.push(CARDS[x].base||x);core=deckParts(h).core;n++}if(n)dkSave(h)}
function dkSave(h){if(UI.scr==='game'&&G){commit()}else{saveR();if(typeof syncPick==='function')syncPick(h)}render()}
function dkHero(hid){return(G&&UI.scr==='game'?G.heroes:roster).find(x=>x.id===hid)}
// отложить карту в запас (бесплатно); в колоде остаётся не меньше DK_MIN карт
function dkOut(hid,id){const h=dkHero(hid);if(!deckEdit(h)||!CARDS[id])return;const base=CARDS[id].base||id,own=dkCnt(dkColl(h))[base]||0,out=dkRes(h).filter(x=>x===base).length;
 if(out>=own||deckOf(h).length<=DK_MIN)return;dkOf(h).r.push(base);toast('«'+CARDS[base].n+'» — в запас');dkSave(h)}
// вернуть карту из запаса в колоду, пока в колоде меньше DK_MAX карт
function dkIn(hid,id){const h=dkHero(hid);if(!deckEdit(h))return;const dk=dkOf(h),{core,ex}=deckParts(h),j=dk.r.indexOf(id);
 if(j<0||!dkRes(h).includes(id)||core.length+ex.length>=DK_MAX)return;dk.r.splice(j,1);toast('«'+CARDS[id].n+'» — в колоде');dkSave(h)}
function dkUpgrade(hid,id){const h=dkHero(hid);if(!deckEdit(h)||!CARDS[id+'_up']||h.gold<DK_UP)return;
 dkOf(h).u.push(id);h.gold-=DK_UP;toast('Карта «'+CARDS[id].n+'» улучшена');dkSave(h)}
