// Туманный Компас — эффекты сильных карт. Шейдеры — в superfx-gl.js.
// Один слой WebGL2 поверх поля боя: эффект рисуется с запасом яркости, получает свечение и ложится на картинку.
// Сила эффекта (sfTier): 0 — обычная карта, как раньше; 1 — заклинание, карта ценой от 3 или усиленная ♦; 2 — супер: артефакт, комплект,
// посвящение или цена от 4: карта выходит крупным планом, поле темнеет, удар приходится на вспышку.
// Разрешение подстраивается под телефон само. Нет WebGL2, выключено или «меньше движения» — остаются прежние простые вспышки.
const SF={on:LS.get('tk.sfx2',true)!==false,bad:false,gl:null,cv:null,pr:{},q:[],raf:0,sc:0,ft:[],D:0,now:()=>performance.now()};
const sfOk=()=>SF.on&&!SF.bad&&!b2red();

/* ---------- что показать ---------- */
const SF_COL={fire:[[1.35,.55,.16],[.95,.12,.03]],blast:[[1.4,.72,.28],[1,.2,.05]],frost:[[.5,.9,1.3],[.12,.35,.85]],bolt:[[.55,.75,1.5],[.4,.3,1.2]],toxic:[[.55,1.15,.22],[.06,.38,.10]],mist:[[.55,1.05,.86],[.10,.32,.32]],wraith:[[.86,.52,1.4],[.24,.07,.5]],spirit:[[.35,1.1,1.2],[.08,.4,.75]],slash:[[1.12,.95,.72],[.85,.36,.12]],dome:[[.3,1.05,1.0],[.1,.5,.9]],light:[[1.1,1.15,.55],[.4,.95,.45]],aura:[[1.35,.78,.24],[1.1,.22,.08]],mind:[[.6,.8,1.4],[.45,.25,1.1]],flash:[[1.3,1.15,.75],[.8,.55,1.1]]};
const SF_PROG={wraith:'mist',mind:'aura'},SF_FXK={fire:'fire',blast:'blast',frost:'frost',storm:'bolt',mist:'mist',wraith:'wraith',spirit:'spirit',sweep:'slash',roar:'aura'},SF_ELK={fire:'fire',cold:'frost',bolt:'bolt',poison:'toxic',mist:'mist',steel:'slash'};
function sfTier(id,bst){if(!sfOk())return 0;const c=b2card(id),C=CARDS[id];if(!c||!C)return 0;const b=C.base||id,it=IT[C.it]||(CARDS[b]&&IT[CARDS[b].it]),art=it&&(it.r||it.lord),tl=Object.values(TITLES).some(t=>t.card===b||(t.sp||[]).includes(b));
 return C.leg||c.c>=4||(c.c>=2&&(art||tl||/^s_/.test(b)))||/^s_/.test(b)?2:C.fx||c.c>=3||bst?1:0}
// из чего состоит эффект карты: главный удар и до одного дополнения. at: tg — цель, me — кому помогаем
function sfPlan(id,o){const C=CARDS[id],L=[],hit=o.dmg||o.wound,foe=hit||o.weak||o.vuln||o.stun||o.mir||o.dbl||o.bmb||o.ice||o.drn||o.det||o.swp||o.pick||o.spr||o.dm,own=o.sh||o.rf?'dome':o.heal||o.regen||o.cl||o.rwd?'light':o.pow||o.pet||o.pb||o.rz||o.chp?'aura':o.en||o.draw?'mind':'';
 if(foe){let k=SF_FXK[C.fx]&&(C.fx!=='mist'||!o.sh)&&C.fx!=='roar'?SF_FXK[C.fx]:o.stun&&!(o.dmg>8)?'flash':hit?(o.dmg?SF_ELK[o.el]||'slash':o.el==='steel'?'slash':SF_ELK[o.el]):'wraith';L.push({k,at:'tg'});if(o.stun&&k!=='flash')L.push({k:'flash',at:'tg',d:.28,s:.6});else if(own&&(o.sh||o.heal||o.regen||o.pow))L.push({k:own,at:'me',d:.22,s:.75})}
 else{L.push({k:own||'mind',at:'me'});if(o.sh&&(o.heal||o.regen))L.push({k:'light',at:'me',d:.35,s:.7});else if(own!=='aura'&&o.pow)L.push({k:'aura',at:'me',d:.3,s:.7})}return L}

