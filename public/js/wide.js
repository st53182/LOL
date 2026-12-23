// Туманный Компас — бой всегда горизонтальный. Здесь только размер и поворот, раскладка — в css/wide.css, разметка — в battle-ui.js и duel.js.
// Телефон держат вертикально — рисуем весь экран боком (html.wrot): игрок просто поворачивает телефон, даже если автоповорот выключен.
const WD={on:0,rot:0,W:0,H:0,shown:0};
const wdTouch=()=>matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&Math.min(innerWidth,innerHeight)<768&&!matchMedia('(pointer:fine) and (hover:hover)').matches;
// бой на экране: сам бой или окно, открытое поверх него
const wdOn=()=>!!document.querySelector('#sheet .fight.wd')||WD.on&&!!(UI.sheet&&UI.sheet.kind==='b2hist');
// где элемент на экране — в осях повёрнутого боя
function wdR(el){const r=el.getBoundingClientRect();if(!WD.rot)return r;const left=r.top,top=innerWidth-r.right,width=r.height,height=r.width;return{left,top,width,height,x:left,y:top,right:left+width,bottom:top+height}}
const wdW=()=>WD.rot?innerHeight:innerWidth,wdH=()=>WD.rot?innerWidth:innerHeight;
function wdFit(){const on=wdOn(),st=document.documentElement,iw=innerWidth,ih=innerHeight,rot=on&&!UI.tv&&ih>iw&&wdTouch()?1:0;st.classList.toggle('wdb',on);st.classList.toggle('wrot',!!rot);WD.on=on?1:0;WD.rot=rot;if(!on){WD.shown=0;return}
 const W=rot?ih:iw,H=rot?iw:ih,mh=UI.tv?H:Math.min(H,W*.8),s=(k,v)=>st.style.setProperty(k,v),u=UI.tv?Math.min(H/400,W/700):Math.min(2.2,mh/380,(W-(rot?0:12))/680);
 s('--u',u.toFixed(4)+'px');s('--dw',W+'px');s('--dh',H+'px');s('--mh',mh+'px');s('--sl',`env(safe-area-inset-${rot?'top':'left'},0px)`);s('--sr',`env(safe-area-inset-${rot?'bottom':'right'},0px)`);s('--sb',`env(safe-area-inset-${rot?'left':'bottom'},0px)`);
 wdTrim();if(rot&&!WD.shown){WD.shown=1;const n=LS.get('tk.wturn',0)||0;if(n<3){LS.set('tk.wturn',n+1);const d=document.createElement('div');d.className='wturn';d.innerHTML='<i></i><b>Поверните телефон боком</b>';document.documentElement.appendChild(d);setTimeout(()=>d.remove(),2600)}}}
// длинное не режем молча: у карты появляется «ещё», у бойца — сколько значков не поместилось
function wdTrim(){const t=document.querySelector('#sheet .wd.csel .b2say>.b2t');if(t&&!t.classList.contains('more')&&!t.querySelector('.wmore')){const hid=t.querySelector('.b2gl,.mut');if(t.scrollHeight>t.clientHeight+2||hid&&hid.textContent.trim())t.insertAdjacentHTML('beforeend','<span class="wmore">ещё</span>')}
 document.querySelectorAll('#sheet .wd .usts').forEach(b=>{const L=[...b.children].filter(x=>!x.classList.contains('wn'));if(!L.length)return;const w=b.clientWidth,h=b.clientHeight,out=x=>x.offsetLeft-b.offsetLeft+x.offsetWidth>w+2||x.offsetTop-b.offsetTop+x.offsetHeight>h+3;let n=0;if(!out(L[L.length-1])&&!L.some(out))return;const m=document.createElement('span');m.className='sti b2s wn';b.appendChild(m);for(let i=L.length-1;i>0&&(m.textContent='+'+(n||1),out(m));i--){L[i].style.display='none';n++}m.textContent='+'+n;if(!n)m.remove()})}
{const base=renderSheet;renderSheet=function(...a){const r=base(...a);wdFit();return r}}
{const base=renderCore;renderCore=function(...a){const r=base(...a);if(!!wdOn()!==!!WD.on)wdFit();return r}}
{let q=0;const f=()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(!WD.on)return;document.querySelectorAll('#sheet .wd .wn').forEach(x=>x.remove());document.querySelectorAll('#sheet .wd .usts>*').forEach(x=>x.style.display='');wdFit()})};addEventListener('resize',f);addEventListener('orientationchange',f)}
// развернуть и свернуть описание выбранной карты
A.wmore=()=>{const S=b2S();if(S){S.more=S.more?0:1;render()}};NORENDER.add('wmore');
