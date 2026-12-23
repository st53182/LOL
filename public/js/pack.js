// Туманный Компас — большой набор вещей и карт (картинки: scripts/gen-sheets.js рисует их листами по 16 и по 9).
// Строка вещи: id | название | место | бонусы | призвание:бонус | карта | тип | эффекты | описание для картинки (англ.)
// Эффекты: dmg6 hits2 block5 heal3 draw1 en1 weak1 vuln1 poison3 bleed2 burn2 stun1 frz1 fury1 thorns2 regen2 keep1 rnd3 chain2;
// c2 — цена усиления 2, x — сгорает, be — усиление даёт розыгрыш, aoe — по всем, all — всему отряду, fx=fire — вид заклинания, if=weak:dmg4 — бонус по состоянию.
const PSL={hd:'head',bd:'body',hn:'hand',of:'off',nk:'neck',ft:'feet'},PST={s:'str',a:'agi',m:'mind',c:'cha'},PCL={B:'blade',R:'ranger',S:'seer',D:'bard',K:'keeper'};
function packFx(s){const c={c:1,d:{}};for(const w of s.trim().split(/\s+/)){let m;
 if(w==='x'||w==='be'||w==='aoe'){c[w]=1;continue}if(w==='all'){c.d.all=1;continue}if((m=w.match(/^fx=(\w+)$/))){c.fx=m[1];continue}
 if((m=w.match(/^if=(\w+):(\w+?)(\d+)$/))){c.d.if={st:m[1],[m[2]]:+m[3]};continue}
 m=w.match(/^([a-z]+)(\d+)$/);if(!m){console.warn('набор: эффект',w);continue}if(m[1]==='c')c.c=+m[2];else c.d[m[1]]=+m[2]}return c}
