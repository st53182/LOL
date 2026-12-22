/* ---------- вещи под колоду: что надеть, чтобы карты героя били сильнее ---------- */
// Советы считают теми же формулами, что и бой: берём колоду вместе с картами вещей, ставим героя с этими вещами в условный бой и смотрим, сколько даёт один заряд.
function fitVal(B,U,id){const c=b2card(id),o=b2eff(B,0,id,0),px=k=>b2px(B,U,k)/100,w=o.wound||0;
 let v=(o.dmg||0)*(o.aoe?1.3:1)*(1+(o.lsp||0)*.8+(c.ls||0)*.8)+(o.sh||0)*.95+(o.heal||0)*1.1+(o.regen||0)*2.2+w*(w+1)/2*.6+(o.bmb||0)*.9+((o.weak||0)+(o.vuln||0))*3.2+(o.draw||0)*4.2+(o.en||0)*5+(o.pow||0)*5+(o.stun?14:0);
 if(o.pet)v+=o.pet.hp*.4+o.pet.atk*2.6;if(o.pb)v+=(o.pb.hp||0)*.5+(o.pb.sh||0)*.6+(o.pb.atk||0)*2.4;if(c.wal)v+=b2wlN(B,U,c.whp||0)*.6+b2wlV(B,U,c.wal)*1.5;
 if(c.spl&&B2CIR[c.el])v+=(12+(U.b.mind||0))*(1+px('cir'))*(b2seal(U,'elem')?1.2:1)/3;return v||6*Math.max(.8,c.c)}
const fitB=(h,U)=>({d:0,k:'n',L:Math.max(1,b2pow(h)),r:2,mod:'',ph:'me',cur:0,seq:0,sd:1,hs:[U],es:[{hp:99,max:99,st:b2st0(),res:{}}],F:{},H:[]});
function fitU(h,U,ids){const B=fitB(h,U);let v=0,c=0;U.en=3;for(const id of ids){const k=b2card(id);if(!k)continue;v+=fitVal(B,U,id);c+=Math.max(.8,k.xen?2:k.c)}return(c?v/c*3.6:0)+(U.b.agi||0)*.6+Object.values(U.res||{}).reduce((a,x)=>a+x,0)*4}
const fitCalc=(h,eq)=>{const q={...h,eq};return fitU(h,b2hero(q,b2sty(h)),deckOf(q))};
// память на один вид героя: вещи, колода и характеристики те же — счёт тот же
const FITM=new WeakMap(),fitKey=h=>JSON.stringify([h.eq,h.inv,deckOf(h),b2sty(h),h.stats,h.lvl,ST.map(s=>eff(h,s))]);
function fitMem(h){const k=fitKey(h);let m=FITM.get(h);if(!m||m.k!==k)FITM.set(h,m={k,v:{},b:0});return m}
function fitOf(h,sl,id,eq){const m=fitMem(h),e={...(eq||h.eq)};if(sl)e[sl]=id;const k=SLOTS.map(s=>e[s[0]]||'').join('|');return m.v[k]!==undefined?m.v[k]:m.v[k]=fitCalc(h,e)}
// на сколько процентов колода сильнее, если надеть id
const fitPct=(h,sl,id)=>{const a=fitOf(h);return a?(fitOf(h,sl,id)/a-1)*100:0};
const fitUp=(h,id)=>{const sl=IT[id]&&IT[id].sl,w=sl&&h.eq&&h.eq[sl];return!!sl&&(!w||fitPct(h,sl,id)>.4)};
// лучший набор из надетого и рюкзака: перебираем место за местом, пока становится лучше
function fitBest(h){const m=fitMem(h);if(m.b)return m.b;const e={...h.eq};for(let q=0;q<3;q++){let ch=0;for(const[sl]of SLOTS){const L=[...new Set(h.inv.filter(x=>IT[x]&&IT[x].sl===sl))];if(h.eq[sl])L.push(h.eq[sl]);let b=e[sl],bv=b?fitOf(h,sl,b,e)*1.004:-1;for(const id of L){if(id===e[sl])continue;const v=fitOf(h,sl,id,e);if(v>bv){b=id;bv=v}}if(b!==e[sl]){e[sl]=b;ch=1}}if(!ch)break}
 const a=fitOf(h),z=fitOf(h,'','',e);return m.b={eq:e,sw:SLOTS.map(s=>s[0]).filter(sl=>e[sl]&&e[sl]!==(h.eq[sl]||null)),pct:a?Math.round((z/a-1)*100):0}}
