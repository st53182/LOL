// Туманный Компас — стены на поле боя, сила вещей и вытягивание здоровья. Правила; экран — внизу этого же файла.
// Стена стоит перед стороной: в походе своя — B.wall, вражеская — B.es[0].wall, в дуэли — у каждого бойца U.wall. W={k вид, hp, max, v сила ответа, n сколько ходов простоит}.
// hold 1 — держит обычные удары целиком, 2 — ещё и чары по одной цели. Всё, что проходит сквозь стену, слабее на cut, а от противоположной стихии (wk) — ещё на B2WOP. Сколько стена погасила, столько прочности и потеряла.
// Обычный удар — стальная карта, даже если стихию ей дало оружие; чары — карты со своей стихией. Раны, мины и стихийные реакции стену не замечают.
const B2WL={
 ice:{i:'🧊',n:'Ледяная стена',hold:1,cut:.25,wk:'fire',x:'обычные удары держит целиком, чары ослабляет на четверть, а огонь — вдвое'},
 stone:{i:'🧱',n:'Каменная стена',hold:2,cut:.25,wk:'bolt',x:'держит целиком и удары, и чары по одной цели, удары по всем ослабляет на четверть. Молния, даже пробив её, теряет половину силы'},
 thorn:{i:'🌵',n:'Терновая стена',hold:1,cut:.25,wk:'fire',x:'держит обычные удары, и каждый, кто в неё бьёт, получает рану. Чары ослабляет на четверть, а огонь — вдвое'},
 fire:{i:'🔥',n:'Огненная стена',hold:0,cut:.25,wk:'cold',x:'любой урон сквозь неё слабее на четверть, холод — вдвое. Кто бьёт обычным ударом, обожжётся'},
 bolt:{i:'⚡',n:'Грозовая сеть',hold:0,cut:.25,wk:'steel',x:'чары сквозь неё слабее на четверть, обычные удары — вдвое, а бьющего бьёт током и ослабляет'},
 mist:{i:'🌫',n:'Стена тумана',hold:0,cut:.5,wk:'bolt',x:'любой урон сквозь неё слабее вдвое, молния — на три четверти'}},B2WOP=.25,B2WLK=Object.keys(B2WL);
const B2WE={cold:'ice',steel:'stone',poison:'thorn',fire:'fire',bolt:'bolt',mist:'mist'};
const b2wlOf=o=>o&&o.wall&&o.wall.hp>0&&B2WL[o.wall.k]?o.wall:null,b2wlHost=(B,s)=>s?B.es[0]:B.d?B.hs[0]:B,b2wall=(B,s)=>b2wlOf(b2wlHost(B,s));
const b2phys=c=>{const o=c&&b2card(c.id);return!!o&&!o.spl&&o.el==='steel'};
function b2wlSet(B,s,k,hp,v,n,ev){b2wlHost(B,s).wall={k,hp,max:hp,v,n};ev.push({w:'w'+s,t:'wall',v:B2WLK.indexOf(k)})}
function b2wlDrop(B,s,ev){delete b2wlHost(B,s).wall;ev.push({w:'w'+s,t:'wdead'})}
// какую долю урона стихии el стена гасит
const b2wlCut=(W,el)=>B2WL[W.k].cut+(B2WL[W.k].wk===el?B2WOP:0);
// удар силой v стихией el о стену W: d — сколько снял с прочности, left — какая доля удара прошла дальше. o: phys обычный удар, aim бьют в саму стену, all удар по всем или приём, m во сколько раз больнее стене
function b2wlTake(W,v,el,o){const K=B2WL[W.k],op=K.wk===el,m=o.m||1,cut=b2wlCut(W,el);
 if(o.aim){const h=Math.max(1,Math.round(v*m*(op?2:1))),d=Math.min(W.hp,h);return{d,left:K.hold||W.k==='mist'?(h-d)/h:0}}
 if(!o.all&&K.hold>(o.phys?0:1)){const h=Math.max(1,Math.round(v*m)),d=Math.min(W.hp,h);return{d,left:(h-d)/h*(op?1-cut:1)}}
 const a=Math.max(1,Math.round(v*cut));return{d:Math.min(W.hp,Math.max(a,o.phys&&!o.all?Math.ceil(v*.4*m):0)),left:1-cut*Math.min(1,W.hp/a)}}
