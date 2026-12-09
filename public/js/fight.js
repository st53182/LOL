// Туманный Компас — бой на картах по зонам. У врага 2–4 зоны, каждая в ход врага делает своё действие.
// Зону атаки закрывает урон, зону защиты — броня карт защиты, сыгранных на неё, зону приёма — карты приёмов.
// Закрытая зона больше не действует. Победа — когда закрыты все зоны.
// Состояние боя лежит в G.fight, поэтому по сети его видят все, а действует тот, чей ход.
// Каждое действие кладёт в f.fx список событий, поле боя их проигрывает.
const ARCH_ALLY={blade:'ally_blade',ranger:'ally_ranger',seer:'ally_seer',bard:'ally_bard'};
const eff=(h,s)=>h.stats[s]+bonus(h,s)[0];
const strB=h=>Math.max(0,eff(h,'str')-2);
// каждая характеристика выше 2 усиливает свою часть карт: сила — урон, ловкость — броню, разум — яд и кровотечение, обаяние — лечение
const statB=(h,s)=>h?Math.max(0,eff(h,s)-2):0;
function heroD(d,h){if(!h)return d;const o={...d};if(o.block)o.block+=statB(h,'agi');if(o.poison)o.poison+=statB(h,'mind');if(o.bleed)o.bleed+=statB(h,'mind');if(o.heal)o.heal+=statB(h,'cha');if(o.regen)o.regen+=statB(h,'cha');return o}
// В руке 3 карты, за раунд разыгрываются 2 (f.me.energy — оставшиеся розыгрыши).
// Любую карту можно усилить за выносливость героя (h.sta): числа ×1.5, статусы +1. Выносливость возвращается только отдыхом.
const handSize=h=>3,PLAYS=2;
const boostCost=c=>Math.max(1,c.c||0);
function boostD(d){const o={...d};for(const k of ['dmg','block','heal','poison','bleed','regen','thorns'])if(o[k])o[k]=Math.ceil(o[k]*1.5);for(const k of ['weak','vuln','fury'])if(o[k])o[k]+=1;return o}
function defTarget(f,id){const tl=targetsOf(f,id);if(!tl.length)return null;const c=CARDS[id];if(UI.aim!=null&&tl.includes(UI.aim))return UI.aim;return c.t==='def'?'me':tl[0]}
function deckOf(h){const d=['strike','strike','guard','guard','feint',...(ARCH_CARDS[h.arch]||[]),...(G&&G.heroes&&G.heroes.includes(h)?comps().map(k=>COMP[k].card):[])];for(const id of eqList(h))if(IT[id].card)d.push(IT[id].card);if(h.title&&TITLES[h.title])d.push(TITLES[h.title].card);return d}
function drawN(f,n){for(let k=0;k<n;k++){if(!f.me.draw.length){if(!f.me.disc.length)break;f.me.draw=shuffle(f.me.disc);f.me.disc=[]}f.me.hand.push(f.me.draw.pop())}}
function fl(f,t){f.log.unshift(t);f.log.length=Math.min(f.log.length,4)}
// У некоторых врагов две фазы: когда здоровье первой кончается, враг встаёт снова с новыми зонами (F.p2).
const foeOf=f=>{const F=FOES[f.k]||FOES[0];return f.ph===2&&F.p2?{...F,name:F.p2.name,x:F.p2.x,z:F.p2.z,ph2:1}:F};
// Приём врага копится: каждый ход врага +1 к подготовке, на ULT_CD он срабатывает (F.z[j].ult). Карта приёма сбивает подготовку на 1.
const ULT_CD=3;
const fightKey=()=>G&&G.fight?G.fight.cell+':'+G.fight.round+':'+(G.fight.over||''):'';
const ST0=()=>({weak:0,vuln:0,poison:0,bleed:0,stun:0,fury:0,thorns:0,regen:0,keep:0});
const FOE_ST=['weak','vuln','poison','bleed','stun'];
const foeStatusCount=f=>FOE_ST.filter(k=>f.foe.st[k]>0).length;
const ZT={atk:['Атака','i-danger','уроном карт атаки'],def:['Защита','i-quest','картами защиты: ваш щит продавливает их щит'],skl:['Приём','i-event','картами приёмов']};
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
const allClosed=f=>{const F=foeOf(f);return f.foe.z.every((z,j)=>z.done||F.z[j].t==='skl')};
const foeHp=f=>{const F=foeOf(f);let v=0,m=0;F.z.forEach((Z,j)=>{if(Z.t==='skl')return;v+=f.foe.z[j].done?0:f.foe.z[j].v;m+=zMaxF(f,j)});return[v,m]};
function foeDown(f,h,ev,at){const F=FOES[f.k]||FOES[0];
 if(F.p2&&f.ph!==2){f.ph=2;const sc=foeScale(),P=foeOf(f);f.zm=zmOf(P,sc);if(f.el)f.zm=f.zm.map((v,j)=>P.z[j].t==='skl'?v:Math.round(v*1.2));f.foe.z=f.zm.map(v=>({v,done:false,c:0}));f.foe.st=ST0();
  fl(f,'Вторая фаза! '+F.p2.x);log(act().name+': враг поднимается снова — «'+F.p2.name+'».');ev.push({t:'phase',who:'foe',k:'Фаза 2',d:at+200});return}
 f.foe.z.forEach((z,j)=>{if(!z.done){z.done=true;ev.push({t:'close',who:'z'+j,d:at})}});winFight(f,h,ev,at)}
const foeTitle=f=>foeOf(f).name||encFor(f.cell).title;
const foeArt=f=>AP+(foeOf(f).art||'dng-'+f.k)+'.webp';
function foeHit(f,base){let v=Math.round(base*(f.am||1));if(f.foe.st.weak)v=Math.floor(v*.75);if(f.me.st.vuln)v=Math.floor(v*1.5);return v}
function atkVal(f,h,base){let v=base+strB(h)+(f?f.me.st.fury:0);if(f&&f.me.st.weak)v=Math.floor(v*.75);if(f&&f.foe.st.vuln)v=Math.floor(v*1.5);return Math.max(0,v)}
const zoneBlk=(f,b)=>f&&f.foe.st.vuln?Math.floor(b*1.5):b;
function dmgTo(t,a){const b=Math.min(t.block,a);t.block-=b;a-=b;t.hp=Math.max(0,t.hp-a);return[a,b]}
const setFx=(f,ev,extra)=>{f.fx={seq:((f.fx&&f.fx.seq)||0)+1,ev,...(extra||{})}};
// Куда можно сыграть карту: номера зон или 'me'. Пустой список — карта играется без цели.
function targetsOf(f,id){const c=CARDS[id];if(!c||!f)return[];const d=c.d;
 if(c.t==='atk'&&d.dmg){const a=zOpenT(f,'atk');return a.length?a:zOpenT(f,'def')}
 if(c.t==='def'&&d.block)return['me',...zOpenT(f,'def')];
 if(c.t==='skl')return zOpenT(f,'skl');
 return[]}

