// Туманный Компас — испытания лабиринта: восемь запутанных задач вместо «выбери пункт и кинь кубик», и проверки, которые растут вместе с героем.
// Испытание — это D.ev.pz={k вид 6–13, a козыри, er ошибки, …}. Первые шесть механизмов — в dungeon-ui.js, здесь остальные.
// Козыри даёт характеристика с навыком: у каждого испытания свои. Решать задачу они не решают, но подсказывают или дают поблажку.
// Чем глубже лабиринт, тем задача запутаннее. Каждая создаётся вместе с решением: проверено перебором, что оно есть.
const TRI={
 6:{n:'Дознание',s:'cha',sk:'pers',tk:'Надавить',ti:'выбранный признается, врёт он или нет',f:'Мёртвые у погасшего костра спорят, кто из них погубил остальных. Они не отстанут, пока вы не назовёте имя.'},
 7:{n:'Весы ростовщика',s:'mind',sk:'mech',tk:'Подержать на ладони',ti:'отметит две настоящие монеты',f:'На каменных весах лежат монеты. Одна фальшивая, и только её возьмёт прорезь в стене.'},
 8:{n:'Переправа',s:'str',sk:'climb',tk:'Подставить плечо',ti:'запас времени +1',f:'Верёвочный мост держит двоих, фонарь один, а светить надо и туда, и обратно. Внизу кто-то уже облизывается.'},
 9:{n:'Обход сторожа',s:'agi',sk:'stealth',tk:'Замереть',ti:'на следующем шаге вас не увидят',f:'По залу ходит сторож. Он глух, но видит на три клетки вперёд. Каждый ваш шаг — его шаг.'},
 10:{n:'Три сосуда',s:'mind',sk:'med',tk:'Глазомер',ti:'сделает один верный ход',f:'Чаша в стене ждёт ровной меры. Лишнего не прощает, недостачи тоже.'},
 11:{n:'Кости с мертвецом',s:'cha',sk:'surv',tk:'Подменить кубик',ti:'единица не сгорит',f:'Мертвец у стола двигает к вам кубик. «Ставлю твою дорогу против твоих костей».'},
 12:{n:'Связанные кольца',s:'mind',sk:'lore',tk:'Прочесть знаки',ti:'повернёт одно нужное кольцо',f:'Кольца в двери сцеплены: поворачиваешь одно, а едут и другие.'},
 13:{n:'Голодные плиты',s:'agi',sk:'nav',tk:'Простучать',ti:'следующая плита откроется без риска',f:'Под некоторыми плитами пусто. Число на открытой плите — сколько пустот вокруг неё, считая и наискосок.'}};
const TRX={6:'Выслушайте всех, выберите одного и обвините. Ошибиться можно один раз.',7:'Нажимайте на монеты: левая чаша, правая, в сторону. Потом укажите фальшивую — один раз.',8:'Выберите одного или двоих и отправьте. Двое идут со скоростью медленного. Фонарь ходит с ними.',9:'Шагайте на соседнюю клетку или стойте на месте (нажмите на себя). Красное — куда он смотрит сейчас, стрелка — куда шагнёт. Важно, что он увидит после вашего шага. Дойдите до двери.',10:'Нажмите на сосуд, откуда лить, потом — куда. Льётся, пока один не опустеет или другой не наполнится.',11:'Бросайте, сколько хватит смелости, и забирайте очки. Выпала единица — всё за этот ход сгорает, и бросает он.',12:'Все стрелки должны смотреть вверх. Под кольцом написано, какие кольца оно тянет за собой.',13:'Идите от нижнего ряда к верхнему, открывая соседние плиты. Отметки помогают не наступить.'};
for(let k=6;k<=13;k++)PZN[k]=[TRI[k].n,TRX[k]];
const TRNM=['Доктор','Повар','Радист','Лоцман','Сторож','Писарь'],TRB=['Проводник','Следопыт','Повар','Носильщик','Раненый'];
const trStat=(h,k)=>eff(h,TRI[k].s)+skillOf(h,TRI[k].sk);
const trTok=(D,h,k)=>Math.max(0,Math.min(3,1+Math.floor((trStat(h,k)-(2.6+D.d*.35+((h.lvl||1)-1)*.2))/2)));
const trHurt=(D,h,m)=>{const v=Math.max(1,Math.round(hpMax(h)*(.045+.004*Math.min(10,D.d))*(m||1)));dunHurt(h,v);return v};