function b2wlHurt(B,s,W,d,ev){if(d<=0)return;W.hp-=d;ev.push({w:'w'+s,t:'dmg',v:d,b:0});if(W.hp<=0)b2wlDrop(B,s,ev)}
// ответ стены тому, кто ударил
function b2wlBack(W,T,ev,w,k){const v=Math.max(1,Math.round(W.v*(k||1)));if(W.k==='fire'||W.k==='bolt'){b2raw(T,b2elm(T.res?T:null,v,W.k),ev,w);if(W.k==='bolt'&&T.hp>0)b2add(T,'weak',1,ev,w)}else if(W.k==='thorn')b2add(T,'wound',v,ev,w)}
const b2wlN=(B,U,v)=>Math.round((v+b2stat(U,'agi',2))*(1+b2px(B,U,'wl')/100)*(b2seal(U,'mason')?1.33:1)*(B.d?1:1+.06*((B.L||1)-1)));
const b2wlV=(B,U,k)=>k==='ice'||k==='stone'||k==='mist'?0:k==='thorn'?2:Math.round(((k==='fire'?6:4)+Math.floor((U.b.mind||0)*.6))*(B.d?1:1+.06*((B.L||1)-1)));
// карта, которая строит, чинит, ломает или обходит стены: до удара
function b2wallPre(B,i,c,ev){const U=B.hs[i],E=b2wall(B,1);
 if(c.wbr&&E)b2wlDrop(B,1,ev);
 if(c.wtk&&E){const H=b2wlHost(B,0);delete b2wlHost(B,1).wall;H.wall={...E,n:Math.max(E.n,2)};ev.push({w:'w0',t:'wtake'})}
 if(c.wby){U.ovr=1;ev.push({w:'h'+i,t:'wleap'})}
 if(c.wbm&&b2wall(B,0))b2wlDrop(B,0,ev);
 if(c.wal){const O=b2wall(B,0),same=O&&O.k===c.wal;b2wlSet(B,0,c.wal,b2wlN(B,U,c.whp)+(same?Math.round(O.hp*.5):0),b2wlV(B,U,c.wal),b2seal(U,'mason')?4:3,ev)}
 if(c.wfx){const W=b2wall(B,0);if(W){const v=b2wlN(B,U,c.wfx);W.hp+=v;W.max=Math.max(W.max,W.hp);W.n=Math.min(6,W.n+1);ev.push({w:'w0',t:'wfix',v})}}}
