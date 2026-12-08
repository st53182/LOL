// Туманный Компас — бой на картах: колода героя, намерения врага, раунды, статусы, поле боя с анимациями.
// Состояние боя лежит в G.fight, поэтому по сети его видят все, а действует тот, чей ход.
// Каждое действие кладёт в f.fx список событий (урон, броня, лечение, статусы, бросок врага), поле боя их проигрывает.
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
const ST0=()=>({weak:0,vuln:0,poison:0,bleed:0,stun:0,fury:0,thorns:0,regen:0,keep:0});
const FOE_ST=['weak','vuln','poison','bleed','stun'];
const foeStatusCount=f=>FOE_ST.filter(k=>f.foe.st[k]>0).length;
function foeHit(f,base){let v=base;if(f.foe.st.weak)v=Math.floor(v*.75);if(f.me.st.vuln)v=Math.floor(v*1.5);return v}
function atkVal(f,h,base){let v=base+strB(h)+(f?f.me.st.fury:0);if(f&&f.me.st.weak)v=Math.floor(v*.75);if(f&&f.foe.st.vuln)v=Math.floor(v*1.5);return Math.max(0,v)}
function dmgTo(t,a){const b=Math.min(t.block,a);t.block-=b;a-=b;t.hp=Math.max(0,t.hp-a);return[a,b]}
function intentText(f){if(f.foe.st.stun)return'оглушён и пропустит ход';const it=intentOf(f),p=[];
 if(it.atk)p.push('удар '+foeHit(f,it.atk)+(it.hits>1?' ×'+it.hits:''));if(it.block)p.push('броня +'+it.block);
 if(it.weak)p.push('ослабит вас');if(it.vuln)p.push('сделает вас уязвимым');if(it.heal)p.push('лечится на '+it.heal);return p.join(', ')}
const setFx=(f,ev,extra)=>{f.fx={seq:((f.fx&&f.fx.seq)||0)+1,ev,...(extra||{})}};

function startFight(i){const c=G.cells[i],h=act(),F=FOES[c.k]||FOES[0];
 const allies=G.heroes.filter(x=>x!==h&&dist(x.pos,i)<=1);
 const deck=deckOf(h).concat(allies.map(x=>ARCH_ALLY[x.arch]).filter(Boolean));
 const f={cell:i,k:c.k,round:1,over:null,redo:false,ini:0,res:null,log:[],allies:allies.map(x=>x.name),exh:[],
  foe:{hp:c.ehp>0?Math.min(c.ehp,F.hp):F.hp,max:F.hp,block:0,ii:Math.floor(Math.random()*F.i.length),st:ST0()},
  me:{draw:shuffle(deck),hand:[],disc:[],energy:3,block:0,st:ST0()}};
 if(eff(h,'cha')>=3)f.me.hand.push('parley');
 drawN(f,handSize(h)-f.me.hand.length);
 fl(f,allies.length?'На подмогу пришли: '+allies.map(x=>x.name).join(', ')+'.':'Бой начинается.');
 setFx(f,[],{deal:1,intro:1});
 G.fight=f;G.enc=null;UI.hideFight=null;commit();render()}

function winFight(f,h,ev,at){const c=G.cells[f.cell],z=DNG[f.k]||DNG[0];f.over='win';
 const chips=apply(h,{xp:z.xp,gold:z.g,item:Math.random()<.35?'c':undefined});c.done=true;delete c.ehp;
 f.res={chips};fl(f,'Победа!');log(h.name+' побеждает: '+encFor(f.cell).title+'.');ev.push({t:'win',who:'foe',d:at+250})}

