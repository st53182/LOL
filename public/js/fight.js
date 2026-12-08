// Туманный Компас — бой на картах: колода героя, намерения врага, раунды, статусы.
// Состояние боя лежит в G.fight, поэтому по сети его видят все, а действует тот, чей ход.
const ARCH_ALLY={blade:'ally_blade',ranger:'ally_ranger',seer:'ally_seer',bard:'ally_bard'};
const eff=(h,s)=>h.stats[s]+bonus(h,s)[0];
const strB=h=>Math.max(0,eff(h,'str')-2);
const handSize=h=>eff(h,'agi')>=3?6:5;
function deckOf(h){const d=['strike','strike','guard','guard',...(ARCH_CARDS[h.arch]||[])];for(const id of eqList(h))if(IT[id].card)d.push(IT[id].card);return d}
function drawN(f,n){for(let k=0;k<n;k++){if(!f.me.draw.length){if(!f.me.disc.length)break;f.me.draw=shuffle(f.me.disc);f.me.disc=[]}f.me.hand.push(f.me.draw.pop())}}
function fl(f,t){f.log.unshift(t);f.log.length=Math.min(f.log.length,4)}
const foeOf=f=>FOES[f.k]||FOES[0];
const fightKey=()=>G&&G.fight?G.fight.cell+':'+G.fight.round+':'+(G.fight.over||''):'';
const intentOf=f=>{const F=foeOf(f);return F.i[f.foe.ii%F.i.length]};
// статусы: у врага weak vuln poison bleed stun; у героя weak vuln fury thorns regen keep
const ST0=()=>({weak:0,vuln:0,poison:0,bleed:0,stun:0,fury:0,thorns:0,regen:0,keep:0});
const FOE_ST=['weak','vuln','poison','bleed','stun'];
const foeStatusCount=f=>FOE_ST.filter(k=>f.foe.st[k]>0).length;
function foeHit(f,base){let v=base;if(f.foe.st.weak)v=Math.floor(v*.75);if(f.me.st.vuln)v=Math.floor(v*1.5);return v}
function atkVal(f,h,base){let v=base+strB(h)+(f?f.me.st.fury:0);if(f&&f.me.st.weak)v=Math.floor(v*.75);if(f&&f.foe.st.vuln)v=Math.floor(v*1.5);return Math.max(0,v)}
function dmgTo(t,a){const b=Math.min(t.block,a);t.block-=b;a-=b;t.hp=Math.max(0,t.hp-a);return a}
function intentText(f){if(f.foe.st.stun)return'оглушён и пропустит ход';const it=intentOf(f),p=[];
 if(it.atk)p.push('удар '+foeHit(f,it.atk)+(it.hits>1?' ×'+it.hits:''));if(it.block)p.push('броня +'+it.block);
 if(it.weak)p.push('ослабит вас');if(it.vuln)p.push('сделает вас уязвимым');if(it.heal)p.push('лечится на '+it.heal);return p.join(', ')}

function startFight(i){const c=G.cells[i],h=act(),F=FOES[c.k]||FOES[0];
 const allies=G.heroes.filter(x=>x!==h&&dist(x.pos,i)<=1);
 const deck=deckOf(h).concat(allies.map(x=>ARCH_ALLY[x.arch]).filter(Boolean));
 const f={cell:i,k:c.k,round:1,over:null,redo:false,ini:0,res:null,log:[],allies:allies.map(x=>x.name),exh:[],
  foe:{hp:c.ehp>0?Math.min(c.ehp,F.hp):F.hp,max:F.hp,block:0,ii:Math.floor(Math.random()*F.i.length),st:ST0()},
  me:{draw:shuffle(deck),hand:[],disc:[],energy:3,block:0,st:ST0()}};
 if(eff(h,'cha')>=3)f.me.hand.push('parley');
 drawN(f,handSize(h)-f.me.hand.length);
 fl(f,allies.length?'На подмогу пришли: '+allies.map(x=>x.name).join(', ')+'.':'Бой начинается.');
 G.fight=f;G.enc=null;UI.hideFight=null;commit();render()}

function winFight(f,h){const c=G.cells[f.cell],z=DNG[f.k]||DNG[0];f.over='win';
 const chips=apply(h,{xp:z.xp,gold:z.g,item:Math.random()<.35?'c':undefined});c.done=true;delete c.ehp;
 f.res={chips};fl(f,'Победа!');log(h.name+' побеждает: '+encFor(f.cell).title+'.')}

