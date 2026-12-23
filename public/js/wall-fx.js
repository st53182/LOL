// Туманный Компас — живые стены на поле боя: картинка (art/walls) и шейдер поверх неё. Пламя течёт, лёд искрит, руны дышат, терновник качается, молнии бьют, туман клубится.
// Один маленький WebGL2-холст на обе стены, результат копируется в холст каждой. Нет WebGL или эффекты выключены — остаётся сама картинка.
const WF={on:0,gl:null,bad:false,st:{},gh:[],raf:0,last:0,tx:{},q:1,ft:[],K:['stone','ice','thorn','fire','bolt','mist'],PX:.15,PB:.03,W:.7,H:.83,C:{stone:'#6fe0d0',ice:'#bdf0ff',thorn:'#c4ec4e',fire:'#ffb050',bolt:'#a9c0ff',mist:'#d8ece8'}};
const WF_FS=`#version 300 es
precision highp float;uniform sampler2D T;uniform float t,hp,bi,de,ht,al,am,wr,sd;uniform int k;in vec2 v;out vec4 o;
float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s/.94;}
vec4 tx(vec2 p){if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec4(0);return texture(T,vec2(p.x,1.-p.y));}
// трещины: расстояние до границы ячеек
vec2 vor(vec2 x){vec2 n=floor(x),f=fract(x),mr,mg;float md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+vec2(h2(n+g),h2(n+g+31.))-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}md=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+vec2(h2(n+g),h2(n+g+31.))-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec2(md,h2(n+mg+7.));}
vec2 A=vec2(.556,1.);
// частицы: up — летят вверх, иначе вниз
vec3 pt(vec2 p,vec3 c,float n,float sp,float r,float up,float sw){vec3 s=vec3(0);for(float i=0.;i<14.;i++){if(i>=n)break;float a=h1(i+sd),b=h1(i*3.1+sd+5.),l=fract(t*sp*(.6+.8*a)+b);vec2 q=vec2(.04+.92*h1(i*7.7+floor(t*sp*(.6+.8*a)+b)+sd)+sw*sin(t*1.7+i*2.),up>0.?l*1.12:1.02-l);float d=length((p-q)*A);s+=c*smoothstep(r*(.5+a),0.,d)*smoothstep(0.,.12,l)*smoothstep(1.,.55,l);}return s;}
void main(){vec2 p=vec2((v.x-.15)/.7,(v.y-.03)/.83);float D=1.-hp;p.x+=ht*.035*sin(t*60.);
 if(de>0.&&k<3){p.y+=de*de*.55;p.x+=sin(p.y*30.+t*50.)*.012*de;}
 vec2 q=p;vec3 ad=vec3(0),ec;float fog=0.;vec3 fc=vec3(1);vec4 c;
 if(k==3){ec=vec3(1.,.55,.15);float h=smoothstep(.12,.8,p.y);q.x+=(fb(vec2(p.x*3.,p.y*2.6-t*1.5))-.5)*(.05+.2*h)*step(.1,p.y);q.y+=(fb(vec2(p.x*4.+7.,p.y*2.6-t*1.9))-.5)*.2*h;c=tx(q);
  float f=fb(vec2(p.x*5.+sin(t)*.2,p.y*3.2-t*2.3));c.rgb*=.86+.55*smoothstep(.42,.8,f)+.08*sin(t*9.);ad+=c.rgb*smoothstep(.6,.9,f)*.45+pt(p,vec3(1.,.6,.2),13.,.42,.014,1.,.03)*1.2;
  float g=exp(-pow(length((p-vec2(.5,.42))*vec2(1.15,.95))*1.9,2.));ad+=ec*g*(.16+.05*sin(t*7.));}
 else if(k==1){ec=vec3(.75,.95,1.);c=tx(q);float L=dot(c.rgb,vec3(.3,.5,.2)),s=fract(p.x*.45+p.y*.62-t*.13);ad+=vec3(.7,.95,1.)*smoothstep(.07,0.,abs(s-.5))*c.a*(.12+L*.95);ad+=vec3(.25,.6,1.)*c.a*(.07+.06*sin(t*1.4+p.y*5.));
  for(float i=0.;i<8.;i++){float a=floor(t*.5+h1(i))+i*9.,l=fract(t*.5+h1(i));vec2 u=vec2(.12+.76*h1(a),.12+.75*h1(a+3.)),d=(p-u)*A;float z=tx(u).a*sin(l*3.1416);z*=z*z;ad+=vec3(.9,1.,1.)*z*(smoothstep(.034,0.,abs(d.x))*smoothstep(.0035,0.,abs(d.y))+smoothstep(.05,0.,abs(d.y))*smoothstep(.0035,0.,abs(d.x))+smoothstep(.011,0.,length(d)));}
  ad+=pt(p,vec3(.85,.97,1.),9.,.12,.008,0.,.03)*.8;fog=smoothstep(.24,0.,p.y)*fb(vec2(p.x*3.-t*.22,p.y*7.+t*.05))*.8;fc=vec3(.8,.94,1.);}
 else if(k==0){ec=vec3(.45,1.,.92);c=tx(q);float m=smoothstep(.05,.2,min(c.g,c.b)-c.r)*step(.36,p.y)*step(p.y,.66)*step(.3,p.x)*step(p.x,.82);float w=.5+.5*sin(t*1.8-p.y*16.);ad+=ec*m*(.04+.36*w);
  ad+=ec*exp(-pow(length((p-vec2(.55,.5))*vec2(.9,1.))*4.2,2.))*(.10+.07*sin(t*1.8-8.));ad+=pt(p,vec3(.45,1.,.9),6.,.13,.008,1.,.03)*.75;fog=smoothstep(.16,0.,p.y)*fb(vec2(p.x*3.+t*.12,p.y*8.))*.45;fc=vec3(.72,.68,.6);}
 else if(k==2){ec=vec3(.72,1.,.25);q.x+=(sin(p.y*7.+t*1.3)*.011+sin(p.y*17.-t*2.1)*.004)*(.3+p.y);q.y+=sin(p.x*9.+t*1.1)*.005*p.y;c=tx(q);float m=smoothstep(.16,.42,min(c.r,c.g)-c.b)*smoothstep(.45,.7,c.g),b=.5+.5*sin(t*2.2+floor(q.y*4.)*1.9);ad+=ec*m*(.2+.95*b);
  for(float i=0.;i<4.;i++){vec2 g=i<1.?vec2(.43,.74):i<2.?vec2(.68,.80):i<3.?vec2(.66,.42):vec2(.29,.38);ad+=ec*exp(-dot((p-g)*A,(p-g)*A)*140.)*(.13+.16*(.5+.5*sin(t*2.2+floor(g.y*4.)*1.9)));}ad+=pt(p,vec3(.75,1.,.3),11.,.16,.009,1.,.05)*.8;fog=smoothstep(.2,0.,p.y)*fb(vec2(p.x*3.-t*.12,p.y*6.+t*.05))*.42;fc=vec3(.55,.75,.3);}
 else if(k==4){ec=vec3(.6,.72,1.);float a=smoothstep(.2,.27,p.x)*smoothstep(.83,.76,p.x);q+=a*(vec2(ns(p*9.+floor(t*11.)),ns(p*9.+50.+floor(t*11.)))-.5)*.035;c=tx(q);float m=smoothstep(.02,.3,c.b-c.r*.75),fl=.45+.75*h1(floor(t*14.)+floor(p.y*5.));c.rgb*=mix(1.,fl,m*a);
  for(float i=0.;i<4.;i++){float n=floor(t*(7.+i*2.))+i*13.,y0=mix(.18,.8,h1(n)),y1=mix(.24,.78,h1(n+2.)),x=clamp((p.x-.2)/.61,0.,1.),y=mix(y0,y1,x)+((ns(vec2(p.x*9.,n))-.5)*.2+(ns(vec2(p.x*31.,n+4.))-.5)*.06)*sin(x*3.1416),d=abs(p.y-y);float e=step(.2,p.x)*step(p.x,.81)*step(.35,h1(n+9.));ad+=(vec3(.95,.98,1.)*smoothstep(.007,0.,d)+vec3(.42,.5,1.)*exp(-d*42.)*.6)*e;}
  ad+=vec3(.3,.35,1.)*exp(-pow(length((p-vec2(.51,.5))*vec2(1.,.9))*2.,2.))*(.12+.2*step(.9,h1(floor(t*9.))));ad+=pt(p,vec3(.7,.82,1.),9.,.7,.007,0.,.02);}
 else{ec=vec3(.85,.97,.95);vec2 w=vec2(fb(p*3.+vec2(t*.16,-t*.12)),fb(p*3.+vec2(9.-t*.13,t*.1)))-.5;q+=w*vec2(.19,.11);c=tx(q);c*=.72+.5*fb(p*vec2(3.,4.)+vec2(-t*.2,t*.13));float s=smoothstep(.62,.18,length((p-vec2(.48,.46))*vec2(1.,.82)));fog=s*smoothstep(.3,.85,fb(p*vec2(2.6,3.4)+w*1.3+vec2(t*.13,-t*.09)))*.75+smoothstep(.2,0.,p.y)*fb(vec2(p.x*3.-t*.2,p.y*6.))*.7;fc=vec3(.82,.93,.92);ad+=vec3(.5,.9,.85)*pt(p,vec3(1),5.,.09,.012,1.,.06)*.6;}
 // раны стены: у твёрдых — трещины и выбитые куски, у стихий — прорехи
 if(k<3){vec2 r=vor(p*vec2(4.,7.)+(fb(p*9.)-.5)*.5);float z=smoothstep(.1,.42,D)*step(fb(p*2.6+sd)*1.15,D*1.15),e=smoothstep(.075,.015,r.x)*z;c.rgb*=1.-e*.86;ad+=(k==0?ec*.35:k==1?vec3(.8,1.,1.)*.9:vec3(.3,.42,.05))*e*c.a*smoothstep(.0,.04,r.x);float x=step(r.y,(D-.45)*1.25*smoothstep(.25,1.,p.y));c*=1.-x;}
 else c*=1.-D*.85*smoothstep(.42,.66,fb(p*vec2(4.,4.5)+vec2(sd,-t*.35)));
 c.rgb*=1.-smoothstep(.12,.0,p.y)*.12;
 if(bi<1.){float e=bi*1.35-.12+(fb(vec2(p.x*7.,t*2.))-.5)*.24,m=smoothstep(e,e-.05,p.y);ad+=ec*c.a*smoothstep(.13,0.,abs(p.y-e+.03))*1.6;c*=m;ad*=mix(m,1.,.35);fog*=bi;}
 if(de>0.){float n=fb(p*vec2(6.,8.)+sd),e=de*1.25-.12,m=smoothstep(e,e+.05,n);ad=ad*(1.-de)+ec*c.a*smoothstep(.12,0.,abs(n-e-.03))*1.5;c*=m;fog=fog*(1.-de)+sin(de*3.14)*smoothstep(.5,0.,length((p-vec2(.5,.15))*vec2(.8,1.4)))*fb(p*5.-vec2(0,t))*.9;}
 c.rgb+=c.a*ht*vec3(.75)+ec*c.a*ht*.35;ad+=ec*ht*exp(-pow((length((p-vec2(.5,.5))*A)-(1.-ht)*.55)*16.,2.))*.8;
 if(wr>0.){float w=.5+.5*sin(t*6.);c.rgb=mix(c.rgb,vec3(1.,.25,.15)*c.a,.28+.22*w);}
 if(am>0.){float a=0.;for(float i=0.;i<10.;i++){vec2 d=vec2(cos(i*.628),sin(i*.628))*.017/A;a=max(a,tx(p+d).a);}ad+=vec3(1.,.8,.3)*a*(1.-c.a)*(.75+.25*sin(t*5.))*am;}
 vec2 ed=smoothstep(vec2(0.),vec2(.07,.045),v)*smoothstep(vec2(0.),vec2(.07,.045),1.-v);float E=ed.x*mix(ed.y,1.,step(v.y,.5));
 fog=clamp(fog,0.,1.);vec4 r=c*(1.-fog*.75)+vec4(fc,1.)*fog*.75;r.rgb+=ad;r.a=clamp(max(r.a,max(ad.r,max(ad.g,ad.b))*.92),0.,1.);r.rgb=min(r.rgb,vec3(r.a));o=r*E*al;}`;
