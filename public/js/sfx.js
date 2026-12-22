// Туманный Компас — звуки боя: розыгрыш карты, удары, щит, лечение, заклинания, удары и приёмы врага, победа.
// Файлы — public/sfx/*.mp3 (scripts/gen-sfx.js). Грузятся при первом бое, громкость каждого выравнивается при загрузке.
// Звук выбирается по самой карте: заклинание — своим эффектом (fx), атака — силой удара, защита — щитом, приём — тем, что он делает.
// Звучит у всех, кто смотрит бой (и на телевизоре), в такт событиям боя. Переключатель — «Звук и вид».
const SFX={on:LS.get('tk.sfx',true),vol:.75,ctx:null,buf:{},load:null,last:{},seq:null};
const SFX_IDS=['card','hit','slash','heavy','shield','heal','buff','debuff','poison','stun','frost','fire','storm','blast','sweep','spirit','wraith','mist','roar','foe','ult','break','win','lose'];
function sfxCtx(){if(!SFX.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;SFX.ctx=new C();SFX.out=SFX.ctx.createGain();SFX.out.gain.value=SFX.vol;
  // мягкий ограничитель: несколько звуков разом не хрипят
  const k=SFX.ctx.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=6;k.attack.value=.003;k.release.value=.2;SFX.out.connect(k);k.connect(SFX.ctx.destination)}
 if(SFX.ctx.state==='suspended')SFX.ctx.resume().catch(()=>{});return SFX.ctx}
// громкость файла: по средней мощности самой громкой части, чтобы удары и заклинания звучали ровно
function sfxNorm(b){let pk=0,ss=0,n=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i+=4){const v=Math.abs(d[i]);if(v>pk)pk=v;ss+=v*v;n++}}const rms=Math.sqrt(ss/Math.max(1,n));return Math.min(4,Math.max(.25,Math.min(.2/Math.max(rms,1e-4),.95/Math.max(pk,1e-4))))}
function sfxLoad(){if(SFX.load||!SFX.on)return SFX.load;const ctx=sfxCtx();if(!ctx)return null;
 SFX.load=Promise.all(SFX_IDS.map(id=>fetch('sfx/'+id+'.mp3?v='+(window.BUILD||'1')).then(r=>r.ok?r.arrayBuffer():null).then(a=>a&&new Promise(ok=>ctx.decodeAudioData(a,b=>{SFX.buf[id]={b,g:sfxNorm(b)};ok()},()=>ok()))).catch(()=>{})));return SFX.load}
// play: id, через сколько мс, громкость (0–1), высота (1 — как есть; чуть разная, чтобы повторы не звучали одинаково)
function sfx(id,at,v,rate){if(!SFX.on||document.hidden)return;const B=SFX.buf[id],ctx=SFX.ctx;if(!B||!ctx)return;
 const go=()=>{const now=performance.now();if(SFX.last[id]&&now-SFX.last[id]<70)return;SFX.last[id]=now;
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=B.b;s.playbackRate.value=(rate||1)*(.96+Math.random()*.08);g.gain.value=B.g*(v==null?1:v);s.connect(g);g.connect(SFX.out);s.start()};
 at>0?setTimeout(go,at):go()}
// звук карты по её действию
function sfxCard(c,lead,firstHit){const d=c.d||{};
 sfx('card',0,.55);
 if(c.fx){const map={bog:'poison',ember:'fire',grove:'heal',ruins:'heavy',quake:'heavy',sigil:'buff',secret:'spirit',beam:'heal',frost:'frost',fire:'fire',storm:'storm',blast:'blast',sweep:'sweep',spirit:'spirit',wraith:'wraith',mist:'mist',roar:'roar'};sfx(map[c.fx]||'heavy',lead+(c.fx==='blast'?Math.max(0,firstHit-80):60),1);return}
 if(c.t==='atk'){const k=d.hits>1?'slash':(d.dmg||0)>=9?'heavy':'hit';sfx(k,lead+Math.max(0,firstHit),.9);if(d.hits>1)sfx('slash',lead+firstHit+170,.7,1.08);
  if(d.poison)sfx('poison',lead+firstHit+120,.6);else if(d.stun)sfx('stun',lead+firstHit+120,.6);return}
 if(c.t==='def'){sfx(d.heal||d.regen?'heal':'shield',lead+40,.85);if(d.fury)sfx('buff',lead+160,.6);return}
 const k=d.heal||d.regen?'heal':d.stun?'stun':d.poison||d.bleed?'poison':d.fury||d.en||d.draw?'buff':'debuff';sfx(k,lead+60,.85)}
