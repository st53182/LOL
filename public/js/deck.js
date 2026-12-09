// Туманный Компас — колода, которая растёт.
// После победы каждый герой, бывший в бою, выбирает 1 карту из 3 в свою колоду (или отказывается).
// На привале (и между экспедициями) колоду можно пересобрать: убрать карту из основы или улучшить карту за золото.
// Колода живёт в h.dk и переходит из экспедиции в экспедицию вместе с героем.
const DK_RM=2,DK_UP=4,DK_MAXA=10,DK_MAXR=4,DK_MIN=8;
const dkOf=h=>{h.dk=h.dk&&typeof h.dk==='object'?h.dk:{};for(const k of ['a','r','u'])if(!Array.isArray(h.dk[k]))h.dk[k]=[];return h.dk};
// пул наград: находки и карты всех призваний (своё призвание чуть реже)
function dkPool(h){const own=new Set(ARCH_CARDS[h.arch]||[]),cnt={};deckOf(h).forEach(id=>cnt[id]=(cnt[id]||0)+1);
 const all=[...RWD,...RWD,...Object.values(ARCH_CARDS).flat()].filter(id=>CARDS[id]&&!CARDS[id].it&&(cnt[id]||0)<2&&!(own.has(id)&&Math.random()<.5));return[...new Set(shuffle(all))].slice(0,3)}
function dkOffer(f){if(!G)return;G.dko=G.dko&&typeof G.dko==='object'?G.dko:{};
 (f.pi||[-1]).forEach((_,p)=>{const h=fhOf(f,p);if(!h||(dkOf(h).a.length>=DK_MAXA))return;const o=dkPool(h);if(o.length)G.dko[h.id]=o})}
const dkMine=h=>!online()||h.pid===NET.pid;
// выбрать карту (или null — отказаться); товарищ по сети отправляет выбор ходящему
function dkPick(hid,card){const h=G&&G.heroes.find(x=>x.id===hid),o=G&&G.dko&&G.dko[hid];if(!h||!o)return;if(card&&!o.includes(card))return;
 if(online()&&!myTurn()){if(h.pid!==NET.pid)return;wsSend({t:'dk',card:card||'skip'});UI.dkSent=(UI.dkSent||{});UI.dkSent[hid]=1;toast(card?'Карта уходит в колоду':'Без новой карты');render();return}
 dkDo(h,card)}
function dkDo(h,card){const o=G.dko&&G.dko[h.id];if(!o)return;if(card&&o.includes(card)){dkOf(h).a.push(card);log(h.name+' берёт в колоду карту «'+CARDS[card].n+'».')}delete G.dko[h.id];commit();render()}
function dkApply(pid,card){const h=G.heroes.find(x=>x.pid===pid);if(!h||!G.dko||!G.dko[h.id])return;dkDo(h,card==='skip'?null:card)}
function dkOfferHTML(h){const o=G&&G.dko&&G.dko[h.id];if(!o)return'';const mine=dkMine(h),sent=UI.dkSent&&UI.dkSent[h.id];
 return`<div class="dko"><b>${esc(h.name)}: новая карта в колоду</b><span class="small mut"> — выберите одну из трёх</span>
  <div class="dkrow">${o.map(id=>`<div class="dkc">${cardHTML(id,0,h,null,false)}${mine&&!sent?`<button class="btn sm pri" data-a="dkpick" data-h="${h.id}" data-c="${id}">Взять</button>`:''}</div>`).join('')}</div>
  ${mine&&!sent?`<button class="btn ghost sm" data-a="dkpick" data-h="${h.id}" data-c="">Не брать</button>`:sent?'<p class="small mut">Выбор отправлен.</p>':`<p class="small mut">Выбирает ${esc(h.name)} на своём телефоне.</p>`}</div>`}
// незакрытые награды после боя — отдельным окном (у каждого своё)
{const base=curSheet;curSheet=function(){const s=base();if(s)return s;if(UI.scr!=='game'||!G||G.fight||!G.dko)return null;
 const h=G.heroes.find(x=>G.dko[x.id]&&dkMine(x)&&!(UI.dkSent&&UI.dkSent[x.id]));return h?{kind:'dkoffer',id:h.id}:null}}