/* ---------- 6: кто виновен ---------- */
// реплика [вид, о ком, ещё о ком]: 0 это он, 1 не он, 2 он врёт, 3 один из двух, 4 оба ни при чём
const trSay=(st,i,c)=>{const[t,x,y]=st[i];return t===0?x===c:t===1?x!==c:t===3?x===c||y===c:t===4?x!==c&&y!==c:!trSay(st,x,c)};
const trLies=(st,c)=>st.reduce((a,_,i)=>a+(trSay(st,i,c)?0:1),0);
const trTxt=([t,x,y])=>{const X=TRNM[x],Y=TRNM[y];return t===0?'Это сделал '+X+'.':t===1?X+' ни при чём.':t===2?X+' врёт.':t===3?'Это или '+X+', или '+Y+'.':X+' и '+Y+' ни при чём.'};
function trNew6(D){const n=D.d<3?5:6,L=D.d<3?1:D.d<6?2:3;for(let g=0;g<4000;g++){const c=rnd(n),st=Array.from({length:n},(_,i)=>{const o=shuffle([...Array(n).keys()].filter(x=>x!==i));return[[0,1,2,2,3,4][rnd(6)],o[0],o[1]]});if(st.some(([t,x])=>t===2&&st[x][0]===2)||!st.some(([t])=>t===2)||st.filter(([t])=>t===0).length>2)continue;
  if(new Set(st.map(s=>s.join())).size<n||trLies(st,c)!==L||st.some(([t,x],i)=>t===0&&x===c&&trSay(st,i,c)&&D.d>1))continue;if([...Array(n).keys()].filter(x=>trLies(st,x)===L).length===1)return{st,c,L,pr:Array(n).fill(0),ou:[],sl:-1}}
 return{st:[[1,1,2],[2,0,2],[1,3,0],[1,0,1]],c:1,L:1,pr:[0,0,0,0],ou:[],sl:-1}}

/* ---------- 7: весы ---------- */
function trNew7(D){const n=D.d<3?9:D.d<6?8:10,kn=D.d<3;return{n,f:rnd(n),hv:kn?0:rnd(2),kn:kn?1:0,sd:Array(n).fill(0),h:[],w:kn?2:3,ok:[],pt:0}}

/* ---------- 8: переправа ---------- */
function trBridge(t){const a=[...t].sort((x,y)=>x-y);let n=a.length,s=0;while(n>3){s+=Math.min(a[0]+2*a[1]+a[n-1],2*a[0]+a[n-2]+a[n-1]);n-=2}return s+(n===3?a[0]+a[1]+a[2]:n===2?a[1]:a[0])}
function trNew8(D){const a=1+rnd(2),b=a+1+rnd(2),c=b+2+rnd(3),d=c+1+rnd(4),t=D.d<4?[a,b,c,d]:[a,b,b+1+rnd(2),c+2,d+3];return{t,s:t.map(()=>0),l:0,m:0,lim:trBridge(t)+(D.d<3?2:D.d<6?1:0),sl:[]}}

/* ---------- 9: сторож ---------- */
const TRWD=6,trAt=(z,q,t)=>{const L=z.g[q],n=L.length;return L[((t%n)+n)%n]};
// что видит сторож q в миг t: своя клетка и три впереди, пока не упрётся
function trSee(z,q,t){const p=trAt(z,q,t);let n=trAt(z,q,t+1),k=2;while(n===p&&k<9)n=trAt(z,q,t+k++);const dx=Math.sign(n%TRWD-p%TRWD),dy=Math.sign((n/TRWD|0)-(p/TRWD|0)),o=[p];let x=p%TRWD,y=p/TRWD|0;for(let s=0;s<3;s++){x+=dx;y+=dy;if(x<0||y<0||x>=TRWD||y>=TRWD||z.w[y*TRWD+x])break;o.push(y*TRWD+x)}return o}
const trSeen=(z,t)=>new Set(z.g.flatMap((_,q)=>trSee(z,q,t)));
const trNb=(z,p)=>{const x=p%TRWD,y=p/TRWD|0;return[p,x?p-1:-1,x<TRWD-1?p+1:-1,y?p-TRWD:-1,y<TRWD-1?p+TRWD:-1].filter(j=>j>=0&&!z.w[j])};
const trHit=(z,a,b,t)=>trSeen(z,t+1).has(b)||z.g.some((_,q)=>trAt(z,q,t)===b&&trAt(z,q,t+1)===a);
function trPath(z){const T=24,S=new Map([[z.a0+':0',0]]),Q=[[z.a0,0,0]];while(Q.length){const[p,t,n]=Q.shift();if(p===z.b)return n;for(const j of trNb(z,p)){if(j!==z.b&&trHit(z,p,j,t))continue;const u=(t+1)%T,k=j+':'+u;if(!S.has(k)){S.set(k,1);Q.push([j,u,n+1])}}}return-1}
function trNew9(D){const G0=D.d<3?1:D.d<6?2:3,lo=D.d<3?8:D.d<6?9:10;let best=null;for(let g=0;g<400;g++){const z={w:Array(36).fill(0),g:[],a0:30+rnd(6),b:rnd(6),p:0,tt:0,iv:0,n:0};for(let q=0;q<7+rnd(4);q++)z.w[rnd(36)]=1;z.w[z.a0]=z.w[z.b]=0;
  for(let q=0;q<G0;q++){const h=rnd(2),L=h?3+rnd(3):3+rnd(2),r=1+rnd(4),s=rnd(TRWD-L+1),y=1+rnd(5-L+1),c=rnd(TRWD),P=Array.from({length:L},(_,i)=>h?r*TRWD+s+i:(y+i)*TRWD+c);z.g.push([...P,...P.slice(1,-1).reverse()]);P.forEach(i=>z.w[i]=0)}
  if(z.g.some(L=>L.includes(z.a0)||L.includes(z.b))||trSeen(z,0).has(z.a0))continue;z.p=z.a0;const n=trPath(z);if(n>=lo&&n<=18)return z;if(n>4&&(!best||n>best[0]))best=[n,z]}
 return best?best[1]:{w:Array(36).fill(0),g:[[12,13,14,15,14,13]],a0:33,b:2,p:33,tt:0,iv:0,n:0}}

