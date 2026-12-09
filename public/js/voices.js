// Туманный Компас — живые персонажи: разговор своими словами (текстом или голосом),
// свои голоса у персонажей и реплик в кавычках, сцена летописца посреди экспедиции.

/* ---------- голоса: рассказчик и реплики ---------- */
// Текст в «кавычках» читает второй голос, остальное — рассказчик. У собеседников в разговоре свои голоса.
function voiceParts(t,vv){t=String(t||'').replace(/(^|[.!?…»]\s+)[Пп]ауза[.!…]*\s*(?=[«А-ЯЁ]|$)/g,'$1… ').replace(/\s*[(*]\s*(пауза|смеётся|смеется|вздыхает|молчит|кашляет|шёпотом|шепотом)[^)*]*[)*]/gi,' … ');if(vv)return ttsChunks(t).map(x=>({t:x,v:vv}));const narr=VO.v,q=VO.v==='f'?'q':'qf',segs=[];
 String(t).replace(/«[^»]*»|[^«]+/g,m=>{segs.push({t:m,v:m[0]==='«'?q:narr});return m});const out=[];
 for(const s of segs)for(const c of ttsChunks(s.t.trim())){if(!c||!/[А-Яа-яЁёA-Za-z0-9]/.test(c))continue;const L=out[out.length-1];if(L&&L.v===s.v&&(L.t+' '+c).length<=400)L.t+=' '+c;else out.push({t:c,v:s.v})}return out}
neural=function(t,vv){const tok=++VO.tok,parts=voiceParts(t,vv);if(!parts.length)return;
 const a=VO.a||(VO.a=new Audio());a.src=SILENT;a.play().catch(()=>{});VO.on=true;VO.load=true;render();
 const ids=parts.map(()=>null),re={},get=k=>ids[k]||(ids[k]=ttsId(parts[k].t,parts[k].v));
 const play=async k=>{if(tok!==VO.tok)return;if(k>=parts.length){VO.on=false;render();return}
  let id;try{id=await get(k)}catch(e){if(tok!==VO.tok)return;VO.on=false;VO.load=false;if(k===0){if(!(VO.cached&&e.status===404))toast('Голос рассказчика сейчас недоступен, читаю голосом телефона');browserSpeak(parts.map(p=>p.t).join(' '))}else if(VO.cached&&e.status===404){browserSpeak(parts.slice(k).map(p=>p.t).join(' '))}else{toast('Голос прервался: '+e.message);render()}return}
  if(tok!==VO.tok)return;if(k+1<parts.length)get(k+1).catch(()=>{});
  a.onended=()=>play(k+1);a.onerror=()=>{const key=ttsKey(parts[k].t,parts[k].v);if(key&&TTS_IDS[key]===id&&!re[k]){re[k]=1;delete TTS_IDS[key];ids[k]=null;play(k);return}play(k+1)};a.src='/api/tts/'+id+'.mp3';VO.load=false;render();a.play().catch(()=>{if(tok===VO.tok){VO.on=false;render()}})};
 play(0)};

/* ---------- разговор с персонажами ---------- */
const TALKN={felix:'Феликс',bruno:'Бруно',ila:'Ила',jonas:'Йонас',kross:'Кросс (по радио)',faceless:'Безликий'};
const TALK_MAX=8;
function talkers(){if(!G)return[];const L=comps().filter(k=>TALKN[k]);if(!L.includes('kross')&&!(G.gone||[]).includes('kross'))L.push('kross');if(G.plot&&G.plot.act>=2)L.push('faceless');return L}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const tlogKey=k=>'tk.tlog.'+(G?G.seed:0)+'.'+k;
const tlog=k=>LS.get(tlogKey(k),[]);
function talkListHTML(){if(!NET.talk||!G)return'';const L=talkers();if(!L.length)return'';
 return`<h3 class="h3">Поговорить</h3><p class="small mut">Своими словами — текстом${SR?' или голосом':''}. Удачный разговор может помочь: раз в день он поднимает рассудок или отношения.</p><div class="row" style="flex-wrap:wrap">${L.map(k=>`<button class="btn sm" data-a="talk" data-k="${k}">${esc(TALKN[k])}</button>`).join('')}</div>`}