function startFight(i,k){const c=G.cells[i],h=act();c.seen=true;if(k==null)k=c.k;const F=FOES[k]||FOES[0];
 if(FEAR.has(k)||k===BOSS){const d=rep('v31')<=-2&&k===7?-2:-1;snAdd(h,d,null);log(h.name+': от этого зрелища стынет кровь, рассудок '+d+'.')}
 const near=G.heroes.filter(x=>x!==h&&here(x)&&dist(x.pos,i)<=1),allies=trustOf()<=-2?[]:near;
 const deck=deckOf(h).concat(allies.flatMap(x=>trustOf()>=2?[ARCH_ALLY[x.arch],ARCH_ALLY[x.arch]]:[ARCH_ALLY[x.arch]]).filter(Boolean));
 const ph=c.ez&&c.ez.k===k&&c.ez.p===2&&F.p2?2:1;const FP=ph===2?foeOf({k,ph}):F;
 const sv=c.ez&&c.ez.k===k&&(c.ez.p||1)===ph&&Array.isArray(c.ez.v)&&c.ez.v.length===FP.z.length?c.ez.v:null;
 const sc=foeScale(),zm=zmOf(FP,sc);
 const f={cell:i,k,ph,round:1,over:null,redo:false,ini:0,res:null,log:[],allies:allies.map(x=>x.name),exh:[],
  zm,am:+(sc.a*(F.boss?0.85:1)).toFixed(2),tl:sc.L,
  foe:{z:FP.z.map((Z,j)=>{const v=sv?Math.min(sv[j],zm[j]):zm[j];return{v,done:v<=0,c:0}}),st:ST0()},
  me:{draw:shuffle(deck),hand:[],disc:[],energy:PLAYS,block:0,st:ST0()}};
 if(ph===1&&F.boss&&h.title==='priest'){const j=F.z.findIndex(Z=>Z.n==='Сердце');if(j>=0){f.foe.z[j]={v:0,done:true};fl(f,'Жрец Тумана усыпляет зону «Сердце».')}}
 if(ph===1&&F.boss&&hasKey(h)){const j=F.z.findIndex(Z=>Z.n==='Печати');if(j>=0){f.foe.z[j]={v:0,done:true};fl(f,'Ключ Спящего запечатывает зону «Печати».')}}
 if(eff(h,'cha')>=3)f.me.hand.push('parley');
 drawN(f,handSize(h)-f.me.hand.length);
 fl(f,'Снимите врагу здоровье: зоны атаки бьются уроном, зоны защиты продавливаются картами защиты. Приёмы сбивайте картами приёмов, пока не сработали.');if(F.p2)fl(f,'У этого врага две фазы.');
 if(allies.length)fl(f,'На подмогу пришли: '+allies.map(x=>x.name).join(', ')+'.');else if(near.length)fl(f,near.map(x=>x.name).join(', ')+(near.length>1?' рядом, но не спешат':' рядом, но не спешит')+' на помощь: в отряде трещина.');
 setFx(f,[],{deal:1,intro:1});
 G.fight=f;G.enc=null;UI.hideFight=null;UI.csel=null;UI.aim=null;commit();render()}

function winFight(f,h,ev,at){const c=G.cells[f.cell];f.over='win';delete c.ez;
 if(foeOf(f).boss){const chips=apply(h,{xp:6});chips.unshift({t:'Страж повержен',c:'s'});f.res={chips};G.over='win';
  fl(f,'Страж рассыпается. Колосс открывает глаза, туман уходит в землю, и дорога домой ясна.');log(h.name+' побеждает Стража Спящего Колосса!')}
 else{const z=DNG[f.k]||DNG[0];const chips=apply(h,{xp:z.xp,gold:z.g});c.done=true;
  if(f.fr)chips.push(...apply(h,f.fr));
  for(const k of f.wkw||[]){G.kw=G.kw||[];if(!G.kw.includes(k)){G.kw.push(k);chips.push({t:'Кодовое слово: '+KW[k],c:'s'})}}
  const pool=shuffle([...(LOOT[f.k]||[]),...LOOT_ANY]).slice(0,3).map(x=>({l:x.l,r:{...x.r},open:0,took:0}));
  f.res={chips,loot:pool,n:(skillOf(h,'surv')>=2?2:1)+(h.title==='hunter'?1:0)};fl(f,'Победа! Все зоны закрыты. Обыщите место боя.');log(h.name+' побеждает: '+encFor(f.cell).title+'.')}
 ev.push({t:'win',who:'foe',d:at+250})}
function closeZone(f,j,ev,at){const z=f.foe.z[j];if(z.done)return;z.done=true;z.v=0;ev.push({t:'close',who:'z'+j,d:at});fl(f,'Зона «'+foeOf(f).z[j].n+'» закрыта.')}
// урон зоне с очками (атака/защита); у зоны приёма очков нет
function hurtZone(f,j,v,ev,at,kind){const z=f.foe.z[j],Z=foeOf(f).z[j];if(!z||z.done||Z.t==='skl'||v<=0)return 0;const l=Math.min(z.v,v);z.v-=l;
 ev.push({t:'dmg',who:'z'+j,v:l,b:0,k:kind||'',d:at});if(z.v<=0)closeZone(f,j,ev,at+180);return l}

