// Туманный Компас — ощущение игры: сцены читаются вслух сами, враги кричат, у боя и встречи есть развязка,
// а перед первым шагом — короткая сводка о мире.

/* ---------- автоозвучка сцен ---------- */
// Встречи, события дня, сцены, ночь и сводка читаются сами, как только появились на экране. Музыка на время голоса молчит.
VO.auto=LS.get('tk.vauto',true)!==false;
const AUTO_K=['enc','page','night','intro','tev','brief'];
const VA={last:''};
function autoSpeak(){if(!VO.auto||!G||UI.scr!=='game'||UI.intro)return;const S=curSheet();if(!S||!AUTO_K.includes(S.kind))return;
 const t=sheetText();if(!t||t.length<12)return;const key=S.kind+':'+t.length+':'+t.slice(0,80);if(key===VA.last)return;VA.last=key;
 if(ttsBusy())ttsStop();if(NET.tts)neural(t);else if(TTS_OK)browserSpeak(t)}
{const base=render;render=function(...a){base(...a);try{autoSpeak()}catch(e){}}}
function autoToggle(){VO.auto=!VO.auto;LS.set('tk.vauto',VO.auto);if(!VO.auto)ttsStop();toast(VO.auto?'Сцены будут читаться вслух сами':'Сцены читаются только по кнопке')}
// плееры голоса разрешаем первым касанием: потом голос может звучать и без касания (например, когда ход пришёл от товарища)
document.addEventListener('pointerdown',()=>{if(!VO.a){VO.a=new Audio();VO.a.src=SILENT;VO.a.play().catch(()=>{})}if(!FV.a){FV.a=new Audio();FV.a.src=SILENT;FV.a.play().catch(()=>{})}},{passive:true});

/* ---------- голоса врагов ---------- */
// Люди, мертвецы, безликие и боссы кричат в начале боя (s), когда срабатывает их приём (u) и во второй фазе (p).
// Реплики озвучены заранее (scripts/gen-foe-voice.js) → /voice/foe-<номер>-<s|u|p>.mp3. Звери молчат.
const FOE_VO={
 3:{v:'doc',s:'Вы пришли за моим золотом? Ложитесь рядом со мной.',u:'Болото помнит каждого, кто сюда пришёл!'},
 4:{v:'nester',s:'Выворачивайте карманы. Медленно.',u:'Ну всё, хватит разговоров!'},
 7:{v:'faceless',s:'Вы без света. Вы останетесь здесь.',u:'Встань на пост. Встань на пост!'},
 8:{v:'doc',s:'Кто тревожит сон у Врат?',u:'Печати горят — и вы сгорите с ними!',p:'Лик расколот. Но страж не уходит с поста.'},
 9:{v:'leonid',s:'Не трогайте мои образцы! Носильщики, вперёд!',u:'Вы испортили мне опыт века!'},
 10:{v:'leonid',s:'Вы не заберёте меня обратно! Я слышал, что в эфире!',u:'Заткнитесь, все заткнитесь, я слышу их!'},
 11:{v:'leonid',s:'Плохая игра, приятель. Очень плохая.',u:'Ставки сделаны — и вы проиграли!'},
 12:{v:'nester',s:'Хотите драки? Будет вам драка.',u:'Держи коронную!',p:'Вот теперь потанцуем.'},
 13:{v:'doc',s:'Верните мне мой самолёт. Я лечу домой.',u:'Холодно. Вам тоже будет холодно.',p:'Шлема нет. Но я всё равно лечу домой.'},
 14:{v:'faceless',s:'Вы слышите меня? Вы слышите меня? Вы слышите меня?',u:'Вы — следующий голос в эфире.'},
 15:{v:'nester',s:'Работу сделали плохо. Значит, платить будете вы.',u:'Взять их!'},
 16:{v:'leonid',s:'Не подходите! Это последнее, что у нас осталось!',u:'Я вас предупреждал!'},
 17:{v:'nester',s:'Груз наш. Свидетели нам ни к чему.',u:'Кончайте их, и уходим!'},
 18:{v:'nester',s:'Консорциум не прощает свидетелей. Огонь!',u:'Залп по команде!',p:'Последний патрон — ваш.'},
 19:{v:'faceless',s:'Я храню его голос. Вы его не заберёте.',u:'Слышите? Он зовёт вас по имени.',p:'Без голоса. Без лица. Без жалости.'},
 20:{v:'leonid',s:'Вы ничего не понимаете! Это открытие века!',u:'Выпускаю! Посмотрим, кого она выберет!',p:'Ингрид, нет! Не их — меня!'},
 21:{v:'faceless',s:'Пустое место ждёт. Займи его.',u:'Пост зовёт. Пост ждёт. Пост вечен.',p:'Я последний. Я не уйду.'},
 22:{v:'faceless',s:'Срок не вышел. Никто не уходит с отмели.',u:'Вода поднимается. Вода всегда поднимается.',p:'Теперь нас двое. Стой рядом.'}};