function cardDmg(c,f,h){const d=c.d;if(!d.dmg)return 0;let base=d.dmg;if(d.if&&d.if.dmg&&f&&f.foe.st[d.if.st]>0)base+=d.if.dmg;if(d.pst&&f)base+=d.pst*foeStatusCount(f);return atkVal(f,h,base)}
function playCard(k){const f=G.fight,h=act();if(!f||f.over)return;const id=f.me.hand[k],c=CARDS[id];if(!c||c.c>f.me.energy)return;
 f.me.energy-=c.c;f.me.hand.splice(k,1);if(c.x)f.exh.push(id);else f.me.disc.push(id);
 const d=c.d,p=[],fo=f.foe,me=f.me,cond=d.if&&fo.st[d.if.st]>0;
 if(d.dmg){const per=cardDmg(c,f,h);let tot=0;for(let n=0;n<(d.hits||1)&&fo.hp>0;n++)tot+=dmgTo(fo,per);p.push(tot+' урона')}
 if(d.block||(cond&&d.if.block)){const b=(d.block||0)+(cond&&d.if.block||0);me.block+=b;p.push('+'+b+' брони')}
 if(d.keep){me.st.keep=1;p.push('броня останется')}
 if(d.heal){const b=h.hp;h.hp=Math.min(hpMax(h),h.hp+d.heal);p.push('+'+(h.hp-b)+' здоровья')}
 for(const[k2,n]of [['fury','ярость'],['thorns','шипы'],['regen','регенерация']])if(d[k2]){me.st[k2]+=d[k2];p.push(n+' +'+d[k2])}
 for(const[k2,n]of [['weak','ослаблен'],['vuln','уязвим'],['poison','яд'],['bleed','кровотечение'],['stun','оглушён']])if(d[k2]){fo.st[k2]+=d[k2];p.push('враг: '+n)}
 if(d.en){me.energy+=d.en;p.push('+'+d.en+' выносливость')}
 const dr=(d.draw||0)+(cond&&d.if.draw||0);if(dr)drawN(f,dr);
 fl(f,c.n+': '+(p.join(', ')||'готово')+(c.x?' Карта сгорела.':'.'));
 if(fo.hp<=0)winFight(f,h);
 commit();render()}

function endRound(){const f=G.fight,h=act();if(!f||f.over)return;const fo=f.foe,me=f.me,it=intentOf(f);
 if(fo.st.poison){const b=fo.st.poison;fo.hp=Math.max(0,fo.hp-b);fo.st.poison--;fl(f,'Яд: '+b+' урона.')}
 if(fo.hp<=0){winFight(f,h);commit();render();return}
 fo.block=0;
 if(fo.st.stun){fo.st.stun--;fl(f,'Враг оглушён и пропускает ход.')}
 else{let got=0,back=0;
  if(it.atk)for(let n=0;n<(it.hits||1)&&fo.hp>0;n++){const t={hp:h.hp,block:me.block};got+=dmgTo(t,foeHit(f,it.atk));h.hp=t.hp;me.block=t.block;
   if(me.st.thorns)back+=dmgTo(fo,me.st.thorns);if(fo.st.bleed)back+=dmgTo(fo,fo.st.bleed)}
  if(it.block)fo.block+=it.block;if(it.weak)me.st.weak+=it.weak;if(it.vuln)me.st.vuln+=it.vuln;if(it.heal)fo.hp=Math.min(fo.max,fo.hp+it.heal);
  fl(f,'Ход врага'+(it.atk?': вы теряете '+got+' здоровья'+(back?', враг получает '+back+' в ответ':'')+'.':'.'))}
 if(me.st.regen&&h.hp>0){const b=h.hp;h.hp=Math.min(hpMax(h),h.hp+me.st.regen);me.st.regen--;if(h.hp>b)fl(f,'Регенерация: +'+(h.hp-b)+' здоровья.')}
 for(const s of ['weak','vuln']){if(fo.st[s])fo.st[s]--;if(me.st[s])me.st[s]--}
 if(fo.st.bleed)fo.st.bleed--;
 fo.ii=(fo.ii+1)%foeOf(f).i.length;
 if(fo.hp<=0){winFight(f,h);commit();render();return}
 if(h.hp<=0){f.over='lose';f.res={chips:[{t:'Вы без сил',c:'b'}]};fl(f,'Вы теряете силы.');commit();render();return}
 f.round++;if(me.st.keep)me.st.keep=0;else me.block=0;me.disc.push(...me.hand);me.hand=[];me.energy=3;f.redo=false;drawN(f,handSize(h));
 commit();render()}

