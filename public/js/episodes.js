// Туманный Компас — эпизоды: встреча из нескольких сцен с ветвлениями, исходами и кодовыми словами.
// Узел сцены: x текст; opts варианты; r награда при входе; kw кодовые слова отряда; hkw слова, которые остаются у героя;
// done клетка исследована; complete задание выполнено (у заказчика); без opts — сцена последняя.
// Вариант: l подпись; s/sk/dc проверка (ok/fail — куда дальше); go — переход без проверки; req [навык,уровень];
// kw кодовое слово (вариант виден, только если слово есть); item нужная вещь; cost золото; ini жетоны инициативы; leave уйти.
const KW={zel_ogon:'ЗЕЛЁНЫЙ ОГОНЬ',zv_karta:'ЗВЁЗДНАЯ КАРТА',dolg_ily:'ДОЛГ ИЛЫ',drug_boksera:'ДРУГ БОКСЁРА',sova:'СОВА НАТУРАЛИСТА',
 pechat:'ПЕЧАТЬ ТАМОЖНИ',dnevnik:'ДНЕВНИК 1931',pesnya:'ПЕСНЯ АНСАМБЛЯ',mayak:'МАЯК ТУМАНА',golos:'ГОЛОС 1931',drug_zverey:'ДРУГ ЗВЕРЕЙ'};
