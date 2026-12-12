// Туманный Компас — бои в 3D. Сцена на WebGL (three.js, js/f3d.bundle.js) рисует поле, героев и врага, фонарь, туман, удары и щиты;
// карты, зоны и вся логика боя прежние. Сцена грузится при первом бое. Вид боя выбирается в «Звук и вид»:
// фигурки-портреты на подставках (fig) или плоское поле (flat). Без WebGL — плоское поле.
// Объёмные модели (mode 'model', src/f3d-models.mjs) в сцене остались, но в выбор не входят: до уровня художественных моделей им далеко.
const F3M={fig:'3D-фигурки',flat:'Плоское поле'};
const F3={mode:F3M[LS.get('tk.f3m','')]?LS.get('tk.f3m',''):LS.get('tk.f3d',true)===false?'flat':'fig',load:null,fail:false,gl:null};
Object.defineProperty(F3,'on',{get(){return F3.mode!=='flat'}});
function f3dOk(){if(F3.fail)return false;if(F3.gl==null){try{const c=document.createElement('canvas');F3.gl=!!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}catch(e){F3.gl=false}}return F3.gl}
const f3dUse=()=>F3.on&&f3dOk();
function f3dFail(e){F3.fail=true;console.warn('3D-бой недоступен, остаётся плоское поле',e);if(window.F3D)try{F3D.detach()}catch(x){}if(G&&G.fight)render()}
function f3dLoad(){if(window.F3D)return Promise.resolve();if(!F3.load)F3.load=new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/f3d.bundle.js?v='+(window.BUILD||'1');s.async=true;
 s.onload=()=>window.F3D?ok():no(new Error('нет F3D'));s.onerror=()=>no(new Error('не загрузилось'));document.head.appendChild(s)})
 .then(()=>{F3D.onfail=()=>f3dFail('контекст WebGL потерян')}).catch(f3dFail);return F3.load}
// что видит сцена: кто в бою, чей ход, враг, его зоны
function f3dModel(f){const F=foeOf(f);return{fkey:f.cell+'|'+f.k+'|'+f.pi.join(',')+'|'+(f.adds||[]).length,seq:f.fx?f.fx.seq:0,land:G.cur||'valley',field:f.mod||'',lite:!!UI.tv,cur:'p'+f.cur,over:f.over||'',
 mode:F3.mode,
 heroes:f.pi.map((_,p)=>{const h=fhOf(f,p),m=f.ps[p];return{id:'p'+p,img:portraitSrc(h),fb:AP+'arch-'+h.arch+'.webp',col:col(h.color),dn:!!(m.dn||h.hp<=0),arch:h.arch,look:h.look||null}}),
 foe:{k:f.k,name:(FOES[f.k]&&FOES[f.k].name)||(DNG[f.k]&&DNG[f.k].t)||'',img:foeArt(f),fb:AP+'dng-0.webp',boss:!!F.boss,qb:!!F.qb,el:!!f.el,ph2:f.ph===2},
 zones:F.z.map((Z,j)=>({t:Z.t,done:!!(f.foe.z[j]&&f.foe.z[j].done)})),
 adds:(f.adds||[]).map((a,i)=>({id:'a'+i,img:AP+ADDS[a.t].art+'.webp',fb:AP+'dng-0.webp',done:!!a.done})),reduce:matchMedia('(prefers-reduced-motion: reduce)').matches}}
function f3dFx(f){const c=f.fx.card&&CARDS[f.fx.card];return{key:f.cell+':'+f.fx.seq,ev:f.fx.ev||[],card:!!c,ctype:c?c.t:'',spell:c&&c.fx||'',tgt:f.fx.tgt==='me'?'p'+f.cur:(f.fx.tgt||''),
 cur:'p'+f.cur,intro:!!f.fx.intro,lead:c?(UI.fly||myFight()?300:150):0,peace:!!(f.res&&f.res.peace)}}
function f3dSync(){const f=G&&G.fight,bf=document.querySelector('#sheet .fight .bf');
 if(!f||!bf||!f3dUse()){if(window.F3D)F3D.detach();return}
 if(!window.F3D){f3dLoad().then(()=>{if(window.F3D&&G&&G.fight)render()});return}
 try{bf.classList.add('b3d');if(F3D.attach(bf,f3dModel(f))===false)throw new Error('нет сцены');
  if(!LS.get('tk.f3dtip')){LS.set('tk.f3dtip',1);toast('Бои теперь в 3D. Плоское поле — в настройках, «Звук и вид».')}}
 catch(e){bf.classList.remove('b3d');f3dFail(e)}}
// сцена подхватывает новое поле боя сразу после отрисовки листа, без мигания
{const base=renderSheet;renderSheet=function(...a){const r=base(...a);try{f3dSync()}catch(e){console.warn(e)}return r}}
{const base=runFx;runFx=function(){const f=G&&G.fight;if(f&&f.fx&&window.F3D&&f3dUse()&&document.querySelector('#sheet .bf.b3d'))try{F3D.play(f3dFx(f))}catch(e){console.warn(e)}base()}}
// вид боя: data-v — model, fig или flat; без значения — следующий по кругу
A.f3d=function(d){const v=d&&F3M[d.v]?d.v:{fig:'flat',flat:'fig'}[F3.mode];F3.mode=v;LS.set('tk.f3m',v);LS.set('tk.f3d',v!=='flat');
 if(v==='flat'&&window.F3D)F3D.detach();toast(v==='flat'?'Бои на плоском поле':f3dOk()?'Вид боя: '+F3M[v]:'Этот браузер не умеет WebGL — бои останутся плоскими')};
const F3D_TXT={fig:'портреты на подставках, как фигурки на столе',flat:'картинка врага и портреты, без 3D; легче для старого телефона'};
// короткий выбор вида прямо в бою и в пробном бою: три кнопки в ряд
function f3dSwHTML(){if(!f3dOk())return'';return`<div class="f3dseg" role="group" aria-label="Вид боя"><span class="small mut">Вид боя</span>${Object.keys(F3M).map(k=>`<button class="${F3.mode===k?'on':''}" data-a="f3d" data-v="${k}" aria-pressed="${F3.mode===k}">${{fig:'3D-фигурки',flat:'Плоское поле'}[k]}</button>`).join('')}</div>`}
function f3dOptHTML(){if(!f3dOk())return'<button class="opt" disabled>Бои в 3D недоступны<span class="ch">этот браузер не поддерживает WebGL — бои идут на плоском поле</span></button>';
 return`<div class="f3dsel"><b>Вид боя</b>${Object.keys(F3M).map(k=>`<button class="opt${F3.mode===k?' on':''}" data-a="f3d" data-v="${k}" aria-pressed="${F3.mode===k}">${F3M[k]}${F3.mode===k?' · выбран':''}<span class="ch">${F3D_TXT[k]}</span></button>`).join('')}</div>`}
// Решение: бои везде на плоском поле — на телефонах, планшетах и телевизоре. 3D-сцена в коде остаётся, но не грузится и не выбирается.
F3.mode='flat';
A.f3d=function(){F3.mode='flat'};
f3dSwHTML=function(){return''};
f3dOptHTML=function(){return''};
