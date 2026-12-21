// Туманный Компас — новый бой: экран. Правила — в battle.js. Поле, фигурки, выпады, полёт карт и заклинания — те же, что у обычного боя
// (стили .bf, .unit, .zone и fxOne из fight.js); новое — намерение врага, заряд с инициативой и предсказание хода.
// Открывается из «Пробного боя», состояние — UI.b2 = {B, sel выбранная карта, t цель, busy, info}.
const b2On=()=>LS.get('tk.b2m','new')!=='old',B2SAVE='tk.b2',B2DIF=[[0,'Ровня'],[3,'Сильнее'],[6,'Намного сильнее']],b2dif=()=>int(LS.get('tk.b2d',0),0,6,0);
const b2red=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,b2wait=ms=>new Promise(r=>setTimeout(r,b2red()?Math.min(ms,250):ms));
const b2art=id=>{const c=CARDS[id],fb=c.it?`item-${baseIt(c.it)}`:c.ally?'arch-'+c.ally:c.art?'card-'+c.art:'';return`<img class="cart" src="${AP}${c.pic||'card-'+(c.img||id)}.webp"${fb?` data-fb="${AP}${fb}.webp"`:''} alt="" decoding="async">`};
const b2pl=(n,a,b,c)=>{const x=n%100,y=n%10;return x>10&&x<20?c:y===1?a:y>1&&y<5?b:c};
// стиль боя у каждого героя свой, помнится на этом устройстве
const b2sty=h=>{const m=LS.get('tk.b2s',{}),v=m&&m[h.id];return B2STY[v]?v:({ranger:'combo',blade:'heavy'})[h.arch]||'even'};
function b2start(list,k){const st={};list.forEach(h=>st[h.id]=b2sty(h));UI.b2={B:b2new(list,k,b2dif(),st),sel:null,t:0,busy:0,info:null,hp:{}};UI.b2l={ids:list.map(h=>h.id),k};UI.sheet=null;UI.scr='b2';b2save();try{sfxLoad()}catch(e){}render();b2intro()}
const b2save=()=>{const S=UI.b2;if(S&&S.B.ph==='me')LS.set(B2SAVE,{B:S.B,l:UI.b2l,v:3});else if(!S||['win','lose'].includes(S.B.ph))LS.del(B2SAVE)};

/* ---------- слова ---------- */
// что делает карта — полной фразой
function b2words(c){const p=[],q=c.aoe?' всем врагам':'';if(c.dmg)p.push('наносит '+c.dmg+' урона'+q);if(c.sh)p.push('даёт '+c.sh+' щита'+(c.all?' всему отряду':''));if(c.heal)p.push('лечит на '+c.heal+(c.all?' весь отряд':''));if(c.wound)p.push('наносит рану '+c.wound+q);
 if(c.weak)p.push('слабость на '+c.weak+' '+b2pl(c.weak,'раунд','раунда','раундов')+q);if(c.vuln)p.push('уязвимость на '+c.vuln+' '+b2pl(c.vuln,'раунд','раунда','раундов')+q);if(c.stun)p.push('оглушает');if(c.regen)p.push('регенерация '+c.regen+(c.all?' всему отряду':''));if(c.pow)p.push('ваши удары сильнее на '+c.pow+' до конца боя');
 if(c.draw)p.push('берёт '+c.draw+' '+b2pl(c.draw,'карту','карты','карт'));if(c.en)p.push('даёт '+c.en+' '+b2pl(c.en,'заряд','заряда','зарядов'));if(c.cmb)p.push('+'+c.cmb+' урона за каждую карту, уже сыгранную в этот ход');if(c.ifv)p.push('по уязвимому врагу ещё +'+c.ifv);if(c.per)p.push('+'+c.per+' урона за каждое состояние врага');if(c.hold)p.push('щит не спадёт в следующем ходу');if(c.x)p.push('одна на бой');
 const s=p.join(', ');return s?s[0].toUpperCase()+s.slice(1)+'.':''}
