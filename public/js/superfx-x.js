// Туманный Компас — эффекты колодостроения: печать на земле, землетрясение, столп света; живое поле боя; раскрытие секрета и подготовленная карта.
// Шейдеры — в тех же координатах, что в superfx-gl.js. Поле боя рисует CSS (.fdl в game.css): оно висит весь бой и не должно греть телефон.
Object.assign(SFX_FS,{
// печать: круг со знаками и спиралью проступает на земле и вспыхивает
sigil:`void main(){vec2 p=v*A,q=p-G;float t=T;vec3 c=vec3(0);float al=0.,e=env(t+.38,.3,1.25,.5),sz=mix(.27,.37,P)*(1.+.7*W);
 for(int L=0;L<2;L++){bool f=L==0;vec2 z=(q+vec2(0,f?.17:-.03))*vec2(1.,f?2.7:1.)/(sz*(f?1.:.72));float r=length(z);if(r>1.5)continue;z=rot(t*(f?.8:-1.3)+float(L)*1.3)*z;float a=atan(z.y,z.x),u=a/TAU+.5,g=0.;
  g+=ring(r,1.,.017)*1.25+ring(r,.86,.010)*.8+ring(r,.52,.013);
  float id=floor(u*20.),sg=fract(u*20.)-.5,rr=(r-.93)/.05;float gl=step(abs(sg),.34)*step(abs(rr),1.)*step(.45,h21(vec2(id*3.7+floor(sg*6.),floor(rr*2.5)+id)));g+=gl*.75;
  float sp=abs(fract(u*3.-log(r+.03)*.95)-.5)*2.;g+=smoothstep(.80,1.,sp)*smoothstep(.52,.44,r)*smoothstep(.04,.13,r)*1.35;
  for(int i=0;i<3;i++){float an=float(i)*1.0472;vec2 n=vec2(cos(an),sin(an));float d=abs(abs(dot(z,n))-.43);g+=smoothstep(.016,.002,d)*step(r,.86)*step(.52,r)*.8;}
  float rv=eo((t+.38)/.42);g*=smoothstep(rv+.02,rv-.02,u);c+=mix(C2,C1,.55+.45*sin(a*2.+t*4.))*g*e*(f?1.25:.6);c+=C1*exp(-abs(r-1.)*8.)*.10*e*rv;}
 if(t>0.){float n=fbm(vec2(q.x*11.+E,q.y*3.-t*3.6));float w=(.20+.10*P)*(1.+W);float col=exp(-pow(abs(q.x)/w,2.))*smoothstep(-.22,-.05,q.y)*exp(-max(q.y+.1,0.)*2.4)*env(t,.05,.35,.7);c+=C1*col*(.25+n)*.95;
  c+=(C1+.35)*exp(-dot(q,q)*20.)*exp(-t*8.)*1.1;vec2 g=vec2(q.x,(q.y+.17)*2.7);c+=C1*ring(length(g),t*1.5,.018+t*.06)*exp(-t*4.)*1.5;}
 o=vec4(c,al);}`,
// землетрясение: трещины со светом, камни, пыль
quake:`void main(){vec2 p=v*A,q=p-G;float t=T;vec3 c=vec3(0);float al=0.,sz=mix(.8,1.05,P)*(1.+.6*W);vec2 g=vec2(q.x,(q.y+.19)*3.1)/sz;float r=length(g),a=atan(g.y,g.x);
 if(t>0.){float R0=.72*eo(t/.22),cr=0.,ht=env(t,.02,.95,.7);if(q.y<.02){for(int i=0;i<10;i++){float f=float(i),an=f*.6283+(h1(f)-.5)*.5,L=.34+.38*h1(f+4.);float da=abs(mod(a-an-(fb3(vec2(r*5.5,f*3.+E))-.5)*1.1+3.1416,TAU)-3.1416)*r;cr+=smoothstep(.026*(1.-r/L)+.002,.0,da)*step(r,min(R0,L));}
   cr=min(cr,1.);c+=(C1*1.7+.25)*cr*ht*(.65+.35*sin(t*22.));al=max(al,cr*.6*ht);}c+=C1*exp(-r*3.4)*.38*ht;
  for(int i=0;i<15;i++){float f=float(i),lt=t-h1(f*2.3)*.13;if(lt<0.||lt>1.15)continue;vec2 v0=vec2((h1(f*3.7)-.5)*1.55,.72+.9*h1(f*5.1))*mix(.85,1.05,P);vec2 h=G+vec2((h1(f*1.9)-.5)*.42*sz,-.17)+v0*lt-vec2(0,1.8*lt*lt);if(h.y<G.y-.25)continue;float s=(.016+.036*h1(f*7.3)*h1(f*2.2+1.))*mix(.85,1.15,P);vec2 d=rot(lt*(h1(f*9.)-.5)*15.+f)*(p-h)/s;if(dot(d,d)>4.)continue;
   float aa=atan(d.y,d.x),R1=.80+.17*sin(aa*3.+f)+.12*sin(aa*5.+f*2.),in0=smoothstep(.08,-.05,length(d)-R1),fd=1.-smoothstep(.85,1.15,lt);float li=.3+.7*clamp(dot(normalize(p-h+1e-4),normalize(vec2(-.5,.8))),0.,1.);vec3 rc=mix(vec3(.09,.075,.065),vec3(.50,.43,.35),li*(.65+.6*gn(d*2.1+f)));rc+=C1*.5*smoothstep(.2,-.6,(p-h).y/s)*exp(-lt*2.2);c=mix(c,rc,in0*fd);al=max(al,in0*fd);}
  c+=(C1+.45)*exp(-dot(q+vec2(0,.13),q+vec2(0,.13))*15.)*exp(-t*10.)*1.5;c+=C1*ring(r,t*2.,.03+t*.08)*exp(-t*4.5)*1.3;}
 float n=fbm(vec2(q.x*3.2+E,q.y*3.-t*.7)),n2=fbm(vec2(q.x*8.,q.y*6.-t*1.3)+n*2.);float du=smoothstep(.45,.98,n*.6+n2*.5+.33-length((q+vec2(0,.13))*vec2(1.45,2.1))/sz)*env(t,.14,.7,.85);c=c*(1.-du*.35)+vec3(.31,.26,.20)*du*(.45+n2)*.85;al=max(al,du*.62);
 o=vec4(c,clamp(al,0.,1.));}`,
// столп света с неба
beam:`void main(){vec2 p=v*A,q=p-G;float t=T;vec3 c=vec3(0);float e=env(t+.28,.26,1.1,.65);for(int k=0;k<4;k++){if(k>=N)break;vec2 z=p-Q[k];float w=(.095+.055*P)*(k==0?1.:.7)*(.35+.65*eo((t+.28)/.4)),y=z.y+.2;if(y<-.05)continue;float n=fbm(vec2(z.x*15.+E,p.y*2.-t*2.2)),b=exp(-pow(abs(z.x)/w,2.4))*(.45+.8*n),co=exp(-pow(abs(z.x)/(w*.27),2.))*(.75+.5*n);
  c+=(C1*b*.8+(C1*.45+.6)*co*.7)*e*smoothstep(-.05,.04,y);float s=pow(max(0.,gn(vec2(z.x*42.,p.y*3.-t*6.+E))+.32),4.)*b*7.;c+=(C1*.6+.4)*s*e;vec2 g=vec2(z.x,y*3.3);float r=length(g);c+=C1*(ring(r,.21+.02*sin(t*7.),.028)*.9+exp(-r*7.)*.8)*e;c+=C1*ring(r,max(t,0.)*1.15,.03+.05*max(t,0.))*exp(-max(t,0.)*4.)*step(0.,t)*1.2;}
 for(int i=0;i<4;i++){float f=float(i),an=-.35+.23*f+.05*sin(t*1.5+f);vec2 d=p-vec2(G.x,1.15);float da=abs(atan(d.x,-d.y)-an);c+=C1*exp(-da*da*420.)*.13*e*smoothstep(1.3,.2,length(d));}
 c+=(C1+.3)*exp(-dot(q,q)*14.)*exp(-max(t,0.)*7.)*step(0.,t)*.75;o=vec4(c,0.);}`});