/* ---------- движок ---------- */
const SF_DUR={fire:1.75,blast:1.7,frost:1.65,bolt:1.35,toxic:1.75,mist:1.85,spirit:1.5,slash:1.1,dome:1.6,light:1.75,aura:1.75,flash:1.6,cast:1.2};
// частицы: n сколько, O откуда (tg, foot — у ног), X разброс места, V скорость, I направление и веер, L жизнь, Z размер, B тяжесть, H торможение, U болтанка, K вытянутость, D за сколько вылетят, F мерцание, t сдвиг
const SF_PAR={
 fire:[{n:130,O:'foot',X:[.34,.05],V:[.25,1.05],I:[1.57,.9],L:[.5,1.5],Z:[.003,.0085],B:-.12,H:1.3,U:.05,K:[2.4,2.5],D:.75,F:1},{n:50,O:'tg',X:[.1,.1],V:[.4,1.3],I:[1.57,4.4],L:[.3,.8],Z:[.003,.007],B:1.1,H:1.5,U:.02,K:[4,4],D:.05,F:1}],
 blast:[{n:150,O:'tg',X:[.06,.06],V:[.4,2.1],I:[1.3,5.4],L:[.45,1.25],Z:[.003,.010],B:1.7,H:1.7,U:.01,K:[4.5,5],D:.03,F:1},{n:70,O:'tg',X:[.3,.12],V:[.1,.5],I:[1.57,1.4],L:[.8,1.6],Z:[.002,.006],B:-.1,H:1,U:.07,K:[1,1],D:.5,F:1}],
 frost:[{n:90,O:'foot',X:[.36,.1],V:[.2,1.1],I:[1.57,2.6],L:[.4,1.0],Z:[.003,.008],B:.9,H:1.8,U:.02,K:[3,3],D:.05,F:.6},{n:120,O:'tg',X:[.4,.35],V:[.3,1.2],I:[1.57,6.2],L:[.35,.8],Z:[.003,.010],B:1.5,H:1.6,U:.02,K:[3,3],D:.12,F:.8,t:1.02}],
 bolt:[{n:110,O:'tg',X:[.05,.05],V:[.5,2.2],I:[1.57,5.2],L:[.15,.6],Z:[.002,.006],B:1.9,H:2.4,U:.02,K:[6,7],D:.32,F:1}],
 toxic:[{n:80,O:'tg',X:[.08,.08],V:[.3,1.3],I:[1.57,3.4],L:[.35,.9],Z:[.003,.008],B:2.1,H:1,U:.01,K:[3,3],D:.05,F:0},{n:45,O:'foot',X:[.42,.08],V:[.1,.45],I:[1.57,.6],L:[.7,1.4],Z:[.003,.007],B:-.05,H:.8,U:.05,K:[0,0],D:.8,F:.3}],
 mist:[{n:100,O:'tg',X:[.62,.5],V:[.05,.3],I:[1.57,6],L:[.6,1.5],Z:[.002,.006],B:-.18,H:1,U:.12,K:[1,1],D:.9,F:.8,t:-.25}],
 spirit:[{n:90,O:'tg',X:[.1,.1],V:[.3,1.5],I:[2.2,5],L:[.35,1.1],Z:[.002,.007],B:-.25,H:2.2,U:.08,K:[3,3],D:.1,F:.7}],
 slash:[{n:130,O:'tg',X:[.05,.05],V:[.6,2.6],I:[.5,4.4],L:[.15,.65],Z:[.002,.006],B:1.6,H:2.3,U:0,K:[7,8],D:.22,F:.6}],
 dome:[{n:60,O:'foot',X:[.5,.03],V:[.15,.6],I:[1.57,.3],L:[.5,1.2],Z:[.002,.005],B:-.05,H:.8,U:.03,K:[2,2],D:.7,F:.4}],
 light:[{n:100,O:'foot',X:[.42,.14],V:[.12,.55],I:[1.57,.4],L:[.8,1.6],Z:[.003,.008],B:-.06,H:.7,U:.06,K:[0,0],D:.9,F:.6}],
 aura:[{n:110,O:'foot',X:[.4,.05],V:[.35,1.3],I:[1.57,.22],L:[.4,1.1],Z:[.002,.007],B:-.2,H:.6,U:.03,K:[4,4],D:1,F:.5}],
 flash:[{n:80,O:'tg',X:[.04,.04],V:[.5,1.9],I:[1.57,6.2],L:[.25,.8],Z:[.002,.006],B:0,H:2.4,U:0,K:[5,6],D:.03,F:.5}],
 cast:[{n:120,O:'tg',X:[0,0],V:[0,0],I:[1.57,6.28],L:[.35,.75],Z:[.003,.008],B:0,H:1,U:0,K:[1.6,3],D:.55,F:.4,m:1}]};