// коротко, чем усиленная карта отличается от обычной
const b2diff=(a,b)=>B2KEYS.filter(k=>a[k]!==b[k]&&(a[k]||b[k])).map(k=>B2FX[k][0]+' '+(a[k]||0)+' → '+b[k]).join(', ');
const b2gloss=c=>['wound','weak','vuln','stun','regen'].filter(k=>c[k]).map(k=>`<span class="b2g"><b>${B2ST[k][1]} ${B2ST[k][0]}</b> — ${B2ST[k][2]}</span>`).join('');
// предсказание: играем карту на копии и сравниваем
function b2look(S){const B=S.B,i=B.cur;if(S.sel==null||!b2can(B,i,S.sel))return null;const X=JSON.parse(JSON.stringify(B)),rnd0=Math.random;let ev;try{Math.random=()=>.5;ev=b2play(X,i,S.sel,S.t)}finally{Math.random=rnd0}const out=[],M=B.es[0],N=X.es[0];
 X.es.forEach((E,j)=>{const O=B.es[j];if(!O||O.dn)return;if(E.dn){if(j===0||!N.dn)out.push(E.hp<=0?O.name+' падает':O.name+' сбежит');return}
  if(E.hp!==O.hp)out.push(O.name+': здоровье '+O.hp+' → '+E.hp);else if(E.sh!==O.sh)out.push(O.name+': весь удар в щит, '+O.sh+' → '+E.sh);const a=b2int(B,j),b=b2int(X,j);if(ev.some(e=>e.t==='immune'&&e.w==='e'+j))out.push(O.name+' начеку: оглушить пока нельзя');if(E.st.stun>O.st.stun)out.push(E.boss&&a.i!=='hit'?'пропустит ход, но приём не отменится':'он пропустит ход');else if(a.v&&b.v!==a.v&&N.ph===M.ph)out.push('его удар '+a.v+' → '+b.v)});
 if(N.ph>M.ph&&!N.dn)out.push(N.ph>1?'Осторожно: босс озвереет и позовёт помощь':'Осторожно: босс позовёт приспешников');
 X.hs.forEach((H,j)=>{const O=B.hs[j];if(O.dn)return;const n=B.hs.length>1?H.name+': ':'';if(H.sh!==O.sh)out.push(n+'щит '+O.sh+' → '+H.sh);if(H.hp!==O.hp)out.push(n+'здоровье '+O.hp+' → '+H.hp+(ev.some(e=>e.mir)?' (отражённый удар)':ev.some(e=>e.t==='gaze')?' (ответный взгляд)':''));const a=b2inc(B,j),b=b2inc(X,j);if(a&&a!==b&&!X.es[0].dn)out.push(n+(b?'прилетит '+b+' вместо '+a:'удар врага не пройдёт'))});
 return{X,t:out}}

/* ---------- поле боя ---------- */
// события боя называют бойцов e0, e1…, h0…; на поле это foe, a0…, p0…
const b2id=w=>w==='e0'?'foe':w[0]==='e'?'a'+(w.slice(1)-1):'p'+w.slice(1);
const b2sts=U=>Object.keys(B2ST).filter(k=>U.st[k]).map(k=>`<span class="sti b2s s-${k}" title="${B2ST[k][0]}">${B2ST[k][1]}${k==='stun'?'':U.st[k]}</span>`).join('')+(U.pow?`<span class="sti b2s s-pow" title="Удары сильнее">💪+${U.pow}</span>`:'');
function b2bar(U,N,w,S,cls){const v=N?Math.max(0,N.hp):U.hp,pc=x=>Math.max(0,Math.min(100,x/U.max*100)),lo=Math.min(v,U.hp),lag=S.hp[w]==null?pc(U.hp):S.hp[w];
 return`<div class="ubar ${cls||''}"><i class="lag" data-w="${pc(U.hp)}" style="width:${lag}%"></i><i class="now" style="width:${pc(lo)}%"></i>${v!==U.hp?`<i class="gh ${v>U.hp?'up':''}" style="left:${pc(lo)}%;width:${pc(Math.abs(U.hp-v))}%"></i>`:''}${U.boss?'<i class="mk" style="left:66.6%"></i><i class="mk" style="left:33.3%"></i>':''}<span>${v!==U.hp?U.hp+' → '+v:U.hp+'/'+U.max}</span></div>`}
const b2ic={hit:'⚔',guard:'🛡',ult:'⚠',wind:'⏳',stun:'💫'};
const b2blk=U=>U.sh?`<span class="ublk"><svg><use href="#i-quest"/></svg>${U.sh}</span>`:'';
function b2hUnit(B,i,S,P,aim,big){const H=B.hs[i],N=P&&P.X.hs[i],V=N||H,h=roster.find(x=>x.id===H.id),inc=H.dn||B.ph!=='me'?0:b2inc(P?P.X:B,i);
 return`<div class="unit ${big?'me big2':'pm'} ${H.dn?'down':''} ${aim?'tgt':''} ${aim&&S.t===i?'aim':''}" id="u-p${i}" style="--hc:${col(H.color)}" data-a="b2h" data-i="${i}" role="button" tabindex="0" aria-label="${esc(H.name)}: здоровье ${H.hp} из ${H.max}${inc?', прилетит '+inc:''}"><div class="ti"><img src="${esc(h?portraitSrc(h):AP+'arch-'+H.arch+'.webp')}" data-fb="${AP}arch-${H.arch}.webp" alt="" decoding="async">${b2blk(V)}</div>
 <div class="un">${esc(H.name)}</div>${b2bar(H,N,'p'+i,S)}<div class="usts">${b2sts(V)}</div>${inc?`<span class="uinc">⚔ ${inc}</span>`:B.hs.length>1&&!big&&!H.dn&&H.en&&B.ph==='me'?`<span class="uinc b2free">⚡${H.en}</span>`:''}</div>`}
