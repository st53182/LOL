// Туманный Компас — звук: чтение сцен вслух голосом телефона и тихий фон тумана (ветер, гул под землёй, треск рации).
// Всё рождается в браузере, без звуковых файлов.

/* ---------- чтение вслух ---------- */
const TTS_OK='speechSynthesis' in window&&typeof SpeechSynthesisUtterance==='function';
let ttsOn=false;
function ruVoice(){const v=speechSynthesis.getVoices();return v.find(x=>/^ru/i.test(x.lang)&&/Google|Milena|Yuri|Svetlana|Dmitry|Pavel|Irina/i.test(x.name))||v.find(x=>/^ru/i.test(x.lang))||null}
function sheetText(){const el=$('#sheet');if(!el)return'';const parts=[];
 el.querySelectorAll('h2, p:not(.small), .diary').forEach(n=>{if(n.closest('.rdbar,.tip,.roll'))return;const t=n.innerText.trim();if(t)parts.push(t)});return parts.join('. ').replace(/\.\.+/g,'.')}
// Нейросетевой голос с сервера (если включён), иначе — голос телефона.
// Текст режется на куски до ~400 знаков: пока звучит один, следующий уже готовится.
const VO={on:false,load:false,tok:0,a:null,v:LS.get('tk.voice2','old'),cached:!!LS.get('tk.vcached',false)};
const SILENT='data:audio/mpeg;base64,//NAxAAAAANIAAAAAExBTUUDAAkIAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/80LEAAAAA0gAAAAATEFNRQMACQgABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRQMACQgABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/zQsQAAAADSAAAAABMQU1FAwAJCAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/zQMQAAAADSAAAAABMQU1FAwAJCAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NCxAAAAANIAAAAAExBTUUDAAkIAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
function ruVoiceBest(){const v=speechSynthesis.getVoices().filter(x=>/^ru/i.test(x.lang));return v.find(x=>/Natural|Online|Neural/i.test(x.name))||v.find(x=>/Google/i.test(x.name))||ruVoice()}
function ttsChunks(t){const out=[];let cur='';for(const s of t.match(/[^.!?…]+[.!?…»"]*\s*/g)||[t]){if(cur&&(cur+s).length>400){out.push(cur.trim());cur=''}cur+=s}if(cur.trim())out.push(cur.trim());return out.flatMap(c=>c.length>650?c.match(/.{1,600}(\s|$)/g):[c])}
const ttsBusy=()=>ttsOn||VO.on;
function speak(){if(ttsBusy()){ttsStop();render();return}const t=sheetText();if(!t)return;
 if(NET.tts){neural(t);return}browserSpeak(t)}
function browserSpeak(t){if(!TTS_OK){toast('Чтение вслух на этом устройстве недоступно');return}const all=speechSynthesis.getVoices();if(all.length&&!all.some(x=>/^ru/i.test(x.lang))){toast('На этом устройстве нет русского голоса для чтения');return}
 speechSynthesis.cancel();const chunks=t.match(/[^.!?…]+[.!?…»]*\s*/g)||[t];const v=ruVoiceBest();ttsOn=true;
 chunks.forEach((c,k)=>{const u=new SpeechSynthesisUtterance(c);u.lang='ru-RU';if(v)u.voice=v;u.rate=.95;u.pitch=.95;if(k===chunks.length-1)u.onend=()=>{ttsOn=false;render()};speechSynthesis.speak(u)});render()}
// Уже озвученные фразы телефон помнит сам (текст → номер записи), а сама запись лежит в кэше браузера и на сервере:
// повторное чтение не обращается к нейросети и начинается сразу.
const TTS_IDS=(()=>{try{return JSON.parse(localStorage.getItem('tk.ttsids')||'{}')}catch(e){return{}}})();
// Версию голосов (поставщик и голоса) называет сервер: сменились голоса — телефон не играет старые записи.
// VO.cached — «новые фразы не озвучивать»: сервер отдаёт только уже записанное, остальное читает телефон.
const ttsKey=(text,v)=>NET.ttsv?NET.ttsv+'|'+(v||VO.v)+'|'+text:'';
async function ttsId(text,v){const k=ttsKey(text,v);if(k&&TTS_IDS[k])return TTS_IDS[k];
 const r=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,v:v||VO.v,cached:VO.cached||undefined})});const j=await r.json().catch(()=>({}));if(!r.ok||!j.id)throw Object.assign(new Error(j.error||'голос не ответил'),{status:r.status});
 if(!k)return j.id;TTS_IDS[k]=j.id;const ks=Object.keys(TTS_IDS);if(ks.length>300)delete TTS_IDS[ks[0]];try{localStorage.setItem('tk.ttsids',JSON.stringify(TTS_IDS))}catch(e){}return j.id}