const FV={a:null,on:LS.get('tk.fvo',true)!==false,busy:false};
function foeSay(k,t){if(!FV.on||!FOE_VO[k]||!FOE_VO[k][t])return;const a=FV.a||(FV.a=new Audio());a.src='/voice/foe-'+k+'-'+t+'.mp3';FV.busy=true;
 a.onended=a.onerror=()=>{FV.busy=false;if(typeof musSync==='function')musSync()};if(typeof musSync==='function')musSync();a.play().catch(()=>{FV.busy=false})}
function fvToggle(){FV.on=!FV.on;LS.set('tk.fvo',FV.on);toast(FV.on?'Враги снова говорят':'Враги молчат')}

/* ---------- развязка боя ---------- */
// Короткая музыкальная фраза на конце боя: мажорная — победа, тихая — мир, нисходящая — поражение.
function fanfare(kind){if(!MUS.on)return;const ctx=typeof musCtx==='function'&&musCtx();if(!ctx)return;const t0=ctx.currentTime+.05;
 const N=kind==='lose'?[392,349.2,311.1,261.6]:kind==='peace'?[293.7,370,440,587.3]:[261.6,329.6,392,523.3,659.3];
 const v=Math.max(.05,MUS.vol)*.5;N.forEach((hz,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),at=t0+i*(kind==='lose'?.28:.14);
  o.type=kind==='lose'?'sine':'triangle';o.frequency.value=hz;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.03);g.gain.exponentialRampToValueAtTime(.0005,at+(i===N.length-1?1.4:.5));
  o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+1.6)})}
// ловим события боя на всех телефонах: начало, приём, вторая фаза, конец
{const base=runFx;runFx=function(){const f=G&&G.fight,key=f&&f.fx?f.cell+':'+f.fx.seq:null,fresh=key&&UI.fxSeq!==key;base();if(!fresh)return;
 const ev=f.fx.ev||[];if(f.fx.intro&&f.round===1)setTimeout(()=>foeSay(f.k,'s'),600);
 const ph=ev.find(e=>e.t==='phase'),ult=ev.find(e=>e.t==='ult');if(ph)setTimeout(()=>foeSay(f.k,'p'),(ph.d||0)+300);else if(ult)setTimeout(()=>foeSay(f.k,'u'),(ult.d||0)+100);
 const end=ev.find(e=>e.t==='win'||e.t==='lose');if(end)setTimeout(()=>fanfare(f.over==='lose'?'lose':f.res&&f.res.peace?'peace':'win'),(end.d||0)+200)}}
