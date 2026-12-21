// Туманный Компас — новый бой: экран. Правила — в battle.js. Открывается из «Пробного боя», состояние — UI.b2 = {B, sel, t, busy, info}.
// Главное правило экрана: до нажатия «Сыграть» игрок видит, что произойдёт, — и в полосках здоровья, и словами.
const b2On=()=>LS.get('tk.b2m','new')!=='old',B2SAVE='tk.b2';
const b2wait=ms=>new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion: reduce)').matches?Math.min(ms,250):ms));
const b2art=id=>{const c=CARDS[id],fb=c.it?`item-${baseIt(c.it)}`:c.ally?'arch-'+c.ally:c.art?'card-'+c.art:'';return`<img src="${AP}${c.pic||'card-'+(c.img||id)}.webp"${fb?` data-fb="${AP}${fb}.webp"`:''} alt="" decoding="async">`};
const b2pl=(n,a,b,c)=>{const x=n%100,y=n%10;return x>10&&x<20?c:y===1?a:y>1&&y<5?b:c};
function b2start(list,k){UI.b2={B:b2new(list,k),sel:null,t:0,busy:0,info:null};UI.b2l={ids:list.map(h=>h.id),k};UI.sheet=null;UI.scr='b2';b2save();try{sfxLoad()}catch(e){}render();$('#app').scrollTo(0,0)}
const b2save=()=>{const S=UI.b2;if(S&&S.B.ph==='me')LS.set(B2SAVE,{B:S.B,l:UI.b2l});else if(!S||['win','lose'].includes(S.B.ph))LS.del(B2SAVE)};

/* ---------- слова ---------- */
// что делает карта — полной фразой
function b2words(c){const p=[],q=c.aoe?' всем врагам':'';if(c.dmg)p.push('наносит '+c.dmg+' урона'+q);if(c.sh)p.push('даёт '+c.sh+' щита'+(c.all?' всему отряду':''));if(c.heal)p.push('лечит на '+c.heal+(c.all?' весь отряд':''));if(c.wound)p.push('наносит рану '+c.wound+q);
 if(c.weak)p.push('слабость на '+c.weak+' '+b2pl(c.weak,'раунд','раунда','раундов')+q);if(c.vuln)p.push('уязвимость на '+c.vuln+' '+b2pl(c.vuln,'раунд','раунда','раундов')+q);if(c.stun)p.push('оглушает');if(c.regen)p.push('регенерация '+c.regen+(c.all?' всему отряду':''));if(c.pow)p.push('ваши удары сильнее на '+c.pow+' до конца боя');
 if(c.draw)p.push('берёт '+c.draw+' '+b2pl(c.draw,'карту','карты','карт'));if(c.en)p.push('даёт '+c.en+' '+b2pl(c.en,'заряд','заряда','зарядов'));if(c.cmb)p.push('+'+c.cmb+' урона за каждую карту, уже сыгранную в этот ход');if(c.ifv)p.push('по уязвимому врагу ещё +'+c.ifv);if(c.per)p.push('+'+c.per+' урона за каждое состояние врага');if(c.hold)p.push('щит не спадёт в следующем ходу');if(c.x)p.push('одна на бой');
 const s=p.join(', ');return s?s[0].toUpperCase()+s.slice(1)+'.':''}
const b2gloss=c=>['wound','weak','vuln','stun','regen'].filter(k=>c[k]).map(k=>`<span class="b2g"><b>${B2ST[k][1]} ${B2ST[k][0]}</b> — ${B2ST[k][2]}</span>`).join('');
// предсказание: играем карту на копии и сравниваем
function b2look(S){const B=S.B,i=B.cur;if(S.sel==null||!b2can(B,i,S.sel))return null;const X=JSON.parse(JSON.stringify(B));b2play(X,i,S.sel,S.t);const out=[];
 X.es.forEach((E,j)=>{const O=B.es[j];if(O.dn)return;const form=E.fm.length<O.fm.length;if(E.dn){if(j===0||!X.es[0].dn)out.push(E.hp<=0?O.name+' падает':O.name+' сбежит');return}if(form){out.push(O.name+': первая жизнь кончится');return}
  if(E.hp!==O.hp)out.push(O.name+': здоровье '+O.hp+' → '+E.hp);else if(E.sh!==O.sh)out.push(O.name+': весь удар в щит, '+O.sh+' → '+E.sh);const a=b2int(B,j),b=b2int(X,j);if(E.st.stun>O.st.stun)out.push('он пропустит ход');else if(a.v&&b.v!==a.v)out.push('его удар '+a.v+' → '+b.v)});
 X.hs.forEach((H,j)=>{const O=B.hs[j];if(O.dn)return;const n=B.hs.length>1?H.name+': ':'';if(H.sh!==O.sh)out.push(n+'щит '+O.sh+' → '+H.sh);if(H.hp!==O.hp)out.push(n+'здоровье '+O.hp+' → '+H.hp);const a=b2inc(B,j),b=b2inc(X,j);if(a&&a!==b)out.push(n+(b?'прилетит '+b+' вместо '+a:'удар врага не пройдёт'))});
 return{X,t:out}}

