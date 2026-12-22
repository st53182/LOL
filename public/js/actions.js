// Туманный Компас — Действия игрока, обработчики и запуск.
const A={
 sel(d){if(localGame())return;const rw=roster.find(x=>x.id===d.id);if(rw&&rw.watch){toast(rw.name+' стоит на часах у Врат и больше не уходит в экспедиции');return}const i=UI.sel.indexOf(d.id);if(i>=0)UI.sel.splice(i,1);else if(UI.sel.length<4)UI.sel.push(d.id);else toast('В экспедицию идут не больше 4 героев')},
 hero(d){UI.sheet={kind:'hero',id:d.id}},
 create(){const used=new Set(roster.map(h=>h.color));UI.sheet={kind:'create',dr:{name:'',ph:NAMES[Math.floor(Math.random()*NAMES.length)],arch:'seer',free:'cha',ci:Math.max(0,COLORS.findIndex(c=>!used.has(c)))}}},
 arch(d){if(d.v==='keeper'&&!keeperOk()){toast('Хранитель откроется после концовки «'+END_T.watch[0]+'»');return}UI.sheet.dr.arch=d.v},free(d){UI.sheet.dr.free=d.v},color(d){UI.sheet.dr.ci=+d.v},
 save(){const d=UI.sheet.dr,h=mkHero((d.name.trim()||d.ph).slice(0,18),d.arch,d.ci,d.free);roster.push(h);if(UI.sel.length<4)UI.sel.push(h.id);if(!UI.myHero){UI.myHero=h.id;LS.set('tk.myhero',h.id)}h.look=randomLook();normHero(h);saveR();UI.sheet={kind:'hero',id:h.id};toast(h.name+' готов к пути. Выберите облик и нарисуйте портрет')},
 pt(d){const h=roster.find(x=>x.id===UI.sheet.id);if(h&&h.pts>0){h.stats[d.s]++;h.pts--;saveR();if(NET.room&&NET.room.players.some(p=>p.pid===NET.pid&&p.hero.id===h.id))wsSend({t:'pick',hero:strip(h)})}},
 del(){if(!UI.sheet.d){UI.sheet.d=1;return}roster=roster.filter(x=>x.id!==UI.sheet.id);UI.sel=UI.sel.filter(x=>x!==UI.sheet.id);saveR();UI.sheet=null},
 start(){if(online())return;const ids=UI.sel.filter(id=>roster.some(h=>h.id===id));if(ids.length&&!G){introOpen();newGame(ids)}},
 len(d){if(LENS[d.v]){UI.len=d.v;LS.set('tk.len',d.v)}},
 mail(){UI.sheet={kind:'mail'}},base(){UI.sheet={kind:'base'}},build(d){build(d.k,d.id)},sortie(){sortieStart()},ftinfo(){UI.sheet={kind:'fog'}},notebook(){UI.sheet={kind:'notebook'}},weekly(){UI.sheet={kind:'weekly'};wkLoad()},wkgo(){weeklyStart()},ftfire(){ftFire()},dkpick(d){dkPick(d.h,d.c||null)},deck(d){UI.sheet={kind:'deck',id:d.id};const h=dkHero(d.id);if(typeof dkFit==='function'&&typeof deckEdit==='function'&&deckEdit(h))dkFit(h)},dkrm(d){dkOut(d.h,d.c)},dkout(d){dkOut(d.h,d.c)},dkin(d){dkIn(d.h,d.c)},dkup(d){dkUpgrade(d.h,d.c)},splash(){splashGo()},wform(d){UI.wf=d.v==='reg'?'reg':'log';UI.aerr=''},guest(){LS.set('tk.guest',1);UI.wf='';UI.scr='home'},htab(d){if(HTABS.includes(d.v)){UI.htab=d.v;LS.set('tk.htab',d.v)}},sel1(d){if(localGame())return;const rw=roster.find(x=>x.id===d.id);if(rw&&rw.watch){toast(rw.name+' стоит на часах у Врат');return}UI.sel=UI.sel[0]===d.id?[]:[d.id]},postcard(){postcardShare()},
 joint(d){const k=encKey();UI.jt=UI.jt&&UI.jt.k===k&&UI.jt.id===d.id?null:{k,id:d.id}},role(){roleAct()},duogo(){duoGo()},duomv(d){duoMove(d.v)},duokey(){UI.duoKey=!UI.duoKey},duoleave(){duoLeave()},rescue(d){rescueGo(d.k)},note(){noteSend()},noteok(d){noteSeen(d.id)},
 talk(d){UI.sheet={kind:'talk',k:d.k}},mind(){UI.sheet={kind:'mind'}},talksend(d){talkSend(d.k)},mic(){micToggle()},
 tal(d){talPick(d.id,d.t)},atlas(){UI.sheet={kind:'atlas'}},boon(d){UI.boon=d.v;LS.set('tk.boon',d.v)},comp0(d){UI.comp0=d.v;LS.set('tk.comp0',d.v)},
 diff(d){if(DIFFS[d.v]){UI.diff=d.v;LS.set('tk.diff',d.v)}},
 bond(d){bondAnswer(d.h,d.k)},cover(d){cover(d.h)},
 notif(){pushOn(false)},install(){if(INSTALL){INSTALL.prompt();INSTALL.userChoice.finally(()=>{INSTALL=null;render()})}},
 cont(){toLocal();UI.scr=G?'game':'home'},
 mkroom(){NET.code=null;NET.room=null;LS.del('tk.snap');UI.lv=0;goOnline({t:'create',pid:NET.pid,hero:strip(myHero())})},
 joinroom(){const code=(UI.codeDraft||'').replace(/\D/g,'');if(code.length!==4){toast('Введите код из 4 цифр');UI.focusCode=1;render();return}NET.code=code;NET.room=null;UI.lv=0;goOnline(joinMsg(code))},
 openroom(){UI.lv=0;toRoomMode();UI.scr=G&&!G.fin&&G.heroes.some(h=>h.pid===NET.pid)?'game':'room';if(!NET.ws)connect()},
 myhero(d){UI.myHero=d.id;LS.set('tk.myhero',d.id);const h=roster.find(x=>x.id===d.id);if(h&&NET.room)wsSend({t:'pick',hero:strip(h)})},
 ostart(){if(isHost()&&connected()&&!UI.gen)introOpen();newGameOnline()},
 togame(){if(G)UI.scr='game'},
 toroom(){UI.sheet=null;UI.scr='room'},
 endroom(){UI.end=null;UI.scr='room'},
 leave(){if(NET.room&&!UI.lv){UI.lv=1;return}UI.lv=0;wsSend({t:'leave'});leftRoom()},
 kick(d){wsSend({t:'kick',pid:d.pid})},
 invite(){inviteShare()},book(){UI.sheet={kind:'book',i:0}},lore(){UI.sheet={kind:'lore'}},briefok(){briefOk()},vauto(){autoToggle()},fvo(){fvToggle()},bkpg(d){if(UI.sheet&&UI.sheet.kind==='book')UI.sheet.i=+d.i},bknote(d){bookNote(d.id)},bkcard(d){bookCard(d.id)},music(){musToggle()},intro(){UI.sheet=null;introOpen()},introno(){LS.set('tk.introv',1)},sound(){UI.sheet={kind:'sound'}},
 cell(d){const i=+d.i,h=act();if(UI.peek===i&&canStep()&&reachOf(h).includes(i)){UI.peek=null;moveTo(i);return}UI.peek=i;render()},
 peekgo(){const i=UI.peek,h=act();UI.peek=null;if(i!=null&&canStep()&&reachOf(h).includes(i))moveTo(i);else render()},peekx(){UI.peek=null},
 opt(d){if(myTurn()&&G.enc)(G.enc.e.ep?epChoose:choose)(+d.k)},
 next(){if(!myTurn()||!G.enc)return;const h=act(),plot=G.enc.e&&G.enc.e.plot;G.enc=null;checkDown(h);if(['win','escape','lull','watch'].includes(G.over)){endGame(G.over);return}if(plot){commit();render();return}actDone()},
 vote(d){castVote(d.k)},
 pgseen(d){pgSeen(+d.k)},
 compdis(d){compDismiss(d.k)},speak(){speak()},chron(d){UI.sheet={kind:'chron',id:d.id}},chshare(d){chronShare(d.id||null,d.id?null:UI.end)},assist(d){assistSend(d.c)},snd(){sndToggle()},voice(){voiceToggle()},voicenew(){VO.cached=!VO.cached;LS.set('tk.vcached',VO.cached);toast(VO.cached?'Новые фразы читает телефон, уже озвученные звучат живым голосом':'Новые фразы озвучиваются один раз и сохраняются для всех');render()},nightok(){nightSeen()},agshow(d){UI.agOpen=UI.agOpen===d.id?null:d.id},
 retry(){if(myTurn()&&G.enc)epRetry()},more(){if(!myTurn()||!G.enc||G.over)return;const h=act();if(!(h.ini>0))return;h.ini--;G.enc=null;G.ph={s:'move',noX:0};checkDown(h);log(h.name+' тратит инициативу и действует снова.');commit()},
 spend(d){if(!myTurn()||!G.enc)return;const h=act(),e=G.enc.e;e.spend=Math.max(0,Math.min(2,h.ini||0,(e.spend||0)+(+d.v)));commit()},
 give(d){if(myTurn()&&UI.sheet)UI.sheet.give=+d.k},giveto(d){if(!myTurn()||!UI.sheet)return;giveItem(UI.sheet.give,d.h);UI.sheet.give=null},givex(){if(UI.sheet)UI.sheet.give=null},
 buy(d){if(UI.sheet&&UI.sheet.kind==='shop')shopBuy(UI.sheet,d.id,d.src==='stock')},sell(d){if(UI.sheet&&UI.sheet.kind==='shop')shopSell(UI.sheet,+d.k)},
 gotok(){(UI.got||[]).shift()},goteq(){const g=UI.got&&UI.got[0];if(!g||!G||!myTurn())return;const h=act();if(h.id!==g.hid)return;const k=h.inv.indexOf(g.id);if(k>=0&&equip(h,k)){log(h.name+' надевает «'+IT[g.id].n+'».');commit()}UI.got.shift()},
 skinfo(d){UI.skOpen=UI.skOpen===d.s?null:d.s},
 skup(d){const h=roster.find(x=>x.id===UI.sheet.id);if(!h||heroBusy(h)||!(h.spts>0)||!SKN[d.s]||skillOf(h,d.s)>=SK_MAX)return;h.sk[d.s]=skillOf(h,d.s)+1;h.spts--;saveR();syncPick(h)},
 rest(){if(!myTurn()||G.enc||G.fight||G.tev||phase()==='done')return;const h=act(),b=h.hp;h.hp=Math.min(hpMax(h),h.hp+2);h.ini=Math.min(iniMax(h),(h.ini||0)+1);h.sta=staMax(h);snAdd(h,1,null);
  if(h.title==='priest')G.heroes.forEach(x=>{if(x!==h&&here(x)&&dist(x.pos,h.pos)<=1)x.hp=Math.min(hpMax(x),x.hp+2)});
  log(h.name+' отдыхает'+(h.hp>b?' (+'+(h.hp-b)+' здоровья)':'')+', выносливость восстановлена, рассудок +1.');actDone()},
 titleact(){if(myTurn()&&!G.enc&&!G.fight&&!G.tev&&phase()==='act')titleAct()},
 craft(d){if(myTurn())craftItem(+d.k)},crafts(){UI.sheet={kind:'craft'}},
 retry(){if(myTurn()&&!G.enc&&!G.fight&&!G.tev&&phase()==='act'&&canExplore(G.cells[act().pos]))enter(act().pos)},
 stay(){if(myTurn()&&!G.tev&&phase()==='move'){G.ph.s='act';commit()}},
 xstep(){if(myTurn()&&!G.enc&&!G.fight&&!G.tev&&phase()==='act'&&!G.ph.noX){G.ph.s='extra';commit()}},
 xback(){if(myTurn()&&phase()==='extra'){G.ph.s='act';commit()}},
 endturn(){if(myTurn()&&!G.enc&&!G.fight&&!G.tev){log(act().name+' заканчивает ход.');endTurn()}},
 tevopt(d){if(myTurn())tevChoose(+d.k)},tevok(){if(myTurn())tevDone()},hidetev(){UI.hideTev=tevKey()},
 passgo(){const el=document.getElementById('pass');if(myTurn()&&el)passAnswer(el.value)},
 rans(){const el=document.getElementById('rans');if(myTurn()&&el)riddleAnswer(el.value)},obsgo(){if(myTurn())obsAnswer([0,1,2].map(j=>+(document.getElementById('obs'+j)||{}).value))},
 tipok(d){const t=tipsCfg();if(!t.seen.includes(d.id))t.seen.push(d.id);LS.set('tk.tips',t)},tipsoff(){const t=tipsCfg();t.off=1;LS.set('tk.tips',t);toast('Подсказки выключены. Включить — в меню')},tipsreset(){LS.set('tk.tips',{off:0,seen:[]});UI.sheet=null;toast('Подсказки снова включены')},
 play(d,t){if(!G.fight||!myFight())return;const f=G.fight,k=+d.k,id=ME(f).hand[k];if(!id)return;
  if(UI.csel&&UI.csel.k===k&&UI.csel.id===id){const s=curSel(f);UI.csel=null;flyFrom(t);playCard(k,s?s.t:defTarget(f,id),false);return}
  UI.csel={k,id,t:defTarget(f,id)};render()},
 cplay(){A.cgo(false)},cboost(){A.cgo(true)},
 cgo(b){if(!G.fight||!myFight()||!UI.csel)return;const s=curSel(G.fight);UI.csel=null;if(!s){render();return}flyFrom(document.querySelector('.card2.sel'));playCard(s.k,s.t,b)},
 ccancel(){UI.csel=null},
 uinfo(d){UI.uinfo=d.w&&UI.uinfo!==d.w?d.w:null},stopen(){UI.stOpen=!UI.stOpen;LS.set('tk.stopen',UI.stOpen?1:0)},
 ztarget(d){if(!G.fight||!myFight())return;const z=d.z==='me'?'me':/^[pa]\d$/.test(d.z)?d.z:+d.z;const s=UI.csel&&curSel(G.fight);
  if(s){if(s.tl.includes(z))UI.csel.t=z}else if(z!=='me')UI.aim=UI.aim===z?null:z},
 endround(){if(myFight())endHero()},loot(d){if(myTurn())takeLoot(+d.k)},redo(){if(myFight())redoHand()},flee(){if(myFight()||myTurn())fleeFight()},fnext(){if(myTurn())fightNext()},ftalk(){if(myFight())talkFight()},fmore(){if(myTurn())fightNext(1)},fini(){if(myFight())iniFight()},
 hidefight(){UI.hideFight=fightKey()},
 skip(){if(!online()||!connected()||NET.online.includes(act().pid))return;log(act().name+' не в сети, ход пропущен.');endTurn()},
 skipgen(){if(UI.gen){UI.gen.skipped=1;UI.gen.ctl.abort()}},journal(){UI.sheet={kind:'journal'}},
 zoom(){UI.zoom=UI.zoom==='all'?'near':'all'},cam(){camera(true)},
 hideenc(){UI.hideEnc=encKey()},showenc(){UI.hideEnc=null;UI.hideFight=null;UI.hideTev=null},
 bag(){UI.sheet={kind:'bag'}},
 mybag(){const me=G&&G.heroes.find(x=>x.pid===NET.pid);if(me)UI.sheet={kind:'bag',hid:me.id}},
 eq(d){gearDo(h=>equip(h,+d.k))},
 look(d){const h=roster.find(x=>x.id===UI.sheet.id);if(!h)return;const l=cleanLook(h.look)||randomLook();
  if(d.k==='ex'){l.ex=l.ex.includes(d.v)?l.ex.filter(x=>x!==d.v):[...l.ex,d.v].slice(-3)}else l[d.k]=d.v;h.look=cleanLook(l);saveR();syncPick(h)},
 portrait(){if(UI.sheet&&UI.sheet.kind==='hero')drawPortrait(UI.sheet.id)},uneq(d){gearDo(h=>unequip(h,d.s))},
 use(d){if(!myTurn())return;const h=act(),id=h.inv[+d.k];if(!IT[id]?.use)return;h.inv.splice(+d.k,1);const b=h.hp;h.hp=Math.min(hpMax(h),h.hp+IT[id].use);log(h.name+' использует «'+IT[id].n+'» (+'+(h.hp-b)+' здоровья).');commit()},
 menu(){UI.sheet={kind:'menu'}},
 tohome(){UI.sheet=null;UI.got=[];if(online())toLocal();UI.scr='home'},
 quit(){if(online()&&!isHost())return;if(!UI.sheet.q){UI.sheet.q=1;return}UI.sheet=null;endGame('quit')},
 close(){if(UI.sheet&&UI.sheet.kind==='gen')return;UI.sheet=null},
 home(){UI.end=null;UI.scr='home';UI.sel=UI.sel.filter(id=>roster.some(h=>h.id===id))}};