const LEAVE={l:'Уйти',leave:1};
const MORE=(go)=>({l:'Осмотреться ещё',ini:1,go});
const EP={
 'dialog-0':{start:'a',n:{
  a:{x:'Посреди луга стоит маяк, до ближайшей воды — день пути. Старик-смотритель просит рассказать, какие сегодня звёзды: свои он перестал узнавать.',opts:[
   {l:'Описать созвездия',s:'mind',sk:'nav',dc:7,ok:'b',fail:'c'},{l:'Сочинить историю о звёздах',s:'cha',sk:'pers',dc:6,ok:'d',fail:'c'},
   {l:'Спросить, зачем маяк на суше',req:['nav',2],go:'e'},{l:'Показать ему звёздную карту',kw:'zv_karta',go:'f'},LEAVE]},
  b:{x:'«Значит, север всё там же», — бормочет он и отдаёт вам старый компас. — «И ещё. Увидите зелёный огонь над водой — не плывите к нему».',r:{xp:3,item:'compass'},kw:['zel_ogon'],done:1,opts:[MORE('g')]},
  c:{x:'Старик хмурится: таких звёзд не бывает. Но всё же наливает вам чаю из мятого термоса.',r:{hp:2},done:1},
  d:{x:'Смотритель смеётся до слёз и с галереи показывает, где в тумане тропы. На прощание просит беречься зелёного огня над водой.',r:{xp:2,reveal:3},kw:['zel_ogon'],done:1},
  e:{x:'«Маяк светит не морю, а туману, — говорит он тихо. — По нему находят дорогу обратно те, кто зашёл слишком далеко». Он вписывает ваше имя в журнал смотрителя.',r:{xp:3,reveal:6},hkw:['mayak'],done:1},
  f:{x:'Старик водит пальцем по карте, и глаза у него мокнут. «Это небо моей молодости». Он отдаёт то, что берёг на этот случай.',r:{xp:4,item:'r'},done:1},
  g:{x:'С галереи маяка долина видна как на ладони: тропы, руины, блеск озёр.',r:{xp:1,reveal:4}}}},
 'dialog-1':{start:'a',n:{
  a:{x:'Под тентом потрёпанного вездехода женщина раскладывает аптечки и консервы. «Аптечка — три монеты. Или удивите меня».',opts:[
   {l:'Купить аптечку',cost:3,go:'b'},{l:'Поторговаться',s:'cha',sk:'pers',dc:7,ok:'c',fail:'d'},{l:'Починить ей заглохший вездеход',req:['mech',1],go:'e'},
   {l:'Сказать, что вы от Илы',kw:'dolg_ily',go:'f'},LEAVE]},
  b:{x:'Аптечка ещё пахнет складом.',r:{item:'potion'},done:1},
  c:{x:'Она фыркает, но отдаёт аптечку даром — за наглость.',r:{xp:1,item:'potion'},done:1},
  d:{x:'«Езжайте, езжайте». Цена выросла, торговка отворачивается.',done:1},
  e:{x:'Вы прочищаете карбюратор, и мотор оживает. Торговка в благодарность отсыпает монет и выдаёт вещицу из-под прилавка.',r:{xp:2,gold:3,item:'c'},done:1},
  f:{x:'«Ила? Эта лиса жива?» Торговка хохочет, наливает кофе и отдаёт две аптечки за так.',r:{xp:2,item:'potion',gold:2},done:1}}},
 'dialog-3':{start:'a',n:{
  a:{x:'Здоровяк-проводник ставит локоть на перевёрнутый ящик. «Армрестлинг? Выиграете — подарю ледоруб. Проиграете — неделю носите мой рюкзак».',opts:[
   {l:'Принять вызов',s:'str',dc:8,ok:'b',fail:'c'},{l:'Расспросить о дороге',s:'cha',sk:'pers',dc:7,ok:'d',fail:'e'},{l:'Уговорить его вести отряд',req:['pers',2],go:'f'},LEAVE]},
  b:{x:'Вы кладёте его руку. Боксёр хохочет, отдаёт ледоруб и хлопает вас по плечу так, что звенит в ушах. «Друг! В шахте есть боковой штрек, про него никто не знает».',r:{xp:4,item:'gauntlet'},hkw:['drug_boksera'],done:1},
  c:{x:'Он не зря был чемпионом. Плечо ноет — но проигравшему он всё-таки рассказывает про короткую тропу.',r:{hp:-2,reveal:2},done:1},
  d:{x:'Боксёр чертит на земле путь через туман.',r:{xp:2,reveal:4},done:1},
  e:{x:'Он слишком горд, чтобы помогать проигравшим, и молча уходит к костру.',done:1},
  f:{x:'Он ведёт вас короткой тропой и у ручья показывает свой тайник. «Только тихо. Ты теперь мне друг».',r:{xp:3,reveal:5,item:'c'},hkw:['drug_boksera'],done:1}}},
 'dialog-4':{start:'a',n:{
  a:{x:'Мальчишка с огромным биноклем чуть не плачет: его ручная сова улетела в чащу и не отзывается.',opts:[
   {l:'Догнать сову',s:'agi',sk:'stealth',dc:6,ok:'b',fail:'c'},{l:'Найти по перьям',s:'mind',sk:'surv',dc:7,ok:'b',fail:'c'},{l:'Перевязать сове крыло',req:['med',1],go:'d'},{l:'Позвать сову, как зовут зверей на станции',kw:'drug_zverey',go:'e'},LEAVE]},
  b:{x:'Сова у вас на руке. Мальчишка дарит вам серебряный медальон: «Если что, позовите её свистом, она вас запомнила».',r:{xp:2,item:'ring'},kw:['sova'],done:1},
  c:{x:'Сова ловчее вас. Вы в колючках, а мальчишка уходит искать сам.',r:{hp:-1},done:1},
  d:{x:'Сова не улетела — она ранена и сидит в корнях. Вы перевязываете крыло. Мальчишка сияет и отдаёт медальон, а сова смотрит на вас очень внимательно.',r:{xp:3,item:'ring'},kw:['sova'],done:1},
  e:{x:'Вы тихо щёлкаете языком, и сова сама спускается вам на плечо. Мальчишка смотрит с восхищением и отдаёт медальон и свой бинокль-талисман.',r:{xp:3,item:'ring',reveal:3},kw:['sova'],done:1}}},
 'dialog-5':{start:'a',n:{
  a:{x:'Поперёк лесной дороги — полосатый шлагбаум. Тощий человек в пробковом шлеме с самодельной кокардой требует две монеты «за пересечение тумана».',opts:[
   {l:'Заплатить',cost:2,go:'b'},{l:'Притвориться ревизором',s:'cha',sk:'pers',dc:8,ok:'c',fail:'d'},{l:'Пригрозить',s:'str',dc:7,ok:'e',fail:'d'},
   {l:'Передать привет от Илы',kw:'dolg_ily',go:'f'},LEAVE]},
  b:{x:'Он шлёпает вам на ладонь печать и поднимает шлагбаум. «С печатью вас везде пропустят!» Сомнительно, но печать красивая.',r:{xp:1},kw:['pechat'],done:1},
  c:{x:'Он бледнеет и сам платит вам «штраф».',r:{xp:2,gold:3},done:1},
  d:{x:'Он свистит в свисток, и из кустов выходят друзья.',r:{hp:-2,gold:-1},done:1},
  e:{x:'Он убегает, роняя кошель.',r:{xp:2,gold:2},done:1},
  f:{x:'«От Илы? Ой». Он снимает шлем, извиняется, отдаёт кошель и рассказывает, где обходные тропы.',r:{xp:2,gold:3,reveal:3},done:1}}},
 'dialog-7':{start:'a',n:{
  a:{x:'Трое с саксофоном, гитарой и аккордеоном греются у костра возле старого автобуса и зовут подыграть.',opts:[
   {l:'Спеть с ними',s:'cha',sk:'pers',dc:6,ok:'b',fail:'c'},{l:'Отбивать ритм на канистре',s:'agi',dc:7,ok:'d',fail:'c'},LEAVE]},
  b:{x:'Песня согревает кости. Музыканты учат вас припеву, который, по их словам, «нравится камням», и угощают шоколадом.',r:{xp:2,hp:2,item:'berries'},kw:['pesnya'],done:1,opts:[MORE('e')]},
  c:{x:'Вы фальшивите. Музыканты вежливо молчат и подбрасывают дров.',done:1},
  d:{x:'Музыканты в восторге и делятся монетами.',r:{xp:2,gold:3},done:1,opts:[MORE('e')]},
  e:{x:'У огня саксофонист рассказывает легенду: Колосс уснул, когда люди перестали петь ему колыбельную. Где-то в горах до сих пор стоит его каменная голова.',r:{xp:2,reveal:2}}}},
 'dialog-9':{start:'a',n:{
  a:{x:'На камне светится старый ламповый приёмник. Сквозь треск говорит участник экспедиции 1931 года: он всё ещё ждёт, что его заберут.',opts:[
   {l:'Выслушать его до конца',s:'cha',sk:'pers',dc:7,ok:'b',fail:'c'},{l:'Расшифровать его координаты',s:'mind',sk:'nav',dc:8,ok:'d',fail:'c'},
   {l:'Ответить на позывной первой экспедиции',req:['lore',2],go:'d'},{l:'Назвать имя из дневника 1931 года',kw:'dnevnik',go:'e'},LEAVE]},
  b:{x:'Голос благодарит вас и диктует звёздные ориентиры, по которым они шли. В приёмнике щёлкает тайник с его находкой.',r:{xp:3,item:'r'},kw:['zv_karta'],done:1},
  c:{x:'Сигнал пропадает на полуслове. Остаётся только треск.',r:{hp:-1}},
  d:{x:'Цифры складываются в карту звёзд и троп, а в приёмнике обнаруживается тайник.',r:{xp:4,reveal:4,item:'r'},kw:['zv_karta'],done:1},
  e:{x:'Вы называете имя. Долгая тишина. Потом голос говорит: «Это я». Он рассказывает, где они спрятали главную находку, и просит передать привет тем, кто ещё жив.',r:{xp:5,item:'r',reveal:4},hkw:['golos'],kw:['zv_karta'],done:1}}},
 'dig-2':{start:'a',n:{
  a:{x:'Из штольни тянет холодом. Ржавые рельсы уходят в темноту, на балках — свежие следы чьих-то когтей.',opts:[
   {l:'Копать в забое',s:'str',sk:'surv',dc:7,ok:'b',fail:'c'},{l:'Изучить слои породы',s:'mind',sk:'lore',dc:7,ok:'b',fail:'c'},
   {l:'Запустить старую лебёдку',req:['mech',2],go:'d'},{l:'Найти боковой штрек, о котором говорил боксёр',kw:'drug_boksera',go:'d'},LEAVE]},
  b:{x:'Под слоем угля — находка.',r:{xp:2,item:'c'},done:1,opts:[MORE('e')]},
  c:{x:'Свод осыпается. Вы выбираетесь, кашляя пылью.',r:{hp:-2},done:1},
  d:{x:'В стороне от главного хода — ниша с вагонеткой, полной странных находок.',r:{xp:3,item:'r'},done:1,opts:[MORE('e')]},
  e:{x:'Ниже есть ещё горизонт. Лестница держится на честном слове.',opts:[{l:'Спуститься',s:'agi',sk:'climb',dc:8,ok:'f',fail:'g'},{l:'Не рисковать',leave:1}]},
  f:{x:'Внизу — пещера со спиралями на стенах и ящик старателей.',r:{xp:3,item:'c',gold:2}},
  g:{x:'Перекладина ломается. Вы падаете на кучу щебня.',r:{hp:-3}}}},
 'dig-5':{start:'a',n:{
  a:{x:'Здесь стояла экспедиция 1931 года: порванные палатки, ржавая печка, патефон, заросший мхом. Под досками пола — люк.',opts:[
   {l:'Обыскать палатки',s:'mind',sk:'nav',dc:6,ok:'b',fail:'c'},{l:'Вскрыть люк',s:'str',sk:'mech',dc:7,ok:'d',fail:'c'},{l:'Сверить их карту со своей',req:['nav',1],go:'e'},{l:'Узнать лагерь по рассказу голоса из приёмника',kw:'golos',go:'f'},LEAVE]},
  b:{x:'В планшетной сумке — дневник начальника экспедиции. Имена, даты, последняя запись обрывается на слове «маяк».',r:{xp:3},kw:['dnevnik'],done:1,opts:[MORE('d')]},
  c:{x:'Гнилые доски проваливаются под ногой.',r:{hp:-1},done:1},
  d:{x:'В люке — ящик с полезными вещами. Вы задеваете патефон, и он вдруг играет: старый вальс плывёт над долиной, туман чуть расступается.',r:{xp:2,item:'c',reveal:3}},
  e:{x:'На старой карте отмечен тайник и пара троп, которых нет на вашей. А в планшете — дневник.',r:{xp:2,reveal:5,item:'c'},kw:['dnevnik'],done:1},
  f:{x:'Всё как он рассказывал: третья палатка, под печкой — железный ящик. Главная находка экспедиции 1931 года ждала полвека, и дождалась вас.',r:{xp:4,item:'r',reveal:3},kw:['dnevnik'],done:1}}},
 'art-4':{start:'a',n:{
  a:{x:'На утёсе механическая птица из латуни и перьев стережёт что-то сияющее.',opts:[
   {l:'Подменить вещь камнем',s:'agi',sk:'stealth',dc:8,ok:'b',fail:'c'},{l:'Насвистеть ей мелодию',s:'cha',sk:'pers',dc:7,ok:'b',fail:'c'},
   {l:'Свистнуть сову натуралиста',kw:'sova',go:'d'},LEAVE]},
  b:{x:'Находка ваша, а латунная птица даже не заметила.',r:{xp:3,item:'r'},done:1},
  c:{x:'Птица клюёт вас стальным клювом. Можно попробовать ещё раз.',r:{hp:-2}},
  d:{x:'Сова прилетает на свист и кружит над утёсом. Латунная птица бросается в погоню, а вы спокойно забираете находку.',r:{xp:4,item:'r'},done:1}}},
 'art-5':{start:'a',n:{
  a:{x:'Человек из камня, в пробковом шлеме, держит в руке вовсе не каменный предмет. На шлеме — выцветшие буквы.',opts:[
   {l:'Разжать каменную руку',s:'str',dc:8,ok:'b',fail:'c'},{l:'Найти слово в его дневнике',s:'mind',sk:'lore',dc:8,ok:'b',fail:'c'},
   {l:'Прочитать надпись на шлеме',req:['lore',2],go:'b'},{l:'Назвать его по имени из дневника 1931 года',kw:'dnevnik',go:'d'},LEAVE]},
  b:{x:'Пальцы поддаются. Предмет тёплый, будто его держали минуту назад.',r:{xp:3,item:'r'},done:1},
  c:{x:'Камень не поддаётся, а пальцы саднит. Можно попробовать снова.',r:{hp:-2}},
  d:{x:'Камень вздрагивает. На миг вы видите живое лицо. «Спасибо, что помните», — шепчет он, вкладывает находку вам в руку и показывает взглядом на горы, где спят Врата.',r:{xp:5,item:'r',reveal:5},done:1}}},
 'event-0':{start:'a',n:{
  a:{x:'Небо переливается зелёным, и туман на миг редеет. Над дальним озером вспыхивает огонёк.',opts:[
   {l:'Запомнить местность',go:'b'},{l:'Засечь направления по сиянию',req:['nav',1],go:'c'},{l:'Вспомнить слова смотрителя о зелёном огне',kw:'zel_ogon',go:'d'},{l:'Найти в сиянии свет маяка тумана',kw:'mayak',go:'e'},LEAVE]},
  b:{x:'Вы видите долину как на ладони.',r:{xp:1,reveal:6},done:1},
  c:{x:'По сиянию легко найти направления. Карта заполняется сама.',r:{xp:2,reveal:8},done:1},
  d:{x:'Вы не идёте к огню над водой, а смотрите туда, где он гаснет. Там, на берегу, кто-то оставил тайник.',r:{xp:3,item:'r',reveal:3},done:1},
  e:{x:'Где-то на краю долины мигает знакомый луч — маяк смотрителя. По нему, как по нитке, вы прочерчиваете путь через весь туман.',r:{xp:3,reveal:10},done:1}}},
 'event-6':{start:'a',n:{
  a:{x:'Ветер срывает брезент с палаток и гасит фонари.',opts:[
   {l:'Укрыться под скалой',s:'mind',sk:'surv',dc:6,ok:'b',fail:'c'},{l:'Идти сквозь бурю',s:'str',sk:'surv',dc:7,ok:'d',fail:'e'},{l:'Поставить штормовой лагерь',req:['surv',1],go:'f'},LEAVE]},
  b:{x:'Вы пережидаете бурю в тепле.',r:{xp:1},done:1,opts:[MORE('g')]},
  c:{x:'Буря находит вас и под скалой.',r:{hp:-2},done:1},
  d:{x:'Вы прорываетесь и выходите закалённым.',r:{xp:3},done:1,opts:[MORE('g')]},
  e:{x:'Ветер бросает вас на камни.',r:{hp:-3},done:1},
  f:{x:'Растяжки держат, отряд спит в тепле.',r:{xp:2,hp:2},done:1,opts:[MORE('g')]},
  g:{x:'Утром у скалы лежит вывороченное бурей дерево. Под корнями — ржавый ящик.',r:{xp:1,item:'c'}}}},
 // шаг задания «Песнь камня»: поющий камень
 'qs-2-0':{start:'a',n:{
  a:{x:'Камень весь в отверстиях, как флейта. Ветер гудит в нём фальшиво, и от этого ноют зубы.',opts:[
   {l:'Спеть в тон ветру',s:'cha',sk:'pers',dc:7,ok:'b',fail:'c'},{l:'Подобрать ноты, прикрывая отверстия',s:'mind',sk:'lore',dc:8,ok:'b',fail:'c'},{l:'Спеть припев ансамбля',kw:'pesnya',go:'d'},LEAVE]},
  b:{x:'Камень подхватывает мелодию и раскрывается, как раковина.',r:{xp:2},qstep:1},
  c:{x:'Камень визжит так, что звенит в ушах. Можно попробовать ещё раз.',r:{hp:-1}},
  d:{x:'Вы поёте припев, которому научили музыканты, — и камень поёт вместе с вами, чисто и низко. Он раскрывается, а из щелей сыплются блестящие осколки.',r:{xp:3,item:'c'},qstep:1}}},
 // развилки в заданиях: сцена у заказчика, когда вы возвращаетесь с находкой
 'back-0':{start:'a',n:{
  a:{x:'Ассистентка тянет руки к дневнику: «Он жив? Что там написано?»',opts:[
   {l:'Отдать дневник',go:'b'},{l:'Сначала прочитать его вместе',s:'mind',sk:'lore',dc:7,ok:'c',fail:'d'},{l:'Показать, что звёзды в дневнике совпадают с вашей картой',kw:'zv_karta',go:'e'}]},
  b:{x:'Она листает страницы: картограф жив и ушёл на восток. Между страниц — печать Врат. «Забирайте, она ваша».',r:{xp:5,gold:3,seal:1},complete:1},
  c:{x:'Вы читаете вместе. Кроме печати в дневнике — схема троп, которую картограф рисовал всю жизнь.',r:{xp:5,seal:1,reveal:6},complete:1},
  d:{x:'Почерк неразборчив, ассистентка раздражённо забирает дневник. Печать она всё же отдаёт, а вот награды не будет.',r:{xp:3,seal:1},complete:1},
  e:{x:'Ассистентка ахает: по звёздной карте видно, куда ушёл картограф. Она отдаёт печать и его запасной компас.',r:{xp:6,seal:1,item:'north'},complete:1}}},
 'back-1':{start:'a',n:{
  a:{x:'Зоолог держит мерцающий камень на ладони. Звери в клетках дрожат во сне. «Что с ним делать?»',opts:[
   {l:'Расколоть камень',go:'b'},{l:'Помочь зверям проснуться спокойно',req:['med',1],go:'c'}]},
  b:{x:'Камень раскалывается — внутри печать Врат. Звери спят как убитые до утра.',r:{xp:5,gold:2,seal:1},complete:1},
  c:{x:'Вы будите зверей по одному, поите, успокаиваете. Камень гаснет сам, и в нём остаётся печать. Зоолог записывает вас в журнал станции как друга зверей.',r:{xp:6,seal:1,hp:2},hkw:['drug_zverey'],complete:1}}},
 'back-3':{start:'a',n:{
  a:{x:'Ила открывает ящик: контрабанда, деньги и печать Врат. «Ну что, делим?»',opts:[
   {l:'Отдать ей всё, кроме печати',go:'b'},{l:'Потребовать половину, как договаривались',s:'cha',sk:'pers',dc:7,ok:'c',fail:'d'},{l:'Показать печать таможни',kw:'pechat',go:'e'}]},
  b:{x:'Ила удивлённо поднимает бровь: «Честные люди в тумане? Я этого не забуду». Она отдаёт печать и немного денег.',r:{xp:4,gold:3,seal:1},kw:['dolg_ily'],complete:1},
  c:{x:'Ила смеётся и честно делит: половина денег ваша.',r:{xp:4,gold:8,seal:1},complete:1},
  d:{x:'«Половину? Скажите спасибо за печать». Ила улетает, оставив вам только её.',r:{xp:3,seal:1},complete:1},
  e:{x:'Ила хохочет до слёз: «Этот чудак со шлагбаумом? Он мой двоюродный брат!» Она отдаёт печать и добавляет кое-что из личных запасов.',r:{xp:5,seal:1,item:'r'},kw:['dolg_ily'],complete:1}}}};
