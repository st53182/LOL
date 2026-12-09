// Туманный Компас — головоломки на двоих: решить можно, только разговаривая. Тайну видит товарищ (по сети — на своём
// телефоне, на одном телефоне — по кнопке «Показать товарищу»), а действует тот, чей ход.
//   stone — камень со знаками (coop.js): ключ к знакам у товарища;
//   path  — тропа через трясину: безопасную тропу видит товарищ и диктует шаги;
//   safe  — сейф Консорциума: подсказки к коду поделены пополам, поодиночке код не вычислить.
const DUO_T=['stone','path','safe'];
const SY=['▲','●','■','◆','★'],SYN=['треугольник','круг','квадрат','ромб','звезда'];
const TRW=4,TRH=4,MV={U:[0,-1],L:[-1,0],R:[1,0]},MVN={U:'↑',L:'←',R:'→'};
// тропа: от левого нижнего угла к верхнему ряду, без возвратов назад и вниз
function pathGen(){for(let t=0;t<200;t++){let x=0,y=TRH-1;const seen=new Set([x+','+y]),m=[];
  while(y>0&&m.length<9){const opt=Object.keys(MV).filter(k=>{const[dx,dy]=MV[k],nx=x+dx,ny=y+dy;return nx>=0&&nx<TRW&&ny>=0&&!seen.has(nx+','+ny)&&!(k==='L'&&m[m.length-1]==='R')&&!(k==='R'&&m[m.length-1]==='L')});
   if(!opt.length)break;const k=Math.random()<.45&&opt.includes('U')?'U':opt[Math.floor(Math.random()*opt.length)];const[dx,dy]=MV[k];x+=dx;y+=dy;seen.add(x+','+y);m.push(k)}
  if(y===0&&m.length>=4&&m.length<=8)return{m:m.join(''),gx:x}}return{m:'URURUU'.slice(0,5),gx:2}}
// сейф: код из трёх разных знаков; подсказки верны для кода и вместе дают единственный ответ, а каждая половина — нет
const perms=(()=>{const r=[];for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++)if(a!==b&&b!==c&&a!==c)r.push([a,b,c]);return r})();
function clueOk(c,p){const i=p.indexOf(c.s);switch(c.k){case'at':return p[c.n]===c.s;case'not':return p[c.n]!==c.s;case'in':return i>=0;case'out':return i<0;case'left':{const j=p.indexOf(c.o);return i>=0&&j>=0&&i<j}}}
function clueTxt(c){const S='«'+SY[c.s]+'» ('+SYN[c.s]+')',P=['первым','вторым','третьим'][c.n];
 return c.k==='at'?S+' стоит '+P:c.k==='not'?S+' не стоит '+P:c.k==='in'?S+' есть в коде':c.k==='out'?S+' в коде нет':S+' левее «'+SY[c.o]+'»'}
function safeGen(){for(let t=0;t<400;t++){const sol=perms[Math.floor(Math.random()*perms.length)],cl=[];
  for(let k=0;k<60&&cl.length<6;k++){const s=Math.floor(Math.random()*5),n=Math.floor(Math.random()*3),o=Math.floor(Math.random()*5),kind=['at','not','in','out','left','not','out'][Math.floor(Math.random()*7)];
   const c={k:kind,s,n,o};if(kind==='left'&&s===o)continue;if(!clueOk(c,sol))continue;if(cl.some(x=>JSON.stringify(x)===JSON.stringify(c)))continue;
   const before=perms.filter(p=>cl.every(x=>clueOk(x,p))).length,after=perms.filter(p=>[...cl,c].every(x=>clueOk(x,p))).length;if(after<before)cl.push(c);
   if(after===1)break}
  const all=perms.filter(p=>cl.every(x=>clueOk(x,p)));if(all.length!==1||cl.length<4)continue;
  const A=cl.filter((_,i)=>i%2===0),B=cl.filter((_,i)=>i%2===1),only=h=>perms.filter(p=>h.every(x=>clueOk(x,p))).length;
  if(only(A)>1&&only(B)>1)return{sol,a:A,b:B}}
 return{sol:[0,1,2],a:[{k:'at',s:0,n:0}],b:[{k:'at',s:1,n:1},{k:'at',s:2,n:2}]}}
{const base=duoStart;duoStart=function(i){const t=DUO_T[Math.floor(Math.random()*DUO_T.length)];if(t==='stone'){base(i);if(G.duo)G.duo.t='stone';return}
 UI.duoIn=[];if(t==='path'){const P=pathGen();G.duo={cell:i,t,m:P.m,gx:P.gx,tries:0};log(act().name+' выходит к трясине. Безопасная тропа — в записях товарищей.')}
 else{const S=safeGen();G.duo={cell:i,t,sol:S.sol,a:S.a,b:S.b,tries:0};log(act().name+' находит сейф Консорциума. Половина подсказок — у товарищей.')}
 commit();render()}}