function b2field(B,S,P){const F=B.es[0],X=P?P.X:B,N=P&&P.X.es[0],U=B.hs[B.cur],c=S.sel!=null&&U.hand[S.sel]?b2card(U.hand[S.sel]):null,ok=c&&b2can(B,B.cur,S.sel),ae=ok&&c.foe&&!c.aoe,ah=ok&&c.ally&&b2live(B.hs).length>1,R=B2RULE[F.rule],over=B.ph==='win'||B.ph==='lose',many=b2live(B.es).length>1;
 const M=F.dn?null:b2int(N&&!N.dn?X:B,0),nx=F.mv[(F.mi+1)%F.mv.length],nt=nx.i==='wind'?'Начнёт готовить приём':nx.i==='ult'?'«'+nx.n+'»':nx.i==='guard'?'Закроется щитом':'Удар';
 const adds=B.es.slice(1).map((E,q)=>{const j=q+1,I=E.dn?null:b2int(X.es[j]&&!X.es[j].dn?X:B,j);return`<div class="unit add ${E.dn?'dead':''} ${ae&&!E.dn?'tgt':''} ${ae&&S.t===j?'aim':''}" id="u-a${q}" data-a="b2e" data-i="${j}" role="button" tabindex="0" aria-label="${esc(E.name)}: здоровье ${E.hp} из ${E.max}"><div class="ti"><img src="${AP}${E.art}.webp" alt="" decoding="async"></div><div class="un">${esc(E.name)}</div>${b2bar(E,P&&X.es[j],'a'+q,S)}<div class="ain">${E.dn?'повержен':I.i==='stun'?'💫 пропустит':'⚔ '+I.v+(B.hs.length>1?' → '+esc(B.hs[E.tg].name):'')}</div><div class="usts">${b2sts(P&&X.es[j]||E)}</div></div>`}).join('');
 return`<div class="bf ${F.boss?'boss':''} ${F.ph>1?'ph2':''}" style="background-image:linear-gradient(180deg,rgba(6,12,15,.2),rgba(6,12,15,.1) 30%,rgba(6,12,15,.92) 78%),url('${AP}${F.art}.webp')"><div class="bf-floor" aria-hidden="true"></div>
  <div class="bf-top"><span class="tag">${F.boss?'Босс':'Бой'} · раунд ${B.r}</span><b>${esc(F.name)}</b>${over?'':`<button class="btn ghost flee" data-a="b2quit">${S.q?'Точно?':'Сдаться'}</button>`}</div>
  ${B.hs.length>1?`<div class="pmini">${B.hs.map((_,i)=>i===B.cur?'':b2hUnit(B,i,S,P,ah&&!B.hs[i].dn,0)).join('')}</div>`:''}
  ${R||B.mod?`<div class="ulw ${B.hs.length>1?'side':''}">${R?`<button class="ulb b2rule" data-a="b2info" data-w="rule">${R.i} <b>${R.n}</b></button>`:''}${B.mod?`<button class="stn" data-a="b2info" data-w="mod">${FIELDS[B.mod].i} ${FIELDS[B.mod].n}</button>`:''}</div>`:''}
  ${b2hUnit(B,B.cur,S,P,ah,1)}
  <div class="unit foe big ${F.dn?'dead':''} ${ae&&!F.dn&&many?'tgt':''} ${ae&&S.t===0&&many?'aim':''}" id="u-foe" style="--hc:#ff6b4a" data-a="b2e" data-i="0" role="button" tabindex="0" aria-label="${esc(F.name)}: здоровье ${F.hp} из ${F.max}"><div class="ti"><img src="${AP}${F.art}.webp" alt="" decoding="async">${b2blk(N||F)}</div><div class="un">${esc(F.name)}</div>${b2bar(F,N,'foe',S,'fhp')}<div class="usts">${b2sts(N||F)}</div></div>
  ${adds?`<div class="adds">${adds}</div>`:''}
  ${over?'':`<div class="zones"><div class="zone b2z ${M&&M.i==='guard'?'z-def':M&&['wind','stun'].includes(M.i)?'z-skl':'z-atk'} ${M&&M.i==='ult'?'now':''}" data-a="b2info" data-w="now" role="button" tabindex="0"><span class="zh">${M?b2ic[M.i]||'⚔':''} Сейчас${M&&M.n&&M.i!=='wind'?' · '+esc(M.n):''}</span><span class="zi">${M?esc(M.s):''}</span></div><div class="zone b2z nx ${nx.i==='guard'?'z-def':nx.i==='wind'?'z-skl':'z-atk'}" data-a="b2info" data-w="next" role="button" tabindex="0"><span class="zh">Потом</span><span class="zi">${esc(nt)}</span></div></div>`}</div>`}