function cardDmg(c,f,h){const d=c.d;if(!d.dmg)return 0;let base=d.dmg;if(d.if&&d.if.dmg&&f&&f.foe.st[d.if.st]>0)base+=d.if.dmg;if(d.pst&&f)base+=d.pst*foeStatusCount(f);return atkVal(f,h,base)}
function playCard(k,tg,boost){const f=G.fight,h=act();if(!f||f.over||!(f.me.energy>0))return;const id=f.me.hand[k],c0=CARDS[id];if(!c0)return;
 boost=!!boost&&(h.sta||0)>=boostCost(c0);const c={...c0,d:heroD(boost?boostD(c0.d):c0.d,h)};
 const tl=targetsOf(f,id);if(tl.length){if(!tl.includes(tg))tg=tl[0]}else tg=null;
 f.me.energy--;if(boost)h.sta-=boostCost(c0);f.me.hand.splice(k,1);if(c.x)f.exh.push(id);else f.me.disc.push(id);
 const d=c.d,p=[],ev=[],fo=f.foe,me=f.me,F=foeOf(f),cond=d.if&&fo.st[d.if.st]>0,zi=typeof tg==='number'?tg:-1,zn=zi>=0?'«'+F.z[zi].n+'»':'';let t=0;
 if(d.dmg){const per=cardDmg(c,f,h);let tot=0;
  if(zi>=0){for(let n=0;n<(d.hits||1)&&!fo.z[zi].done;n++){tot+=hurtZone(f,zi,per,ev,t);t+=170}p.push(tot+' урона по '+zn)}
  else p.push('бить некуда')}
 const b=(d.block||0)+(cond&&d.if.block||0);
 if(b){if(c.t==='def'&&zi>=0){const l=hurtZone(f,zi,zoneBlk(f,b),ev,0,'press');p.push(zn+' прижата на '+l)}
  else{me.block+=b;p.push('+'+b+' брони');ev.push({t:'blk',who:'me',v:b,d:0})}}
 if(c.t==='skl'&&zi>=0&&!fo.z[zi].done){fo.z[zi].v--;fo.z[zi].c=Math.max(0,(fo.z[zi].c||0)-1);ev.push({t:'tick',who:'z'+zi,d:60});p.push('приём '+zn+' сбит');if(fo.z[zi].v<=0)closeZone(f,zi,ev,240)}
 if(d.keep){me.st.keep=1;p.push('броня останется');ev.push({t:'st',who:'me',k:'броня держится',d:120})}
 if(d.heal){const b0=h.hp;h.hp=Math.min(hpMax(h),h.hp+d.heal);p.push('+'+(h.hp-b0)+' здоровья');ev.push({t:'heal',who:'me',v:h.hp-b0,d:0})}
 for(const[k2,n]of [['fury','ярость'],['thorns','шипы'],['regen','регенерация']])if(d[k2]){me.st[k2]+=d[k2];p.push(n+' +'+d[k2]);ev.push({t:'st',who:'me',k:n+' +'+d[k2],d:120})}
 for(const[k2,n]of [['weak','ослаблен'],['vuln','уязвим'],['poison','яд'],['bleed','кровотечение'],['stun','оглушён']])if(d[k2]){fo.st[k2]+=d[k2];p.push('враг: '+n);ev.push({t:'st',who:'foe',k:n+(k2==='stun'?'':' '+d[k2]),d:t+80})}
 if(d.en){me.energy++;p.push('+1 розыгрыш')}
 if(boost)ev.push({t:'st',who:'me',k:'усиление!',d:0});
 const dr=(d.draw||0)+(cond&&d.if.draw||0);if(dr)drawN(f,dr);
 fl(f,(boost?'Усилено! ':'')+c.n+': '+(p.join(', ')||'готово')+(c.x?'. Карта сгорела.':'.'));
 if(allClosed(f))foeDown(f,h,ev,t+200);
 setFx(f,ev,{card:id,tgt:zi>=0?'z'+zi:tg==='me'||!FOE_ST.some(s=>d[s])?'me':'foe'});
 commit();render()}

// ход врага: каждая открытая зона делает своё действие
function endRound(){const f=G.fight,h=act();if(!f||f.over)return;const fo=f.foe,me=f.me,F=foeOf(f),ev=[];let t=0;UI.csel=null;
 if(fo.st.poison){const hz=fo.z.map((z,j)=>!z.done&&F.z[j].t!=='skl'?j:-1).filter(j=>j>=0).sort((a,b)=>fo.z[a].v-fo.z[b].v);
  if(hz.length){const l=hurtZone(f,hz[0],fo.st.poison,ev,0,'poison');fl(f,'Яд разъедает «'+F.z[hz[0]].n+'»: '+l+'.');t=380}fo.st.poison--}
 if(allClosed(f)){foeDown(f,h,ev,t);setFx(f,ev);commit();render();return}
 if(fo.st.stun){fo.st.stun--;fl(f,'Враг оглушён и пропускает ход.');ev.push({t:'st',who:'foe',k:'пропускает ход',d:t+100});t+=500}
 else{let got=0,back=0;
  fo.z.forEach((z,j)=>{if(z.done||h.hp<=0)return;const Zj=F.z[j],w='z'+j;let a=Zj.act;
   if(Zj.t==='skl'){z.c=(z.c||0)+1;if(z.c<ULT_CD){ev.push({t:'st',who:w,k:'готовит: '+z.c+'/'+ULT_CD,d:t});t+=200;return}
    z.c=0;a=Zj.ult||Zj.act;ev.push({t:'ult',who:w,k:(Zj.ult&&Zj.ult.n||Zj.n).slice(0,30),d:t});t+=650;fl(f,'Приём «'+Zj.n+'» срабатывает: '+(Zj.ult&&Zj.ult.n||'')+'!');
    if(a.sn){snAdd(h,a.sn,null);ev.push({t:'st',who:'me',k:'рассудок '+a.sn,d:t})}
    if(a.heal){fo.z.forEach((x,q)=>{if(x.done||F.z[q].t==='skl')return;const b0=x.v;x.v=Math.min(zMaxF(f,q),b0+Math.round(a.heal*(f.am||1)));if(x.v>b0)ev.push({t:'heal',who:'z'+q,v:x.v-b0,d:t})});a={...a,heal:0}}}
   ev.push({t:'lunge',who:w,d:t});t+=260;
   if(a.atk)for(let n=0;n<(a.hits||1)&&!z.done&&h.hp>0;n++){const tg={hp:h.hp,block:me.block};const[lost,b]=dmgTo(tg,foeHit(f,a.atk));got+=lost;h.hp=tg.hp;me.block=tg.block;ev.push({t:'dmg',who:'me',v:lost,b,d:t});
    if(me.st.thorns)back+=hurtZone(f,j,me.st.thorns,ev,t+120,'thorns');
    if(fo.st.bleed)back+=hurtZone(f,j,fo.st.bleed,ev,t+160,'bleed');t+=240}
   if(a.weak){me.st.weak+=a.weak;ev.push({t:'st',who:'me',k:'ослаблен',d:t})}
   if(a.vuln){me.st.vuln+=a.vuln;ev.push({t:'st',who:'me',k:'уязвим',d:t})}
   if(a.heal){const hz=fo.z.map((x,q)=>!x.done&&F.z[q].t!=='skl'&&x.v<zMaxF(f,q)?q:-1).filter(q=>q>=0).sort((p,q)=>(zMaxF(f,q)-fo.z[q].v)-(zMaxF(f,p)-fo.z[p].v));
    if(hz.length){const q=hz[0],b0=fo.z[q].v;fo.z[q].v=Math.min(zMaxF(f,q),b0+Math.round(a.heal*(f.am||1)));ev.push({t:'heal',who:'z'+q,v:fo.z[q].v-b0,d:t})}}
   t+=120});
  t+=200;fl(f,'Ход врага: вы теряете '+got+' здоровья'+(back?', зоны получают '+back+' в ответ':'')+'.')}
 if(me.st.regen&&h.hp>0){const b=h.hp;h.hp=Math.min(hpMax(h),h.hp+me.st.regen);me.st.regen--;if(h.hp>b){fl(f,'Регенерация: +'+(h.hp-b)+' здоровья.');ev.push({t:'heal',who:'me',v:h.hp-b,d:t});t+=200}}
 for(const s of ['weak','vuln']){if(fo.st[s])fo.st[s]--;if(me.st[s])me.st[s]--}
 if(fo.st.bleed)fo.st.bleed--;
 if(allClosed(f)){foeDown(f,h,ev,t);setFx(f,ev);commit();render();return}
 if(h.hp<=0){f.over='lose';fightLost(f,h);f.res={chips:[{t:'Вы без сил',c:'b'}]};fl(f,'Вы теряете силы.');ev.push({t:'lose',who:'me',d:t+200});setFx(f,ev);commit();render();return}
 f.round++;if(me.st.keep)me.st.keep=0;else me.block=0;me.disc.push(...me.hand);me.hand=[];me.energy=PLAYS;f.redo=false;drawN(f,handSize(h));
 setFx(f,ev,{deal:1,dealAt:t+100});commit();render()}