function cardDmg(c,f,h){const d=c.d;if(!d.dmg)return 0;let base=d.dmg;if(d.if&&d.if.dmg&&f&&f.foe.st[d.if.st]>0)base+=d.if.dmg;if(d.pst&&f)base+=d.pst*foeStatusCount(f);return atkVal(f,h,base)}
function playCard(k){const f=G.fight,h=act();if(!f||f.over)return;const id=f.me.hand[k],c=CARDS[id];if(!c||c.c>f.me.energy)return;
 f.me.energy-=c.c;f.me.hand.splice(k,1);if(c.x)f.exh.push(id);else f.me.disc.push(id);
 const d=c.d,p=[],ev=[],fo=f.foe,me=f.me,cond=d.if&&fo.st[d.if.st]>0;let t=0;
 if(d.dmg){const per=cardDmg(c,f,h);let tot=0;for(let n=0;n<(d.hits||1)&&fo.hp>0;n++){const[lost,b]=dmgTo(fo,per);tot+=lost;ev.push({t:'dmg',who:'foe',v:lost,b,d:t});t+=170}p.push(tot+' урона')}
 if(d.block||(cond&&d.if.block)){const b=(d.block||0)+(cond&&d.if.block||0);me.block+=b;p.push('+'+b+' брони');ev.push({t:'blk',who:'me',v:b,d:0})}
 if(d.keep){me.st.keep=1;p.push('броня останется');ev.push({t:'st',who:'me',k:'броня держится',d:120})}
 if(d.heal){const b=h.hp;h.hp=Math.min(hpMax(h),h.hp+d.heal);p.push('+'+(h.hp-b)+' здоровья');ev.push({t:'heal',who:'me',v:h.hp-b,d:0})}
 for(const[k2,n]of [['fury','ярость'],['thorns','шипы'],['regen','регенерация']])if(d[k2]){me.st[k2]+=d[k2];p.push(n+' +'+d[k2]);ev.push({t:'st',who:'me',k:n+' +'+d[k2],d:120})}
 for(const[k2,n]of [['weak','ослаблен'],['vuln','уязвим'],['poison','яд'],['bleed','кровотечение'],['stun','оглушён']])if(d[k2]){fo.st[k2]+=d[k2];p.push('враг: '+n);ev.push({t:'st',who:'foe',k:n+(k2==='stun'?'':' '+d[k2]),d:t+80})}
 if(d.en){me.energy+=d.en;p.push('+'+d.en+' выносливость')}
 const dr=(d.draw||0)+(cond&&d.if.draw||0);if(dr)drawN(f,dr);
 fl(f,c.n+': '+(p.join(', ')||'готово')+(c.x?' Карта сгорела.':'.'));
 if(fo.hp<=0)winFight(f,h,ev,t);
 setFx(f,ev,{card:id,tgt:d.dmg||FOE_ST.some(s=>d[s])?'foe':'me'});
 commit();render()}

function endRound(){const f=G.fight,h=act();if(!f||f.over)return;const fo=f.foe,me=f.me,it=intentOf(f),ev=[];let t=0;
 if(fo.st.poison){const b=fo.st.poison;fo.hp=Math.max(0,fo.hp-b);fo.st.poison--;fl(f,'Яд: '+b+' урона.');ev.push({t:'dmg',who:'foe',v:b,b:0,k:'poison',d:0});t=350}
 if(fo.hp<=0){winFight(f,h,ev,t);setFx(f,ev);commit();render();return}
 fo.block=0;
 if(fo.st.stun){fo.st.stun--;fl(f,'Враг оглушён и пропускает ход.');ev.push({t:'st',who:'foe',k:'пропускает ход',d:t+100});t+=500}
 else{let got=0,back=0;
  if(it.atk||it.block||it.weak||it.vuln||it.heal){ev.push({t:'lunge',who:'foe',d:t+150});t+=330}
  if(it.atk)for(let n=0;n<(it.hits||1)&&fo.hp>0;n++){const tg={hp:h.hp,block:me.block};const[lost,b]=dmgTo(tg,foeHit(f,it.atk));got+=lost;h.hp=tg.hp;me.block=tg.block;ev.push({t:'dmg',who:'me',v:lost,b,d:t});
   if(me.st.thorns){const[l2]=dmgTo(fo,me.st.thorns);back+=l2;ev.push({t:'dmg',who:'foe',v:l2,b:0,k:'thorns',d:t+120})}
   if(fo.st.bleed){const[l3]=dmgTo(fo,fo.st.bleed);back+=l3;ev.push({t:'dmg',who:'foe',v:l3,b:0,k:'bleed',d:t+160})}t+=240}
  if(it.block){fo.block+=it.block;ev.push({t:'blk',who:'foe',v:it.block,d:t})}
  if(it.weak){me.st.weak+=it.weak;ev.push({t:'st',who:'me',k:'ослаблен',d:t})}
  if(it.vuln){me.st.vuln+=it.vuln;ev.push({t:'st',who:'me',k:'уязвим',d:t})}
  if(it.heal){const b=fo.hp;fo.hp=Math.min(fo.max,fo.hp+it.heal);ev.push({t:'heal',who:'foe',v:fo.hp-b,d:t})}
  t+=200;fl(f,'Ход врага'+(it.atk?': вы теряете '+got+' здоровья'+(back?', враг получает '+back+' в ответ':'')+'.':'.'))}
 if(me.st.regen&&h.hp>0){const b=h.hp;h.hp=Math.min(hpMax(h),h.hp+me.st.regen);me.st.regen--;if(h.hp>b){fl(f,'Регенерация: +'+(h.hp-b)+' здоровья.');ev.push({t:'heal',who:'me',v:h.hp-b,d:t});t+=200}}
 for(const s of ['weak','vuln']){if(fo.st[s])fo.st[s]--;if(me.st[s])me.st[s]--}
 if(fo.st.bleed)fo.st.bleed--;
 fo.ii=(fo.ii+1)%foeOf(f).i.length;
 if(fo.hp<=0){winFight(f,h,ev,t);setFx(f,ev);commit();render();return}
 if(h.hp<=0){f.over='lose';f.res={chips:[{t:'Вы без сил',c:'b'}]};fl(f,'Вы теряете силы.');ev.push({t:'lose',who:'me',d:t+200});setFx(f,ev);commit();render();return}
 f.round++;if(me.st.keep)me.st.keep=0;else me.block=0;me.disc.push(...me.hand);me.hand=[];me.energy=3;f.redo=false;drawN(f,handSize(h));
 setFx(f,ev,{deal:1,dealAt:t+100});commit();render()}

