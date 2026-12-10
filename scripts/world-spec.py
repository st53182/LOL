# Описание полного набора картинок мира «неизведанные земли, 1978».
# Запуск: python scripts/world-spec.py  ->  art/world.json
import json, pathlib

WORLD = ('Setting: an alternate-history late 1970s in a parallel universe. Expeditions explore a newly discovered, uncharted land that lies beyond a wall of perpetual fog. '
 'Era details: canvas tents, khaki field clothes, boxy Western-style 4x4 expedition jeeps with round headlights, single-engine seaplanes, field radios with long antennas, film cameras, hand-drawn maps, kerosene lamps. '
 'The land is wild and beautiful but subtly wrong: cyclopean ruins of a non-human civilization, spiral sigils carved in stone, colours that shift in the fog, vast unseen things beneath the lakes. '
 'A sense of adventure and wonder with quiet cosmic dread, no gore. No cities, no buildings of any real country, no flags, no national symbols, absolutely no Soviet, Russian or Eastern-bloc vehicles, uniforms, caps or insignia.')
STYLE = ('Style: painterly gouache illustration for a premium cooperative adventure board game, bold readable shapes, warm faded 1970s film colours (ochre, teal, rust, olive) '
 'with eerie green accents in the mysterious parts, soft atmospheric fog, cinematic light.')
COMMON = ' Original world, absolutely no text, no letters, no numbers, no logos, no watermark, no border, no frame, no paper edge, image fills the canvas edge to edge.'
CREATURE = ' Any creature is an original design that does not resemble any known fictional monster (in particular not an octopus-headed humanoid).'
TILE = 'A square map tile viewed strictly top-down from directly above, like a hand-painted board game terrain tile, consistent overhead lighting from the top-left. '
TILE_END = ' No sky, no horizon, no people, no vehicles unless named. The terrain fills the whole square edge to edge.'
# для тайлов — отдельное описание мира без снаряжения экспедиций, иначе модель рисует лагерь на каждой клетке
TILE_WORLD = ('Setting: untouched wild land in a parallel universe, beautiful but subtly wrong: faint spiral sigils on old stones, colours that shift in the fog. '
 'Completely uninhabited: no tents, no camps, no vehicles, no trucks, no aircraft, no boats, no people, no animals unless named, no man-made objects unless named.')

jobs = []
def add(i, aspect, prompt, width, creature=False, world=None):
    jobs.append({'id': i, 'aspect': aspect, 'width': width, 'prompt': prompt + ' ' + (world or WORLD) + ' ' + STYLE + (CREATURE if creature else '') + COMMON})

TERRAIN = [
 ('dense ancient forest of giant conifers and tree ferns', ['a muddy expedition trail winding through it', 'a small stream with mossy boulders', 'a tiny clearing with a ring of mossy standing stones']),
 ('rolling meadow of tall golden grass and wildflowers', ['a lone twisted tree with long shadow', 'a lone mossy standing stone with a spiral carving', 'a small herd of strange long-necked grazing animals seen from above']),
 ('rugged rocky mountains with snow on the peaks', ['a high pass with a stone cairn', 'a small turquoise crater lake between ridges', 'a narrow ridge path along cliffs']),
 ('dry ochre badlands', ['cracked earth with huge ancient bleached bones', 'wind-carved rock pillars and small dunes', 'a dry riverbed with smooth pale stones']),
 ('misty swamp of dark pools, reeds and mossy hummocks', ['a rickety wooden boardwalk', 'half-sunken carved stone heads in the water', 'faintly glowing green spores over lily pads']),
 ('deep dark-teal lake water with gentle ripples and a little shoreline at one edge', ['a small rocky island with one pine', 'a few floating water lilies and a sunken carved stone', 'reeds and smooth rocks along the shore']),
 ('overgrown cyclopean ruins of huge grey stone blocks among moss and ferns', ['a broken monumental stair', 'a toppled colossal stone head', 'a round paved plaza with a faintly glowing spiral inlay']),
 ('rolling golden-orange desert sand dunes with sharp wind-sculpted crests', ['a half-buried ancient carved obelisk', 'rippled sand with a bleached giant ribcage', 'a tiny oasis pool with two palm-like trees']),
 ('open deep turquoise sea water seen from above with gentle swell and foam', ['a small sandy islet with a few palms', 'a sunken carved stone ring visible under the clear water', 'a coral reef and a submerged stone stair']),
]
for t, (base, vars_) in enumerate(TERRAIN):
    for v, extra in enumerate(vars_):
        add(f'tile-{t}-{v}', '1:1', TILE + f'Terrain: {base}, with {extra}.' + TILE_END, 512, world=TILE_WORLD)