const packB=s=>{const o={};for(const w of s.trim().split(/\s+/)){if(w)o[PST[w[0]]]=+w.slice(1)}return o};
const PACK_COMMON=`
minercap|Шахтёрская каска|hd|s1|B:s1|Луч во тьму|def|block5 vuln1|a dented yellow miner's hard hat with a round carbide lamp
furhat|Меховая ушанка|hd|s1|K:s1|Укутаться|def|block4 regen2|a warm grey fur trapper hat with ear flaps, no badge
beret|Берет репортёра|hd|c1|D:c1|Острое слово|skl|weak1 vuln1|a burgundy felt beret with a press card tucked in the band
divermask|Маска ныряльщика|hd|a1|R:a1|Задержать дыхание|def|block6 draw1|an oval rubber diving mask with a snorkel
gasmask|Противогаз|hd|m1|S:m1|Глухой вдох|def|block5 if=poison:block5|a green rubber respirator mask with two round lenses and a filter
headlamp|Налобный фонарь|hd|m1|K:m1|Поймать в луч|skl|vuln2|an elastic headlamp with a bright round lamp
bandana|Красная бандана|hd|a1|R:a1|Подмигнуть|skl|weak1 en1|a red cotton bandana folded into a triangle
beemask|Сетка пасечника|hd|c1|K:c1|Дымарь|skl|weak2|a beekeeper's straw hat with a hanging mesh veil
welder|Щиток сварщика|hd|s1|B:s1|Искры|atk|dmg4 burn2|a scratched dark steel welding mask with a small window
earphones|Наушники радиста|hd|m1|S:m1|Поймать волну|skl|draw2|black bakelite radio headphones with a coiled cable
visor|Козырёк картёжника|hd|c1|D:c1|Блеф|skl|weak1 draw1|a green translucent card dealer eyeshade visor
woolcap|Вязаная шапка|hd|s1|K:s1|Не мёрзнуть|def|block5 keep1|a chunky knitted navy wool beanie
monocle|Монокль антиквара|hd|m1|S:m1|Найти трещину|skl|vuln1 en1|a brass monocle on a thin black cord
chainvest|Кольчужная жилетка|bd|s1|B:s1|Звон колец|def|block7 thorns1|a sleeveless vest of small steel rings
labcoat|Лабораторный халат|bd|m1|S:m1|Пробирка в кармане|atk|dmg2 poison4|a stained white laboratory coat with test tubes in the pocket
raincoat|Рыбацкий дождевик|bd|a1|K:s1|Вода стекает|def|block6 heal1|a bright yellow oilskin fisherman's raincoat
sweater|Свитер с узором|bd|c1|K:c1|Домашнее тепло|def|block3 regen3|a thick knitted sweater with a pattern of small diamonds
apron|Кожаный фартук|bd|s1|B:s1|Подставить грудь|def|block8|a heavy blacksmith's leather apron
wetsuit|Гидрокостюм|bd|a1|R:a1|Вынырнуть|def|block5 en1|a black rubber diving suit folded over a hanger
tuxedo|Потёртый смокинг|bd|c1|D:c1|Выход на сцену|skl|weak2 regen1|a worn black dinner jacket with a bow tie
flightsuit|Комбинезон механика|bd|m1|R:m1|Гаечная хватка|atk|dmg4 en1|a grease-stained blue mechanic overall with tools in the pockets
furcoat|Тулуп|bd|s1|K:s1|Стерпеть удар|def|block6 regen1|a long shaggy sheepskin coat
cargo|Разгрузочный жилет|bd|a1|R:a1|Запасной карман|skl|draw2 block2|a khaki tactical expedition vest with many pouches
kimono|Стёганый халат|bd|m1|S:m1|Собраться с мыслями|skl|draw1 heal2|a quilted indigo robe with a sash
quilt|Лоскутная накидка|bd|c1|D:c1|Чужие истории|skl|weak1 heal2|a colourful patchwork cape
netcoat|Маскировочная сеть|bd|a1|B:a1|Слиться с травой|def|block9|a cloak of camouflage net with leaves and twigs
crowbar|Лом|hn|s1|B:s1|Сорвать замок|atk|dmg7|a heavy iron crowbar
wrench|Разводной ключ|hn|m1|R:m1|Ослабить гайки|atk|dmg4 weak1|a large rusty adjustable wrench
harpoon|Гарпун|hn|s1|R:s1|Подтянуть к себе|atk|dmg5 bleed2|a whaling harpoon with a barbed tip and a coil of rope
sickle|Серп травника|hn|a1|S:a1|Срезать под корень|atk|dmg3 bleed3|a curved herbalist sickle with a wooden handle
torch|Факел|hn|s1|K:s1|Ткнуть огнём|atk|dmg3 burn3|a burning wooden torch wrapped in cloth
slingshot|Рогатка|hn|a1|D:a1|Камень в лоб|atk|dmg3 hits2|a forked wooden slingshot with a rubber band
sabre|Парадная сабля|hn|c1|D:c1|Показной выпад|atk|dmg5 weak1|a ceremonial curved sabre with a tassel
hammer|Геологический молоток|hn|m1|S:m1|Простучать породу|atk|dmg4 vuln1|a geologist's rock hammer with a pointed end
whip|Кнут погонщика|hn|a1|B:a1|Щелчок|atk|dmg2 hits3|a long braided leather bullwhip
pipe|Обрезок трубы|hn|s1|B:s1|Глухой удар|atk|dmg5 vuln1|a bent piece of lead pipe with tape on the grip
cleaver|Тесак кока|hn|s1|K:s1|Рубить не глядя|atk|dmg6 bleed1|a wide ship cook's cleaver
dart|Метательные ножи|hn|a1|R:a1|Веер ножей|atk|dmg2 rnd3|a leather roll with three throwing knives
bow|Складной лук|hn|a1|B:a1|Стрела из тумана|atk|dmg5 draw1|a compact recurve hunting bow with two arrows
cane|Трость с секретом|hn|c1|D:c1|Клинок из трости|atk|dmg4 bleed2|an elegant black walking cane with a hidden blade half drawn
syringe|Ампула и шприц|hn|m1|S:m1|Укол|atk|dmg1 poison5|a glass and steel syringe with a green liquid
shieldlid|Крышка от бочки|of|s1|B:s1|Прикрыться крышкой|def|block8|a round wooden barrel lid used as a shield
alarm|Будильник|of|m1|K:m1|Внезапный звон|skl|stun1 x|a twin bell mechanical alarm clock
map2|Чужая карта|of|m1|R:m1|Короткий путь|skl|draw1 en1|a torn hand-drawn map with a red cross
mirror2|Карманное зеркальце|of|c1|D:c1|Солнечный зайчик|skl|vuln1 weak1|a small round pocket mirror reflecting a flash
thermos|Термос|of|c1|K:c1|Горячий чай|skl|heal3|a dented steel thermos with steam rising from the cup
geiger|Счётчик Гейгера|of|m1|S:m1|Треск нарастает|skl|vuln2 draw1 c2|a boxy yellow geiger counter with a probe
grapnel|Кошка с тросом|of|a1|R:a1|Зацепить и дёрнуть|atk|dmg3 vuln1|a four-pronged grappling hook with thin rope
umbrella|Чёрный зонт|of|c1|D:c1|Раскрыть зонт|def|block6 weak1|a large black umbrella half open
firstaid|Сумка медика|of|m1|S:m1|Быстрая повязка|skl|heal2 regen2|a canvas medic's shoulder bag with bandages, no symbols
smoke|Дымовая шашка|of|a1|R:a1|Завеса|skl|weak2 x en1|a grey canister releasing curls of smoke
bell2|Ручной колокольчик|of|c1|D:c1|Чистый звук|skl|weak1 regen1|a small brass hand bell with a wooden handle
trap2|Стальной капкан|of|s1|B:s1|Захлопнуть|skl|bleed3 vuln1|a toothed steel jaw trap
lamp2|Лампа летучая мышь|of|m1|K:m1|Прибавить огня|atk|dmg2 burn3|a small green kerosene storm lamp
bucket|Помятое ведро|of|s1|K:s1|Окатить|skl|weak1 heal1|a dented tin bucket full of water
whistle|Боцманский свисток|nk|c1|K:c1|Все ко мне|def|block3 all|a silver bosun's whistle on a chain
scarf|Длинный шарф|nk|c1|D:c1|Отвлечь взгляд|def|block5 draw1|a very long striped wool scarf
stetho|Стетоскоп|nk|m1|S:m1|Услышать слабое место|skl|vuln2|a doctor's stethoscope with black tubing
coin|Монета с дыркой|nk|c1|D:c1|Орёл или решка|skl|en1 draw1 x|an ancient coin with a square hole on a string
tooth|Акулий зуб|nk|s1|B:s1|Оскал|atk|dmg4 fury1|a big shark tooth on a cord
dogtag|Стёртый жетон|nk|s1|B:s1|За тех, кто пропал|def|block5 fury1 c2|a pair of worn blank metal identity tags on a chain
pocketwatch|Часы на цепочке|nk|a1|R:a1|Поймать момент|skl|en1 weak1|a silver pocket watch with a cracked glass
prism|Стеклянная призма|nk|m1|S:m1|Разложить свет|atk|dmg3 vuln1 en1 c2|a triangular glass prism casting a small rainbow
herbs|Мешочек трав|nk|m1|K:m1|Горький отвар|skl|regen3|a small linen pouch of dried herbs on a string
keyring|Связка ключей|nk|a1|R:a1|Подобрать ключ|skl|draw1 vuln1|a big iron ring with many old keys
ocarina|Глиняная свистулька|nk|c1|D:c1|Птичий голос|skl|weak2 c2 draw1|a small clay bird-shaped ocarina
magnet|Подковный магнит|nk|m1|R:m1|Притянуть железо|def|block6 vuln1|a red horseshoe magnet with iron filings
locket2|Фото в рамке|nk|c1|K:c1|Ради кого идём|def|block4 heal2|a tiny brass photo frame pendant with a faded landscape photo
snowshoes|Снегоступы|ft|s1|B:s1|Твёрдый шаг|def|block6 keep1|a pair of wooden snowshoes with rawhide lacing
sandals|Плетёные сандалии|ft|a1|D:a1|Лёгкий шаг|def|block4 draw1|a pair of woven leather sandals
skates|Коньки|ft|a1|R:a1|Проскользить|atk|dmg3 block3|a pair of old steel ice skates with leather straps
galoshes|Галоши|ft|m1|S:m1|Не промокнуть|def|block5 heal1|a pair of shiny black rubber galoshes
climbboots|Скальные туфли|ft|a1|B:a1|Зацепиться|def|block5 en1 c2|a pair of climbing shoes with chalk dust
spurs|Сапоги со шпорами|ft|s1|B:s1|Пнуть|atk|dmg5 bleed1|a pair of cowboy boots with star spurs
flippers|Ласты|ft|a1|R:a1|Уйти в глубину|def|block7|a pair of green rubber diving fins
dancing|Лаковые туфли|ft|c1|D:c1|Чечётка|skl|weak1 vuln1 en1 c2|a pair of shiny black patent leather tap dancing shoes
clogs|Деревянные башмаки|ft|s1|K:s1|Топнуть|atk|dmg4 weak1|a pair of carved wooden clogs
slippers|Войлочные тапки|ft|m1|S:m1|Неслышный шаг|def|block4 regen1 en1 c2|a pair of cosy grey felt slippers
gaiters|Брезентовые гетры|ft|a1|B:s1|Перешагнуть|def|block5 bleed1|a pair of canvas gaiters with leather buckles
stilts|Ходули|ft|c1|D:a1|Взгляд с высоты|skl|vuln1 draw1|a pair of short wooden stilts with leather straps`;
// Артефакты. Последнее поле перед описанием — комплект (см. SETS), пусто — вещь сама по себе.
const PACK_RARE=`
st_helm|Шлем водолаза|hd|s1 m1|K:s1|Стеклянный взгляд|def|block8 keep1|tide|a copper deep-sea diving helmet with round windows, water dripping
st_suit|Костюм глубины|bd|s2|K:s1|Давление толщи|def|block10 thorns2|tide|a heavy canvas deep-sea diving suit with a copper collar
st_boots|Свинцовые башмаки|ft|s1 a1|K:s1|Поступь по дну|atk|dmg6 block4|tide|a pair of massive lead diving boots with brass toes
sg_mask|Маска стеклянной осы|hd|a2|R:a1|Сотни глаз|skl|vuln2 en1|hive|a mask shaped like a glass wasp head with amber faceted eyes
sg_sting|Стеклянное жало|hn|a1 s1|R:a1|Укол жалом|atk|dmg4 poison5|hive|a dagger made of a translucent glass stinger with amber venom inside
sg_wings|Плащ из крыльев осы|bd|a1 c1|R:a1|Гул крыльев|def|block6 all|hive|a cape of overlapping transparent iridescent wasp wings
sr_crown|Венок из корней|hd|m1 c1|S:m1|Шёпот леса|skl|regen4 weak1|root|a crown woven of living roots with tiny green buds
sr_staff|Посох живого дерева|hn|m2|S:m1|Корни хватают|atk|dmg4 weak2|root|a staff of living twisted wood sprouting leaves
sr_belt|Амулет из жёлудя|nk|m1 s1|S:m1|Прорасти|def|block5 regen3|root|a giant golden acorn pendant wrapped in a vine
ss_eye|Глаз наблюдателя|nk|m2|S:m1|Взгляд сверху|skl|vuln2 draw1|star|a glass eye with a galaxy inside held in a silver claw pendant
ss_astro|Живая астролябия|of|m1 a1|R:m1|Созвездие удачи|skl|draw2 en1|star|an ornate brass astrolabe whose rings float and glow
ss_robe|Мантия звездочёта|bd|m1 c1|S:m1|Звёздный дождь|atk|fx=storm dmg3 rnd3|star|a midnight blue robe with stars that really shine
sb_skull|Череп-наплечник|bd|s2|B:s1|Костяной оскал|def|block7 thorns3|bone|a shoulder armour made of a horned animal skull and leather
sb_axe|Костяной топор|hn|s2|B:s1|Раскроить|atk|dmg8 bleed2|bone|a primitive axe with a blade of sharpened giant bone
sb_neck|Ожерелье из позвонков|nk|s1 a1|B:s1|Счёт побед|atk|dmg4 fury2 c2|bone|a necklace of large animal vertebrae
sc_hat|Цилиндр фокусника|hd|c2|D:c1|Туз в шляпе|skl|draw3 c2|trick|a tall black magician's top hat with cards flying out
sc_gloves|Белые перчатки|of|c1 a1|D:c1|Ловкость рук|skl|en2 x|trick|a pair of white magician's gloves with a floating card between them
sc_cape|Плащ исчезновения|bd|c1 a1|D:c1|Его здесь нет|def|block12 x draw1|trick|a black cape with a red silk lining that fades into stars
si_shard|Клинок вечного льда|hn|a1 m1|K:a1|Ледяной порез|atk|fx=frost dmg5 weak1 frz1|ice|a sword carved of clear blue eternal ice, frost mist
si_cloak|Плащ метели|bd|a1 s1|K:s1|Белая мгла|def|block8 weak1|ice|a white fur cloak with snowflakes swirling around it
si_heart|Ледяное сердце|nk|m1 s1|K:m1|Остановить кровь|skl|stun1 heal2 x|ice|a heart-shaped blue ice crystal on a silver chain
sf_gloves|Перчатки кочегара|of|s1 m1|B:s1|Горсть углей|atk|fx=fire aoe dmg2 burn2 c2|forge|a pair of scorched leather stoker gloves holding glowing coals
sf_boots|Сапоги по углям|ft|s1 a1|B:a1|Огненный след|atk|dmg4 burn3|forge|a pair of iron-soled boots with glowing embers on the soles
sf_hammer|Молот из горна|hn|s2|B:s1|Раскалённый удар|atk|dmg7 burn3 c2|forge|a blacksmith hammer with a red-hot glowing head
sv_mirror|Щит-зеркало|of|a1 c1|K:a1|Вернуть удар|def|block7 thorns4|salt|a round polished shield of mirror-like salt crystal
sv_dress|Соляная броня|bd|s1 c1|K:s1|Белая корка|def|block11 keep1 c2|salt|a breastplate of white and pink salt crystals
sv_ring|Слеза соляной вдовы|nk|c2|D:c1|Горькая слеза|skl|weak2 poison3|salt|a teardrop-shaped pink salt crystal pendant
sd_lamp|Лампа мёртвого смотрителя|of|m1 c1|K:m1|Зелёный огонь|atk|fx=wraith aoe dmg2 weak1 c2|dead|a lantern with an eerie green ghost flame
sd_coat|Бушлат призрака|bd|c1 s1|K:c1|Пройти насквозь|def|block9 en1 c2|dead|a semi-transparent ghostly navy pea coat with brass buttons
sd_boots|Шаги без следов|ft|a1 c1|D:a1|Бесшумно|def|block6 draw1 en1 c2|dead|a pair of ghostly pale boots hovering above the ground
u_clock|Часы, идущие назад|nk|a1 m1|R:m1|Ещё один миг|skl|en2 draw2 x c2||a golden pocket watch with hands blurring backwards and tiny sparks
u_book|Книга, что пишет сама|of|m2|S:m1|Прочесть исход|skl|draw3 weak1 c2||an open book with a quill writing by itself in glowing ink
u_violin|Скрипка без струн|of|c2|D:c1|Немая соната|skl|stun1 weak1 regen2 x||a violin without strings glowing with soft sound waves
u_gun|Пушка на керосине|hn|s1 m1|R:s1|Огненный плевок|atk|fx=fire aoe dmg4 burn2 c2||a homemade brass kerosene hand cannon with a small flame
u_cat|Каменный кот|nk|a1 c1|D:a1|Девять жизней|def|block5 heal4||a small carved stone cat figurine with glowing green eyes
u_glove|Рука великана|hn|s2|B:s1|Каменная пощёчина|atk|dmg9 stun1 c2 x||a huge moss-covered stone gauntlet
u_kite|Воздушный змей|of|a2|R:a1|Взлететь над боем|def|block7 en1||a patterned paper kite with a long glowing tail
u_moon|Осколок луны|nk|m1 c1|S:c1|Лунный прилив|skl|heal4 vuln1||a glowing pale crescent moon fragment on a chain
u_shoe|Башмаки ветра|ft|a2|R:a1|Обогнать удар|def|block5 draw2||a pair of leather boots with small whirlwinds around them
u_bee|Медовый фонарь|of|c1 m1|K:c1|Золотой мёд|skl|heal3 regen3 c2||a glass lantern filled with glowing golden honey and one bee`;
// Комплекты: три артефакта. Два надето — бонус, три — ещё и карта комплекта.
const SETS={tide:{n:'Глубина',b:{str:1},card:'s_tide'},hive:{n:'Улей',b:{agi:1},card:'s_hive'},root:{n:'Живой лес',b:{mind:1},card:'s_root'},star:{n:'Звездочёт',b:{mind:1},card:'s_star'},
 bone:{n:'Зверобой',b:{str:1},card:'s_bone'},trick:{n:'Фокусник',b:{cha:1},card:'s_trick'},ice:{n:'Вечная мерзлота',b:{agi:1},card:'s_ice'},forge:{n:'Кочегар',b:{str:1},card:'s_forge'},
 salt:{n:'Соляной двор',b:{cha:1},card:'s_salt'},dead:{n:'Последняя вахта',b:{cha:1},card:'s_dead'}};