function sfSh(gl,vs,fs){const p=gl.createProgram();for(const [t,s]of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return{p,u:null}}
const sfMk=k=>{const gl=SF.gl;return SF.pr[k]||(SF.pr[k]=k==='_pt'?sfSh(gl,SFX_PV,SFX_PF):k==='_dn'?sfSh(gl,SFX_VS,SFX_DN):k==='_up'?sfSh(gl,SFX_VS,SFX_UP):k==='_co'?sfSh(gl,SFX_VS,SFX_CO):sfSh(gl,SFX_VS,SFX_H+SFX_FS[k]))};
// собран ли шейдер: сборка идёт в стороне, кадр её не ждёт
const sfReady=k=>{const P=sfMk(k);return!!P.u||!SF.par||SF.gl.getProgramParameter(P.p,SF.par.COMPLETION_STATUS_KHR)};
function sfUse(k){const gl=SF.gl,P=sfMk(k);
 if(!P.u){if(!gl.getProgramParameter(P.p,gl.LINK_STATUS))throw new Error('шейдер '+k+': '+gl.getProgramInfoLog(P.p)+gl.getAttachedShaders(P.p).map(s=>gl.getShaderInfoLog(s)).join(' '));P.u={};for(let i=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){const n=gl.getActiveUniform(P.p,i).name.replace('[0]','');P.u[n]=gl.getUniformLocation(P.p,n)}}gl.useProgram(P.p);return P.u}
function sfInit(){if(SF.gl||SF.bad)return!!SF.gl;try{const cv=SF.cv=document.createElement('canvas');cv.className='sfcv';cv.setAttribute('aria-hidden','true');const gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl)throw new Error('нет WebGL2');SF.gl=gl;
  SF.hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');SF.par=gl.getExtension('KHR_parallel_shader_compile');gl.bindVertexArray(gl.createVertexArray());gl.disable(gl.DEPTH_TEST);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();SF.gl=null;SF.pr={};SF.T=null;SF.q=[];if((SF.lost=(SF.lost||0)+1)>2)SF.bad=true;cv.remove()});
  if(!SF.sc)SF.sc=Math.min(1,LS.get('tk.sfsc',UI.tv?.6:1)||1)}catch(e){console.warn('эффекты карт:',e.message);SF.bad=true;SF.gl=null}return!!SF.gl}
// собрать шейдеры заранее, пока игрок думает: по одному, чтобы не дёргалось
function sfWarm(ks){if(!sfOk()||!sfInit())return;const L=[...new Set(['cast',...ks.map(k=>SF_PROG[k]||k)])].filter(k=>!SF.pr[k]);['_pt','_dn','_up','_co'].reverse().forEach(k=>{if(!SF.pr[k])L.unshift(k)});clearInterval(SF.wt);if(SF.par)L.forEach(sfMk);
 SF.wt=setInterval(()=>{const k=L.shift();if(!k||!SF.gl){clearInterval(SF.wt);sfBench();return}if(SF.q.length||!sfReady(k)){L.push(k);return}try{const gl=SF.gl;sfUse(k);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,1,1);if(k!=='_pt')gl.drawArrays(gl.TRIANGLES,0,3)}catch(e){console.warn(e.message);SF.bad=true;clearInterval(SF.wt)}},UI.tv?350:170)}
