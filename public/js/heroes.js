// Туманный Компас — живые герои в бою: фигура в полный рост вместо портрета в рамке. Включается в «Звук и вид», сама по себе выключена.
// Движения — листы кадров art/heroes/<призвание>-<движение>.webp, разметка листов — js/hero-data.js (делает scripts/cut-hero.py).
// Рамка портрета остаётся на месте невидимой: по ней ставятся эффекты, цифры и значки, а фигура стоит на её нижнем крае.
const HL={on:LS.get('tk.hlive',false)===true,im:{},st:{},raf:0,last:0,K:['idle','attack','cast','hit','ult'],DASH:{blade:.2,seer:.16,bard:.2,keeper:.12,ranger:0,elder:.1},
 // хозяева лабиринтов: картинка врага → фигура; TALL — во сколько раз фигура может быть выше рамки (стоит ближе к зрителю, рога заходят за верхние плашки); HOUR — цвет свечения «часа»
 FOE:{'db-5':'elder'},TALL:{elder:2.2},HOUR:['#a24dff','#ff4a2e','#69c8ff','#dfe7ee','#ffd24a','#c3173c']};
const hlOn=()=>HL.on&&typeof HLD!=='undefined';
function hlLoad(a){if(HL.im[a]||!HLD[a])return;const o=HL.im[a]={};const get=k=>new Promise(r=>{const m=new Image();m.onload=()=>(m.decode?m.decode():Promise.resolve()).catch(()=>{}).then(()=>{o[k]=m;r()});m.onerror=()=>{if(k==='idle')HL.im[a]=null;r()};m.src='art/heroes/'+a+'-'+k+'.webp'});
 get('idle').then(()=>{if(HL.im[a]!==o)return;hlMark();hlKick();for(const k of HL.K.slice(1))if(HLD[a][k])get(k)})}
const hlRdy=a=>!!(HL.im[a]&&HL.im[a].idle);
// фигура готова — прячем портрет на уже нарисованном поле
function hlMark(){document.querySelectorAll('#sheet .unit[data-hl]').forEach(u=>u.classList.toggle('hlv',hlOn()&&hlRdy(u.dataset.hl)))}
function hlTag(h,a){if(!hlOn()||!HLD[a])return h;hlLoad(a);hlKick();return h.replace('<div class="unit ',`<div data-hl="${a}" class="unit ${hlRdy(a)?'hlv ':''}`)}
{const base=b2hUnit;b2hUnit=function(B,i,S,P,aim,big){const h=base(B,i,S,P,aim,big);return big?hlTag(h,B.hs[i].arch):h}}
{const base=duUnit;duUnit=function(U,...a){return hlTag(base(U,...a),U.arch)}}
// враг: живая фигура есть только у хозяев лабиринтов
{const base=b2field;b2field=function(B,...r){const h=base(B,...r),F=B.es[0],a=HL.FOE[F.art];if(!a||!hlOn()||!HLD[a])return h;hlLoad(a);hlKick();const t=thrK(B.k)?HL.HOUR[(B.k-DB0)%DHOUR.length]:'';return h.replace('<div class="unit foe big ',`<div data-hl="${a}" class="unit foe big bossl ${hlRdy(a)?'hlv ':''}`).replace('id="u-foe" style="','id="u-foe" style="'+(t?'--hr:'+t+';':''))}}
function hlKick(){if(!HL.raf)HL.raf=requestAnimationFrame(hlFrame)}

/* ---------- движения ---------- */
// lead — через сколько мс карта долетит: удар фигуры приходится на этот же миг
function hlAct(id,mv,lead){const x=HL.st['u-'+id];if(!x||b2red()||!HL.im[x.a]||!HL.im[x.a][mv])return;const now=performance.now();if(mv==='attack'&&x.mv==='ult'&&now-x.t0<x.lead+400)return;if(mv==='hit'&&((x.mv==='attack'||x.mv==='ult')&&now-x.t0<x.lead||x.mv==='hit'&&now-x.t0<260)){x.fl=now;return}
 x.mv=mv;x.t0=now;x.lead=mv==='hit'?90:Math.max(230,lead||0);if(mv==='hit')x.fl=now}
