// Туманный Компас — Сетевые комнаты: подключение, синхронизация, восстановление.
/* ---------- network ---------- */
const NET_OK=/^https?:$/.test(location.protocol)&&!/(^|\.)claude\.ai$|claudeusercontent\.com$/.test(location.hostname);
const NET={ws:null,pid:LS.get('tk.pid',null),room:null,online:[],status:'off',code:null,want:null,retry:0,timer:null};
if(!NET.pid){NET.pid='p'+rid();LS.set('tk.pid',NET.pid)}
let UI={len:LS.get('tk.len','normal'),zoom:'near',scr:'home',mode:'local',sel:roster.slice(0,2).map(h=>h.id),sheet:null,myHero:LS.get('tk.myhero',null),codeDraft:'',hideEnc:null,finSeen:null};
let G=fixG(LS.get(KG,null));
if(G)UI.scr='game';
const online=()=>UI.mode==='online';
const localGame=()=>online()?fixG(LS.get(KG,null)):G;
const act=()=>G.heroes[G.turn];
const connected=()=>NET.status==='ok'&&!!NET.room;
const myTurn=()=>!online()||(connected()&&act().pid===NET.pid);
const isHost=()=>online()&&NET.room&&NET.room.host===NET.pid;
const strip=h=>({id:h.id,name:h.name,arch:h.arch,color:h.color,stats:{...h.stats},lvl:h.lvl,xp:h.xp,pts:h.pts,gold:h.gold,inv:h.inv.slice(),eq:{...(h.eq||{})},sk:{...(h.sk||{})},skx:{...(h.skx||{})},spts:h.spts||0,kw:(h.kw||[]).slice(),scars:h.scars||0,tal:(h.tal||[]).slice(),bd:h.bd||undefined,pl:h.pl||0,watch:h.watch?1:0,lock:h.lock&&h.lock.length?h.lock.slice():undefined,asl:h.asl?1:undefined,cmp:h.cmp||undefined,chron:h.chron||undefined,title:h.title||undefined,played:(h.played||[]).slice(-100),look:h.look||null,ph:h.ph||null,runs:h.runs,wins:h.wins,dk:h.dk||undefined,db:typeof duDk==='function'&&duDk(h)?1:undefined,b2s:(LS.get('tk.b2s',{})||{})[h.id]||h.b2s||undefined});
const myHero=()=>roster.find(h=>h.id===UI.myHero)||roster.find(h=>UI.sel.includes(h.id))||roster[0];
function saveSnap(){if(NET.room)LS.set('tk.snap',NET.room)}
function commit(start){
 if(!online()){G?LS.set(KG,G):LS.del(KG);return}
 if(!NET.room||!G)return;
 NET.room.G=G;
 if(NET.ws&&NET.ws.readyState===1){NET.ws.send(JSON.stringify({t:'state',v:NET.room.v,G,start:!!start}));NET.room.v++}
 saveSnap()}
function wsSend(m){if(NET.ws&&NET.ws.readyState===1){NET.ws.send(JSON.stringify(m));return true}return false}
function joinMsg(code){const s=LS.get('tk.snap',null),h=myHero();return{t:'join',code,pid:NET.pid,hero:h?strip(h):null,snap:s&&s.code===code?s:null}}
function connect(){
 if(!NET_OK||(NET.ws&&NET.ws.readyState<2))return;
 NET.status=NET.retry?'retry':'connecting';
 let ws;try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)}catch(e){NET.status='off';return}
 NET.ws=ws;
 ws.onopen=()=>{NET.status='ok';NET.retry=0;if(NET.want){ws.send(JSON.stringify(NET.want));NET.want=null}else if(NET.code)ws.send(JSON.stringify(joinMsg(NET.code)));render()};
 ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}onMsg(m)};
 ws.onclose=()=>{if(NET.ws!==ws)return;NET.ws=null;
  if(NET.code||NET.want){NET.status='retry';clearTimeout(NET.timer);NET.timer=setTimeout(connect,Math.min(8000,800*2**NET.retry++))}else NET.status='off';
  if(online())render()};
}
setInterval(()=>wsSend({t:'ping'}),25000);
function goOnline(want){if(!NET_OK){toast('Игра по сети работает на сайте игры');return}
 const h=myHero();if(!h){toast('Сначала создайте героя');return}
 UI.mode='online';UI.scr='room';G=NET.room&&NET.room.code===NET.code?NET.room.G:null;UI.sheet=null;
 if(want){NET.want=want;if(NET.ws&&NET.ws.readyState===1){NET.ws.send(JSON.stringify(want));NET.want=null}else connect()}else connect();
 render()}
function leftRoom(why){NET.room=null;NET.code=null;NET.want=null;LS.del('tk.net');LS.del('tk.snap');
 if(online()){UI.mode='local';G=fixG(LS.get(KG,null));UI.scr='home';UI.sheet=null}
 if(why)toast(why);render()}
function onMsg(m){
 if(m.t==='room'){
  const wasMine=online()&&G&&!G.fin&&connected()&&act().pid===NET.pid,hadGame=NET.room&&NET.room.G&&!NET.room.G.fin;
  NET.room=cleanRoom(m.room);if(!NET.room)return;NET.online=m.online||[];NET.code=m.room.code;LS.set('tk.net',{code:NET.code});saveSnap();
  if(!online()||UI.gen)return;
  G=NET.room.G;
  if(m.conflict)toast('Ход другого игрока пришёл раньше. Карта обновлена.');
  if(G&&G.fin){if(UI.finSeen!==G.seed){handleFin();return}}
  else if(G&&!hadGame&&(UI.scr==='room'||UI.scr==='end')){UI.scr='game';UI.end=null;UI.sheet=null;if(typeof introOpen==='function')introOpen(1);else toast('Хозяин начал новую экспедицию')}
  if(G&&!G.fin&&act().pid===NET.pid&&!wasMine&&UI.scr==='game'){toast('Ваш ход!');turnSignal()}
  if(!G&&UI.scr==='game')UI.scr='room';
  render();if(G&&!G.fin&&UI.scr==='game')showIntro();return}
 if(m.t==='story'){if(NET.room){NET.room.story=cleanStory(m.story);saveSnap()}if(online()&&UI.scr==='game'&&!UI.gen){if(!UI.sheet)render();showIntro()}return}
 if(m.t==='assist'){if(online()&&G&&G.fight)assistApply(m.pid,m.card,m.round);return}
 if(m.t==='dk'){if(online()&&G&&myTurn()&&typeof dkApply==='function')dkApply(m.pid,m.card);return}
 if(m.t==='bond'){if(online()&&G&&!G.fin&&myTurn()){const h=G.heroes.find(x=>x.pid===m.pid);if(h&&Number.isInteger(m.k))bondApply(h.id,m.k)}return}
 if(m.t==='vote'){const V0=NET.votes&&NET.votes.ep===m.ep&&NET.votes.node===m.node?NET.votes:{ep:m.ep,node:m.node,v:{}};V0.v[m.pid]=m.k;NET.votes=V0;if(online()&&G&&G.enc&&UI.scr==='game')render();return}
 if(m.t==='online'){NET.online=m.online||[];if(online()&&!UI.sheet)render();return}
 if(m.t==='ack'){if(NET.room)NET.room.v=m.v;saveSnap();return}
 if(m.t==='error'){toast(m.why||'Ошибка сервера');if(m.op==='join'||m.op==='create'){if(!NET.room||NET.room.code!==NET.code||m.op==='create')leftRoom()}return}
 if(m.t==='left'){leftRoom();return}
 if(m.t==='kicked'){leftRoom(m.why);return}
}