const QBACK={0:'back-0',1:'back-1',3:'back-3'};
// Обычные встречи тоже становятся эпизодами: первая сцена, исход каждого варианта, особый вариант по навыку
// и «осмотреться ещё» после первого успеха. Каркас строится из данных встречи и всегда одинаков для той же встречи.
const AUTO_T=['dialog','dig','art','event'];
const MORE_TXT={dialog:'Вы задерживаетесь, расспрашиваете о местных тропах и слушаете байки о тумане.',dig:'Вы осматриваете раскоп внимательнее и находите ещё один слой.',event:'Вы оглядываетесь вокруг и замечаете то, что пропустили сначала.'};
const AUTO={};
function autoEp(t,k){const key=t+'-'+k;if(AUTO[key])return AUTO[key];const n={},opts=[];let src;
 if(t==='dialog'||t==='event'){src=(t==='dialog'?DLG:EVT)[k];if(!src)return null;
  src.o.forEach((o,j)=>{const w='w'+j,f='f'+j;n[w]={x:o.win.x,r:o.win.r,done:1};if(o.s)n[f]={x:o.fail.x||'Не вышло.',r:o.fail.r,done:1};
   opts.push(o.s?{l:o.l,s:o.s,sk:OPT_SKILL[o.l],dc:o.dc,ok:w,fail:f,cost:o.cost||0}:{l:o.l,go:w,cost:o.cost||0})})}
 else if(t==='dig'){src=DIG[k];if(!src)return null;n.f={x:'Свод осыпается, вас присыпает землёй. Здесь больше нечего искать.',r:{hp:-2},done:1};
  [['Копать вглубь','str',7,'c'],['Изучить слои и знаки','mind',7,'c'],['Разбирать по камешку — шанс на артефакт','agi',8,'r']].forEach(([l,s,dc,it],j)=>{n['w'+j]={x:'Вы бережно извлекаете находку.',r:{xp:2,item:it},done:1};opts.push({l,s,sk:OPT_SKILL[l],dc,ok:'w'+j,fail:'f'})})}
 else if(t==='art'){src=ART[k];if(!src)return null;n.f={x:'Не вышло, и это было больно. Можно попробовать снова.',r:{hp:-2}};n.w={x:'Находка ваша!',r:{xp:3,item:'r'},done:1};
  src.o.forEach(([l,s,dc])=>opts.push({l,s,sk:OPT_SKILL[l],dc,ok:'w',fail:'f'}))}
 else return null;
 const sp=SPECIAL[key];if(sp){n.sp={x:sp.win.x,r:sp.win.r||{},done:1};opts.push({l:sp.l,req:sp.req,go:'sp'})}
 const first=Object.keys(n).find(id=>/^w/.test(id));if(first&&MORE_TXT[t]){n.m={x:MORE_TXT[t],r:{xp:1,reveal:2}};n[first]={...n[first],opts:[MORE('m')]}}
 opts.push(t==='event'?{l:'Пройти мимо',leave:1}:LEAVE);n.a={x:src.x,opts};
 return AUTO[key]={start:'a',n,auto:1}}