// Карты-находки (после боя, 1 из 3) и карты комплектов (s_): id | название | тип | эффекты | описание для картинки
const PACK_CARDS=`
s_tide|Удар прилива|atk|fx=blast aoe dmg6 weak1 c2|a colossal wave crashing over foggy monsters, a diver in copper helmet raising a hand
s_hive|Весь рой|atk|dmg2 rnd6 poison2 c2|a swarm of glass wasps attacking a monster on command
s_root|Лес встаёт|def|block8 regen3 all c2|giant roots rising from the ground to shield explorers
s_star|Падение созвездия|atk|fx=storm dmg6 chain4 c2|a constellation falling from the night sky as bolts of light
s_bone|Пир зверобоя|atk|dmg7 hits2 bleed3 c2|a hunter in bone armour striking with two bone axes
s_trick|Большое исчезновение|skl|stun1 en2 draw1 x c2|a magician bowing as a monster vanishes in a cloud of cards
s_ice|Вечная зима|atk|fx=frost aoe dmg4 frz1 weak2 c2|a blizzard freezing a row of monsters solid
s_forge|Сердце горна|atk|fx=fire aoe dmg4 burn4 c2|a stoker opening a furnace door, a river of fire bursting out
s_salt|Соляной столп|def|block14 thorns5 keep1 c2|a monster turning into a pillar of salt while hitting a crystal shield
s_dead|Смена караула|skl|weak3 heal4 en1 c2|ghostly lighthouse keepers with green lanterns standing around the living
n_ricochet|Рикошет|atk|dmg4 chain2|a bullet ricocheting between stone pillars with sparks
n_uppercut|Удар снизу|atk|dmg6 vuln1 c2|an explorer delivering an uppercut to a stone brute
n_flurry|Град ударов|atk|dmg2 hits4 c2|a blur of many quick punches against a fog creature
n_execute|Добить|atk|dmg5 if=vuln:dmg6|a determined explorer finishing off a cracked stone monster
n_backstab|Из-за спины|atk|dmg4 if=weak:dmg5 be|an explorer striking from the shadows behind a cloaked figure
n_boulder|Обрушить валун|atk|dmg11 c2 x|explorers levering a huge boulder down a slope onto a beast
n_axe|Бросок топора|atk|dmg7 draw1 c2|a hatchet spinning through the foggy air toward a monster
n_ram|Таран|atk|dmg5 block5 c2|an explorer charging with a shoulder behind a wooden door
n_oil|Горящий след|atk|dmg3 burn3|a trail of burning kerosene racing over the ground to a beast
n_lamp|Разбить лампу|atk|fx=fire aoe dmg2 burn2 x|a kerosene lamp shattering in flames among monsters
n_net|Метнуть сеть|skl|weak2 vuln1 c2|a fishing net thrown over a struggling wolf of fog
n_pit|Волчья яма|skl|stun1 bleed1 x|a beast falling into a hidden pit trap
n_spear|Копьё из палатки|atk|dmg5 bleed2|an explorer thrusting a tent pole spear forward
n_shot|Точный выстрел|atk|dmg8 c2 be|an explorer aiming a hunting rifle through fog
n_two|С двух рук|atk|dmg4 hits2 be c2|an explorer with a machete in one hand and a hatchet in the other
n_salt|Горсть соли|atk|dmg2 vuln2|a handful of salt thrown into the face of a ghost
n_acid|Склянка кислоты|atk|dmg2 poison4 vuln1 c2|a glass flask of green acid shattering on stone armour
n_swamp|Болотный газ|atk|fx=mist aoe dmg1 weak2 c2|yellow-green swamp gas rolling over monsters
n_bees|Растревожить улей|atk|dmg1 rnd6|a wild hive falling and bees swarming a monster
n_avalanche|Лавина|atk|fx=frost aoe dmg5 frz1 x c2|a snow avalanche sweeping monsters off a mountain path
n_lightning|Поймать молнию|atk|fx=storm dmg5 chain3 x c2|an explorer holding a metal rod catching lightning
n_tesla|Провода под током|atk|fx=storm dmg3 chain3|sparking electric cables whipping around monsters
n_mine|Подрывной заряд|atk|fx=blast aoe dmg7 x c2|a bundle of explosives detonating at a cave entrance
n_gust|Порыв бури|atk|fx=storm aoe dmg2 vuln1|a violent gust of wind knocking monsters back
n_bite|Зуб за зуб|atk|dmg4 fury1 bleed1 c2|a bruised explorer grinning and hitting back
n_blood|Второй ветер|atk|dmg5 heal2|a wounded explorer rising with new strength and striking
n_turtle|Глухая стойка|def|block11 c2|an explorer crouching behind a big metal shield under blows
n_parry|Отбить клинком|def|block5 thorns3|a machete parrying a stone claw with sparks
n_trench|Окопаться|def|block7 keep1 regen1 c2|explorers digging a trench with sandbags in the fog
n_tarp|Натянуть тент|def|block4 all|explorers pulling a canvas tarp over the group in a storm
n_hands|Плечом к плечу|def|block5 fury1 all c2|four explorers standing shoulder to shoulder with lanterns
n_smoke|Дымовая стена|def|block6 weak1|a wall of white smoke hiding the retreating explorers
n_mirror|Зеркальный обман|def|block7 vuln1 c2|a monster attacking its own reflection in black glass
n_roll|Перекат|def|block4 en1|an explorer rolling under a swinging stone fist
n_ropeb|Верёвочный мост|def|block6 draw1|an explorer crossing a rope bridge away from a beast
n_patch|Залатать броню|def|block5 heal2|hands mending a torn leather jacket by lamp light
n_fire|Круг костров|def|block5 thorns2 burn1 c2|a ring of campfires keeping dark shapes away
n_hold|Держать дверь|def|block8 weak1 c2|an explorer holding a wooden door against something huge
n_ghost|Тихая тропа|def|block3 draw2|explorers sneaking on a narrow path past a sleeping giant
n_moss|Моховая повязка|def|block3 regen3|a bandage of glowing green moss on an arm
n_plan|Чертёж на песке|skl|draw2 weak1 c2|a hand drawing a battle plan in the sand by lantern light
n_joke|Глупая шутка|skl|weak2 heal1|a laughing explorer waving his arms by a campfire while a puzzled hairy monster scratches its head
n_scream|Крик в эфир|skl|vuln2 weak1 c2|an explorer shouting into a field radio, sound waves visible
n_stare|Смотреть в упор|skl|weak1 vuln1 en1 c2|a close duel of stares between an explorer and a faceless figure
n_tea|Привал с чаем|skl|heal3 all c2|explorers sharing hot tea around a small stove
n_song|Песня у костра|skl|regen2 fury1 c2|an explorer playing guitar at a campfire, warm light
n_medic|Полевая операция|skl|heal6 x c2|a field medic working under a lamp in a tent
n_drink|Глоток из фляги|skl|en1 heal1 fury1 c2 x|an explorer drinking from a steel flask before battle
n_coin|Подбросить монету|skl|en2 weak1 x|a silver coin spinning in the air, a tense face behind
n_curse|Древнее проклятие|skl|poison4 weak1 c2|glowing spiral runes wrapping around a monster
n_rune|Знак на камне|skl|vuln1 poison2 draw1 c2|a hand tracing a glowing spiral sign on a rock
n_spider|Чужой яд|skl|poison5|venom dripping from a fang into a glass vial
n_hypno|Маятник|skl|stun1 x draw1 c2|a pocket watch swinging hypnotically before a beast
n_bait|Приманка|skl|vuln2 block3|a piece of meat hanging as bait, a beast sniffing it
n_echo|Эхо в тумане|skl|weak1 draw2 c2|three translucent ghostly copies of the same explorer in khaki field jacket and wide-brimmed hat stepping out of the fog behind him
n_magnesium|Магниевая вспышка|skl|stun1 vuln1 x c2|an old camera magnesium flash blinding monsters
n_notes|Шпаргалка|skl|draw3 x|a hand holding small crumpled notes with sketches
n_wind|По ветру|skl|en1 draw1 regen1 c2|an explorer running with the wind, coat flying
n_totem|Поставить тотем|skl|fury2 regen1 c2|an explorer driving a carved wooden totem into the ground
n_wolf|Приручить волка|atk|fx=spirit dmg3 rnd3 fury1 c2|a fog wolf fighting on the side of an explorer
n_raven|Стая воронов|atk|fx=spirit aoe dmg3 bleed1 c2|a flock of ravens diving at monsters
n_spirit|Рука мёртвого друга|def|fx=mist block6 heal2 all c2 x|a ghostly hand shielding an explorer
n_quake|Топнуть о землю|atk|fx=blast aoe dmg3 vuln1 c2|the ground cracking open under monsters' feet
n_star|Звёздная пыль в глаза|skl|weak1 vuln1 poison1|glittering star dust thrown into a monster's eyes
n_last|Последний рубеж|def|block9 fury1 x c2|a lone explorer standing on a stone stair before a horde
n_rescue|Вытащить своего|def|block6 heal1 be c2|an explorer dragging a wounded friend away by the backpack strap
n_dig|Подкоп|skl|vuln2 draw1 c2|explorers digging a narrow tunnel under a stone wall
n_whistle|Свистнуть отряду|skl|en1 draw1 c2|an explorer whistling with two fingers, friends turning around in fog
n_ladder|Сбросить лестницу|atk|dmg6 weak1 c2|a wooden ladder thrown down on a climbing monster
n_dawn|Дождаться рассвета|def|block4 regen2 all c2|first sunlight breaking the fog over tired explorers
n_gamble|Ва-банк|atk|dmg14 c3 x|an explorer leaping off a cliff onto a huge beast with a harpoon`;
const PACK_IT=[],PACK_CD=[];
for(const[src,r]of [[PACK_COMMON,0],[PACK_RARE,1]])for(const ln of src.trim().split('\n')){const p=ln.split('|');const[id,n,sl,b,cl,cn,ct,fx]=p,en=p[p.length-1],set=r?p[8]:'';
 if(IT[id]){console.warn('набор: такая вещь уже есть —',id);continue}const[ck,cs]=cl.split(':');
 CARDS['p_'+id]={n:cn,t:ct,...packFx(fx),it:id,pic:'item-'+id};
 IT[id]={n,sl:PSL[sl],b:packB(b),cls:PCL[ck],cb:packB(cs),card:'p_'+id,en,...(r?{r:1}:{}),...(set?{set}:{})};PACK_IT.push(id);
 }
