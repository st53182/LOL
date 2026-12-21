// Туманный Компас — пробный бой: один герой, один враг (случайный или выбранный), без экспедиции.
// Герой в бою — копия: опыт, золото, раны и находки в список героев не попадают. Итог боя пишется в короткий журнал.
const SPAR_LANDS=[['valley','Долина'],['desert','Пустыня'],['isles','Острова'],['under','Подземье']];
const sparLandFoes=l=>l==='valley'?VDNG:(MAPS[l]&&MAPS[l].dng)||[];
const sparName=k=>{const F=FOES[k];return F&&(F.name||(DNG[k]&&DNG[k].t))||'Враг'};
const sparBosses=()=>[BOSS,...FOES.map((F,k)=>F.qb&&!F.gen?k:-1).filter(k=>k>=0)];
const SPAR_LOG='tk.spar';
// случайный враг: обычно житель случайной земли, изредка — босс
function sparPick(){if(Math.random()<.15){const b=sparBosses();return{k:b[Math.floor(Math.random()*b.length)],land:'valley'}}
 const L=SPAR_LANDS.map(x=>x[0]).filter(l=>sparLandFoes(l).length),land=L[Math.floor(Math.random()*L.length)],ks=sparLandFoes(land);
 return{k:ks[Math.floor(Math.random()*ks.length)],land}}
const sparLandOf=k=>(SPAR_LANDS.find(([l])=>sparLandFoes(l).includes(k))||['valley'])[0];
function sparStart(k){if(G)return;const h=roster.find(x=>UI.sel.includes(x.id)&&!x.watch)||roster.find(x=>!x.watch);if(!h){toast('Нет свободного героя');return}
 const P=k==null?sparPick():{k,land:sparLandOf(k)};
 UI.sortie=1;try{makeGame([{hero:h}],null,'short')}finally{UI.sortie=0}
 G.sortie=1;G.spar={k:P.k,land:P.land};G.tev=null;G.enc=null;
 if(P.land!=='valley'&&G.maps&&G.maps[P.land]&&G.maps[P.land].cells)setMap(P.land);
 const a=act();a.map=G.cur||'valley';a.pos=a.prev=G.start;
 const i=nbrs(a.pos).find(j=>!['gate'].includes(G.cells[j].t))||nbrs(a.pos)[0];Object.assign(G.cells[i],{t:'danger',k:P.k,done:false});a.pos=i;revealAround(i);
 G.ph={s:'act',noX:0};UI.sheet=null;UI.scr='game';log(h.name+': пробный бой — '+sparName(P.k)+'.');startFight(i,P.k);commit();render()}