function pathGrid(D,show){const cells=[];let x=0,y=TRH-1;const step={};step[x+','+y]=0;D.m.split('').forEach((k,n)=>{const[dx,dy]=MV[k];x+=dx;y+=dy;step[x+','+y]=n+1});
 for(let r=0;r<TRH;r++)for(let c=0;c<TRW;c++){const k=c+','+r,st=r===TRH-1&&c===0,gl=r===0&&c===D.gx;
  cells.push(`<span class="pc ${st?'st':''} ${gl?'gl':''} ${show&&step[k]!=null&&!st?'on':''}">${st?'⚑':gl?'⛯':show&&step[k]!=null?step[k]:''}</span>`)}
 return`<div class="pgrid" style="--w:${TRW}">${cells.join('')}</div>`}
{const base=duoHTML;duoHTML=function(){const D=G.duo;if(!D||!D.t||D.t==='stone')return base();const h=act(),mine=myTurn(),inp=UI.duoIn||[];
 const isPath=D.t==='path',head=`<div class="tag">Загадка на двоих</div><h2>${isPath?'Тропа через трясину':'Сейф Консорциума'}</h2>`;
 const secret=isPath?`<p>Записи старого проводника: безопасная тропа, шаг за шагом. Числа — порядок шагов.</p>${pathGrid(D,1)}<p class="small mut">Ходы: ${D.m.split('').map(k=>MVN[k]).join(' ')}</p>`
  :`<p>Обрывок инструкции Консорциума — ваша половина подсказок:</p><ul class="clues">${D.b.map(c=>`<li>${esc(clueTxt(c))}</li>`).join('')}</ul>`;
 if(online()&&!mine)return head+(isPath?`<p>${esc(h.name)} стоит у трясины и видит только кочки. Вы знаете тропу — диктуйте шаги словами: «вверх», «вправо», «влево».</p>`:`<p>${esc(h.name)} у сейфа. Вместе ваши подсказки дают код — у ${esc(h.name)} своя половина.</p>`)+secret+`<p class="small mut">Ответ вводит ${esc(h.name)}.</p>`;
 if(!online()&&UI.duoKey)return head+`<p><b>Это видит только товарищ ${esc(h.name)}.</b> Расскажите словами и верните телефон.</p>${secret}<button class="btn pri" data-a="duokey" style="width:100%">Спрятать</button>`;
 const tries=D.tries?`<p class="small bad">Неверно: ${D.tries} из 3. ${isPath?'Каждая ошибка — по колено в трясине (−1 здоровья).':'Каждая ошибка стоит рассудка.'}</p>`:'';
 const body=isPath?`<p>Кочки, чёрная вода и вешка на том берегу. Шагнёшь не туда — трясина. Тропу знают товарищи: попросите их продиктовать.</p>${pathGrid(D,0)}
   <div class="seq">${inp.map(k=>`<span>${MVN[k]}</span>`).join('')||'<span class="mut small">шаги появятся здесь</span>'}</div>
   ${mine?`<div class="row arrows">${['L','U','R'].map(k=>`<button class="btn" data-a="duomv" data-v="${k}" aria-label="${k==='U'?'Вверх':k==='L'?'Влево':'Вправо'}">${MVN[k]}</button>`).join('')}<button class="btn ghost" data-a="duomv" data-v="x">Стереть</button></div>`:''}`
  :`<p>Стальной сейф с тремя гнёздами для знаков. На дверце — ваша половина подсказок, вторая — у товарищей.</p><ul class="clues">${D.a.map(c=>`<li>${esc(clueTxt(c))}</li>`).join('')}</ul>
   <div class="seq">${inp.map(s=>`<span>${SY[s]}</span>`).join('')||'<span class="mut small">выберите три знака по порядку</span>'}</div>
   ${mine?`<div class="row arrows">${SY.map((s,j)=>`<button class="btn" data-a="duomv" data-v="${j}" aria-label="${SYN[j]}" ${inp.includes(j)||inp.length>=3?'disabled':''}>${s}</button>`).join('')}<button class="btn ghost" data-a="duomv" data-v="x">Стереть</button></div>`:''}`;
 return head+body+tries+(mine?`<button class="btn pri" data-a="duogo" style="width:100%;margin-top:8px" ${inp.length?'':'disabled'}>${isPath?'Пройти по тропе':'Открыть сейф'}</button>
  ${online()?'':'<button class="btn" data-a="duokey" style="width:100%;margin-top:6px">Показать товарищу</button>'}<button class="btn" data-a="duoleave" style="width:100%;margin-top:6px">Уйти и вернуться позже</button>`:'')}}