function redoHand(){const f=G.fight,h=act();if(!f||f.over||f.redo||eff(h,'mind')<3)return;const n=f.me.hand.length;f.me.disc.push(...f.me.hand);f.me.hand=[];drawN(f,n);f.redo=true;fl(f,'Вы пересдаёте руку.');setFx(f,[],{deal:1});commit();render()}
function iniFight(){const f=G.fight,h=act();if(!f||f.over||f.ini===f.round||!(h.ini>0))return;h.ini--;f.ini=f.round;f.me.energy++;fl(f,'Инициатива: +1 выносливость.');setFx(f,[{t:'st',who:'me',k:'+1 выносливость',d:0}]);commit();render()}
function fleeFight(){const f=G.fight,h=act();if(!f||f.over)return;G.cells[f.cell].ehp=f.foe.hp;h.pos=h.prev;G.fight=null;log(h.name+' отступает из боя.');endTurn()}
function fightNext(more){const f=G.fight,h=act();if(!f||!f.over)return;
 if(f.over==='lose'){G.cells[f.cell].ehp=f.foe.hp;h.pos=h.prev}
 G.fight=null;checkDown(h);
 if(more&&f.over==='win'&&h.ini>0){h.ini--;log(h.name+' тратит инициативу и действует снова.');commit();render();return}
 endTurn()}