/* ---------- экран ---------- */
const b2sts=U=>Object.keys(B2ST).filter(k=>U.st[k]).map(k=>`<span class="b2s s-${k}">${B2ST[k][1]}<b>${B2ST[k][0]}</b>${k==='stun'?'':' '+U.st[k]}</span>`).join('')+(U.pow?`<span class="b2s s-pow">💪<b>Удары</b> +${U.pow}</span>`:'');
function b2bar(U,N){const v=N?Math.max(0,N.hp):U.hp,w=x=>Math.max(0,Math.min(100,x/U.max*100)).toFixed(1),up=v>U.hp;
 return`<span class="b2bar"><i style="width:${w(Math.min(v,U.hp))}%"></i>${v!==U.hp?`<u class="${up?'up':''}" style="width:${w(Math.abs(U.hp-v))}%"></u>`:''}<em>${v!==U.hp?U.hp+' → '+v:U.hp+' / '+U.max}</em></span>`}
function b2enemy(B,i,S,P,aim){const E=B.es[i],N=P&&P.X.es[i],same=N&&N.fm.length===E.fm.length,I=E.dn?null:b2int(P&&same&&!N.dn?P.X:B,i);
 return`<button class="b2e ${i?'add':'main'} ${E.dn?'dn':''} ${aim?'aim':''} ${aim&&S.t===i?'tg':''} ${S.act===i?'act':''} ${I&&I.i==='ult'?'ult':''}" id="b2-e${i}" data-a="b2e" data-i="${i}" ${E.dn?'disabled':''}>
 ${I?`<span class="b2i i-${I.i}">${I.i==='stun'?'💫':I.i==='wind'?'⏳':I.i==='guard'?'🛡':I.i==='ult'?'⚠':'⚔'} ${esc(I.s)}</span>`:''}
 <span class="b2p"><img src="${AP}${E.art}.webp" alt="" decoding="async">${E.sh?`<span class="b2sh">🛡 ${E.sh}</span>`:''}${E.fm.length?'<span class="b2l2" title="После этой жизни враг поднимется ещё раз">❤❤</span>':''}</span>
 <span class="b2n">${esc(E.name)}</span>${b2bar(E,same?N:N?{hp:0}:null)}<span class="b2ss">${b2sts(P&&same?N:E)}</span></button>`}
function b2hero(B,i,S,P,aim){const H=B.hs[i],N=P&&P.X.hs[i],inc=H.dn||B.ph!=='me'?0:b2inc(P?P.X:B,i),h=roster.find(x=>x.id===H.id);
 return`<button class="b2h ${H.dn?'dn':''} ${B.cur===i?'cur':''} ${aim?'aim':''} ${aim&&S.t===i?'tg':''}" id="b2-h${i}" data-a="b2h" data-i="${i}" style="--hc:${col(H.color)}">
 <img src="${esc(h?portraitSrc(h):AP+'arch-'+H.arch+'.webp')}" data-fb="${AP}arch-${H.arch}.webp" alt=""><span class="b2hb"><span class="b2n">${esc(H.name)}${B.hs.length>1&&!H.dn?`<small>⚡${H.en}</small>`:''}</span>${b2bar(H,N)}<span class="b2hl"><span class="${N&&N.sh!==H.sh?'chg':''}">🛡 ${N?N.sh:H.sh}</span>${inc?`<span class="b2inc">⚔ −${inc}</span>`:H.dn||B.ph!=='me'?'':`<span class="b2ok">${b2aimed(P?P.X:B,i)?'щит выдержит':'не тронут'}</span>`}</span><span class="b2ss">${b2sts(N||H)}</span></span></button>`}
