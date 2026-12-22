// Туманный Компас — аккаунт игрока: вход, регистрация и синхронизация героев с сервером.
// Без входа герои живут только в этом браузере. После входа — в базе, на любом устройстве.
const AUTH_K='tk.auth';let AUTH=LS.get(AUTH_K,null);
const acctOn=()=>!!(AUTH&&AUTH.token);
const sentJ={};let pushT=null;
const heroPayload=h=>{const c={...h};delete c.pt;delete c.upd;return c};
function acctPush(){if(!acctOn()||!NET_OK)return;clearTimeout(pushT);pushT=setTimeout(async()=>{const list=[];
 for(const h of roster){const c=heroPayload(h),j=JSON.stringify(c);if(sentJ[h.id]!==j){h.upd=Date.now();sentJ[h.id]=j;list.push({...c,upd:h.upd})}}
 if(!list.length)return;LS.set(KR,roster);
 try{const r=await fetch('/api/heroes',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+AUTH.token},body:JSON.stringify({heroes:list})});
  if(r.status===401)acctLost();else if(!r.ok)throw 0}
 catch(e){list.forEach(h=>delete sentJ[h.id])}},700)}
async function acctSync(){if(!acctOn()||!NET_OK)return;
 try{const r=await fetch('/api/me',{headers:{Authorization:'Bearer '+AUTH.token}});if(r.status===401){acctLost();return}if(!r.ok)return;const j=await r.json();AUTH.gift=j.gift?1:0;AUTH.gifts=(Array.isArray(j.gifts)?j.gifts:[]).map(g=>int(g&&g.gold,0,5000,0)).filter(Boolean);LS.set(AUTH_K,AUTH);
  if(typeof profFromServer==='function')profFromServer(j.profile);const srv=(Array.isArray(j.heroes)?j.heroes:[]).map(cleanHero).filter(Boolean);
  const local=srv.length?roster.filter(h=>!h.sample):roster;const by=new Map(local.map(h=>[h.id,h]));
  for(const s of srv){const l=by.get(s.id);if(!l||(+s.upd||0)>(+l.upd||0))by.set(s.id,{...s,pt:l&&l.pt});sentJ[s.id]=JSON.stringify(heroPayload(by.get(s.id)))}
  roster=[...by.values()];roster.forEach(normHero);if(!roster.length)return;
  UI.sel=UI.sel.filter(id=>roster.some(h=>h.id===id));if(!UI.sel.length)UI.sel=roster.slice(0,2).map(h=>h.id);
  saveR();if(UI.scr==='home')render()}catch(e){}}
function acctLost(){AUTH=null;LS.del(AUTH_K);toast('Сессия закончилась — войдите снова');if(UI.scr==='home')render()}
async function acctAuth(kind){const lg=(document.getElementById('alogin')||{}).value||'',pw=(document.getElementById('apass')||{}).value||'';UI.aerr='';
 try{const r=await fetch('/api/auth/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({login:lg.trim(),password:pw})});const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||'Сервер не ответил');AUTH={token:j.token,login:j.login};LS.set(AUTH_K,AUTH);
  for(const k in sentJ)delete sentJ[k];
  // герои, созданные на этом устройстве до входа, переходят в аккаунт
  const pend=(LS.get('tk.pending',[])||[]).map(h=>cleanHero(h)).filter(Boolean);if(pend.length){roster=[...roster.filter(h=>!pend.some(p=>p.id===h.id)),...pend];roster.forEach(normHero)}
  await acctSync();LS.del('tk.pending');
  // прогресс последней экспедиции, сыгранной без аккаунта
  const pf=UI.pendFin||LS.get('tk.pendfin',null);let kept=false;if(pf&&pf.F){applyFin(pf.F,pf.seed,pf.mod);UI.pendFin=null;LS.del('tk.pendfin');kept=true;if(UI.end)UI.end.guest=0}
  saveR();toast(kept?'Готово: прогресс экспедиции сохранён в аккаунте':kind==='register'?'Аккаунт создан. Герои сохраняются в нём':'Вы вошли как '+j.login)}
 catch(e){UI.aerr=String(e.message||e)}render()}
async function acctLogout(){const t=AUTH&&AUTH.token;AUTH=null;LS.del(AUTH_K);if(t)fetch('/api/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+t}}).catch(()=>{});
 // герои аккаунта не остаются на устройстве: дальше только базовые
 for(const k in sentJ)delete sentJ[k];roster=baseHeroes();UI.sel=roster.map(h=>h.id);saveR();toast('Вы вышли. Ваши герои ждут в аккаунте');render()}
function accountHTML(){if(!NET_OK)return'';
 if(acctOn())return`<section class="acct on"><div><b>Аккаунт: ${esc(AUTH.login)}</b><div class="small mut">Герои сохраняются на сервере — войдите с другого телефона, и они будут там же.</div></div><button class="btn ghost" data-a="alogout">Выйти</button></section>`;
 const pend=(LS.get('tk.pending',[])||[]).length;
 return`<section class="acct"><h2>Аккаунт</h2><p class="small mut">Без аккаунта доступны только базовые герои, и их прогресс не сохраняется. Создайте аккаунт, чтобы создавать своих героев, копить опыт и вещи и играть с любого устройства.</p>${pend?`<p class="small"><b>На этом устройстве есть ваши герои (${pend}).</b> Войдите или создайте аккаунт — и они перейдут в него.</p>`:''}
  <div class="aform"><input id="alogin" type="text" autocomplete="username" maxlength="24" placeholder="Логин" aria-label="Логин"><input id="apass" type="password" autocomplete="current-password" maxlength="100" placeholder="Пароль, от 6 символов" aria-label="Пароль"></div>
  ${UI.aerr?`<p class="small aerr" role="alert">${esc(UI.aerr)}</p>`:''}<div class="ctl2"><button class="btn pri" data-a="alog">Войти</button><button class="btn" data-a="areg">Создать аккаунт</button></div></section>`}
Object.assign(A,{alog(){acctAuth('login')},areg(){acctAuth('register')},alogout(){acctLogout()}});
['alog','areg','alogout'].forEach(k=>NORENDER.add(k));
{const _del=A.del;A.del=function(d,t){const id=UI.sheet&&UI.sheet.id,confirmStep=UI.sheet&&UI.sheet.d;_del.call(A,d,t);
 if(confirmStep&&id&&acctOn()&&!roster.some(h=>h.id===id))fetch('/api/heroes/'+encodeURIComponent(id),{method:'DELETE',headers:{Authorization:'Bearer '+AUTH.token}}).catch(()=>{})}}
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&(ev.target.id==='apass'||ev.target.id==='alogin'))A.alog()});
if(acctOn())acctSync();
if(UI.scr==='home')render();

{const _cr=A.create;A.create=function(d,t){if(!acctOn()){toast('Создавать своих героев можно после входа в аккаунт');UI.scrollAcct=1;return}return _cr.call(A,d,t)}}

// открытая игра проверяет, не вышло ли обновление; если вышло — перезагружается (прогресс уже сохранён)
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||!NET_OK||!window.BUILD)return;
 fetch('/api/story/status',{cache:'no-store'}).then(r=>r.json()).then(j=>{if(j&&j.build&&j.build!==window.BUILD&&!(G&&G.fight))location.reload()}).catch(()=>{})});