function talkHTML(k){const L=tlog(k),me=online()?G.heroes.find(x=>x.pid===NET.pid)||act():act(),left=TALK_MAX-L.filter(m=>m.u&&m.d===G.day).length;
 return`<div class="tag">Разговор</div><h2>${esc(TALKN[k])}</h2><div class="tlog" id="tlog">${L.map(m=>`<div class="tm ${m.u?'u':'n'}"><b>${esc(m.u?me.name:TALKN[k].split(' ')[0])}</b> ${esc(m.x)}</div>`).join('')||'<p class="small mut">Скажите что-нибудь первым.</p>'}${UI.twait?'<div class="tm n"><span class="spin" aria-hidden="true"></span></div>':''}</div>
 ${left>0?`<div class="row"><input id="talkin" maxlength="300" placeholder="Ваши слова" aria-label="Ваши слова" style="flex:1" ${UI.twait?'disabled':''}>${SR?`<button class="btn" data-a="mic" aria-label="Сказать голосом">${UI.mic?'■':'🎤'}</button>`:''}<button class="btn pri" data-a="talksend" data-k="${k}" ${UI.twait?'disabled':''}>Сказать</button></div>`:'<p class="small mut">На сегодня разговор окончен. Завтра можно продолжить.</p>'}
 <div class="ctl2"><button class="btn" data-a="close">Закончить разговор</button></div>`}
function talkFacts(){const P=G.plot||{};return{act:P.act||0,day:G.day,land:G.cur||'valley',relations:Object.fromEntries(Object.entries(FAC).map(([k,f])=>[f.n,REPN(rep(k))])),
 recent_decisions:(P.log||[]).slice(-5).map(x=>x.t+': '+x.c),facts:[...new Set([...(G.kw||[]),...G.heroes.flatMap(h=>h.kw||[])])].filter(x=>KW_MEAN[x]).slice(-8).map(x=>KW_MEAN[x]),companions:comps().map(c=>COMP[c].n)}}
async function talkSend(k){const inp=document.getElementById('talkin'),x=(inp&&inp.value||'').trim().slice(0,300);if(!x||UI.twait||!TALKN[k])return;
 const L=tlog(k);if(L.filter(m=>m.u&&m.d===G.day).length>=TALK_MAX)return;L.push({u:1,x,d:G.day});LS.set(tlogKey(k),L.slice(-24));UI.twait=1;render();
 const me=online()?G.heroes.find(h=>h.pid===NET.pid)||act():act();
 try{const r=await fetch('/api/talk',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({npc:k,hist:L.slice(-12),ctx:{hero:me.name+', '+ARCH[me.arch].n,facts:talkFacts()}})});const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.reply)throw new Error(j.error||'нет ответа');const L2=tlog(k);L2.push({u:0,x:j.reply,d:G.day});LS.set(tlogKey(k),L2.slice(-24));talkMood(k,j.mood,me);
  if(NET.tts&&LS.get('tk.talkvoice',1))neural(j.reply,k)}
 catch(e){toast('Собеседник молчит: '+e.message)}UI.twait=0;if(UI.sheet&&UI.sheet.kind==='talk')render();const el=document.getElementById('tlog');if(el)el.scrollTop=el.scrollHeight}
// раз в день удачный разговор что-то меняет; менять общее состояние может только тот, чей ход
function talkMood(k,m,me){if(!m||!myTurn()||me!==act())return;G.tm=G.tm&&typeof G.tm==='object'?G.tm:{};if(G.tm[k]===G.day)return;G.tm[k]=G.day;const ch=[];
 if(m>0){snAdd(me,1,ch);if(k==='kross')repAdd({comp:1},ch);if(k==='faceless')repAdd({v31:1},ch)}
 else if(k==='kross')repAdd({comp:-1},ch);else if(k==='faceless')repAdd({v31:-1},ch);
 if(ch.length){toast(ch.map(c=>c.t).join(', '));log(me.name+' говорит с собеседником: '+TALKN[k]+'. '+ch.map(c=>c.t).join(', ')+'.');if(m>0)mom(me.name+': разговор с '+(k==='kross'?'Диспетчером Кросс':k==='faceless'?'Безликим':TALKN[k])+', который многое изменил.')}commit()}
let REC=null;
function micToggle(){if(!SR)return;if(REC){REC.stop();REC=null;UI.mic=0;render();return}REC=new SR();REC.lang='ru-RU';REC.interimResults=false;REC.maxAlternatives=1;
 REC.onresult=e=>{const t=e.results[0][0].transcript,inp=document.getElementById('talkin');if(inp)inp.value=(inp.value?inp.value+' ':'')+t};REC.onend=()=>{REC=null;UI.mic=0;render()};REC.onerror=()=>{toast('Микрофон не слышит');REC=null;UI.mic=0;render()};
 UI.mic=1;REC.start();render()}