/* ---------- 10: сосуды ---------- */
const trPour=(c,v,a,b)=>{const q=Math.min(v[a],c[b]-v[b]),o=v.slice();o[a]-=q;o[b]+=q;return o};
// кратчайшее решение: список ходов [откуда, куда] или null
function trJug(c,v,t){const S=new Set([v.join()]),Q=[[v,[]]];while(Q.length){const[x,P]=Q.shift();if(x.includes(t))return P;for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!==b&&x[a]&&x[b]<c[b]){const y=trPour(c,x,a,b),k=y.join();if(!S.has(k)){S.add(k);Q.push([y,[...P,[a,b]]])}}}return null}
function trNew10(D){const lo=Math.min(8,4+Math.floor(D.d/2));let b=null;for(let g=0;g<500;g++){const x=3+rnd(6),y=x+1+rnd(5),w=y+1+rnd(y),c=[w,y,x],t=1+rnd(w-1);if(c.includes(t))continue;const P=trJug(c,[w,0,0],t);if(!P)continue;if(!b||Math.abs(P.length-lo)<Math.abs(b.P.length-lo))b={c,t,P};if(P.length===lo)break}return{c:b.c,v:[b.c[0],0,0],t:b.t,n:0,lim:b.P.length+(D.d<3?3:2),sl:-1}}

/* ---------- 11: кости ---------- */
const trNew11=D=>({me:0,he:Math.min(12,(D.d-1)*2),pot:0,tg:25+Math.min(10,D.d),last:0,bu:0,lg:[]});
function trDead(z){const L=[];let p=0;for(;;){const r=1+rnd(6);L.push(r);if(r===1){p=0;break}p+=r;if(z.he+p>=z.tg||p>=(z.me>=z.tg-8?20:16))break}z.he+=p;z.lg=L.slice(-12)}

/* ---------- 12: кольца ---------- */
const trRing=(z,i)=>z.v.map((x,j)=>(x+(z.lk[i]&(1<<j)?1:0))%4);
function trTurns(z){const n=z.v.length;let b=null;for(let m=0;m<4**n;m++){const t=[];let x=m;for(let i=0;i<n;i++){t.push(x%4);x=x>>2}const s=t.reduce((a,c)=>a+c,0);if(b&&s>=b.s)continue;if(z.v.every((v,j)=>(v+t.reduce((a,c,i)=>a+(z.lk[i]&(1<<j)?c:0),0))%4===0))b={s,t}}return b}
function trNew12(D){const n=D.d<4?4:5,lo=D.d<3?5:D.d<6?6:8;for(let g=0;g<200;g++){const z={v:Array(n).fill(0),lk:Array.from({length:n},(_,i)=>{let m=1<<i;for(const j of shuffle([...Array(n).keys()].filter(x=>x!==i)).slice(0,D.d>5&&rnd(2)?2:1))m|=1<<j;return m}),n:0};for(let i=0;i<n;i++)for(let q=rnd(4);q>0;q--)z.v=trRing(z,i);const b=trTurns(z);if(b&&b.s>=lo){z.lim=b.s+(D.d<3?5:4);z.v0=z.v.slice();return z}}
 return{v:[3,2,0,0],v0:[3,2,0,0],lk:[3,6,12,9],n:0,lim:14}}

/* ---------- 13: плиты ---------- */
const TRC=5,TRR=6,trMn=(z,i)=>{const x=i%TRC,y=i/TRC|0;let n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const u=x+a,v=y+b;if((a||b)&&u>=0&&v>=0&&u<TRC&&v<TRR&&z.m[v*TRC+u])n++}return n};
const trN4=i=>{const x=i%TRC,y=i/TRC|0;return[x?i-1:-1,x<TRC-1?i+1:-1,y?i-TRC:-1,y<TRR-1?i+TRC:-1].filter(j=>j>=0)};
function trNew13(D){for(let g=0;g<500;g++){const z={m:Array(30).fill(0),o:Array(30).fill(0),md:0,pb:0},s=27,q=7+Math.min(4,Math.floor(D.d/2));for(const i of shuffle([...Array(30).keys()].filter(i=>i!==s&&!trN4(s).includes(i))).slice(0,q))z.m[i]=1;const S=new Set([s]),Q=[s];let ok=0;while(Q.length){const i=Q.pop();if(i<TRC)ok=1;for(const j of trN4(i))if(!z.m[j]&&!S.has(j)){S.add(j);Q.push(j)}}if(ok&&z.m.slice(0,15).some(x=>x)){z.o[s]=1;return z}}return null}

