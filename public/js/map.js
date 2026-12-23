// Туманный Компас — Нарисованная карта, камера и перетаскивание.
/* ---------- нарисованная карта ---------- */
const TT=120,MG=46,BW=W*TT+2*MG,BH=H*TT+2*MG;
const PAINT=['#3c7150','#839f48','#7b7786','#b8935f','#56693f','#2f6e95','#857d6e','#d1a865','#1f6f8c'];
const MF={airship:'#2f6f8f',sub:'#1f4f7a',trade:'#8a6a1e',obs:'#2f6f8f',beacon:'#b8562a',dialog:'#1d7a70',riddle:'#a77a16',dig:'#7d5229',art:'#5e43a3',danger:'#a8361f',event:'#355a8a'};
const f1=n=>Math.round(n*10)/10;
const ROSE_IN=ROSE.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
let TCACHE={seed:null,s:''};
const peak=(px,py,w,h)=>{const a=`${f1(px)} ${f1(py-h)}`,l=`${f1(px-w/2)} ${f1(py)}`,m=`${f1(px+w*.06)} ${f1(py)}`,r=`${f1(px+w/2)} ${f1(py)}`;
 return`<ellipse cx="${f1(px+w*.18)}" cy="${f1(py)}" rx="${f1(w*.55)}" ry="${f1(w*.1)}" fill="#000" opacity=".25"/><path d="M${a}L${l}L${m}Z" fill="#a29dab"/><path d="M${a}L${m}L${r}Z" fill="#5f5b69"/>`+
 `<path d="M${a}L${f1(px-w*.17)} ${f1(py-h*.66)}L${f1(px-w*.06)} ${f1(py-h*.58)}L${f1(px+w*.03)} ${f1(py-h*.7)}L${f1(px+w*.15)} ${f1(py-h*.62)}Z" fill="#f1f4f5"/>`};
const tree=(px,py,sc,pine)=>`<ellipse cx="${f1(px+7*sc)}" cy="${f1(py)}" rx="${f1(13*sc)}" ry="${f1(4*sc)}" fill="#000" opacity=".28"/>`+
 (pine?`<use href="#t-pine" x="${f1(px-15*sc)}" y="${f1(py-42*sc)}" width="${f1(30*sc)}" height="${f1(44*sc)}"/>`:`<use href="#t-oak" x="${f1(px-17*sc)}" y="${f1(py-38*sc)}" width="${f1(34*sc)}" height="${f1(40*sc)}"/>`);