const b2aimed=(B,j)=>B.ph==='me'&&B.es.some(E=>{if(E.dn||E.st.stun)return false;const M=b2mv(E);return M.v&&(M.all||E.tg===j)});
function b2face(B,i,ci,S){const id=B.hs[i].hand[ci],c=b2eff(B,i,id),can=c.c<=B.hs[i].en,rows=B2KEYS.filter(k=>c[k]).map(k=>`<span class="k-${k}">${B2FX[k][0]}${k==='stun'?'':' '+(k==='pow'||k==='en'?'+':'')+c[k]}${k==='dmg'&&c.aoe?' <small>всем</small>':''}</span>`).join('');
 return`<button class="b2c ${can?'':'no'} ${S.sel===ci?'on':''} ${c.dmg?'a':c.foe?'d':'s'}" data-a="b2c" data-i="${ci}" aria-pressed="${S.sel===ci}" aria-label="${esc(c.n)}, цена ${c.c}. ${esc(b2words(c))}"><span class="b2cost">${c.c}</span>${b2art(id)}<b${c.n.split(/[ :]/).some(w=>w.length>9)?' class="sm"':''}>${esc(c.n)}</b><span class="b2fx">${rows}</span></button>`}
function b2say(B,S,P){const U=B.hs[B.cur];
 if(B.ph==='foe')return'<p class="b2t">Ход врага…</p>';
 if(S.sel!=null&&U.hand[S.sel]){const c=b2eff(B,B.cur,U.hand[S.sel]),can=c.c<=U.en;let w='';
  if(!can){let e=U.en,n=0;while(e<c.c&&n<9){n++;e=b2en(B.r+n)+Math.min(B2.CARRY,e)}w=`<p class="b2wt">Нужно ${c.c} ${b2pl(c.c,'заряд','заряда','зарядов')}, есть ${U.en}. Если приберечь эту карту, её можно будет сыграть ${n===1?'в следующем ходу':'через '+n+' '+b2pl(n,'ход','хода','ходов')}.</p>`}
  return`<div class="b2t"><b>${esc(c.n)}</b> · ${esc(b2words(c))}${P&&P.t.length?`<p class="b2r">${P.t.map(esc).join('<br>')}</p>`:''}${w}<div class="b2gl">${b2gloss(c)}</div></div>${can?`<button class="btn pri" data-a="b2go">Сыграть${b2tn(B,S,c)}</button>`:''}`}
 if(S.info){const[k,i]=[S.info[0],+S.info.slice(1)],V=k==='e'?B.es[i]:B.hs[i];const st=Object.keys(B2ST).filter(x=>V.st[x]).map(x=>`<span class="b2g"><b>${B2ST[x][1]} ${B2ST[x][0]}${x==='stun'?'':' '+V.st[x]}</b> — ${B2ST[x][2]}</span>`).join('');
  const nx=k==='e'&&!V.add?`<span class="b2g">Дальше: ${[1,2].map(q=>{const M=V.mv[(V.mi+q)%V.mv.length];return M.i==='wind'?'готовит приём':M.i==='ult'?'приём «'+esc(M.n)+'»':M.i==='guard'?'закроется щитом':'удар'}).join(', потом ')}. Каждый круг бьёт сильнее.</span>`:'';
  return`<div class="b2t"><b>${esc(V.name)}</b>${k==='e'?' · '+esc(b2int(B,i).s)+'.':''}<div class="b2gl">${st||'<span class="b2g">Состояний нет.</span>'}${V.sh?`<span class="b2g"><b>🛡 Щит ${V.sh}</b> — принимает урон вместо здоровья${k==='h'?', в начале вашего хода спадает':' и спадает в ход врага'}.</span>`:''}${nx}</div></div>`}
 const inc=b2inc(B,B.cur),free=U.hand.some((_,q)=>b2can(B,B.cur,q));
 return`<p class="b2t">${B.r===1?'Над врагом написано, что он сделает. Нажмите на карту — увидите, что изменится. Цена карты слева вверху.':!free?'Заряда больше ни на что не хватает. Завершайте ход: до двух зарядов перейдёт в следующий.':inc>=U.hp?'Осторожно: этот удар вас добьёт. Нужен щит, слабость или оглушение.':inc?'В ход врага прилетит '+inc+'. Закройтесь щитом или бейте первым.':'Врагу вас пока не достать — самое время бить.'}</p>`}