function duoMove(v){const D=G.duo;if(!D||!myTurn())return;UI.duoIn=UI.duoIn||[];if(v==='x'){UI.duoIn=[];return}
 if(D.t==='path'&&MV[v]&&UI.duoIn.length<9)UI.duoIn.push(v);else if(D.t==='safe'){const j=+v;if(j>=0&&j<5&&!UI.duoIn.includes(j)&&UI.duoIn.length<3)UI.duoIn.push(j)}}
{const base=duoGo;duoGo=function(){const D=G.duo;if(!D||!D.t||D.t==='stone'){base();return}const h=act();if(!myTurn())return;const inp=UI.duoIn||[];
 const ok=D.t==='path'?inp.join('')===D.m:inp.length===3&&inp.every((s,i)=>s===D.sol[i]),c=G.cells[D.cell];UI.duoIn=[];
 if(ok){const ch=apply(h,{xp:4,gold:D.t==='safe'?5:3,...(D.t==='path'?{reveal:4}:{})});G.heroes.forEach(x=>{if(x!==h)gainXP(x,2,[])});trustAdd(1,'разгадали вместе');
  mom(h.name+' и товарищи вместе '+(D.t==='path'?'проходят трясину по тропе старого проводника.':'открывают сейф Консорциума.'));
  if(D.t==='safe'&&Math.random()<.6)ch.push(...apply(h,{item:'c'}));if(typeof ftAdd==='function')ftAdd(-1,'головоломка решена вместе');c.done=true;G.duo=null;toast((D.t==='path'?'Вы на том берегу: ':'Сейф открыт: ')+ch.map(x=>x.t).join(', '));log(D.t==='path'?'Трясина пройдена вместе.':'Сейф Консорциума открыт вместе.');actDone();return}
 D.tries++;const o=[];if(D.t==='path'){h.hp=Math.max(1,h.hp-1);toast('Трясина тянет вниз: −1 здоровья')}else{snAdd(h,-1,o);toast('Сейф щёлкает и не открывается. '+(o[0]?o[0].t:''))}
 if(D.tries>=3){c.done=true;G.duo=null;log(D.t==='path'?'Трясина поднялась: тропы больше не видно.':'Сейф заблокировался намертво.');actDone();return}commit();render()}}