// один раз меряем видеокарту на самом тяжёлом из готовых эффектов и сразу берём подходящее разрешение
function sfBench(){const bf=b2bf(),gl=SF.gl;if(LS.get('tk.sfsc',0)||!gl||!bf||SF.q.length)return;const k=['frost','spirit','bolt','fire','slash'].find(k=>SF.pr[k]&&SF.pr[k].u);if(!k||!SF.pr._pt||!SF.pr._pt.u)return;
 try{sfSize(bf);const px=new Uint8Array(4),now=SF.now();SF.q=[{k,g:[.7,.45],from:[.25,.6],s:1,seed:1,at:now-250,pre:480}];sfDraw(now);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();for(let i=0;i<3;i++)sfDraw(now+i);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const ms=(performance.now()-t)/3;SF.ms=ms;SF.q=[];SF.D=0;SF.sc=Math.max(.45,Math.min(1,Math.sqrt(8.5/ms)));LS.set('tk.sfsc',+SF.sc.toFixed(2))}catch(e){SF.q=[]}}
function sfWarmB(B){try{const s=new Set();for(const H of B.hs)for(const id of [...H.hand,...H.draw])if(CARDS[id]&&sfTier(id))sfPlan(id,b2card(id)).forEach(x=>s.add(x.k));s.add('slash');if(B.hs.some(H=>B2EL[H.wel]&&H.wel!=='steel'))B.hs.forEach(H=>s.add(SF_ELK[H.wel]||'slash'));sfWarm([...s])}catch(e){}}
function sfTex(w,h){const gl=SF.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(SF.hdr)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const [a,b]of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE&&SF.hdr){SF.hdr=false;gl.deleteTexture(t);gl.deleteFramebuffer(f);return sfTex(w,h)}return{t,f,w,h}}
function sfSize(bf){const w0=bf.clientWidth,h0=bf.clientHeight,mx=UI.tv?8e5:5.4e5,d=Math.min(devicePixelRatio||1,2),k=Math.min(1,Math.sqrt(mx/(w0*h0*d*d)))*SF.sc*d,w=Math.max(64,Math.round(w0*k)),h=Math.max(64,Math.round(h0*k));if(SF.T&&SF.T[0].w===w&&SF.T[0].h===h)return;
 const gl=SF.gl;(SF.T||[]).forEach(x=>{gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)});SF.cv.width=w;SF.cv.height=h;SF.T=[sfTex(w,h)];for(let i=1;i<6;i++)SF.T.push(sfTex(Math.max(2,w>>i),Math.max(2,h>>i)))}
// добавить эффект: t0 — через сколько мс удар
function sfAdd(x){const pre=x.k==='cast'?0:480;SF.q.push({s:1,seed:Math.random()*9,...x,at:SF.now()+(x.t0||0),pre});if(!SF.raf)SF.raf=requestAnimationFrame(sfFrame)}
function sfFrame(){SF.raf=0;const now=SF.now(),bf=b2bf(),gl=SF.gl;SF.q=SF.q.filter(x=>(now-x.at)/1000<(x.dur||SF_DUR[SF_PROG[x.k]||x.k]||1.6));
 if(!SF.q.length||!bf||!gl){SF.q=[];SF.D=0;SF.lt=0;if(SF.cv)SF.cv.remove();return}
 if(SF.cv.parentNode!==bf)bf.appendChild(SF.cv);
 // скорость: если кадры не успевают, уменьшаем разрешение
 if(SF.lt){const d=now-SF.lt;if(d<250){SF.ft.push(d);if(SF.ft.length>=14){const m=SF.ft.slice().sort((a,b)=>a-b)[7];SF.ft=[];if(m>40&&SF.sc>.42){SF.sc=Math.max(.42,SF.sc*.8);LS.set('tk.sfsc',+SF.sc.toFixed(2))}}}}SF.lt=now;
 try{sfSize(bf);sfDraw(now)}catch(e){console.warn('эффекты карт:',e.message);SF.bad=true;SF.q=[];SF.cv.remove();return}SF.raf=requestAnimationFrame(sfFrame)}