/* ---------- пересборка колоды ---------- */
// В экспедиции — на привале (лагерь или метеостанция) в свой ход, между экспедициями — в карточке героя.
function deckEdit(h){if(!h)return false;if(UI.scr==='game'&&G){const c=G.cells[h.pos];return G.heroes.includes(h)&&myTurn()&&!G.enc&&!G.fight&&!!c&&['camp','start'].includes(c.t)}
 return roster.includes(h)&&!(typeof heroBusy==='function'&&heroBusy(h))}
const dkBase=h=>['strike','strike','guard','guard','feint',...(ARCH_CARDS[h.arch]||[])];
function deckHTML(id){const h=(G&&UI.scr==='game'?G.heroes:roster).find(x=>x.id===id);if(!h)return'';const can=deckEdit(h),dk=dkOf(h),d=deckOf(h),cnt={};d.forEach(x=>cnt[x]=(cnt[x]||0)+1);
 const own=new Set([...dkBase(h),...dk.a]);const ids=Object.keys(cnt);
 return`<div class="tag">Колода · ${esc(h.name)}</div><h2>Пересобрать колоду</h2>
 <p class="small mut">В колоде ${d.length} карт. Тонкая колода чаще сдаёт сильные карты; улучшенная карта бьёт и защищает примерно на 40% сильнее. Убрать — ${DK_RM} золота (не больше ${DK_MAXR} карт и не меньше ${DK_MIN} в колоде), улучшить — ${DK_UP} золота. У героя ${h.gold} золота.${can?'':' <b>Менять колоду можно на привале — в лагере или на метеостанции — в свой ход.</b>'}</p>
 <div class="dkgrid">${ids.map(x=>{const c=CARDS[x],base=c.base||x,item=!!c.it,canRm=can&&!item&&own.has(base)&&!c.up&&dk.r.length<DK_MAXR&&d.length>DK_MIN&&h.gold>=DK_RM,canUp=can&&!item&&!c.up&&CARDS[x+'_up']&&h.gold>=DK_UP;
  return`<div class="dkc">${cardHTML(x,0,h,null,false).replace('<b>',cnt[x]>1?`<span class="cn">×${cnt[x]}</span><b>`:'<b>')}
   <div class="dkb">${item?'<span class="small mut">карта вещи</span>':''}${c.up?'<span class="small" style="color:var(--gold)">улучшена</span>':''}${canUp?`<button class="btn sm" data-a="dkup" data-h="${h.id}" data-c="${x}">Улучшить · ${DK_UP}</button>`:''}${canRm?`<button class="btn sm ghost" data-a="dkrm" data-h="${h.id}" data-c="${x}">Убрать · ${DK_RM}</button>`:''}</div></div>`}).join('')}</div>
 <button class="btn" data-a="close" style="width:100%;margin-top:10px">Готово</button>`}
function dkSave(h){if(UI.scr==='game'&&G){commit()}else{saveR();if(typeof syncPick==='function')syncPick(h)}render()}
function dkRemove(hid,id){const h=(G&&UI.scr==='game'?G.heroes:roster).find(x=>x.id===hid);if(!deckEdit(h))return;const dk=dkOf(h),d=deckOf(h);
 if(h.gold<DK_RM||dk.r.length>=DK_MAXR||d.length<=DK_MIN)return;
 // сначала убираем найденную карту, если это она, иначе — из основы
 const j=dk.a.indexOf(id);if(j>=0)dk.a.splice(j,1);else if(dkBase(h).includes(id))dk.r.push(id);else return;
 const u=dk.u.indexOf(id);if(u>=0&&!deckOf(h).includes(id))dk.u.splice(u,1);
 h.gold-=DK_RM;toast('Карта «'+CARDS[id].n+'» убрана из колоды');dkSave(h)}
function dkUpgrade(hid,id){const h=(G&&UI.scr==='game'?G.heroes:roster).find(x=>x.id===hid);if(!deckEdit(h)||!CARDS[id+'_up']||h.gold<DK_UP)return;
 dkOf(h).u.push(id);h.gold-=DK_UP;toast('Карта «'+CARDS[id].n+'» улучшена');dkSave(h)}