function hlCard(id,who,lead){const c=b2card(id);if(!c)return;hlAct(UI.b2&&UI.b2.mir?'foe':'p'+(who||0),c.dmg&&(!c.el||c.el==='steel')?'attack':'cast',lead)}
{let big=0;const b0=sfThrow;sfThrow=function(id,tg,who,...a){const l=b0(id,tg,who,...a);if(l!=null&&HL.on){big=1;try{hlCard(id,who,l)}catch(e){}}return l};
 const b1=b2throw;b2throw=function(id,tg,who,bst){big=0;const l=b1(id,tg,who,bst);if(HL.on&&!big&&l)try{hlCard(id,who,l)}catch(e){}return l}}
{const base=fxOne;fxOne=function(e){const r=base(e);if(HL.on){if(e.t==='dmg'&&e.v>0)hlAct(e.who,'hit',90);else if(hlBoss()){if(e.t==='lunge'&&e.who==='foe')hlAct('foe',hlGrd()?'cast':'attack',240);else if(e.t==='blk'&&e.who==='foe'&&HL.st['u-foe'].mv==='idle')hlAct('foe','cast',260)}}return r}}
// приём хозяина: объявление на экране, через 650 мс враг ходит, ещё через 240 приходит урон
const hlGrd=()=>{const E=UI.b2&&UI.b2.B&&UI.b2.B.es&&UI.b2.B.es[0],n=E&&E.mv?E.mv.length:0;return!!n&&E.mv[(E.mi-1+n)%n].i==='guard'};
const hlBoss=()=>!!(HL.st['u-foe']&&HL.TALL[HL.st['u-foe'].a]);
{const base=b2cap;b2cap=function(html,cls,at,ms){base(html,cls,at,ms);if(HL.on&&cls==='big ult'&&hlBoss()){if(html.startsWith('⚠ «'))hlAct('foe','ult',890);else if(html.includes('Последняя треть'))setTimeout(()=>{if(HL.st['u-foe'])hlAct('foe','ult',800)},at||0)}}}

/* ---------- рисование ---------- */
// время ролика в этот миг: до удара — быстрый замах, после — почти как снято
function hlSrc(D,x,now){const t=now-x.t0;if(x.mv==='idle')return(t/1000)%D.len;const s0=x.mv==='hit'?Math.max(D.s0,D.imp-.14):D.s0;return t<x.lead?s0+(D.imp-s0)*(t/x.lead):D.imp+(t-x.lead)/1000*1.35}
const hlIx=(T,s)=>{let a=0,b=T.length-1;while(a<b){const m=(a+b+1)>>1;if(T[m]<=s)a=m;else b=m-1}return a};
function hlBox(a){const D=HLD[a];if(D.box)return D.box;let l=0,r=0,t=0,b=0;for(const k of HL.K){const m=D[k];if(!m)continue;l=Math.min(l,m.ox);t=Math.min(t,m.oy);r=Math.max(r,m.ox+m.w);b=Math.max(b,m.oy+m.h)}return D.box={l,t,r:r+(HL.DASH[a]||0)*D.H,b}}
function hlPlace(e,x){const ti=e.querySelector('.ti'),cv=x.cv,D=HLD[x.a],B=hlBox(x.a);if(!ti||!ti.offsetHeight)return false;const bot=ti.offsetTop+ti.offsetHeight,wt=document.querySelector('#sheet .bf .wtop'),top=wt?wdR(ti).bottom-wdR(wt).bottom:e.offsetTop+bot,H=Math.max(ti.offsetHeight*.98,Math.min(top*(HL.TALL[x.a]?1.1:.97),ti.offsetHeight*(HL.TALL[x.a]||1.7))),k=H/D.H,foe=e.classList.contains('foe'),cx=ti.offsetLeft+ti.offsetWidth/2-(foe&&HL.TALL[x.a]?Math.max(0,ti.offsetLeft+ti.offsetWidth/2-D.idle.ox*k-e.offsetWidth-4):0),w=(B.r-B.l)*k,h=(B.b-B.t)*k;
 Object.assign(cv.style,{width:w+'px',height:h+'px',left:cx+(foe?-B.r:B.l)*k+'px',top:bot+B.t*k+H*(HL.TALL[x.a]?.05:-.012)+'px'});cv.classList.toggle('mir',foe);const q=Math.min(devicePixelRatio||1,2)*(UI.tv?.8:1),s=Math.min(1.15,k*q),W=Math.round((B.r-B.l)*s),R=Math.round((B.b-B.t)*s);if(cv.width!==W||cv.height!==R){cv.width=W;cv.height=R}x.s=s;x.key='';
 // значки поля начинаются правее фигуры
 if(!foe){const bf=e.closest('.bf'),r=wdR(e);if(bf)bf.style.setProperty('--hlx',Math.round(r.left-wdR(bf).left+r.width+4)+'px')}return true}
