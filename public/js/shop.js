// Туманный Компас — лавка карт в главном меню: простые карты за золото героя.
// На прилавке только обычные находки ценой 1–2 заряда: без супер-карт, оглушения, карт на один бой и лишнего заряда — их добывают в боях, лабиринтах и дуэлях.
// Одинаковых карт у героя может быть две, как и в наградах после боя.
const SHOP={max:2,price:{1:6,2:9},pet:3};
const shopCards=()=>SHOP.list||(SHOP.list=RWD.filter(id=>{const c=b2card(id);return c&&c.c<=2&&!c.x&&!c.stun&&!c.en&&!(c.aoe&&c.dmg>5)}).sort((a,b)=>b2card(a).c-b2card(b).c||CARDS[a].n.localeCompare(CARDS[b].n,'ru')));
const shopPrice=id=>SHOP.price[Math.max(1,b2card(id).c)]+(CARDS[id].pet?SHOP.pet:0);
// раздел прилавка: удары, защита (щит и лечение), хитрости, вызов
const shopKind=id=>{const c=b2card(id);return c.pet?'pet':c.dmg?'atk':c.sh||c.heal||c.regen&&!c.pow?'def':'skl'};
const SHOP_T=[['all','Все'],['atk','Удары'],['def','Защита'],['skl','Хитрости'],['pet','Вызов']];
const shopHero=()=>{const S=UI.sheet||{},free=roster.filter(h=>!h.watch);return free.find(h=>h.id===S.hid)||free.find(h=>h.id===UI.myHero&&!heroBusy(h))||free.find(h=>!heroBusy(h))||free[0]};
const shopOwn=(h,id)=>dkOf(h).a.filter(x=>x===id).length+(ARCH_CARDS[h.arch]||[]).filter(x=>x===id).length;
function cshopHTML(S){const h=shopHero(),t=SHOP_T.some(x=>x[0]===S.f)?S.f:'all';if(!h)return'<h2>Лавка карт</h2><p class="mut">Сначала создайте героя.</p><button class="btn" data-a="close" style="width:100%">Закрыть</button>';
 const busy=heroBusy(h),full=dkOf(h).a.length>=DK_MAXA,L=shopCards().filter(id=>t==='all'||shopKind(id)===t);
 return`<div class="tag">Фактория у стены</div><h2>Лавка карт</h2><p class="small mut">Простые карты за золото героя. Редкие и сильные здесь не продают: их добывают в боях, лабиринтах и дуэлях.</p>
 <div class="pick shoph">${roster.filter(x=>!x.watch).map(x=>`<button class="pk ${x===h?'on':''}" data-a="cshoph" data-id="${esc(x.id)}" aria-pressed="${x===h}"><b>${esc(x.name)}</b><span>${x.gold} золота${heroBusy(x)?' · в экспедиции':''}</span></button>`).join('')}</div>
 ${busy?`<p class="small dkwarn">${esc(h.name)} сейчас в экспедиции. Купить карты можно, когда герой вернётся.</p>`:full?`<p class="small dkwarn">У героя уже ${DK_MAXA} найденных карт, больше не унести.</p>`:dkFull(h)?'<p class="small mut">Колода полна: купленная карта ляжет в запас, переложить её можно в колоде героя.</p>':''}
 ${typeof acctOn==='function'&&!acctOn()?'<p class="small mut">Без аккаунта покупки пропадут, когда закроете игру.</p>':''}
 <div class="b2sw shopf" role="group" aria-label="Раздел">${SHOP_T.map(([k,n])=>`<button class="${k===t?'on':''}" data-a="cshopf" data-v="${k}" aria-pressed="${k===t}">${n}</button>`).join('')}</div>
 <div class="dkgrid shopg">${L.map(id=>{const n=shopOwn(h,id),p=shopPrice(id),ok=!busy&&!full&&n<SHOP.max&&h.gold>=p;return dkCardHTML(h,id,1,`${n?`<span class="small mut">у героя: ${n}</span>`:''}<button class="btn sm ${ok?'pri':''}" data-a="cshopb" data-id="${id}" ${ok?'':'disabled'} aria-label="Купить «${esc(CARDS[id].n)}» за ${p} золота">${n>=SHOP.max?'Больше не надо':p+' золота'}</button>`)}).join('')}</div>
 <div class="ctl2" style="margin-top:12px"><button class="btn" data-a="deck" data-id="${esc(h.id)}">Колода героя</button><button class="btn pri" data-a="close">Закрыть</button></div>`}
{const base=sheetHTML;sheetHTML=function(S){return S&&S.kind==='cshop'?cshopHTML(S):base(S)}}
Object.assign(A,{
 cshop(d){UI.sheet={kind:'cshop',hid:d.id||null,f:'all'}},
 cshoph(d){if(UI.sheet&&UI.sheet.kind==='cshop')UI.sheet.hid=d.id},
 cshopf(d){if(UI.sheet&&UI.sheet.kind==='cshop')UI.sheet.f=d.v},
 cshopb(d){const h=shopHero(),id=d.id;if(!h||!UI.sheet||UI.sheet.kind!=='cshop'||!shopCards().includes(id)||heroBusy(h))return;const p=shopPrice(id),k=dkOf(h);if(h.gold<p||k.a.length>=DK_MAXA||shopOwn(h,id)>=SHOP.max)return;
  const full=dkFull(h);UI.sheet.hid=h.id;h.gold-=p;k.a.push(id);if(full)k.r.push(id);saveR();syncPick(h);try{sfx('card',0,.5)}catch(e){}toast('«'+CARDS[id].n+'» — '+(full?'в запасе: колода полна':'в колоде'))}});