/* ---------- сцена летописца посреди экспедиции ---------- */
// Во втором акте летописец пишет одну сцену, которая выросла из решений именно этого отряда, и кладёт её рядом с отрядом.
const MID_R={xp:{r:{xp:4}},gold:{r:{gold:4}},sanity:{r:{sn:2}},reveal:{r:{reveal:4}},oil:{r:{oil:2}},settlers:{rep:{set:2}},consortium:{rep:{comp:2}},voices:{rep:{v31:2}}};
const MID_C={none:{},hp:{r:{hp:-2}},sanity:{r:{sn:-1}},gold:{r:{gold:-3}},settlers:{rep:{set:-1}},consortium:{rep:{comp:-1}},voices:{rep:{v31:-1}}};
const merge=(a,b)=>({r:{...(a.r||{}),...(b.r||{})},rep:{...(a.rep||{}),...(b.rep||{})}});
function cleanMid(M){if(!M||typeof M!=='object')return null;const ST=['str','agi','mind','cha','none'],opts=(Array.isArray(M.options)?M.options:[]).slice(0,3).map(o=>({label:sstr(o&&o.label,40),stat:ST.includes(o&&o.stat)?o.stat:'none',win:sstr(o&&o.win,400),fail:sstr(o&&o.fail,400),reward:MID_R[o&&o.reward]?o.reward:'xp',cost:MID_C[o&&o.cost]?o.cost:'none'})).filter(o=>o.label&&o.win);
 if(!sstr(M.title,80)||!sstr(M.text,900)||opts.length<2)return null;return{title:sstr(M.title,80),text:sstr(M.text,900),options:opts,cell:int(M.cell,0,W*H-1,0)}}
function midBuild(M){M=cleanMid(M);if(!M){delete EP.mid;return null}const n={a:{...V,x:M.text,opts:M.options.map((o,k)=>o.stat==='none'?{l:o.label,go:'w'+k}:{l:o.label,s:o.stat,dc:8,ok:'w'+k,fail:'f'+k})}};
 M.options.forEach((o,k)=>{const W=o.stat==='none'?merge(MID_R[o.reward],MID_C[o.cost]):MID_R[o.reward],F=MID_C[o.cost];n['w'+k]={x:o.win,...W,done:1};n['f'+k]={x:o.fail||o.win,...F,done:1}});
 EP.mid={title:M.title,tag:'Летописец · по вашим решениям',start:'a',art:'dil-11',n};return M}
async function midRequest(){const P=G.plot||{},seed=G.seed;const sk={land:G.cur||'valley',decisions:(P.log||[]).map(x=>x.t+': '+x.c).slice(-12),facts:[...new Set([...(G.kw||[]),...G.heroes.flatMap(h=>h.kw||[])])].filter(x=>KW_MEAN[x]).map(x=>KW_MEAN[x]),
 factions:Object.fromEntries(Object.entries(FAC).map(([k,f])=>[f.n,REPN(rep(k))])),companions:comps().map(c=>COMP[c].n),party:G.heroes.map(h=>ARCH[h.arch].n)};
 try{const r=await storyReq('mid',sk);if(!G||G.seed!==seed)return;UI.midPend=r;midPlace()}catch(e){console.warn('сцена летописца:',e.message)}}
function midPlace(){const r=UI.midPend;if(!r||!G||!myTurn()||G.mid)return;const h=act();const cand=G.cells.map((c,i)=>freeCell(c,i)&&dist(i,h.pos)>=1&&dist(i,h.pos)<=3?i:-1).filter(i=>i>=0);if(!cand.length)return;
 const i=cand[Math.floor(Math.random()*cand.length)];const M=midBuild({...r,cell:i});if(!M)return;UI.midPend=null;G.mid=M;Object.assign(G.cells[i],{t:'event',mid:1,done:false,rev:true});
 log('Летописец оставил на карте новую сцену: «'+M.title+'».');toast('Новая сцена рядом с отрядом: «'+M.title+'»');commit();render()}
{const base=startTurn;startTurn=function(){base();if(!G||G.sortie)return;if(UI.midPend)midPlace();if(G.plot&&G.plot.act>=2&&!G.midReq&&NET.storyOn&&myTurn()){G.midReq=1;midRequest()}}}