const NORENDER=new Set(['passgo','rans','obsgo','cplay','cboost','cgo','peekgo','loot','tevopt','tevok','endturn','fmore','fini','play','endround','redo','flee','fnext','portrait','cam','start','cell','opt','next','rest','retry','quit','mkroom','joinroom','ostart','leave','skip']);
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-a]');
 if(!t){if(ev.target.id==='sheet'){const S=curSheet();if(UI.sheet&&UI.sheet.kind!=='gen'){UI.sheet=null;render()}else if(S&&S.kind==='enc'&&!myTurn()){UI.hideEnc=encKey();render()}else if(S&&S.kind==='fight'&&!myTurn()){UI.hideFight=fightKey();render()}else if(S&&S.kind==='tev'&&!myTurn()){UI.hideTev=tevKey();render()}}return}
 const a=t.dataset.a;if(!A[a])return;
 if(a==='cell'&&(UI.sheet||!G||((G.enc||G.fight)&&myTurn())))return;
 A[a](t.dataset,t);
 if(!NORENDER.has(a)||(a==='quit'&&UI.sheet)||(a==='leave'&&UI.lv))render()});
document.addEventListener('input',ev=>{if(ev.target.id==='hname'&&UI.sheet?.dr)UI.sheet.dr.name=ev.target.value;
 if(ev.target.id==='rcode'){const v=ev.target.value.replace(/\D/g,'').slice(0,4);if(v!==ev.target.value)ev.target.value=v;UI.codeDraft=v}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&UI.sheet&&UI.sheet.kind!=='gen'){UI.sheet=null;render()}if(ev.key==='Enter'&&ev.target.id==='rcode')A.joinroom();if(ev.key==='Enter'&&ev.target.id==='rans')A.rans();if(ev.key==='Enter'&&ev.target.id==='pass')A.passgo();if((ev.key==='Enter'||ev.key===' ')&&ev.target.classList?.contains('hit')){ev.preventDefault();ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
window.addEventListener('resize',fit);
document.addEventListener('error',e=>{const t=e.target;if(!t||t.tagName!=='IMG')return;const fb=t.dataset.fb;if(fb&&!t.src.endsWith(fb)){t.src=fb;return}{const f2=typeof artFb==='function'&&artFb(t.src);if(f2&&!t.dataset.f2){t.dataset.f2=1;t.src=AP+f2+'.webp';return}}t.classList.add('noimg')},true);
function flyFrom(t){if(!t)return;const r=t.getBoundingClientRect();UI.fly={x:r.left,y:r.top,w:r.width,h:r.height,html:t.innerHTML}}
// Переодевание: в игре — герой, чей ход; дома — герой из списка, если он не в экспедиции.
function syncPick(h){if(NET.room&&NET.room.players.some(p=>p.pid===NET.pid&&p.hero.id===h.id))wsSend({t:'pick',hero:strip(h)})}
function gearDo(fn){const S=UI.sheet;if(!S)return;
 if(S.kind==='bag'){if(!myTurn()||!G)return;if(fn(act()))commit();return}
 if(S.kind==='hero'||S.kind==='cshop'){const h=S.kind==='cshop'?shopHero():roster.find(x=>x.id===S.id);if(!h||heroBusy(h))return;if(fn(h)){saveR();syncPick(h)}}}

/* ---------- запуск ---------- */
{const q=new URLSearchParams(location.search).get('room');if(q)UI.codeDraft=q.replace(/\D/g,'').slice(0,4)}
if(NET_OK)fetch('/api/story/status').then(r=>r.json()).then(j=>{NET.storyOn=!!j.on;NET.storyModel=String(j.model||'');NET.portraitOn=!!j.portraits;NET.tts=!!j.tts;NET.ttsv=String(j.ttsv||'');NET.talk=!!j.talk;if(UI.sheet&&UI.sheet.kind==='hero')render()}).catch(()=>{});
// Портреты: уменьшаем до 384×512 JPEG, храним у себя и кладём на сервер, чтобы их видели товарищи по комнате.
async function shrink(src){const img=new Image();img.src=src;await img.decode();const W2=384,H2=512,c=document.createElement('canvas');c.width=W2;c.height=H2;
 const x=c.getContext('2d'),k=Math.max(W2/img.width,H2/img.height),w=img.width*k,hh=img.height*k;x.drawImage(img,(W2-w)/2,(H2-hh)/2,w,hh);return c.toDataURL('image/jpeg',.82)}
async function uploadPortrait(h){if(!NET_OK||!h.pt)return;try{const r=await fetch('/api/portrait',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({img:h.pt})});const j=await r.json();if(r.ok&&j.id&&j.id!==h.ph){h.ph=j.id;saveR();syncPick(h)}}catch(e){}}
async function drawPortrait(id){const h=roster.find(x=>x.id===id);if(!h||!UI.sheet||UI.sheet.pgen)return;h.look=cleanLook(h.look)||randomLook();saveR();
 UI.sheet.pgen=1;render();
 try{const r=await fetch('/api/portrait/gen',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({arch:h.arch,look:h.look,gear:eqList(h).map(baseIt)})});
  const j=await r.json().catch(()=>null);if(!r.ok||!j||!j.img)throw new Error((j&&j.error)||'Художник не ответил');
  h.pt=await shrink(j.img);saveR();await uploadPortrait(h);toast('Портрет готов')}
 catch(e){toast(String(e.message||e))}
 if(UI.sheet&&UI.sheet.id===id)UI.sheet.pgen=0;render()}
if(NET_OK)setTimeout(()=>roster.filter(h=>h.pt).forEach(uploadPortrait),1500);
const saved=NET_OK?LS.get('tk.net',null):null;
if(saved&&saved.code){NET.code=String(saved.code);UI.mode='online';const s=LS.get('tk.snap',null);
 G=s&&s.code===NET.code?cleanG(s.G):null;UI.scr=G&&!G.fin&&G.heroes.some(h=>h.pid===NET.pid)?'game':'room';if(G&&G.fin)G=null,UI.scr='room';connect()}
else if(UI.codeDraft&&!G)UI.focusCode=1;
autoJoin();
render();