function wfInit(){if(WF.gl||WF.bad)return!!WF.gl;try{const cv=WF.cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:true});if(!gl)throw new Error('нет WebGL2');
  const mk=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x},P=gl.createProgram();gl.attachShader(P,mk(gl.VERTEX_SHADER,'#version 300 es\nout vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));const f=mk(gl.FRAGMENT_SHADER,WF_FS);gl.attachShader(P,f);gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error(gl.getShaderInfoLog(f)||gl.getProgramInfoLog(P));
  gl.useProgram(P);gl.bindVertexArray(gl.createVertexArray());WF.u={};for(const n of ['T','t','hp','bi','de','ht','al','am','wr','sd','k'])WF.u[n]=gl.getUniformLocation(P,n);WF.gl=gl;WF.tx={};
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();WF.gl=null;WF.tx={};if((WF.lost=(WF.lost||0)+1)>2)WF.bad=true})}catch(e){console.warn('стены:',e.message);WF.bad=true;WF.gl=null}return!!WF.gl}
function wfTex(k){const x=WF.tx[k];if(x)return x.t||null;const o=WF.tx[k]={},im=new Image();im.onload=()=>{const gl=WF.gl;if(!gl||WF.tx[k]!==o)return;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);for(const [a,b]of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);o.t=t};im.src='art/walls/'+k+'.webp';return null}
// нарисовать стену x на холст cv
function wfDraw(cv,x,now){const gl=WF.gl,T=wfTex(x.k),W=cv.width,H=cv.height;if(!T||!W)return false;if(WF.cv.width<W||WF.cv.height<H){WF.cv.width=Math.max(WF.cv.width,W);WF.cv.height=Math.max(WF.cv.height,H)}
 const u=WF.u;gl.viewport(0,0,W,H);gl.bindTexture(gl.TEXTURE_2D,T);gl.uniform1i(u.k,WF.K.indexOf(x.k));gl.uniform1f(u.t,(now/1000)%600+x.sd);for(const n of ['hp','bi','de','ht','al','am','wr','sd'])gl.uniform1f(u[n],x[n]||0);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,3);
 const c=cv.getContext('2d');c.clearRect(0,0,W,H);c.drawImage(WF.cv,0,WF.cv.height-H,W,H,0,0,W,H);return true}