add('tile-start', '1:1', TILE + 'The expedition base camp on a grassy lakeshore: several canvas tents, a tall radio antenna mast, two boxy off-road trucks, crates, a campfire, and a seaplane at a short jetty.' + TILE_END.replace(' no vehicles unless named', ''), 512)
add('tile-camp', '1:1', TILE + 'An abandoned wooden weather station hut in a small grassy clearing: a wind vane, a rain gauge, a stacked firewood pile and a glowing campfire, warm light from the window.' + TILE_END, 512)
add('tile-gate', '1:1', TILE + 'A colossal ancient stone gate set into a cliff face seen from above, part of a giant sleeping stone figure whose head and folded hands are carved into the mountain, three empty round sockets above the gate, mist around.' + TILE_END, 512, world=TILE_WORLD)

SCENES = {
 'dlg': [
  'an old keeper standing at the door of a lighthouse that stands in the middle of dry land far from any sea, pointing at the night sky full of strange stars',
  'a cheerful trader woman selling bottles and medical kits from the open back of a battered off-road truck, under a tarp, kerosene lamp',
  'a bearded hermit scientist in a patched lab coat cooking a strange soup over a campfire next to a tent full of instruments and jars',
  'a big former boxer turned wilderness guide, sleeves rolled up, challenging the viewer to arm wrestle on an upturned crate by a campfire',
  'a young naturalist kid with binoculars looking up sadly at an owl perched high in a tree in a misty forest',
  'a skinny comical self-appointed customs officer in a pith helmet with a homemade brass badge and a striped sash, holding a rubber stamp, standing at a striped barrier pole across a forest track in the fog',
  'a colourful talking parrot perched on the wing of a crashed old propeller plane overgrown with vines, looking mischievous',
  'a small travelling band playing saxophone, guitar and accordion around a campfire next to a parked old bus in a meadow at dusk',
  'a card sharp in a wide-brimmed hat shuffling three tin cups on a folding table at a misty crossroads, smiling slyly',
  'an old valve radio set on a rock glowing in the dark, with a faint translucent figure of a 1930s explorer forming in its glow',
 ],
 'dig': [
  'a half-sunken wrecked old seaplane in shallow water, an expedition member wading toward its cockpit',
  'an excavated burial mound with pottery shards and something metallic glinting deep in the trench, shovels and a sieve',
  'the entrance of an abandoned mine shaft in a hillside with old timber supports and rusted rails disappearing into darkness',
  'a gigantic skeleton of an unknown beast half-buried in a hillside, ribs arching overhead, someone brushing dust off a hidden cache between them',
  'the top of a carved stone column emerging from desert sand dunes, covered with eroded spiral symbols, a brush and a notebook beside it',
  'a long-abandoned 1930s expedition camp: torn canvas tents, a rusted stove, an old leather suitcase and a gramophone overgrown with moss',
 ],
 'art': [
  'the roots of an ancient giant tree gripping a carved stone casket covered with glowing runes',
  'a weathered colossal statue of a robed non-human figure with cupped stone hands holding something softly glowing',
  'the cockpit of a wrecked plane hanging in a tree, a sealed metal box visible inside, vines everywhere',
  'a dark grotto carpeted with bioluminescent moss that glows where it is touched, a small carved chest beneath it',
  'a nest high on a cliff with a bird made of brass and feathers guarding a shining object',
  'an explorer turned to stone holding a very non-stone glowing object in one outstretched hand, moss on his shoulders',
 ],
 'dng': [
  'a pack of wolves made of drifting fog with lamp-like eyes emerging between trees at night',
  'a hulking creature of living stone and lichen blocking a rope suspension bridge over a gorge',
  'a swarm of glittering glass-winged insects buzzing over a sunlit clearing',
  'a drowned prospector risen from a black bog at night, weeds for hair, empty eyes glowing green, reaching out with muddy hands',
  'masked marauders in ragged expedition gear blocking a ravine path, looking threatening but not violent',
  'a huge armoured burrowing beast the size of a truck erupting from desert sand, mandibles open, an explorer backing away',
  'an ancient guardian construct of carved stone blocks and green-glowing seams awakening among ruins',
  'tall silent figures in old 1930s expedition coats and hoods emerging from fog, smooth faces without features, surrounding a campfire',
 ],
 'evt': [
  'a green aurora rippling across the night sky over the misty valley, the fog thinning to reveal distant ruins',
  'an abandoned off-road truck with a broken wheel, its cargo crates half-open with supplies',
  'a glowing blue spring in a rocky hollow, steam and frost crystals around it',
  'a creeping yellow mist rolling down into a lowland valley, dead grass at its edge',
  'an old wooden signpost from a lost expedition with three arrows pointing into the fog, nailed with faded photographs',
  'a giant handprint carved into a cliff face, a hand of an explorer placed inside it matching perfectly',
  'a violent night storm with wind ripping canvas off tents, a lantern swinging',
  'a cheerful trader seaplane moored at a lake jetty with goods laid out on the dock',
 ],
 'ask': [
  'an old valve radio receiver alone on a table in an empty tent, its dial glowing, as if listening',
  'a tall dark monolith in fog whose carved glyphs seem to rearrange themselves',
  'a travelling hypnotist in a velvet coat holding a swinging pocket watch at a campfire',
  'a huge stone head half-sunk in a bog with its eyes open, moss on its brow',
 ],
}
for key, lst in SCENES.items():
    for k, s in enumerate(lst):
        add(f'{key}-{k}', '4:3', f'Scene illustration for an encounter card: {s}.', 720, creature=(key in ('dng', 'art', 'ask')))