/* ---------- побочные задания: прячутся под событиями, проходятся разными путями ---------- */
// Заказчик стоит на клетке-событии (sr:'g'), цель — спящая клетка (sr:'t'), оживает, когда задание взято (слово sqN_t).
// Вариант fight:k — бой с врагом FOES[k]; wkw — кодовые слова за победу; fr — награда за победу.
const SQ=[{n:'Касса экспедиции',g:'dlg-2',t:'dng-4',land:'valley'},{n:'Долг шулера',g:'dlg-8',t:'dlg-3',land:'desert'},{n:'Последний рейс «Альбатроса»',g:'dlg-9',t:'dlg-6',land:'isles'}];
Object.assign(KW,{sq0_t:'ПОИСКИ РАДИСТА',sq0_truth:'ТАЙНА КАССЫ',sq0_box:'ЯЩИК С КАССОЙ',sq0_back:'РАДИСТ ВЕРНЁТСЯ',sq0_let:'РАДИСТ ОТПУЩЕН',
 sq1_t:'ДОЛГ БРУНО',sq1_cheat:'КРАПЛЁНЫЕ КОСТИ',sq1_paid:'ДЕНЬГИ БРУНО',sq1_bruno:'БРУНО НА ВАШЕЙ СТОРОНЕ',
 sq2_t:'КООРДИНАТЫ «АЛЬБАТРОСА»',sq2_log:'БОРТЖУРНАЛ 1931',sq2_rest:'ПИЛОТ УПОКОЕН'});