const b2tn=(B,S,c)=>c.foe&&!c.aoe&&b2live(B.es).length>1?' · '+esc(B.es[S.t].name):c.ally&&b2live(B.hs).length>1?' · '+esc(B.hs[S.t].name):'';
function b2Render(){const S=UI.b2,B=S.B,U=B.hs[B.cur],P=B.ph==='me'?b2look(S):null,c=S.sel!=null&&U.hand[S.sel]?b2card(U.hand[S.sel]):null,ae=c&&c.foe&&!c.aoe&&b2live(B.es).length>1,ah=c&&c.ally&&b2live(B.hs).length>1;
 const pre=P?P.X.hs[B.cur].en:U.en,tot=Math.max(U.en,b2en(B.r),pre),free=U.hand.some((_,q)=>b2can(B,B.cur,q)),mates=B.hs.some((H,i)=>i!==B.cur&&!H.dn&&H.hand.some((_,q)=>b2can(B,i,q)));
 const over=B.ph==='win'||B.ph==='lose';
 $('#app').innerHTML=`<div class="b2 ${B.ph==='foe'?'foe':''} ${B.hs.length>2?'many':''}"><div class="b2top"><b>Раунд ${B.r}</b><span class="mut">Новый бой · проба</span>${over?'':`<button class="btn ghost" data-a="b2quit">${S.q?'Точно?':'Сдаться'}</button>`}</div>
 <div class="b2es n${B.es.length}">${B.es.map((_,i)=>b2enemy(B,i,S,P,ae&&!B.es[i].dn)).join('')}</div>
 <div class="b2hs n${B.hs.length}">${B.hs.map((_,i)=>b2hero(B,i,S,P,ah&&!B.hs[i].dn)).join('')}</div>
 ${over?`<div class="b2end"><h2 class="${B.ph==='win'?'g':'bad'}">${B.ph==='win'?'Победа':'Поражение'}</h2><p>Раундов: ${B.r}. ${B.ph==='win'?'Здоровье: '+B.hs.map(H=>esc(H.name)+' '+H.hp+' из '+H.max).join(', ')+'.':'Попробуйте беречь щит к тому ходу, когда враг готовит приём.'}</p><p class="small mut">Это проба: опыт, золото и раны в героев не записываются.</p>
  <button class="btn pri" data-a="b2again">Ещё раз с этим врагом</button><button class="btn" data-a="b2next">Другой враг</button>${B.hs.length===1?'<button class="btn" data-a="b2old">Тот же бой по-старому, чтобы сравнить</button>':''}<button class="btn ghost" data-a="b2home">На главный экран</button></div>`
 :`<div class="b2say">${b2say(B,S,P)}</div>
 <div class="b2en"><b>Заряд</b>${Array.from({length:Math.max(tot,b2en(B.r))},(_,q)=>`<i class="${q<pre?'f':q<U.en?'w':''}"></i>`).join('')}<span>${U.en}${P&&pre!==U.en?' → '+pre:''}</span><span class="mut">в следующем ходу +${b2en(B.r+1)}</span></div>
 <div class="b2hand n${U.hand.length}">${U.hand.map((_,q)=>b2face(B,B.cur,q,S)).join('')}</div>
 <button class="btn ${free||mates?'':'pri'} b2endt" data-a="b2end" ${B.ph==='me'?'':'disabled'}>Конец хода${mates&&!free?' · у товарищей ещё есть заряд':''}</button>`}</div>`}
{const base=renderCore;renderCore=function(){if(UI.scr==='b2'){if(UI.b2){b2Render();renderSheet();renderReveal();return}UI.scr='home'}base()}}