/* ---------- под полем: предсказание, заряд, рука ---------- */
function b2face(B,i,ci,S){const U=B.hs[i],id=U.hand[ci],c=b2eff(B,i,id),fz=U.fz.includes(ci),can=c.c<=U.en&&!fz,free=c.c<b2card(id).c,rows=B2KEYS.filter(k=>c[k]).map(k=>`<span class="k-${k}">${B2FX[k][0]}${k==='stun'?'':' '+(k==='pow'||k==='en'?'+':'')+c[k]}${k==='dmg'&&c.aoe?' <small>всем</small>':''}</span>`).join('');
 return`<button class="b2c ${can?'':'no'} ${fz?'fz':''} ${S.sel===ci?'on':''} ${c.dmg?'a':c.foe?'d':'s'}" data-a="b2c" data-i="${ci}" aria-pressed="${S.sel===ci}" aria-label="${esc(c.n)}, цена ${c.c}. ${esc(b2words(c))}${fz?' Заморожена.':''}"><span class="b2cost ${free?'free':''}">${c.c}</span><span class="cartw">${b2art(id)}</span><b${c.n.split(/[ :]/).some(w=>w.length>9)?' class="sm"':''}>${esc(c.n)}</b><span class="b2fx">${rows}</span>${fz?'<span class="b2ice">❄</span>':''}</button>`}
const b2g=(a,b)=>`<span class="b2g"><b>${a}</b> — ${b}</span>`;
function b2infoHTML(B,w){const F=B.es[0];
 if(w==='rule'){const R=B2RULE[F.rule];return`<div class="b2t"><b>${R.i} ${R.n}</b> — ${R.x}${F.rule==='root'?' ('+b2root(F)+' здоровья)':F.rule==='watch'?' (на '+b2gaze(F)+')':''}.<div class="b2gl"><span class="b2g">${R.h}</span></div></div>`}
 if(w==='mod')return`<div class="b2t"><b>${FIELDS[B.mod].i} ${FIELDS[B.mod].n}</b> — ${B2MOD[B.mod]}.</div>`;
 if(w==='sty'){const s=B2STY[B.hs[B.cur].sty];return`<div class="b2t"><b>Стиль «${s.n}»</b> — ${s.x}. Выбирается перед боем.</div>`}
 if(w==='now'||w==='next')return`<div class="b2t"><b>Что сделает враг</b><div class="b2gl">${F.mv.map((_,q)=>{const M=F.mv[(F.mi+q)%F.mv.length],v=M.v?b2val(F,null,M.v):0;return b2g(q?'Потом':'Сейчас',M.i==='wind'?'готовит приём, не бьёт':(M.n?'«'+esc(M.n)+'»: ':'')+[v?'удар '+v+(M.all&&B.hs.length>1?' каждому':''):'',M.sh?'щит '+M.sh:'',M.heal?'лечится на '+M.heal:'',M.weak?'слабость':'',M.vuln?'уязвимость':''].filter(Boolean).join(', '))}).join('')}<span class="b2g">Дальше всё по кругу, и каждый круг он бьёт сильнее.${F.boss?' На двух третях и на трети здоровья зовёт приспешников. Оглушение его приём не отменяет, а откладывает.':''}</span></div></div>`;
 const V=w[0]==='e'?B.es[+w.slice(1)]:B.hs[+w.slice(1)];if(!V)return'';const st=Object.keys(B2ST).filter(x=>V.st[x]).map(x=>b2g(B2ST[x][1]+' '+B2ST[x][0]+(x==='stun'?'':' '+V.st[x]),B2ST[x][2])).join('');
 return`<div class="b2t"><b>${esc(V.name)}</b>${w[0]==='e'?' · '+esc(b2int(B,+w.slice(1)).s):''}<div class="b2gl">${st||'<span class="b2g">Состояний нет.</span>'}${V.sh?b2g('🛡 Щит '+V.sh,'принимает урон вместо здоровья'+(w[0]==='h'?', спадает в начале вашего хода':', спадает в ход врага')):''}${V.pow?b2g('💪 +'+V.pow,'столько прибавляется к каждому удару'):''}</div></div>`}