// отдельно от COMMON и RARE: те участвуют в раскладке карты по зерну, и готовые истории съехали бы с клеток
const COMMON2=PACK_IT.filter(k=>!IT[k].r),RARE2=PACK_IT.filter(k=>IT[k].r);
for(const ln of PACK_CARDS.trim().split('\n')){const[id,n,t,fx,en]=ln.split('|');if(CARDS[id]){console.warn('набор: такая карта уже есть —',id);continue}
 const c={n,t,...packFx(fx),en};CARDS[id]=c;PACK_CD.push(id);if(id[0]==='s'){c.set=Object.keys(SETS).find(k=>SETS[k].card===id);continue}RWD.push(id);
 const d={...c.d};for(const k of ['dmg','block','heal','poison','bleed','regen','thorns','burn'])if(d[k])d[k]=Math.ceil(d[k]*1.4);if(d.if)d.if={...d.if};CARDS[id+'_up']={...c,n:n+' +',d,up:1,base:id,img:id}}
// комплекты: сколько частей надето
const setCnt=h=>{const n={};eqList(h).forEach(id=>{const s=IT[id]&&IT[id].set;if(s)n[s]=(n[s]||0)+1});return n};
const setB=(h,s)=>{const n=setCnt(h);let v=0;for(const k in n)if(n[k]>=2)v+=SETS[k].b[s]||0;return v};
const setCards=h=>{const n=setCnt(h);return Object.keys(n).filter(k=>n[k]>=3).map(k=>SETS[k].card)};
const setStr=it=>{const S=it&&it.set&&SETS[it.set];if(!S)return'';return'Комплект «'+S.n+'»: 2 вещи — '+Object.entries(S.b).map(([k,v])=>SN[k].toLowerCase()+' +'+v).join(', ')+'; 3 вещи — карта «'+CARDS[S.card].n+'»'};

/* ---------- карты на разные стратегии ---------- */
// id | имя | тип | вид заклинания | действие числами боя (ключи — в battle.js) | описание для картинки
// b_ — для приспешника, z_ — против чужого, q_ — снять состояния и под разные стратегии. Метка rare — в лавке не продаётся.
const PACK_NEW=`
b_fangs|Точёные клыки|skl||c1 draw1 pb.atk3|an explorer sharpening the fangs of a big white fog wolf with a file by lantern light
b_feed|Сытный паёк|def||c1 sh5 pb.hp16 pb.atk1|an explorer feeding a huge friendly mossy creature from a mess tin
b_sic|Фас!|skl||c1 vuln1 pb.act1|an explorer pointing forward, a fog wolf leaping at the enemy
b_howl|Общий вой|atk|spirit|c1 dmg5 pb.atk1 pb.all1|an explorer and a white wolf howling together at a pale moon
b_venom|Ядовитая слюна|skl||c2 dmg4 pb.wound1 pb.atk1|an ice spider with glowing green venom dripping from its fangs
b_shield|Живой заслон|def||c2 sh11 pb.hp18 pb.atk2|a massive root creature standing in front of an explorer, shielding them
b_fire|Общий костёр|def||c2 heal7 pb.hp6 pb.heal1 pb.all1|a wounded explorer and a shaggy creature warming at the same small campfire
b_last|Последний приказ|atk|spirit|rare c2 dmg7 draw1 pb.sac1|a loyal spirit beast dissolving into bright light as it charges forward
b_alpha|Вожак стаи|skl|roar|rare c3 sh6 pow1 pb.atk4 pb.hp16|an enormous armoured white wolf with an explorer's hand on its mane
q_gauze|Тугая повязка|def||c1 heal2 cl=wound cw3|hands tightly bandaging a bleeding forearm, close view
q_salts|Нюхательная соль|skl||c1 draw1 cl=weak+vuln|a dazed explorer waking up from a small glass vial of smelling salts
q_wash|Живая вода|def||c2 sh7 cl=all cw3|an explorer washing their face in a glowing clear spring among ruins
q_camp|Общий лазарет|def||c2 sh3 heal2 all cl=all cw2|a field hospital tent at night, a medic treating several explorers on cots
q_charm|Оберег путника|def||c1 sh2 wrd1|a hand holding a small carved wooden amulet that glows and pushes dark fog away
q_back|Вернуть хворь|skl|wraith|rare c3 weak1 mir cw2|an explorer pushing a cloud of dark sickness out of their own body toward a monster
q_crack|Вскрыть панцирь|atk||c2 dmg6 brk|a crowbar cracking open the stone shell of a beast, shards flying
q_bash|Щитом в лоб|atk||c2 dmg4 dsh.9|an explorer smashing a round metal shield into a monster's face
q_wall|Стена терпения|def||rare c3 sh21 hold|an explorer waiting calmly behind a tall wall of stacked stones while claws scratch at it
q_rip|Разбередить рану|atk||c2 dmg6 pw1.2|a hooked blade catching an old glowing wound on a beast's side
q_rot|Зараза ползёт|skl||rare c2 wound1 dbl4|green poison veins spreading quickly over a stone monster's body
q_corner|Прижатый к стене|atk||c2 dmg9 low9|a battered explorer with their back to a cave wall striking out fiercely
q_pact|Кровавая плата|atk||c1 dmg12 self6|an explorer cutting their palm, a red glowing blade in the other hand
q_sip|Выпить тепло|atk|wraith|c2 dmg8 ls.5 el=cold|frosty glowing threads of warmth flowing from a monster into an explorer's hand
q_breath|Глубокий вдох|def||c1 nx2|an explorer with closed eyes breathing in slowly on a cold cliff edge, vapour in the air
q_new|Сменить план|skl||c0 re1|an explorer crumpling a map and pulling a fresh one from a leather case
q_finale|Финальный росчерк|atk||c1 dmg2 cmb3|a fast swordlike stroke of a machete leaving a trail of light, final blow
q_rest|Долгий привал|def||c2 regen4|explorers sleeping peacefully beside a stove in a canvas tent while fog waits outside
b_blood|Молодая кровь|def||c1 sh2 pb.gr1|a young white fog wolf growing larger, three overlapping silhouettes of increasing size
b_train|Выучка|skl||c1 draw1 pb.atk1 pb.hp6|a woman explorer training a shaggy beast with a wooden stick and a whistle
b_hunger|Голод зверя|skl||c1 self3 pb.atk5|a hungry wolf-like fog beast with glowing eyes sniffing at an explorer's bandaged hand
b_scent|Взять след|skl||c1 vuln1 pb.atk2|a fog wolf with nose to the ground following glowing footprints, explorer behind with lantern
b_milk|Тёплое молоко|def||c1 heal3 pb.hp10 pb.heal1|an explorer pouring warm milk from a flask into a bowl for a small glowing slug creature
b_bone|Костяная броня|def||c1 sh5 pb.sh18 pb.atk1|a big beast wearing armour made of bones and leather straps
b_armor|Шипастый ошейник|def||c2 pb.hp10 pb.arm4|a mossy creature with a spiked iron collar standing guard in front of a tent
b_frost|Морозное дыхание|skl|frost|c2 weak1 pb.weak1 pb.atk1|an ice spider breathing a cone of freezing mist
b_duo|Вдвоём на одного|atk||c2 dmg7 pat1|an explorer with a machete and a white wolf attacking a stone brute from two sides
b_chain|Сорваться с цепи|atk||c2 dmg3 pb.atk2 pb.act1|a furious beast snapping an iron chain, links flying
b_wall|Встать стеной|def||c2 sh10 pb.sh14 pb.atk2|a root creature and an explorer standing shoulder to shoulder behind crossed branches
b_back|Второе рождение|def|spirit|c2 heal6 pb.rev.5|a ghostly wolf rising again from a circle of green light, explorer kneeling beside
b_rage|Звериная ярость|skl|roar|rare c2 pb.dbl8|a roaring beast with doubled burning red shadow behind it
b_moon|Полнолуние|def||rare c3 sh8 pb.gr2 pb.hp8|a huge full moon over ruins and a beast transforming into a giant version of itself
z_hunt|Охота на зверя|atk||c1 dmg5 vsp5|an explorer throwing a hunting spear at a beast that guards another person
z_net|Сеть на зверя|atk||c1 dmg2 weak1 pst|a heavy rope net falling over a shaggy beast mid-leap
z_leash|Сорвать поводок|atk||c2 dmg6 unb|a hand cutting a glowing leash between a beast and its shadowy master with a knife
z_smoke|Дымовая шашка|def||c2 sh9 weak1 aoe|a hissing yellow smoke canister on the ground, a beast and a man coughing behind the smoke
w_mine|Часовая мина|skl|blast|c2 bmb28 bn2 el=fire|a ticking brass clockwork mine half buried in the ground, a stone beast stepping near
w_fuse|Короткий фитиль|skl|fire|c1 bmb13 bn1 el=fire|an explorer throwing a bundle of dynamite with a very short burning fuse
w_echo|Эхо в ущелье|skl|spirit|rare c1 ech|an explorer shouting in a canyon, a translucent second copy repeating the same gesture
w_wire|Колючая проволока|def||c1 sh4 thr4|coils of barbed wire around an explorer's camp at dusk, a claw recoiling
w_brier|Живая изгородь|def||c2 sh10 thr7|a wall of thick thorny branches growing up to shield an explorer
w_trap|Стальной капкан|def||c1 sh4 trp4|a big steel bear trap hidden in the grass, a monstrous paw about to step in it
w_steal|Обчистить карманы|atk||c1 dmg3 stl7|a sly explorer snatching a shield from a surprised stone brute
w_coin|Орёл или решка|atk||c1 dmg15 coin6|a silver coin spinning in the air between an explorer and a beast, one side sun and the other side skull
w_dice|Бросок судьбы|atk||c2 dmg4 dice3|a large bone die rolling across a stone table, a monster watching nervously
w_deja|Дежавю|skl|spirit|c1 ret|an explorer seeing a ghostly image of themself doing the same thing a moment ago
w_allin|Выложиться до конца|atk||rare c0 dmg7 xen7|an exhausted explorer putting all their strength in one huge glowing hammer blow
w_habit|Набить руку|atk||c1 dmg3 gw3|an explorer training punches on a sack, several fading motion trails of the same punch
w_shell|Последняя пуля|atk||c2 dmg9 lst11|a single last bullet in an open palm, a beast silhouette behind
w_ice|Сковать руки|skl|frost|c2 weak1 ice1 dmg5 el=cold|ice crystals freezing a pair of clawed hands together
w_spark|Выпить искру|atk|storm|c2 dmg4 drn1 nx1 el=bolt|an explorer pulling a glowing electric spark out of a beast's chest into a glass bulb
w_life|Вторая жизнь|def|spirit|rare c3 sh8 sv x|an explorer kneeling, a warm candle flame glowing inside their chest in the dark
w_burst|Вскрыть нарыв|atk||c1 dmg3 det|a green glowing wound on a stone monster bursting open with bright light
w_rush|Разогнаться|def||c1 sh3 cb|an explorer running and sliding fast through ruins, motion blur, coat flying`;
const PACK_CD2=[];
for(const ln of PACK_NEW.trim().split('\n')){const[id,n,t,fx,x,en]=ln.split('|'),o={},C={n,t,c:1,d:{},en,b2:o};if(fx)C.fx=fx;
 for(const w of x.split(' ')){let m;if(w==='rare')C.rare=1;else if((m=w.match(/^(cl|el)=(.+)$/)))o[m[1]]=m[2].replace(/\+/g,' ');else if((m=w.match(/^pb\.([a-z]+)([\d.]+)$/)))(o.pb=o.pb||{})[m[1]]=+m[2];else if((m=w.match(/^([a-z]+)([\d.]+)?$/)))o[m[1]]=m[2]?+m[2]:1}
 if(o.pb)C.pb=1;CARDS[id]=C;CARDS[id+'_up']={...C,n:n+' +',up:1,base:id,img:id};PACK_CD2.push(id);RWD.push(id)}