// скольким картам колоды нужна сила вещи или характеристика
const FITP={sp:c=>(c.dmg||c.wound)&&!b2phys(c)&&!c.pet,ph:c=>c.dmg&&b2phys(c),pa:c=>c.pet||c.psf||c.pb&&c.pb.atk,pl:c=>c.pet||c.psf||c.pb&&c.pb.hp,ls:c=>c.dmg,wl:c=>c.wal,sh:c=>c.sh,hl:c=>c.heal||c.regen,cir:c=>c.spl&&B2CIR[c.el]},
FITS={str:c=>c.dmg&&!['bolt','mist'].includes(c.el),agi:c=>c.sh||c.wal,mind:c=>c.wound||c.spl||c.dmg&&['bolt','mist'].includes(c.el),cha:c=>c.heal||c.regen||c.pet||c.psf||c.pb};
const fitN=(h,k)=>{const el=(U=>U.wel)(b2gear(h)),f=FITS[k]||FITP[k]||(c=>(c.dmg||c.wound)&&(c.el===k||c.el==='steel'&&el===k||k==='poison'&&c.wound));return deckOf(h).map(b2card).filter(c=>c&&f(c)).length};
const fitCd=n=>n+' '+(n%10===1&&n%100!==11?'карте':'картам');
function fitWhy(h,id){const it=IT[id],o=[];if(it.pw)for(const k in it.pw)if(B2PX[k])o.push([fitN(h,k),B2PX[k].n+' +'+it.pw[k]+'%']);for(const s of ST){const v=itB(h,id,s);if(v>0)o.push([fitN(h,s),SN[s].toLowerCase()+' +'+v])}
 return o.filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]+' — '+fitCd(x[0])).join(', ')}
// какие свойства дадут колоде больше всего: их и стоит искать
function fitWant(h){const m=fitMem(h);if(m.w)return m.w;const ids=deckOf(h),mk=()=>b2hero(h,b2sty(h)),a=fitU(h,mk(),ids),P=Object.keys(B2PX).filter(k=>fitN(h,k)&&(b2power(h)[k]||0)<B2PX[k].cap).map(k=>{const U=mk();U.px={...U.px,[k]:(U.px[k]||0)+(k==='ls'?6:15)};return[fitU(h,U,ids)-a,B2PX[k].n]}),S=ST.map(s=>{const U=mk();U.b={...U.b,[s]:U.b[s]+2};return[fitU(h,U,ids)-a,SN[s].toLowerCase()]}),top=(L,n)=>L.filter(x=>x[0]>.05).sort((x,y)=>y[0]-x[0]).slice(0,n).map(x=>x[1]);
 return m.w={p:top(P,3),s:top(S,2)}}
const fitWantHTML=h=>{const w=fitWant(h),L=[w.p.length?'свойства: '+w.p.join(', '):'',w.s.length?'характеристики: '+w.s.join(', '):''].filter(Boolean);return L.length?`<p class="small mut">Что искать на вещах под эту колоду. ${L.map(x=>x[0].toUpperCase()+x.slice(1)).join('. ')}.</p>`:''};
const fitBtn=(h,can)=>{const b=fitBest(h);return can&&b.sw.length?`<button class="btn fitb" data-a="fitall" data-h="${esc(h.id)}">★ Надеть лучшее под колоду${b.pct>0?' · сильнее примерно на '+b.pct+'%':''}</button>`:''};
// раздел на столе колоды
function fitHTML(h,can){const b=fitBest(h);return`<h3 class="h3">Вещи под эту колоду</h3><div class="fitbx">${b.sw.length?`<p class="small">Из рюкзака этой колоде лучше подойдёт:</p>${b.sw.map(sl=>{const id=b.eq[sl],w=h.eq[sl],why=fitWhy(h,id);return`<div class="slrow">${aimg('item-'+id,'iico')}<div><b>${esc(IT[id].n)}</b><div class="small mut">${SLN[sl]} · ${w?'вместо «'+esc(IT[w].n)+'»':'сейчас пусто'}</div>${why?`<div class="small sld">Помогает: ${why}</div>`:''}</div>${can?`<button class="btn sm" data-a="fitone" data-h="${esc(h.id)}" data-id="${id}" aria-label="Надеть: ${esc(IT[id].n)}">Надеть</button>`:''}</div>`}).join('')}${fitBtn(h,can)}`:`<p class="small">${eqList(h).length?'Из того, что есть, уже надето лучшее.':'Вещей пока нет.'}</p>`}${fitWantHTML(h)}</div>`}
function fitWear(h,L,eq){let n=0;for(const sl of L){const k=h.inv.indexOf(eq[sl]);if(k>=0&&equip(h,k))n++}if(!n)return false;h.hp=Math.min(h.hp,hpMax(h));const one=n===1&&L.length===1;if(G&&G.heroes&&G.heroes.includes(h))log(h.name+(one?' надевает «'+IT[eq[L[0]]].n+'».':' переодевается под свою колоду.'));toast(one?'Надето: '+IT[eq[L[0]]].n:'Надето под колоду, вещей: '+n);return true}
const fitAct=(d,fn)=>{const S=UI.sheet;if(S&&S.kind==='deck'){const h=dkHero(d.h);if(h&&deckEdit(h)&&fn(h))dkSave(h)}else gearDo(fn)};
A.fitall=d=>fitAct(d,h=>{const b=fitBest(h);return fitWear(h,b.sw,b.eq)});
A.fitone=d=>fitAct(d,h=>IT[d.id]?fitWear(h,[IT[d.id].sl],{[IT[d.id].sl]:d.id}):false);