function b2say(B,S,P){const U=B.hs[B.cur];if(B.ph==='foe')return'<p class="b2t">Ход врага…</p>';
 if(S.sel!=null&&U.hand[S.sel]){const id=U.hand[S.sel],c=b2eff(B,B.cur,id),c0=b2card(id),fz=U.fz.includes(S.sel),can=c.c<=U.en&&!fz,b=b2eff(B,B.cur,id,1),df=b2diff(c,b),tn=c.foe&&!c.aoe&&b2live(B.es).length>1?B.es[S.t].name:c.ally&&b2live(B.hs).length>1?B.hs[S.t].name:'';let w='';
  if(fz)w='<p class="b2wt">Карта замёрзла до следующего хода.</p>';else if(!can){const ch=b2canCh(B,B.cur)&&c.c===U.en+1;let e=U.en,n=0;while(e<c.c&&n<9){n++;e=b2en(B.r+n)+Math.min(B2STY[U.sty].carry,e)}w=`<p class="b2wt">Нужно ${c.c} ${b2pl(c.c,'заряд','заряда','зарядов')}, есть ${U.en}. ${ch?'Можно добавить один за инициативу ♦ или приберечь карту':n<9?'Если приберечь, сыграете '+(n===1?'в следующем ходу':'через '+n+' '+b2pl(n,'ход','хода','ходов')):'Столько в этом стиле не накопить: добавляйте инициативой ♦'}.</p>`}
  if((c0.draw&&!c.draw)||(c0.en&&!c.en))w+='<p class="b2wt">Добор или заряд от карт в этот ход уже исчерпан.</p>';
  return`<div class="b2t"><b>${esc(c.n)}</b>${tn?' → '+esc(tn):''} · ${esc(b2words(c))}${P&&P.t.length?`<p class="b2r">${P.t.map(esc).join('<br>')}</p>`:''}${w}<div class="b2gl">${b2gloss(c)}</div></div>${can?`<div class="b2go"><button class="btn pri" data-a="b2go">Сыграть</button>${df?`<button class="btn boost" data-a="b2bst" ${U.ini>0?'':'disabled'}>Усилить ♦<small>${U.ini>0?df:'инициативы нет'}</small></button>`:''}</div>`:''}`}
 if(S.info)return b2infoHTML(B,S.info);
 const inc=b2inc(B,B.cur),free=U.hand.some((_,q)=>b2can(B,B.cur,q)),R=B2RULE[B.es[0].rule],wd=b2mv(B.es[0]).i==='wind',car=Math.min(B2STY[U.sty].carry,U.en);
 return`<p class="b2t">${B.r===1?(R?R.i+' '+R.n+': '+R.x+'. '+R.h:'Под врагом написано, что он сделает сейчас и потом. Нажмите на карту — увидите, что изменится.'):!free?'Заряда больше ни на что не хватает.'+(car?' В следующий ход перейдёт '+car+'.':''):wd?'Враг готовит приём и сейчас не ударит: бейте или копите.':inc>=U.hp?'Осторожно: этот удар вас добьёт. Нужен щит, слабость или оглушение.':inc?'В ход врага прилетит '+inc+'. Закрыться, ослабить или рискнуть и бить?':'Врагу вас пока не достать — самое время бить.'}</p>`}
function b2HTML(){const S=UI.b2,B=S.B,U=B.hs[B.cur],P=B.ph==='me'?b2look(S):null,pre=P?P.X.hs[B.cur].en:U.en,cap=Math.max(b2en(B.r),U.en,pre),free=U.hand.some((_,q)=>b2can(B,B.cur,q)),mates=B.hs.some((H,i)=>i!==B.cur&&!H.dn&&H.hand.some((_,q)=>b2can(B,i,q))),over=B.ph==='win'||B.ph==='lose',s=B2STY[U.sty];
 return`<div class="fight b2 ${B.hs.length>2?'many':''}">${b2field(B,S,P)}
 ${over?`<div class="b2end"><h3 class="h3 ${B.ph==='win'?'':'bad'}">${B.ph==='win'?'Победа':'Поражение'} · раундов ${B.r}</h3><p class="small">${B.ph==='win'?'Здоровье: '+B.hs.map(H=>esc(H.name)+' '+H.hp+' из '+H.max).join(', ')+'.':B2RULE[B.es[0].rule]?'Подсказка: '+B2RULE[B.es[0].rule].h:'Подсказка: берегите щит и инициативу к тому ходу, когда враг готовит приём.'}</p>
  <button class="btn pri" data-a="b2again">Ещё раз с этим врагом</button><button class="btn" data-a="b2home">Сменить стиль, колоду или врага</button><button class="btn" data-a="b2next">Случайный враг</button>${B.hs.length===1?'<button class="btn ghost" data-a="b2old">Тот же бой по-старому</button>':''}<p class="small mut">Это проба: опыт, золото и раны не записываются.</p></div>`
 :`<div class="b2say">${b2say(B,S,P)}</div>
 <div class="b2en"><b>Заряд</b>${Array.from({length:cap},(_,q)=>`<i class="${q<pre?'f':q<U.en?'w':''}"></i>`).join('')}<span>${U.en}${P&&pre!==U.en?' → '+pre:''}</span><button class="b2stb" data-a="b2info" data-w="sty">${s.i} ${s.n}</button><button class="btn sm b2ini" data-a="b2ch" ${b2canCh(B,B.cur)?'':'disabled'} aria-label="Потратить инициативу: плюс один заряд. Осталось ${U.ini}">${Array.from({length:Math.max(B2.INI,U.ini)},(_,q)=>`<em class="${q<U.ini?'on':''}">♦</em>`).join('')} +1</button></div>
 <div class="b2hand n${U.hand.length}">${U.hand.map((_,q)=>b2face(B,B.cur,q,S)).join('')}</div>
 <button class="btn ${free||mates?'':'pri'} b2endt" data-a="b2end" ${B.ph==='me'?'':'disabled'}>Конец хода${mates&&!free?' · у товарищей ещё есть заряд':''}</button>`}</div>`}
{const base=sheetHTML;sheetHTML=function(S){return S&&S.kind==='b2'?(UI.b2?b2HTML():''):base(S)}}
{const base=curSheet;curSheet=function(){return UI.scr==='b2'&&UI.b2&&!UI.sheet?{kind:'b2'}:base()}}
{const base=renderCore;renderCore=function(){if(UI.scr==='b2'){if(UI.b2){if($('#app').innerHTML)$('#app').innerHTML='';renderSheet();renderReveal();b2lag();return}UI.scr='home'}base()}}
// полоски здоровья: светлый след догоняет настоящее значение
function b2lag(){const S=UI.b2;if(!S)return;document.querySelectorAll('#sheet .b2 .unit').forEach(u=>{const b=u.querySelector('.lag');if(b)S.hp[u.id.slice(2)]=+b.dataset.w});requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('#sheet .b2 .lag').forEach(b=>{b.style.width=b.dataset.w+'%'})))}