/* ---------- легендарные карты ---------- */
// Не продаются, не попадают в обычные награды и в добычу дуэли. Выпадают с малым шансом после побед над боссами поручений
// и хозяевами глубоких лабиринтов (dkOffer в deck.js). У героя каждая — в одном экземпляре.
const PACK_LEG=`
L_swap|Обмен душ|skl|wraith|c3 x swp|two glowing souls, one pale blue and one blood red, swapping places between a wounded explorer and a giant monster
L_rewind|Отмотать время|def|spirit|c2 x rwd|a cracked brass pocket watch spinning backwards in midair, an explorer's wounds closing in a swirl of golden light
L_thief|Ловкость рук|skl||c1 pick draw1|a gloved hand stealing a glowing playing card right out of a monster's clawed hand
L_heart|Сердце Колосса|skl|spirit|c4 x chp sh10|a giant glowing stone heart beating inside ancient ruins, an explorer touching it as green light flows into them
L_chain|Цепная реакция|skl|storm|c2 spr|green poison and red blood chains branching from one monster to a whole pack, glowing like lightning
L_grave|Зов павших|skl|wraith|c3 rz|a fallen beast rising again from the ground wrapped in green spectral fog, an explorer raising a lantern
L_doom|Приговор|skl|wraith|c2 dm3 dmp.25|a huge spectral hourglass appearing above a terrified monster, sand almost run out
L_mirror|Зеркальный щит|def||c2 sh4 rf|a monster's claw striking a tall silver mirror shield and the blow bouncing back at the monster
L_boomer|Бумеранг|atk||c1 dmg8 bmr gw3|a carved bone boomerang spinning through fog, hitting a beast and flying back to the thrower's hand`;
const LEG=[];
for(const ln of PACK_LEG.trim().split('\n')){const[id,n,t,fx,x,en]=ln.split('|'),o={},C={n,t,c:1,d:{},en,b2:o,leg:1};if(fx)C.fx=fx;
 for(const w of x.split(' ')){let m;if((m=w.match(/^(cl|el)=(.+)$/)))o[m[1]]=m[2];else if((m=w.match(/^([a-z]+)([\d.]+)?$/)))o[m[1]]=m[2]?+m[2]:1}
 CARDS[id]=C;CARDS[id+'_up']={...C,n:n+' +',up:1,base:id,img:id};LEG.push(id);PACK_CD2.push(id)}