// события боя: врага — его удары и приёмы, развязка
function sfxFight(f){const key=f.cell+':'+f.fx.seq;if(SFX.seq===key)return;const first=SFX.seq==null||!String(SFX.seq).startsWith(f.cell+':');SFX.seq=key;
 if(!SFX.on)return;sfxLoad();if(first&&!f.fx.card&&!f.fx.en)return;
 const ev=f.fx.ev||[],cc=f.fx.card&&CARDS[f.fx.card],lead=cc?(UI.fly||myFight()?300:150):0,hit=ev.find(e=>e.t==='dmg'&&/^(z|a)\d/.test(e.who));
 if(cc)sfxCard(cc,lead,hit?hit.d:0);
 if(f.fx.stc&&typeof STANCES!=='undefined'&&STANCES[f.fx.stc])sfx(f.fx.stc==='rage'?'roar':f.fx.stc==='guard'?'shield':'buff',(f.fx.dealAt||0),.6,.9);
 for(const e of ev){const t=lead+(e.d||0);
  if(e.t==='lunge')sfx(/^a/.test(e.who)?'foe':'foe',t+120,/^a/.test(e.who)?.6:.85,/^a/.test(e.who)?1.15:.95);
  else if(e.t==='ult')sfx('ult',t,1);
  else if(e.t==='st'&&/^готовит/.test(e.k||'')){sfx('ult',t+300,.55,1.3);sfx('debuff',t+350,.6)}
  else if(e.t==='st'&&e.k==='приём сорван!'){sfx('break',t,.95);sfx('stun',t+120,.7)}
  else if(e.t==='dmg'&&e.k==='storm')sfx('storm',t-60,.8);
  else if(e.t==='dmg'&&/^p\d/.test(e.who)&&e.v>0)sfx('hit',t,.55,.85);
  else if(e.t==='dmg'&&(e.k==='burn'||e.k==='poison')&&!cc)sfx(e.k==='burn'?'fire':'poison',t,.45,1.2);
  else if(e.t==='close'&&/^z/.test(e.who))sfx('break',t,.8);
  else if(e.t==='phase')sfx('ult',t,.9,.85);
  else if(e.t==='win')sfx(f.res&&f.res.peace?'heal':'win',t+200,.8);
  else if(e.t==='lose')sfx('lose',t+200,.8)}}
{const base=runFx;runFx=function(){const f=G&&G.fight;if(f&&f.fx)try{sfxFight(f)}catch(e){console.warn(e)}base()}}
// звук разрешается первым касанием (и нажатием на пульте телевизора)
for(const t of ['pointerdown','keydown'])document.addEventListener(t,()=>{if(SFX.on&&G&&G.fight){sfxCtx();sfxLoad()}else if(SFX.ctx&&SFX.ctx.state==='suspended')SFX.ctx.resume().catch(()=>{})},{passive:true});
A.sfx=function(){SFX.on=!SFX.on;LS.set('tk.sfx',SFX.on);if(SFX.on){sfxCtx();sfxLoad();setTimeout(()=>sfx('card',0,.7),250)}};
{const base=sheetHTML;sheetHTML=function(S){const h=base(S);if(!S||S.kind!=='sound')return h;const b=`<button class="opt${SFX.on?' on':''}" data-a="sfx">${SFX.on?'Звуки боя включены':'Звуки боя выключены'}<span class="ch">удары, щиты, заклинания, рык врага</span></button>`;const i=h.indexOf('<div class="opts">');return i<0?h:h.slice(0,i+18)+b+h.slice(i+18)}}