function takeLoot(k){const f=G.fight,h=act();if(!f||f.over!=='win'||!f.res||!f.res.loot)return;const L=f.res.loot[k];if(!L||L.open||!(f.res.n>0))return;
 L.open=1;L.took=1;f.res.n--;const ch=apply(h,L.r);f.res.chips.push(...ch.map(c=>({...c,t:'Добыча: '+c.t})));
 if(f.res.n<=0)f.res.loot.forEach(x=>x.open=1);log(h.name+' забирает добычу: '+L.l+'.');setFx(f,[{t:'st',who:'me',k:L.l,d:0}]);commit();render()}
function lootHTML(f,mine){const R=f.res;if(!R||!R.loot)return'';
 return(mine&&R.n>0?tipHTML('loot'):'')+`<h3 class="h3">Добыча${R.n>0?` · можно взять ${R.n}`:''}</h3><div class="loot">${R.loot.map((L,k)=>L.open?`<div class="lc ${L.took?'took':'miss'}"><svg><use href="#${L.took?'i-check':'i-art'}"/></svg><b>${esc(L.l)}</b><span class="small">${L.took?'взято':'осталось'}</span></div>`
  :`<button class="lc back" ${mine&&R.n>0?`data-a="loot" data-k="${k}"`:'disabled'} aria-label="Закрытая находка ${k+1}"><svg><use href="#i-riddle"/></svg><b>Обыскать</b></button>`).join('')}</div>`}
function redoHand(){const f=G.fight,h=act();if(!f||f.over||f.redo||eff(h,'mind')<3)return;UI.csel=null;const n=f.me.hand.length;f.me.disc.push(...f.me.hand);f.me.hand=[];drawN(f,n);f.redo=true;fl(f,'Вы пересдаёте руку.');setFx(f,[],{deal:1});commit();render()}
function iniFight(){const f=G.fight,h=act();if(!f||f.over||f.ini===f.round||!(h.ini>0))return;h.ini--;f.ini=f.round;f.me.energy++;fl(f,'Инициатива: +1 розыгрыш.');setFx(f,[{t:'st',who:'me',k:'+1 розыгрыш',d:0}]);commit();render()}
const saveZones=f=>{G.cells[f.cell].ez={k:f.k,p:f.ph===2?2:1,v:f.foe.z.map(z=>z.done?0:z.v)}};
function fleeFight(){const f=G.fight,h=act();if(!f||f.over)return;saveZones(f);h.pos=h.prev;G.fight=null;UI.csel=null;log(h.name+' отступает из боя.');actDone()}
function fightNext(more){const f=G.fight,h=act();if(!f||!f.over)return;UI.csel=null;
 if(f.over==='lose'){saveZones(f);h.pos=h.prev}
 G.fight=null;checkDown(h);
 if(G.over==='win'){endGame('win');return}
 if(more&&f.over==='win'&&h.ini>0){h.ini--;G.ph={s:'move',noX:0};log(h.name+' тратит инициативу и действует снова.');commit();render();return}
 actDone()}