QUESTS = [
 ('a young assistant cartographer with ink-stained fingers holding an unfinished map, worried, in a canvas tent full of maps', ['a torn abandoned cartographer tent with a rusty locked trunk, snakes in the grass around it']),
 ('a weary zoologist at a field research station, animals pacing restlessly in enclosures behind him, night', ['a cave lair where restless strange beasts circle a softly glowing stone']),
 ('a giant stone face carved into a cliff, its lips moving, mist drifting', ['a tall singing stone with holes like a flute on a windy hill, wind visible as streaks']),
 ('a confident bush pilot smuggler woman leaning on her seaplane, aviator jacket, smirking, crates of contraband', ['a huge three-trunked oak with notches carved in its bark and a buried chest between its roots']),
 ('an old fisherman without a boat mending a net on a lakeshore, a ruined ancient tower with a bell visible under the clear water behind him', ['a diver surfacing in a dark mountain lake beside a submerged ancient bell tower', 'an ancient stone bell tower on a hill with an empty bell frame, fog rolling below']),
]
for q, (giver, steps) in enumerate(QUESTS):
    add(f'q{q}-g', '4:3', f'Scene illustration for a quest card: {giver}.', 720, creature=(q == 2))
    for s, st in enumerate(steps):
        add(f'q{q}-s{s}', '4:3', f'Scene illustration for a quest card: {st}.', 720)

ITEMS = {
 'compass': 'an old brass pocket compass with an engraved lid',
 'rope': 'a coiled climbing rope with a steel carabiner',
 'fang': 'a talisman made of a large animal fang on a leather cord',
 'flute': 'a battered chrome harmonica',
 'lantern': 'a kerosene hurricane lantern glowing warm',
 'boots': 'a pair of tall rubber swamp boots',
 'gauntlet': 'a steel ice axe with a wooden handle',
 'ring': 'a silver locket medallion on a chain, slightly open',
 'potion': 'a canvas first aid kit with a red cross patch',
 'berries': 'a wrapped bar of chocolate in plain foil',
 'mirror': 'a jagged shard of black glass that reflects stars that are not there',
 'windblade': 'a machete forged from dark sky-metal with faint silver veins',
 'owlcloak': 'a hooded cloak woven from grey mist that is half transparent',
 'crown': 'a thin stone circlet carved with spirals, faintly glowing',
 'heart': 'a fist-sized heart-shaped stone that glows dimly from within like embers',
 'feather': 'a long iridescent feather that glows like a falling star',
 'north': 'a brass compass whose needle points straight up out of the dial',
 'selfmap': 'a folded paper map with lines that draw themselves in glowing ink',
 'helmet': 'a khaki pith helmet with a leather band',
 'goggles': 'a pair of vintage leather aviator goggles',
 'jacket': 'a rugged khaki field jacket with many pockets, folded',
 'flightjacket': 'a brown leather flight jacket with a sheepskin collar',
}
ITEMS.update({'deepheart': 'a fist-sized dark red crystal glowing from within, softly pulsing like a heart'})
ITEMS.update({'machete': 'a long machete in a worn leather sheath', 'shovel': 'a short folding entrenching shovel', 'crampons': 'a pair of steel ice crampons with straps', 'flaregun': 'an orange signal flare pistol', 'binoculars': 'old military field binoculars on a strap', 'poncho': 'a folded green military rain poncho', 'notebook': 'a thick field notebook with sketches and a pencil', 'loupe': 'a geologist hand loupe on a cord with a rock sample', 'camera': 'a 35mm film camera with a leather strap', 'hat': 'a wide-brimmed weathered felt hat', 'radio': 'a portable walkie-talkie radio with a long antenna', 'wolfcloak': 'a cloak of grey wolf fur that smokes like mist', 'silkwings': 'light boots with folded translucent silk wings at the heels', 'sunstone': 'a warm amber stone glowing like a tiny sun on a chain', 'shell': 'a spiral sea shell glowing faintly from within', 'bonemask': 'a pale mask carved from an unknown bone', 'g_moss': 'a clump of grey-green fog moss', 'g_resin': 'a lump of golden amber resin', 'g_bone': 'a bleached animal bone', 'g_iron': 'a pitted chunk of dark meteoric iron', 'g_spore': 'a small glass jar of softly glowing green spores', 'g_glass': 'a tiny vial of glittering star dust', 'g_battery': 'an old heavy brass-and-glass battery cell with copper terminals', 'g_quartz': 'a cluster of clear sand-coloured quartz crystals', 'g_scarab': 'an iridescent dark scarab chitin shell plate', 'g_nacre': 'a broken shell plate shining with mother-of-pearl', 'g_salt': 'a small linen bag of coarse white sea salt', 'g_kelp': 'a bundle of glowing blue-green sea kelp', 'meteor': 'a heavy blade forged from dark pitted meteoric iron', 'sporelamp': 'a glass lantern full of softly glowing green spores', 'resinmail': 'a vest of overlapping plates sealed with amber resin', 'starcharm': 'a glass vial amulet full of shimmering star dust', 'quartzlens': 'a brass headband with a large lens of clear desert quartz', 'scarabmail': 'armour made of iridescent dark scarab chitin plates', 'nacreshield': 'a round shield inlaid with shimmering mother-of-pearl', 'kelpboots': 'soft boots woven from glowing sea kelp', 'sundisk': 'a bronze sun disc on a handle blazing with captured sunlight', 'tidebell': 'a small greenish bronze bell covered in tiny barnacles', 'mirage': 'a small glass flask with a shimmering desert mirage swirling inside', 'pearl': 'a large black pearl glowing faintly', 'sleeperkey': 'a heavy key of dark stone whose bow is shaped like a glowing eye'})
for k, d in ITEMS.items():
    add(f'item-{k}', '1:1', f'Item icon: {d}, centered on a plain softly lit warm neutral background, slight drop shadow, game inventory icon.', 256)