/* ---------- движение ---------- */
const b2bf=()=>document.querySelector('#sheet .bf');
function b2cap(html,cls,at,ms){setTimeout(()=>{const b=b2bf();if(!b)return;const d=document.createElement('div');d.className='fcap '+cls;d.innerHTML=html;b.appendChild(d);setTimeout(()=>d.remove(),ms||1700)},at||0)}
function b2intro(){const S=UI.b2;if(!S||b2red())return;document.querySelector('#u-foe')?.classList.add('enter');document.querySelectorAll('#sheet .unit.me,#sheet .unit.pm,#sheet .unit.add').forEach(u=>u.classList.add('enter'));document.querySelectorAll('#sheet .zone').forEach((z,i)=>{z.style.animationDelay=(250+i*120)+'ms';z.classList.add('enter')});b2deal();
 const R=B2RULE[S.B.es[0].rule];if(R)b2cap('<small>Правило босса</small>'+R.i+' '+R.n,'big stc',500,2200);if(S.B.mod)b2cap('<small>Погода боя</small>'+FIELDS[S.B.mod].i+' '+FIELDS[S.B.mod].n,'fld',R?2400:900,3200)}
const b2deal=()=>{if(!b2red())document.querySelectorAll('#sheet .b2c').forEach((c,i)=>{c.style.animationDelay=i*70+'ms';c.classList.add('deal')})};
// карта летит к цели, на поле — её заклинание, герой делает выпад
function b2throw(id,tg){const c=CARDS[id],bf=b2bf();if(!bf){UI.fly=null;return 0}const o=b2card(id),B=UI.b2.B;b2cap((B.hs.length>1?`<small>${esc(B.hs[B.cur].name)}</small>`:'')+esc(c.n),'t-'+(o.dmg?'atk':o.foe?'skl':'def')+(c.fx?' fx-'+c.fx:''));
 if(b2red()){UI.fly=null;return 0}
 if(c.fx){const sp=document.createElement('div');sp.className='spfx sp-'+c.fx;bf.appendChild(sp);setTimeout(()=>sp.remove(),1600);if(c.fx==='blast'||c.fx==='storm'){bf.classList.remove('bshake');void bf.offsetWidth;bf.classList.add('bshake')}}
 const r=UI.fly,el=document.getElementById('u-'+tg);UI.fly=null;let lead=120;if(r&&el){const g=document.createElement('div');g.className='flycard';g.innerHTML=r.html;Object.assign(g.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});document.body.appendChild(g);const t=(el.querySelector('.ti')||el).getBoundingClientRect();
  g.animate([{transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},{transform:`translate(${(t.left+t.width/2-r.x-r.w/2).toFixed(0)}px,${(t.top+t.height/2-r.y-r.h/2).toFixed(0)}px) scale(.3) rotate(${tg[0]==='p'?-10:14}deg)`,opacity:.15}],{duration:360,easing:'cubic-bezier(.5,0,.7,1)'}).onfinish=()=>g.remove();setTimeout(()=>g.remove(),900);lead=300}
 if(o.dmg){const u=document.querySelector('#sheet .unit.me');if(u){u.classList.remove('strike');void u.offsetWidth;u.classList.add('strike')}}return lead}
const B2SND={dmg:e=>e.v>=12?'heavy':e.v?'hit':'shield',sh:()=>'shield',heal:()=>'heal',regen:()=>'heal',wound:()=>'poison',weak:()=>'debuff',vuln:()=>'debuff',stun:()=>'stun',pow:()=>'buff',form:()=>'roar',come:()=>'roar',dead:()=>'break'};
function b2fx(ev,lead,mute){const n={};let far=0,came=0;ev.forEach(e=>{const who=b2id(e.w),k=n[e.w]=(n[e.w]||0)+1,at=(lead||0)+(k-1)*170;far=Math.max(far,at);const f=(t,x)=>setTimeout(()=>fxOne({t,who,...x}),at);
  if(e.t==='dmg')f('dmg',{v:e.v,b:e.b,k:e.wd?'bleed':e.st?'storm':e.mir?'thorns':''});else if(e.t==='sh')f('blk',{v:e.v});else if(e.t==='heal')f('heal',{v:e.v});else if(e.t==='dead')f('st',{k:'повержен'});else if(e.t==='flee')f('close',{k:'flee'});
  else if(e.t==='form')b2cap('<small>Последняя треть</small>'+esc(UI.b2.B.es[0].name),'big ult',at,2100);else if(e.t==='come'){f('st',{k:'на подмогу!'});if(!came){came=1;b2cap('Приспешники!','big warn',at,2100)}}else if(e.t==='gaze')f('st',{k:'взгляд в ответ'});
  else f('st',{k:e.t==='pow'?'удары +'+e.v:e.t==='en'?'+'+e.v+' заряд':e.t==='skip'?'пропускает ход':e.t==='wind'?'готовит приём!':e.t==='immune'?'пока не оглушить':B2ST[e.t]?B2ST[e.t][0].toLowerCase()+(e.t==='stun'?'':' +'+e.v):String(e.t)});
  if(!mute)try{const s=B2SND[e.t];if(s)sfx(s(e),at,.8)}catch(x){}});return far}