const FX_T=['dmg','blk','heal','st','lunge','win','lose','close','tick','phase','ult'];
function cleanFight(f){if(!f||typeof f!=='object')return null;
 const cards=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&CARDS[x]).slice(0,60):[];
 const st=o=>{o=o&&typeof o==='object'?o:{};const r=ST0();for(const k in r)r[k]=int(o[k],0,99,0);return r};
 const fo=f.foe||{},me=f.me||{},fx=f.fx&&typeof f.fx==='object'?f.fx:null,k=int(f.k,0,FOES.length-1,0),ph=f.ph===2&&FOES[k].p2?2:1,F=foeOf({k,ph});
 const zs=Array.isArray(fo.z)?fo.z:[];
 const who=w=>typeof w==='string'&&/^(me|foe|z[0-3])$/.test(w)?w:'me';
 return{ph,talk:int(f.talk,0,9,0),cell:int(f.cell,0,W*H-1,0),k,round:int(f.round,1,999,1),over:f.over==='win'||f.over==='lose'?f.over:null,redo:!!f.redo,ini:int(f.ini,0,999,0),exh:cards(f.exh),
  fr:f.fr&&typeof f.fr==='object'?(()=>{const r=f.fr,o={};for(const k of ['gold','xp','hp'])if(r[k])o[k]=int(r[k],-20,20,0);if(typeof r.item==='string'&&(IT[r.item]||r.item==='c'||r.item==='r'))o.item=r.item;return o})():null,wkw:(Array.isArray(f.wkw)?f.wkw:[]).filter(k=>KW[k]),
  allies:(Array.isArray(f.allies)?f.allies:[]).slice(0,3).map(s=>String(s).slice(0,18)),ast:(Array.isArray(f.ast)?f.ast:[]).slice(0,3).map(s=>String(s).slice(0,18)),log:(Array.isArray(f.log)?f.log:[]).slice(0,4).map(s=>String(s).slice(0,200)),
  res:f.res&&Array.isArray(f.res.chips)?{chips:f.res.chips.slice(0,14).map(c=>({t:String(c&&c.t||'').slice(0,80),c:['g','b','s'].includes(c&&c.c)?c.c:''})),peace:f.res.peace?1:0,n:int(f.res.n,0,3,0),
   loot:Array.isArray(f.res.loot)?f.res.loot.slice(0,3).map(L=>{const r=L&&L.r||{},o={};for(const k of ['gold','xp','hp'])if(r[k])o[k]=int(r[k],-20,20,0);if(typeof r.item==='string'&&(IT[r.item]||r.item==='c'||r.item==='r'))o.item=r.item;return{l:String(L&&L.l||'').slice(0,40),r:o,open:L&&L.open?1:0,took:L&&L.took?1:0}}):undefined}:null,
  zm:F.z.map((Z,j)=>int(Array.isArray(f.zm)?f.zm[j]:zMax(Z),1,999,zMax(Z))),am:Math.max(.5,Math.min(4,+f.am||1)),el:f.el?1:0,tl:int(f.tl,1,20,1),
  foe:{z:F.z.map((Z,j)=>{const z=zs[j]||{},mx=int(Array.isArray(f.zm)?f.zm[j]:zMax(Z),1,999,zMax(Z)),v=int(z.v,0,mx,mx);return{v,done:!!z.done||v<=0,c:int(z.c,0,ULT_CD,0)}}),st:st(fo.st)},
  me:{draw:cards(me.draw),hand:cards(me.hand),disc:cards(me.disc),energy:int(me.energy,0,30,0),block:int(me.block,0,999,0),st:st(me.st)},
  fx:fx?{seq:int(fx.seq,0,1e6,0),card:CARDS[fx.card]?fx.card:null,tgt:who(fx.tgt),deal:!!fx.deal,dealAt:int(fx.dealAt,0,9000,0),intro:!!fx.intro,
   ev:(Array.isArray(fx.ev)?fx.ev:[]).slice(0,40).filter(e=>e&&FX_T.includes(e.t)).map(e=>({t:e.t,who:who(e.who),v:int(e.v,0,999,0),b:int(e.b,0,999,0),d:int(e.d,0,9000,0),k:typeof e.k==='string'?e.k.slice(0,30):''}))}:null}}

/* ---------- поле боя и карты ---------- */
const ST_N={weak:'ослаблен',vuln:'уязвим',poison:'яд',bleed:'кровотечение',stun:'оглушён',fury:'ярость',thorns:'шипы',regen:'регенерация',keep:'броня держится'};
const GOOD_ST=['fury','thorns','regen','keep'];
const stPills=o=>Object.keys(ST_N).map(k=>o[k]?`<span class="stp ${GOOD_ST.includes(k)?'g':'b'} s-${k}">${ST_N[k]}${k==='keep'?'':' '+o[k]}</span>`:'').join('');
function cardFx(c,h,f){const d=heroD(c.d,h),p=[];c={...c,d};
 if(d.dmg)p.push(cardDmg(c,f,h)+' урона'+(d.hits>1?' ×'+d.hits:''));
 if(d.block)p.push(d.block+' брони');if(d.keep)p.push('броня останется на след. раунд');if(d.heal)p.push('лечение '+d.heal);
 if(d.fury)p.push('ярость +'+d.fury);if(d.thorns)p.push('шипы '+d.thorns);if(d.regen)p.push('регенерация '+d.regen);
 if(d.weak)p.push('ослабить '+d.weak);if(d.vuln)p.push('уязвимость '+d.vuln);if(d.poison)p.push('яд '+d.poison);if(d.bleed)p.push('кровотечение '+d.bleed);if(d.stun)p.push('оглушить');
 if(d.en)p.push('+1 розыгрыш');if(d.draw)p.push('взять '+d.draw);
 if(d.if)p.push('если враг '+ST_N[d.if.st]+': '+(d.if.dmg?'+'+d.if.dmg+' урона':d.if.draw?'взять ещё '+d.if.draw:'+'+d.if.block+' брони'));
 if(d.pst)p.push('+'+d.pst+' урона за каждый статус врага');
 if(c.t==='skl')p.push('сбивает приём врага');
 if(c.x)p.push('сгорает');return p.join(', ')}
function cardHTML(id,k,h,f,can,sel){const c=CARDS[id],fx=cardFx(c,h,f),ok=can&&f&&f.me.energy>0;
 const fb=c.it?` data-fb="${AP}item-${c.it}.webp"`:c.ally?` data-fb="${AP}arch-${c.ally}.webp"`:c.art?` data-fb="${AP}card-${c.art}.webp"`:'';
 const art=`<span class="cartw"><svg><use href="#${ZT[c.t][1]}"/></svg><img class="cart" src="${AP}card-${id}.webp"${fb} alt="" loading="lazy" decoding="async"></span>`;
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
 const lab=`${Z.n}, ${T[0].toLowerCase()}: ${z.done?'закрыта':(Z.t==='skl'?'чтобы сорвать совсем, нужно ещё '+z.v+' карт приёма':'осталось '+z.v)+'. Закрывается '+T[2]+'. В ход врага: '+zoneActText(f,j)}`;
 return`<div class="zone z-${Z.t} ${z.done?'done':''} ${tg?'tgt':''} ${aim?'aim':''}" id="u-z${j}" ${click&&!z.done?`data-a="ztarget" data-z="${j}" role="button" tabindex="0"`:''} aria-label="${esc(lab)}${aim?'. Выбрана целью':''}">${aim?'<span class="zaim" aria-hidden="true"></span>':''}
  <span class="zh"><svg><use href="#${T[1]}"/></svg>${esc(Z.n)}</span>${meter}
  <span class="zi">${z.done?'<b>закрыта</b>':f.foe.st.stun?'<b>пропуск</b>':zoneAct(f,j)}</span>${z.done?'<span class="zok"><svg><use href="#i-check"/></svg></span>':''}</div>`}
