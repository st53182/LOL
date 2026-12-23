// Туманный Компас — лавка карт в главном меню: простые карты за золото героя.
// На прилавке только обычные находки ценой 1–2 заряда, а приспешники и карты для них — до 3: без супер-карт (метка rare), оглушения, карт на один бой и лишнего заряда — их добывают в боях, лабиринтах и дуэлях.
// Одинаковых карт у героя может быть две, как и в наградах после боя.
const SHOP={max:2,price:{0:6,1:6,2:9,3:13},pet:3,gifts:[100,300]};
const shopCards=()=>SHOP.list||(SHOP.list=RWD.filter(id=>{const c=b2card(id);return c&&c.c<=(c.pet||c.pb||c.chn?3:2)&&!CARDS[id].leg&&!CARDS[id].rare&&!c.x&&!c.stun&&!(c.en&&!c.chn)&&!(c.aoe&&c.dmg>5&&!c.chn&&!c.dsh&&!c.kdm)}).sort((a,b)=>b2card(a).c-b2card(b).c||CARDS[a].n.localeCompare(CARDS[b].n,'ru')));
const shopPrice=id=>SHOP.price[b2card(id).c]+(CARDS[id].pet?SHOP.pet:0);
// раздел прилавка: удары, защита (щит и лечение), хитрости, снятие плохих состояний, вызов приспешников, карты для них и против чужих, поле, секреты, подготовка, связки, необычные
const shopKind=id=>{const c=b2card(id);return c.fld||c.fon||c.fex||c.fbx?'fld':c.sec?'sec':c.chn?'chn':id[0]==='t'&&id[1]==='_'&&!c.rsp?'ctr':c.rsp?'rsp':c.spl&&!c.wal&&!c.wbr&&!c.ls?'elm':id[0]==='y'?'syn':id[0]==='w'?'odd':c.pet?'call':c.pb||c.pat?'pet':c.wal||c.wfx||c.wbr||c.wbk||c.wby||c.wbm||c.won||c.wtk?'wall':c.ls?'leech':c.vsp||c.pst||c.unb?'vs':c.cl||c.wrd?'cln':c.dmg?'atk':c.sh||c.heal||c.regen&&!c.pow?'def':'skl'};
const SHOP_T=[['all','Все'],['atk','Удары'],['def','Защита'],['skl','Хитрости'],['cln','Снять вред'],['call','Вызов'],['pet','Усилить зверя'],['vs','Против зверя'],['wall','Стены'],['leech','Вытягивание'],['fld','Поле'],['sec','Секреты'],['chn','Подготовка'],['syn','Связки'],['elm','Заклинания'],['rsp','Ответы'],['ctr','Отпор'],['odd','Необычные']];
const shopHero=()=>{const S=UI.sheet||{},free=roster.filter(h=>!h.watch);return free.find(h=>h.id===S.hid)||free.find(h=>h.id===UI.myHero&&!heroBusy(h))||free.find(h=>!heroBusy(h))||free[0]};
const shopOwn=(h,id)=>dkOf(h).a.filter(x=>x===id).length+(ARCH_CARDS[h.arch]||[]).filter(x=>x===id).length;
// подарки: старые (SHOP.gifts) отмечены в профиле (gift — сколько уже забрал), новые раздаёт и считает сервер (GIFTS в accounts.js)
const shopGift0=()=>acctOn()&&AUTH.gift?SHOP.gifts.slice(PROF.gift||0).reduce((a,v)=>a+v,0):0,shopGiftS=()=>acctOn()?(AUTH.gifts||[]).reduce((a,v)=>a+v,0):0,shopGift=()=>shopGift0()+shopGiftS();
// что на герое и какие карты ему подойдут
function shopGear(h,S){const g=b2gear(h),r=b2resT(g.res),pick=IT[h.eq&&h.eq[S.it]]?S.it:'',it=pick&&IT[h.eq[pick]],e=it&&b2itEl(h.eq[pick]),W={str:'удары',agi:'щит',mind:'раны, молнии и поле',cha:'лечение и приспешники'},top=ST.filter(s=>W[s]).sort((a,b)=>eff(h,b)-eff(h,a))[0];
 return`<h3 class="h3">Надето</h3><div class="shgear">${SLOTS.map(([k,nm])=>{const id=h.eq&&h.eq[k],x=id&&IT[id];return`<button class="shit ${x?'on':''} ${x&&x.r?'r':''} ${k===S.it?'sel':''}" ${x?`data-a="cshopi" data-v="${k}" aria-pressed="${k===pick}"`:`data-a="cshopi" data-v="${k}" aria-pressed="${k===S.it}"`} aria-label="${nm}: ${x?esc(x.n):'пусто'}">${x?aimg('item-'+id,'sico'):'<span class="sico ph"></span>'}<span>${x?esc(x.n):nm}</span>${slotBadge(h,k)}</button>`}).join('')}</div>${SLN[S.it]?slotHTML(h,S.it,!heroBusy(h)):''}
 ${it?`<p class="small shinf"><b>${esc(it.n)}</b>: ${bstr(it)||'без прибавок'}${e?`. ${it.sl==='hand'?'Ваши стальные удары бьют стихией «'+B2EL[e][1]+'»':'Защищает от '+B2EL[e][2]+' на '+Math.round(b2itRes(h.eq[pick])*100)+'%'} ${B2EL[e][0]}`:''}${it.r&&it.card&&CARDS[it.card]?`. Даёт карту «${esc(CARDS[it.card].n)}»`:''}.</p>`:''}
 <p class="small mut">${ST.map(s=>SN[s]+' '+eff(h,s)).join(' · ')}. Лучше всего ложатся ${W[top]}.${g.wel?' Удары: '+B2EL[g.wel][0]+' '+B2EL[g.wel][1]+'.':''}${r?' Защита: '+r+'.':''}${pwStr(b2power(h))?' <b>Сила вещей:</b> '+pwStr(b2power(h))+'.':''}</p>`}