ARCHS = {
 'blade': 'a rugged wilderness guide and hunter, broad-shouldered man with a beard, machete on the belt, rifle sling, rolled-up sleeves, confident grin',
 'ranger': 'a woman bush pilot in a sheepskin-collared leather flight jacket with goggles pushed up, scarf, holding a field radio handset',
 'seer': 'a geologist and linguist scientist with glasses, notebook and rock hammer, khaki vest full of pockets, curious focused look',
 'bard': 'a charismatic reporter and photographer with a film camera and a portable cassette recorder, safari jacket, warm smile',
 'keeper': 'a calm former lighthouse keeper in an old navy pea coat and knitted cap, weathered kind face, holding up a brass storm lantern with a warm steady flame',
}
for k, d in ARCHS.items():
    add(f'arch-{k}', '3:4', f'Character portrait, waist-up, of an expedition member: {d}. Behind them a misty wild valley with distant carved monoliths.', 480)

add('cover', '16:9', 'Cover art for the board game: a small expedition convoy of boxy off-road trucks on a dirt track with a seaplane flying overhead, approaching a towering wall of fog; through a gap in the fog, a vast wild valley with cyclopean ruins and, far away, a colossal sleeping stone figure carved into the mountains. Epic sense of discovery.', 1200)

CARDS = {
 'strike': 'an expedition member delivering a hard punch at a lunging fog creature',
 'guard': 'an explorer crouching behind a raised wooden supply crate, bracing against a blow',
 'smash': 'a powerful overhead machete chop cracking a stone creature',
 'roar': 'a bearded hunter roaring a battle cry so loud the mist is blown back',
 'hack': 'a lightning-fast machete slash leaving a curved trail of light',
 'fury': 'close-up of a hunter with burning determined eyes clenching a fist, adrenaline aura',
 'dash': 'a pilot sprinting forward and striking in a blur of motion',
 'dodge': 'a pilot rolling aside as a huge claw misses by inches',
 'loop': 'a small seaplane looping low and diving at a monster',
 'boost': 'a hand pushing a seaplane throttle lever forward, engine roaring with flame',
 'weakspot': 'a scientist pointing through a magnifying glass at a glowing crack on a stone creature',
 'reckon': 'a scientist scribbling fast calculations in a notebook, glowing diagrams in the air',
 'reagent': 'a scientist hurling a glass vial of bubbling green reagent',
 'analysis': 'a scientist behind a field table of instruments, data sheets swirling like a shield',
 'flash': 'a reporter firing a camera flashbulb that blinds a creature with white light',
 'talk': 'a reporter calmly talking with raised open hands to a menacing beast',
 'scoop': 'a reporter photographing a monster while newspaper sheets fly like blades',
 'inspire': 'a reporter strumming a guitar at a campfire, warm golden light healing a wounded friend',
 'parley': 'an explorer offering a small gift to a strange towering creature in a tense negotiation',
 'c_compass': 'a hand holding a brass compass whose needle points along a glowing path',
 'c_rope': 'a thrown lasso rope snaring the limb of a creature',
 'c_fang': 'a glowing fang talisman with a spectral wolf spirit around it',
 'c_flute': 'an explorer playing a harmonica, glowing musical notes healing the air',
 'c_lantern': 'a kerosene lantern flaring bright into the eyes of a recoiling creature',
 'c_boots': 'tall swamp boots leaping quickly across mossy hummocks',
 'c_gauntlet': 'a steel ice axe striking hard into a stone creature with sparks',
 'c_ring': 'a silver locket opening with a soft lucky glow',
 'c_helmet': 'an explorer ducking under a blow, sparks glancing off a pith helmet',
 'c_goggles': 'aviator goggles reflecting a glowing weak spot of a monster',
 'c_jacket': 'a thick field jacket absorbing a heavy blow',
 'c_flightjacket': 'a grinning pilot in a sheepskin flight jacket standing brave in the wind',
 'c_mirror': 'a shard of black glass reflecting a strike back at a creature',
 'c_windblade': 'a dark sky-metal machete spinning in a whirlwind of leaves',
 'c_owlcloak': 'a figure dissolving into a cloak of grey mist',
 'c_crown': 'a stone circlet glowing with spirals as a creature freezes mid-step',
 'c_heart': 'a glowing heart-shaped stone releasing a pulsing shockwave',
 'c_feather': 'a falling star streaking down onto a monster',
 'c_north': 'a compass needle pointing straight up releasing a burst of golden energy',
 'c_selfmap': 'a glowing map drawing itself and showing a safe path',
 'ally_blade': 'a hunter companion stepping in front with a raised machete',
 'ally_ranger': 'a pilot companion distracting a monster with a red signal flare',
 'ally_seer': 'a scientist companion shouting a hint and pointing at a weak spot',
 'ally_bard': 'a reporter companion cheering, warm light around the team',
}
CARDS.update({'feint': 'an explorer feinting left while a creature lunges at empty air', 'c_machete': 'a machete cutting a path through tangled vines toward a beast', 'c_shovel': 'a folding shovel swung like a weapon, also raised as a shield', 'c_crampon': 'an explorer bracing on ice crampons against a heavy blow', 'c_flare': 'a red signal flare exploding in front of a recoiling creature', 'c_scout': 'an explorer spotting a weakness through binoculars from a hill', 'c_poncho': 'an explorer sheltering under a rain poncho as claws scrape off it', 'c_notes': 'a scientist flipping a field notebook to a sketch of the very creature in front of them', 'c_photo': 'a camera flash freezing a lunging creature mid-air', 'c_radio': 'an explorer shouting into a walkie-talkie as allies arrive in the fog', 'c_wolf': 'a spectral grey wolf made of mist biting twice', 'c_glide': 'an explorer leaping high on silk-winged boots over a monster', 'c_sun': 'a beam of golden sunlight from an amber stone healing a friend and scorching a creature', 'c_song': 'a spiral shell singing, sound waves making a creature stagger', 'c_mask': 'a pale bone mask glaring, a creature freezing in fear', 'c_meteor': 'a meteoric iron blade striking with a trail of falling-star sparks', 'c_spore': 'a cloud of glowing green spores bursting around a creature', 'c_resin': 'a wall of hardened amber resin catching a blow', 'c_star': 'starlight dust swirling and healing a wounded explorer', 'rite_mist': 'a priest of the fog raising hands as healing mist swirls', 'spirit_hunt': 'a spirit hunter with a ghostly beast companion striking', 'storm_call': 'a storm caller summoning a lightning bolt from a dark cloud onto a creature', 'c_lens': 'a quartz lens focusing a beam of light on a weak spot', 'c_chitin': 'iridescent chitin plates locking into a wall with spikes', 'c_nacre': 'a mother-of-pearl shield flashing and deflecting a blow', 'c_kelp': 'an explorer gliding aside on slippery glowing kelp', 'c_sundisk': 'a bronze sun disc blasting a creature with noon sunlight', 'c_bell': 'a bronze bell ringing, a wave of sea sound stunning creatures', 'c_mirage': 'an explorer dissolving into a desert mirage as a blow passes through', 'c_pearl': 'a black pearl glowing with deep sea light revealing a weakness', 'c_key': 'a stone key singing, creatures falling asleep around it', 'c_heart': 'a glowing heart-shaped stone releasing a pulsing shockwave', 'c_feather': 'a falling star streaking down onto a monster', 'c_north': 'a compass needle pointing straight up releasing a burst of golden energy', 'c_selfmap': 'a glowing map drawing itself and showing a safe path', 'c_boots': 'tall swamp boots leaping quickly across mossy hummocks', 'c_ring': 'a silver locket opening with a soft lucky glow', 'c_jacket': 'a thick field jacket absorbing a heavy blow', 'c_flightjacket': 'a grinning pilot in a sheepskin flight jacket standing brave in the wind', 'c_windblade': 'a dark sky-metal machete spinning in a whirlwind of leaves'})
CARDS.update({'k_ward': 'a lighthouse keeper raising a brass storm lantern whose warm light forms a protective dome against a lunging shadow beast', 'k_vigil': 'a lighthouse keeper standing guard all night by a campfire, lantern raised, shadow creatures held back at the edge of the light', 'k_flash': 'a lighthouse keeper opening a lantern shutter, a blinding beam like a lighthouse ray stunning a creature', 'k_steady': 'a lighthouse keeper striking a creature with a heavy iron lantern hook, steady and precise', 'ally_keeper': 'a companion lifting a lantern beside a wounded explorer, warm light closing his wounds', 'c_deep': 'a glowing heart-shaped red crystal pulsing warm light around an explorer in a dark cave'})
# заклинания посвящённых и карты-находки по площади
CARDS.update({
 'sp_blizzard': 'an explorer in a fur-lined parka raising a lightning-scarred iron rod as a howling blizzard of snow and ice shards sweeps over a pack of fog creatures, icicles bursting from the ground beneath them, cold blue light',
 'sp_firewave': 'an explorer sweeping an arm forward as a roaring wall of orange fire rolls across the ground and engulfs several shadowy creatures at once, embers and smoke in the fog',
 'sp_veil': 'a priest-like explorer with ribbons on the wrists raising both hands as pale glowing mist rises around three companions like a protective shroud, soft green-white light',
 'sp_wraiths': 'translucent violet wraiths shaped from fog streaming from the outstretched hands of an explorer and swirling around several enemies, eerie purple glow',
 'sp_wolves': 'three ghostly glowing cyan spirit wolves leaping out of the fog past a hunter with a bone necklace and lunging at creatures',
 'sp_howl': 'a hunter with a bone necklace howling to the sky beside a beast-skull totem, a ring of orange shockwave and fiery spirit energy spreading over the companions around',
 'r_dynamite': 'a bundle of red dynamite sticks with a sparking fuse flying through the air toward a group of creatures, the start of a huge explosion of fire and dust',
 'r_kerosene': 'a glass bottle of kerosene with a burning rag smashing on rocks, a splash of fire spreading over several creatures',
 'r_sweep': 'an explorer spinning with a machete in a wide circular slash, a bright arc of motion cutting through several creatures around',
 'r_spark': 'a field radio battery with crackling wires releasing a chain of blue electric arcs that jump between several creatures',
})
for k, d in CARDS.items():
    add(f'card-{k}', '4:3', f'Illustration for a combat card: {d}. Dynamic action, dramatic composition, readable at small size.', 360, creature=True)