function sfDraw(now){const gl=SF.gl,T=SF.T,w=T[0].w,h=T[0].h,asp=w/h;gl.bindFramebuffer(gl.FRAMEBUFFER,T[0].f);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);let dim=0;
 const pt=q=>[q[0]*asp,1-q[1]];
 for(const x of SF.q){const t=(now-x.at)/1000;if(t<-x.pre/1000)continue;const k=SF_PROG[x.k]||x.k;if(!sfReady(k))continue;const u=sfUse(k),C=SF_COL[x.c||x.k]||SF_COL.slash,g=pt(x.g),s=pt(x.from||x.g),Q=(x.tg||[x.g]).slice(0,4).map(pt);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform2f(u.R,w,h);gl.uniform1f(u.T,t);gl.uniform1f(u.E,x.seed);if(u.G)gl.uniform2f(u.G,...g);if(u.S)gl.uniform2f(u.S,...s);if(u.P)gl.uniform1f(u.P,k==='cast'?x.dur:x.s);if(u.W)gl.uniform1f(u.W,x.w?1:0);if(u.C1)gl.uniform3f(u.C1,...C[0]);if(u.C2)gl.uniform3f(u.C2,...C[1]);
  if(u.Q){const a=new Float32Array(8);Q.forEach((q,i)=>a.set(q,i*2));gl.uniform2fv(u.Q,a)}if(u.N)gl.uniform1i(u.N,Q.length);gl.drawArrays(gl.TRIANGLES,0,3);
  dim=Math.max(dim,(x.dim||0)*(k==='cast'?Math.min(1,t/.22):Math.max(0,1-Math.max(0,t)/.9)*Math.min(1,(t+x.pre/1000)/.2)));
  // частицы
  const up=sfUse('_pt');gl.blendFunc(gl.ONE,gl.ONE);gl.uniform2f(up.R,w,h);gl.uniform3f(up.C1,...C[0]);gl.uniform3f(up.C2,...C[1]);(SF_PAR[k]||[]).forEach((p,pi)=>{const tt=t-(p.t||0);if(tt<0)return;Q.forEach((q,qi)=>{const sc=(k==='cast'?1:x.s)*(qi?.6:1),n=Math.round(p.n*(qi?.5:1)*(x.s<.8&&k!=='cast'?.6:1)*(SF.sc<.7?.7:1)),wd=x.w&&k==='fire'?2.2:1;
    gl.uniform1f(up.T,tt);gl.uniform1f(up.E,x.seed+pi*3.3+qi*1.7);gl.uniform2f(up.O,q[0],q[1]-(p.O==='foot'?.19*(qi?.55:1):0));gl.uniform2f(up.X,p.X[0]*sc*wd,p.X[1]*sc);gl.uniform2f(up.V,p.V[0]*sc,p.V[1]*sc);gl.uniform2f(up.I,...p.I);gl.uniform2f(up.L,...p.L);gl.uniform2f(up.Z,...p.Z);gl.uniform1f(up.B,p.B);gl.uniform1f(up.H,p.H);gl.uniform1f(up.U,p.U);gl.uniform2f(up.K,...p.K);gl.uniform1f(up.D,p.D);gl.uniform1f(up.F,p.F);gl.uniform1f(up.M,p.m?1:0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)})})}
 // свечение
 gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);const d=sfUse('_dn');gl.uniform1i(d.X,0);for(let i=1;i<6;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,T[i].f);gl.viewport(0,0,T[i].w,T[i].h);gl.bindTexture(gl.TEXTURE_2D,T[i-1].t);gl.uniform2f(d.H,.5/T[i].w,.5/T[i].h);gl.drawArrays(gl.TRIANGLES,0,3)}
 const p=sfUse('_up');gl.uniform1i(p.X,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=5;i>1;i--){gl.bindFramebuffer(gl.FRAMEBUFFER,T[i-1].f);gl.viewport(0,0,T[i-1].w,T[i-1].h);gl.bindTexture(gl.TEXTURE_2D,T[i].t);gl.uniform2f(p.H,.5/T[i].w,.5/T[i].h);gl.uniform1f(p.K,.82);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);const c=sfUse('_co');gl.uniform1i(c.X,0);gl.uniform1i(c.Y,1);gl.bindTexture(gl.TEXTURE_2D,T[0].t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,T[1].t);gl.activeTexture(gl.TEXTURE0);SF.D+=(dim-SF.D)*.25;if(SF.fix)SF.D=dim;gl.uniform1f(c.D,SF.D);gl.uniform1f(c.T,(now/1000)%10);gl.uniform1f(c.K,.30);gl.drawArrays(gl.TRIANGLES,0,3)}