function unitHTML(who,name,img,fb,st,col2,big,bar,extra,tg,aim){return`<div class="unit ${who} ${big?'big':''} ${tg?'tgt':''} ${aim?'aim':''}" id="u-${who}" style="--hc:${col2}" ${tg?'data-a="ztarget" data-z="me" role="button" tabindex="0" aria-label="Цель: вы сами"':''}>
 ${extra||''}<div class="ti"><img src="${esc(img)}"${fb?` data-fb="${fb}"`:''} alt="" decoding="async">${st.blk?`<span class="ublk"><svg><use href="#i-quest"/></svg>${st.blk}</span>`:''}</div>
 <div class="un">${esc(name)}</div>${bar||''}<div class="usts">${stPills(st)}</div></div>`}
function curSel(f){const s=UI.csel;if(!s||!myTurn()||f.over||f.me.hand[s.k]!==s.id||!(f.me.energy>0))return null;const tl=targetsOf(f,s.id);const t=tl.includes(s.t)?s.t:defTarget(f,s.id);return{...s,tl,t}}
// панель выбранной карты: цель, «Сыграть», «Усилить»
function cactHTML(f,h,sel){const c=CARDS[sel.id],n=boostCost(c),can=(h.sta||0)>=n,F=foeOf(f),b=heroD(c.d,h).block||0;
 const tn=sel.t==='me'?'на себя':typeof sel.t==='number'?'цель: '+F.z[sel.t].n:'без цели';
 // карта защиты: явный выбор — закрыться самому или продавить щит врага
 const defPick=c.t==='def'&&sel.tl.length>1?`<div class="cpick">${sel.tl.map(t=>t==='me'?`<button class="btn sm ${sel.t==='me'?'on':''}" data-a="ztarget" data-z="me">🛡 Броня себе +${b}</button>`
  :`<button class="btn sm ${sel.t===t?'on':''}" data-a="ztarget" data-z="${t}">Продавить «${esc(F.z[t].n)}» −${zoneBlk(f,b)}</button>`).join('')}</div><div class="small mut">Броня себе гасит удары врага в этот ход. Продавить — ваш щит теснит его защиту и снимает ей здоровье, но вас не прикроет.</div>`
  :`<div class="small"><b>«${esc(c.n)}»</b> · ${esc(tn)}${sel.tl.length>1?' · нажмите на другую подсвеченную цель, чтобы сменить':''}</div>`;
 return`<div class="cact">${defPick}
  <div class="cact-b"><button class="btn pri" data-a="cplay">Сыграть</button><button class="btn boost" data-a="cboost" ${can?'':'disabled'}>Усилить ⚡${n}</button><button class="btn ghost" data-a="ccancel" aria-label="Отменить выбор">✕</button></div>
  <div class="small mut">Обычно: ${esc(cardFx(c,h,f))}.<br><b class="gold">С усилением</b> (−${n} выносливости из ${h.sta||0}, числа ×1,5, статусы +1): ${esc(cardFx({...c,d:boostD(c.d)},h,f))}.</div></div>`}