function cshopHTML(S){const h=shopHero(),t=SHOP_T.some(x=>x[0]===S.f)?S.f:'all';if(!h)return'<h2>Лавка карт</h2><p class="mut">Сначала создайте героя.</p><button class="btn" data-a="close" style="width:100%">Закрыть</button>';
 const pets=b2deck(h).some(x=>CARDS[x].pet),busy=heroBusy(h),full=dkOf(h).a.length>=DK_MAXA,L=shopCards().filter(id=>t==='all'||shopKind(id)===t);
 return`<div class="tag">Фактория у стены</div><h2>Лавка карт</h2><p class="small mut">Простые карты за золото героя. Редкие и сильные здесь не продают: их добывают в боях, лабиринтах и дуэлях.</p>
 <div class="pick shoph">${roster.filter(x=>!x.watch).map(x=>`<button class="pk ${x===h?'on':''}" data-a="cshoph" data-id="${esc(x.id)}" aria-pressed="${x===h}"><b>${esc(x.name)}</b><span>${x.gold} золота${heroBusy(x)?' · в экспедиции':''}</span></button>`).join('')}</div>
 <div class="shbar"><img src="${esc(portraitSrc(h))}" data-fb="${AP}arch-${h.arch}.webp" alt=""><span><b>${esc(h.name)}</b><small>${ARCH[h.arch].n} · уровень ${h.lvl} · в колоде ${b2deck(h).length} из ${DK_MAX}</small></span><strong aria-label="Золото: ${h.gold}"><i aria-hidden="true"></i>${h.gold}</strong></div>
 <div class="dkmy">${dkMyBtn('',h)}<button class="btn" data-a="mydeck" data-id="${esc(h.id)}" data-v="sets">Готовые колоды</button></div>
 ${shopGift()?`<div class="shgift"><p><b>Подарок: ${shopGift()} золота на новые карты</b><br><span class="small">Один раз на игрока. Золото получит ${esc(h.name)} — другого героя можно выбрать выше.</span></p><button class="btn pri" data-a="cgift" ${busy?'disabled':''}>Забрать</button></div>`:''}
 ${shopGear(h,S)}
 ${busy?`<p class="small dkwarn">${esc(h.name)} сейчас в экспедиции. Купить карты можно, когда герой вернётся.</p>`:full?`<p class="small dkwarn">У героя уже ${DK_MAXA} найденных карт, больше не унести.</p>`:dkFull(h)?'<p class="small mut">Колода полна: купленная карта ляжет в запас, переложить её можно в колоде героя.</p>':''}
 ${typeof acctOn==='function'&&!acctOn()?'<p class="small mut">Без аккаунта покупки пропадут, когда закроете игру.</p>':''}
 <div class="b2sw shopf" role="group" aria-label="Раздел">${SHOP_T.map(([k,n])=>`<button class="${k===t?'on':''}" data-a="cshopf" data-v="${k}" aria-pressed="${k===t}">${n}</button>`).join('')}</div>
 <div class="dkgrid shopg">${L.map(id=>{const n=shopOwn(h,id),p=shopPrice(id),ok=!busy&&!full&&n<SHOP.max&&h.gold>=p;return dkCardHTML(h,id,1,`${CARDS[id].pb&&!pets?'<span class="small lo">в колоде некого звать</span>':dkWhy(h,id)}${n?`<span class="small mut">у героя: ${n}</span>`:''}<button class="btn sm ${ok?'pri':''}" data-a="cshopb" data-id="${id}" ${ok?'':'disabled'} aria-label="Купить «${esc(CARDS[id].n)}» за ${p} золота">${n>=SHOP.max?'Больше не надо':p+' золота'}</button>`)}).join('')}</div>
 <div class="ctl2" style="margin-top:12px"><button class="btn" data-a="deck" data-id="${esc(h.id)}">Колода героя</button><button class="btn pri" data-a="close">Закрыть</button></div>`}
{const base=sheetHTML;sheetHTML=function(S){return S&&S.kind==='cshop'?cshopHTML(S):base(S)}}
Object.assign(A,{
 cshop(d){UI.sheet={kind:'cshop',hid:d.id||null,f:SHOP_T.some(x=>x[0]===d.f)?d.f:'all'}},
 cshoph(d){if(UI.sheet&&UI.sheet.kind==='cshop')UI.sheet.hid=d.id},
 cshopi(d){const S=UI.sheet;if(S&&S.kind==='cshop')S.it=S.it===d.v?'':d.v},
 async cgift(){const h0=shopHero();if(!h0||heroBusy(h0)||!shopGift()||UI.giftOn)return;UI.giftOn=1;const id=h0.id;let v=shopGift0();if(v){PROF.gift=SHOP.gifts.length;saveProf()}
  if(shopGiftS())try{const r=await fetch('/api/gift',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+AUTH.token},body:'{}'});if(!r.ok)throw 0;const j=await r.json();v+=int(j.gold,0,20000,0);AUTH.gifts=[];LS.set(AUTH_K,AUTH)}catch(e){toast('Подарок не забрался: нет связи. Попробуйте ещё раз')}
  UI.giftOn=0;const h=roster.find(x=>x.id===id);if(h&&v){h.gold+=v;if(UI.sheet&&UI.sheet.kind==='cshop')UI.sheet.hid=id;saveR();syncPick(h);try{sfx('buff',0,.7)}catch(e){}toast(h.name+' получает '+v+' золота')}render()},
 cshopf(d){if(UI.sheet&&UI.sheet.kind==='cshop')UI.sheet.f=d.v},
 cshopb(d){const h=shopHero(),id=d.id;if(!h||!UI.sheet||UI.sheet.kind!=='cshop'||!shopCards().includes(id)||heroBusy(h))return;const p=shopPrice(id),k=dkOf(h);if(h.gold<p||k.a.length>=DK_MAXA||shopOwn(h,id)>=SHOP.max)return;
  const full=dkFull(h);UI.sheet.hid=h.id;h.gold-=p;k.a.push(id);if(full)k.r.push(id);saveR();syncPick(h);try{sfx('card',0,.5)}catch(e){}toast('«'+CARDS[id].n+'» — '+(full?'в запасе: колода полна':'в колоде'))}});