// удар картой героя по врагу за стеной: возвращает, какой силы удар идёт дальше
function b2wallHit(B,i,v,c,ev,aim){const U=B.hs[i],W=b2wall(B,1),ph=b2phys(c);if(!W||U.ovr&&!aim)return v;const r=b2wlTake(W,Math.max(1,b2val(U,null,v,c.el)),c.el,{phys:ph,aim,m:c.wbk,all:c.aoe});b2wlHurt(B,1,W,r.d,ev);if(ph&&!c.aoe){b2wlBack(W,U,ev,'h'+i,U.wdr?.5:1);if(W.v)U.wdr=1}return U.hp<=0?0:Math.round(v*r.left)}
// цепная молния и круги стихий: стена их тоже ослабляет
function b2wlVia(B,v,el,ev){const W=b2wall(B,1);if(!W||v<=0||(B.hs[B.cur]||{}).ovr)return v;const r=b2wlTake(W,v,el,{all:1});b2wlHurt(B,1,W,r.d,ev);return Math.max(1,Math.round(v*r.left))}
// приспешник бьёт в стену: зверь — всегда обычный удар
function b2wallPet(B,P,v,ev){const W=b2wall(B,1);if(!W)return v;const r=b2wlTake(W,Math.max(1,b2val({pow:P.pow,st:P.st,el:P.el},null,v,P.el)),P.el,{phys:1});b2wlHurt(B,1,W,r.d,ev);b2wlBack(W,P,ev,b2pw(B,P),.6);if(P.hp<=0){P.hp=0;P.dn=1;ev.push({w:b2pw(B,P),t:'dead'});return 0}return Math.round(v*r.left)}
// враги ставят стены вместо обычного прикрытия: через раз
const b2wallNext=(B,E)=>!!(E.wsp&&!E.dn&&!b2wall(B,1)&&!(E.wsp.c>0));
function b2wallFoe(B,E,ev){const s=E.wsp;if(!s)return false;if(!b2wallNext(B,E)){if(s.c>0)s.c--;return false}s.c=1;b2wlSet(B,1,s.k,s.hp,s.v,4,ev);return true}
// враг бьёт в нашу стену
function b2wlSw(B,E,W,M){const v=b2val(E,null,b2fog(B,E,M.v)),r=b2wlTake(W,Math.max(1,v),E.el,{phys:1,all:M.i==='ult'}),x=M.v*r.left;return{r,M:r.left>=1?M:{...M,v:x<1?0:Math.round(x),...(x<1?{wound:0,weak:0,vuln:0}:{wound:M.wound?Math.max(1,Math.round(M.wound*r.left)):0})}}}
function b2wallSwing(B,E,M,w,ev){const W=b2wall(B,0),q=b2wlSw(B,E,W,M);b2wlHurt(B,0,W,q.r.d,ev);if(M.i!=='ult')b2wlBack(W,E,ev,w,E.wdr?.5:1);return q.M}
const b2wallHolds=B=>{const W=b2wall(B,0);return!!W&&B2WL[W.k].hold>0};
// для предсказаний: сколько ударов остановит стена, не меняя бой
function b2wallQ(B){const W0=b2wall(B,0),W=W0&&{...W0};return(E,M)=>{if(!W||W.hp<=0||!M.v)return M;const q=b2wlSw(B,E,W,M);W.hp-=q.r.d;return q.M}}
// срок: своя стена стареет в начале хода хозяина, вражеская — в начале его хода
const b2wlAge=(B,s,ev)=>{const W=b2wall(B,s);if(W&&--W.n<=0)b2wlDrop(B,s,ev)};
{const base=b2begin;b2begin=function(B,i,ev){if(B.d||i===b2live(B.hs)[0])b2wlAge(B,0,ev);return base(B,i,ev)}}
{const base=b2act;b2act=function(B,i){const E=B.es[i],pre=[];if(!i&&!B.d&&E&&!E.dn&&!E.st.stun)b2wlAge(B,1,pre);const ev=base(B,i);return pre.length?[...pre,...ev]:ev}}
{const base=b2foes;b2foes=function(k,L,n,o){const es=base(k,L,n,o),E=es[0],q=o||{},th=thrK(k)||q.th||0;if(!E.mv.some(m=>m.i==='guard'))return es;const lead=E.boss||E.el1,p=lead?1:L<3?0:.22+.05*th+(q.dep?.08:0);if(Math.random()>=p)return es;
 const hit=Math.max(...E.mv.map(m=>m.v||0));E.wsp={k:B2WE[E.el]||'stone',hp:Math.max(8,Math.round(E.max*(E.boss?.06:.13))),v:B2WE[E.el]==='thorn'?2:Math.max(3,Math.round(hit*.2)),c:0};return es}}

