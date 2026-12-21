// Туманный Компас — эффекты сильных карт: шейдеры. Движок и привязка к бою — в superfx.js.
// Каждый эффект — один фрагментный шейдер на всё поле. Координаты p: высота поля = 1, y вверх. T — секунды от удара (до удара — меньше нуля),
// S — откуда, G — главная цель, Q[] — все цели, E — зерно, P — сила (0.6 обычная, 1 — супер), W — 1, если по всем; C1/C2 — цвета.
// Цвет пишется с запасом яркости (HDR) и потом проходит через свечение; альфа — то, что закрывает поле (дым, лёд).
const SFX_H=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 R,S,G;uniform float T,E,P,W;uniform vec2 Q[4];uniform int N;uniform vec3 C1,C2;
#define A vec2(R.x/R.y,1.)
#define TAU 6.2831853
float h1(float x){return fract(sin(x*127.1+E*3.7)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+17.3));}
float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 vec2 a=h22(i)*2.-1.,b=h22(i+vec2(1,0))*2.-1.,c=h22(i+vec2(0,1))*2.-1.,d=h22(i+1.)*2.-1.;
 return mix(mix(dot(a,f),dot(b,f-vec2(1,0)),u.x),mix(dot(c,f-vec2(0,1)),dot(d,f-1.),u.x),u.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*gn(p);p=m*p+3.1;a*=.5;}return s+.5;}