const ATK=(k,l,fr,wkw)=>({l,fight:k,fr,wkw});
Object.assign(EP,{
 'sq-0-g':{title:'Профессор у костра',pick:()=>hasKw('sq0_box')||hasKw('sq0_back')||hasKw('sq0_let')?'r':hasKw('sq0_t')?'w':'a',start:'a',n:{
  a:{x:'У костра — бородатый учёный в заштопанном халате, вокруг ящики с приборами. «Мой радист Феликс ушёл к старой вышке три дня назад и пропал. Найдите его, прошу вас».',opts:[
   {l:'Выслушать подробнее',go:'b'},{l:'«Вы что-то недоговариваете»',s:'cha',sk:'pers',dc:7,ok:'c',fail:'b'},{l:'Заметить на пустом ящике банковскую печать',req:['lore',1],go:'c'},
   ATK(9,'Напасть и забрать припасы',{gold:4,item:'c'}),LEAVE]},
  b:{x:'«Феликс хороший парень, просто испугался тумана. Он у вышки за холмами». Профессор рисует крестик на вашей карте.',opts:[{l:'Взяться за поиски',go:'t'},{l:'Отказаться',leave:1}]},
  t:{x:'Профессор благодарно жмёт вам руку. Место отмечено — проверьте карту и журнал.',kw:['sq0_t']},
  c:{x:'Профессор сникает. «Ладно. Феликс сбежал с кассой экспедиции — там жалованье носильщикам. Верните ящик — треть ваша. Только без крови».',kw:['sq0_t','sq0_truth']},
  w:{x:'«Есть новости о Феликсе?» — профессор вскакивает навстречу.',opts:[{l:'Пока нет',leave:1},ATK(9,'Напасть на профессора',{gold:4,item:'c'})]},
  r:{x:'«Ну? Что с Феликсом?» — профессор стискивает кружку.',opts:[
   {l:'Отдать ящик с кассой',kw:'sq0_box',go:'r1'},{l:'«Феликс вернётся сам»',kw:'sq0_back',go:'r2'},
   {l:'Сказать, что радиста не нашли',kw:'sq0_let',s:'cha',sk:'pers',dc:7,ok:'r3',fail:'r4'},{l:'Оставить кассу себе и уйти',kw:'sq0_box',go:'r5'},
   ATK(9,'Напасть на профессора',{gold:4,item:'c'})]},
  r1:{x:'Профессор пересчитывает деньги, отсчитывает вашу долю и вкладывает в ладонь редкий прибор из своего ящика.',r:{gold:6,xp:4,item:'r'},done:1},
  r2:{x:'Профессор долго молчит, потом смеётся сквозь слёзы. «Значит, не всё потеряно». Он раскрывает перед вами свои карты долины.',r:{xp:5,reveal:6},done:1},
  r3:{x:'Профессор верит вам, вздыхает и платит за хлопоты.',r:{gold:2,xp:2},done:1},
  r4:{x:'Он видит ложь в ваших глазах. «Вы с ним заодно!» — и хватается за ружьё.',opts:[ATK(9,'Защищаться',{gold:4})]},
  r5:{x:'Вы уходите с ящиком. За спиной — проклятия профессора, носильщики остались без жалованья.',r:{gold:10},done:1}}},
 'sq-0-t':{title:'Вышка за холмами',start:'a',n:{
  a:{x:'Под ржавой радиовышкой — палатка. Худой радист в лихорадке прижимает к себе железный ящик и целится в вас из револьвера.',opts:[
   {l:'Опустить руки и заговорить',s:'cha',sk:'pers',dc:7,ok:'b',fail:'f'},{l:'Сбить ему жар',s:'mind',sk:'med',dc:7,ok:'c',fail:'f'},
   {l:'Выбить револьвер',s:'agi',sk:'stealth',dc:8,ok:'d',fail:'f'},{l:'«Беги. Скажу, что не нашёл»',kw:'sq0_truth',go:'e'},
   ATK(10,'Атаковать',{xp:2},['sq0_box']),LEAVE]},
  b:{x:'Феликс плачет: он хотел вернуть деньги, но заблудился в тумане. Он отдаёт ящик и обещает вернуться в лагерь.',r:{xp:3},kw:['sq0_box','sq0_back'],done:1},
  c:{x:'Жар спадает. Феликс приходит в себя: «Я вернусь к профессору сам. Скажите ему, что я не вор».',r:{xp:3},kw:['sq0_back'],done:1},
  d:{x:'Револьвер летит в траву. Феликс садится на землю и молча отдаёт ящик.',r:{xp:2},kw:['sq0_box'],done:1},
  e:{x:'Феликс суёт вам пачку купюр и исчезает в тумане.',r:{gold:5},kw:['sq0_let'],done:1},
  f:{x:'Выстрел мимо, вы падаете в грязь. «Убирайтесь!» — кричит радист.',r:{hp:-2},opts:[ATK(10,'Атаковать',{xp:2},['sq0_box']),{l:'Отступить',leave:1}]}}},
 'sq-1-g':{title:'Перекрёсток в тумане',pick:()=>hasKw('sq1_paid')||hasKw('sq1_bruno')?'r':hasKw('sq1_t')?'w':'a',start:'a',n:{
  a:{x:'На складном столике — три жестяных стакана. Шулер в широкополой шляпе улыбается: «Бывший боксёр Бруно проиграл мне двадцать монет и сбежал в холмы. Принесёте долг — половина ваша».',opts:[
   {l:'Согласиться',go:'t'},{l:'Сыграть с ним на ставку',s:'agi',sk:'stealth',dc:8,ok:'g1',fail:'g2'},{l:'Присмотреться к его костям',s:'mind',sk:'mech',dc:7,ok:'x',fail:'t'},
   ATK(11,'Напасть на шулера',{gold:6}),LEAVE]},
  t:{x:'Шулер подмигивает и отмечает холм на вашей карте.',kw:['sq1_t']},
  x:{x:'Вы замечаете, как он ловко прячет утяжелённую кость. Похоже, Бруно никому не должен. Шулер ничего не заметил и отмечает холм на карте.',kw:['sq1_t','sq1_cheat']},
  g1:{x:'Вы угадываете стакан! Шулер, кривясь, платит.',r:{gold:4},opts:[{l:'Взяться и за долг',go:'t'},LEAVE]},
  g2:{x:'Монеты уходят к шулеру.',r:{gold:-2},opts:[{l:'Взяться за долг',go:'t'},LEAVE]},
  w:{x:'«Где мои деньги?» — шулер тасует колоду, не глядя на вас.',opts:[{l:'Скоро будут',leave:1},ATK(11,'Напасть на шулера',{gold:6})]},
  r:{x:'«Ну что, принесли?»',opts:[
   {l:'Отдать деньги Бруно',kw:'sq1_paid',go:'r1'},{l:'«Бруно сам с тобой расплатится»',kw:'sq1_bruno',go:'r2'},
   {l:'Разоблачить шулера при всех',kw:'sq1_cheat',s:'cha',sk:'pers',dc:7,ok:'r3',fail:'r4'},ATK(11,'Напасть на шулера',{gold:6})]},
  r1:{x:'Шулер отсчитывает вашу половину и прячет остальное в шляпу.',r:{gold:6,xp:3},done:1},
  r2:{x:'Из тумана выходит Бруно. Шулер бледнеет, бросает кассу и убегает. Бруно хлопает вас по плечу: «Ты свой».',r:{gold:8,xp:3},hkw:['drug_boksera'],done:1},
  r3:{x:'Путники у костра видят краплёную кость. Шулера гонят прочь, а его выигрыш делят с вами.',r:{gold:5,xp:4},done:1},
  r4:{x:'Шулер выхватывает нож: «Ты пожалеешь, что полез».',opts:[ATK(11,'Защищаться',{gold:6})]}}},
 'sq-1-t':{title:'Холм боксёра',start:'a',n:{
  a:{x:'У костра на холме — огромный человек с перебитым носом. «Если ты от Лаки — давай решим это по-мужски».',opts:[
   {l:'Бороться на руках',s:'str',dc:8,ok:'b',fail:'c'},{l:'Выслушать его',s:'cha',sk:'pers',dc:6,ok:'d',fail:'c'},
   {l:'Рассказать про краплёные кости',kw:'sq1_cheat',go:'e'},ATK(12,'Подраться',{xp:2},['sq1_paid']),LEAVE]},
  b:{x:'Бруно хохочет и отдаёт кошель: «Честно победил — честно плачу».',r:{xp:3},kw:['sq1_paid'],done:1},
  c:{x:'Бруно легко кладёт вашу руку и отвешивает подзатыльник.',r:{hp:-2},opts:[ATK(12,'Подраться всерьёз',{xp:2},['sq1_paid']),{l:'Уйти',leave:1}]},
  d:{x:'Бруно рассказывает: шулер обыграл его нечестно. Денег он не отдаст, но готов пойти с вами и поговорить с Лаки сам.',r:{xp:2},opts:[{l:'Позвать Бруно с собой',go:'e'}]},
  e:{x:'Бруно багровеет и поднимается: «Пойдём к нему вместе».',r:{xp:3},kw:['sq1_bruno'],done:1}}},
 'sq-2-g':{title:'Голос в приёмнике',pick:()=>hasKw('sq2_log')||hasKw('sq2_rest')?'r':hasKw('sq2_t')?'w':'a',start:'a',n:{
  a:{x:'На камне потрескивает старый ламповый приёмник. Сквозь помехи — голос: «…говорит борт „Альбатрос“, 1931… мы упали к югу… найдите бортжурнал… отпустите нас…»',opts:[
   {l:'Ответить в эфир',go:'t'},{l:'Расшифровать координаты',s:'mind',sk:'nav',dc:7,ok:'c',fail:'t'},ATK(14,'Разбить приёмник',{xp:2,item:'c'}),LEAVE]},
  t:{x:'Голос повторяет: «…к югу… под крылом…». Вы примерно понимаете, где искать.',kw:['sq2_t']},
  c:{x:'Вы записываете точные координаты — и голос затихает с облегчением.',r:{xp:2},kw:['sq2_t']},
  w:{x:'Приёмник шипит: «…бортжурнал…»',opts:[{l:'Уйти',leave:1},ATK(14,'Разбить приёмник',{xp:2,item:'c'})]},
  r:{x:'«…вы нашли нас?..»',opts:[
   {l:'Прочитать в эфир последнюю запись журнала',kw:'sq2_log',go:'r1'},{l:'«Пилот упокоен»',kw:'sq2_rest',go:'r2'},
   {l:'Солгать, что никого не нашли',go:'r3'},ATK(14,'Разбить приёмник',{xp:2,item:'c'})]},
  r1:{x:'Голос дочитывает запись вместе с вами и затихает навсегда. В остывшем приёмнике остаётся медный жетон.',r:{xp:5,item:'r'},hkw:['golos'],done:1},
  r2:{x:'«…спасибо…» Помехи стихают. На карте вдруг ясно проступают тропы, которых вы не видели.',r:{xp:4,reveal:5},done:1},
  r3:{x:'Помехи взрываются воем, лампы вспыхивают красным.',r:{hp:-2},opts:[ATK(14,'Защищаться',{xp:2})]}}},
 'sq-2-t':{title:'Обломки «Альбатроса»',start:'a',n:{
  a:{x:'В зарослях — разбитый гидроплан. В кабине — пилот в истлевшей кожанке и лётном шлеме. Он медленно поворачивает к вам голову.',opts:[
   {l:'Прочитать молитву на старом языке',s:'mind',sk:'lore',dc:7,ok:'b',fail:'f'},{l:'Тихо забрать бортжурнал',s:'agi',sk:'stealth',dc:7,ok:'c',fail:'f'},
   ATK(13,'Сразиться',{xp:2},['sq2_rest','sq2_log']),LEAVE]},
  b:{x:'Мертвец склоняет голову и рассыпается прахом. Бортжурнал лежит на сиденье.',r:{xp:3},kw:['sq2_rest','sq2_log'],done:1},
  c:{x:'Журнал у вас. Пилот провожает вас пустыми глазницами.',r:{xp:2},kw:['sq2_log'],done:1},
  f:{x:'Мертвец рывком выбирается из кабины!',opts:[ATK(13,'Сразиться',{xp:2},['sq2_rest','sq2_log']),{l:'Бежать',leave:1}]}}}});