// конец пробного боя: экспедиции нет, героя-копию выбрасываем
function sparEnd(res){if(!G||!G.spar)return;const f=G.fight,h=G.heroes[0],S=G.spar;
 const r={res,k:S.k,land:S.land,name:sparName(S.k),hero:h.name,hp:Math.max(0,h.hp),max:hpMax(h),rounds:f&&f.round||0,ph:f&&f.ph===2?2:1,at:Date.now()};
 LS.set(SPAR_LOG,[r,...LS.get(SPAR_LOG,[])].slice(0,12));
 G=null;commit();UI.csel=null;UI.scr='home';UI.htab='spar';UI.sheet={kind:'spar',r};render()}
{const base=fightNext;fightNext=function(more){const f=G&&G.fight;if(G&&G.spar&&f&&f.over){sparEnd(f.over==='win'?'win':'lose');return}return base(more)}}
{const base=fleeFight;fleeFight=function(){const f=G&&G.fight;if(G&&G.spar&&f&&!f.over){sparEnd('flee');return}return base()}}
{const base=endGame;endGame=function(res){if(G&&G.spar){sparEnd('quit');return}return base(res)}}
// сохранённый пробный бой после перезагрузки не выдаём за экспедицию
if(G&&G.spar&&!online()){G=null;commit()}
const SPAR_RES={win:['Победа','g'],lose:['Поражение','bad'],flee:['Отступили',''],quit:['Бой брошен','']};
function sparResHTML(S){const r=S.r,[t,c]=SPAR_RES[r.res]||SPAR_RES.quit;
 return`<div class="tag">Пробный бой</div><h2 class="${c}">${t}</h2>
 <p>Герой: <b>${esc(r.hero)}</b>. Враг: <b>${esc(r.name)}</b>${r.ph===2?' (вторая фаза)':''}. Раундов: ${r.rounds}. Здоровье в конце: ${r.hp} из ${r.max}.</p>
 <p class="small mut">Это проверка боя: опыт, золото и раны в героя не записываются.</p>
 <button class="btn pri" data-a="spargo" style="width:100%">Ещё бой · случайный враг</button>
 <button class="btn" data-a="spargo" data-k="${r.k}" style="width:100%;margin-top:6px">Снова ${esc(r.name)}</button>
 <button class="btn ghost" data-a="sparx" style="width:100%;margin-top:6px">Закрыть</button>`}
{const base=sheetHTML;sheetHTML=function(S){if(S&&S.kind==='spar')return sparResHTML(S);return base(S)}}
// вкладка на главном экране
function sparHTML(roster0,LG){const h=roster.find(x=>UI.sel.includes(x.id))||null,v=UI.sparK==null?'':String(UI.sparK);
 const opt=(k)=>`<option value="${k}" ${v===String(k)?'selected':''}>${esc(sparName(k))}</option>`;
 const groups=SPAR_LANDS.filter(([l])=>sparLandFoes(l).length).map(([l,n])=>`<optgroup label="${n}">${sparLandFoes(l).map(opt).join('')}</optgroup>`).join('')+`<optgroup label="Лабиринты">${FOES.map((F,k)=>k>=DF0&&k<=DMIM?k:-1).filter(k=>k>=0).map(opt).join('')}</optgroup>${[[1,0,'глубина 1–2'],[2,1,'глубина 3–4'],[3,3,'глубина 5–6'],[4,5,'глубина 7 и дальше']].map(([t,h,x])=>`<optgroup label="Хозяева · угроза ${THR[t].r}, ${x}">${DBODY.map((_,b)=>DB0+b*DHOUR.length+h).map(opt).join('')}</optgroup>`).join('')}<optgroup label="Боссы">${sparBosses().map(opt).join('')}</optgroup>`;
 const L=LS.get(SPAR_LOG,[]).slice(0,5);
 return`<p class="small mut">Один герой и один враг — сразу в бой, без карты и экспедиции. Чтобы проверить колоду и врагов: опыт, золото и раны в героя не записываются.</p>${roster0}
 <label class="small mut" for="sparsel" style="display:block;margin-top:10px">Враг</label>
 <select id="sparsel" style="width:100%;min-height:44px;margin-top:4px"><option value="" ${v===''?'selected':''}>Случайный враг</option>${groups}</select>
 ${typeof f3dSwHTML==='function'?f3dSwHTML():''}
 <button class="btn pri hgo" data-a="spargo" ${v!==''?`data-k="${v}"`:''} ${LG||!h?'disabled':''}>${LG?'Сначала закончите текущую экспедицию':h?'В бой · '+esc(h.name):'Отметьте героя'}</button>
 ${L.length?`<div class="small mut" style="margin-top:10px"><b>Последние бои</b><ul class="sparlog">${L.map(r=>`<li>${(SPAR_RES[r.res]||SPAR_RES.quit)[0]} · ${esc(r.hero)} — ${esc(r.name)} · раундов ${r.rounds} · здоровье ${r.hp}/${r.max}</li>`).join('')}</ul></div>`:''}`}
Object.assign(A,{spargo(d){if(localGame()){toast('Сначала закончите текущую экспедицию');return}UI.sheet=null;sparStart(d&&d.k!=null&&d.k!==''?+d.k:null)},
 sparx(){UI.sheet=null}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='sparsel'){UI.sparK=e.target.value===''?null:+e.target.value;render()}});