SCN = {
 'veh-airship': 'an old patched airship moored to a tall wooden mast on a grassy hill, explorers repairing its envelope, crates of tools',
 'veh-sub': 'a small round 1970s research submarine under a tarp at a wooden pier on a misty lake, explorers with batteries and tools',
 'travel-airship': 'a patched expedition airship flying high above a sea of fog toward golden desert dunes on the horizon, sunrise, wide cinematic view',
 'travel-lift': 'an old iron mine cage descending on steel cables down a vast dark shaft, sparks and lantern light, far below a warm glow of an underground world with glowing mushrooms and crystals',
 'travel-sub': 'a small round research submarine gliding underwater past ancient sunken carved stones toward the shadows of islands above, light rays through water',
 'totem-priest': 'a tall grey stone pillar wrapped in decayed ribbons in still white mist, an expedition member kneeling before it',
 'totem-hunter': 'a huge skull of an unknown beast on a tall pole above a ring of bones and a fire pit',
 'totem-storm': 'an iron mast melted by lightning on a bare hill, the air crackling, hair standing on end',
 'trade-0': 'a log trading post of prospectors with storehouses, a boat pier and a shop porch with goods, kerosene lamps',
 'obs-0': 'a collapsed ancient observatory dome of stone open to the stars, six carved symbols on the floor and three empty sockets',
 'beacon-0': 'a rusty radio beacon mast on the edge of the fog with a generator shed and a transmitter under canvas',
 'sec-desert': 'a bottomless ancient stone well in the desert at night, carved steps spiralling down into faint golden light',
 'sec-isles': 'a drowned lighthouse rising from the sea, its lamp room above water glowing green, waves around it',
 # дилеммы: тяжёлый выбор, тихая драма без жестокости
 'dil-0': 'a cold river ford at dusk: a worried mother on a rock holding a feverish little girl wrapped in a blanket, and a short distance away a surveyor in a khaki jacket with a splinted leg sitting on a boulder, an open first-aid kit with a single glass vial between them',
 'dil-1': 'a calm barefoot boy of about eight in a white shirt sitting on top of a stone cairn by a trail in thick fog, his face softly blurred like a long-exposure photo, and at the edge of the fog a tall faceless figure in a tattered 1930s storm jacket waiting, its face smooth like a river stone',
 'dil-2': 'inside a timber-propped mine tunnel a vein of ore glowing green in the rock wall, prospectors with kerosene lamps and pickaxes staring at it, a plain unmarked wooden crate with a few red sticks beside it, thick fog creeping in from the tunnel mouth',
 'dil-3': 'a small stranded caravan of three exhausted prospectors among orange desert dunes under a white sun, a fallen pack camel, nearly empty canvas water bags, one of them holding out a hand-drawn map',
 'dil-4': 'a shimmering heat mirage above a cracked pale salt flat: a ghostly column of 1930s explorers in storm jackets walking toward a colossal stone gate that is not really there, the bearded leader turning to look back at the viewer',
 'dil-5': 'a wrecked boxy expedition jeep in the shadow of a desert dune, a mechanic in oil-stained overalls sitting beside a wooden crate of engine parts and airship gears, looking up pleadingly',
 'dil-6': 'a lighthouse on a sea cliff at night in thick fog, an old woman keeper with her hand on the unlit lamp, far below a small fishing boat lost among dark reefs, and a huge faint shape beneath the dark water',
 'dil-7': 'a drowned man in a decayed 1930s expedition wool sweater sitting peacefully in shallow turquoise water among rocks, pale and calm, holding a large black pearl in his cupped hands and gazing at it',
 'dil-8': 'an abandoned island radio room: an old valve radio receiver glowing orange, a reel-to-reel tape recorder with turning reels, headphones on the desk, a window onto foggy sea',
 # решения на время и загадка на двоих
 'urg-0': 'a rockslide starting on a steep mountain trail, boulders tumbling down through dust, and below on the path an unaware prospector leading a pack mule, an explorer in khaki sprinting toward him',
 'urg-1': 'a towering wall of sand rolling over a desert caravan track, an abandoned water cart, a young girl camel driver pulling at a fallen camel, explorers running toward her',
 'urg-2': 'an overturned wooden pearl-diving boat in cold choppy turquoise water between rocky islands, two men clinging to the hull, a hand reaching up from the waves, a coil of rope on the shore',
 'duo': 'a waist-high ancient standing stone in fog carved with four abstract glowing spiral and triangle sigils (pure geometric shapes, absolutely no letters, no digits, no writing), beside it an open leather diary with sketches lying on a rock, two explorers kneeling and pointing at the stone',
 # вторая глава сезона
 'dil-9': 'a smooth round shaft opening in a mossy valley floor where fog has retreated, warm air shimmering above it, a consortium drilling crew in khaki overalls with a drilling rig and plain wooden crates beside it, an old prospector sitting alone on a rock holding a field radio',
 'dil-10': 'inside a rough timber trading post at dusk: a neat courier in a grey raincoat holding an official paper over a table, a weary bearded river guide sitting silently in the corner by a kerosene lamp, a small boy peeking through the doorway',
 'dil-11': 'a warm smooth stone glowing faintly by a misty forest stream, an explorer kneeling with an ear pressed to it, and on the far bank a tall faceless figure in a tattered 1930s storm jacket holding a lit lantern, its face smooth like a river stone',
 'dil-12': 'an abandoned seaplane mooring on a foggy lake: a wooden pylon with a note pinned to it by a knife, and a gaunt angry woman in a patched cook apron and old coat walking out of the fog toward the viewer',
 # личные истории героев
 'pl-blade-0': 'a hunting knife with a stacked-leather handle lying on top of a stone cairn by a mountain trail in fog, clean and freshly sharpened',
 'pl-blade-1': 'a night campfire of rough hunters in khaki, one grey-bearded older man looking up, a string of small brass tags hanging from his belt, rifles leaning on a log',
 'pl-blade-2': 'a tall faceless man in a worn hunter jacket standing at the edge of fog, his face smooth like a river stone, holding out a small smooth pebble on his open palm',
 'pl-ranger-0': 'a field radio in a tent at night, headphones and a glowing dial, a pilot logbook and an old family photo of a pilot beside a cargo plane',
 'pl-ranger-1': 'the wreck of a 1960s twin-engine cargo plane overgrown with moss on a mountain slope, open wooden crates holding brass cylinders, a leather logbook on the pilot seat',
 'pl-ranger-2': 'a pilot alone at a field radio at dawn holding a leather logbook, choosing, a seaplane on a lake outside the tent',
 'pl-seer-0': 'charcoal formulas, diagrams and calculations written on the wall of ancient cyclopean ruins, a scientist with glasses holding a lamp up to them',
 'pl-seer-1': 'a long handwritten list in charcoal on a ruined stone wall at night, a lantern on the ground, a stick of charcoal left on the ledge',
 'pl-seer-2': 'a faceless figure wearing round glasses with one cracked lens, standing in ancient ruins and holding out a piece of charcoal, its face smooth like a river stone',
 'pl-bard-0': 'a reporter in a tent developing film, hanging photo prints showing a camp at night with tall faceless silhouettes standing in a ring around it facing outward',
 'pl-bard-1': 'a typewriter on a camp table with a blank folded paper slip pinned beside it (no writing visible), two stacks of manuscript pages, a film camera and a kerosene lamp',
 'pl-keeper-0': 'a brass storm lantern standing on a boulder by a foggy trail at dusk, glass polished, flame burning steadily, no people',
 'pl-keeper-1': 'a tall figure in an old navy pea coat walking a slow circle around a sleeping tent camp at night carrying a lantern, seen from a tent opening, fog all around',
 'pl-keeper-2': 'a tall faceless figure in an old lighthouse keeper pea coat at the edge of fog holding out a lit brass lantern handle-first to an expedition member, its face smooth like a river stone',
 'pl-bard-2': 'a reporter speaking into a field radio microphone at night, holding a thick folder of typed pages, distant campfires burning on dark hills',
}
for k, d in SCN.items():
    add(k, '16:9' if k.startswith('travel') else '4:3', f'Scene illustration: {d}.', 960 if k.startswith('travel') else 720)