function sqJournal(){return SQ.map((q,n)=>{const G0=findCell(c=>c.sq===n&&c.sr==='g')[0],T0=findCell(c=>c.sq===n&&c.sr==='t')[0];if(!G0||!hasKw('sq'+n+'_t'))return'';
 const g=G0.c,t=T0&&T0.c,st=g.done?'завершено':t&&t.done?'вернуться к заказчику: '+mapName(G0.map)+', место '+g.n:'цель: '+(T0?mapName(T0.map)+', место '+t.n:'?');
 return`<div class="item"><div><b>Побочное · ${esc(q.n)}</b><div class="small mut">${esc(st)}</div></div></div>`}).join('')}
const epDef=key=>{if(EP[key])return EP[key];const gm=/^gq-(\d)-(g|t)-(\d+)-(valley|desert|isles)$/.exec(key||'');if(gm)return gqEp(+gm[1],gm[2],+gm[3],gm[4]);const m=/^(dialog|dig|art|event)-(\d+)$/.exec(key||'');return m?autoEp(m[1],+m[2]):null};
const epKey=c=>{if(c.relic||c.clue)return null;if(c.gq)return'gq-'+c.gq.a+'-'+c.gq.r+'-'+c.gq.n+'-'+c.gq.l;if(c.sq!=null&&SQ[c.sq])return'sq-'+c.sq+'-'+c.sr;if(c.t==='qs'){const q=G.quests[c.q],key='qs-'+q.tpl+'-'+c.s;return q.step===c.s&&EP[key]?key:null}if(c.t==='qg'){const q=G.quests[c.q];return q.step>=q.steps.length&&!q.done&&QBACK[q.tpl]?QBACK[q.tpl]:null}return AUTO_T.includes(c.t)&&epDef(c.t+'-'+c.k)?c.t+'-'+c.k:null};
// какой эпизод когда-либо будет на клетке (для каркаса летописца)
const epKeyAny=c=>{if(c.gq)return'gq-'+c.gq.a+'-'+c.gq.r+'-'+c.gq.n+'-'+c.gq.l;if(c.sq!=null||c.relic||c.clue)return null;if(c.t==='qs'){const key='qs-'+G.quests[c.q].tpl+'-'+c.s;return EP[key]?key:null}if(c.t==='qg')return QBACK[G.quests[c.q].tpl]||null;return AUTO_T.includes(c.t)&&epDef(c.t+'-'+c.k)?c.t+'-'+c.k:null};
const epStory=i=>{const s=STORY();if(!s)return null;const L=G.cur||'valley';const src=L==='valley'?s.eps:s.lands&&s.lands[L]&&s.lands[L].eps;return src&&src[i]||null};
const optLabel=(e,k,o)=>{const t=epStory(G.enc.cell);return(t&&t.o&&t.o[e.node+'.'+k])||o.l};
const hasKw=k=>(G.kw||[]).includes(k)||G.heroes.some(h=>(h.kw||[]).includes(k));
function epStart(i,key){const c=G.cells[i],ep=epDef(key),base=encFor(i),st=epStory(i);if(ep.title){base.title=ep.title;base.tag=c.sr==='g'||(c.gq&&c.gq.r==='g')?'Встреча':'Место '+num(i)}if(st&&st.t)base.title=st.t;
 G.enc={cell:i,e:{ep:key,node:ep.pick?ep.pick():ep.start,tag:base.tag,col:base.col,title:base.title,last:null,chips:[],spend:0}};commit();render()}