const FX_T=['dmg','blk','heal','st','lunge','win','lose'];
function cleanFight(f){if(!f||typeof f!=='object')return null;
 const cards=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&CARDS[x]).slice(0,60):[];
 const st=o=>{o=o&&typeof o==='object'?o:{};const r=ST0();for(const k in r)r[k]=int(o[k],0,99,0);return r};
 const fo=f.foe||{},me=f.me||{},fx=f.fx&&typeof f.fx==='object'?f.fx:null;
 return{cell:int(f.cell,0,W*H-1,0),k:int(f.k,0,FOES.length-1,0),round:int(f.round,1,999,1),over:f.over==='win'||f.over==='lose'?f.over:null,redo:!!f.redo,ini:int(f.ini,0,999,0),exh:cards(f.exh),
  allies:(Array.isArray(f.allies)?f.allies:[]).slice(0,3).map(s=>String(s).slice(0,18)),log:(Array.isArray(f.log)?f.log:[]).slice(0,4).map(s=>String(s).slice(0,160)),
  res:f.res&&Array.isArray(f.res.chips)?{chips:f.res.chips.slice(0,10).map(c=>({t:String(c&&c.t||'').slice(0,80),c:['g','b','s'].includes(c&&c.c)?c.c:''}))}:null,
  foe:{hp:int(fo.hp,0,999,1),max:int(fo.max,1,999,1),block:int(fo.block,0,999,0),ii:int(fo.ii,0,9,0),st:st(fo.st)},
  me:{draw:cards(me.draw),hand:cards(me.hand),disc:cards(me.disc),energy:int(me.energy,0,30,0),block:int(me.block,0,999,0),st:st(me.st)},
  fx:fx?{seq:int(fx.seq,0,1e6,0),card:CARDS[fx.card]?fx.card:null,tgt:fx.tgt==='foe'?'foe':'me',deal:!!fx.deal,dealAt:int(fx.dealAt,0,5000,0),intro:!!fx.intro,
   ev:(Array.isArray(fx.ev)?fx.ev:[]).slice(0,30).filter(e=>e&&FX_T.includes(e.t)).map(e=>({t:e.t,who:e.who==='foe'?'foe':'me',v:int(e.v,0,999,0),b:int(e.b,0,999,0),d:int(e.d,0,5000,0),k:typeof e.k==='string'?e.k.slice(0,30):''}))}:null}}

/* ---------- поле боя и карты ---------- */
const ST_N={weak:'ослаблен',vuln:'уязвим',poison:'яд',bleed:'кровотечение',stun:'оглушён',fury:'ярость',thorns:'шипы',regen:'регенерация',keep:'броня держится'};
const GOOD_ST=['fury','thorns','regen','keep'];
const stPills=o=>Object.keys(ST_N).map(k=>o[k]?`<span class="stp ${GOOD_ST.includes(k)?'g':'b'} s-${k}">${ST_N[k]}${k==='keep'?'':' '+o[k]}</span>`:'').join('');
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
 const fb=c.it?` data-fb="${AP}item-${c.it}.webp"`:c.ally?` data-fb="${AP}arch-${c.ally}.webp"`:'';
 const art=`<span class="cartw"><svg><use href="#${c.t==='atk'?'i-danger':c.t==='def'?'i-quest':'i-event'}"/></svg><img class="cart" src="${AP}card-${id}.webp"${fb} alt="" loading="lazy" decoding="async"></span>`;
 return`<button class="card2 t-${c.t} ${c.it?'it':''} ${c.ally?'al':''} ${c.x?'ex':''}" style="--i:${k}" ${ok?`data-a="play" data-k="${k}"`:'disabled'} aria-label="${esc(c.n)}, стоимость ${c.c}: ${fx}"><span class="cc">${c.c}</span>${art}<b>${esc(c.n)}</b><span class="ctx">${fx}</span>${c.it?'<span class="ctag">вещь</span>':c.ally?'<span class="ctag al">подмога</span>':''}</button>`}
function intentBubble(f){if(f.over)return'';if(f.foe.st.stun)return'<div class="intent3 st"><svg><use href="#i-event"/></svg><b>пропуск</b></div>';
 const it=intentOf(f),p=[];if(it.atk)p.push(`<svg><use href="#i-danger"/></svg><b>${foeHit(f,it.atk)}${it.hits>1?'×'+it.hits:''}</b>`);
 if(it.block)p.push(`<svg><use href="#i-quest"/></svg><b>${it.block}</b>`);if(it.weak||it.vuln)p.push('<svg><use href="#i-riddle"/></svg>');if(it.heal)p.push(`<b>+${it.heal}</b>`);
 return`<div class="intent3" aria-label="Намерение врага: ${esc(intentText(f))}">${p.join('')}</div>`}
function unitHTML(who,name,img,fb,hp,max,block,st,col2,big){return`<div class="unit ${who} ${big?'big':''}" id="u-${who}" style="--hc:${col2}">
 ${who==='foe'?intentBubble(G.fight):''}<div class="ti"><img src="${esc(img)}"${fb?` data-fb="${fb}"`:''} alt="" decoding="async">${block?`<span class="ublk"><svg><use href="#i-quest"/></svg>${block}</span>`:''}</div>
 <div class="un">${esc(name)}</div><div class="ubar"><i class="lag" data-w="${Math.round(hp/max*100)}"></i><i class="now" style="width:${Math.round(hp/max*100)}%"></i><span>${hp}/${max}</span></div><div class="usts">${stPills(st)}</div></div>`}