function fightHTML(){const f=G.fight,h=act(),mine=myTurn(),can=mine&&!f.over,F=foeOf(f),sel=curSel(f);
 const allies=(f.allies||[]).map(n=>G.heroes.find(x=>x.name===n)).filter(Boolean);
 const hp=Math.round(h.hp/hpMax(h)*100),shut=f.foe.z.filter(z=>z.done).length;
 const meBar=`<div class="ubar"><i class="lag" data-w="${hp}"></i><i class="now" style="width:${hp}%"></i><span>${h.hp}/${hpMax(h)}</span></div>`;
 const [fv,fm]=foeHp(f),fw=Math.round(fv/Math.max(1,fm)*100),F0=FOES[f.k]||FOES[0];
 const foeBar=`<div class="ubar fhp" title="Здоровье врага: сумма зон атаки и защиты"><i class="lag" data-w="${fw}"></i><i class="now" style="width:${fw}%"></i><span>${fv}/${fm}</span></div><div class="zcount">${F.boss?'Босс · ':''}${F0.p2?'фаза '+(f.ph===2?2:1)+' из 2':'здоровье врага'}</div>`;
 const stun=f.foe.st.stun&&!f.over?'<div class="intent3 st"><svg><use href="#i-event"/></svg><b>оглушён</b></div>':'';
 const selC=sel&&CARDS[sel.id];
 return`<div class="fight"><div class="bf ${F.boss?'boss':''} ${f.ph===2?'ph2':''}" style="background-image:linear-gradient(180deg,rgba(6,12,15,.2),rgba(6,12,15,.1) 30%,rgba(6,12,15,.92) 78%),url('${foeArt(f)}')"><div class="bf-floor" aria-hidden="true"></div>
  <div class="bf-top"><span class="tag" title="Сила врагов растёт со средним уровнем отряда">${F.boss?'Финал':F.qb?'Босс':'Бой'}${f.el?' · матёрый':''} · раунд ${f.round} · угроза ${f.tl||1}</span><b>${esc(foeTitle(f))}</b>${mine&&!f.over?'<button class="btn ghost flee" data-a="flee">Отступить</button>':''}</div>
  ${allies.map((a,j)=>`<div class="ally" style="--hc:${col(a.color)};--j:${j}" title="Подмога: ${esc(a.name)}"><img src="${esc(portraitSrc(a))}" data-fb="${AP}arch-${a.arch}.webp" alt=""></div>`).join('')}
  ${unitHTML('me',h.name,portraitSrc(h),AP+'arch-'+h.arch+'.webp',{...f.me.st,blk:f.me.block},col(h.color),0,meBar,'',sel&&sel.tl.includes('me'),sel&&sel.t==='me')}
  ${unitHTML('foe',foeTitle(f),foeArt(f),'',f.foe.st,'#ff6b4a',1,foeBar,stun,false)}
  ${mine&&!f.over?tipHTML(sel&&selC.t==='def'?'csel':'fight'):''}
  <div class="zones" style="--n:${F.z.length}">${F.z.map((Z,j)=>zoneHTML(f,j,sel&&sel.tl.includes(j),sel?sel.t===j:UI.aim===j&&!f.foe.z[j].done,can)).join('')}</div>
 </div>${f.over?'':`<div class="zleg small"><span class="za">Атака — бейте уроном</span><span class="zd">Защита — давите картами защиты</span><span class="zs">Приём — сбивайте картами приёмов, пока не сработал</span></div>`}
 ${f.over?`<div class="fres"><h3 class="h3">${f.over==='win'?(F.boss?'Врата открыты':f.res&&f.res.peace?'Мир':'Победа'):'Вы без сил'}</h3><p class="small mut">${esc(f.log[0]||'')}</p><div class="chips">${(f.res?f.res.chips:[]).map(c=>`<span class="chip ${c.c}">${esc(c.t)}</span>`).join('')}</div>${f.over==='win'?lootHTML(f,mine):''}
  ${mine?`<div class="ctl2"><button class="btn pri" data-a="fnext">${F.boss&&f.over==='win'?'Завершить экспедицию':'Дальше'}</button>${f.over==='win'&&!F.boss&&(h.ini||0)>0?'<button class="btn" data-a="fmore">Ещё действие · −1 инициатива</button>':''}</div>`:`<p class="small mut">Ждём, пока ${esc(h.name)} продолжит.</p>`}</div>`
 :`<div class="fbar"><div class="en" aria-label="Розыгрышей осталось: ${f.me.energy}" title="Розыгрыши">${'<span></span>'.repeat(Math.min(f.me.energy,4))}<b>${f.me.energy}</b></div>
   <div class="sta" aria-label="Выносливость ${h.sta||0} из ${staMax(h)}" title="Выносливость: тратится на усиление, возвращается отдыхом">⚡<b>${h.sta||0}</b>/${staMax(h)}</div>
   ${mine&&(h.ini||0)>0&&f.ini!==f.round?`<button class="btn sm" data-a="fini" aria-label="Потратить инициативу: +1 розыгрыш">+1 розыгрыш ${iniDots(h)}</button>`:''}${mine&&eff(h,'mind')>=3&&!f.redo?'<button class="btn sm" data-a="redo">Пересдать</button>':''}${mine&&canTalk(f)&&f.me.energy>0?`<button class="btn sm talkb" data-a="ftalk" title="Розыгрыш на разговор: Обаяние + Убеждение + кубик против сложности. Нужно удач: ${talkNeed(f)}">Говорить ${f.talk||0}/${talkNeed(f)} · ${Math.round(Math.max(0,Math.min(6,7-(talkDc(f)-talkB(f,h))))/6*100)}%</button>`:''}
   <span class="small mut decks">колода ${f.me.draw.length} · сброс ${f.me.disc.length}${f.exh.length?' · сгорело '+f.exh.length:''}</span></div>
  ${sel?cactHTML(f,h,sel):`<p class="flog">${f.me.energy>0?esc(f.log[0]||''):'Розыгрыши кончились — нажмите «Конец хода».'}</p>`}
  <div class="hand2 fhand">${f.me.hand.map((id,k)=>cardHTML(id,k,h,f,can,sel&&sel.k===k)).join('')||'<p class="mut">Рука пуста.</p>'}</div>
  ${mine&&!sel?`<div class="ctl2 fctl"><button class="btn pri" data-a="endround">Конец хода</button></div>`:mine?''
  :`${assistHTML(f)}<div class="ctl2"><span class="small mut" style="flex:1">Сражается ${esc(h.name)}.${online()&&!myAlly(f)&&G.heroes.some(x=>x.pid===NET.pid)?' Стойте на соседней клетке — и сможете помогать в бою.':''}</span><button class="btn" data-a="hidefight">Смотреть карту</button></div>`}`}</div>`}

/* ---------- анимации боя ---------- */
function fxOne(e){const u=document.getElementById('u-'+e.who);if(!u)return;
 const pop=(txt,cls)=>{const s=document.createElement('span');s.className='pop '+cls;s.textContent=txt;s.style.setProperty('--x',(Math.random()*30-15).toFixed(0)+'px');u.appendChild(s);setTimeout(()=>s.remove(),1200)};
 const replay=c=>{u.classList.remove(c);void u.offsetWidth;u.classList.add(c)};
 if(e.t==='dmg'){if(e.v>0){pop('−'+e.v,e.k||'dmg');replay('hit')}if(e.b>0)pop('блок '+e.b,'blk')}
 else if(e.t==='blk'){pop('+'+e.v+' броня','blk');replay('shield')}
 else if(e.t==='heal'){if(e.v>0)pop('+'+e.v,'heal');replay('glow')}
 else if(e.t==='st'){pop(e.k,'stt');replay('glow')}
 else if(e.t==='tick'){pop('приём!','stt');replay('hit')}
 else if(e.t==='close'){replay('sealed')}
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
 if(fresh&&f.fx.intro){document.querySelector('#u-foe')?.classList.add('enter');document.querySelector('#u-me')?.classList.add('enter');document.querySelectorAll('.zone').forEach((z,i)=>{z.style.animationDelay=(250+i*120)+'ms';z.classList.add('enter')})}
 let lead=0;
 if(UI.fly&&f.fx.card){const r=UI.fly,tg=document.getElementById('u-'+f.fx.tgt);UI.fly=null;
  if(tg){const g=document.createElement('div');g.className='flycard';g.innerHTML=r.html;Object.assign(g.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});document.body.appendChild(g);
   const t=(tg.querySelector('.ti')||tg).getBoundingClientRect();
   g.animate([{transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},{transform:`translate(${(t.left+t.width/2-r.x-r.w/2).toFixed(0)}px,${(t.top+t.height/2-r.y-r.h/2).toFixed(0)}px) scale(.3) rotate(${f.fx.tgt==='me'?-10:14}deg)`,opacity:.15}],{duration:360,easing:'cubic-bezier(.5,0,.7,1)'}).onfinish=()=>g.remove();lead=300}}
 else if(f.fx.card&&!myTurn())lead=150;
 for(const e of f.fx.ev)setTimeout(()=>fxOne(e),lead+(e.d||0));
 const moved=new Set(f.fx.ev.filter(e=>e.t==='dmg'||e.t==='heal').map(e=>e.who));
 document.querySelectorAll('.unit,.zone').forEach(u=>{const b=u.querySelector('.ubar .lag');if(b&&!moved.has(u.id.slice(2)))b.style.width=b.dataset.w+'%'});
 if(f.fx.deal){const hd=document.querySelector('.fhand');if(hd)hd.scrollLeft=0}
 if(f.fx.deal)document.querySelectorAll('.hand2 .card2').forEach((c,i)=>{c.style.animationDelay=((f.fx.dealAt||0)+i*70)+'ms';c.classList.add('deal')})}