function hlDraw(x,now){const D=HLD[x.a],B=hlBox(x.a),im=HL.im[x.a],g=x.cv.getContext('2d');let m=D[x.mv],s=b2red()?0:hlSrc(m,x,now);if(x.mv!=='idle'&&s>=m.s1){x.mv='idle';x.t0=now;m=D.idle;s=0}
 if(m.back){const e=m.t[m.t.length-1];if(s>e)s=2*e-s} // дошёл до крайнего кадра — возвращается теми же
 const i=hlIx(m.t,s),n=m.t.length,idle=x.mv==='idle',nx=(i+1)%n,f=idle&&!b2red()?Math.min(1,Math.max(0,(s-m.t[i])/((nx?m.t[nx]:m.len)-m.t[i]))):0,fl=x.fl?Math.max(0,1-(now-x.fl)/260):0;
 // шаг вперёд вместе с ударом
 let dx=0;if(x.mv==='attack'){const t=now-x.t0,L=x.lead,z=t<L?Math.pow(t/L,3):Math.max(0,1-(t-L-120)/420);dx=(HL.DASH[x.a]||0)*D.H*Math.min(1,z<1?z*z*(3-2*z):1)}
 const key=x.mv+i+'|'+f.toFixed(1)+'|'+fl.toFixed(2)+'|'+dx.toFixed(0);if(key===x.key)return;x.key=key;
 const S=x.s,put=(q,a)=>{g.globalAlpha=a;g.drawImage(im[x.mv],q%m.c*m.w,(q/m.c|0)*m.h,m.w,m.h,(m.ox-B.l+dx)*S,(m.oy-B.t)*S,m.w*S,m.h*S)};
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,x.cv.width,x.cv.height);put(i,1);if(f>.05)put(nx,f);g.globalAlpha=1;
 if(fl>0){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(255,${fl>.7?210:50},${fl>.7?180:25},${(fl*.6).toFixed(2)})`;g.fillRect(0,0,x.cv.width,x.cv.height);g.globalCompositeOperation='source-over'}}
function hlFrame(now){HL.raf=0;const L=document.querySelectorAll('#sheet .unit[data-hl]');if(!L.length||!hlOn()){HL.st={};return}HL.raf=requestAnimationFrame(hlFrame);if(document.hidden)return;const slow=now-HL.last<26;if(!slow)HL.last=now;
 for(const e of L){const a=e.dataset.hl;if(!hlRdy(a))continue;let x=HL.st[e.id];if(!x||x.a!==a)x=HL.st[e.id]={a,mv:'idle',t0:now-Math.random()*2500,lead:60,cv:document.createElement('canvas'),at:0};
  if(x.cv.parentNode!==e){x.cv.className='hlcv';e.insertBefore(x.cv,e.firstChild);x.at=0;e.classList.add('hlv')}else if(slow)continue;
  {const up=!!HL.TALL[a]&&(x.mv==='ult'||x.mv==='cast');if(up!==!!x.up){x.up=up;e.classList.toggle('hlup',up)}else if(up&&!e.classList.contains('hlup'))e.classList.add('hlup')}
  if(now-x.at>600){if(!hlPlace(e,x))continue;x.at=now}hlDraw(x,now)}}
addEventListener('resize',()=>{for(const k in HL.st)HL.st[k].at=0});

/* ---------- настройка ---------- */
const hlOptHTML=()=>`<button class="opt${HL.on?' on':''}" data-a="hlive" aria-pressed="${HL.on}">${HL.on?'Живые герои в бою включены':'Живые герои в бою выключены'}<span class="ch">${HL.on?'фигура в полный рост дышит, бьёт и получает урон':'сейчас портреты в рамках; включите, чтобы герои двигались'}</span></button>`;
function hlSet(v){HL.on=!!v;LS.set('tk.hlive',HL.on);HL.st={};if(!HL.on){HL.im={};document.querySelectorAll('#sheet .hlcv').forEach(c=>c.remove());hlMark()}}
A.hlive=()=>hlSet(!HL.on);
{const base=sheetHTML;sheetHTML=function(S){const s=base(S);return S&&S.kind==='sound'?s.replace('<button class="opt" data-a="close">',hlOptHTML()+'<button class="opt" data-a="close">'):s}}
// у телевизора нет меню настроек — кнопка на экране ожидания
{const base=tvLobbyHTML;tvLobbyHTML=function(){return base().replace(/<\/div>$/,`<p class="small mut"><button class="btn ghost" data-tv="hlive">Живые герои в бою: ${HL.on?'включены':'выключены'}</button></p></div>`)}}
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-tv="hlive"]');if(t){hlSet(!HL.on);render()}});