function neural(t){const tok=++VO.tok,parts=ttsChunks(t);
 // звук разрешён только в ответ на касание: «будим» плеер сразу, пока ждём голос с сервера
 const a=VO.a||(VO.a=new Audio());a.src=SILENT;a.play().catch(()=>{});VO.on=true;VO.load=true;render();
 const ids=parts.map(()=>null),re={},get=k=>ids[k]||(ids[k]=ttsId(parts[k]));
 const play=async k=>{if(tok!==VO.tok)return;if(k>=parts.length){VO.on=false;render();return}
  let id;try{id=await get(k)}catch(e){if(tok!==VO.tok)return;VO.on=false;VO.load=false;if(k===0){toast('Голос рассказчика сейчас недоступен, читаю голосом телефона');browserSpeak(parts.join(' '))}else{toast('Голос прервался: '+e.message);render()}return}
  if(tok!==VO.tok)return;if(k+1<parts.length)get(k+1).catch(()=>{});
  a.onended=()=>play(k+1);a.onerror=()=>{const key=ttsKey(parts[k]);if(TTS_IDS[key]===id&&!re[k]){re[k]=1;delete TTS_IDS[key];ids[k]=null;play(k);return}play(k+1)};a.src='/api/tts/'+id+'.mp3';VO.load=false;render();a.play().catch(()=>{if(tok===VO.tok){VO.on=false;render();toast('Нажмите «Прочитать вслух» ещё раз')}})};
 play(0)}
function ttsStop(){VO.tok++;if(VO.a){VO.a.onended=null;VO.a.pause()}VO.on=false;VO.load=false;if(TTS_OK&&ttsOn){speechSynthesis.cancel()}ttsOn=false}
const VOICE_N={old:'старик-рассказчик',m:'мужской',f:'женский'};
function voiceToggle(){VO.v=VO.v==='old'?'m':VO.v==='m'?'f':'old';LS.set('tk.voice2',VO.v);toast('Голос чтения: '+VOICE_N[VO.v])}
const rdBtn=()=>TTS_OK||NET.tts?`<div class="rdbar"><button class="btn sm rd" data-a="speak" aria-label="${ttsBusy()?'Остановить чтение':'Прочитать вслух'}">${VO.load?'… Голос готовится':ttsBusy()?'■ Стоп':'▶ Прочитать вслух'}</button></div>`:'';
if(TTS_OK)speechSynthesis.getVoices();

/* ---------- фон тумана ---------- */
const SND={ctx:null,on:LS.get('tk.snd',false),nodes:null,timer:null};
function sndStart(){if(SND.nodes)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 const ctx=SND.ctx||(SND.ctx=new AC());ctx.resume&&ctx.resume();const out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);out.gain.linearRampToValueAtTime(.55,ctx.currentTime+3);
 // ветер: коричневый шум через фильтр, громкость медленно дышит
 const len=ctx.sampleRate*4,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.2}
 const wind=ctx.createBufferSource();wind.buffer=buf;wind.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;
 const wg=ctx.createGain();wg.gain.value=.35;const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.07;lg.gain.value=.22;lfo.connect(lg);lg.connect(wg.gain);
 const lfo2=ctx.createOscillator(),lg2=ctx.createGain();lfo2.frequency.value=.11;lg2.gain.value=180;lfo2.connect(lg2);lg2.connect(lp.frequency);
 wind.connect(lp);lp.connect(wg);wg.connect(out);wind.start();lfo.start();lfo2.start();
 // гул под землёй: две почти совпадающие низкие ноты
 const dg=ctx.createGain();dg.gain.value=.06;dg.connect(out);const o1=ctx.createOscillator(),o2=ctx.createOscillator();o1.frequency.value=48;o2.frequency.value=48.6;o1.connect(dg);o2.connect(dg);o1.start();o2.start();
 SND.nodes={out,wind,lfo,lfo2,o1,o2,buf};sndCrackle()}
// изредка — треск рации или далёкий тяжёлый вздох
function sndCrackle(){clearTimeout(SND.timer);SND.timer=setTimeout(()=>{if(!SND.nodes)return;const ctx=SND.ctx,t=ctx.currentTime;
  if(Math.random()<.7){const s=ctx.createBufferSource();s.buffer=SND.nodes.buf;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800+Math.random()*1500;bp.Q.value=2;
   const g=ctx.createGain();g.gain.value=0;for(let k=0;k<6;k++){g.gain.setValueAtTime(Math.random()*.5,t+k*.07);g.gain.setValueAtTime(0,t+k*.07+.03)}s.connect(bp);bp.connect(g);g.connect(SND.nodes.out);s.start(t,Math.random()*3,.6)}
  else{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(70,t);o.frequency.exponentialRampToValueAtTime(34,t+3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+1.2);g.gain.linearRampToValueAtTime(0,t+3.5);o.connect(g);g.connect(SND.nodes.out);o.start(t);o.stop(t+3.6)}
  sndCrackle()},8000+Math.random()*14000)}
function sndStop(){clearTimeout(SND.timer);if(!SND.nodes)return;const n=SND.nodes,ctx=SND.ctx;n.out.gain.cancelScheduledValues(ctx.currentTime);n.out.gain.linearRampToValueAtTime(0,ctx.currentTime+.8);
 setTimeout(()=>{try{n.wind.stop();n.lfo.stop();n.lfo2.stop();n.o1.stop();n.o2.stop()}catch(e){}n.out.disconnect()},900);SND.nodes=null}
function sndToggle(){SND.on=!SND.on;LS.set('tk.snd',SND.on);SND.on?sndStart():sndStop()}
// браузер разрешает звук только после касания: включаем фон при первом касании, если он был включён раньше
document.addEventListener('pointerdown',()=>{if(SND.on&&!SND.nodes)sndStart()},{passive:true});