// разряд между двумя бойцами
SFX_FS.arc=`void main(){vec2 p=v*A,d=G-S;float L=length(d)+1e-4,t=T;vec2 n=d/L,m=vec2(-n.y,n.x),q=p-S;float s=dot(q,n)/L,y=dot(q,m),on=smoothstep(0.,.03,t)*(1.-smoothstep(.22,.55,t))*(.75+.25*sin(t*90.));vec3 c=vec3(0);
 if(s>-.02&&s<1.02)for(int i=0;i<3;i++){float f=float(i),sd=floor(t*26.)*.71+f*7.3+E*9.,k=sqrt(max(s*(1.-s),0.))*2.;float o0=k*(gn(vec2(s*3.4,sd))*.17+gn(vec2(s*9.,sd+4.))*.08+gn(vec2(s*24.,sd+9.))*.032+.035*(f-1.));float D=abs(y-o0),w=i==0?1.:.45;c+=(C1*.0034/(D+.0013)+vec3(1.)*smoothstep(.0058,.001,D)*2.)*w*on;}
 for(int k=0;k<2;k++){vec2 z=p-(k==0?G:S);float r=length(z),a=atan(z.y,z.x);c+=(C1+.5)*(k==0?.0021:.0010)/(r*r+.0022)*on;float ry=pow(max(0.,gn(vec2(a*4.,E*7.+floor(t*20.)))+.4),4.)*exp(-r*9.);c+=C1*ry*on*(k==0?4.:1.5);}
 o=vec4(c,0.);}`;