function deckLine(h){const n={};deckOf(h).forEach(id=>n[id]=(n[id]||0)+1);const ids=Object.keys(n);
 return`<h3 class="h3">Колода боя · ${deckOf(h).length} карт</h3><div class="hand2 mini">${ids.map(id=>cardHTML(id,0,h,null,false).replace('<b>',n[id]>1?`<span class="cn">×${n[id]}</span><b>`:'<b>')).join('')}</div>
 <p class="small mut">В бою в руке 3 карты, за раунд разыгрываются 2. Любую карту можно усилить за выносливость (⚡ на карте), выносливость возвращается отдыхом. Здоровье врага — его зоны атаки и защиты: атаку бьют уроном, защиту продавливают картами защиты. Приём врага копится три хода и срабатывает мощным ударом; карты приёмов сбивают его. Колоду собирают призвание, вещи и посвящение.${eff(h,'agi')>=3?' Ловкость 3+: +1 к выносливости.':''}${eff(h,'mind')>=3?' Разум 3+: раз за раунд можно пересдать руку.':''}${eff(h,'cha')>=3?' Обаяние 3+: бой начинается с «Переговоров» в руке.':''}${strB(h)?' Сила '+eff(h,'str')+': урон +'+strB(h)+'.':''}${statB(h,'agi')?' Ловкость: броня +'+statB(h,'agi')+'.':''}${statB(h,'mind')?' Разум: яд и кровотечение +'+statB(h,'mind')+'.':''}${statB(h,'cha')?' Обаяние: лечение +'+statB(h,'cha')+'.':''}</p>`}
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
function talkFight(){const f=G.fight,h=act();if(!canTalk(f)||!(f.me.energy>0))return;UI.csel=null;f.me.energy--;
 const T=TALK_T[TALKF[f.k]],roll=1+Math.floor(Math.random()*6),v=roll+talkB(f,h),dc=talkDc(f);
 if(v>=dc){f.talk=(f.talk||0)+1;f.foe.st.weak=(f.foe.st.weak||0)+1;fl(f,'Кубик '+roll+', итог '+v+' из '+dc+'. '+T[0]+' ('+f.talk+' из '+talkNeed(f)+')');if(f.talk>=talkNeed(f))peaceFight(f,h,T[2])}
 else{snAdd(h,-1,null);fl(f,'Кубик '+roll+', итог '+v+' из '+dc+'. '+T[1]+' Рассудок −1.')}
 commit();render()}
function peaceFight(f,h,x){const c=G.cells[f.cell],z=DNG[f.k]||DNG[0],type=TALKF[f.k];f.over='win';delete c.ez;c.done=true;
 const chips=apply(h,{xp:z.xp+1});chips.unshift({t:'Мирный исход',c:'s'});if(f.fr)chips.push(...apply(h,{...f.fr,item:undefined,gold:0}));
 for(const k of f.wkw||[]){G.kw=G.kw||[];if(!G.kw.includes(k)){G.kw.push(k);chips.push({t:'Кодовое слово: '+KW[k],c:'s'})}}
 repAdd(type==='human'?{set:1}:{v31:1},chips);
 if(type!=='human'&&G.plot&&!G.plot.tp){G.plot.tp=1;pgAdd(h,chips)}
 f.res={chips,peace:1};fl(f,x);log(h.name+' заканчивает бой миром: '+encFor(f.cell).title+'.')}
/* ---------- общий бой по сети ---------- */
// Товарищ на соседней клетке раз в раунд разыгрывает со своего телефона одну карту своего призвания.
// Его телефон шлёт сообщение в комнату, а применяет его телефон ходящего: состояние боя меняет только он.
const assistCards=h=>(ARCH_CARDS[h.arch]||[]).filter(id=>CARDS[id]);
const myAlly=f=>{if(!online()||!f)return null;const me=G.heroes.find(x=>x.pid===NET.pid);return me&&me!==act()&&(f.allies||[]).includes(me.name)?me:null};
const assisted=(f,h)=>(f.ast||[]).includes(h.name);
function assistSend(id){const f=G.fight,me=myAlly(f);if(!me||f.over||assisted(f,me)||!assistCards(me).includes(id))return;
 wsSend({t:'assist',card:id,round:f.round});UI.astSent=f.cell+':'+f.round;toast('Карта отправлена в бой');render()}
function assistApply(pid,id,round){const f=G.fight;if(!f||f.over||!myTurn()||round!==f.round)return;const ally=G.heroes.find(x=>x.pid===pid);
 if(!ally||!(f.allies||[]).includes(ally.name)||assisted(f,ally)||!assistCards(ally).includes(id))return;
 f.ast=[...(f.ast||[]),ally.name];f.me.hand.push(id);f.me.energy++;if(trustOf()>=2)f.me.energy++;stat(ally,'help');if(f.ast.length===1)trustAdd(1,ally.name+' помогает в бою');const k=f.me.hand.length-1,tg=defTarget(f,id);
 playCard(k,tg,false);const j=f.me.disc.lastIndexOf(id);if(j>=0)f.me.disc.splice(j,1);
 fl(f,ally.name+' помогает: «'+CARDS[id].n+'».');log(ally.name+' помогает в бою картой «'+CARDS[id].n+'».');commit();render()}
function assistHTML(f){const me=myAlly(f);if(!me||f.over)return'';const sent=assisted(f,me)||UI.astSent===f.cell+':'+f.round;
 return`<div class="assist"><b>Помочь в бою</b> <span class="small mut">${sent?'Вы уже помогли в этом раунде.':'Раз в раунд — одна карта вашего призвания.'}</span><div class="row">${assistCards(me).map(id=>`<button class="btn sm" data-a="assist" data-c="${id}" ${sent?'disabled':''}>${esc(CARDS[id].n)}</button>`).join('')}</div></div>`}
