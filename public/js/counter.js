// Туманный Компас — «Отпор»: отдача щита, парирование, ответы на чары и колоды против магов. Карты — PACK_CTR в pack.js (t_…).
// Отдача U.kin (0…KN.MAX) — копится, пока щит принимает удары: KN.HIT доля принятого, а с чар и стихийных ударов — KN.SPL. Держится между ходами. Видят и копят её только те, у кого в колоде есть карты отдачи.
// Парирование U.par: до следующего хода первый удар, который щит принял целиком, вернётся уроном par и сделает бившего уязвимым. U.prn → U.prd — «в прошлый раз парировал», это ищет «Рипост».
// Стойка ответа U.rsx: до следующего хода два ответа вместо одного и без потери заряда; в походе одна карта-ответ из руки срабатывает сама, когда враг бьёт.
// Молчание U.sln → U.sil: в свой следующий ход чары соперника дороже на 1. U.spc — сколько чар боец сыграл в последний свой ход.
// Ключи карт: ka даёт отдачу, kdm тратит всю отдачу (доля к урону), ktd при такой отдаче ещё карта и заряд, shx удваивает щит (не больше чем на shx), dsx щит после удара пропадает,
// par, rip урон после парирования, rsx, sil, cbr урон за каждое деление чужих кругов (и стирает их), afs урон, если соперник колдовал.
const KN={MAX:40,HIT:.5,SPL:1,SEAL:1.5,CTR:4,spl:0,e:0};
const b2kinCard=c=>!!(c&&(c.ka||c.kdm||c.ktd)),b2kinOn=U=>!!U&&!!U.hand&&[U.hand,U.draw,U.disc].some(L=>L.some(id=>b2kinCard(b2card(id))));
function b2kin(U,v,ev,w){if(!(v>0)||!U||U.dn||!b2kinOn(U))return;const a=U.kin||0;U.kin=Math.min(KN.MAX,a+Math.max(1,Math.round(v*(b2seal(U,'repel')?KN.SEAL:1))));if(U.kin>a)ev.push({w,t:'kin',v:U.kin-a})}
// враг из похода «колдует», если бьёт стихией, а не сталью
const b2mage=E=>!!E&&(E.hand?(E.spc||0)>0:!!E.mv&&E.el!=='steel');
// удар дошёл до бойца T: b принял щит, l потеряно здоровья
function b2took(S,T,b,l,ev,w,sk){if(!T.hand||!(b>0))return;const sp=S&&S.hand?KN.spl:S&&S.mv?S.el!=='steel':0;b2kin(T,b*(sp?KN.SPL:KN.HIT)/(sk>1?sk:1),ev,w);
 if(T.par&&!l&&S&&S.hp>0&&T.hp>0){const v=T.par,sw=S.hand?'h'+(S.ix||0):'e'+KN.e;T.par=0;T.prn=1;ev.push({w,t:'parry'});b2raw(S,S.hand?v:b2elm(S,v,'steel'),ev,sw);if(S.hp>0)b2add(S,'vuln',1,ev,sw)}}
{const base=b2hit;b2hit=function(S,T,v,ev,w,el){const s=T.sh,l=base(S,T,v,ev,w,el);b2took(S,T,s-T.sh,l,ev,w,KN.sk);return l}}
{const base=b2raw;b2raw=function(T,v,ev,w){const s=T.sh||0;base(T,v,ev,w);if(T.hand&&KN.spl&&s>T.sh)b2kin(T,(s-T.sh)*KN.SPL/(KN.sk>1?KN.sk:1),ev,w)}}
{const base=b2act;b2act=function(B,i){KN.e=i;KN.spl=0;KN.sk=B.sk||1;return base(B,i)}}
{const base=b2circle;b2circle=function(...a){const p=KN.spl;KN.spl=1;try{return base(...a)}finally{KN.spl=p}}}

/* ---------- числа карты ---------- */
{const base=b2effX;b2effX=function(B,U,c,o,bst){o=base(B,U,c,o,bst);const E=B.es[0],k=bst?B2.BST:1,L=B.d?1:1+.05*((B.L||1)-1);
 if(c.ka)o.ka=Math.ceil(c.ka*k);if(c.par)o.par=Math.round((c.par*k+b2stat(U,'str',c.c)+(b2seal(U,'repel')?3:0))*L);
 if(c.kdm&&U.kin)o.dmg+=Math.round(U.kin*c.kdm*L);if(c.rip&&U.prd){o.dmg+=Math.round(c.rip*L);o.son=1}
 if(c.ktd&&(U.kin||0)>=c.ktd){o.son=1;if(!U.de)o.en=(o.en||0)+1;if(!(U.dd>=B2STY[U.sty].dr))o.draw=(o.draw||0)+1}
 if(c.afs&&b2mage(E)){o.dmg+=Math.round(c.afs*L);o.son=1}
 if(c.cbr){const n=B.d?b2cirAll(E):b2mage(E)?2:0;if(n){o.dmg+=Math.round(c.cbr*n*L);o.son=1}}
 if(U.sil&&c.spl)o.c++;return o}}