function epNode(e){return epDef(e.ep).n[e.node]}
function epText(e){const n=epNode(e),st=epStory(G.enc.cell);if(st&&st.n&&st.n[e.node])return st.n[e.node];if(e.ep.startsWith('back-')&&e.node==='a'){const c=G.cells[G.enc.cell],T=QX(c.q);if(T.back&&T.back!==QT[G.quests[c.q].tpl].back)return T.back+' '+n.x}return n.x}
function epOptState(h,o){if(o.kw&&!hasKw(o.kw))return'hide';if(o.req&&skillOf(h,o.req[0])<o.req[1])return'lock';if(o.item&&!eqList(h).includes(o.item)&&!h.inv.includes(o.item))return'lock';
 if(o.cost&&h.gold<o.cost)return'gold';if(o.ini&&(h.ini||0)<o.ini)return'ini';return'ok'}
function epEnter(h,next){const e=G.enc.e,n=epDef(e.ep).n[next],c=G.cells[G.enc.cell],chips=apply(h,n.r);
 for(const k of n.kw||[]){G.kw=G.kw||[];if(!G.kw.includes(k)){G.kw.push(k);chips.push({t:'Кодовое слово: '+KW[k],c:'s'})}}
 for(const k of n.hkw||[]){h.kw=h.kw||[];if(!h.kw.includes(k)){h.kw.push(k);chips.push({t:'В истории героя: '+KW[k],c:'s'})}}
 if(n.done)c.done=true;
 if(n.qstep){const q=G.quests[c.q],T=QX(c.q);q.step++;c.done=true;
  if(q.step>=q.steps.length){if(T.noBack){q.done=true;G.cells[q.giver].done=true;chips.push(...apply(h,{...T.r,seal:1}));log('Задание «'+T.n+'» выполнено. Печатей: '+G.seals+'.')}else chips.push({t:'Возвращайтесь: '+T.g.t,c:'g'})}
  else chips.push({t:'Следующая цель: '+T.st[q.step].t,c:'g'})}
 if(n.complete){const q=G.quests[c.q];q.done=true;c.done=true;log('Задание «'+QX(c.q).n+'» выполнено. Печатей: '+G.seals+'.')}
 e.node=next;e.chips=chips}
function epChoose(k){const e=G.enc.e,h=act(),o=(epNode(e).opts||[])[k];if(!o||epOptState(h,o)!=='ok')return;
 if(o.leave){if(e.last)actDone();else{G.enc=null;G.ph.s='act';commit();render()}return}
 if(o.fight!=null){const cell=G.enc.cell;log(h.name+' · '+e.title+': '+optLabel(e,k,o).toLowerCase()+' — бой!');G.enc=null;startFight(cell,o.fight);if(G.fight){G.fight.fr=o.fr||null;G.fight.wkw=o.wkw||[];commit();render()}return}
 if(o.cost){h.gold-=o.cost;h.gain.gold-=o.cost}
 if(o.ini)h.ini-=o.ini;
 let next=o.go,last={l:optLabel(e,k,o)};
 if(o.s){const spend=Math.min(e.spend||0,h.ini||0);const roll=1+Math.floor(Math.random()*6),st=h.stats[o.s],b=bonus(h,o.s)[0],skl=skillOf(h,o.sk);
  const ok=roll+st+b+skl+2*spend>=o.dc;if(spend){h.ini-=spend;e.spend=0}
  last={l:optLabel(e,k,o),roll,s:o.s,st,b,sk:o.sk,skl,ini:spend,dc:o.dc,ok};next=ok?o.ok:o.fail;
  if(ok&&o.sk)practice(h,o.sk,null)}
 else if(o.req)practice(h,o.req[0],null);
 e.last=last;epEnter(h,next);
 log(h.name+' · '+e.title+': '+optLabel(e,k,o).toLowerCase()+(last.s?(last.ok?' — успех':' — неудача'):'')+'.');
 commit();render()}
function epHTML(){const e=G.enc.e,h=act(),mine=myTurn(),n=epNode(e),L=e.last;
 const opts=(n.opts||[]).map((o,k)=>({o,k,st:epOptState(h,o)})).filter(x=>x.st!=='hide');
 const roll=L&&L.s?`<div class="roll"><div class="die" aria-label="Кубик: ${+L.roll}">${+L.roll}</div><div><div class="${L.ok?'ok':'bad'}">${L.ok?'Успех':'Неудача'}</div><div class="small mut">${esc(L.l)}: ${+L.roll} + ${esc(SN[L.s])} ${+L.st}${L.b?' + вещи '+(+L.b):''}${L.skl?' + '+esc(SKN[L.sk])+' '+(+L.skl):''}${L.ini?' + инициатива '+2*L.ini:''} = ${(+L.roll)+(+L.st)+(+L.b)+(+L.skl||0)+2*(+L.ini||0)}, нужно ${+L.dc}</div></div></div>`:L?`<p class="small mut">${esc(L.l)}</p>`:'';
 const hide=mine?'':'<button class="btn" data-a="hideenc" style="width:100%;margin-top:8px">Смотреть карту</button>';
 const ini=mine&&opts.some(x=>x.o.s)?`<div class="inirow"><span>Инициатива ${iniDots(h)}</span><button class="btn" data-a="spend" data-v="-1" aria-label="Меньше инициативы" ${(e.spend||0)<=0?'disabled':''}>−</button><b>+${2*(e.spend||0)}</b><button class="btn" data-a="spend" data-v="1" aria-label="Больше инициативы" ${(e.spend||0)>=(h.ini||0)||(e.spend||0)>=2?'disabled':''}>+</button><span class="small mut">каждый жетон +2 к проверке</span></div>`:'';
 const btns=opts.map(({o,k,st})=>{let ch='';
  if(o.s)ch=`${SN[o.s]}${o.sk&&skillOf(h,o.sk)?' + '+SKN[o.sk]+' '+skillOf(h,o.sk):o.sk?' · '+SKN[o.sk]:''} · сл. ${o.dc}<br><b>${Math.round(chance(h,o.s,o.dc,o.sk,e.spend||0)*100)}%</b>`;
  if(o.req)ch=st==='lock'?`нужно: ${SKN[o.req[0]]} ${o.req[1]}`:'<b>без проверки</b>';
  if(o.item)ch=st==='lock'?`нужно: ${esc(IT[o.item].n)}`:'<b>есть с собой</b>';
  if(o.cost)ch=(ch?ch+'<br>':'')+(st==='gold'?'не хватает золота · ':'')+o.cost+' золота';
  if(o.ini)ch=(st==='ini'?'нет инициативы · ':'')+'−'+o.ini+' инициатива';
  if(o.fight!=null)ch='<b>бой</b>';
  const ol=optLabel(e,k,o),lbl=o.kw?'✦ '+KW[o.kw]+': '+ol:o.req?'['+SKN[o.req[0]]+' '+o.req[1]+'] '+ol:ol;
  return`<button class="opt ${o.kw?'kwopt':''} ${o.req||o.item?'spec':''}" data-a="opt" data-k="${k}" ${!mine||st!=='ok'?'disabled':''}><span>${esc(lbl)}</span>${ch?`<span class="ch">${ch}</span>`:''}</button>`}).join('');
 const extra=opts.filter(x=>x.o.ini&&x.o.go),end=opts.length===extra.length;
 return aimg(encArt(G.enc.cell),'encart','',1)+gfNote(G.enc.cell)+clueNote(G.enc.cell)+`<div class="tag">${esc(e.tag)} · ${esc(h.name)}</div><h2>${esc(e.title)}</h2>${roll}<p>${esc(epText(e))}</p>${mine&&opts.some(x=>x.o.s)?tipHTML("check"):""}
 ${e.chips&&e.chips.length?`<div class="chips">${e.chips.map(c=>`<span class="chip ${['g','b','s'].includes(c.c)?c.c:''}">${esc(c.t)}</span>`).join('')}</div>`:''}
 ${mine?'':`<p class="small mut">Сейчас выбирает ${esc(h.name)}, а вы смотрите вместе.</p>`}
 ${end?(extra.length?`<div class="opts">${btns}</div>`:'')+(mine?`<div class="ctl2" style="margin-top:8px"><button class="btn pri" data-a="next">Дальше</button>${(h.ini||0)>0&&h.hp>0?'<button class="btn" data-a="more">Ещё действие · −1 инициатива</button>':''}</div>`:`<p class="small mut">Ждём, пока ${esc(h.name)} продолжит.</p>`)
 :ini+`<div class="opts">${btns}</div>`}${hide}`}