/* ---------- сила вещей ---------- */
// у вещи — pw:{вид: процент}. Проценты с надетого складываются до предела cap; в дуэли действует половина
const B2PX={sp:{n:'заклинания и чары',cap:40},ph:{n:'удары оружием',cap:40},fire:{n:'огонь',cap:40},cold:{n:'холод',cap:40},bolt:{n:'молния',cap:40},poison:{n:'яд и раны',cap:40},mist:{n:'туман',cap:40},pa:{n:'удар зверей',cap:50},pl:{n:'здоровье зверей',cap:60},ls:{n:'вытягивание здоровья',cap:15},wl:{n:'прочность стен',cap:60},sh:{n:'щит',cap:25},hl:{n:'лечение',cap:50},cir:{n:'круги стихий',cap:60}};
const pwStr=p=>Object.keys(p).filter(k=>B2PX[k]).map(k=>B2PX[k].n+' +'+p[k]+'%').join(', ');
function b2power(h){const o={};for(const id of eqList(h)){const p=IT[id]&&IT[id].pw;if(p)for(const k in p)o[k]=Math.min(B2PX[k].cap,(o[k]||0)+p[k])}return Object.fromEntries(Object.keys(B2PX).filter(k=>o[k]).map(k=>[k,o[k]]))}
const MSN={h:4,s:3}; // печать «Зодчий»: прибавка к лечению и щиту за своей стеной, в дуэли вдвое больше
const b2px=(B,U,k)=>U&&U.px&&U.px[k]?U.px[k]*(B&&B.d?.5:1):0;
// свойства вещей: p — сила на первом ранге, на втором ×1,5, на третьем ×2
const GAFP={fire:{fire:8},venom:{poison:8},star:{bolt:8},frost:{cold:8},fog:{mist:8},thorn:{wl:12},blood:{ls:3},beast:{pa:9},stone:{sh:5},wind:{ph:5},echo:{cir:12},dawn:{hl:12},moss:{pl:12},rune:{sp:8},alpha:{pa:6,pl:8},leech:{ls:4},fort:{wl:15,sh:3},edge:{ph:8},ring:{cir:12,sp:3}},GAFR=[0,1,1.5,2];
for(const id in IT){const it=IT[id];if(!it.sl||it.pw)continue;const e=b2itEl(id);let p=null,m=1;if(it.lord){p=e==='steel'?{ph:8,sh:5}:{[e]:10,sp:4};m=it.lord>1?1.6:1}else if(it.af){p=GAFP[it.af];m=GAFR[it.rk||1]}else if(it.r)p=e==='steel'?{ph:6}:e?{[e]:7}:{sp:5};
 if(p){it.pw={};for(const k in p)it.pw[k]=Math.round(p[k]*m)}}
{const base=b2hero;b2hero=function(h,s){const U=base(h,s);U.px=b2power(h);return U}}
{const base=b2effX;b2effX=function(B,U,c,o,bst){o=base(B,U,c,o,bst);const X=k=>b2px(B,U,k),el=B2PX[o.el]?X(o.el):0,mg=!b2phys(c)&&!c.pet,up=(k,p)=>{if(o[k]&&p)o[k]=Math.round(o[k]*(1+p/100)+1e-9)};
 if(o.dmg){up('dmg',(mg?X('sp'):X('ph'))+el);const l=X('ls');if(l)o.lsp=l/100}up('bmb',X('sp')+el);if(o.wound)up('wound',X('poison')+(mg?X('sp')*.5:0));up('sh',X('sh'));up('heal',c.rwd?0:X('hl'));up('regen',X('hl'));
 if(o.pet&&(X('pa')||X('pl')))o.pet={...o.pet,atk:Math.round(o.pet.atk*(1+X('pa')/100)),hp:Math.round(o.pet.hp*(1+X('pl')/100))};if(o.pb&&(X('pa')||X('pl')))o.pb={...o.pb,...(o.pb.atk?{atk:Math.round(o.pb.atk*(1+X('pa')/100))}:{}),...(o.pb.hp?{hp:Math.round(o.pb.hp*(1+X('pl')/100))}:{})};
 const W=b2wall(B,0);if(c.wbm)o.dmg+=W?Math.round(W.hp*(B.d?.8:.7)):0;if(c.won&&W)o.dmg+=c.won;if(W&&o.dmg&&mg&&b2seal(U,'mason'))o.dmg+=4;if(W&&b2seal(U,'mason')){if(o.heal&&!c.rwd)o.heal+=MSN.h*(B.d?2:1);if(o.sh&&!c.wal)o.sh+=MSN.s*(B.d?2:1)}return o}}

