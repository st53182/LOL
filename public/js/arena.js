// Туманный Компас — арены: где идёт бой. Картинки — public/art/arena (art/arena.json), поверх них живой воздух: туман, искры, свет.
// Дуэль — одна из четырёх арен, лабиринт — зал своей темы, карта — своя земля, Страж — у Врат
const AR_TH=['root','arch','salt','hive','towr','ice','forge','sleep'],AR_LAND=['valley','desert','isles','under'];
// цвет воздуха: туман, искры и сколько их видно
const AR_C={'duel-0':['#e8c98a','#5fe0c8',.5],'duel-1':['#7fb8e8','#8ff0e0',.7],'duel-2':['#6fc8d8','#b8f0c8',.7],'duel-3':['#8a3a24','#ff9a4a',1],valley:['#b9d8c0','#d8f0b0',.5],desert:['#e8c890','#ffe6b0',.8],isles:['#8fc0c8','#d0f0f0',.5],under:['#4a88b8','#6fe0ff',.9],gate:['#a8c8b0','#a8ffd0',.7],
 root:['#8ab878','#ffd070',.8],arch:['#4ab0b8','#a0f0f0',.7],salt:['#e8b8a8','#ffe0d0',.7],hive:['#e8b050','#ffe080',.8],towr:['#7888c8','#d8e0ff',.6],ice:['#b8e0ff','#ffffff',1],forge:['#a05030','#ffa050',1],sleep:['#b090e0','#e0c8ff',.8]};
function arOf(B){if(!B)return'valley';if(B.d){let h=0;for(const c of String(B.id))h=(h*31+c.charCodeAt(0))>>>0;return'duel-'+h%4}
 const k=B.k,n=typeof DF0==='number'?DF0:1e9;if(k===BOSS)return'gate';if(k>=n&&typeof DMIM==='number'){if(k>=DB0)return AR_TH[Math.floor((k-DB0)/DHOUR.length)%8]||'root';if(k<DMIM)return AR_TH[Math.floor((k-DF0)/3)%8]}
 if(UI.scr==='game'||UI.tv){if(G&&G.dun)return AR_TH[G.dun.th]||'root';if(G&&AR_LAND.includes(G.cur))return G.cur}return AR_LAND[(k||0)%4]}
// фон поля; ход анимаций считается от часов, чтобы перерисовка экрана их не сбрасывала
const arBg=B=>`background-image:linear-gradient(180deg,rgba(6,12,15,.42),rgba(6,12,15,.08) 24%,rgba(6,12,15,.12) 48%,rgba(6,12,15,.8) 84%),url('art/arena/${arOf(B)}.webp')`;
const arAir=B=>{const c=AR_C[arOf(B)]||AR_C.valley;return`<div class="arv" aria-hidden="true" style="--af:${c[0]};--am:${c[1]};--ao:${c[2]};--ad:-${(Date.now()/1000%360).toFixed(1)}s"><i></i><i></i><b></b><b></b><u></u></div>`};