const animAt=(slot,key)=>{if(UI[slot+'K']!==key){UI[slot+'K']=key;UI[slot+'T']=Date.now()}const d=Math.min(4000,Date.now()-UI[slot+'T']);document.documentElement.style.setProperty('--'+slot,'-'+d+'ms');return d};
function fendHTML(f){const F=foeOf(f),peace=f.res&&f.res.peace,many=f.pi&&f.pi.length>1;animAt('fd',f.cell+':'+f.round+':'+f.over+':'+(f.fx&&f.fx.seq));
 const w=f.over==='win'?(F.boss?['Страж повержен','Врата открыты']:peace?['Мир','Бой окончен словами']:[F.qb?'Босс повержен':'Победа',foeTitle(f)]):[many?'Отряд без сил':'Поражение','Отступайте и набирайтесь сил'];
 return`<div class="fend ${f.over==='lose'?'lose':peace?'peace':'win'}" aria-hidden="true"><div class="fstamp"><b>${esc(w[0])}</b><span>${esc(w[1])}</span></div><div class="frays"></div></div>`}

/* ---------- сводка перед выходом ---------- */
// В начале каждой экспедиции — коротко, что это за мир и зачем вы здесь. Читается вслух сама.
function briefHTML(){const L=LENS&&G?LENS[lenOf(G)]:null,n=typeof loreSet!=='undefined'?loreSet.size:0;
 return`<div class="tag">Перед выходом · ${esc(G?G.heroes.map(h=>h.name).join(', '):'')}</div><h2>Что нужно знать о тумане</h2>
 <p>Тысяча девятьсот семьдесят восьмой год. За стеной вечного тумана нашли землю, которой нет ни на одной карте: леса, горы, болота и руины тех, кто жил здесь задолго до людей. Туман не рассеивается и не уходит. Внутри него теплее, чем снаружи.</p>
 <p>Экспедицию нанял Консорциум «Северный Свет». Диспетчер Кросс говорит с вами по радио и платит щедро. Консорциуму нужно одно: чтобы вы дошли до Врат Спящего Колосса.</p>
 <p>За стеной живут старатели — у них фактории, прииски и свои счёты с Консорциумом. А в тумане стоят Безликие: люди, ушедшие без света. Они не нападают первыми. Они караулят.</p>
 <p>Первая экспедиция дошла до Врат в тысяча девятьсот тридцать первом и не вернулась. От неё остался дневник: Колосс не заперт, он стоит на часах.</p>
 <p>Ваша задача — собрать ${L?L.seals:3} печати Врат${G&&G.maxDay?' примерно за '+G.maxDay+' дней':''}. Домой ведут три пути: печати и Врата, Ключ Спящего из Обсерватории или Радиомаяк. Берегите керосин и рассудок, держитесь вместе: в бою дерётся весь отряд.</p>
 ${typeof wmBriefHTML==='function'?wmBriefHTML():''}
 <p class="small mut">Всё, что узнаете о мире, собирается в журнале «Что мы знаем о тумане» (меню)${n?' — там уже '+n+' из '+LORE.length+' записей':''}.</p>
 <button class="btn pri" data-a="briefok" style="width:100%;margin-top:8px">В путь</button>`}
const briefDue=()=>UI.scr==='game'&&G&&!G.sortie&&!G.fight&&(!G.enc||(G.enc.e&&G.enc.e.plot))&&G.day===1&&LS.get('tk.brief',0)!==G.seed;
function briefOk(){if(G)LS.set('tk.brief',G.seed);VA.last='';if(ttsBusy())ttsStop();render()}

/* ---------- развязка встречи ---------- */
// Последняя сцена встречи получает заметную шапку «Итог»: удалось, не вышло или чего это стоило. Награды выезжают по одной.
function eendHTML(e){animAt('ed',e.ep+':'+e.node+':'+((e.chips||[]).length));const L=e.last,ok=L&&L.s?L.ok:null,ch=e.chips||[],good=ch.filter(c=>c.c==='g'||c.c==='s').length,bad=ch.filter(c=>c.c==='b').length;
 const [cls,t]=ok===true?['ok','Удалось']:ok===false?['bad','Не вышло']:bad&&!good?['bad','Дорого обошлось']:good?['ok','Есть добыча']:['done','Встреча позади'];
 return`<div class="eend ${cls}"><span>Итог встречи</span><b>${t}</b></div>`}