/* ---------- брань людей-противников ---------- */
// Когда людям (мародёрам, подручным, контрабандистам, охране, шулеру, боксёру…) достаётся в бою, они ругаются — голосом и репликой
// над фигуркой. Звери, мертвецы и безликие молчат. Голоса — scripts/gen-mat.js. Выключается в «Звук и вид».
const MAT=['Сука!','Блядь!','Твою мать!','Ёб твою мать!','Ах ты ж сука!','Ну, блядь, держись!','Пиздец, больно!','Да ёб же ж ты!','Сучара!','Ну всё, тебе пиздец!','Ебать, больно!','Иди нахуй!'];
const MAT_HUMAN=new Set([4,9,10,11,12,15,16,17,18,20]);
const MATS={on:LS.get('tk.mat',true)!==false,last:0,a:null,prev:-1};
function matWho(f,w){if(/^a\d$/.test(w))return f.adds&&f.adds[+w.slice(1)]&&f.adds[+w.slice(1)].t==='thug'?w:null;return MAT_HUMAN.has(f.k)?'foe':null}
function foeCurse(v,i){if(!SFX.on)return;const a=MATS.a||(MATS.a=new Audio());a.src='/voice/mat-'+v+'-'+i+'.mp3';a.volume=.9;a.play().catch(()=>{})}
function matBubble(who,txt,at){setTimeout(()=>{const u=document.getElementById('u-'+who);if(!u)return;const s=document.createElement('span');s.className='say';s.textContent=txt;u.appendChild(s);setTimeout(()=>s.remove(),1900)},at)}
// после розыгрыша карты: если досталось человеку — иногда ругается (не чаще раза в 3 секунды)
function matFight(f,lead){if(!MATS.on||!f.fx||!f.fx.card)return;const now=performance.now();if(now-MATS.last<3000)return;
 const e=(f.fx.ev||[]).find(x=>x.t==='dmg'&&x.v>0&&/^(z|a)\d/.test(x.who)&&matWho(f,x.who));if(!e)return;
 const big=(f.fx.ev||[]).filter(x=>x.t==='dmg'&&/^(z|a)\d/.test(x.who)).reduce((s,x)=>s+x.v,0)>=8;if(Math.random()>(big?.7:.4))return;
 MATS.last=now;let i;do{i=Math.floor(Math.random()*MAT.length)}while(i===MATS.prev&&MAT.length>1);MATS.prev=i;
 const who=matWho(f,e.who),v=who==='foe'?(f.k%2?'leonid':'nester'):(f.k%2?'nester':'leonid'),at=lead+(e.d||0)+260;
 matBubble(who==='foe'?'foe':who,MAT[i],at);setTimeout(()=>foeCurse(v,i),at)}
{const base=sfxFight;sfxFight=function(f){const key=f.cell+':'+f.fx.seq,fresh=SFX.seq!==key;base(f);if(fresh&&f.fx.card)try{matFight(f,UI.fly||myFight()?300:150)}catch(e){}}}
A.mat=function(){MATS.on=!MATS.on;LS.set('tk.mat',MATS.on)};
{const base=sheetHTML;sheetHTML=function(S){const h=base(S);if(!S||S.kind!=='sound')return h;const b=`<button class="opt${MATS.on?' on':''}" data-a="mat">${MATS.on?'Враги-люди ругаются':'Враги-люди не ругаются'}<span class="ch">${MATS.on?'мат голосом и репликой, когда им достаётся в бою':'без брани'}</span></button>`;const i=h.indexOf('<div class="opts">');return i<0?h:h.slice(0,i+18)+b+h.slice(i+18)}}
