// Туманный Компас — стихийные заклинания: круги стихий и ответные карты. Карты — PACK_SPELL в pack.js (e_…), реакции двух стихий — в battle-x.js.
// Круги: каждое заклинание копит круг своей стихии у того, кто его сыграл (U.cir). Три заклинания — круг замыкается и бьёт; счёт держится между ходами.
// В походе круг копит любая карта со своей стихией, а замкнутый круг ещё и оглушает врага; сам удар круга получается, только если замкнуло заклинание. Потом враг B2CST ходов не поддаётся оглушению (E.im), а босс ещё и злеет: удар сильнее на долю rage до конца боя.
// Ключи: cir2 (cir=2) — считается за два, cad — по одному во все круги, cbd/cbs/cbw — прибавка к урону/щиту/ране, если это заклинание замыкает круг, cal — урон за каждое деление всех кругов.
const B2CIR={
 fire:{i:'🔥',n:'Огненный круг',x:'взрыв по всем врагам'},
 cold:{i:'❄',n:'Ледяной круг',x:'удар холодом и слабость; в дуэли у соперника ещё и замерзает дорогая карта'},
 bolt:{i:'⚡',n:'Грозовой круг',x:'цепная молния и +1 заряд на следующий ход'},
 poison:{i:'☠',n:'Ядовитый круг',x:'рана всем врагам'},
 mist:{i:'🌫',n:'Туманный круг',x:'щит, оберег и карта, а в походе две'}},B2CIRK=Object.keys(B2CIR);
const b2cirN=(U,el)=>U&&U.cir&&U.cir[el]||0,b2cirAll=U=>B2CIRK.reduce((a,k)=>a+b2cirN(U,k),0);
const B2CST={foe:2,boss:5,rage:.65},b2cirCard=(B,c)=>!!(c&&B2CIR[c.el]&&(c.spl||!B.d));
function b2cirStun(B,c,t,ev){const L=b2live(B.es).filter(j=>B.es[j].hp>0),j=c.foe&&!c.aoe&&L.includes(t)?t:L[0],E=B.es[j];if(!E||E.st.stun)return;if(E.im){ev.push({w:'e'+j,t:'immune'});return}b2add(E,'stun',1,ev,'e'+j);if(!E.st.stun)return;E.im=E.boss?B2CST.boss:B2CST.foe;if(E.boss){const v=Math.max(1,Math.round(Math.max(...E.mv.map(m=>m.i==='ult'?0:m.v||0))*B2CST.rage));E.pow+=v;ev.push({w:'e'+j,t:'pow',v})}}
function b2circle(B,i,c,id,ev,t){const U=B.hs[i],el=(b2card(id)||{}).el;if(!b2cirCard(B,b2card(id)))return;const C=U.cir={...(U.cir||{})};if(c.cad)B2CIRK.forEach(k=>{if(k!==el)C[k]=(C[k]||0)+1});C[el]=(C[el]||0)+(c.cir>1?2:1);
 for(const k of [el,...B2CIRK.filter(k=>k!==el)])if((C[k]||0)>=3){C[k]-=3;if(c.spl)b2cirGo(B,i,k,ev);else ev.push({w:'h'+i,t:'circle',v:B2CIRK.indexOf(k)});if(!B.d)b2cirStun(B,c,t,ev);if(!b2live(B.es).some(j=>B.es[j].hp>0))break}}
function b2cirGo(B,i,k,ev){const U=B.hs[i],w='h'+i,p=Math.floor((U.b.mind||0)*(B.d?.3:1))+(B.d?0:Math.round((B.L||1)*.7)),q=(b2seal(U,'elem')?1.2:1)*(B.d?.42:1)*(1+b2px(B,U,'cir')/100),n=v=>Math.round((v+p)*q),L=()=>b2live(B.es).filter(j=>B.es[j].hp>0),j=B.d?0:L()[0],E=B.es[j];ev.push({w,t:'circle',v:B2CIRK.indexOf(k)});if(!E)return;
 if(k==='fire')L().forEach(z=>b2raw(B.es[z],b2wlVia(B,b2elm(B.es[z],n(14),'fire'),'fire',ev),ev,'e'+z));
 else if(k==='cold'){b2raw(E,b2wlVia(B,b2elm(E,n(8),'cold'),'cold',ev),ev,'e'+j);b2add(E,'weak',B.d?1:2,ev,'e'+j);if(E.hand){E.nfz=Math.min(3,(E.nfz||0)+1);ev.push({w:'e'+j,t:'ice',v:1})}}
 else if(k==='bolt'){b2raw(E,b2wlVia(B,b2elm(E,n(9),'bolt'),'bolt',ev),ev,'e'+j);b2chain(B,j,n(9),B.d?1:3,'bolt',ev);U.nx=Math.min(6,(U.nx||0)+1);ev.push({w,t:'nx',v:1})}
 else if(k==='poison')L().forEach(z=>b2add(B.es[z],'wound',Math.round((4+p*.3)*q),ev,'e'+z));
 else{const v=b2sk(B,n(12));U.sh+=v;ev.push({w,t:'sh',v});U.wrd=Math.min(3,(U.wrd||0)+1);ev.push({w,t:'ward',v:1});b2take(U,B.d?1:2,b2rnd(B))}}
{const base=b2effX;b2effX=function(B,U,c,o,bst){o=base(B,U,c,o,bst);if(b2cirCard(B,c)){const r=b2cirN(U,c.el)+(c.cir>1?2:1)>=3;if(r)o.crdy=1;if(r&&c.cbd&&o.dmg)o.dmg+=c.cbd;if(r&&c.cbs&&o.sh)o.sh+=c.cbs;if(r&&c.cbw&&o.wound)o.wound+=c.cbw;if(c.cal&&o.dmg)o.dmg+=c.cal*b2cirAll(U)}return o}}