float fb3(vec2 p){float s=0.,a=.55;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){s+=a*gn(p);p=m*p+1.7;a*=.5;}return s+.5;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float env(float t,float a,float h,float r){return smoothstep(0.,a,t)*(1.-smoothstep(h,h+r,t));}
vec3 fr(float x){x=max(x,0.);return vec3(2.9*pow(x,.95),1.35*pow(x,1.9),.62*pow(x,3.6));}
float eo(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}
float bk(float x){x=clamp(x,0.,1.);float c=1.9;return 1.+(c+1.)*pow(x-1.,3.)+c*pow(x-1.,2.);}
float sgd(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/(dot(d,d)+1e-7),0.,1.));}
float ring(float r,float R0,float w){float d=(r-R0)/w;return exp(-d*d);}
`;
const SFX_FS={
// огонь: стена пламени бежит от героя к врагу и встаёт столбом
fire:`void main(){vec2 p=v*A,q=p-G;float t=T,w=mix(.23,min(.55,.40*A.x),W)*mix(.8,1.,P),b=-.2,hh=.36+.34*P;vec3 c=vec3(0);float al=0.;
 float wx=fbm(vec2(q.x*3.+E,q.y*2.2-t*2.2))-.5;vec2 u=vec2((q.x+wx*.22*smoothstep(b,b+.5,q.y))/w,(q.y-b)/hh);
 float n=fbm(vec2(q.x*6.5+wx*2.,q.y*3.6-t*4.2)+E),n2=fbm(vec2(q.x*15.,q.y*8.-t*8.)+n*2.);
 float e=env(t,.13,.72,.75),bd=1.-pow(abs(u.x),1.7)*(1.+u.y*1.4);
 float lk=1.-abs(2.*fbm(vec2(q.x*7.5+wx*3.,q.y*2.6-t*3.5)-E)-1.);float f=bd*1.02-max(u.y,0.)*1.22+(n-.5)*2.3+(n2-.5)*1.15+(lk-.72)*1.25-(1.-e)*1.7;f*=smoothstep(-.16,.05,u.y);
 float d=clamp(f*.9,0.,1.);d*=.62+.62*n2;c+=fr(d*.98)*(1.+.25*P);
 // волна по земле до цели
 if(t<.12){float k=smoothstep(-.42,.0,t),x0=S.x,x1=mix(S.x,G.x,k),y0=mix(S.y,G.y,clamp((p.x-S.x)/(G.x-S.x+.001),0.,1.))-.15;float in0=smoothstep(0.,.05,(p.x-x0)*sign(G.x-S.x))*smoothstep(.05,-.10,(p.x-x1)*sign(G.x-S.x)+(p.y-y0)*.30-(fbm(vec2(p.y*8.-t*4.,t*6.))-.5)*.22);
  float hd=exp(-abs(p.x-x1)*4.5);float hy=(p.y-y0)/(.09+.24*hd);float ff=1.-abs(hy-.25)*1.3+(fbm(vec2(p.x*9.-t*7.,p.y*7.-t*5.))-.5)*2.2;c+=fr(clamp(ff*(.3+.75*hd),0.,1.))*in0*smoothstep(-.05,.1,hy+.1)*smoothstep(-.44,-.3,t)*(1.-smoothstep(0.,.12,t));}
 float rr=dot(q*vec2(1.,1.3),q*vec2(1.,1.3));c+=vec3(1.,.30,.06)*exp(-rr*(11.-6.*W))*e*.45;
 // жар на земле и дым
 vec2 g=vec2(q.x,(q.y-b)*3.6);float gl=exp(-dot(g,g)*(9.-6.*W));c+=fr(gl*(.12+.62*n2)*env(t,.1,.9,.7));
 float sm=smoothstep(.45,.95,fbm(vec2(q.x*2.6+E,q.y*2.2-t*1.1)+wx)+.25-abs(u.x)*.38-abs(u.y-1.)*.3)*env(t,.4,1.,.7);al=sm*.55*(1.-d);c+=vec3(.10,.07,.06)*sm*(1.-d);
 o=vec4(c,al);}`,
// взрыв: след падающего метеорита, огненный шар, ударная волна, дым
blast:`void main(){vec2 p=v*A,q=p-G;float t=T;vec3 c=vec3(0);float al=0.,r=length(q*vec2(1.,1.06)),a=atan(q.y,q.x),sz=mix(.75,1.,P)*(1.+.35*W);
 if(t<.03){float k=clamp((t+.44)/.44,0.,1.);k*=k;vec2 s0=G+vec2(-.62,.82),h=mix(s0,G,k),d=normalize(G-s0),z=p-h;float al2=dot(z,-d),pr=dot(z,vec2(-d.y,d.x));float nn=fbm(vec2(al2*7.+t*16.,pr*16.)+E);float ws=.018+al2*.16;
  float tl=step(0.,al2)*exp(-pr*pr/(ws*ws)*(1.6-nn))*exp(-al2*2.6);c+=fr(tl*(.55+nn*.9))*1.1;c+=vec3(3.,1.5,.6)*(.0016/(dot(z,z)+.0009));c+=vec3(1.,.4,.12)*exp(-length(q)*5.)*k*.8;}
 if(t>=0.){float RR=.40*sz*(1.-exp(-t*8.5))+.05*t;vec2 dir=q/(r+.001);vec2 z=q/(.55+RR*1.35);float n=fbm(z*2.6+vec2(E,-t*.7)),n2=fbm(z*6.2+vec2(E,-t*1.3)+n*1.9),n3=1.-abs(2.*fbm(z*4.2-E+n2)-1.);
  float den=smoothstep(RR*1.12,RR*.42,r+(n-.5)*.30*sz+(n2-.5)*.13);float heat=1.5*exp(-t*3.6)+.16*env(t,.05,.35,.5)*n3;
  float ht=clamp(den*heat*(.05+n2*.95+n3*.55-.28*r/RR)-.17,0.,1.1);c+=fr(ht)*1.15;float sm=den*(1.-smoothstep(.85,1.55,t))*smoothstep(.05,.34,t);float lit=clamp(.35+1.5*(n2-.42)+.55*z.y,.05,1.4);c+=vec3(.21,.17,.15)*lit*sm*(1.-clamp(ht,0.,1.));al=sm*.9;
  c+=vec3(3.,2.3,1.5)*exp(-t*24.)*exp(-r*4.2);float ry=pow(max(0.,gn(vec2(a*3.2,E*7.))+.42),3.)*exp(-r*4.6)*exp(-t*10.);c+=vec3(3.4,1.7,.6)*ry*3.2;
  float sr=t*1.75;c+=vec3(1.5,.95,.6)*ring(length(q*vec2(1.,1.9)+vec2(0,.12)),sr,.012+t*.05)*exp(-t*5.5)*1.6;c+=vec3(1.1,.38,.09)*exp(-r*r*(7.-2.*W))*exp(-t*5.)*.6;}
 o=vec4(c,clamp(al,0.,1.));}`,
// лёд: кристаллы растут из-под врага, метель, иней
frost:`float shard(vec2 z,float L,float w,out float fc){float x=z.x/L,y=abs(z.y);float ww=w*min(x*4.2+.35,(1.-x)*1.35);fc=step(0.,z.y);float d=y-ww;d=max(d,-z.x);d=max(d,z.x-L);return d;}
 void main(){vec2 p=v*A;float t=T;vec3 c=vec3(0);float al=0.;float e=env(t,.05,1.02,.42);
 for(int k=0;k<4;k++){if(k>=N)break;vec2 q=p-Q[k]-vec2(0,k==0?-.17:-.07);float sc=(k==0?1.:.55)*mix(.78,1.,P);q/=sc;if(abs(q.x)>.62||q.y>.85||q.y<-.2)continue;
  for(int i=0;i<11;i++){float f=float(i),r0=h1(f*3.1+float(k)*17.),r1=h1(f*7.7+2.+float(k)*5.),bx=(f-5.)*.043+(r0-.5)*.03,ang=(f-5.)*.155+(r1-.5)*.22;
   float gr=eo((t-.012*abs(f-5.)*1.4)/.2);if(gr<=0.)continue;float L=(.26+.32*r1-.016*(f-5.)*(f-5.))*gr*bk(clamp(t/.3,0.,1.)),w=.034+.034*r0;L=max(L,.02);vec2 z=q-vec2(bx,-.02*r0);z=vec2(z.x*sin(ang)+z.y*cos(ang),z.x*cos(ang)-z.y*sin(ang));
   float fc,d=shard(z,L,w,fc);if(d>.03)continue;float aa=.0035;if(d>aa){c+=vec3(.35,.75,1.1)*exp(-d*170.)*.30*(1.-smoothstep(0.,.5,t-1.02));continue;}float in0=smoothstep(aa,-aa,d);float ed=exp(-abs(d)*170.),dep=clamp(-d/w,0.,1.),x=z.x/L;
   float vein=smoothstep(.62,.9,fb3(z*vec2(14.,46.)+f*3.));vec3 ic=mix(vec3(.03,.13,.34),vec3(.26,.60,.84),fc*.62+x*.28+.12*vein);ic+=vein*vec3(.10,.2,.26)+pow(x,3.)*vec3(.45,.7,.85)*.55;ic+=vec3(.7,1.,1.25)*exp(-abs(z.y)*420.)*.5+vec3(.2,.5,.75)*pow(1.-dep,3.)*.5;
   float gl=.5+.5*sin(x*9.-t*7.+f);ic+=vec3(.9,1.2,1.4)*pow(gl,24.)*.55;float ds=smoothstep(0.,.5,t-1.02);float keep=smoothstep(ds*1.25-.12,ds*1.25+.02,fb3(z*24.+f)+.12);
   float m=in0*keep*step(.001,gr);c=mix(c,ic,m*.95);al=max(al,m*.95);c+=vec3(.35,.75,1.1)*ed*keep*.30*(1.-ds);}
  vec2 g=vec2(q.x,q.y*3.4);float r=length(g);float fr0=r<.55?smoothstep(.55,.85,fb3(vec2(atan(g.y,g.x)*3.,r*7.)+E)+.28*(1.-r/.5)):0.;float gm=smoothstep(.46*eo(t/.35)+.02,.0,r)*e;c+=vec3(.35,.7,1.)*fr0*gm*.8;al=max(al,gm*.25);
  c+=vec3(.25,.6,1.)*ring(r,t*1.25,.03+t*.05)*exp(-t*4.)*1.8*step(0.,t);c+=vec3(1.1,1.6,2.1)*exp(-length(q-vec2(0,.15))*8.)*exp(-max(t,0.)*15.)*step(0.,t);}
 // метель поперёк поля
 vec2 wd=rot(-.35)*p;float b0=fb3(vec2(wd.x*1.6-t*2.6,wd.y*5.)+E),b1=fbm(vec2(wd.x*3.4-t*5.,wd.y*15.)-E);float bz=smoothstep(.45,.95,b0*.75+b1*.42)*env(t+.25,.3,.95,.6)*(.35+.65*W);c+=vec3(.50,.72,.95)*bz*.62;al=max(al,bz*.30);
 o=vec4(c,al);}`,
// молния: разряды с неба в каждую цель, дуги по земле
bolt:`float path(float s,float sd,float am){float k=sqrt(max(s*(1.-s),0.))*2.;return am*k*(gn(vec2(s*3.1,sd))*1.1+gn(vec2(s*7.3,sd+9.))*.62+gn(vec2(s*17.,sd+3.))*.3+gn(vec2(s*41.,sd+5.))*.15);}
 float gl(float d,float w){return w*.0021/(d+.0006)+w*.012/(d*1.6+.03)*exp(-d*7.);}
 void main(){vec2 p=v*A;float t=T;vec3 c=vec3(0);float al=0.;vec3 cb=C1;
 float fl=0.;for(int j=0;j<4;j++){float ts=float(j)*(j<2?.10:.155);float lt=t-ts;if(lt<0.||lt>.30)continue;float in0=exp(-lt*11.)*(j==0?1.25:.9);fl+=in0;
  for(int k=0;k<4;k++){if(k>=N)break;if(N>1&&j>1&&int(h1(float(j*7+k))*2.)==0)continue;float sd=float(j)*13.7+float(k)*5.1+E*11.+floor(lt*28.)*.37;vec2 e=Q[k]+vec2((h1(sd)-.5)*.05,.02),s0=vec2(e.x+(h1(float(j)*3.+float(k))-.5)*.55,1.08);
   float s=(s0.y-p.y)/(s0.y-e.y);if(s>0.&&s<1.02&&abs(p.x-mix(s0.x,e.x,s))<.42){float x=mix(s0.x,e.x,s)+path(min(s,1.),sd,.17);float d=abs(p.x-x)*.86;float w=1.-.35*s;c+=(cb*gl(d,1.)+vec3(1.)*smoothstep(.0055*w,.001,d)*2.4)*in0*w*1.15;
    for(int b=0;b<3;b++){float s1=.18+.24*float(b)+.12*h1(sd+float(b)*2.3);float ln=.17+.12*h1(sd+float(b));if(s>s1&&s<s1+ln){float u=(s-s1)/ln;float sg=h1(sd+float(b)*4.1)>.5?1.:-1.;float bx=mix(s0.x,e.x,s1)+path(s1,sd,.17)+sg*u*(.13+.09*h1(sd+3.))+path(u,sd+20.+float(b),.055);float bd=abs(p.x-bx)*.75;c+=(cb*gl(bd,.42)+smoothstep(.003,.0005,bd)*1.1)*in0*(1.-u);}}}
   vec2 q=p-e;float r=length(q);c+=(cb*1.1+.8)*.0022/(r*r+.0016)*in0;}}
 for(int k=0;k<4;k++){if(k>=N)break;vec2 q=p-Q[k]+vec2(0,.05);float r=length(q),a=atan(q.y,q.x);float sd=floor(t*22.);for(int i=0;i<3;i++){float f=float(i);float rr=.10+.055*f+t*.09+.085*gn(vec2(a*1.9+f*9.,sd*1.7+f))+.035*gn(vec2(a*6.,sd+f*3.));float d=abs(r-rr);float cut=smoothstep(.05,.35,gn(vec2(a*1.3+sd*.9,f*5.+sd))+.12);c+=(cb*.0016/(d+.0018)+.9*smoothstep(.003,.0006,d))*cut*env(t,.02,.55,.45)*mix(.7,1.,P);}
  vec2 g=vec2(q.x,(q.y+.14)*3.4);c+=cb*ring(length(g),t*1.3,.02+t*.05)*exp(-t*5.)*step(0.,t)*1.1;}
 float cl=fbm(vec2(p.x*2.2+t*.5,p.y*3.)+E);float sk=smoothstep(.55,1.05,p.y+cl*.35)*env(t+.4,.35,.7,.6);al=sk*.6;c+=cb*sk*cl*(.08+fl*.55);c+=(cb*.3+.35)*exp(-max(t,0.)*26.)*step(0.,t)*.38*P;
 o=vec4(c,al);}`,
// яд: ком жижи летит в цель, лопается каплями, встаёт пар
toxic:`void main(){vec2 p=v*A,q=p-G;float t=T;vec3 c=vec3(0);float al=0.,F=0.;vec2 g=vec2(0);
 if(t<0.){float k=clamp((t+.45)/.45,0.,1.);for(int i=0;i<5;i++){float f=float(i),kk=clamp(k-f*.045,0.,1.);vec2 h=mix(S,G,kk)+vec2(0,sin(kk*3.1416)*.26)+vec2(gn(vec2(t*6.,f)),gn(vec2(f,t*6.)))*.03;float r=.036-.005*f;vec2 d=p-h;float m=r*r/(dot(d,d)+1e-4);F+=m*step(.01,k);g+=d*m*m;}}
 else{for(int i=0;i<15;i++){float f=float(i),a=h1(f*1.7)*TAU,s=.45+1.15*h1(f*5.3+1.);vec2 vel=vec2(cos(a)*s,abs(sin(a))*s*.95+.28)*mix(.8,1.,P)*(1.+.5*W);float tt=t;vec2 h=G+vel*tt*exp(-tt*.7)-vec2(0,1.35*tt*tt);float fl=G.y-.2-h1(f)*.05;if(h.y<fl){h.y=fl;}float r=(.014+.023*h1(f*9.1)*h1(f*2.9+.4))*(1.-smoothstep(.55,1.35,t));vec2 d=p-h;if(h.y<=fl)d.y*=2.4;float m=r*r/(dot(d,d)+1e-4);F+=m;g+=d*m*m;}
  float co=.052*exp(-t*9.);F+=co*co/(dot(q,q)+1e-4);}
 float in0=smoothstep(.86,1.02,F);vec3 nr=normalize(vec3(g*70.,1.));float df=.5+.5*dot(nr,normalize(vec3(-.4,.75,.5))),sp=pow(max(0.,dot(nr,normalize(vec3(-.32,.62,.72)))),26.),rm=smoothstep(1.7,.95,F);
 vec3 li=mix(C2*.35,C1*.9,df)+rm*C1*.75+sp*vec3(1.6,1.9,1.3);c+=li*in0;al=in0*.94;c+=C1*smoothstep(.35,.95,F)*(1.-in0)*.22;
 if(t>0.){float w=.27+.3*W;vec2 u=q+vec2(0,.12);float wx=fbm(vec2(u.x*3.+E,u.y*2.4-t*.9));float n=fbm(vec2(u.x*4.5,u.y*3.4-t*1.4)+wx*1.6);float vp=smoothstep(.42,.95,n+.42-length(u*vec2(1./w,1.6)*vec2(.42,.42)))*env(t,.22,.85,.75);c+=mix(C2*.8,C1*.8,n)*vp*.62;al=max(al,vp*.62);
  for(int i=0;i<9;i++){float f=float(i),lt=t-.12-.09*f;if(lt<0.||lt>.7)continue;vec2 h=G+vec2((h1(f*4.)-.5)*w*1.9,-.16+lt*(.35+.3*h1(f)))+vec2(gn(vec2(lt*5.,f))*.03,0);float r=.012+.018*h1(f*6.);float d=length(p-h);c+=C1*(ring(d,r,.0026)*1.3+smoothstep(r,0.,d)*.2)*(1.-lt/.7);}
  c+=(C1+.3)*exp(-dot(q,q)*22.)*exp(-t*9.)*1.7;c+=C1*ring(length(vec2(q.x,(q.y+.16)*3.4)),t*1.1,.02+.05*t)*exp(-t*5.);}
 o=vec4(c,al);}`,
// туман и призраки: воронка, бледные ленты, у призраков — глаза в глубине
mist:`void main(){vec2 p=v*A,q=p-G;float t=T;vec3 c=vec3(0);float al=0.,e=env(t+.32,.4,1.15,.65),sz=mix(.85,1.,P)*(1.+.7*W);vec2 z=q*vec2(1.,1.18)/sz;float r=length(z),a=atan(z.y,z.x);
 float sw=1.9*exp(-r*3.2)*4.-t*2.4;vec2 y=rot(sw)*z;float n=fbm(y*4.6+E),n2=fbm(y*10.+n*2.4-E),st=.5+.5*sin(a*3.+log(r+.02)*7.5+t*5.5+n*4.);
 float den=smoothstep(.25,.95,n*.8+n2*.45+st*.22-.12)*smoothstep(.60,.12,r)*e;vec3 fg=mix(C2*.55,C1,clamp(n2*1.1+st*.3-.2,0.,1.));c+=fg*den*.62;al=den*.74;
 c+=C1*ring(r,.31-.12*sin(t*2.2),.045)*st*e*.35;
 for(int i=0;i<6;i++){float f=float(i),ph=f*1.047+h1(f)*.7;vec2 ph0=vec2(9);for(int j=0;j<9;j++){float u=float(j)/8.,tt=max(t+.3-u*.2,0.);float R0=.52*exp(-tt*1.15)+.05,an=ph+tt*4.6+.6*sin(tt*3.+f);vec2 h=vec2(cos(an),sin(an)*.78)*R0*sz;h.y+=.03*sin(tt*9.+f);if(j>0){float d=sgd(q,ph0,h),w=.0062*(1.-u)+.0006;c+=(C1*.0011*(1.-u)/(d+.0045)+vec3(1.)*smoothstep(w,w*.2,d)*.55*(1.-u))*e;}ph0=h;}}
 // глаза
 if(C1.r>C1.g){for(int i=0;i<4;i++){float f=float(i),lt=t-.12-.11*f;float ee=env(lt,.12,.42,.25);if(ee<=0.)continue;vec2 h=G+vec2((h1(f*3.3)-.5)*.5*sz,(h1(f*5.9)-.35)*.42);float s=.8+.6*h1(f);for(int k=0;k<2;k++){vec2 d=(p-h-vec2((float(k)-.5)*.062*s,0.))/s;d.y+=(k==0?1.:-1.)*d.x*-.42;float eye=exp(-(d.x*d.x*2600.+d.y*d.y*18000.));c=mix(c,C2*.12,exp(-dot(d,d)*420.)*ee*.8);al=max(al,exp(-dot(d,d)*420.)*ee*.8);c+=vec3(2.6,2.2,3.2)*eye*ee+C1*exp(-dot(d,d)*1500.)*ee*.8;}}}
 c+=(C1+.25)*exp(-r*r*26.)*exp(-max(t,0.)*10.)*step(0.,t)*.8;
 o=vec4(c,al);}`,
// духи: кометы с хвостами летят в цель, рвут её когтями
spirit:`void main(){vec2 p=v*A,q=p-G;float t=T;vec3 c=vec3(0);float al=0.;
 if(t<.36)for(int i=0;i<6;i++){float f=float(i),dl=.055*f,sg=mod(f,2.)*2.-1.;vec2 tg=Q[int(mod(f,float(N)))];vec2 h0=vec2(9);for(int j=0;j<10;j++){float u=float(j)/9.,k=clamp((t+.50-dl-u*.15)/.47,0.,1.);k=k*k*(3.-2.*k);vec2 dr=tg-S,nr=normalize(vec2(-dr.y,dr.x));vec2 h=mix(S,tg,k)+nr*sg*sin(k*3.1416)*(.09+.05*f)+nr*.018*sin(k*17.+f*2.);if(j>0&&t-dl*.6<.16){float d=sgd(p,h0,h),w=1.-u,wd=.0135*w*w+.001;c+=(C1*(.0036*w*w/(d+.006)*exp(-d*22.))+mix(C1,vec3(1.),.7)*smoothstep(wd,wd*.15,d)*w)*(1.-smoothstep(.0,.16,t-dl*.6))*smoothstep(0.,.05,k);}h0=h;}}
 if(t>-.05){for(int k=0;k<4;k++){if(k>=N)break;vec2 z=rot(-.72)*(p-Q[k])/(k==0?1.:.62);for(int i=0;i<3;i++){float f=float(i)-1.,lt=t-.05*float(i)-.02;if(lt<0.)continue;float x=z.x+z.y*z.y*.9-f*.082,L=.27-.045*abs(f);float al2=z.y/L,pr=mix(1.1,-1.35,eo(lt/.13));float vis=smoothstep(pr-.06,pr+.06,al2)*smoothstep(1.,.75,abs(al2));float th=.0135*(1.-al2*al2)*exp(-lt*1.8);float d=abs(x);c+=(C1*(.0022/(d+.0035))+vec3(1.7)*smoothstep(th,th*.25,d))*vis*exp(-lt*3.3)*1.25;}}
  float r=length(q);c+=(C1+.4)*exp(-r*r*26.)*exp(-max(t,0.)*11.)*step(0.,t)*.95;c+=C1*ring(length(vec2(q.x,(q.y+.16)*3.3)),max(t,0.)*1.3,.02+.05*max(t,0.))*exp(-max(t,0.)*4.5)*step(0.,t);
  float n=fbm(vec2(q.x*4.+E,q.y*3.-t*1.7)),n2=fbm(vec2(q.x*9.,q.y*6.-t*3.)+n*2.);float w=smoothstep(.52,.98,n*.6+n2*.55+.2-length(q*vec2(1.7-W,1.25)))*env(t,.15,.6,.7);c+=C1*w*.8;al=w*.28;}
 o=vec4(c,al);}`,
// сталь: серпы клинка, вспышка, волна
slash:`vec3 cres(vec2 q,float ang,float t0,float sz,float sd){float lt=T-t0;if(lt<0.||lt>.8)return vec3(0);vec2 z=rot(ang)*q/sz;vec2 u=z-vec2(0.,-.46);float r=length(u),a=atan(u.x,u.y)/.92;if(abs(a)>1.)return vec3(0);
  float hd=mix(-1.15,1.25,eo(lt/.15)),vis=smoothstep(hd,hd-.10,a);float bow=(1.-a*a);float th=.115*bow*bow*(1.-.5*eo(lt/.6));float d=r-.5-.018*a;
  if(d>.16||d<-th-.14)return vec3(0);if(d>.005||d<-th)return C1*exp(-abs(d)*24.)*vis*bow*exp(-lt*6.)*.55;
  float n=fb3(vec2(a*7.+sd,r*26.));float out0=smoothstep(.0045,-.001,d),inn=smoothstep(-th,-th*.12,d);float dis=smoothstep(0.,.55,lt-.12);float kp=smoothstep(dis*1.2-.18,dis*1.2,n+.1);float tr=mix(.35,1.,smoothstep(hd-1.5,hd,a));
  float bl=out0*inn*vis*tr*kp;float ed=exp(-abs(d)*230.)*vis*bow*exp(-lt*4.5);float sk=smoothstep(.25,.85,fb3(vec2(a*2.2+sd,r*95.)));vec3 c=mix(C2*.8,C1,inn*inn)*bl*(.35+1.15*sk)*1.15+vec3(1.5)*pow(inn,9.)*out0*vis*bow*kp*exp(-lt*4.5);c+=(C1*.7+.8)*ed*2.2;c+=C1*exp(-abs(d)*24.)*vis*bow*exp(-lt*6.)*.55;
  vec2 hp=vec2(sin(min(hd,1.)*.92),cos(min(hd,1.)*.92))*.5;float hh=length(u-hp);c+=(C1+.4)*.0011/(hh*hh+.0011)*exp(-hh*16.)*bow*smoothstep(.16,.06,lt);return c;}
 void main(){vec2 p=v*A;float t=T;vec3 c=vec3(0);float al=0.;
 for(int k=0;k<4;k++){if(k>=N)break;vec2 q=p-Q[k];float s=(k==0?1.:.62)*mix(.68,.95,P)*(1.+.12*W);c+=cres(q,.62,-.06,s,1.);c+=cres(q,-.78+3.1416,.07,s*1.04,4.);if(P>.85)c+=cres(q,1.45,.22,s*1.22,7.);
  float r=length(q),a=atan(q.y,q.x),tt=max(t-.02,0.);float on=step(.02,t);c+=(C1*.5+1.)*(.0022/(r*r+.0022))*exp(-tt*10.)*on;float st=exp(-abs(q.y+q.x*.35)*170.)*exp(-abs(q.x)*5.)+exp(-abs(q.x-q.y*.35)*170.)*exp(-abs(q.y)*7.);c+=(C1*.4+1.)*st*exp(-tt*8.)*on*2.2;
  float ln=pow(max(0.,gn(vec2(a*9.,E*3.+float(k)))+.36),4.)*smoothstep(.07,.2,r)*exp(-r*4.2);c+=C1*ln*exp(-tt*12.)*on*6.;c+=C1*ring(length(vec2(q.x,(q.y+.17)*3.3)),tt*1.6,.014+tt*.05)*exp(-tt*5.5)*on*1.3;}
 o=vec4(c,al);}`,
// щит: купол из сот, волна света по нему
dome:`float hex(vec2 p,out float id){const vec2 s=vec2(1.,1.7320508);vec4 hc=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-hc.xy*s,p-(hc.zw+.5)*s);vec2 q=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw;id=h21(dot(h.xy,h.xy)<dot(h.zw,h.zw)?hc.xy:hc.zw+7.);q=abs(q);return .5-max(dot(q,s*.5),q.x);}
 void main(){vec2 p=v*A;float t=T;vec3 c=vec3(0);float al=0.;for(int k=0;k<4;k++){if(k>=N)break;vec2 q=p-Q[k]+vec2(0,.02);float s=(k==0?1.:.55)*mix(.8,1.,P),R0=.285*s*bk(t/.26);if(R0<.01||t<0.)continue;vec2 z=q/R0;float r=length(z);
  float ds=smoothstep(1.02,1.5,t);if(r<1.){float zz=sqrt(1.-r*r);vec2 uv=z/(.42+zz*.62)*2.55+vec2(0,t*.12);float id,h=hex(uv,id);float lat=z.y*.8+zz*.25;float wv=ring(lat,mix(-1.2,1.5,fract(t*1.05)),.17),wv2=ring(lat,mix(-1.2,1.6,t/.42),.13)*step(t,.6);
   float edg=smoothstep(.055,.012,h),fres=pow(1.-zz,2.2);float kp=smoothstep(ds*1.2-.08,ds*1.2+.03,id+.05);vec3 f=C1*(edg*(.34+1.5*wv+2.8*wv2)+fres*1.15+.05+id*id*.14*(1.+3.*wv));f+=(C1*.4+.8)*pow(max(0.,dot(normalize(vec3(z,zz)),normalize(vec3(-.5,.68,.55)))),34.)*1.5;f+=C2*smoothstep(.5,0.,h)*wv2*.6;
   c+=f*kp;al=max(al,(.13+fres*.22)*kp);}
  c+=C1*exp(-abs(r-1.)*R0*120.)*.95*(1.-ds);c+=C1*exp(-max(r-1.,0.)*7.)*.16*(1.-ds)*step(1.,r);c+=(C1+.5)*exp(-r*r*2.4)*exp(-t*9.)*1.3;vec2 g=vec2(q.x,(q.y+.19*s)*3.6);c+=C1*(ring(length(g),.27*s,.012)*(1.-ds)+ring(length(g),t*1.1,.02+t*.05)*exp(-t*4.5)*1.5);}
 o=vec4(c,al);}`,
// свет: столб лучей сверху, тёплое кольцо
light:`void main(){vec2 p=v*A;float t=T;vec3 c=vec3(0);float al=0.;for(int k=0;k<4;k++){if(k>=N)break;vec2 q=p-Q[k];float s=k==0?1.:.6;float e=env(t+.18,.3,.95,.6);vec2 ap=vec2(q.x,1.35-p.y);float an=ap.x/ap.y;float wd=.155*s;
  float ry=fb3(vec2(an*26.+E,t*.7))*.6+fb3(vec2(an*61.-E,-t*1.1))*.55;float cn=exp(-pow(an/(wd*.92),2.)*1.4);float dn=smoothstep(-.34*s,-.17*s,q.y);c+=mix(C2,C1,ry)*cn*smoothstep(.35,1.05,ry)*dn*e*1.25;c+=C1*cn*dn*e*.15;
  vec2 g=vec2(q.x,(q.y+.19*s)*3.5);float r=length(g);c+=C1*(ring(r,.23*s*eo(t/.3),.012)+.55*ring(r,.17*s*eo(t/.4),.007))*e*1.4;c+=C1*exp(-r*r*16./(s*s))*e*.6;float a=atan(g.y,g.x)+t*.8;c+=C1*ring(r,.2*s,.018)*smoothstep(.82,.98,sin(a*12.))*e*1.1;
  c+=C1*ring(r,fract(t*1.1)*.5*s,.02)*(1.-fract(t*1.1))*e*.7;float bl=exp(-dot(q,q)*20./(s*s));c+=mix(C1,vec3(1.),.4)*bl*(exp(-max(t,0.)*5.)*step(0.,t)*1.1+e*.12);}
 o=vec4(c,al);}`,
// сила: рунный круг под ногами и языки энергии
aura:`float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
 void main(){vec2 p=v*A;float t=T;vec3 c=vec3(0);float al=0.;for(int k=0;k<4;k++){if(k>=N)break;vec2 q=p-Q[k];float s=(k==0?1.:.6)*mix(.85,1.,P),e=env(t+.12,.22,1.,.55);vec2 g=vec2(q.x,(q.y+.19*s)*3.1)/s;float r=length(g),op=eo((t+.12)/.35);vec2 m=rot(t*.9+(1.-op)*2.)*g;
  float L=ring(r,.27*op,.0045)+ring(r,.225*op,.003)+.8*ring(r,.12*op,.003);float a=atan(m.y,m.x);L+=ring(r,.247*op,.013)*smoothstep(.55,.8,sin(a*18.)*.5+.5)*.75;for(int i=0;i<6;i++){float f=float(i)*TAU/6.;vec2 u=vec2(cos(f),sin(f))*.225*op,w=vec2(cos(f+TAU/3.),sin(f+TAU/3.))*.225*op;L+=smoothstep(.0055,.001,seg(m,u,w))*.75;}
  c+=(C1*1.5+.25)*L*e;c+=C1*exp(-r*r*14.)*e*.35;
  float y=(q.y+.2*s)/(.62*s),x=q.x/(.215*s);if(abs(x)<1.7&&y>-.08&&y<1.5){float n=fbm(vec2(q.x*8.+E,q.y*2.6-t*2.9)),n2=fbm(vec2(q.x*20.,q.y*5.-t*5.5)+n*1.5);float bd=smoothstep(1.25,.55,abs(x)+(n-.5)*.7);float rim=smoothstep(.12,.95,abs(x));float f=bd*rim*smoothstep(1.05,.0,y+(n2-.5)*.6)*smoothstep(-.05,.06,y)*smoothstep(.34,.86,n2*.7+n*.45);c+=mix(C2,C1,clamp(1.2-y,0.,1.))*f*e*1.9;
  float st=smoothstep(.72,.95,fb3(vec2(q.x*46.,q.y*1.6-t*4.4)+E))*smoothstep(1.1,.7,abs(x))*smoothstep(1.35,.1,y)*step(0.,y);c+=(C1+.35)*st*e*1.1;}c+=C1*ring(r,max(t,0.)*1.25,.02+.05*max(t,0.))*exp(-max(t,0.)*4.5)*step(0.,t)*1.3;c+=(C1+.4)*exp(-dot(q,q)*22./(s*s))*exp(-max(t,0.)*7.)*step(0.,t)*.9;}
 o=vec4(c,al);}`,
// вспышка: белый свет, лучи, блики; потом звёзды вокруг головы
flash:`float st4(vec2 z,float s){z=abs(z)/s;return exp(-z.x*z.x*90.-z.y*2.6*2.)*1.+exp(-z.y*z.y*90.-z.x*5.2)*1.;}
 void main(){vec2 p=v*A,q=p-G;float t=T,r=length(q),a=atan(q.y,q.x);vec3 c=vec3(0);float al=0.;
 if(t<0.){float k=clamp((t+.4)/.4,0.,1.);float sr=mix(.42,.02,k*k);c+=C1*ring(r,sr,.012)*k*1.3;c+=(C1+.5)*.0014*k*k*3./(r*r+.0012);float ln=pow(max(0.,gn(vec2(a*8.,floor(t*20.)))+.35),3.)*ring(r,sr+.09,.08)*k*5.;c+=C1*ln;}
 else{float d=exp(-t*5.2);c+=vec3(1.4,1.3,1.15)*exp(-r*3.)*exp(-t*9.)*1.5;al=exp(-t*14.)*.3;float ry=pow(max(0.,gn(vec2(a*5.+t*.25,E*3.))+gn(vec2(a*13.-t*.3,E))*.6+.42),2.6)*exp(-r*2.9);c+=(C1*.6+.5)*ry*d*2.4;
  c+=(C1*.5+.7)*exp(-abs(q.y)*120.)*exp(-abs(q.x)*1.7)*exp(-t*4.)*2.4;c+=C1*exp(-abs(q.y)*24.)*exp(-abs(q.x)*2.4)*exp(-t*4.5)*.5;vec2 cn=vec2(R.x/R.y*.5,.5);for(int i=0;i<4;i++){float f=float(i);vec2 h=G+(cn-G)*(.55+.62*f);float dd=length(p-h),R0=.03+.035*h1(f*2.);c+=mix(C1,C2,h1(f))*(smoothstep(R0,R0*.9,dd)*.10+ring(dd,R0,.004)*.22)*exp(-t*4.);}
  c+=C1*ring(r,t*1.5,.012+t*.07)*exp(-t*4.5)*1.3;for(int k=0;k<4;k++){if(k>=N)break;for(int i=0;i<5;i++){float f=float(i),an=f*TAU/5.+t*4.2;vec2 h=Q[k]+vec2(cos(an)*.135,.155+sin(an)*.035);float fr0=.55+.45*-sin(an);float s=.05*(.7+.5*fr0);c+=(vec3(1.5,1.15,.45))*st4(rot(t*2.+f)*(p-h),s)*env(t,.18,1.05,.4)*(.35+.65*fr0);}}}
 o=vec4(c,al);}`,
// сбор силы под картой крупным планом: G — середина карты, T — от 0, P — длительность
cast:`void main(){vec2 p=v*A,q=p-G;float k=clamp(T/P,0.,1.),r=length(q),a=atan(q.y,q.x);vec3 c=vec3(0);float e=smoothstep(0.,.25,k);
 float n=fbm(vec2(a*1.6+E,r*3.-T*1.6)),ln=pow(max(0.,gn(vec2(a*14.,E*5.))+gn(vec2(a*31.,E))*.5+.30),2.6);float mv=fract(r*1.35+T*2.1+h1(floor(a*14./TAU*6.)));c+=C1*ln*smoothstep(.0,.9,mv)*smoothstep(.72,.18,r)*smoothstep(.1,.26,r)*e*2.6;
 c+=mix(C2,C1,n)*exp(-pow(r/.33,2.)*1.5)*(.55+.75*n)*e*(1.+k*.9);vec2 m=rot(T*.7)*q;float am=atan(m.y,m.x);float L=ring(r,.40,.0035)+.7*ring(r,.435,.002)+ring(r,.417,.010)*smoothstep(.6,.85,sin(am*30.)*.5+.5)*.6;c+=C1*L*e*(1.-smoothstep(.85,1.,k))*.85;
 float fl=smoothstep(.86,1.,k);c+=(C1*.6+.9)*exp(-r*5.)*fl*1.5;c+=(C1*.5+.7)*exp(-abs(q.y)*90.)*exp(-abs(q.x)*2.2)*fl*1.6;
 o=vec4(c,0.);}`};
// частицы: всё считается в вершинном шейдере по номеру и времени, на процессоре — ничего
const SFX_PV=`#version 300 es
precision highp float;uniform vec2 R,O,X,V,L,Z;uniform float T,E,D,B,H,U,M;uniform vec2 I;uniform vec2 K;out vec2 c;out float li,rn;
float h(float a,float b){return fract(sin(a*12.9898+b*78.233+E*4.1)*43758.5453);}
void main(){float i=float(gl_InstanceID);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;c=q;rn=h(i,9.);float t=T-h(i,1.)*D,lf=mix(L.x,L.y,h(i,2.)),k=t/lf;li=1.-k;if(t<0.||k>1.){gl_Position=vec4(9,9,9,1);return;}
 float an=I.x+(h(i,3.)-.5)*I.y,sp=mix(V.x,V.y,pow(h(i,4.),1.4));vec2 v0=vec2(cos(an),sin(an))*sp,b=O+(vec2(h(i,5.),h(i,6.))-.5)*X,ps,vl;
 if(M>.5){vec2 far=O+vec2(cos(an),sin(an))*mix(.35,.75,h(i,4.));float u=k*k;float sw=(1.-u)*1.1;vec2 d=far-O;float cs=cos(sw),sn=sin(sw);d=mat2(cs,sn,-sn,cs)*d;ps=O+d*(1.-u);vl=-d*2.*k;}
 else{float dr=(1.-exp(-H*t))/max(H,.001);ps=b+v0*dr+vec2(0,-.5*B*t*t);vl=v0*exp(-H*t)+vec2(0,-B*t);vec2 w=vec2(sin(t*7.+rn*40.)+sin(t*13.+rn*17.)*.5,cos(t*6.+rn*31.))*U;ps+=w*t;vl+=w*.6;}
 float sz=mix(Z.x,Z.y,h(i,7.))*smoothstep(0.,.08,k)*mix(1.,.25,k);float s=length(vl);vec2 dn=s>.001?vl/s:vec2(1,0);float st=1.+min(s*K.x,K.y);vec2 pp=ps+dn*q.x*sz*st+vec2(-dn.y,dn.x)*q.y*sz;gl_Position=vec4(pp/vec2(R.x/R.y,1.)*2.-1.,0,1);}`;
const SFX_PF=`#version 300 es
precision highp float;in vec2 c;in float li,rn;out vec4 o;uniform vec3 C1,C2;uniform float T,F;
void main(){float d=dot(c,c);if(d>1.)discard;float g=exp(-d*4.5),k=smoothstep(.22,0.,d);float fl=mix(1.,.55+.45*sin(T*38.+rn*60.),F);vec3 a=mix(C2,C1,smoothstep(.1,.75,li));o=vec4((a*g*1.6+vec3(1.4)*k*smoothstep(.25,.9,li))*fl*smoothstep(0.,.18,li),0.);}`;
const SFX_VS=`#version 300 es
out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0,1);}`;
// свечение: уменьшаем картинку по ступеням и складываем обратно
const SFX_DN=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D X;uniform vec2 H;void main(){vec4 s=texture(X,v)*4.;s+=texture(X,v-H);s+=texture(X,v+H);s+=texture(X,v+vec2(H.x,-H.y));s+=texture(X,v-vec2(H.x,-H.y));o=min(s/8.,vec4(24.));}`;
const SFX_UP=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D X;uniform vec2 H;uniform float K;void main(){vec4 s=texture(X,v+vec2(-H.x*2.,0));s+=texture(X,v+vec2(-H.x,H.y))*2.;s+=texture(X,v+vec2(0,H.y*2.));s+=texture(X,v+H)*2.;s+=texture(X,v+vec2(H.x*2.,0));s+=texture(X,v+vec2(H.x,-H.y))*2.;s+=texture(X,v+vec2(0,-H.y*2.));s+=texture(X,v-H)*2.;o=s/12.*K;}`;
// итог: свечение, мягкая плёночная кривая, затемнение поля, шум против полос
const SFX_CO=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D X,Y;uniform float D,T,K;
void main(){vec2 q=v-.5;vec4 s=texture(X,v);vec3 c=s.rgb+texture(Y,v).rgb*K;c=1.-exp(-c*1.12);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12);c=max(c,0.);float dk=D*(.55+1.1*dot(q,q)*1.6);float m=max(c.r,max(c.g,c.b));float a=clamp(max(s.a,m*.6)+dk*(1.-max(s.a,m*.6)),0.,1.);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+T)*43758.5453)-.5;o=vec4(c+n*.008,a);}`;