/* ---------- слова ---------- */
{const base=b2wordsX;b2wordsX=function(c){const p=base(c);if(c.wal)p.push('ставит перед вами: '+B2WL[c.wal].n.toLowerCase()+', прочность от '+c.whp+' (с ловкостью больше), на 3 хода — '+B2WL[c.wal].x);if(c.wfx)p.push('чинит вашу стену на '+c.wfx+' и продлевает её на ход');if(c.wbr)p.push('сначала сносит стену врага');if(c.wbk)p.push('стену бьёт сильнее в '+c.wbk+' раза');if(c.wby)p.push('до конца хода ваши удары обходят стену врага');if(c.wbm)p.push('обрушивает вашу стену на врага: чем она прочнее, тем больнее');if(c.won)p.push('+'+c.won+' урона, пока стоит ваша стена');if(c.wtk)p.push('забирает стену врага себе');return p}}
const b2rowsW=c=>[c.wal?B2WL[c.wal].i+' '+c.whp:'',c.wfx?'🧱 +'+c.wfx:'',c.wbr?'🧱✕':'',c.wbk?'🧱 ×'+c.wbk:'',c.wby?'🧱⤴':'',c.wbm?'🧱→⚔':'',c.won?'🧱: +'+c.won:'',c.wtk?'🧱⇄':''].filter(Boolean).map(x=>'<span class="k-x">'+x+'</span>').join('');
// строка о стене в подсказке хода
{const base=b2look;b2look=function(S){const r=base(S);if(!r)return r;const c=b2card(S.B.hs[S.B.cur].hand[S.sel]);for(const[s,who]of[[1,'врага'],[0,'ваша']]){const a=b2wall(S.B,s),b=b2wall(r.X,s);if(a&&!b)r.t.unshift(s?'стена врага рухнет':c&&c.wbm?'ваша стена рухнет на врага':'ваша стена рухнет');else if(b&&(!a||a.k!==b.k))r.t.unshift((s?'у врага ':'перед вами ')+B2WL[b.k].n.toLowerCase()+', прочность '+b.hp);else if(a&&b&&a.hp!==b.hp)r.t.unshift((s?'стена врага: ':'ваша стена: ')+a.hp+' → '+b.hp)}
 const W=b2wall(S.B,1);if(W&&W.v&&c&&c.dmg&&!c.aoe&&b2phys(c)&&!S.B.hs[S.B.cur].ovr&&!c.wby&&!c.wbr)r.t.push('осторожно: '+B2WL[W.k].n.toLowerCase()+(W.k==='thorn'?' ранит вас':' ударит в ответ'));if(W&&c&&c.dmg&&S.t!==9&&!S.B.hs[S.B.cur].ovr&&!c.wby&&!c.wbr){const e=b2eff(S.B,S.B.cur,c.id).el;if(c.aoe||B2WL[W.k].hold<=(b2phys(c)?0:1))r.t.push('стена гасит '+Math.round(b2wlCut(W,e)*100)+'% урона'+(B2WL[W.k].wk===e?': противоположная стихия':''))}return r}}
/* ---------- экран ---------- */
const b2wlAim=S=>{const B=S&&S.B,U=B&&B.hs[B.cur],id=U&&S.sel!=null&&U.hand[S.sel],c=id&&b2card(id);return!!(c&&c.dmg&&!c.aoe&&B.ph==='me'&&!S.w&&b2can(B,B.cur,S.sel)&&b2wall(B,1))};
// W — стена сейчас, N — какой станет после выбранной карты
function b2wlHTML(W,N,w,S){if(W&&N&&N.hp>0&&N.k!==W.k)W=null;const V=W&&W.hp>0?W:N&&N.hp>0?N:null;if(!V||!B2WL[V.k])return'';const K=B2WL[V.k],gone=W&&!(N&&N.hp>0),hp=N&&N.hp>0?N.hp:0,aim=w==='we'&&b2wlAim(S);return`<div class="bwl bw-${V.k} ${W?'':'new'} ${gone?'gone':''} ${V.hp<V.max*.45?'low':''} ${aim?'tgt':''} ${aim&&S.t===9?'aim':''}" id="u-${w}" data-k="${V.k}" data-h="${(V.hp/V.max).toFixed(3)}" data-a="b2w" data-w="${w}" role="button" tabindex="0" aria-label="${K.n}: прочность ${V.hp} из ${V.max}, гасит ${Math.round(K.cut*100)}% урона, ходов ${V.n}${aim?'. Ударить в стену':''}"><i class="bwb" aria-hidden="true"><img src="art/walls/${V.k}.webp" alt="" decoding="async"></i><span class="bwh"><b>${W&&hp!==W.hp?W.hp+' → '+hp:V.hp}<em>/${V.max} ⏳${V.n}</em></b><i class="bwp"><i class="was" style="width:${b2wlPc(W?W.hp:V.hp,V.max)}%"></i><i style="width:${b2wlPc(W?hp:V.hp,V.max)}%"></i></i><small>−${Math.round(K.cut*100)}% ${B2EL[K.wk][0]}−${Math.round((K.cut+B2WOP)*100)}%</small></span></div>`}
const b2wlPc=(v,m)=>Math.max(0,Math.min(100,Math.round(v/Math.max(1,m)*100)));
const b2wlInfo=(B,w)=>{const W=b2wall(B,w==='we'?1:0);if(!W)return'';const K=B2WL[W.k];return`<div class="b2t"><b>${K.i} ${K.n}</b> · прочность ${W.hp} из ${W.max}<div class="b2gl">${b2g(w==='we'?'Прикрывает врага и его подручных':'Прикрывает всех ваших: и героев, и приспешников',K.x)}${W.v?b2g('Ответ',W.k==='thorn'?'рана '+W.v+' за удар':'урон '+W.v+' за удар; второй и следующие за ход — вполсилы'):''}${b2g('Простоит ходов',String(W.n))}${b2g('Гасит',Math.round(K.cut*100)+'% урона, который проходит сквозь неё, а '+B2EL[K.wk][0]+' '+B2EL[K.wk][1]+' — '+Math.round((K.cut+B2WOP)*100)+'%. Сколько погасила, столько прочности и потеряла')}${b2g('Мимо стены','раны, мины и стихийные реакции')}${w==='we'?b2g('Как бить','выберите карту удара и нажмите на стену — весь удар уйдёт в неё. Без этого карта бьёт врага, а стена вмешивается сама. '+B2EL[K.wk][0]+' '+B2EL[K.wk][1]+' ломает её вдвое быстрее'):''}</div></div>`};
{const base=b2infoHTML;b2infoHTML=function(B,w){return w==='we'||w==='wp'?b2wlInfo(B,w):base(B,w)}}
{const base=b2kit;b2kit=function(h,k,btn){const s=base(h,k,btn),p=pwStr(b2power(h));return p?s.replace('</p>','<br>Сила вещей: <span class="up">'+p+'</span></p>'):s}}
A.b2w=d=>{if(UI.scr==='duel'){const S=duS();if(!S||S.hold)return;if(d.w==='we'&&b2wlAim(S)&&duMine()&&!S.busy){if(S.t===9)duPlay(S,0);else{S.t=9;render()}return}A.duinfo(d);return}
 const S=b2idle();if(!S)return;if(d.w==='we'&&b2wlAim(S)&&b2mine(S)){if(S.t===9)b2do();else{S.t=9;render()}return}S.sel=null;S.info=S.info===d.w?null:d.w;render()};NORENDER.add('b2w');