function redoHand(){const f=G.fight,h=act();if(!f||f.over||f.redo||eff(h,'mind')<3)return;const n=f.me.hand.length;f.me.disc.push(...f.me.hand);f.me.hand=[];drawN(f,n);f.redo=true;fl(f,'Вы пересдаёте руку.');commit();render()}
function iniFight(){const f=G.fight,h=act();if(!f||f.over||f.ini===f.round||!(h.ini>0))return;h.ini--;f.ini=f.round;f.me.energy++;fl(f,'Инициатива: +1 выносливость.');commit();render()}
function fleeFight(){const f=G.fight,h=act();if(!f||f.over)return;G.cells[f.cell].ehp=f.foe.hp;h.pos=h.prev;G.fight=null;log(h.name+' отступает из боя.');endTurn()}
function fightNext(more){const f=G.fight,h=act();if(!f||!f.over)return;
 if(f.over==='lose'){G.cells[f.cell].ehp=f.foe.hp;h.pos=h.prev}
 G.fight=null;checkDown(h);
 if(more&&f.over==='win'&&h.ini>0){h.ini--;log(h.name+' тратит инициативу и действует снова.');commit();render();return}
 endTurn()}

function cleanFight(f){if(!f||typeof f!=='object')return null;
 const cards=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&CARDS[x]).slice(0,60):[];
 const st=o=>{o=o&&typeof o==='object'?o:{};const r=ST0();for(const k in r)r[k]=int(o[k],0,99,0);return r};
 const fo=f.foe||{},me=f.me||{};
 return{cell:int(f.cell,0,W*H-1,0),k:int(f.k,0,FOES.length-1,0),round:int(f.round,1,999,1),over:f.over==='win'||f.over==='lose'?f.over:null,redo:!!f.redo,ini:int(f.ini,0,999,0),exh:cards(f.exh),
  allies:(Array.isArray(f.allies)?f.allies:[]).slice(0,3).map(s=>String(s).slice(0,18)),log:(Array.isArray(f.log)?f.log:[]).slice(0,4).map(s=>String(s).slice(0,160)),
  res:f.res&&Array.isArray(f.res.chips)?{chips:f.res.chips.slice(0,10).map(c=>({t:String(c&&c.t||'').slice(0,80),c:['g','b','s'].includes(c&&c.c)?c.c:''}))}:null,
  foe:{hp:int(fo.hp,0,999,1),max:int(fo.max,1,999,1),block:int(fo.block,0,999,0),ii:int(fo.ii,0,9,0),st:st(fo.st)},
  me:{draw:cards(me.draw),hand:cards(me.hand),disc:cards(me.disc),energy:int(me.energy,0,30,0),block:int(me.block,0,999,0),st:st(me.st)}}}

/* ---------- экран боя ---------- */
const ST_N={weak:'ослаблен',vuln:'уязвим',poison:'яд',bleed:'кровотечение',stun:'оглушён',fury:'ярость',thorns:'шипы',regen:'регенерация',keep:'броня держится'};
const GOOD_ST=['fury','thorns','regen','keep'];
const stChips=o=>Object.keys(ST_N).map(k=>o[k]?`<span class="chip ${GOOD_ST.includes(k)?'g':'b'}">${ST_N[k]}${k==='keep'?'':' '+o[k]}</span>`:'').join('');
function cardFx(c,h,f){const d=c.d,p=[];
 if(d.dmg)p.push(cardDmg(c,f,h)+' урона'+(d.hits>1?' ×'+d.hits:''));
 if(d.block)p.push(d.block+' брони');if(d.keep)p.push('броня останется на след. раунд');if(d.heal)p.push('лечение '+d.heal);
 if(d.fury)p.push('ярость +'+d.fury);if(d.thorns)p.push('шипы '+d.thorns);if(d.regen)p.push('регенерация '+d.regen);
 if(d.weak)p.push('ослабить '+d.weak);if(d.vuln)p.push('уязвимость '+d.vuln);if(d.poison)p.push('яд '+d.poison);if(d.bleed)p.push('кровотечение '+d.bleed);if(d.stun)p.push('оглушить');
 if(d.en)p.push('+'+d.en+' выносливость');if(d.draw)p.push('взять '+d.draw);
 if(d.if)p.push('если враг '+ST_N[d.if.st]+': '+(d.if.dmg?'+'+d.if.dmg+' урона':d.if.draw?'взять ещё '+d.if.draw:'+'+d.if.block+' брони'));
 if(d.pst)p.push('+'+d.pst+' урона за каждый статус врага');
 if(c.x)p.push('сгорает');return p.join(', ')}