Object.assign(SF_DUR,{arc:.6,sigil:1.7,quake:1.75,beam:1.75});
Object.assign(SF_PAR,{arc:[{n:46,O:'tg',X:[.03,.03],V:[.4,1.6],I:[1.57,6.2],L:[.12,.45],Z:[.002,.005],B:1.4,H:2.4,U:.01,K:[5,6],D:.06,F:1}],
 sigil:[{n:90,O:'foot',X:[.36,.05],V:[.2,.95],I:[1.57,.25],L:[.5,1.3],Z:[.002,.006],B:-.12,H:.9,U:.05,K:[2.5,2.5],D:.6,F:.6}],
 quake:[{n:120,O:'foot',X:[.34,.03],V:[.4,1.6],I:[1.57,1.5],L:[.4,1.1],Z:[.002,.007],B:1.7,H:1.1,U:.01,K:[3,3],D:.1,F:.4}],
 beam:[{n:110,O:'foot',X:[.16,.4],V:[.1,.5],I:[1.57,.3],L:[.7,1.5],Z:[.002,.007],B:-.1,H:.7,U:.05,K:[0,0],D:.9,F:.8}]});
Object.assign(SF_COL,{sigil:[[1.25,.95,.42],[.25,.85,.78]],secret:[[1.05,.62,1.45],[1.15,.78,.25]],quake:[[1.3,.72,.26],[.7,.3,.1]],ruins:[[.55,1.15,.95],[1.0,.72,.3]],beam:[[1.3,1.12,.62],[.95,.7,.25]],bog:[[.55,1.2,.25],[.06,.4,.10]],ember:[[1.35,.55,.16],[.95,.12,.03]],grove:[[.55,1.25,.42],[.2,.75,.35]],zap:[[.55,.75,1.5],[.4,.3,1.2]],arc:[[.6,.8,1.5],[.4,.3,1.2]]});
Object.assign(SF_PROG,{secret:'sigil',ruins:'quake',bog:'toxic',ember:'fire',grove:'light',zap:'bolt'});
const SF_NEW={bog:'bog',ember:'ember',grove:'grove',ruins:'ruins',quake:'quake',sigil:'sigil',secret:'secret',beam:'beam'};
// новые виды: главный удар — по эффекту карты, смена поля добавляет печать
{const base=sfPlan;sfPlan=function(id,o){const C=CARDS[id],k=SF_NEW[C&&C.fx];if(!k){return base(id,o)}
 const foe=!o.sec&&(o.dmg||o.wound||o.weak||o.fbx),L=[{k,at:foe?'tg':'me'}];if(o.fld)return foe?[{k:SF_ELK[o.el]||k,at:'tg'}]:[{k:'dome',at:'me',s:.8}];if(o.sh&&k!=='ruins')L.push({k:'dome',at:'me',d:.25,s:.7});else if(o.heal&&k!=='beam'&&k!=='grove')L.push({k:'light',at:'me',d:.25,s:.7});return L}}
// обычные найденные карты теперь тоже со своим эффектом: без него только основа и карты призваний
{const base=sfTier;sfTier=function(id,bst){const t=base(id,bst);if(t||!sfOk()||!CARDS[id])return t;return B2CARDS[CARDS[id].base||id]?0:1}}