/* ---------- движение ---------- */
const B2SND={dmg:e=>e.v>=12?'heavy':e.v?'hit':'shield',sh:()=>'shield',heal:()=>'heal',regen:()=>'heal',wound:()=>'poison',weak:()=>'debuff',vuln:()=>'debuff',stun:()=>'stun',pow:()=>'buff',wind:()=>'ult',form:()=>'roar',dead:()=>'break'};
const b2ft=e=>e.t==='dmg'?(e.v?'−'+e.v:'')+(e.b?' 🛡−'+e.b:'')+(!e.v&&!e.b?'0':''):e.t==='sh'?'🛡 +'+e.v:e.t==='heal'?(e.v?'+'+e.v+' ❤':'здоровье полное'):e.t==='pow'?'💪 +'+e.v:e.t==='en'?'⚡ +'+e.v:e.t==='skip'?'пропускает ход':e.t==='wind'?'готовит приём!':e.t==='immune'?'уже не оглушить':e.t==='form'?'Поднимается снова!':e.t==='dead'?'повержен':e.t==='flee'?'сбежал':B2ST[e.t]?B2ST[e.t][1]+' '+B2ST[e.t][0]+(e.t==='stun'?'':' +'+e.v):'';
function b2fx(ev){const n={};ev.forEach(e=>{const el=document.getElementById('b2-'+e.w);if(!el)return;const k=n[e.w]=(n[e.w]||0)+1,r=el.getBoundingClientRect(),d=document.createElement('div'),at=(k-1)*170;d.className='b2f f-'+e.t+(e.t==='dmg'&&!e.v?' z':'');d.textContent=b2ft(e);d.style.left=Math.max(50,Math.min(innerWidth-50,r.left+r.width/2))+'px';d.style.top=(r.top+r.height*(e.w[0]==='e'?.42:.3))+'px';d.style.animationDelay=at+'ms';document.body.appendChild(d);setTimeout(()=>d.remove(),1300+at);
  if(e.t==='dmg'&&e.v){el.classList.remove('hurt');void el.offsetWidth;el.classList.add('hurt')}try{const s=B2SND[e.t];if(s)sfx(s(e),at,.8)}catch(x){}})}
function b2do(){const S=UI.b2,B=S&&S.B;if(!S||S.busy||B.ph!=='me'||S.sel==null||!b2can(B,B.cur,S.sel))return;const ev=b2play(B,B.cur,S.sel,S.t);S.sel=null;S.info=null;S.q=0;try{sfx('card',0,.5)}catch(e){}b2save();render();b2fx(ev);if(B.ph==='win')b2fin()}
function b2fin(){try{sfx(UI.b2.B.ph==='win'?'win':'lose',350,.9)}catch(e){}LS.del(B2SAVE)}
async function b2turn(){const S=UI.b2,B=S&&S.B;if(!S||S.busy||B.ph!=='me')return;S.busy=1;S.sel=null;S.info=null;S.q=0;B.ph='foe';const alive=()=>UI.b2===S&&UI.scr==='b2';render();$('#app').scrollTo({top:0,behavior:'smooth'});await b2wait(350);
 for(let i=0;i<B.es.length&&B.ph==='foe';i++){if(B.es[i].dn)continue;if(!alive())return;S.act=i;render();await b2wait(420);const u=b2mv(B.es[i]).i==='ult';const ev=b2act(B,i);S.act=null;render();try{sfx(u?'ult':'foe',0,.7)}catch(e){}b2fx(ev);await b2wait(800+Math.max(0,ev.length-2)*150)}
 if(B.ph==='foe'){const ev=b2tick(B);if(ev.length){if(!alive())return;render();b2fx(ev);await b2wait(850)}}
 S.busy=0;S.act=null;if(B.ph==='foe'){b2round(B);const m=b2live(B.hs);if(!m.includes(B.cur))B.cur=m[0]}if(!alive())return;b2save();render();if(B.ph==='win'||B.ph==='lose')b2fin()}