function deco(tr,X,Y,r,R){let s='';const P=(a,b,c,d)=>[X+r(a,b),Y+r(c,d)];
 if(tr===0){const ts=[];for(let k=0,n=7+Math.floor(R()*4);k<n;k++)ts.push([...P(12,108,24,112),r(.8,1.25),R()<.65]);ts.sort((a,b)=>a[1]-b[1]);
  ts.forEach(([x,y,sc,p])=>s+=tree(x,y,sc,p))}
 else if(tr===1){for(let k=0;k<9;k++){const[x,y]=P(8,112,10,112);s+=`<path d="M${f1(x)} ${f1(y)}l-3 -7M${f1(x)} ${f1(y)}v-9M${f1(x)} ${f1(y)}l3 -7" stroke="#5f7d31" stroke-width="2" stroke-linecap="round"/>`}
  const fc=['#f4e27a','#ffffff','#ff9ab0','#d9c2ff'];for(let k=0;k<10;k++){const[x,y]=P(8,112,8,112);s+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="2.3" fill="${fc[Math.floor(R()*4)]}"/>`}
  if(R()<.35){const[x,y]=P(25,95,40,100);s+=tree(x,y,.8,false)}}
 else if(tr===2){const ps=[];for(let k=0,n=2+Math.floor(R()*2);k<n;k++)ps.push([X+r(26,94),Y+r(62,114),r(48,78),r(42,74)]);ps.sort((a,b)=>a[1]-b[1]);ps.forEach(p=>s+=peak(...p))}
 else if(tr===3){for(let k=0;k<3;k++){const[x,y]=P(10,80,20,110);s+=`<path d="M${f1(x)} ${f1(y)}q14 -9 30 0" fill="none" stroke="#d8b67e" stroke-width="3" opacity=".7" stroke-linecap="round"/>`}
  for(let k=0;k<2;k++){const[x,y]=P(15,90,15,100);s+=`<path d="M${f1(x)} ${f1(y)}l7 4l-2 7l8 3" fill="none" stroke="#6e5233" stroke-width="1.6"/>`}
  for(let k=0;k<3;k++){const[x,y]=P(12,108,14,110),w=r(5,10);s+=`<ellipse cx="${f1(x+2)}" cy="${f1(y+2)}" rx="${f1(w)}" ry="${f1(w*.55)}" fill="#000" opacity=".22"/><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(w)}" ry="${f1(w*.6)}" fill="#8b7155"/><ellipse cx="${f1(x-w*.3)}" cy="${f1(y-w*.2)}" rx="${f1(w*.4)}" ry="${f1(w*.25)}" fill="#c4a37a"/>`}
  if(R()<.35){const[x,y]=P(30,90,50,100);s+=`<path d="M${f1(x)} ${f1(y)}v-22m0 8l-9 -8m9 3l8 -9" stroke="#5a4129" stroke-width="3" fill="none" stroke-linecap="round"/>`}}
 else if(tr===4){for(let k=0;k<3;k++){const[x,y]=P(18,102,18,104);s+=`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r(12,22))}" ry="${f1(r(6,10))}" fill="#3a5a55" stroke="#728c58" stroke-width="2"/>`}
  for(let k=0;k<4;k++){const[x,y]=P(10,110,20,112);s+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="4" fill="#6f9a4a"/>`}
  for(let k=0;k<4;k++){const[x,y]=P(10,110,26,112);s+=`<path d="M${f1(x)} ${f1(y)}v-14M${f1(x+4)} ${f1(y)}v-10M${f1(x-4)} ${f1(y)}v-9" stroke="#2f3f22" stroke-width="2" stroke-linecap="round"/><ellipse cx="${f1(x)}" cy="${f1(y-15)}" rx="2" ry="4" fill="#6b4a2a"/>`}}
 else if(tr===5){for(let k=0;k<6;k++){const[x,y]=P(12,96,14,108);s+=`<path d="M${f1(x)} ${f1(y)}q5 -4 10 0q5 -4 10 0" fill="none" stroke="#9ad2ec" stroke-width="2" opacity=".55" stroke-linecap="round"/>`}
  for(let k=0;k<3;k++){const[x,y]=P(10,110,10,110);s+=`<path d="M${f1(x)} ${f1(y-3)}v6M${f1(x-3)} ${f1(y)}h6" stroke="#e8f7ff" stroke-width="1.5" opacity=".7"/>`}}
 else{for(let k=0;k<6;k++){const[x,y]=P(6,96,6,100);s+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(r(14,22))}" height="${f1(r(9,14))}" rx="2" fill="#a59c8d" stroke="#5f584e" stroke-width="1.2" transform="rotate(${f1(r(-12,12))} ${f1(x)} ${f1(y)})"/>`}
  const cs=[];for(let k=0,n=2+Math.floor(R()*2);k<n;k++)cs.push([X+r(20,100),Y+r(48,110),r(16,38)]);cs.sort((a,b)=>a[1]-b[1]);
  cs.forEach(([x,y,h])=>s+=`<ellipse cx="${f1(x+6)}" cy="${f1(y)}" rx="13" ry="4" fill="#000" opacity=".3"/><rect x="${f1(x-8)}" y="${f1(y-h)}" width="11" height="${f1(h)}" fill="#ddd4c4"/><rect x="${f1(x+3)}" y="${f1(y-h)}" width="6" height="${f1(h)}" fill="#a99f90"/><path d="M${f1(x-9)} ${f1(y-h)}l5 -5l4 4l4 -6l4 7z" fill="#c9bfae"/>`);
  for(let k=0;k<4;k++){const[x,y]=P(10,110,10,110);s+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="3" fill="#4f7a3a"/>`}}
 return s}
function paintTerrain(){
 const mk=G.seed+':'+(G.cur||'valley');if(TCACHE.seed===mk)return TCACHE.s;
 const R=mulberry((G.seed^0x5bd1e995^((G.cur||'valley').length*7919))>>>0),r=(a,b)=>a+R()*(b-a);
 let s=`<rect width="${BW}" height="${BH}" fill="#143847"/>`;
 for(let k=0;k<90;k++){const x=r(0,BW),y=r(0,BH);if(x>MG-26&&x<BW-MG+6&&y>MG-12&&y<BH-MG+6)continue;s+=`<path d="M${f1(x)} ${f1(y)}q5 -5 10 0q5 -5 10 0" fill="none" stroke="#2c6782" stroke-width="2" stroke-linecap="round"/>`}
 G.cells.forEach((c,i)=>{const[x,y]=xy(i);s+=`<rect x="${MG+x*TT}" y="${MG+y*TT}" width="${TT}" height="${TT}" fill="${PAINT[c.tr]}"/>`});
 G.cells.forEach((c,i)=>{const[x,y]=xy(i),X=MG+x*TT,Y=MG+y*TT;for(let k=0;k<5;k++)s+=`<ellipse cx="${f1(X+r(12,108))}" cy="${f1(Y+r(12,108))}" rx="${f1(r(12,30))}" ry="${f1(r(6,16))}" fill="${R()<.5?'#fff':'#000'}" opacity="${r(.03,.07).toFixed(3)}"/>`});
 G.cells.forEach((c,i)=>{if(c.tr!==5)return;const[x,y]=xy(i),X=MG+x*TT,Y=MG+y*TT,sand='#d3bb83';
  if(y>0&&G.cells[at(x,y-1)].tr!==5)s+=`<rect x="${X}" y="${Y}" width="${TT}" height="8" fill="${sand}"/>`;
  if(y<H-1&&G.cells[at(x,y+1)].tr!==5)s+=`<rect x="${X}" y="${Y+TT-8}" width="${TT}" height="8" fill="${sand}"/>`;
  if(x>0&&G.cells[at(x-1,y)].tr!==5)s+=`<rect x="${X}" y="${Y}" width="8" height="${TT}" fill="${sand}"/>`;
  if(x<W-1&&G.cells[at(x+1,y)].tr!==5)s+=`<rect x="${X+TT-8}" y="${Y}" width="8" height="${TT}" fill="${sand}"/>`});
 G.cells.forEach((c,i)=>{const[x,y]=xy(i);s+=deco(c.tr,MG+x*TT,MG+y*TT,r,R)});
 G.cells.forEach((c,i)=>{const[x,y]=xy(i);s+=`<image href="${AP}${tileArt(c,i)}.webp" x="${MG+x*TT}" y="${MG+y*TT}" width="${TT}" height="${TT}" preserveAspectRatio="xMidYMid slice"/>`});
 // цельная карта земли поверх тайлов (тайлы остаются запасным вариантом, если картинка не загрузится)
 s+=`<image href="${AP}map-${G.cur||'valley'}.webp" x="${MG}" y="${MG}" width="${W*TT}" height="${H*TT}" preserveAspectRatio="none"/>`;
 let g='';for(let x=1;x<W;x++)g+=`M${MG+x*TT} ${MG}V${MG+H*TT}`;for(let y=1;y<H;y++)g+=`M${MG} ${MG+y*TT}H${MG+W*TT}`;
 s+=`<path d="${g}" stroke="#0b1210" stroke-opacity=".35" stroke-width="2" fill="none"/><path d="${g}" stroke="#f3e6c0" stroke-opacity=".12" stroke-width="1" transform="translate(1.5 1.5)" fill="none"/>`;
 s+=`<rect x="${MG-4}" y="${MG-4}" width="${W*TT+8}" height="${H*TT+8}" fill="none" stroke="#0b1a20" stroke-width="7"/><rect x="${MG-11}" y="${MG-11}" width="${W*TT+22}" height="${H*TT+22}" fill="none" stroke="#d9c48a" stroke-width="1.5" opacity=".75"/>`;
 s+=`<svg x="${BW-86}" y="${BH-86}" width="80" height="80" viewBox="0 0 200 200">${ROSE_IN}</svg>`;
 TCACHE={seed:mk,s};return s}
const med=(cx,cy,face,icon,ink,rr=25)=>`<ellipse cx="${cx+3}" cy="${cy+rr+4}" rx="${rr}" ry="${f1(rr*.3)}" fill="#000" opacity=".35"/><circle cx="${cx}" cy="${cy}" r="${rr+3}" fill="#1a1410"/><circle cx="${cx}" cy="${cy}" r="${rr}" fill="#efe6cf"/><circle cx="${cx}" cy="${cy}" r="${rr-4}" fill="${face}"/><path d="M${cx-rr+7} ${cy-3}a${rr-7} ${rr-7} 0 0 1 ${2*rr-14} 0" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3"/><use href="#${icon}" x="${f1(cx-rr*.62)}" y="${f1(cy-rr*.62)}" width="${f1(rr*1.24)}" height="${f1(rr*1.24)}" style="color:${ink}"/>`;
const flag=(x,y,qc,letter)=>`<path d="M${x} ${y+30}V${y}" stroke="#3a2a1a" stroke-width="2.5"/><path d="M${x+1} ${y}h22l-6 7.5l6 7.5h-22z" fill="${qc}" stroke="#1a1410" stroke-width="1.5"/><text x="${x+10}" y="${y+12}" text-anchor="middle" font-family="Alegreya Sans,sans-serif" font-weight="700" font-size="12" fill="#1a1410">${letter}</text>`;
function markerSVG(c,X,Y){const cx=X+TT/2,cy=Y+TT/2+2;
 c={...c,t:shownT(c)};
 if(c.t==='none')return c.woke&&!c.done?`<circle cx="${cx}" cy="${cy}" r="30" fill="none" stroke="#f2c14e" stroke-width="4" stroke-dasharray="6 6" class="wake"/>`:'';
 if(c.t==='start')return med(X+TT-24,Y+24,'#3d5f8f','i-start','#ffffff',15);
 if(c.t==='camp')return med(X+TT-24,Y+24,'#9a5a22','i-camp','#ffffff',15);
 if(c.t==='gate'){let sl='';const nd=needS();Array.from({length:nd},(_,k)=>k).forEach(k=>{const x=cx-(nd-1)*13+k*26,y=Y+20;sl+=`<path d="M${x} ${y-9}l9 9l-9 9l-9 -9z" fill="${k<G.seals?'#f2c14e':'#1c1812'}" stroke="#f3e6c0" stroke-width="2"/>`});
  return(G.seals>=needS()?`<circle cx="${cx}" cy="${cy+6}" r="44" fill="url(#g-portal)" opacity=".55"/>`:'')+sl}
 if(c.t==='qs'){const q=G.quests[c.q],qc=QT[q.tpl].c;
  if(q.step<0)return`<path d="M${cx-14} ${cy-14}l28 28M${cx+14} ${cy-14}l-28 28" stroke="#5b1f12" stroke-width="7" stroke-linecap="round" opacity=".55"/>`;
  return`<path d="M${cx-16} ${cy-16}l32 32M${cx+16} ${cy-16}l-32 32" stroke="#1a1410" stroke-width="11" stroke-linecap="round" opacity="${c.done?.4:.9}"/><path d="M${cx-16} ${cy-16}l32 32M${cx+16} ${cy-16}l-32 32" stroke="${qc}" stroke-width="6" stroke-linecap="round" opacity="${c.done?.45:1}"/>`+(c.done?'':flag(cx+20,cy-46,qc,QL[c.q]))}
 if(c.t==='qg'){const q=G.quests[c.q],qc=QT[q.tpl].c;if(q.done)return med(cx,cy,'#59606a','i-check','#e8eee9',18);
  return med(cx,cy,qc,'i-quest','#1a1410')+flag(cx+22,cy-50,qc,QL[c.q])}
 if(c.done)return med(cx,cy,'#59606a','i-check','#e8eee9',17);
 return med(cx,cy,MF[c.t]||'#355a8a',TY[c.t][1],'#ffffff')}
// фишка героя на карте — его портрет (или картинка призвания, пока портрета нет)
const tokSrc=h=>{if(h.ph)return'/api/portrait/'+h.ph;const r=h.pt?h:roster.find(x=>x.id===h.id&&x.pt);return r&&r.pt||AP+'arch-'+h.arch+'.webp'};
function dynSVG(h,mine){
 let fog='',clouds='',hl='',mk='',tk='',hit='';
 const reach=new Set(mine&&canStep()?reachOf(h):[]),last=UI.lastPos||{},now={};
 G.cells.forEach((c,i)=>{const[x,y]=xy(i),X=MG+x*TT,Y=MG+y*TT;
  if(!c.rev){const R=mulberry((G.seed+i*7919)>>>0),cx=X+TT/2,cy=Y+TT/2;
   fog+=`<rect x="${X}" y="${Y}" width="${TT}" height="${TT}" fill="#10181d"/><rect x="${X+3}" y="${Y+5}" width="${TT-6}" height="${TT-6}" rx="10" fill="#0a1013"/><rect x="${X+3}" y="${Y+2}" width="${TT-6}" height="${TT-6}" rx="10" fill="#243540"/><path d="M${X+13} ${Y+TT-12}V${Y+14}a10 10 0 0 1 2 -2H${X+TT-14}" fill="none" stroke="#3b5563" stroke-width="2"/>`+
    `<g transform="translate(${cx} ${cy}) rotate(${Math.floor(R()*4)*90})"><path d="M0 -26L6 -6L26 0L6 6L0 26L-6 6L-26 0L-6 -6Z" fill="#2c414d"/><path d="M0 -26L6 -6L0 0ZM26 0L6 6L0 0ZM0 26L-6 6L0 0ZM-26 0L-6 -6L0 0Z" fill="#1d2c35"/><circle r="34" fill="none" stroke="#2c414d" stroke-width="1.5" stroke-dasharray="2 5"/></g>`;
   if(R()<.55){const y0=Y+24+R()*(TT-48),a=R()*16-8;clouds+=`<path d="M${f1(X-22)} ${f1(y0)}c${f1(30+R()*20)} ${f1(a-10)} ${f1(70+R()*20)} ${f1(a+10)} ${TT+44} ${f1(a)}" fill="none" stroke="#d3e1e4" stroke-width="${f1(16+R()*12)}" stroke-linecap="round" opacity="${(.04+R()*.04).toFixed(3)}"/>`}}
  else mk+=markerSVG(c,X,Y);
  if(c.rev&&c.roam)mk+=`<g class="roam"><circle cx="${X+TT/2}" cy="${Y+TT/2+2}" r="38" fill="none" stroke="#ff5a3c" stroke-width="3" stroke-dasharray="10 6" class="wake"/><circle cx="${X+TT-24}" cy="${Y+TT-24}" r="17" fill="#8a2414" stroke="#ffe6dc" stroke-width="2"/><use href="#i-danger" x="${X+TT-36}" y="${Y+TT-36}" width="24" height="24" fill="#ffe6dc" color="#ffe6dc"/></g>`;
  if(c.rev&&c.lair&&!c.done&&c.t==='danger'&&!(c.wk&&!awake(c)))mk+=`<g class="lair"><circle cx="${X+TT/2}" cy="${Y+TT/2+2}" r="41" fill="none" stroke="#ff5a3c" stroke-width="4"/><circle cx="${X+TT/2}" cy="${Y+TT/2+2}" r="47" fill="none" stroke="#ff5a3c" stroke-width="1.5" stroke-dasharray="4 6"/><rect x="${X+TT-44}" y="${Y+6}" width="38" height="20" rx="6" fill="#7a1d12"/><text x="${X+TT-25}" y="${Y+20.5}" text-anchor="middle" font-size="13">☠</text></g>`;
  if(c.rev&&c.woke&&!c.done&&shownT(c)!=='none')mk+=`<circle cx="${X+TT/2}" cy="${Y+TT/2+2}" r="40" fill="none" stroke="#f2c14e" stroke-width="4" stroke-dasharray="6 6" class="wake"/>`;
  mk+=`<g opacity="${c.rev?1:.45}"><rect x="${X+6}" y="${Y+6}" width="30" height="20" rx="5" fill="${c.rev?'#f3ecdb':'#3b5563'}" stroke="#1a1410" stroke-width="1.5"/><text x="${X+21}" y="${Y+20.5}" text-anchor="middle" font-family="Alegreya Sans,sans-serif" font-weight="700" font-size="13" fill="${c.rev?'#1a1410':'#cfe0e6'}">${c.n||i+1}</text></g>`;
  if(UI.peek===i)hl+=`<rect x="${X+3}" y="${Y+3}" width="${TT-6}" height="${TT-6}" rx="13" fill="none" stroke="#fff" stroke-width="5"/>`;
  if(reach.has(i))hl+=`<rect class="rch" x="${X+5}" y="${Y+5}" width="${TT-10}" height="${TT-10}" rx="12" fill="${col(h.color)}" fill-opacity=".16" stroke="${col(h.color)}" stroke-width="3" stroke-dasharray="10 7"/>`;
  const lab='Место '+num(i)+'. '+(c.rev?TER[c.tr].n+', '+TY[shownT(c)][0]+(c.done&&!['start','camp','gate'].includes(c.t)?', исследовано':''):'Туман');
  hit+=`<rect class="hit" x="${X}" y="${Y}" width="${TT}" height="${TT}" fill="transparent" data-a="cell" data-i="${i}" tabindex="0" role="button" aria-label="${esc(lab+(reach.has(i)?'. Можно пойти':''))}"/>`});
 let labels='';const sty=inValley()&&STORY();if(sty&&sty.regions.length)regionsOf().forEach(r=>{const nm=(sty.regions.find(x=>x.id===r.id)||{}).name;if(!nm||!r.cells.some(i=>G.cells[i].rev))return;let sx=0,sy=0;r.cells.forEach(i=>{const[x,y]=xy(i);sx+=MG+x*TT+TT/2;sy+=MG+y*TT+TT/2});
  // подпись области: над ближайшей к центру клеткой, между номером и значком, и не выходит за край карты
  const cx0=sx/r.cells.length,cy0=sy/r.cells.length;let best=r.cells[0],bd=1e9;r.cells.forEach(i=>{const[x,y]=xy(i),d=(MG+x*TT+TT/2-cx0)**2+(MG+y*TT+TT/2-cy0)**2;if(d<bd){bd=d;best=i}});
  const[bx,by]=xy(best),wl=nm.length*8.6+10,lx=Math.min(Math.max(MG+bx*TT+TT/2,MG+wl/2+4),MG+W*TT-wl/2-4),ly=MG+by*TT+TT-6;
  labels+=`<text x="${f1(lx)}" y="${f1(ly)}" text-anchor="middle" font-family="Alegreya SC,Georgia,serif" font-weight="700" font-size="16" fill="#f7efd9" stroke="#1a1410" stroke-width="4" paint-order="stroke" stroke-linejoin="round" opacity=".88" pointer-events="none">${esc(nm)}</text>`});
 const by={};G.heroes.filter(here).forEach(x=>(by[x.pos]=by[x.pos]||[]).push(x));
 const OFF={1:[30],2:[-30,30],3:[-34,0,34],4:[-39,-13,13,39]};
 for(const p in by){const list=by[p],[x,y]=xy(+p),X=MG+x*TT,Y=MG+y*TT;
  list.forEach((x2,k)=>{const tx=X+TT/2+OFF[Math.min(list.length,4)][k%4],ty=Y+TT-9,on=x2===h,drop=last[x2.id]!==undefined&&last[x2.id]!==x2.pos;now[x2.id]=x2.pos;
   tk+=`<g transform="translate(${f1(tx)} ${f1(ty)})"><g class="${drop?'drop':''}"><ellipse rx="17" ry="5" fill="#000" opacity=".45"/>${on?'<ellipse class="ring" rx="23" ry="7.5" fill="none" stroke="#fff" stroke-width="3"/>':''}<path d="M-8 -7L0 2L8 -7Z" fill="${col(x2.color)}"/><circle cy="-30" r="25" fill="${col(x2.color)}" stroke="#10161a" stroke-width="2"/><clipPath id="tkc${k}_${esc(x2.id)}"><circle cy="-30" r="21.5"/></clipPath><circle cy="-30" r="21.5" fill="#1a2328"/><image href="${esc(tokSrc(x2))}" x="-22" y="-52" width="44" height="44" preserveAspectRatio="xMidYMin slice" clip-path="url(#tkc${k}_${esc(x2.id)})"/><title>${esc(x2.name)}</title></g></g>`})}
 UI.lastPos=now;
 return fog+`<g>${clouds}</g>`+mk+labels+hl+tk+hit}
function sizeMap(){const vp=$('#vp'),svg=$('#map');if(!vp||!svg)return;const w=vp.clientWidth,h=vp.clientHeight;if(!w||!h)return;
 let sc;if(UI.zoom==='all')sc=Math.min(w/BW,h/BH);else sc=Math.max(96,Math.min(160,Math.round(Math.min(w,h*1.1)/3.3)))/TT;
 const nw=Math.round(BW*sc),nh=Math.round(BH*sc),ow=+svg.getAttribute('width')||nw,oh=+svg.getAttribute('height')||nh;
 if(ow!==nw||!svg.dataset.sized){const fx=(vp.scrollLeft+w/2)/ow,fy=(vp.scrollTop+h/2)/oh;svg.setAttribute('width',nw);svg.setAttribute('height',nh);svg.dataset.sized=1;vp.scrollLeft=fx*nw-w/2;vp.scrollTop=fy*nh-h/2}
 UI.sc=sc}
function centerOn(i,behavior){const vp=$('#vp'),svg=$('#map');if(!vp||!svg)return;const[x,y]=xy(i),sc=UI.sc||1,vr=vp.getBoundingClientRect(),sr=svg.getBoundingClientRect();
 const px=sr.left-vr.left+vp.scrollLeft+(MG+x*TT+TT/2)*sc,py=sr.top-vr.top+vp.scrollTop+(MG+y*TT+TT/2)*sc;
 vp.scrollTo({left:px-vp.clientWidth/2,top:py-vp.clientHeight/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':behavior})}
function camera(force){const h=act(),key=G.seed+':'+G.turn+':'+h.pos+':'+UI.zoom;if(!force&&UI.camKey===key)return;const first=!UI.camKey||!UI.camKey.startsWith(G.seed+':');UI.camKey=key;centerOn(h.pos,first?'auto':'smooth')}
function renderGame(){
 const h=act(),mine=myTurn(),c=G.cells[h.pos];
 if(!$('#game')){
  $('#app').innerHTML=`<div class="game" id="game"><div class="top" id="gtop"></div><div class="stage" id="stage"><div class="vp" id="vp"><svg id="map" viewBox="0 0 ${BW} ${BH}" role="group" aria-label="Карта экспедиции"><g id="terr"></g><g id="dyn"></g></svg></div><div class="mapctl" id="mapctl"></div><div id="peekw"></div></div><div class="dock" id="dock"></div></div>`;
  ro.disconnect();ro.observe($('#stage'));UI.camKey=null;UI.lastPos=null;
  if(!LS.get('tk.panhint',0)){LS.set('tk.panhint',1);setTimeout(()=>toast('Карту можно двигать пальцем'),900)}}
 const map=$('#map');
 const mkey=G.seed+':'+(G.cur||'valley');if(map.dataset.seed!==mkey){$('#terr').innerHTML=paintTerrain();map.dataset.seed=mkey;UI.lastPos=null;UI.camKey=null}
 $('#dyn').innerHTML=dynSVG(h,mine);
 const away=online()&&!NET.online.includes(h.pid);
 const stats=ST.map(s=>{const b=bonus(h,s)[0];return`<div class="st"><b>${h.stats[s]}</b>${b?`<sup>+${b}</sup>`:''}<div>${SS[s]}</div></div>`}).join('');
 let ctl;
 const ph=phase();
 if(mine&&G.tev)ctl=`<button class="btn pri" data-a="showenc">Событие дня</button>`;
 else if(mine&&ph==='move')ctl=`<button class="btn" data-a="stay">Остаться здесь</button><button class="btn" data-a="rest">Отдохнуть +2</button>${roleBtn(h)}`;
 else if(mine&&ph==='done')ctl=`<button class="btn pri" data-a="endturn">Закончить ход</button>`;
 else if(mine&&ph==='extra')ctl=`<button class="btn" data-a="xback">Не идти дальше</button>`;
 else if(mine)ctl=`${canExplore(c)?`<button class="btn pri" data-a="retry">${esc(exploreLabel(c))}</button>`:''}${G.ph&&G.ph.noX?'':'<button class="btn" data-a="xstep">Ещё шаг</button>'}${h.title&&TITLES[h.title]?`<button class="btn" data-a="titleact">${esc(TITLES[h.title].act)}</button>`:''}${roleBtn(h)}<button class="btn" data-a="rest">Отдохнуть</button><button class="btn" data-a="endturn">Закончить ход</button>`;
 else ctl=`${online()&&G.heroes.some(x=>x.pid===NET.pid)?'<button class="btn" data-a="mybag">Мой герой</button>':''}<span class="waitline">${online()&&NET.status!=='ok'?'Нет связи, переподключаемся…':'Ходит '+esc(h.name)+(away?', не в сети':'')+'. Ждём…'}</span>${away&&connected()?'<button class="btn" data-a="skip">Пропустить ход</button>':''}${(G.enc&&UI.hideEnc===encKey())||(G.fight&&UI.hideFight===fightKey())||(G.tev&&UI.hideTev===tevKey())?'<button class="btn" data-a="showenc">Что там?</button>':''}`;
 const party=G.heroes.length>1?`<div class="party">${G.heroes.filter(x=>x!==h).map(x=>`<div class="tok ${online()&&!NET.online.includes(x.pid)?'off':''} ${online()&&x.pid===NET.pid?'me':''}" style="--hc:${col(x.color)}" title="${esc(x.name)}${here(x)?'':' — '+esc(mapName(x.map))}">${esc(x.name[0])}${pimg(x)}<i><b style="width:${Math.round(x.hp/hpMax(x)*100)}%"></b></i></div>`).join('')}</div>`:'';
 const hint=mine?(online()?'Ваш ход, '+h.name+'. ':'Ходит '+h.name+'. ')+phaseHint(h):'Ходит '+h.name+'.';
 $('#gtop').innerHTML=`<button class="btn ghost" data-a="menu">Меню</button><div class="disp">${esc(mapName(G.cur))}${online()?' · комната '+esc(NET.code||''):''}</div>
 <div class="day ${G.day>G.maxDay?'late':''}" title="${esc(LENS[lenOf(G)].n)} экспедиция: ориентир — ${G.maxDay} дней">День <b>${G.day}</b><span class="small"> · цель ${G.maxDay}</span></div><div class="seals" aria-label="Печати: ${G.seals} из ${needS()}">${Array.from({length:needS()},(_,k)=>k).map(k=>`<span class="seal ${k<G.seals?'on':''}"></span>`).join('')}</div>${typeof ftChip==='function'?ftChip():''}`;
 if(UI.peekTurn!==G.day+':'+G.turn){UI.peek=null;UI.peekTurn=G.day+':'+G.turn}
 $('#peekw').innerHTML=peekHTML()||phaseTip();
 $('#mapctl').innerHTML=`<button class="btn" data-a="zoom">${UI.zoom==='all'?'Ближе':'Вся карта'}</button><button class="btn" data-a="cam">К герою</button><button class="btn" data-a="notebook">Блокнот${(G.rum||[]).filter(r=>typeof rumOpen==='function'&&rumOpen(r)&&r.d===G.day).length?' •':''}</button>`;
 $('#dock').innerHTML=`<div class="who" style="--hc:${col(h.color)}">${tok(h)}<div><div class="nm">${esc(h.name)} <span>${ARCH[h.arch].n} · ур. ${h.lvl}${online()&&h.pid===NET.pid?' · вы':''}</span></div>
 <div class="hp"><i style="width:${Math.round(h.hp/hpMax(h)*100)}%"></i></div><div class="small mut">Здоровье ${h.hp} из ${hpMax(h)}${comps().length?' · с вами: '+comps().map(k=>esc(COMP[k].n.split(',')[0])).join(', '):''}</div>${meterHTML(h)}</div><div class="gold">${h.gold} зол.<br>${iniDots(h)}</div></div>
 <div class="stats">${stats}<button class="btn" data-a="bag">Вещи</button>${typeof dkMyBtn==='function'?dkMyBtn():''}</div>
 ${phaseBar()}<div class="ctl">${ctl}${party}</div>
 <ul class="log">${[hint,...G.log].slice(0,10).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
 sizeMap();camera()}
function fit(){if(!$('#map'))return;sizeMap();camera()}
const ro=new ResizeObserver(fit);
/* перетаскивание карты мышью; на телефоне карта прокручивается пальцем сама */
{let down=false,moved=false,sx=0,sy=0,sl=0,st=0;
 document.addEventListener('pointerdown',e=>{const vp=e.target.closest&&e.target.closest('#vp');if(!vp||e.pointerType!=='mouse'||e.button!==0)return;down=true;moved=false;sx=e.clientX;sy=e.clientY;sl=vp.scrollLeft;st=vp.scrollTop});
 window.addEventListener('pointermove',e=>{if(!down)return;const vp=$('#vp');if(!vp){down=false;return}const dx=e.clientX-sx,dy=e.clientY-sy;if(!moved&&Math.hypot(dx,dy)>6){moved=true;vp.classList.add('drag')}if(moved){vp.scrollLeft=sl-dx;vp.scrollTop=st-dy}});
 window.addEventListener('pointerup',()=>{if(!down)return;down=false;$('#vp')?.classList.remove('drag');if(moved)setTimeout(()=>moved=false,0)});
 document.addEventListener('click',e=>{if(moved&&e.target.closest&&e.target.closest('#vp')){e.stopPropagation();e.preventDefault();moved=false}},true)}


// шкалы рассудка и керосина: рассудок — по нажатию правила, керосин — сколько ночей вне лагеря осталось
function meterHTML(h){const sv=snOf(h),sm=snMax(h),g=grouped(),ov=g?partyOil():(h.oil||0),om=g?OIL_MAX*G.heroes.length:OIL_MAX,
 bar=(cls,v,m,lo)=>`<span class="mbt ${cls} ${lo?'lo':''}"><i style="width:${Math.max(0,Math.min(100,Math.round(v/m*100)))}%"></i></span>`;
 return`<div class="meters"><button class="meter sn ${anx(h)?'lo':''}" data-a="mind" aria-label="Рассудок ${sv} из ${sm}${anx(h)?', тревога':''}. Что это значит"><span class="ml">Рассудок${anx(h)?' · тревога':''}</span>${bar('sn',sv,sm,anx(h))}<b>${sv}/${sm}</b></button>
 <div class="meter oil ${ov?'':'lo'}" role="img" aria-label="Керосин ${ov} из ${om}${g?' на отряд':''}: 1 за ночь вне лагеря" title="Керосин для фонаря: 1 за ночь вне лагеря"><span class="ml">Керосин${g?' отряда':''}</span>${bar('oil',ov,om,!ov)}<b>${ov}/${om}</b></div></div>`}
