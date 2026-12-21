// Туманный Компас — «Пробный бой»: каких врагов можно выбрать. Сам бой и вкладка — в battle-ui.js.
const SPAR_LANDS=[['valley','Долина'],['desert','Пустыня'],['isles','Острова'],['under','Подземье']];
const sparLandFoes=l=>l==='valley'?VDNG:(MAPS[l]&&MAPS[l].dng)||[];
const sparName=k=>{const F=FOES[k];return F&&(F.name||(DNG[k]&&DNG[k].t))||'Враг'};
const sparBosses=()=>[BOSS,...FOES.map((F,k)=>F.qb&&!F.gen?k:-1).filter(k=>k>=0)];
// случайный враг: обычно житель случайной земли, изредка — босс
function sparPick(){if(Math.random()<.15){const b=sparBosses();return{k:b[Math.floor(Math.random()*b.length)],land:'valley'}}
 const L=SPAR_LANDS.map(x=>x[0]).filter(l=>sparLandFoes(l).length),land=L[Math.floor(Math.random()*L.length)],ks=sparLandFoes(land);
 return{k:ks[Math.floor(Math.random()*ks.length)],land}}
// раньше пробный бой шёл отдельной экспедицией; сохранённый такой бой не выдаём за настоящую
if(G&&G.spar&&!online()){G=null;commit()}
// список врагов
function sparHTML(){if(typeof THR==='undefined')return'';// threat.js ещё не загрузился: экран нарисуется снова, когда всё будет готово
 const v=UI.sparK==null?'':String(UI.sparK),opt=k=>`<option value="${k}" ${v===String(k)?'selected':''}>${esc(sparName(k))}</option>`;
 const groups=SPAR_LANDS.filter(([l])=>sparLandFoes(l).length).map(([l,n])=>`<optgroup label="${n}">${sparLandFoes(l).map(opt).join('')}</optgroup>`).join('')+`<optgroup label="Лабиринты">${FOES.map((F,k)=>k>=DF0&&k<=DMIM?k:-1).filter(k=>k>=0).map(opt).join('')}</optgroup>${[[1,0,'глубина 1–2'],[2,1,'глубина 3–4'],[3,3,'глубина 5–6'],[4,5,'глубина 7 и дальше']].map(([t,h,x])=>`<optgroup label="Хозяева · угроза ${THR[t].r}, ${x}">${DBODY.map((_,b)=>DB0+b*DHOUR.length+h).map(opt).join('')}</optgroup>`).join('')}<optgroup label="Боссы кампании">${sparBosses().map(opt).join('')}</optgroup>`;
 return`<select id="sparsel" style="width:100%;min-height:44px;margin-top:4px"><option value="" ${v===''?'selected':''}>Случайный враг</option>${groups}</select>`}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='sparsel'){UI.sparK=e.target.value===''?null:+e.target.value;render()}});
