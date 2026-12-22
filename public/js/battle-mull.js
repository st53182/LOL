// Туманный Компас — замена карт в начале боя: один раз за бой, в первый ход, пока ничего не сыграно, герой бесплатно меняет любые карты руки.
const b2canMull=(B,i)=>{const U=B.hs[i];return!!U&&!U.dn&&U.mull===1&&B.ph==='me'&&B.r===1&&!U.pl&&!U.ic&&!U.lk&&U.hand.length>0&&U.draw.length>0};
// сперва приходят новые карты, и только потом старые возвращаются в колоду: та же карта сразу не вернётся
function b2mull(B,i,list){if(!b2canMull(B,i))return[];const U=B.hs[i],L=[...new Set(list)].filter(q=>q>=0&&q<U.hand.length).slice(0,U.draw.length);if(!L.length)return[];const R=b2rnd(B),out=L.map(q=>U.hand[q]);for(const q of L)U.hand[q]=U.draw.pop();U.draw=shuffle([...U.draw,...out],R);U.mull=0;U.fz=[];return[{w:'h'+i,t:'mull',v:L.length}]}
{const base=b2hero;b2hero=function(h,s){const U=base(h,s);U.mull=1;return U}}
const b2mulOn=S=>!!(S&&S.mul&&b2canMull(S.B,S.d?0:S.B.cur));
{const base=b2enHTML;b2enHTML=function(B,S,P,mine){const s=base(B,S,P,mine),i=S.d?0:B.cur;if(!mine||!b2canMull(B,i)){S.mul=null;return s}
 return s+(S.mul?`<div class="b2mul on"><p><b>Какие карты заменить?</b> Отметьте их в руке.</p><button class="btn sm" data-a="b2mulall">Все</button><button class="btn sm ghost" data-a="b2mul">Отмена</button><button class="btn sm pri" data-a="b2mulgo" ${S.mul.length?'':'disabled'}>Заменить${S.mul.length?' · '+S.mul.length:''}</button></div>`:'<div class="b2mul"><button class="btn sm" data-a="b2mul">🔄 Заменить карты в руке</button><span class="small mut">бесплатно, один раз за бой</span></div>')}}
{const base=b2face;b2face=function(B,i,ci,S){const s=base(B,i,ci,S);return S&&S.mul?s.replace('class="b2c ','class="b2c '+(S.mul.includes(ci)?'mulx ':'muly ')).replace(/aria-pressed="[^"]*"/,'aria-pressed="'+S.mul.includes(ci)+'"'):s}}
const b2mulS=()=>{const S=b2S();return S&&!S.busy&&!S.hold&&(S.d?duMine():b2mine(S))&&b2canMull(S.B,S.d?0:S.B.cur)?S:null};
Object.assign(A,{
 b2mul(){const S=b2mulS();if(!S)return;S.mul=S.mul?null:[];S.sel=null;S.info=null;render()},
 b2mulall(){const S=b2mulS();if(!S||!S.mul)return;const n=S.B.hs[S.d?0:S.B.cur].hand.length;S.mul=S.mul.length===n?[]:Array.from({length:n},(_,q)=>q);render()},
 b2mulgo(){const S=b2mulS();if(!S||!S.mul||!S.mul.length)return;const L=S.mul;S.mul=null;if(S.d){duAct('ch',N=>{const B=duView(N,N.cur),ev=b2mull(B,0,L);N.sd=B.sd;return ev.length?{ev}:null});b2deal()}else{const ev=b2mull(S.B,S.B.cur,L);if(!ev.length)return;if(S.g)b2push(S,{t:'ch',ev});else b2save();render();b2deal();b2fx(ev)}try{sfx('card',0,.6)}catch(e){}}});
for(const k of ['b2mul','b2mulall','b2mulgo'])NORENDER.add(k);
// пока выбираем, что менять, нажатие на карту отмечает её
{const base=A.b2c;A.b2c=function(d,t){const S=b2S();if(b2mulOn(S)){if(!b2mulS())return;const q=+d.i;S.mul=S.mul.includes(q)?S.mul.filter(x=>x!==q):[...S.mul,q];render();return}return base.call(this,d,t)}}