/* ---------- карта на поле ---------- */
// где стоит боец: доли поля, 0…1
function sfPos(el,bf){const b=bf.getBoundingClientRect(),r=((el&&el.querySelector('.ti'))||el||bf).getBoundingClientRect(),x=v=>Math.max(.04,Math.min(.96,v));return[x((r.left+r.width/2-b.left)/b.width),x((r.top+r.height/2-b.top)/b.height)]}
const sfShake=(bf,k)=>{if(!bf)return;bf.animate([0,1,2,3,4,5,6].map(i=>{const m=(1-i/6)*k;return{translate:i===6?'0 0':((i%2?-1:1)*m*(5+Math.random()*3)).toFixed(1)+'px '+((i%3-1)*m*5).toFixed(1)+'px',scale:String(1+.018*m*(i<2?1:.3))}}),{duration:430,easing:'ease-out'})};
// супер-карта крупным планом: вылетает из руки (или от героя), поворачивается, вспыхивает и сгорает в удар
function sfShow(id,r,ms,C,who){const bf=b2bf(),b=bf.getBoundingClientRect(),c=b2card(id),W=Math.min(b.width*.44,b.height*.47,UI.tv?460:250),H=W*1.32,cx=b.left+b.width*.5,cy=b.top+b.height*.47,css=q=>'rgb('+q.map(v=>Math.min(255,Math.round(v*205))).join(',')+')',d=document.createElement('div');d.className='sfcard';d.setAttribute('aria-hidden','true');
 d.innerHTML=`<div class="sfin"><div class="sfart">${b2art(id)}</div><b>${esc(c.n)}</b>${who?`<small>${esc(who)}</small>`:''}<i class="sffoil"></i></div>`;Object.assign(d.style,{left:cx-W/2+'px',top:cy-H/2+'px',width:W+'px',height:H+'px'});d.style.setProperty('--c1',css(C[0]));d.style.setProperty('--c2',css(C[1]));document.body.appendChild(d);
 const dx=r?r.x+r.w/2-cx:0,dy=r?r.y+r.h/2-cy:0,s0=r?r.w/W:.2;
 d.animate([{transform:`translate(${dx}px,${dy}px) scale(${s0}) rotateY(-50deg) rotate(-8deg)`,opacity:r&&r.f?0:1,filter:'brightness(1)',easing:'cubic-bezier(.16,.9,.3,1)'},{offset:.44,transform:'translate(0,0) scale(1.04) rotateY(14deg) rotate(0deg)',opacity:1,filter:'brightness(1.08)',easing:'ease-in-out'},{offset:.8,transform:'translate(0,-4px) scale(1.09) rotateY(-9deg)',opacity:1,filter:'brightness(1.2)',easing:'ease-in'},{offset:.93,transform:'translate(0,-6px) scale(1.17) rotateY(0deg)',opacity:1,filter:'brightness(2.6)'},{transform:'translate(0,-6px) scale(1.42)',opacity:0,filter:'brightness(5)'}],{duration:ms,fill:'forwards'}).onfinish=()=>d.remove();setTimeout(()=>d.remove(),ms+400);return d}