// нажали на своего приспешника: выбрать его для карты, а без карты — прочитать о нём
A.b2pt=d=>{const du=UI.scr==='duel',S=du?duS():b2idle();if(!S||S.hold)return;const i=+d.i,B=S.B,U=B.hs[B.cur],c=S.sel!=null&&U.hand[S.sel]?b2card(U.hand[S.sel]):null,P=b2pets(B)[i];if(!P)return;
 if(c&&(du?duMine()&&!S.busy:b2mine(S))&&b2can(B,B.cur,S.sel)&&b2ptMode(B,c)){if(P.dn)return;if(b2ptIx(B,c)===i){if(du)duPlay(S,0);else b2do();return}S.pt=i;render();return}(du?A.duinfo:A.b2info)({w:'m'+i})};NORENDER.add('b2pt');

/* ---------- как стена выглядит ---------- */
// картинки стен — art/walls, живой шейдер поверх них — wall-fx.js
Object.assign(B2SND,{wall:e=>['frost','shield','slash','blast','storm','mist'][e.v]||'shield',wdead:()=>'break',wfix:()=>'shield',wtake:()=>'roar',wleap:()=>'card'});
// стена встаёт, рушится, переходит к другому: подпись, свет и дрожь поля
function b2wlFx(e,at){setTimeout(()=>{const bf=b2bf(),el=document.getElementById('u-'+(e.w[1]==='1'?'we':'wp'));if(!bf)return;const u=el||document.querySelector(e.w[1]==='1'?'#sheet .unit.foe':'#sheet .unit.me'),K=B2WL[B2WLK[e.v]];
 if(e.t==='wall'&&K&&e.w[1]==='1'&&!(UI.b2&&UI.b2.B&&UI.b2.B.d))b2cap('<small>Враг ставит</small>'+K.i+' '+K.n,'big fdcap',0,1500);if(e.t==='wtake')b2cap('Стена теперь ваша!','big fdcap',0,1500);
 if(!u||!sfOk()||!sfInit())return;const c=e.t==='wall'?['frost','quake','bog','ember','zap','mist'][e.v]:e.t==='wdead'?'quake':'beam';try{const p=sfPos(u,bf);sfAdd({k:c,g:p,tg:[p],w:0,s:e.t==='wall'?.6:.45,t0:0,dim:.2})}catch(x){}if(e.t!=='wfix')sfShake(bf,e.t==='wdead'?.9:.5)},at)}
{const base=b2fx;b2fx=function(ev,lead,mute){(ev||[]).forEach((e,i)=>{if(['wall','wdead','wtake','wfix'].includes(e.t))b2wlFx(e,(lead||0)+60+Math.min(i,4)*90)});return base(ev,lead,mute)}}