const b2defT=(B,c)=>c.foe?b2live(B.es)[0]:c.ally?B.cur:0;
const B2A={
 b2c(d){const S=UI.b2,B=S&&S.B;if(!B||S.busy||B.ph!=='me')return;const i=+d.i,c=b2card(B.hs[B.cur].hand[i]);if(!c)return;S.info=null;S.q=0;if(S.sel===i){if(b2can(B,B.cur,i)&&!(c.foe&&!c.aoe&&b2live(B.es).length>1)&&!(c.ally&&b2live(B.hs).length>1)){b2do();return}S.sel=null}else{S.sel=i;S.t=b2defT(B,c);try{sfx('card',0,.25)}catch(e){}}render()},
 b2e(d){const S=UI.b2,B=S&&S.B;if(!B||S.busy||B.ph!=='me')return;const i=+d.i,U=B.hs[B.cur],c=S.sel!=null&&b2card(U.hand[S.sel]);if(c&&c.foe&&!c.aoe&&b2can(B,B.cur,S.sel)){if(S.t===i){b2do();return}S.t=i}else{S.sel=null;S.info=S.info==='e'+i?null:'e'+i}render()},
 b2h(d){const S=UI.b2,B=S&&S.B;if(!B||S.busy||B.ph!=='me')return;const i=+d.i,U=B.hs[B.cur],c=S.sel!=null&&b2card(U.hand[S.sel]);if(B.hs[i].dn)return;if(c&&c.ally&&b2can(B,B.cur,S.sel)&&B.hs.length>1){if(S.t===i){b2do();return}S.t=i}else if(i!==B.cur){B.cur=i;S.sel=null;S.info=null}else{S.sel=null;S.info=S.info==='h'+i?null:'h'+i}render()},
 b2go(){b2do()},b2end(){b2turn()},
 b2quit(){const S=UI.b2;if(!S)return;if(['win','lose'].includes(S.B.ph)){B2A.b2home();return}if(!S.q){S.q=1;render();return}UI.b2=null;LS.del(B2SAVE);UI.scr='home';UI.htab='spar';render()},
 b2home(){UI.b2=null;LS.del(B2SAVE);UI.scr='home';UI.htab='spar';render()},
 b2again(){const l=UI.b2l;b2start(b2list(l.ids),l.k)},b2next(){b2start(b2list(UI.b2l.ids),sparPick().k)},
 b2old(){const l=UI.b2l;UI.b2=null;LS.del(B2SAVE);UI.scr='home';if(localGame()){toast('Сначала закончите текущую экспедицию');render();return}UI.sel=[l.ids[0]];sparStart(l.k)},
 b2mode(d){LS.set('tk.b2m',d.v==='old'?'old':'new');render()},
 b2fight(d){const L=b2list(UI.sel);if(!L.length)return;b2start(L,d.k!=null&&d.k!==''?+d.k:sparPick().k)},
 b2cont(){const s=LS.get(B2SAVE,null);if(!s||!s.B)return;UI.b2={B:s.B,sel:null,t:0,busy:0,info:null};UI.b2l=s.l||{ids:s.B.hs.map(h=>h.id),k:s.B.k};UI.scr='b2';try{sfxLoad()}catch(e){}render()}};
const b2list=ids=>ids.map(id=>roster.find(x=>x.id===id)).filter(x=>x&&!x.watch).slice(0,4);
Object.assign(A,B2A);for(const k in B2A)NORENDER.add(k);

/* ---------- вкладка «Пробный бой» ---------- */
{const base=sparHTML;sparHTML=function(r0,LG){const on=b2On(),sw=`<div class="b2sw" role="group" aria-label="Правила боя"><button class="${on?'on':''}" data-a="b2mode" data-v="new" aria-pressed="${on}">Новый бой</button><button class="${on?'':'on'}" data-a="b2mode" data-v="old" aria-pressed="${!on}">Как сейчас</button></div>`;
 if(!on)return sw+base(r0,LG);const v=UI.sparK==null?'':String(UI.sparK),s=LS.get(B2SAVE,null),h=base('',false),sel=h.match(/<select[\s\S]*?<\/select>/)[0],n=b2list(UI.sel).length;
 return sw+`<p class="small mut">Проба новых правил: враг целиком, пять карт в руке и один ресурс. Отметьте 1–4 героев. Опыт, золото и раны в героев не записываются, кампания пока идёт по-старому.</p>${s&&s.B?'<button class="btn" data-a="b2cont" style="width:100%;margin-bottom:8px">Продолжить начатый бой · раунд '+int(s.B.r,1,999,1)+'</button>':''}${r0}
 <label class="small mut" for="sparsel" style="display:block;margin-top:10px">Враг</label>${sel}<button class="btn pri hgo" data-a="b2fight" ${v!==''?`data-k="${v}"`:''} ${n?'':'disabled'}>${n?'В бой · '+n+' '+heroesWord(n):'Отметьте героев'}</button>`}}
