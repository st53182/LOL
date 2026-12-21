// Туманный Компас — вещи с особым свойством: генератор снаряжения и карт.
// Вещь = основа (обычная вещь или артефакт) + свойство + ранг. id: 'machete~fire', 'machete~fire2', 'machete~fire3'.
// Свойство даёт +1 к характеристике и добавляет эффект карте вещи. Всё создаётся при загрузке, одинаково у всех игроков,
// поэтому по сети и в сохранениях ходит только id. Картинка — от основы, с цветом свойства (game.css, .af-*).
// Новая основа или новое свойство — одна строка в GBASE или GAFF: все сочетания появятся сами.
const GBASE={compass:'Компас',rope:'Верёвка',fang:'Клык',flute:'Гармошка',lantern:'Фонарь',boots:'Сапоги',gauntlet:'Ледоруб',ring:'Медальон',helmet:'Шлем',goggles:'Очки',
 jacket:'Куртка',flightjacket:'Лётная куртка',machete:'Мачете',shovel:'Лопатка',crampons:'Кошки',flaregun:'Ракетница',binoculars:'Бинокль',poncho:'Плащ-палатка',notebook:'Журнал',
 loupe:'Лупа',camera:'Фотоаппарат',hat:'Шляпа',radio:'Рация',
 wolfcloak:'Волчья шкура',silkwings:'Шёлковые крылья',sunstone:'Солнечный камень',shell:'Раковина',bonemask:'Костяная маска',mirror:'Чёрное стекло',windblade:'Небесный клинок',
 owlcloak:'Призрачный плащ',crown:'Каменный обруч',feather:'Звёздное перо'};
for(const id of COMMON2)GBASE[id]=IT[id].n;
// n — чего (родительный падеж), k — подпись на карте, s — характеристика, d — эффект карты; atk — другой эффект, если карта — атака
const GAFF={
 fire:{n:'тлеющих углей',k:'угли',s:'mind',d:{burn:2}},
 venom:{n:'болотного яда',k:'яд',s:'mind',d:{poison:3}},
 star:{n:'падающих звёзд',k:'звёзды',s:'mind',d:{vuln:1},atk:{dmg:3}},
 thorn:{n:'терновника',k:'терновник',s:'str',d:{thorns:2}},
 blood:{n:'кровавой луны',k:'луна',s:'str',d:{bleed:2}},
 beast:{n:'дикого зверя',k:'зверь',s:'str',d:{fury:1}},
 stone:{n:'спящей скалы',k:'скала',s:'str',d:{block:4}},
 wind:{n:'попутного ветра',k:'ветер',s:'agi',d:{draw:1}},
 fog:{n:'густого тумана',k:'туман',s:'agi',d:{weak:1}},
 echo:{n:'дальнего эха',k:'эхо',s:'cha',d:{vuln:1}},
 dawn:{n:'первого рассвета',k:'рассвет',s:'cha',d:{heal:2}},
 moss:{n:'живого мха',k:'мох',s:'cha',d:{regen:2}}};
const GRANK=['','',' II',' III'];
const baseIt=id=>String(id).split('~')[0];
const allIt=h=>[...h.inv,...eqList(h)];
// есть ли у героя вещь этого вида — обычная или с любым свойством
const hasBase=(h,id)=>allIt(h).some(x=>baseIt(x)===id);
const affOf=id=>{const it=IT[id];return it&&it.af||null};
{const NUM=['dmg','block','heal','poison','bleed','regen','thorns','burn'],K=[0,1,1.5,2];
 for(const[b,bn]of Object.entries(GBASE)){const B=IT[b],C=B.card&&CARDS[B.card];
  for(const[a,A]of Object.entries(GAFF))for(let r=1;r<=3;r++){const id=b+'~'+a+(r>1?r:''),cid='g_'+id;
   // свойство растёт с рангом: числа ×1, ×1,5, ×2; статусы, ярость и добор — +1 только на третьем ранге
   const add={};for(const[k,v]of Object.entries(C&&C.t==='atk'&&A.atk||A.d))add[k]=NUM.includes(k)?Math.round(v*K[r]):v+(r===3?1:0);
   const d={...(C?C.d:{draw:1})};for(const k in add)d[k]=(d[k]||0)+add[k];
   if(r>1)for(const k of ['dmg','block','heal'])if(C&&C.d[k])d[k]+=r-1;
   CARDS[cid]={...(C||{c:1,t:'skl'}),n:(C?C.n:'Особый приём')+': '+A.k+GRANK[r],d,it:b,...(C&&!C.pic?{img:B.card}:{pic:'item-'+b})};
   const st={...B.b};delete st.card;st[A.s]=(st[A.s]||0)+1;
   IT[id]={n:bn+' '+A.n+GRANK[r],sl:B.sl,b:st,...(B.r?{r:1}:{}),...(B.cls?{cls:B.cls,cb:B.cb}:{}),card:cid,en:B.en,base:b,af:a,rk:r}}}}
const GEAR_N=Object.keys(IT).filter(k=>IT[k].af).length;