function fightHTML(){const f=G.fight,h=act(),mine=myTurn(),e=encFor(f.cell),can=mine&&!f.over;
 const allies=(f.allies||[]).map(n=>G.heroes.find(x=>x.name===n)).filter(Boolean);
 return`<div class="fight"><div class="bf" style="background-image:linear-gradient(180deg,rgba(6,12,15,.2),rgba(6,12,15,.1) 35%,rgba(6,12,15,.88)),url('${AP}dng-${f.k}.webp')"><div class="bf-floor" aria-hidden="true"></div>
  <div class="bf-top"><span class="tag">Бой · раунд ${f.round}</span><b>${esc(e.title)}</b></div>
  ${allies.map((a,j)=>`<div class="ally" style="--hc:${col(a.color)};--j:${j}" title="Подмога: ${esc(a.name)}"><img src="${esc(portraitSrc(a))}" data-fb="${AP}arch-${a.arch}.webp" alt=""></div>`).join('')}
  ${unitHTML('me',h.name,portraitSrc(h),AP+'arch-'+h.arch+'.webp',h.hp,hpMax(h),f.me.block,f.me.st,col(h.color),0)}
  ${unitHTML('foe',e.title,AP+'dng-'+f.k+'.webp','',f.foe.hp,f.foe.max,f.foe.block,f.foe.st,'#ff6b4a',1)}
 </div>
 ${f.over?`<div class="fres"><h3 class="h3">${f.over==='win'?'Победа':'Вы без сил'}</h3><p class="small mut">${esc(f.log[0]||'')}</p><div class="chips">${(f.res?f.res.chips:[]).map(c=>`<span class="chip ${c.c}">${esc(c.t)}</span>`).join('')}</div>
  ${mine?`<div class="ctl2"><button class="btn pri" data-a="fnext">Дальше</button>${f.over==='win'&&(h.ini||0)>0?'<button class="btn" data-a="fmore">Ещё действие · −1 инициатива</button>':''}</div>`:`<p class="small mut">Ждём, пока ${esc(h.name)} продолжит.</p>`}</div>`
 :`<div class="fbar"><div class="en" aria-label="Выносливость ${f.me.energy}">${'<span></span>'.repeat(Math.min(f.me.energy,6))}<b>${f.me.energy}</b></div><span class="small mut">${esc(f.log[0]||'')}</span><span class="small mut decks">колода ${f.me.draw.length} · сброс ${f.me.disc.length}${f.exh.length?' · сгорело '+f.exh.length:''}</span></div>
  <div class="hand2">${f.me.hand.map((id,k)=>cardHTML(id,k,h,f,can)).join('')||'<p class="mut">Рука пуста.</p>'}</div>
  ${mine?`<div class="ctl2"><button class="btn pri" data-a="endround">Конец хода</button>${(h.ini||0)>0&&f.ini!==f.round?`<button class="btn" data-a="fini">+1 выносливость · ${iniDots(h)}</button>`:''}${eff(h,'mind')>=3&&!f.redo?'<button class="btn" data-a="redo">Пересдать руку</button>':''}<button class="btn warn" data-a="flee">Отступить</button></div>`
  :`<div class="ctl2"><span class="small mut" style="flex:1">Сражается ${esc(h.name)}.</span><button class="btn" data-a="hidefight">Смотреть карту</button></div>`}`}</div>`}