/* ---------- колодостроение: поле, секреты, подготовка, связки ---------- */
// id | имя | тип | эффект | действие | описание для картинки. Метка leg — легенда (не продаётся), rare — не продаётся. Ключи — в battle.js и battle-x.js.
// f_ — поле, x_ — секреты, j_ — подготовка (сработает в начале следующего хода), y_ — связки. pet=имя,картинка,здоровье,удар,стихия.
const PACK_X=`
f_bog|Разлить болото|skl|bog|c1 fld=bog wound2 el=poison|a glowing poisonous green swamp flooding across a field of ancient ruins, bubbles rising, an explorer standing on a stone
f_ember|Поджечь землю|atk|ember|c1 fld=ember dmg4 el=fire|cracked black ground glowing with lava veins and embers spreading across a battlefield
f_frost|Заморозить поле|atk|frost|c1 fld=frost dmg4 el=cold|a wave of ice racing over the ground, freezing grass and stones into a shining field
f_grove|Оживить рощу|def|grove|c1 fld=grove heal3|glowing vines, ferns and flowers rapidly growing over ruins around an explorer and a friendly beast
f_storm|Позвать грозу|atk|storm|c1 fld=storm dmg4 el=bolt|an explorer raising a metal staff as huge storm clouds swirl above and lightning strikes around
f_ruins|Поднять руины|def|ruins|c1 fld=ruins sh5|colossal carved stone pillars and walls rising from the ground around an explorer
f_fog|Впустить мглу|def|mist|c1 fld=fog sh4 el=mist|a thick rolling wall of pale fog pouring over a battlefield, faint silhouettes inside
f_feast|Сила места|atk|sigil|c1 dmg5 fon8|an explorer with glowing footprints drawing energy from the ground into a fist
f_root|Врасти в землю|def|grove|c1 sh5 fex2 draw1|roots wrapping around an explorer's boots, ground glowing with spiral signs
f_burst|Взорвать землю|atk|quake|c2 fbx10 aoe|the whole ground exploding upward in slabs of rock and light under a group of monsters
x_ambush|Засада|skl|secret|c1 sec=hit sd9 sw1|an explorer hidden in tall grass with a machete, a monster walking past unaware
x_vanish|Раствориться в тумане|skl|secret|c1 sec=hit min10 sca1|a monster's claw passing through an explorer who is dissolving into fog
x_return|Ответный знак|skl|secret|c2 sec=debuff srt1 cw4|a glowing spiral sign on an explorer's palm sending dark energy back to a monster
x_pit|Ложная тропа|skl|secret|c2 sec=third sd8 sk1 sz1|a monster falling through a path of leaves covering a deep pit
x_snare|Силки|skl|secret|c1 sec=pet sd18 sst1|a rope snare snapping shut around the leg of a small leaping beast
x_breath|На последнем дыхании|def|secret|c2 sec=low shl12 ssh8|a wounded kneeling explorer with a warm golden light igniting in the chest
x_mirror|Кривое зеркало|skl|secret|c1 sec=big scp1|a warped old mirror in a forest showing a monster's own spell being copied
x_grudge|Последнее слово|skl|secret|c1 sec=petdead spd2 sw3|the ghost of a fallen wolf leaping at a monster's throat, its master shouting behind
x_bell|Сторожевой колокол|def|secret|c1 sec=guard ssh7 sdr2|a small brass alarm bell on a string ringing in the fog at the edge of a camp
j_cliff|Обрушить утёс|atk|quake|c3 chn dmg56 big1.6|an enormous cliff collapsing on a giant monster, dust and boulders
j_guard|Разбудить стража|skl|sigil|c3 chn pet=Каменный_страж,dng-6,48,10,steel,2 csh10|a colossal stone guardian opening glowing eyes as an explorer finishes a chalk ritual circle
j_prayer|Долгая молитва|def|beam|c2 chn heal19 regen2 cl=all cw6 csh8|an explorer meditating inside a column of warm golden light falling from the sky
j_brew|Сварить зелье|skl|sigil|c1 chn en5 draw3 csh9|a bubbling cauldron over a campfire with glowing blue liquid, explorer adding herbs
j_plague|Вызреть чуме|skl|bog|c2 chn wound7 weak2 aoe el=poison|a huge pulsating glowing green mushroom about to burst its spores over monsters
j_thunder|Собрать грозу|atk|storm|c3 chn dmg36 big1.4 aoe fld=storm el=bolt|an explorer holding a ball of gathered lightning above their head, sky full of storm
y_steam|Паровой взрыв|atk|blast|c1 dmg6 syn=cold syd9 el=fire|a blast of white hot steam erupting where fire meets ice
y_ember|Раздуть угли|atk|ember|c1 dmg5 syn=fire sye1 el=fire|an explorer blowing on glowing coals that flare up into dancing sparks
y_venom|Смазать клинок|skl|bog|c1 env2|a machete blade being coated with thick glowing green venom
y_fort|Щит как молот|skl|quake|c1 shb70|an explorer slamming a big round shield into the ground, a shock wave spreading from it
y_heal|Кровь лекаря|skl|beam|c1 hlb1 heal3|healing golden light flowing into an explorer and at the same time burning a shadow monster
y_pack|Клич вожака|skl|roar|c1 pk1 draw1|an explorer blowing a carved horn, a big beast growing larger beside them
y_plan|Точный расчёт|skl|sigil|c0 dis2|an explorer drawing glowing geometric lines on a map with a compass
L_titan|Пробуждение Колосса|atk|quake|leg c4 chn x dmg90 big2.5 fld=ruins|a mountain sized ancient stone colossus rising from fog with glowing eyes, its fist coming down
L_core|Сердцевина тумана|def|sigil|leg c2 x fld=core sh10|a giant glowing spiral vortex of fog opening in the sky above ancient ruins, reality bending
L_pact|Договор с тенью|skl|secret|leg c2 x sec=death|a dying explorer shaking hands with their own living shadow under a pale moon
_sec|Секрет|skl|secret|c0|the back of a mysterious playing card: dark teal leather with one embossed golden spiral sigil glowing in the center, ornate golden border
v_chain|Цепная молния|atk|storm|c2 dmg7 chl2 el=bolt|a bolt of lightning leaping from one monster to the next in a zigzag chain across a dark field
v_fork|Раздвоенный разряд|atk|storm|c1 dmg4 chl1 el=bolt|a forked lightning bolt from an explorer's metal rod splitting into two and hitting two beasts
v_sky|Гнев небес|atk|storm|c3 dmg12 chl3 el=bolt|a storm sky tearing open with many linked lightning bolts striking a whole pack of monsters
v_over|Перегрузка|atk|storm|c2 dmg6 gel3 el=bolt|an explorer overcharged with electricity, sparks bursting from coils on their arms
v_lead|Гроза в ошейнике|atk|storm|c1 dmg4 chl1 pb.atk2 el=bolt|a huge wolf with an electric collar, lightning running over its fur as it bites
v_rod|Зверь-громоотвод|skl|storm|c1 draw1 pb.ch1|a big shaggy beast with a tall metal rod on its back catching lightning calmly
v_pack|Вожак и стая|atk|roar|c2 pbn1|a pack leader beast attacking together with three translucent copies of itself
v_home|Родная земля|skl|grove|c1 fpet pb.hp10|a beast stepping on the ground and the landscape around its paws changing into its native land
v_call|Зов земли|skl|sigil|c2 psf1|an elemental spirit creature rising out of glowing ground at an explorer's call
v_egg|Кладка|skl|grove|c1 egg draw1|a glowing cracked egg in a nest of roots with a small eye looking out
v_hide|Общая шкура|def||c1 sh4 pb.grd1 pb.hp10|an explorer and a big armoured beast back to back sharing one thick hide cloak
v_blood|Кровавый пир|skl||c1 pb.ls50 pb.atk2|a beast with glowing red eyes feasting, red light flowing from it to its master
v_evolve|Матереть|skl|aura|rare c3 pb.evo1|a beast evolving into a much larger armoured form inside a pillar of golden light
v_deep|Глубже в землю|skl|quake|c1 fdb draw1|glowing spiral roots of energy going deep under the ground beneath a battlefield, cross section view
v_pulse|Пульс земли|skl|quake|c1 fpl|a glowing circular shock wave pulsing out of the ground from an explorer's palm
v_hunt|Охота по следу|atk||c1 dmg3 pb.act1 fac|a beast leaping twice at a monster, two motion trails, explorer pointing the way
L_avatar|Воплощение поля|skl|sigil|leg c4 x psf2|a gigantic elemental avatar made of land, storm and roots towering over a battlefield
L_tempest|Вечная гроза|atk|storm|leg c3 x dmg8 fld=storm ffv ach el=bolt|an endless raging thunderstorm with a glowing eye in the clouds, chains of lightning everywhere
v_body|Грудью заслонить|def|quake|c1 pb.grd2 pb.hp8 sh3|a big loyal beast throwing itself in front of an explorer to take a monster's claw strike, shielding them with its body
e_fire|Огненная стрела|atk|fire|c1 dmg6 el=fire|an explorer launching a narrow blazing arrow of fire from an open palm
e_ball|Огненный шар|atk|blast|c2 dmg9 aoe el=fire|a roaring ball of fire exploding among a group of beasts
e_ice|Ледяное копьё|atk|frost|c1 dmg6 el=cold|a long sharp spear of ice flying at a stone brute, frost trail behind
e_blizz|Буран|atk|frost|c2 dmg5 weak1 aoe el=cold|a howling blizzard of ice shards sweeping over several monsters
e_bolt|Искровой разряд|atk|storm|c1 dmg6 el=bolt|bright electric sparks shooting from an explorer's fingertips into a beast
e_venom|Ядовитая стрела|atk|bog|c1 dmg3 wound2 el=poison|a glowing green venom dart dripping poison striking a monster
e_spore|Облако спор|atk|bog|c2 wound3 aoe el=poison|a spreading cloud of glowing green spores surrounding several creatures
e_mist|Рука мглы|atk|mist|c1 dmg4 sh4 el=mist|a giant ghostly hand of pale fog grabbing a monster
e_prism|Призма стихий|skl|sigil|c1 prm draw1|a crystal prism in an explorer's hand splitting light into fire, ice, lightning and poison beams
e_storm|Буря стихий|atk|blast|c3 dmg15 rx2 el=fire|a swirling vortex of fire, ice and lightning combined striking one huge monster`;
// стихийные заклинания: по 21 на стихию (f огонь, c холод, b молния, p яд, m туман). Круги и ответы — в spells.js
const PACK_SPELL=`
e_f01|Искра|atk|fire|c0 dmg3 el=fire|a single bright spark flying from fingertips
e_f02|Факельный бросок|atk|fire|c1 dmg5 fon4 el=fire|a burning torch thrown spinning at a beast
e_f03|Огненная плеть|atk|fire|c1 dmg4 wound1 el=fire|a long whip made of living flame lashing a monster
e_f04|Раскалённые когти|atk|fire|c1 dmg3 cmb3 el=fire|glowing red hot claw marks slashing through the air
e_f05|Жар в крови|atk|fire|c1 self3 dmg9 el=fire|an explorer whose veins glow orange with inner fire, burning fist
e_f06|Огненная стена|def|fire|c2 sh5 wal=fire whp16 el=fire|a tall wall of fire between an explorer and a charging beast
e_f07|Столб пламени|atk|fire|c2 dmg11 el=fire|a pillar of flame erupting under a stone monster
e_f08|Дыхание саламандры|atk|fire|rare c3 dmg13 aoe wound1 el=fire|a giant glowing salamander breathing fire over a pack
e_f09|Метеорит|skl|fire|rare c3 bmb34 bn2 el=fire|a burning meteor falling through dark clouds toward ruins
e_f10|Тлеющий уголёк|skl|fire|c1 bmb11 bn1 el=fire|a small glowing coal hidden in grass, smoke curling up
e_f11|Огненная птица|skl|fire|rare c3 pet=Огненная_птица,df-19,18,7,fire el=fire|a majestic bird made of fire landing on an explorer's arm
e_f12|Раздуть пламя|atk|fire|c1 dmg3 cir2 el=fire|an explorer blowing fire from cupped hands into a big flame
e_f13|Пепельный дождь|atk|fire|c2 dmg6 aoe weak1 el=fire|hot grey ash and embers raining over coughing monsters
e_f14|Последний уголь|atk|fire|c1 dmg5 cbd5 el=fire|one last glowing ember bursting into huge flame in a palm
e_f15|Инферно|atk|fire|rare c4 dmg20 aoe fld=ember el=fire|an enormous firestorm swallowing a whole valley of monsters
e_f16|Встречный огонь|atk|fire|c1 dmg6 rsp=back rv50 el=fire|two streams of fire colliding in midair, one pushed back
e_f17|Выжечь чары|atk|fire|c2 dmg9 rsp=stop rv2 el=fire|fire burning away glowing magic runes in the air
e_f18|Опалённый щит|def|fire|c1 sh7 rsp=cut rv12 el=fire|a round shield covered in flames blocking a strike
e_c01|Ледяная игла|atk|frost|c0 dmg3 el=cold|a tiny sharp needle of ice flying fast
e_c02|Морозный укус|atk|frost|c1 dmg3 weak1 el=cold|a wolf head made of frost biting a monster's arm
e_c03|Снежный ком|atk|frost|c1 dmg4 gw3 el=cold|a rolling snowball growing larger down a slope toward a beast
e_c04|Ледяная броня|def|frost|c1 sh8 el=cold|plates of clear ice forming armour over an explorer's jacket
e_c05|Ледяной кокон|def|frost|c2 sh11 hold el=cold|an explorer safe inside a translucent cocoon of ice
e_c06|Сковать льдом|atk|frost|c2 dmg7 ice1 el=cold|ice chains wrapping around a monster's arms
e_c07|Ледяная гробница|skl|frost|rare c3 stun1 x sh6 el=cold|a giant beast completely frozen in a block of ice
e_c08|Белая лавина|atk|frost|rare c3 dmg14 aoe el=cold|a massive avalanche of snow burying a group of monsters
e_c09|Град|atk|frost|c2 dmg6 dice2 el=cold|big hailstones smashing down on a stone brute
e_c10|Вечная мерзлота|atk|frost|c2 fld=frost weak1 dmg5 el=cold|ground cracking into deep blue permafrost under a monster
e_c11|Снежный голем|skl|frost|rare c3 pet=Снежный_голем,df-16,26,3,cold,2 el=cold|a big friendly golem of packed snow standing guard
e_c12|Замёрзший ручей|def|frost|c1 sh5 cir2 el=cold|a small stream freezing mid flow into beautiful ice swirls
e_c13|Хрупкость|skl|frost|c1 vuln2 el=cold|frost cracks spreading across a stone monster's chest
e_c14|Расколоть лёд|atk|frost|c2 dmg8 cbd7 el=cold|a pickaxe shattering a frozen monster into shards
e_c15|Ледниковый период|atk|frost|rare c4 dmg15 aoe weak2 el=cold|a colossal glacier rolling over ruins, monsters frozen
e_c16|Ледяное зеркало|def|frost|c1 sh6 rsp=back rv60 el=cold|a tall mirror of polished ice reflecting a fireball
e_c17|Заморозить чары|atk|frost|c2 dmg5 ice1 rsp=stop rv3 el=cold|a flying magic bolt frozen solid in midair
e_c18|Иней на доспехе|def|frost|c1 sh7 rsp=half el=cold|hoarfrost covering a coat, a claw sliding off it
e_b01|Статика|atk|storm|c0 dmg2 el=bolt|small static sparks between two fingers
e_b02|Электрошок|atk|storm|c1 dmg3 vuln1 el=bolt|a stunned beast with electricity crawling over its fur
e_b03|Шаровая молния|skl|storm|c2 bmb17 bn1 el=bolt|a glowing ball lightning floating silently toward a monster
e_b04|Разряд в землю|atk|storm|c1 dmg4 fon3 el=bolt|lightning striking the ground and spreading in glowing roots
e_b05|Магнитный щит|def|storm|c1 sh6 stl5 el=bolt|metal scraps swirling into a round magnetic shield
e_b06|Проводник|skl|storm|c1 draw1 nx1 el=bolt|copper wires glowing with current coiled around an explorer's hands
e_b07|Двойной разряд|atk|storm|c2 dmg5 chl2 el=bolt|two parallel lightning bolts leaping between beasts
e_b08|Гальванический удар|atk|storm|c2 dmg7 drn1 el=bolt|an electric punch with metal knuckles draining energy
e_b09|Громовой раскат|atk|storm|rare c3 dmg13 aoe el=bolt|a visible shock wave of thunder throwing monsters back
e_b10|Молния с ясного неба|atk|storm|rare c3 dmg23 el=bolt|a single huge lightning bolt from a clear blue sky hitting a brute
e_b11|Грозовая сова|skl|storm|rare c3 pet=Грозовая_сова,df-13,16,6,bolt pb.ch1 el=bolt|a large owl with crackling lightning feathers in flight
e_b12|Накопить заряд|skl|storm|c1 nx1 cir2 el=bolt|glass jars full of captured lightning glowing in a tent
e_b13|Короткое замыкание|atk|storm|c1 dmg4 lst7 el=bolt|a burst of sparks from crossed cables
e_b14|Замкнуть цепь|atk|storm|c2 dmg7 cbd6 el=bolt|an explorer connecting two metal poles, a bright arc closing between them
e_b15|Гнев бури|atk|storm|rare c4 dmg15 chl4 el=bolt|a storm spirit hurling a web of lightning over a battlefield
e_b16|Громоотвод|def|storm|c1 sh5 rsp=cut rv13 el=bolt|a tall metal rod planted in the ground catching lightning
e_b17|Сбить разрядом|atk|storm|c2 dmg8 rsp=stop rv2 el=bolt|a lightning bolt shooting down a flying magic projectile
e_b18|Ответный разряд|atk|storm|c1 dmg5 rsp=zap rv10 el=bolt|lightning jumping back from a struck explorer to the attacker
e_p01|Капля яда|skl|bog|c0 wound1 el=poison|one glowing green drop falling from a thorn
e_p02|Едкий плевок|atk|bog|c1 dmg2 wound2 el=poison|a jet of green acid hitting a stone shield
e_p03|Споровая ловушка|def|bog|c1 sh4 trp4 el=poison|a round mushroom about to burst under a monster's foot
e_p04|Кислотный дождь|skl|bog|c2 wound2 aoe vuln1 el=poison|green acid rain falling on armoured monsters
e_p05|Гниль|skl|bog|c2 wound4 el=poison|dark rot spreading over a monster's arm
e_p06|Паралич|skl|bog|c2 wound2 weak2 el=poison|a monster frozen stiff with green veins glowing
e_p07|Смертельная доза|skl|bog|rare c3 wound7 el=poison|a syringe-like thorn full of glowing green poison
e_p08|Вскрыть вены|atk|bog|c2 dmg6 pw1.5 el=poison|a poisoned curved blade striking a glowing green wound
e_p09|Тихая зараза|skl|bog|c1 chn wound6 el=poison|tiny glowing spores quietly growing on a sleeping beast
e_p10|Ядовитая кожа|def|bog|c1 sh4 thr4 el=poison|an explorer's coat covered in small poisonous spikes
e_p11|Грибной страж|skl|bog|c2 pet=Грибной_страж,df-2,18,1,poison,2 el=poison|a stout mushroom creature standing guard with crossed arms
e_p12|Рассадник|skl|bog|c1 wound1 cir2 el=poison|a log covered with rows of glowing green mushrooms
e_p13|Переварить|atk|bog|c2 dmg4 det heal5 el=poison|a giant carnivorous plant closing on a monster
e_p14|Лихорадка|atk|bog|c1 dmg3 wound1 cbw3 el=poison|a sick monster trembling with green steam rising
e_p15|Чумной ветер|skl|bog|rare c4 wound5 aoe weak1 fld=bog el=poison|a sweeping green plague wind over an entire field
e_p16|Противоядие|def|bog|c1 heal5 cl=wound cw3 rsp=cut rv10 el=poison|a hand holding a small vial of clear antidote with herbs
e_p17|Разъесть чары|skl|bog|c2 wound3 rsp=stop rv2 el=poison|green acid dissolving a floating magic circle
e_p18|Ядовитая кровь|atk|bog|c1 dmg3 wound1 rsp=ven rv4 el=poison|green blood splashing from a wound onto the attacker
e_m01|Дымка|def|mist|c0 sh3 el=mist|a thin veil of mist around an explorer
e_m02|Шёпот тумана|atk|mist|c1 dmg3 draw1 el=mist|ghostly mouths of fog whispering into a monster's ear
e_m03|Призрачный клинок|atk|mist|c1 dmg4 brk el=mist|a translucent sword of mist passing through a stone shield
e_m04|Облик тени|def|mist|c1 sh4 wrd1 el=mist|an explorer turning half into dark shadow
e_m05|Туманный двойник|skl|mist|c2 pet=Туманный_двойник,df-14,15,4,mist el=mist|a misty copy of an explorer stepping out of the fog
e_m06|Украсть дыхание|atk|mist|c2 dmg7 ls.5 el=mist|pale breath being pulled out of a monster into a hand
e_m07|Потеряться в тумане|def|mist|c2 sh8 draw1 el=mist|an explorer disappearing in thick white fog, beast searching
e_m08|Кошмар|atk|mist|c2 dmg5 weak1 vuln1 el=mist|a terrified monster surrounded by dark dreamlike faces
e_m09|Зов бездны|atk|mist|rare c3 dmg17 ls.4 el=mist|a dark whirlpool in the fog with pale hands reaching out
e_m10|Вуаль|def|mist|c1 sh4 nx1 el=mist|a silky veil of mist wrapping an explorer's shoulders
e_m11|Воронка душ|atk|mist|rare c3 dmg11 aoe stl8 el=mist|a spiral vortex of pale souls over a group of monsters
e_m12|Сгустить туман|def|mist|c1 sh3 cir2 el=mist|fog becoming thick and solid between two hands
e_m13|Эхо шагов|skl|mist|c1 ret el=mist|glowing footprints in the fog walking by themselves
e_m14|Пелена сомкнулась|def|mist|c2 sh8 cbs6 el=mist|two walls of fog closing together around an explorer
e_m15|Сердце тумана|atk|mist|rare c4 dmg15 aoe sh12 el=mist|a giant glowing heart of fog pulsing in the sky
e_m16|Раствориться|def|mist|c1 sh6 rsp=half el=mist|a claw passing harmlessly through an explorer made of mist
e_m17|Развеять чары|skl|mist|c2 draw2 rsp=stop rv3 el=mist|a magic spell scattering into harmless wisps of fog
e_m18|Забрать чары|def|mist|c2 sh4 draw1 rsp=take rv2 el=mist|a misty hand catching a glowing spell and closing around it
e_f19|Выпить жар|atk|fire|c1 dmg4 ls.5 el=fire|an explorer drawing streams of orange fire out of a beast's chest into their own open palm
e_f20|Пламя феникса|atk|fire|rare c3 dmg13 ls.6 el=fire|a burning phoenix diving through a monster and returning to a wounded explorer whose cuts glow and close
e_f21|Прожечь стену|atk|fire|c2 dmg8 wbr1 el=fire|a white hot jet of flame melting a round hole through a thick ice wall
e_c19|Холодные пальцы|atk|frost|c1 dmg4 ls.5 el=cold|pale frosted fingers touching a beast, blue life light flowing out of it along the arm
e_c20|Выстудить жизнь|atk|frost|c2 dmg8 ls.6 el=cold|a monster turning to frost while glowing warm mist leaves its mouth and flows to an explorer
e_c21|Ледяная стена|def|frost|c2 wal=ice whp22 el=cold|a tall thick wall of jagged blue ice blocks standing across a battlefield, seen from the front
e_b19|Перелить заряд|atk|storm|c1 dmg4 ls.5 el=bolt|a crackling lightning cord connecting a monster's heart to an explorer's copper gauntlet
e_b20|Живой ток|atk|storm|c2 dmg8 ls.6 el=bolt|an explorer with glowing veins pulling lightning out of a collapsing beast
e_b21|Грозовая сеть|def|storm|c2 wal=bolt whp14 el=bolt|a tall fence of crackling lightning bolts between metal posts across a battlefield, seen from the front
e_p19|Пиявки|atk|bog|c1 dmg3 wound1 ls.6 el=poison|a swarm of glowing green leeches clinging to a monster's leg in a swamp
e_p20|Кровавый цветок|atk|bog|c2 dmg5 pw1 ls.5 el=poison|a huge crimson carnivorous flower drinking from a wounded beast, its roots feeding an explorer
e_p21|Терновая стена|def|bog|c2 wal=thorn whp17 el=poison|a tall dense wall of twisted black thorn vines with long spikes across a battlefield, seen from the front
e_m19|Поцелуй мглы|atk|mist|c1 dmg4 ls.5 el=mist|a pale ghostly face of fog inhaling a bright wisp from a startled beast
e_m20|Вытянуть душу|atk|mist|c2 dmg6 ls1 el=mist|an explorer pulling a glowing translucent soul out of a monster with both hands
e_m21|Стена тумана|def|mist|c1 wal=mist whp10 el=mist|a tall solid wall of swirling pale green fog across a battlefield, seen from the front
h_stone|Каменная стена|def|quake|c2 wal=stone whp22|a tall wall of cyclopean carved stone blocks with a spiral sigil across a battlefield, seen from the front
h_barr|Баррикада|def|quake|c1 wal=stone whp10|a hasty barricade of crates, rocks and planks, explorers crouching behind it
h_ram|Таран|atk|quake|c2 dmg13 wbk3|a heavy wooden battering ram with an iron head smashing a stone wall to pieces
h_leap|Перемахнуть|atk||c1 dmg5 wby1|an explorer vaulting over a high wall with a machete in the air above a surprised beast
h_fix|Подпереть|def|quake|c1 sh4 wfx12|explorers propping up a cracked wall with beams and stones
h_fall|Обвалить стену|atk|quake|c1 dmg6 wbm1|an explorer pushing a huge wall so it topples onto a monster in a cloud of dust
h_perch|Из-за укрытия|atk||c1 dmg5 won5|an explorer aiming a flare gun through a gap in a stone barricade
h_bast|Бастион|def|quake|rare c3 wal=stone whp28 sh10|a massive round stone bastion rising around explorers under a stormy sky
h_take|Перетащить баррикаду|skl||rare c2 wtk1 draw1|two explorers dragging a spiked barricade away from confused monsters
h_sap|Заложить под стену|atk|blast|c1 dmg4 wbr1|an explorer lighting a fuse under a wall, the first stones already flying
h_leech|Жадный клинок|atk||c2 dmg8 ls.5|a curved machete with a dark red glowing edge drinking light from a wounded beast
h_feast|Кровавая жатва|atk||rare c3 dmg11 aoe ls.5|an explorer in a wide spinning slash with a glowing red scythe among several monsters, red light streaming back
`;
// «Отпор» (правила — counter.js): отдача щита, парирование, ответы на чары
const PACK_CTR=`
t_take|Принять на щит|def||c1 sh8 ka6|an explorer braced behind a big round metal shield as a beast's claw strikes it, the shield glowing amber from the blow
t_back|Отдать с лихвой|atk||c1 dmg6 kdm1.2|an explorer thrusting a glowing amber shield forward, stored force bursting out into a monster
t_wave|Волна отдачи|atk|quake|c2 dmg7 kdm1 aoe|a ring of amber force exploding from an explorer's shield, throwing back a whole pack of beasts
t_ring|Гулкий щит|def||c1 sh7 ktd8|a round bronze shield ringing like a bell, visible sound rings spreading in the fog
t_twice|Щит в щит|def||c1 shx14 hold|two overlapping shields locking together in front of a crouching explorer, sparks at the seam
t_blast|Взорвать щит|atk|blast|c2 dmg8 dsh1.3 dsx aoe|a shield shattering outward into hundreds of glowing shards toward several monsters
t_stand|Стоять насмерть|def|quake|rare c2 sh13 hold ka8|a lone explorer kneeling behind a tall shield, unmoved, while a giant stone fist crashes onto it
t_core|Накопленная сила|atk|quake|rare c3 dmg14 kdm1.8 big1.5|an explorer punching with a fist wrapped in blinding amber energy, a huge monster folding from the hit
t_par|Парирование|def||c1 sh8 par13|a machete blade deflecting a monster's claw at the last moment, bright sparks, close view
t_rip|Рипост|atk||c1 dmg7 rip11|a fast counter thrust with a blade past a beast's open guard, motion trail
t_eye|Выждать миг|skl||c0 par9|a close view of a calm explorer's narrowed eyes reflecting an attacking beast, blade held ready
t_std|Стойка ответа|skl||c1 sh7 rsx1|an explorer in a low guarded stance holding a fan of glowing cards behind the back, facing a monster in fog
t_void|Оборвать заклинание|atk||c2 dmg11 rsp=void rv4|a thrown iron dagger cutting a glowing magic circle in half, the spell collapsing into sparks
t_mir|Зеркало чар|def||c1 sh8 rsp=mirror rv100|a polished silver mirror shield throwing a violet magic beam back at a robed fog sorcerer
t_drink|Выпить чары|def||c1 sh7 rsp=drink rv50|an explorer raising a dark iron flask that sucks in a stream of glowing magic fire
t_sil|Печать молчания|skl|sigil|c1 dmg5 sil1 draw1|a glowing spiral seal closing over the mouth of a hooded fog sorcerer, floating runes going dark
t_circ|Разорвать круг|atk||c1 dmg7 cbr5|a boot and an iron rod breaking a glowing chalk magic circle on stone floor, light leaking out
t_hunt|Охотник на магов|atk||c1 dmg8 afs7|a grim explorer hunter with iron charms on the coat leaping at a robed fog sorcerer from the dark`;
for(const ln of (PACK_X+PACK_SPELL.trimEnd()+PACK_CTR).trim().split(/\r?\n/)){const[id,n,t,fx,x,en]=ln.split('|'),o={},C={n,t,c:1,d:{},en,fx,b2:o};if(id[0]==='e'&&id[1]==='_')o.spl=1;
 for(const w of x.split(' ')){let m;if(w==='rare')C.rare=1;else if(w==='leg')C.leg=1;else if((m=w.match(/^pb\.([a-z]+)([\d.]+)$/))){(o.pb=o.pb||{})[m[1]]=+m[2];C.pb=1}else if((m=w.match(/^pet=(.+)$/))){const p=m[1].split(',');o.pet={n:p[0].replace(/_/g,' '),art:p[1],hp:+p[2],atk:+p[3],el:p[4],...(p[5]?{grd:+p[5]}:{})}}else if((m=w.match(/^([a-z]+)=(.+)$/)))o[m[1]]=m[2].replace(/\+/g,' ');else if((m=w.match(/^([a-z]+)([\d.]+)?$/)))o[m[1]]=m[2]?+m[2]:1}
 CARDS[id]=C;PACK_CD2.push(id);if(id==='_sec')continue;CARDS[id+'_up']={...C,n:n+' +',up:1,base:id,img:id};if(C.leg)LEG.push(id);else RWD.push(id)}

