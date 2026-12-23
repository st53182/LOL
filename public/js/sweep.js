// Туманный Компас — размах: физический удар по одному врагу можно развернуть на всё его поле.
// Цель t=8 (B2SWT). Каждый получает долю удара B2SWG, стена гасит его как любой удар по всем, защитник не заслоняет.
// Раны, слабость и прочие добавки карты достаются только главному врагу (в дуэли — самому сопернику): остальным — чистый урон.
// Сам розыгрыш — в battle.js (b2play, b2run): там карта с размахом получает aoe и swg.
const b2swC=c=>({id:c.id,n:c.n,t:c.t,c:c.c,el:c.el,foe:c.foe,aoe:1,swg:1,dmg:c.dmg,...(c.pw?{pw:c.pw}:{}),...(c.ifv?{ifv:c.ifv}:{}),...(c.dice?{dice:c.dice}:{}),...(c.brk?{brk:c.brk}:{}),...(c.ls?{ls:c.ls}:{}),...(c.lsp?{lsp:c.lsp}:{})});
// можно ли развернуть карту: обычный удар не чарами, и на поле врага есть кто-то ещё или стоит стена
const b2swCard=c=>!!(c&&c.foe&&c.dmg&&!c.aoe&&!c.chn&&!c.sec&&!c.coin&&!c.swp&&b2phys(c));
const b2swOk=(B,id)=>b2swCard(b2card(id))&&(b2live(B.es).length>1||!!b2wall(B,1));
const b2swSel=S=>{const B=S&&S.B,U=B&&B.hs[B.cur],id=U&&S.sel!=null&&U.hand[S.sel];return!!(id&&b2can(B,B.cur,S.sel)&&b2swOk(B,id))};

/* ---------- слова и кнопка ---------- */
{const base=b2say;b2say=function(B,S,P){let h=base(B,S,P);if(S.t===8&&!b2swSel(S))S.t=b2live(B.es)[0]||0;if(!b2swSel(S))return h;const on=S.t===8,pc=Math.round(B2SWG*100);
 return h.replace('<div class="b2go">',`<div class="b2go"><button class="btn b2swb ${on?'on':''}" data-a="b2sw" aria-pressed="${on}">${on?'🌀 По всем':'⚔ По одному'}<small>${on?pc+'% каждому':'сменить: по всем'}</small></button>`)}}
{const base=b2wordsX;b2wordsX=function(c){const p=base(c);if(!c.swg&&b2swCard(c))p.push('можно ударить с размаха: '+Math.round(B2SWG*100)+'% урона каждому на поле врага');return p}}
A.b2sw=()=>{const du=UI.scr==='duel',S=du?duS():b2idle();if(!S||S.hold||S.busy||!(du?duMine():b2mine(S))||!b2swSel(S))return;S.t=S.t===8?b2live(S.B.es)[0]||0:8;try{sfx('card',0,.35)}catch(e){}render()};NORENDER.add('b2sw');

/* ---------- как это выглядит: дуга клинка через всё поле врага ---------- */
{const base=b2fx;b2fx=function(ev,at,...a){const e=(ev||[]).find(x=>x.t==='sweep');if(e)b2swFx(e.w,at||0);return base(ev,at,...a)}}
function b2swFx(w,at){if(b2red())return;setTimeout(()=>{const bf=b2bf();if(!bf)return;const mir=w[0]==='e',at0=e=>{let x=0,y=0,q=e;while(q&&q!==bf){x+=q.offsetLeft;y+=q.offsetTop;q=q.offsetParent}return{x,y,w:e.offsetWidth,h:e.offsetHeight}},L=[...bf.querySelectorAll(mir?'.unit.me,.unit.pm,.unit.pet':'.unit.foe,.unit.add:not(.pet)')].filter(x=>!x.classList.contains('dead')&&x.offsetWidth).map(at0);if(!L.length)return;
 const x0=Math.min(...L.map(r=>r.x)),x1=Math.max(...L.map(r=>r.x+r.w)),y0=Math.min(...L.map(r=>r.y)),y1=Math.max(...L.map(r=>r.y+r.h)),d=document.createElement('div');d.className='b2swf'+(mir?' mir':'');d.setAttribute('aria-hidden','true');d.style.cssText=`left:${x0-14}px;top:${y0+(y1-y0)*.05}px;width:${x1-x0+28}px;height:${(y1-y0)*.9}px`;
 d.innerHTML='<svg viewBox="0 0 200 100" preserveAspectRatio="none"><defs><linearGradient id="b2swg" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#ffe9b8" stop-opacity=".75"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path class="a" d="M4 78 Q104 -8 196 58 Q108 22 4 78Z" fill="url(#b2swg)"/><path class="b" d="M4 78 Q104 -8 196 58" fill="none" stroke="#fff" stroke-width="1.6" pathLength="100"/></svg>';
 bf.appendChild(d);setTimeout(()=>d.remove(),720)},at)}