/* ---------- анимации боя ---------- */
function fxOne(e){const u=document.getElementById('u-'+e.who);if(!u)return;
 const pop=(txt,cls)=>{const s=document.createElement('span');s.className='pop '+cls;s.textContent=txt;s.style.setProperty('--x',(Math.random()*30-15).toFixed(0)+'px');u.appendChild(s);setTimeout(()=>s.remove(),1200)};
 const replay=c=>{u.classList.remove(c);void u.offsetWidth;u.classList.add(c)};
 if(e.t==='dmg'){if(e.v>0){pop('−'+e.v,e.k||'dmg');replay('hit')}if(e.b>0)pop('блок '+e.b,'blk')}
 else if(e.t==='blk'){pop('+'+e.v+' броня','blk');replay('shield')}
 else if(e.t==='heal'){if(e.v>0)pop('+'+e.v,'heal');replay('glow')}
 else if(e.t==='st'){pop(e.k,'stt');replay('glow')}
 else if(e.t==='lunge')replay('lunge');
 else if(e.t==='win')u.classList.add('dead');
 else if(e.t==='lose')u.classList.add('dead');
 const bar=u.querySelector('.ubar .lag');if(bar&&(e.t==='dmg'||e.t==='heal'))setTimeout(()=>{bar.style.width=bar.dataset.w+'%'},250)}
function runFx(){const f=G&&G.fight;if(!f||!f.fx)return;const key=f.cell+':'+f.fx.seq;if(UI.fxSeq===key)return;
 const fresh=!UI.fxSeq||!String(UI.fxSeq).startsWith(f.cell+':');UI.fxSeq=key;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // полосы здоровья: стартуют с прошлого значения и догоняют
 const prev=UI.hpPrev||{};document.querySelectorAll('.unit').forEach(u=>{const who=u.id.slice(2),bar=u.querySelector('.ubar .lag');if(!bar)return;
  bar.style.width=(fresh||prev[who]==null?bar.dataset.w:prev[who])+'%';prev[who]=bar.dataset.w});UI.hpPrev=prev;
 if(reduce){document.querySelectorAll('.ubar .lag').forEach(b=>b.style.width=b.dataset.w+'%');return}
 if(fresh&&f.fx.intro){document.querySelector('#u-foe')?.classList.add('enter');document.querySelector('#u-me')?.classList.add('enter')}
 let lead=0;
 if(UI.fly&&f.fx.card){const r=UI.fly,tg=document.getElementById('u-'+f.fx.tgt);UI.fly=null;
  if(tg){const g=document.createElement('div');g.className='flycard';g.innerHTML=r.html;Object.assign(g.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});document.body.appendChild(g);
   const t=tg.querySelector('.ti').getBoundingClientRect();
   g.animate([{transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},{transform:`translate(${(t.left+t.width/2-r.x-r.w/2).toFixed(0)}px,${(t.top+t.height/2-r.y-r.h/2).toFixed(0)}px) scale(.3) rotate(${f.fx.tgt==='foe'?14:-10}deg)`,opacity:.15}],{duration:360,easing:'cubic-bezier(.5,0,.7,1)'}).onfinish=()=>g.remove();lead=300}}
 else if(f.fx.card&&!myTurn())lead=150;
 for(const e of f.fx.ev)setTimeout(()=>fxOne(e),lead+(e.d||0));
 document.querySelectorAll('.ubar .lag').forEach(b=>{if(!f.fx.ev.some(e=>e.t==='dmg'||e.t==='heal'))b.style.width=b.dataset.w+'%'});
 if(f.fx.deal)document.querySelectorAll('.hand2 .card2').forEach((c,i)=>{c.style.animationDelay=((f.fx.dealAt||0)+i*70)+'ms';c.classList.add('deal')})}
function deckLine(h){const n={};deckOf(h).forEach(id=>n[id]=(n[id]||0)+1);const ids=Object.keys(n);
 return`<h3 class="h3">Колода боя · ${deckOf(h).length} карт</h3><div class="hand2 mini">${ids.map(id=>cardHTML(id,0,h,null,false).replace('<b>',n[id]>1?`<span class="cn">×${n[id]}</span><b>`:'<b>')).join('')}</div>
 <p class="small mut">Колоду собирают призвание и надетые вещи.${eff(h,'agi')>=3?' Ловкость 3+: в руке 6 карт.':''}${eff(h,'mind')>=3?' Разум 3+: раз за раунд можно пересдать руку.':''}${eff(h,'cha')>=3?' Обаяние 3+: бой начинается с «Переговоров» в руке.':''}${strB(h)?' Сила '+eff(h,'str')+': атаки сильнее на '+strB(h)+'.':''}</p>`}