/* ---------- что делает карта ---------- */
{const base=b2run;b2run=function(B,i,c,id,t,ev){const U=B.hs[i],w='h'+i,E=B.es[0],o=b2card(id)||{};KN.spl=o.spl?1:0;KN.sk=B.sk||1;if(o.spl)U.spc=(U.spc||0)+1;
 try{base(B,i,c,id,t,ev)}finally{KN.spl=0}
 if(c.kdm&&U.kin){U.kin=0;ev.push({w,t:'kout'})}if(c.dsx)U.sh=0;
 if(c.shx&&U.sh){const v=Math.min(b2sk(B,c.shx),U.sh);U.sh+=v;ev.push({w,t:'sh',v})}
 if(c.ka)b2kin(U,c.ka,ev,w);if(c.par){U.par=Math.max(U.par||0,c.par);ev.push({w,t:'pary'})}if(c.rsx){U.rsx=1;ev.push({w,t:'stance'})}
 if(c.sil){if(E.hand)E.sln=1;else if(E.hp>0)b2add(E,'weak',b2mage(E)?2:1,ev,'e0');ev.push({w:'e0',t:'sil'})}
 if(c.cbr&&E.hand&&b2cirAll(E)){E.cir={};ev.push({w:'e0',t:'uncir'})}}}
{const base=b2begin;b2begin=function(B,i,ev){const U=B.hs[i];U.prd=U.prn||0;U.sil=U.sln||0;U.par=U.prn=U.rsx=U.sln=U.spc=0;return base(B,i,ev)}}

/* ---------- стойка ответа в походе ---------- */
// враг бьёт героя j: какая карта-ответ из руки сработает и сколько урона пройдёт (cap). full — сколько прошло бы
function b2stance(B,j,E,M,ev,w){const H=B.hs[j];if(!H.rsx||H.rspn||H.hp<=0)return null;const full=b2val(E,H,b2fog(B,E,M.v)),sc=v=>Math.round(v*(1+.06*((B.L||1)-1))),mg=b2mage(E),big=M.i==='ult';let best=null;
 for(const id of new Set(H.hand)){const r=b2card(id);if(!r||!r.rsp)continue;const k=r.rsp,v=r.rv||0;let cap=full,hurt=0,heal=0,wd=0;
  if(k==='stop'||k==='take'||k==='void')cap=full*(big?.65:.45);else if(k==='cut')cap=full-sc(v);else if(k==='half')cap=full*.5;else if(k==='back'){hurt=full*v/100;cap=full-hurt}else if(k==='mirror'){hurt=full*(mg?.6:.4);cap=full-hurt}else if(k==='drink'){cap=full*.5;heal=full*(mg?.4:.25)}else{cap=full*2/3;if(k==='zap')hurt=sc(v);else wd=v}
  cap=Math.max(0,Math.round(cap));const val=full-cap+hurt*.7+heal*.8+wd*(wd+1)/2*.7;if(!best||val>best.val)best={id,cap,hurt:Math.round(hurt),heal:Math.round(heal),wd,val}}
 if(!best)return null;H.rspn=1;H.disc.push(...H.hand.splice(H.hand.indexOf(best.id),1));const lg=b2logNew(B,'rsp','h'+j,best.id),st=ev.length;ev.push({w:'h'+j,t:'resp',v:RSPS().indexOf(CARDS[best.id].base||best.id)});
 if(best.hurt)b2raw(E,b2elm(E,best.hurt,'steel'),ev,w);if(best.heal){const b=H.hp;H.hp=Math.min(H.max,H.hp+best.heal);if(H.hp>b)ev.push({w:'h'+j,t:'heal',v:H.hp-b})}if(best.wd&&E.hp>0)b2add(E,'wound',best.wd,ev,w);b2kin(H,KN.CTR,ev,'h'+j);b2logFill(B,lg,ev.slice(st));return best}
// чего стоят эти состояния для бота
const b2ctrV=(B,H)=>(H.kin||0)*.55+(H.par?H.par*.55+2:0)+(H.prn?5:0)+(H.rsx&&H.hand.some(id=>b2card(id).rsp)?9:0);