function b2do(bst){const S=UI.b2,B=S&&S.B;if(!S||S.busy||B.ph!=='me'||S.sel==null||!b2can(B,B.cur,S.sel))return;const i=B.cur,id=B.hs[i].hand[S.sel],c=b2card(id);flyFrom(document.querySelector('.b2c.on'));const tg=c.foe?(c.aoe?'foe':b2id('e'+S.t)):c.ally?'p'+S.t:'p'+i;
 const ev=b2play(B,i,S.sel,S.t,bst);S.sel=null;S.info=null;S.q=0;b2save();render();const lead=b2throw(id,tg);if(bst)b2cap('Усилено ♦','brk',350,1300);try{sfxCard(CARDS[id],lead,0)}catch(e){}b2fx(ev,lead,true);if(ev.some(e=>e.t==='come'||e.t==='form'))try{sfx('roar',lead+200,.9)}catch(e){}if(B.ph!=='me')b2fin()}
function b2fin(){try{sfx(UI.b2.B.ph==='win'?'win':'lose',500,.9)}catch(e){}LS.del(B2SAVE)}
async function b2turn(){const S=UI.b2,B=S&&S.B;if(!S||S.busy||B.ph!=='me')return;S.busy=1;S.sel=null;S.info=null;S.q=0;B.ph='foe';const alive=()=>UI.b2===S&&UI.scr==='b2';render();b2cap('Ход врага','en');await b2wait(650);
 for(let i=0;i<B.es.length&&B.ph==='foe';i++){const E=B.es[i];if(E.dn)continue;if(!alive())return;const M=b2mv(E),sk=E.st.stun>0,u=M.i==='ult'&&!sk;if(u){b2cap('⚠ «'+esc(M.n)+'»!','big ult',0,2100);await b2wait(650);if(!alive())return}
  const ev=b2act(B,i);render();if(!sk&&M.v)fxOne({t:'lunge',who:b2id('e'+i)});if(ev.some(e=>e.t==='wind'))b2cap('<small>Враг готовит приём</small>'+esc(M.n),'big warn',150,2000);try{sfx(u?'ult':'foe',0,.7)}catch(e){}const far=b2fx(ev,240);await b2wait(780+far)}
 if(B.ph==='foe'){const ev=b2tick(B);if(ev.length){if(!alive())return;render();const f=b2fx(ev,60);await b2wait(700+f)}}
 S.busy=0;const nr=B.ph==='foe';if(nr){b2round(B);const m=b2live(B.hs);if(!m.includes(B.cur))B.cur=m[0]}if(!alive())return;b2save();render();if(nr)b2deal();else b2fin()}