# Цельные карты земель: одна картинка на всю карту 6×8, раскладка совпадает с LAND в data.js
MAPHEAD = ('A single continuous hand-painted map of a whole region for a premium board game, seen strictly from directly above (orthographic top-down, no perspective, no horizon). '
 'Portrait 3:4. Imagine the picture divided into 6 columns and 8 rows (do not draw any grid): place terrain exactly as described, with smooth natural transitions between all areas, '
 'roads, rivers and paths flowing continuously across the whole picture. Rich detail at every spot so any small square cut from it looks good on its own. '
 'No text, no labels, no letters, no compass, no frame, no border, no grid lines; the land fills the canvas edge to edge. ')
MAPS = {
 'map-valley': 'A wild valley. Rows 1–2: a rugged snowy mountain range across the top; in the top centre (columns 3–4, row 1) a colossal ancient stone gate carved into the cliff, with overgrown cyclopean ruins of huge grey stone blocks just below it (columns 3–4, row 2). Mountains continue down the right edge (columns 5–6, rows 1–3). Columns 1–2, rows 2–5: dense ancient dark-green conifer forest. Columns 3–4 from row 3 down to the bottom: golden meadows of tall grass. A deep-teal lake slightly right of centre (columns 4–5, rows 3–5), fed by a stream from the mountains. Column 6, rows 4–6: dry ochre badlands with pale rocks and bones. Bottom-left corner (columns 1–2, rows 5–8): a misty dark swamp with reeds and pools. Bottom-right corner (columns 5–6, rows 7–8): forest. A winding dirt road starts at a small expedition base camp with tents at the bottom (column 3, row 8), runs north through the meadows, past the lake shore and up to the stone gate at the top.',
 'map-desert': 'A vast desert. Columns 1–2, rows 1–2: rocky reddish mesas and cliffs. Columns 5–6, rows 1–2: a huge half-buried ruined city of a non-human civilization with broken towers and spiral carvings. Columns 3–4, rows 3–4 and column 5, rows 5–7: cracked pale badlands with giant bleached bones. Columns 1–2, rows 5–6: half-buried ancient ruins in the sand. Everywhere else: sweeping golden-orange sand dunes with sharp wind-sculpted crests, one small oasis with palms. A caravan trail of wooden stakes winds from a tall airship mooring mast at the bottom (column 3, row 8) up north through the dunes to the ruined city.',
 'map-isles': 'An archipelago in a deep turquoise sea. A larger island top-left (columns 2–3, rows 2–3) with golden meadows and a patch of dark forest. A small grassy island on the right (column 5, rows 3–4). An island in the centre-left (columns 3–4, row 5) with a misty swamp. A small island at the left edge (column 1, rows 6–7). An island at the bottom-right (columns 5–6, rows 7–8) with meadows, a few trees and a wooden pier with a small round research submarine moored at it (column 5, row 8). Shallow coral reefs and sunken carved stone ruins visible under clear water between the islands, deep dark water elsewhere, white foam along the shores.',
}
MAPS['map-under'] = ('A vast underground world beneath a sleeping stone colossus, lit by glowing blue mushrooms and pale crystals. '
 'Rows 1–2, columns 1–2 and the bottom row corners: clusters of huge pale-blue crystals. Columns 3–4, rows 1–2: cyclopean ruins of a non-human civilization carved into the cavern rock, giant stone steps. '
 'Column 6 and column 1 rows 4–6: forests of giant glowing violet-blue mushrooms. A warm dark underground river flows from the top centre (columns 3–4, row 3) down through column 4 to the bottom right (columns 5, rows 6–7). '
 'Everywhere else: dark rocky cave floor with stalagmites, rubble and old mine rails. At the bottom (column 3, row 8): an iron mine cage on cables at the foot of a vertical shaft with a little lantern light. '
 'Dark but readable, rich detail, eerie and beautiful.')
for k, d in MAPS.items():
    add(k, '3:4', MAPHEAD + d, 1440, world=TILE_WORLD)

spec = {'set': 'world', 'model': 'google/gemini-3.1-flash-image', 'width': 720, 'jobs': jobs}
pathlib.Path('art/world.json').write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding='utf-8')
print(len(jobs), 'jobs')