// всё вместе; возвращает, через сколько мс удар
function sfThrow(id,tg,who,tier,again){const bf=b2bf(),fl=UI.fly;UI.fly=null;if(!bf||!sfInit())return null;const S=UI.b2,B=S.B,mir=S.mir,U=mir?B.es[0]:B.hs[who]||B.hs[B.cur],o={...b2card(id)};if(o.el==='steel'&&U&&U.wel)o.el=U.wel;
 const me=mir?bf.querySelector('.unit.foe'):document.getElementById('u-p'+who)||bf.querySelector('.unit.me'),src=sfPos(me,bf),P=sfPlan(id,o),foes=[...bf.querySelectorAll(mir?'.unit.me':'.unit.foe,.unit.add')].filter(u=>!u.classList.contains('dead')),mates=[...bf.querySelectorAll(mir?'.unit.foe':'.unit.me,.unit.pm')].filter(u=>!u.classList.contains('down')),main=document.getElementById('u-'+tg)||bf.querySelector(mir?'.unit.me':'.unit.foe');
 const pos=x=>{let L=x.at==='tg'?(o.aoe?[main,...foes.filter(u=>u!==main)]:[main]):o.all?[me,...mates.filter(u=>u!==me)]:[mir||!/^p\d/.test(tg)?me:main];L=L.filter(Boolean).slice(0,4).map(u=>sfPos(u,bf));return L.length?L:[[.7,.45]]};
 const c=P[0].k,C=SF_COL[c],cast=tier>1?(again?520:820):0,lead=tier>1?cast+230:fl?390:330;
 if(tier>1){sfAdd({k:'cast',c,g:[.5,.47],dur:cast/1000+.12,dim:.72});const b=bf.getBoundingClientRect();sfShow(id,fl||{x:b.left+src[0]*b.width-20,y:b.top+src[1]*b.height-26,w:40,h:52,f:1},cast+90,C,mir||B.hs.length>1?U.name:'')}
 else if(fl){const t=((main||me).querySelector('.ti')||main||me).getBoundingClientRect(),g=document.createElement('div');g.className='flycard sffly';g.innerHTML=fl.html;g.style.setProperty('--c1','rgb('+C[0].map(v=>Math.min(255,Math.round(v*205))).join(',')+')');Object.assign(g.style,{left:fl.x+'px',top:fl.y+'px',width:fl.w+'px',height:fl.h+'px'});document.body.appendChild(g);
  g.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${t.left+t.width/2-fl.x-fl.w/2}px,${t.top+t.height/2-fl.y-fl.h/2}px) scale(.28) rotate(${P[0].at==='me'?-10:14}deg)`,opacity:.1,filter:'brightness(3)'}],{duration:360,easing:'cubic-bezier(.5,0,.7,1)'}).onfinish=()=>g.remove();setTimeout(()=>g.remove(),900)}
 P.forEach((x,i)=>{const L=pos(x),wide=o.aoe&&x.at==='tg'&&L.length>1;let g=L[0];if(wide&&['fire','blast','toxic','mist','wraith'].includes(x.k))g=[L.reduce((a,q)=>a+q[0],0)/L.length*.5+L[0][0]*.5,L[0][1]];
  sfAdd({k:x.k,g,tg:['fire','blast','toxic','mist','wraith','spirit'].includes(x.k)&&x.k!=='spirit'?[g]:L,from:src,w:wide?1:0,s:(tier>1?1:.68)*(x.s||1),t0:lead+(x.d||0)*1000,dim:i?0:tier>1?.55:.24})});
 if(P[0].at==='tg'&&o.dmg&&mir)setTimeout(()=>fxOne({t:'lunge',who:'foe'}),Math.max(0,lead-190));else if(P[0].at==='tg'&&o.dmg){const u=bf.querySelector('.unit.me');if(u)setTimeout(()=>{const v=document.querySelector('#sheet .unit.me');if(v){v.classList.remove('strike');void v.offsetWidth;v.classList.add('strike')}},Math.max(0,lead-190))}
 if(P[0].at==='tg')setTimeout(()=>sfShake(b2bf(),(tier>1?1.5:.6)*(c==='mist'||c==='wraith'?.5:1)),lead);
 try{if(tier>1){sfx('buff',40,.6,.75);sfx('heavy',lead,.75,.7)}}catch(e){}return tier>1?lead:lead+90}

/* ---------- супер-карта в бою: сначала показ, потом итог ---------- */
// поле держим «как до карты», пока она не ударит. Рука и заряд меняются сразу
function sfStage(S,pre,end,x){const X=JSON.parse(JSON.stringify(end));X.es=JSON.parse(JSON.stringify(pre.es));X.ph='me';X.cur=x.i;X.hs.forEach((H,j)=>{const p=pre.hs[j];if(p)for(const k of ['hp','sh','dn','pow'])H[k]=p[k];if(p)H.st={...p.st}});S.B=X;S.busy=1;S.sel=null;S.info=null;S.hold={end,x}}
function sfRun(S){const h=S.hold;if(!h||h.on)return;h.on=1;const x=h.x,again=(S.sfn=S.sfn||{})[x.id];S.sfn[x.id]=1;let lead=null,done=0;try{lead=sfThrow(x.id,x.tg,x.i,2,again)}catch(e){console.warn('эффекты карт:',e)}if(lead==null)lead=60;else try{sfxCard(CARDS[x.id],lead,0)}catch(e){}
 const land=()=>{if(done)return;done=1;document.removeEventListener('pointerdown',skip,true);const live=b2alive(S);S.hold=null;S.busy=0;S.B=h.end;if(!live)return;render();b2cap((S.mir?`<small>${esc(h.end.es[0].name)}</small>`:h.end.hs.length>1?`<small>${esc((h.end.hs[x.i]||h.end.hs[0]).name)}</small>`:'')+esc(b2card(x.id).n),'t-atk sfname',0,1500);if(x.bst)b2cap('Усилено ♦','brk',650,1300);b2fx(x.ev||[],150,true);if((x.ev||[]).some(e=>e.t==='come'||e.t==='form'))try{sfx('roar',300,.9)}catch(e){}if(h.end.ph!=='me'&&h.end.ph!=='foe'&&x.loc)b2fin();if(x.then)x.then()};
 // нетерпеливым: касание поля сразу показывает итог
 const t0=performance.now(),skip=()=>{if(performance.now()-t0<220)return;SF.q=SF.q.map(q=>q.k==='cast'?{...q,dur:.01}:{...q,at:q.at-Math.max(0,lead-(performance.now()-t0))});document.querySelectorAll('.sfcard').forEach(e=>e.remove());land()};document.addEventListener('pointerdown',skip,true);setTimeout(land,lead)}
// чужая супер-карта (по сети, на телевизоре): придержать новое состояние до удара
{const base=b2S;b2S=function(){const p=UI.b2,B=UI.scr==='game'&&G&&G.fight&&G.fight.b2,x=B&&G.fight.b2x;if(p&&p.g&&B&&p.key===B.id&&!p.busy&&!p.fresh&&p.B!==B&&x&&x.seq!==p.seq&&x.t==='card'&&CARDS[x.id]&&p.B.ph==='me'&&p.B.es.length&&sfTier(x.id,x.bst)>1){p.seq=x.seq;sfStage(p,p.B,B,{...x})}return base()}}
{const base=b2seen;b2seen=function(){const S=UI.b2;if(S&&S.fresh&&S.B)sfWarmB(S.B);if(S&&S.hold&&!S.hold.on&&document.querySelector('#sheet .b2')){b2lag();sfRun(S);return}return base()}}
{const base=b2intro;b2intro=function(){const S=UI.b2;if(S&&S.B)sfWarmB(S.B);return base()}}

/* ---------- выключатель ---------- */
const sfOptHTML=()=>`<button class="opt" data-a="sfx2">${SF.on?'Упростить эффекты сильных карт':'Включить большие эффекты сильных карт'}<span class="ch">${SF.on?'если бой подтормаживает или бережёте батарею':'огонь, молнии и карта крупным планом'}</span></button>`;
A.sfx2=()=>{SF.on=!SF.on;LS.set('tk.sfx2',SF.on);if(SF.on){SF.sc=1;LS.del('tk.sfsc')}};
{const base=sheetHTML;sheetHTML=function(S){const s=base(S);return S&&S.kind==='sound'?s.replace('<button class="opt" data-a="close">',sfOptHTML()+'<button class="opt" data-a="close">'):s}}
// все правила загружены: бой, открытый до обновления страницы, показываем уже новым экраном
if(UI.scr==='game'&&G&&(G.fight||G.enc))render();