/* ---------- начало, чистка ---------- */
const TRNEW={6:trNew6,7:trNew7,8:trNew8,9:trNew9,10:trNew10,11:trNew11,12:trNew12,13:trNew13};
function trNew(D,k,h){const z=TRNEW[k](D);return z?{k,a:trTok(D,h,k),er:0,mv:0,...z}:null}
// виды не повторяются, пока не прошли остальные: D.tk — недавние
const trPick=(D,L)=>{const t=D.tk||[],f=L.filter(k=>!t.includes(k)),k=(f.length?f:L)[rnd((f.length?f:L).length)];D.tk=[...t.filter(x=>x!==k),k].slice(-8);return k};
{const base=dunPzNew;dunPzNew=function(D,r){const k=trPick(D,[0,1,2,3,4,5,6,7,8,9,10,11,12,13]);if(k<6)return base(D,{...r,k});return trNew(D,k,act())||base(D,{...r,k:3})}}
// часть ловушек и встреч — тоже испытания
{const base=dunOpen;dunOpen=function(D){base(D);const r=D.r[D.p],e=D.ev;if(!e||e.pz||e.ph!=='pick')return;const L=r.t==='trap'&&r.k%10<7?[8,9,12,13]:r.t==='evt'&&r.k%10<4?[6,11,7,10]:null;if(L){e.pz=trNew(D,trPick(D,L),act())}}}
{const base=dunPzClean;dunPzClean=function(z){if(!z||typeof z!=='object'||!TRI[z.k])return base(z);const k=z.k,A=(a,n,lo,hi)=>(Array.isArray(a)?a:[]).slice(0,n).map(x=>int(x,lo,hi,lo)),N=(v,hi,lo)=>int(v,lo||0,hi,lo||0),o={k,a:N(z.a,3),er:N(z.er,9),mv:N(z.mv,999)};
 if(k===6){const st=(Array.isArray(z.st)?z.st:[]).slice(0,6).map(t=>A(t,3,0,5)).map(t=>[Math.min(4,t[0]||0),t[1]||0,t[2]||0]),n=st.length;if(n<4||st.some(t=>t[1]>=n||t[2]>=n||t[0]===2&&st[t[1]][0]===2))return null;const pr=A(z.pr,n,0,2);while(pr.length<n)pr.push(0);return{...o,st,c:N(z.c,n-1),L:N(z.L,6),pr,ou:A(z.ou,6,0,n-1),sl:N(z.sl,n-1,-1)}}
 if(k===7){const n=N(z.n,12,6),sd=A(z.sd,n,0,2);while(sd.length<n)sd.push(0);return{...o,n,f:N(z.f,n-1),hv:z.hv?1:0,kn:z.kn?1:0,sd,h:(Array.isArray(z.h)?z.h:[]).slice(0,5).map(x=>[N(x&&x[0],4095),N(x&&x[1],4095),N(x&&x[2],1,-1)]),w:N(z.w,5),ok:A(z.ok,12,0,n-1),pt:z.pt?1:0}}
 if(k===8){const t=A(z.t,5,1,40),s=A(z.s,5,0,1);return t.length>3&&s.length===t.length?{...o,t,s,l:z.l?1:0,m:N(z.m,999),lim:N(z.lim,999),sl:A(z.sl,2,0,t.length-1)}:null}
 if(k===9){const w=A(z.w,36,0,1),g=(Array.isArray(z.g)?z.g:[]).slice(0,3).map(L=>A(L,8,0,35)).filter(L=>L.length>1);return w.length===36&&g.length?{...o,w,g,a0:N(z.a0,35),b:N(z.b,35),p:N(z.p,35),tt:N(z.tt,9999),iv:z.iv?1:0,n:N(z.n,999)}:null}
 if(k===10){const c=A(z.c,3,1,40),v=A(z.v,3,0,40);return c.length===3&&v.length===3?{...o,c,v,t:N(z.t,40),n:N(z.n,99),lim:N(z.lim,99),sl:N(z.sl,2,-1)}:null}
 if(k===11)return{...o,me:N(z.me,99),he:N(z.he,99),pot:N(z.pot,99),tg:N(z.tg,60,10),last:N(z.last,6),bu:z.bu?1:0,lg:A(z.lg,12,1,6)};
 if(k===12){const v=A(z.v,5,0,3),v0=A(z.v0,5,0,3),lk=A(z.lk,5,0,31);return v.length>3&&v0.length===v.length&&lk.length===v.length?{...o,v,v0,lk,n:N(z.n,99),lim:N(z.lim,99)}:null}
 const m=A(z.m,30,0,1),q=A(z.o,30,0,3);return m.length===30&&q.length===30?{...o,m,o:q,md:z.md?1:0,pb:z.pb?1:0}:null}}
{const base=cleanDun;cleanDun=function(D){const O=base(D);if(O)O.tk=(Array.isArray(D.tk)?D.tk:[]).slice(-8).map(x=>int(x,0,13,0));return O}}