const wfOk=()=>sfOk()&&!WF.bad;
function wfKick(){if(!WF.raf)WF.raf=requestAnimationFrame(wfFrame)}
function wfFrame(now){WF.raf=0;const L=[...document.querySelectorAll('#sheet .bwl')],bf=b2bf();if(!L.length&&!WF.gh.length&&!Object.keys(WF.st).length||!bf){WF.st={};WF.gh=[];return}
 WF.raf=requestAnimationFrame(wfFrame);// телефон не успевает — рисуем стены мельче
 {const d=now-(WF.pf||now);WF.pf=now;if(d>0&&d<250){WF.ft.push(d);if(WF.ft.length>=30){const m=WF.ft.sort((a,b)=>a-b)[15];WF.ft=[];if(m>36&&WF.q>.4)WF.q*=.75}}}if(now-WF.last<30||document.hidden)return;WF.last=now;const live=wfOk()&&wfInit(),dpr=Math.min(devicePixelRatio||1,2)*(UI.tv?.7:1)*WF.q,seen={},key=UI.b2&&UI.b2.B&&(UI.b2.B.id||UI.b2.key)||'';
 if(WF.key!==key){WF.key=key;WF.st={};WF.gh=[]}
 for(const e of L){const w=e.id,k=e.dataset.k,pv=e.classList.contains('new'),h=+e.dataset.h||0;seen[w]=1;let x=WF.st[w];if(!x||x.k!==k){if(x&&!x.pv&&!pv)wfGhost(x,now,bf);x=WF.st[w]={k,h,s:h,sd:Math.random()*40,t0:now,pv}}
  if(x.pv&&!pv){x.pv=false;x.t0=now}x.pv=pv;if(h<x.h-.004)x.hit=now;x.h=h;x.s+=(h-x.s)*.14;if(!live)continue;
  let cv=e.querySelector('canvas');if(!cv){const b=e.querySelector('.bwb');cv=x.cv||document.createElement('canvas');cv.className='bwcv';b.appendChild(cv)}x.cv=cv;const Q=Math.round(cv.offsetWidth*dpr),R=Math.round(cv.offsetHeight*dpr);if(!Q)continue;if(cv.width!==Q||cv.height!==R){cv.width=Q;cv.height=R}
  x.r=wdR(cv);x.hp=x.s;x.bi=pv?1:Math.min(1,(now-x.t0)/850);x.ht=x.hit?Math.max(0,1-(now-x.hit)/420):0;x.al=pv?.55:1;x.am=e.classList.contains('aim')?1:e.classList.contains('tgt')?.45:0;x.wr=e.classList.contains('gone')?1:0;if(x.wr)x.hp=Math.min(x.hp,.2);
  try{if(wfDraw(cv,x,now))e.classList.add('live')}catch(q){console.warn('стены:',q.message);WF.bad=true}}
 for(const w in WF.st)if(!seen[w]){const x=WF.st[w];delete WF.st[w];if(!x.pv&&live&&x.r)wfGhost(x,now,bf)}
 // рухнувшая стена ещё мгновение рассыпается на своём месте
 WF.gh=WF.gh.filter(g=>{const de=(now-g.d0)/900;if(de>=1||!live){g.cv.remove();return false}if(g.cv.parentNode!==bf)bf.appendChild(g.cv);g.de=de;g.bi=1;g.ht=Math.max(0,.45-de*3);g.am=g.wr=0;g.al=1;try{wfDraw(g.cv,g,now)}catch(q){return false}return true})}
function wfGhost(x,now,bf){if(!x.r||!wfOk())return;const b=wdR(bf),cv=document.createElement('canvas');cv.className='bwgh';cv.width=x.cv.width;cv.height=x.cv.height;Object.assign(cv.style,{left:x.r.left-b.left+'px',top:x.r.top-b.top+'px',width:x.r.width+'px',height:x.r.height+'px'});WF.gh.push({...x,cv,d0:now,hp:Math.max(.25,x.s)})}
// первая загрузка картинок и шейдера — пока игрок думает над ходом
{const base=b2wlHTML;b2wlHTML=function(...a){const h=base(...a);if(h||WF.gh.length)wfKick();return h}}
