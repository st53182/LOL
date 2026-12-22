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
 frost:{n:'вечного инея',k:'иней',s:'agi',d:{block:2,weak:1}},
 dawn:{n:'первого рассвета',k:'рассвет',s:'cha',d:{heal:2}},
 moss:{n:'живого мха',k:'мох',s:'cha',d:{regen:2}},
 // сила этих свойств — в бою: проценты к чарам, зверям, стенам, вытягиванию (GAFP в battle-wall.js)
 rune:{n:'тайных знаков',k:'знаки',s:'mind',d:{vuln:1},atk:{dmg:3}},
 alpha:{n:'вожака стаи',k:'вожак',s:'cha',d:{fury:1}},
 leech:{n:'жадной пиявки',k:'пиявка',s:'str',d:{heal:2}},
 fort:{n:'старой крепости',k:'крепость',s:'agi',d:{block:4}},
 edge:{n:'острой стали',k:'сталь',s:'str',d:{bleed:2}},
 ring:{n:'замкнутого круга',k:'круг',s:'mind',d:{draw:1}}};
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
// Трофеи хозяев лабиринтов: падают только с них (threat.js). Порядок — как у тем лабиринта: оружие и вещь из каждого.
// Строка: основа (её картинка), имя, характеристики первой ступени, стихия, карта. Вторая ступень (id с 2 на конце) сильнее.
const LORD=[
 ['root',['sr_staff','Посох Матери корней','mind3 str1','poison',{n:'Тысяча корней',t:'atk',d:{dmg:5,poison:4}}],['resinmail','Кора Матери корней','str2 cha2','poison',{n:'Древняя кора',t:'def',d:{block:7,regen:2}}]],
 ['arch',['cane','Трость Архивариуса','mind3 cha1','mist',{n:'Каменная страница',t:'atk',d:{dmg:6,weak:1,draw:1}}],['owlcloak','Плащ Архивариуса','mind2 agi2','mist',{n:'Толща воды',t:'def',d:{block:7,draw:1}}]],
 ['salt',['meteor','Клинок Соляного царя','str3 agi2','steel',{n:'Удар скипетра',t:'atk',d:{dmg:9,vuln:1}}],['sv_dress','Панцирь Соляного царя','str2 agi2','steel',{n:'Соляной трон',t:'def',d:{block:10}}]],
 ['hive',['sg_sting','Жало Королевы улья','agi3 str1','poison',{n:'Королевское жало',t:'atk',d:{dmg:4,hits:2,poison:2}}],['sg_wings','Крылья Королевы улья','agi2 cha2','poison',{n:'Гвардия роя',t:'def',d:{block:6,thorns:2,draw:1}}]],
 ['watch',['bow','Лук Смотрящего','agi3 mind1','bolt',{n:'Взгляд навылет',t:'atk',d:{dmg:6,vuln:2}}],['ss_astro','Око Смотрящего','mind2 agi2','bolt',{n:'Он всё видит',t:'def',d:{block:6,weak:1,draw:1}}]],
 ['ice',['si_shard','Клинок Белого старика','str2 agi2','cold',{n:'Старая боль',t:'atk',d:{dmg:8,weak:1}}],['si_cloak','Шуба Белого старика','str2 cha2','cold',{n:'Борода из льда',t:'def',d:{block:9,weak:1}}]],
 ['forge',['sf_hammer','Молот Сердца цеха','str3 mind1','fire',{n:'Поршни-кулаки',t:'atk',d:{dmg:6,burn:4}}],['sf_boots','Сапоги Сердца цеха','str2 agi2','fire',{n:'Стальные рёбра',t:'def',d:{block:8,thorns:2}}]],
 ['sleep',['windblade','Клинок Спящего','str2 mind2','mist',{n:'Обрывок сна',t:'atk',d:{dmg:11}}],['crown','Обруч Спящего','cha2 mind2','mist',{n:'Каменный сон',t:'def',d:{block:8,heal:3}}]]];
const LORD_ID=LORD.map(([l,w,a])=>({w:w[0]+'~l'+l,a:a[0]+'~l'+l}));
LORD.forEach(([l,...P],th)=>P.forEach(([b,n,st,el,C],j)=>{for(const q of [1,2]){const id=b+'~l'+l+(q>1?'2':''),B={};st.split(' ').forEach(x=>{const m=x.match(/([a-z]+)(\d)/);B[m[1]]=+m[2]+q-1});const d={...C.d};if(q>1)for(const k in d)d[k]=['dmg','block','poison','burn','regen','thorns','heal'].includes(k)?Math.ceil(d[k]*1.4):d[k];
 CARDS['g_'+id]={c:1,t:C.t,n:C.n+(q>1?' +':''),d,it:b,pic:'item-'+b};
 IT[id]={n:n+(q>1?' · высшая':''),sl:IT[b].sl,b:B,r:1,card:'g_'+id,en:IT[b].en,base:b,af:'l'+l,rk:q+2,lord:q,el,th}}}));
const GEAR_N=Object.keys(IT).filter(k=>IT[k].af).length;