/* ---------- ходы ---------- */
const TRE={6:['Он сам кивает, прежде чем растаять: «Наконец-то». Остальные укладываются спать — в первый раз за много лет.','Они хохочут и бросаются на вас все разом. Виновен был '],7:['Прорезь проглатывает фальшивку, и стена отъезжает.','Прорезь выплёвывает монету вам в лоб. С камнем. Фальшивой была '],8:['Последний ступает на камень, и мост с облегчением рвётся.','Верёвки лопаются. Выбирались по одной, вплавь и ругаясь.'],9:['Дверь за вами закрывается беззвучно. Он так и не узнал, что вы были.','Он ловит вас в третий раз и выносит за шиворот, как котят. С когтями.'],10:['Чаша принимает воду до капли. Внутри стены вздыхают.','Чаша переворачивается. Вода была не вода.'],11:['Мертвец долго смотрит на кубик. «Первый раз за сорок лет», — и двигает к вам выигрыш.','«Кости к костям», — говорит мертвец и забирает ставку. Больно.'],12:['Стрелки встают вверх, и дверь выдыхает пыль.','Кольца срываются и бьют по рукам.'],13:['Последняя плита держит. Вы разрешаете себе вдохнуть.','Третья пустота оказалась глубокой.']};
const trWin=k=>dunPzEnd(true,TRE[k][0]),trFail=(k,x)=>dunPzEnd(false,TRE[k][1]+(x||''));
function trErr(D,h,z,max,txt){z.er++;const v=trHurt(D,h);if(z.er>=max)return true;toast(txt+' −'+v+' здоровья');return false}
{const base=dunPz;dunPz=function(i){const D=G&&G.dun,e=D&&D.ev,z=e&&e.pz;if(!z||z.k<6)return base(i);if(!dunMine()||e.ph!=='pick')return;const h=G.heroes[e.h]||act(),k=z.k,go=()=>{commit();render()},tok=()=>{if(!z.a)return false;z.a--;z.mv++;return true};
 if(k===6){const n=z.st.length;if(i<n){if(!z.ou.includes(i))z.sl=z.sl===i?-1:i}else if(z.sl<0)return;else if(i===21){if(z.pr[z.sl]||!tok())return;z.pr[z.sl]=trSay(z.st,z.sl,z.c)?1:2}
  else if(i===20){z.mv++;if(z.sl===z.c)return trWin(k);z.ou.push(z.sl);z.sl=-1;if(trErr(D,h,z,2,'Не он! Мёртвые сердятся.'))return trFail(k,TRNM[z.c]+'.')}return go()}
 if(k===7){if(i<z.n){if(z.pt){z.mv++;if(i===z.f)return trWin(k);trHurt(D,h);return trFail(k,(z.f+1)+'-я.')}z.sd[i]=(z.sd[i]+1)%3}else if(i===22)z.pt^=1;else if(i===21){const L=shuffle([...Array(z.n).keys()].filter(x=>x!==z.f&&!z.ok.includes(x))).slice(0,2);if(!L.length||!tok())return;z.ok.push(...L)}
  else if(i===20){const a=z.sd.filter(x=>x===1).length,b=z.sd.filter(x=>x===2).length;if(!a||a!==b){toast('На чашах должно быть поровну монет');return}if(z.h.length>=z.w)return;const m=q=>z.sd.reduce((s,x,j)=>s+(x===q?1<<j:0),0),s=z.sd[z.f];z.h.push([m(1),m(2),!s?0:(s===1)===!!z.hv?-1:1]);z.sd=z.sd.map(()=>0);z.mv++;if(z.h.length>=z.w)z.pt=1}return go()}
 if(k===8){const n=z.t.length;if(i<n){if(z.s[i]!==z.l)return;z.sl=z.sl.includes(i)?z.sl.filter(x=>x!==i):z.sl.length<2?[...z.sl,i]:z.sl}else if(i===21){if(!tok())return;z.lim++}else if(i===20){if(!z.sl.length)return;z.mv++;z.m+=Math.max(...z.sl.map(q=>z.t[q]));z.sl.forEach(q=>z.s[q]^=1);z.l^=1;z.sl=[];if(z.m<=z.lim&&z.s.every(x=>x))return trWin(k);
   if(z.m>z.lim){if(trErr(D,h,z,3,'Не успели! Всё сначала.'))return trFail(k);z.s=z.t.map(()=>0);z.l=0;z.m=0}}return go()}
 if(k===9){if(i===91){if(z.iv||!tok())return;z.iv=1;return go()}if(i<0||i>35||!trNb(z,z.p).includes(i))return;const hit=i!==z.b&&!z.iv&&trHit(z,z.p,i,z.tt);z.iv=0;z.p=i;z.tt++;z.n++;z.mv++;if(i===z.b)return trWin(k);if(hit){if(trErr(D,h,z,3,'Он вас увидел! Снова ко входу.'))return trFail(k);z.p=z.a0;z.tt=0}return go()}
 if(k===10){let a,b;if(i===21){const P=trJug(z.c,z.v,z.t);if(!P||!P.length||!tok())return;[a,b]=P[0];z.lim=Math.max(z.lim,z.n+P.length)}else if(i<0||i>2)return;else if(z.sl<0){if(z.v[i])z.sl=i;return go()}else if(z.sl===i){z.sl=-1;return go()}else{a=z.sl;b=i;if(!z.v[a]||z.v[b]>=z.c[b]){z.sl=-1;return go()}}
  z.v=trPour(z.c,z.v,a,b);z.sl=-1;z.n++;z.mv++;if(z.v.includes(z.t))return trWin(k);if(z.n>=z.lim){if(trErr(D,h,z,3,'Чаша ждала слишком долго. Сначала.'))return trFail(k);z.v=[z.c[0],0,0];z.n=0}return go()}
 if(k===11){const turn=()=>{trDead(z);if(z.he>=z.tg)return trFail(k)||1;return 0};z.mv++;if(i===21){if(!z.bu||!tok())return;z.bu=0;z.last=0}else if(i===22){if(!z.bu)return;z.bu=0;z.pot=0;if(turn())return}else if(z.bu)return;
  else if(i===20){z.last=1+rnd(6);z.lg=[];if(z.last===1){if(z.a)z.bu=1;else{z.pot=0;if(turn())return}}else z.pot+=z.last}else if(i===23){if(!z.pot)return;z.me+=z.pot;z.pot=0;z.last=0;if(z.me>=z.tg)return trWin(k);if(turn())return}if(G.dun.ev&&G.dun.ev.pz)return go();return}
 if(k===12){if(i===21){const b=trTurns(z);if(!b||!b.s||!tok())return;i=b.t.findIndex(x=>x>0);z.lim=Math.max(z.lim,z.n+b.s)}if(i<0||i>=z.v.length)return;z.v=trRing(z,i);z.n++;z.mv++;if(z.v.every(x=>!x))return trWin(k);if(z.n>=z.lim){if(trErr(D,h,z,3,'Кольца щёлкнули и вернулись.'))return trFail(k);z.v=z.v0.slice();z.n=0}return go()}
 if(i===92){z.md^=1;return go()}if(i===91){if(z.pb||!tok())return;z.pb=1;z.md=0;return go()}if(i<0||i>29||z.o[i]===1||z.o[i]===3)return;if(z.md){z.o[i]=z.o[i]?0:2;return go()}if(!trN4(i).some(j=>z.o[j]===1))return;if(z.o[i]===2&&!z.pb)return;z.mv++;
 if(z.m[i]){z.o[i]=3;if(z.pb){z.pb=0;toast('Там пусто: сюда нельзя');return go()}if(trErr(D,h,z,3,'Плита ушла из-под ног.'))return trFail(k);return go()}z.o[i]=1;z.pb=0;if(i<TRC)return trWin(k);go()}}