const b2defT=(B,c)=>c.foe?b2live(B.es)[0]:c.ally?B.cur:0,b2idle=()=>{const S=UI.b2;return S&&!S.busy&&S.B.ph==='me'?S:null};
const b2list=ids=>ids.map(id=>roster.find(x=>x.id===id)).filter(x=>x&&!x.watch).slice(0,4);
const B2A={
 b2c(d){const S=b2idle();if(!S)return;const B=S.B,i=+d.i,c=b2card(B.hs[B.cur].hand[i]);if(!c)return;S.info=null;S.q=0;if(S.sel===i)S.sel=null;else{S.sel=i;S.t=b2defT(B,c);try{sfx('card',0,.25)}catch(e){}}render()},
 b2e(d){const S=b2idle();if(!S)return;const B=S.B,i=+d.i,c=S.sel!=null&&b2card(B.hs[B.cur].hand[S.sel]);if(c&&c.foe&&!c.aoe&&b2can(B,B.cur,S.sel)&&!B.es[i].dn){if(S.t===i){b2do();return}S.t=i}else if(!B.es[i].dn){S.sel=null;S.info=S.info==='e'+i?null:'e'+i}render()},
 b2h(d){const S=b2idle();if(!S)return;const B=S.B,i=+d.i,c=S.sel!=null&&b2card(B.hs[B.cur].hand[S.sel]);if(B.hs[i].dn)return;if(c&&c.ally&&b2can(B,B.cur,S.sel)&&B.hs.length>1){if(S.t===i){b2do();return}S.t=i}else if(i!==B.cur){B.cur=i;S.sel=null;S.info=null;render();b2deal();return}else{S.sel=null;S.info=S.info==='h'+i?null:'h'+i}render()},
 b2info(d){const S=b2idle();if(!S)return;S.sel=null;S.info=S.info===d.w?null:d.w;render()},
 b2ch(){const S=b2idle();if(!S)return;const ev=b2charge(S.B,S.B.cur);if(!ev.length)return;b2save();render();b2fx(ev);try{sfx('buff',0,.7)}catch(e){}},
 b2go(){b2do(false)},b2bst(){b2do(true)},b2end(){b2turn()},
 b2quit(){const S=UI.b2;if(!S)return;if(!S.q){S.q=1;render();return}B2A.b2home()},
 b2home(){UI.b2=null;LS.del(B2SAVE);UI.scr='home';UI.htab='spar';render()},
 b2again(){const l=UI.b2l;b2start(b2list(l.ids),l.k)},b2next(){b2start(b2list(UI.b2l.ids),sparPick().k)},
 b2old(){const l=UI.b2l;UI.b2=null;LS.del(B2SAVE);UI.scr='home';if(localGame()){toast('Сначала закончите текущую экспедицию');render();return}UI.sel=[l.ids[0]];sparStart(l.k)},
 b2mode(d){LS.set('tk.b2m',d.v==='old'?'old':'new');render()},b2lvl(d){LS.set('tk.b2d',+d.v);render()},
 b2sty(d){if(!B2STY[d.v])return;const m=LS.get('tk.b2s',{})||{};m[d.id]=d.v;LS.set('tk.b2s',m);render()},
 b2fight(d){const L=b2list(UI.sel);if(!L.length)return;b2start(L,d.k!=null&&d.k!==''?+d.k:sparPick().k)},
 b2cont(){const s=LS.get(B2SAVE,null);if(!s||!s.B||s.v!==3)return;UI.b2={B:s.B,sel:null,t:0,busy:0,info:null,hp:{}};UI.b2l=s.l||{ids:s.B.hs.map(h=>h.id),k:s.B.k};UI.scr='b2';try{sfxLoad()}catch(e){}render()}};
Object.assign(A,B2A);for(const k in B2A)NORENDER.add(k);

/* ---------- вкладка «Пробный бой» ---------- */
{const base=sparHTML;sparHTML=function(r0,LG){const on=b2On(),sw=`<div class="b2sw" role="group" aria-label="Правила боя"><button class="${on?'on':''}" data-a="b2mode" data-v="new" aria-pressed="${on}">Новый бой</button><button class="${on?'':'on'}" data-a="b2mode" data-v="old" aria-pressed="${!on}">Как сейчас</button></div>`;
 if(!on)return sw+base(r0,LG);const v=UI.sparK==null?'':String(UI.sparK),s=LS.get(B2SAVE,null),h=base('',false),sel=h.match(/<select[\s\S]*?<\/select>/)[0],L=b2list(UI.sel),n=L.length,R=UI.sparK!=null&&UI.sparK>=DB0?Object.values(B2RULE).find(x=>x.b===Math.floor((UI.sparK-DB0)/DHOUR.length)):null;
 return sw+`<p class="small mut">Проба новых правил: враг целиком, пять карт, заряд и инициатива. Отметьте 1–4 героев. Опыт, золото и раны не записываются, кампания пока идёт по-старому.</p>${s&&s.B&&s.v===3?'<button class="btn" data-a="b2cont" style="width:100%;margin-bottom:8px">Продолжить начатый бой · раунд '+int(s.B.r,1,999,1)+'</button>':''}${r0}
 ${L.map(x=>{const c=b2sty(x);return`<div class="b2sty"><b>Стиль боя · ${esc(x.name)}</b><div class="b2sw" role="group">${Object.entries(B2STY).map(([k,t])=>`<button class="${c===k?'on':''}" data-a="b2sty" data-id="${esc(x.id)}" data-v="${k}" aria-pressed="${c===k}">${t.i} ${t.n}</button>`).join('')}</div><p class="small mut">${B2STY[c].x[0].toUpperCase()+B2STY[c].x.slice(1)}.</p></div>`}).join('')}
 <label class="small mut" for="sparsel" style="display:block;margin-top:10px">Враг. Хозяева лабиринтов — внизу списка</label>${sel}
 ${R?`<p class="small b2rl">${R.i} <b>${R.n}</b>: ${R.x}. ${R.h}</p>`:''}
 <div class="b2sw b2dif" role="group" aria-label="Сила врага">${B2DIF.map(([q,t])=>`<button class="${b2dif()===q?'on':''}" data-a="b2lvl" data-v="${q}" aria-pressed="${b2dif()===q}">${t}</button>`).join('')}</div>
 <button class="btn pri hgo" data-a="b2fight" ${v!==''?`data-k="${v}"`:''} ${n?'':'disabled'}>${n?'В бой · '+n+' '+heroesWord(n):'Отметьте героев'}</button>`}}