function cardHTML(id,k,h,f,can){const c=CARDS[id],fx=cardFx(c,h,f),ok=can&&f&&c.c<=f.me.energy;
 const art=c.it?aimg('item-'+c.it,'cart'):c.ally?`<img class="cart" src="${AP}arch-${c.ally}.webp" alt="" loading="lazy">`:`<span class="cart ic"><svg><use href="#${c.t==='atk'?'i-danger':c.t==='def'?'i-quest':'i-event'}"/></svg></span>`;
 return`<button class="card2 t-${c.t} ${c.it?'it':''} ${c.ally?'al':''} ${c.x?'ex':''}" ${ok?`data-a="play" data-k="${k}"`:'disabled'} aria-label="${esc(c.n)}, стоимость ${c.c}: ${fx}"><span class="cc">${c.c}</span>${art}<b>${esc(c.n)}</b><span class="ctx">${fx}</span>${c.it?'<span class="ctag">вещь</span>':c.ally?'<span class="ctag al">подмога</span>':''}</button>`}
function fightHTML(){const f=G.fight,h=act(),mine=myTurn(),e=encFor(f.cell),can=mine&&!f.over;
 return`<div class="fight"><div class="foe">${aimg('dng-'+f.k,'foeart','',1)}<div><div class="tag">Бой · раунд ${f.round}</div><h2>${esc(e.title)}</h2>
  <div class="hp big"><i style="width:${Math.round(f.foe.hp/f.foe.max*100)}%"></i></div><div class="small">Здоровье ${f.foe.hp} из ${f.foe.max}${f.foe.block?' · броня '+f.foe.block:''}</div>
  <div class="chips">${stChips(f.foe.st)}</div>${f.over?'':`<div class="intent2"><b>Намерение:</b> ${esc(intentText(f))}</div>`}</div></div>
 <div class="me"><div class="tok" style="--hc:${col(h.color)}">${esc(h.name[0])}${pimg(h)}</div><div style="flex:1"><b>${esc(h.name)}</b> <span class="small mut">здоровье ${h.hp} из ${hpMax(h)}${f.me.block?' · броня '+f.me.block:''}</span>
  <div class="hp"><i style="width:${Math.round(h.hp/hpMax(h)*100)}%"></i></div><div class="chips">${stChips(f.me.st)}</div></div>
  <div class="en" aria-label="Выносливость ${f.me.energy}">${'<span></span>'.repeat(Math.min(f.me.energy,6))}<b>${f.me.energy}</b></div></div>
 ${f.over?`<div class="fres"><h3 class="h3">${f.over==='win'?'Победа':'Вы без сил'}</h3><p class="small mut">${esc(f.log[0]||'')}</p><div class="chips">${(f.res?f.res.chips:[]).map(c=>`<span class="chip ${c.c}">${esc(c.t)}</span>`).join('')}</div>
  ${mine?`<div class="ctl2"><button class="btn pri" data-a="fnext">Дальше</button>${f.over==='win'&&(h.ini||0)>0?'<button class="btn" data-a="fmore">Ещё действие · −1 инициатива</button>':''}</div>`:`<p class="small mut">Ждём, пока ${esc(h.name)} продолжит.</p>`}</div>`
 :`<div class="hand2">${f.me.hand.map((id,k)=>cardHTML(id,k,h,f,can)).join('')||'<p class="mut">Рука пуста.</p>'}</div>
  <p class="small mut flog">Колода ${f.me.draw.length} · сброс ${f.me.disc.length}${f.exh.length?' · сгорело '+f.exh.length:''}${f.log.length?' · '+esc(f.log[0]):''}</p>
  ${mine?`<div class="ctl2"><button class="btn pri" data-a="endround">Конец хода</button>${(h.ini||0)>0&&f.ini!==f.round?`<button class="btn" data-a="fini">+1 выносливость · ${iniDots(h)}</button>`:''}${eff(h,'mind')>=3&&!f.redo?'<button class="btn" data-a="redo">Пересдать руку</button>':''}<button class="btn warn" data-a="flee">Отступить</button></div>`
  :`<div class="ctl2"><span class="small mut" style="flex:1">Сражается ${esc(h.name)}.</span><button class="btn" data-a="hidefight">Смотреть карту</button></div>`}`}</div>`}
function deckLine(h){const n={};deckOf(h).forEach(id=>n[id]=(n[id]||0)+1);const ids=Object.keys(n);
 return`<h3 class="h3">Колода боя · ${deckOf(h).length} карт</h3><div class="hand2 mini">${ids.map(id=>cardHTML(id,0,h,null,false).replace('<b>',n[id]>1?`<span class="cn">×${n[id]}</span><b>`:'<b>')).join('')}</div>
 <p class="small mut">Колоду собирают призвание и надетые вещи.${eff(h,'agi')>=3?' Ловкость 3+: в руке 6 карт.':''}${eff(h,'mind')>=3?' Разум 3+: раз за раунд можно пересдать руку.':''}${eff(h,'cha')>=3?' Обаяние 3+: бой начинается с «Переговоров» в руке.':''}${strB(h)?' Сила '+eff(h,'str')+': атаки сильнее на '+strB(h)+'.':''}</p>`}