function cleanEp(e){if(!e||!epDef(e.ep)||!epDef(e.ep).n[e.node])return null;const L=e.last&&typeof e.last==='object'?e.last:null;
 return{ep:e.ep,node:e.node,tag:String(e.tag||'').slice(0,60),col:col(e.col),title:String(e.title||'').slice(0,80),spend:int(e.spend,0,2,0),
  last:L?{l:String(L.l||'').slice(0,120),roll:int(L.roll,0,6,0),s:SN[L.s]?L.s:null,st:int(L.st,0,30,0),b:int(L.b,0,9,0),sk:SKN[L.sk]?L.sk:null,skl:int(L.skl,0,9,0),ini:int(L.ini,0,2,0),dc:int(L.dc,0,30,0),ok:!!L.ok}:null,
  chips:(Array.isArray(e.chips)?e.chips:[]).slice(0,10).map(c=>({t:String(c&&c.t||'').slice(0,80),c:['g','b','s'].includes(c&&c.c)?c.c:''}))}}
// ---------- каркас эпизодов для летописца ----------
const KW_MEAN={zel_ogon:'предупреждение смотрителя маяка: зелёный огонь над водой опасен, к нему нельзя плыть',zv_karta:'звёздные ориентиры экспедиции 1931 года',
 dolg_ily:'контрабандистка Ила считает отряд честными людьми и друзьями',drug_boksera:'бывший боксёр-проводник считает героя другом и рассказал про боковой штрек в шахте',
 sova:'ручная сова юного натуралиста знает героя и прилетает на свист',pechat:'нелепая печать самозваного таможенника на ладони',
 dnevnik:'дневник начальника экспедиции 1931 года с именами участников',pesnya:'припев бродячего ансамбля, который «нравится камням»',
 mayak:'смотритель вписал героя в журнал маяка тумана; свет маяка помогает найти путь',golos:'голос участника экспедиции 1931 года из приёмника доверился герою',
 drug_zverey:'зоолог записал героя в друзья зверей; звери ему доверяют'};
function epEffect(n){const p=[];if(n.r&&Object.keys(n.r).length)p.push(fx(n.r));(n.kw||[]).forEach(k=>p.push('отряд узнаёт: '+KW_MEAN[k]));(n.hkw||[]).forEach(k=>p.push('герой запомнит навсегда: '+KW_MEAN[k]));
 if(n.complete)p.push('задание выполнено, заказчик отдаёт печать Врат');if(n.qstep)p.push('шаг задания выполнен');if(!n.opts)p.push('последняя сцена');return p.join('; ')}
function optKind(o){if(o.s)return'проверка: '+SN[o.s]+(o.sk?' + '+SKN[o.sk]:'');if(o.req)return'особый вариант для навыка «'+SKN[o.req[0]]+'»';if(o.kw)return'скрытый вариант, если отряд знает: '+KW_MEAN[o.kw];
 if(o.item)return'нужна вещь: '+IT[o.item].n;if(o.cost)return'стоит '+o.cost+' золота';if(o.ini)return'осмотреться ещё (за жетон инициативы)';return'выбор без проверки'}
function skEps(){const out=[];G.cells.forEach((c,i)=>{
 if(c.t==='danger'){const e=encFor(i,true);out.push({i,type:'Опасность',title:e.title,premise:e.text,nodes:[],options:[]});return}
 const key=epKeyAny(c);if(!key)return;const ep=epDef(key),base=encFor(i,true),nodes=[],options=[];
 for(const[id,n]of Object.entries(ep.n).sort((x,y)=>(x[0]===ep.start?-1:0)-(y[0]===ep.start?-1:0))){nodes.push({id,ref:n.x,effect:epEffect(n)});(n.opts||[]).forEach((o,j)=>{if(!o.leave)options.push({key:id+'.'+j,ref:o.l,kind:optKind(o)})})}
 out.push({i,type:TY[c.t][0],title:base.title,premise:base.text,nodes,options})});return out}
// летописец переписывает встречи всех трёх земель; возвращает обещание, которое выполняется, когда все части готовы
function skEpsLand(L){if((G.cur||'valley')===L)return skEps();const cur=G.cur||'valley';setMap(L);try{return skEps()}finally{setMap(cur)}}
function runEps(seed,main){const base={expedition:main?{title:main.title,intro:main.intro}:null,party:party(),keywords:KW_MEAN},jobs=[];
 const lands=[['valley',3],['desert',2],['isles',2]].filter(([L])=>L==='valley'||(G.maps&&G.maps[L])||(G.cur===L));
 for(const[L,parts]of lands){const all=skEpsLand(L);for(let k=0;k<parts;k++){const ch=all.filter((_,j)=>j%parts===k);if(!ch.length)continue;
  jobs.push(storyReq('eps',{...base,land:mapName(L),eps:ch}).then(r=>{const s=STORY();if(!G||G.seed!==seed||!s)return;
   const got={};(r.eps||[]).forEach(x=>{got[x.i]={t:x.title,n:Object.fromEntries((x.nodes||[]).map(z=>[z.id,z.x])),o:Object.fromEntries((x.options||[]).map(z=>[z.key,z.l]))}});
   if(L==='valley')setStory({...s,eps:{...(s.eps||{}),...got}});else{const lands={...(s.lands||{})};lands[L]={eps:{...((lands[L]&&lands[L].eps)||{}),...got}};setStory({...s,lands})}
   if(UI.scr==='game'&&!UI.sheet)render()}).catch(e=>console.warn('летописец, эпизоды:',e)))}}
 return Promise.all(jobs)}