/* ---------- ответы с руки ---------- */
// В дуэли на чужую карту можно ответить картой из руки: она уходит в сброс, соперник её видит, а вам в следующий ход на 1 заряд меньше. Один ответ за чужой ход.
// rsp: stop — отменить карту ценой до rv, take — отменить и забрать копию, cut — урон меньше на rv, half — вдвое меньше, back — rv процентов урона вернутся, zap — rv урона в ответ, ven — рана rv в ответ
const B2RSP={stop:v=>'отменяет карту соперника ценой до '+v,take:v=>'отменяет карту соперника ценой до '+v+' и даёт вам её копию',cut:v=>'удар соперника слабее на '+v,half:()=>'удар соперника слабее вдвое',back:v=>v+'% удара возвращается сопернику',zap:v=>'соперник получает '+v+' урона, а его удар слабее на треть',ven:v=>'соперник получает рану '+v+', а его удар слабее на треть',void:v=>'отменяет заклинание соперника ценой до '+v,mirror:()=>'заклинание соперника целиком возвращается в него',drink:()=>'заклинание соперника слабее вдвое, а вы лечитесь на вторую половину'};
const RSPS=()=>RSPS.L||(RSPS.L=Object.keys(CARDS).filter(id=>!CARDS[id].up&&CARDS[id].b2&&CARDS[id].b2.rsp));
// чем H может ответить на карту id
function b2rspList(H,id,sw){const c=b2card(id);if(!H||!c||H.rspn>=(H.rsx?2:1)||H.hp<=0||c.sec||id==='_sec')return[];return[...new Set(H.hand)].filter(x=>{const r=b2card(x);if(!r||!r.rsp)return false;if(['void','mirror','drink'].includes(r.rsp)&&!c.spl)return false;return r.rsp==='stop'||r.rsp==='take'||r.rsp==='void'?!c.xen&&c.c<=r.rv:!!(c.dmg&&!c.chn)&&!(b2wlOf(H)&&B2WL[H.wall.k].hold&&!c.aoe&&!sw&&!c.wbr&&!c.wby&&(b2phys(c)||B2WL[H.wall.k].hold>1))})}
// применить ответ: B.rs — карта ответа, вернёт {stop} если карта соперника отменена
// ответы на чары: заряд не теряется, а на место карты приходит новая
const B2FREE={void:1,mirror:1,drink:1};
function b2respond(B,i,id,ev){const rid=B.rs,H=B.es[0],U=B.hs[i];B.rs=null;B.rcut=null;const q=H.hand.indexOf(rid),r=b2card(rid);if(q<0||!r||!r.rsp)return null;H.hand.splice(q,1);H.disc.push(rid);H.rspn=(H.rspn||0)+1;if(!H.rsx&&!B2FREE[r.rsp])H.nx=Math.max(-2,(H.nx||0)-1);if(B2FREE[r.rsp])b2take(H,1,b2rnd(B));const st=ev.length,lg=b2logNew(B,'rsp','e0',rid);ev.push({w:'e0',t:'resp',v:RSPS().indexOf(CARDS[rid].base||rid)});let out={};
 if(['stop','take','void'].includes(r.rsp)){out.stop=1;b2kin(H,KN.CTR*b2card(id).c,ev,'e0');ev.push({w:'h'+i,t:'countered'});if(r.rsp==='take'&&H.hand.length<B2.HMAX){H.hand.push(id);ev.push({w:'e0',t:'pick'})}}
 else{B.rcut={cut:r.rsp==='cut'?r.rv:0,k:r.rsp==='half'||r.rsp==='drink'?.5:r.rsp==='zap'||r.rsp==='ven'?2/3:1,back:r.rsp==='back'||r.rsp==='mirror'?r.rv/100:0,heal:r.rsp==='drink'?.5:0};if(r.spl==null&&(r.rsp==='mirror'||r.rsp==='drink'))b2kin(H,KN.CTR,ev,'e0');if(r.rsp==='zap')b2raw(U,r.rv,ev,'h'+i);if(r.rsp==='ven')b2add(U,'wound',r.rv,ev,'h'+i)}
 b2logFill(B,lg,ev.slice(st));return out}
// урон карты после ответа
function b2rcut(B,v,ev,i){const R=B.rcut;if(!R||!v)return v;let x=Math.max(0,Math.round(v*R.k)-R.cut);if(R.back){const b=Math.round(v*R.back);x=Math.max(0,v-b);b2raw(B.hs[i],b,ev,'h'+i)}if(R.heal){const H=B.es[0],b=H.hp;H.hp=Math.min(H.max,H.hp+Math.round(v*R.heal));if(H.hp>b)ev.push({w:'e0',t:'heal',v:H.hp-b})}return x}