// неудача бьёт долей здоровья: одинаково больно и новичку, и бывалому
{const base=dunPzEnd;dunPzEnd=function(ok,x){const D=G.dun,e=D.ev,r=D.r[D.p],h=G.heroes[e.h]||act(),t=r.t,p=e.pz;if(!ok){const v=Math.round(hpMax(h)*(.08+.008*Math.min(10,D.d)));dunHurt(h,Math.max(0,v-3-Math.floor(D.d/4)))}
 if(ok&&p&&p.k>5){const s=TRI[p.k].sk;practice(h,s,e.chips);if(!p.er)dunXtra(D,{li:2},e.chips)}e.l=p?PZN[p.k][0]:'';return base(ok,x)}}
// кто берётся: пока ни одного хода не сделано, можно передать другому — козыри у него свои
{const base=dunWho;dunWho=function(i){const D=G&&G.dun,z=D&&D.ev&&D.ev.pz;if(!z||z.k<6)return base(i);if(!dunMine()||!D.pi.includes(i)||z.mv)return;D.ev.h=i;z.a=trTok(D,G.heroes[i],z.k);commit();render()}}

/* ---------- экран ---------- */
const TRD=['▲','▶','▼','◀'],trDie=['','⚀','⚁','⚂','⚃','⚄','⚅'];
{const base=dunPzHTML;dunPzHTML=function(D,e,mine){const z=e.pz,k=z.k;if(k<6)return base(D,e,mine);const T=TRI[k],P=dunHs(D),h=G.heroes[e.h]||act(),dis=mine?'':'disabled',B=(i,t,x,c)=>`<button class="btn ${c||''}" data-a="dpz" data-i="${i}" ${mine&&!x?'':'disabled'}>${t}</button>`;let b='',btn='',max=3,note='';
 if(k===6){max=2;note=`Врут ровно ${z.L===1?'один':z.L===2?'двое':'трое'} из ${z.st.length}.`;b=`<div class="tr6">${z.st.map((s,i)=>`<button class="${z.sl===i?'on':''} ${z.ou.includes(i)?'out':''} ${z.pr[i]?z.pr[i]>1?'lie':'tru':''}" data-a="dpz" data-i="${i}" ${dis} aria-pressed="${z.sl===i}"><b>${TRNM[i]}${z.pr[i]?z.pr[i]>1?' · врёт':' · не врёт':''}${z.ou.includes(i)?' · не он':''}</b><span>«${trTxt(s)}»</span></button>`).join('')}</div>`;btn=B(20,z.sl<0?'Выберите, кого обвинить':'Обвинить: '+TRNM[z.sl],z.sl<0,'pri')}
 if(k===7){max=0;note=(z.kn?'Фальшивая легче настоящих.':'Фальшивая отличается весом, но легче она или тяжелее — неизвестно.')+' Взвешиваний осталось: '+(z.w-z.h.length)+'.';const L=m=>[...Array(z.n).keys()].filter(j=>m&(1<<j)).map(j=>j+1).join(' ');b=`<div class="tr7h">${z.h.map(x=>`<p>${L(x[0])} <b>${x[2]>0?'легче, чем':x[2]<0?'тяжелее, чем':'весят как'}</b> ${L(x[1])}</p>`).join('')}</div><div class="tr7 ${z.pt?'pt':''}">${z.sd.map((s,i)=>`<button class="s${s} ${z.ok.includes(i)?'ok':''}" data-a="dpz" data-i="${i}" ${dis} aria-label="Монета ${i+1}${s?s===1?', на левой чаше':', на правой чаше':''}${z.ok.includes(i)?', настоящая':''}">${i+1}<small>${z.pt?'?':s===1?'◀ лев.':s===2?'прав. ▶':z.ok.includes(i)?'✓':''}</small></button>`).join('')}</div>${z.pt?'<p class="small"><b>Нажмите на ту, что считаете фальшивой.</b> Это решение нельзя отменить.</p>':''}`;btn=(z.h.length<z.w&&!z.pt?B(20,'Взвесить',0,'pri'):'')+B(22,z.pt?'Ещё подумать':'Я знаю, какая фальшивая')}
 if(k===8){note=`Прошло ${z.m} из ${z.lim} минут.`;const S=s=>`<div class="tr8s ${z.l===s?'lit':''}"><small>${s?'Тот берег':'Этот берег'}${z.l===s?' · 🔦':''}</small>${z.t.map((t,i)=>z.s[i]===s?`<button class="${z.sl.includes(i)?'on':''}" data-a="dpz" data-i="${i}" ${mine&&z.l===s?'':'disabled'} aria-pressed="${z.sl.includes(i)}">${TRB[i]}<b>${t} мин</b></button>`:'').join('')}</div>`;b=`<div class="tr8">${S(0)}<i class="tr8b" aria-hidden="true"></i>${S(1)}</div><div class="trbar"><i style="width:${Math.min(100,z.m/z.lim*100)}%"></i></div>`;btn=B(20,z.sl.length?(z.l?'Вернуться':'Перейти')+' · '+Math.max(...z.sl.map(q=>z.t[q]))+' мин':'Выберите, кто пойдёт',!z.sl.length,'pri')}
 if(k===9){const V=trSeen(z,z.tt),nb=trNb(z,z.p),A=q=>{const p=trAt(z,q,z.tt),n=trAt(z,q,z.tt+1);return n===p+1?'▶':n===p-1?'◀':n>p?'▼':'▲'};note='Шагов: '+z.n+'.'+(z.iv?' Следующий шаг он не заметит.':'');b=`<div class="tr9">${z.w.map((w,i)=>{const q=z.g.findIndex((_,j)=>trAt(z,j,z.tt)===i),me=z.p===i;return`<button class="${w?'w':''} ${V.has(i)?'v':''} ${me?'me':''} ${mine&&nb.includes(i)&&!me?'go':''}" data-a="dpz" data-i="${i}" ${mine&&nb.includes(i)?'':'disabled'} aria-label="${w?'стена':me?'вы здесь, стоять на месте':q>=0?'сторож':i===z.b?'дверь':V.has(i)?'под взглядом':'пусто'}">${me?'🧍':q>=0?'<em>👁</em><small>'+A(q)+'</small>':i===z.b?'🚪':''}</button>`}).join('')}</div>`}
 if(k===10){note=`Нужно, чтобы в каком-то сосуде стало ровно ${z.t}. Переливаний: ${z.n} из ${z.lim}.`;b=`<div class="tr10">${z.c.map((c,i)=>`<button class="${z.sl===i?'on':''}" data-a="dpz" data-i="${i}" ${dis} aria-pressed="${z.sl===i}" aria-label="Сосуд на ${c}, налито ${z.v[i]}"><span style="height:${46+c/z.c[0]*94}px"><i style="height:${z.v[i]/c*100}%"></i></span><b>${z.v[i]} из ${c}</b></button>`).join('')}</div><p class="small mut" style="text-align:center">${z.sl<0?'Откуда льём?':'Куда льём?'}</p>`}
 if(k===11){max=0;note=`Играете до ${z.tg}.`;const R=(n,v)=>`<div class="tr11r"><span>${n}</span><div class="trbar"><i style="width:${Math.min(100,v/z.tg*100)}%"></i></div><b>${v}</b></div>`;b=`${R('Вы',z.me)}${R('Мертвец',z.he)}<div class="tr11"><i>${trDie[z.last]||'🎲'}</i><p>${z.bu?'<b>Единица!</b> На кону было '+z.pot+'. Подменить кубик?':z.pot?'На кону <b>'+z.pot+'</b>. Забрать или рискнуть?':z.lg.length?'Мертвец бросил: '+z.lg.map(x=>trDie[x]).join(' ')+(z.lg[z.lg.length-1]===1?' — и всё сжёг.':''):'Ваш бросок.'}</p></div>`;btn=z.bu?B(22,'Смириться'):B(20,z.pot?'Ещё раз':'Бросить',0,z.pot?'':'pri')+(z.pot?B(23,'Забрать '+z.pot,0,'pri'):'')}
 if(k===12){note=`Поворотов: ${z.n} из ${z.lim}.`;b=`<div class="tr12">${z.v.map((v,i)=>`<button class="${v?'':'ok'}" data-a="dpz" data-i="${i}" ${dis} aria-label="Кольцо ${i+1}, стрелка ${['вверх','вправо','вниз','влево'][v]}"><i>${TRD[v]}</i><b>${i+1}</b><small>тянет ${z.lk.length?[...Array(z.v.length).keys()].filter(j=>j!==i&&z.lk[i]&(1<<j)).map(j=>j+1).join(' и '):''}</small></button>`).join('')}</div>`}
 if(k===13){note=z.pb?'Следующая плита откроется без риска.':z.md?'Отмечаете опасные плиты.':'';b=`<div class="tr13 ${z.md?'md':''}">${z.o.map((o,i)=>{const near=trN4(i).some(j=>z.o[j]===1);return`<button class="o${o} ${near&&!o?'near':''}" data-a="dpz" data-i="${i}" ${mine&&(near||z.md)&&o!==1&&o!==3?'':'disabled'} aria-label="${o===1?'пустот вокруг: '+trMn(z,i):o===2?'отмечена':o===3?'пустота':'закрытая плита'}">${o===1?trMn(z,i)||'·':o===2?'⚑':o===3?'✕':''}</button>`}).join('')}</div>`;btn=B(92,z.md?'Ходить':'Отмечать ⚑')}
 const tkOk=z.a>0&&!(k===6&&(z.sl<0||z.pr[z.sl]))&&!(k===11&&!z.bu)&&!(k===9&&z.iv)&&!(k===13&&z.pb);
 return`<h3 class="h3">${T.n}</h3>${z.mv?'':`<p>${T.f}</p>`}<p class="small">${TRX[k]}</p>${P.length>1&&!z.mv&&mine?`<div class="dwho"><span class="small">Кто берётся:</span>${P.map(x=>{const i=G.heroes.indexOf(x);return`<button class="btn sm ${e.h===i?'pri':''}" data-a="dwho" data-i="${i}">${esc(x.name)} · козырей ${trTok(D,x,k)}</button>`}).join('')}</div>`:''}${note?`<p class="trn"><b>${note}</b></p>`:''}${b}<div class="ctl2">${btn}</div>
 <button class="btn trtk" data-a="dpz" data-i="${k===9||k===13?91:21}" ${mine&&tkOk?'':'disabled'}>🎯 ${T.tk} · осталось ${z.a}<small>${T.ti}. Даёт ${SN[T.s].toLowerCase()} и «${SKN[T.sk]}» — ${esc(h.name)}: ${trStat(h,k)}</small></button>${max?`<p class="small mut">Ошибок: ${z.er} из ${max}. Каждая ранит.</p>`:''}${mine?'<button class="btn ghost" data-a="dgive" style="width:100%;margin-top:8px">Отступиться (больно)</button>':''}`}}
{const base=dunGive_up;dunGive_up=function(){const D=G&&G.dun,z=D&&D.ev&&D.ev.pz;if(!z||z.k<6)return base();if(!dunMine())return;dunPzEnd(false,'Вы отступаетесь. Лабиринт берёт плату и за это.')}}

/* ---------- обычные проверки растут вместе с героем ---------- */
// сложность — не ниже той, что по силам лучшей стороне героя: слабой стороной проходят редко, сильной — чуть чаще половины; навык и вещи всё равно помогают
const trTop=h=>Math.max(...ST.map(s=>eff(h,s)))+.7*Math.max(0,...SKILLS.map(([k])=>skillOf(h,k)));
dunDc=function(D,dc,i){const h=G.heroes[i]||act(),x=(dmod(D,'snare')&&D.r[D.p].t==='trap'?1:0)+(D.tir===i&&D.pi.length>1?1:0),dp=Math.floor((D.d-1)/3);return Math.max(dc+dcAdj(null)+dp,Math.round(4.8+.8*trTop(h)+(dc-7)*.5+dp*.7))+x};
