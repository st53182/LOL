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
  'a ghostly green will-o-the-wisp luring over a dark bog at night, a figure knee-deep in mud reaching out',
  'masked marauders in ragged expedition gear blocking a ravine path, looking threatening but not violent',
  'quicksand in a desert hollow, a rucksack sinking, ripples in the sand',
  'an ancient guardian construct of carved stone blocks and green-glowing seams awakening among ruins',
  'a magnetic storm over hills: strange green lightning striking lone trees, compass needles spinning, an expedition truck in the rain',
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
for k, d in ITEMS.items():
    add(f'item-{k}', '1:1', f'Item icon: {d}, centered on a plain softly lit warm neutral background, slight drop shadow, game inventory icon.', 256)

ARCHS = {
 'blade': 'a rugged wilderness guide and hunter, broad-shouldered man with a beard, machete on the belt, rifle sling, rolled-up sleeves, confident grin',
 'ranger': 'a woman bush pilot in a sheepskin-collared leather flight jacket with goggles pushed up, scarf, holding a field radio handset',
 'seer': 'a geologist and linguist scientist with glasses, notebook and rock hammer, khaki vest full of pockets, curious focused look',
 'bard': 'a charismatic reporter and photographer with a film camera and a portable cassette recorder, safari jacket, warm smile',
}
for k, d in ARCHS.items():
    add(f'arch-{k}', '3:4', f'Character portrait, waist-up, of an expedition member: {d}. Behind them a misty wild valley with distant carved monoliths.', 480)

add('cover', '16:9', 'Cover art for the board game: a small expedition convoy of boxy off-road trucks on a dirt track with a seaplane flying overhead, approaching a towering wall of fog; through a gap in the fog, a vast wild valley with cyclopean ruins and, far away, a colossal sleeping stone figure carved into the mountains. Epic sense of discovery.', 1200)

spec = {'set': 'world', 'model': 'google/gemini-3.1-flash-image', 'width': 720, 'jobs': jobs}
pathlib.Path('art/world.json').write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding='utf-8')
print(len(jobs), 'jobs')