/* ---------- карты вызова ---------- */
// Приспешник встаёт рядом с героем: на стороне он может быть только один, новый сменяет прежнего. Сила — от карты:
// имя карты | кто приходит | картинка | цена | здоровье | удар | стихия | что ещё умеет (wound рана, weak слабость, heal лечит хозяина, gr — удар растёт каждый ход, grd2 — заслоняет хозяина). Правила — в battle.js
const PACK_PETS=`
m_moth|Позвать мотылька|Лунный мотылёк|df-14|1|8|3|mist|
m_slug|Радужный слизень|Радужный слизень|df-19|1|12|1|poison|heal2
m_wolf|Белый волк|Белый волк|card-n_wolf|2|14|5|mist|
m_mole|Разбудить копателя|Слепой копатель|df-1|2|22|4|steel|
m_moss|Мшистый заступник|Мшистый заступник|dng-1|3|30|3|steel|grd2
m_miner|Поднять шахтёра|Соляной шахтёр|df-6|3|20|6|steel|
m_spider|Ледяной паук|Ледяной паук|df-17|3|15|3|cold|weak1
m_scorp|Соляной скорпион|Соляной скорпион|df-7|3|14|3|poison|wound1
m_honey|Медовар|Медовар|df-9|3|20|2|poison|heal3
m_root|Корневик|Корневик|df-0|4|36|4|poison|heal2
m_owl|Ночная сова|Ночная сова|df-13|4|22|7|bolt|
m_stoker|Кочегар без тени|Кочегар без тени|df-20|4|18|5|fire|wound1
m_yeti|Снежный старик|Снежный старик|df-16|5|38|10|cold|
m_larva|Вырастить личинку|Стеклянная личинка|df-10|1|10|1|poison|gr1
m_eel|Бумажный угорь|Бумажный угорь|df-4|2|10|2|mist|wound1
m_jelly|Чернильная медуза|Чернильная медуза|df-5|2|16|2|mist|weak1
m_shroom|Грибная матка|Грибная матка|df-2|4|14|1|poison|gr1 wound1
m_cent|Костяная многоножка|Костяная многоножка|df-22|3|14|3|mist|gr1
m_boiler|Живой котёл|Живой котёл|df-18|5|26|2|fire|gr2
m_crawl|Позвать ползуна|Песчаный ползун|dng-5|2|20|1|steel|grd2
m_guide|Поднять проводника|Замёрзший проводник|df-15|3|24|3|cold|grd2 weak1`;
for(const ln of PACK_PETS.trim().split('\n')){const[id,n,pn,art,c,hp,atk,el,x]=ln.split('|'),m=(x||'').split(' ').map(w=>w.match(/^([a-z]+)(\d+)$/)).filter(Boolean),C={n,t:'skl',c:1,d:{},pic:art,fx:'spirit',pet:{n:pn,art,c:+c,hp:+hp,atk:+atk,el,...Object.fromEntries(m.map(q=>[q[1],+q[2]]))}};CARDS[id]=C;CARDS[id+'_up']={...C,n:n+' +',up:1,base:id};RWD.push(id)}