/* ---------- живое поле ---------- */
// частицы поля идут по часам, а не с начала: перерисовка экрана их не сбивает
const FDN={bog:14,ember:18,frost:22,grove:14,storm:16,ruins:9,fog:4,core:12};
function b2fdHTML(B){const k=b2fk(B);if(!k)return'';const t=performance.now()/1000,n=UI.tv?Math.round(FDN[k]*1.6):FDN[k];return`<div class="fdl fd-${k}" aria-hidden="true"><b></b><u></u>${Array.from({length:n},(_,q)=>{const r=(q*.61803)%1,r2=(q*.7548)%1,d=(k==='storm'?.55:k==='fog'?16:k==='frost'?5.5:4)*(.75+r2*.7);return`<i style="--x:${(r*100).toFixed(1)}%;--y:${(r2*100).toFixed(1)}%;--s:${(.6+r2*.9).toFixed(2)};animation-duration:${d.toFixed(2)}s;animation-delay:${(-(t%d)-r*d).toFixed(2)}s"></i>`}).join('')}</div>`}
const b2fdChip=(B,a)=>{const k=b2fk(B);return k?`<button class="stn fdc fd-${k}" data-a="${a}" data-w="fd" aria-label="Поле: ${B2FD[k].n}">${B2FD[k].i} ${B2FD[k].n}${B.F.x?' ×2':''} · ${b2rounds(B)>12?'∞':b2rounds(B)}</button>`:''};
const b2fdInfo=B=>{const k=b2fk(B);return k?`<div class="b2t"><b>${B2FD[k].i} ${B2FD[k].n}</b> — ${B2FD[k].x}. <br>🐾 ${B2FD[k].p[0].toUpperCase()+B2FD[k].p.slice(1)}; звери родной стихии бьют сильнее ещё на ${B2NAT}. ${B.F.x?'<b>Сила поля удвоена.</b> ':''}Держится ещё ${b2rounds(B)} ${b2pl(b2rounds(B),'раунд','раунда','раундов')}; новое поле сменит это.</div>`:''};
// поле сменилось: волна света через всё поле боя
function b2fdFx(k,at){setTimeout(()=>{const bf=b2bf(),F=B2FD[k];if(!bf||!F)return;b2cap('<small>Поле меняется</small>'+F.i+' '+F.n,'big fdcap fd-'+k,120,1900);const l=bf.querySelector('.fdl');if(l){l.classList.remove('new');void l.offsetWidth;l.classList.add('new')}
 if(!sfOk()||!sfInit())return;const c={bog:'bog',ember:'ember',frost:'frost',grove:'grove',storm:'zap',ruins:'ruins',fog:'mist',core:'secret'}[k];try{sfAdd({k:c,g:[.5,.6],tg:[[.5,.6]],w:1,s:.7,t0:90,dim:.5});if(SF_PROG[c]!=='sigil')sfAdd({k:'sigil',c,g:[.5,.62],w:0,s:.85,t0:0})}catch(e){}sfShake(bf,.8)},at)}
// круг стихии замкнулся: печать под заклинателем и удар стихии по полю
function b2cirFx(w,k,at){setTimeout(()=>{const bf=b2bf(),K=B2CIR[k];if(!bf||!K)return;b2cap('<small>Круг замкнут</small>'+K.i+' '+K.n,'big fdcap cir-'+k,0,1900);if(!sfOk()||!sfInit())return;const me=document.getElementById('u-'+b2id(w)),mir=w[0]==='e',tg=document.querySelector(mir?'#sheet .unit.me':'#sheet .unit.foe'),c={fire:'fire',cold:'frost',bolt:'zap',poison:'bog',mist:'mist'}[k];try{const a=sfPos(me,bf),b=sfPos(k==='mist'?me:tg,bf);sfAdd({k:'sigil',c,g:a,s:1,t0:0,dim:.45});sfAdd({k:c,g:b,tg:[b],from:a,w:k==='fire'||k==='poison'?1:0,s:1,t0:430})}catch(e){}setTimeout(()=>sfShake(b2bf(),1.2),430)},at)}
// карта крупным планом не из руки: раскрытый секрет или подготовленная карта. w — чья
function b2bigCard(id,w,at,cap){setTimeout(()=>{const bf=b2bf(),S=UI.b2;if(!bf||!S||!CARDS[id])return;const c=b2card(id),mir=w[0]==='e',i=mir?0:+w.slice(1)||0;b2cap('<small>'+cap+'</small>'+esc(c.n),'big '+(c.sec?'seccap':'stc'),0,2100);
 if(!sfOk()||!sfInit()){const u=document.getElementById('u-'+b2id(w));if(u)u.classList.add('strike');return}
 const m0=S.mir;S.mir=mir?1:0;const toFoe=c.foe||c.sd||c.sw||c.srt||c.sz||c.spd;UI.fly=null;try{sfThrow(id,mir?'p0':toFoe?'foe':'p'+i,i,2,1);if(c.sec){const e=document.querySelector('.sfcard:last-of-type');if(e)e.classList.add('flip')}}catch(e){console.warn('эффекты карт:',e)}S.mir=m0},at)}