/* ---------- слова и значки ---------- */
{const base=b2words;b2words=function(c){let s=base(c);if(!c||c.sec||c.id==='_sec')return s;const p=[],D=UI.scr==='duel';
 if(c.ka)p.push('Отдача +'+c.ka+'.');if(c.kdm)p.push('Тратит всю отдачу: урон больше '+(c.kdm===1?'на столько же':'на '+Math.round(c.kdm*100)+'% от неё')+'.');if(c.ktd)p.push('Если отдачи '+c.ktd+' и больше — ещё карта и заряд. Отдача не тратится.');
 if(c.shx)p.push('Удваивает ваш щит, но не больше чем на '+c.shx+'.');if(c.dsx)p.push('Ваш щит после этого пропадает.');
 if(c.par)p.push('Парирование '+c.par+': если до вашего следующего хода щит целиком примет удар, бивший получит '+c.par+' урона и уязвимость.');if(c.rip)p.push('Если вы парировали с прошлого своего хода — ещё +'+c.rip+' урона.');
 if(c.rsx)p.push('Стойка до вашего следующего хода: в дуэли можно ответить дважды и не терять заряд; в походе карта-ответ из руки сама сработает на удар врага.');
 if(c.sil)p.push(D?'В следующий ход чары соперника дороже на 1.':'В дуэли чары соперника на ход дороже на 1. В походе ослабляет врага на 1, а бьющего стихией — на 2.');
 if(c.cbr)p.push(D?'Стирает круги соперника: +'+c.cbr+' урона за каждое их деление.':'В дуэли стирает круги соперника: +'+c.cbr+' урона за деление. В походе +'+c.cbr*2+' по врагу, который бьёт стихией.');
 if(c.afs)p.push('+'+c.afs+' урона, если '+(D?'соперник в свой последний ход колдовал':'враг бьёт стихией, а в дуэли — если соперник в последний ход колдовал')+'.');
 return[s,...p].filter(Boolean).join(' ')}}
const b2rowsC=c=>{const r=[];if(c.ka)r.push('🔆 +'+c.ka);if(c.kdm)r.push('🔆→⚔'+(c.kdm===1?'':' ×'+String(c.kdm).replace('.',',')));if(c.ktd)r.push('🔆'+c.ktd+': ⚡🃏');if(c.shx)r.push('🛡×2 ≤'+c.shx);if(c.dsh)r.push('🛡→⚔');if(c.dsx)r.push('🛡✕');if(c.par)r.push('🤺 '+c.par);if(c.rip)r.push('🤺→ +'+c.rip);if(c.rsx)r.push('✋×2');if(c.sil)r.push('🤐');if(c.cbr)r.push('◔✕ +'+c.cbr);if(c.afs)r.push('🔮→ +'+c.afs);return r};
const b2stsC=U=>[U.kin?['🔆'+U.kin,'Отдача']:0,U.par?['🤺'+U.par,'Парирование']:0,U.prd||U.prn?['🤺✔','Удар парирован']:0,U.rsx?['✋×2','Стойка ответа']:0,U.sln||U.sil?['🤐','Молчание: чары дороже на 1']:0].filter(Boolean).map(([k,n])=>`<span class="sti b2s" title="${n}">${k}</span>`).join('');
const b2sxC=V=>[V.kin?b2g('🔆 Отдача '+V.kin,'половина удара, принятого щитом, а чары — целиком. Копится до '+KN.MAX+' и держится между ходами, пока её не потратят картой'):'',V.par?b2g('🤺 Парирование '+V.par,'если щит целиком примет удар, бивший получит столько урона и станет уязвим. Один раз до следующего хода'):'',V.prd||V.prn?b2g('🤺 Удар парирован','«Рипост» в ближайший ход сильнее'):'',V.rsx?b2g('✋ Стойка ответа',UI.scr==='duel'?'до следующего хода два ответа вместо одного, и заряд не теряется':'карта-ответ из руки сама сработает на первый удар врага'):'',V.sln||V.sil?b2g('🤐 Молчание','в этот или ближайший свой ход чары дороже на 1'):''].join('');
const B2CEV={kin:e=>'отдача +'+e.v,kout:()=>'отдача ушла в удар',parry:()=>'парировал!',pary:()=>'готов парировать',stance:()=>'стойка ответа',sil:()=>'чары дороже',uncir:()=>'круги стёрты',fresh:()=>'только пришёл',sweep:()=>'размах!'};
Object.assign(B2SND,{parry:()=>'shield',stance:()=>'buff',pary:()=>'buff',sil:()=>'debuff',uncir:()=>'break',kout:()=>'heavy'});
