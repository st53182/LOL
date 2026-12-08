// Портреты героев: рисует модель изображений через OpenRouter по облику и надетым вещам.
// Облик и снаряжение приходят как коды из списков, текст запроса собирается здесь,
// поэтому произвольный текст от игрока в запрос к модели не попадает.
const crypto = require('crypto');

const OR_KEY = process.env.OPENROUTER_API_KEY || '';
const MODEL = process.env.PORTRAIT_MODEL || 'google/gemini-3.1-flash-image';
const MOCK = process.env.STORY_MOCK === '1';
const DAILY_LIMIT = +process.env.PORTRAIT_DAILY_LIMIT || 60;
const IP_HOURLY = +process.env.PORTRAIT_IP_HOURLY || 8;
const enabled = () => !!OR_KEY || MOCK;

const WORLD = 'Setting: an alternate-history late 1970s in a parallel universe; expeditions explore an uncharted wild land beyond a wall of perpetual fog, with cyclopean ruins and spiral sigils carved in stone. No flags, no national symbols, no Soviet or Eastern-bloc uniforms or insignia.';
const STYLE = 'Style: painterly gouache illustration for a premium cooperative adventure board game, bold readable shapes, warm faded 1970s film colours (ochre, teal, rust, olive) with eerie green accents, soft atmospheric fog, cinematic light.';
const COMMON = ' Original character, absolutely no text, no letters, no numbers, no logos, no watermark, no border, no frame.';

const ARCH = {
  blade: 'a rugged wilderness guide and hunter with a machete sheath on the belt',
  ranger: 'a bush pilot',
  seer: 'a geologist and linguist scientist holding a field notebook',
  bard: 'a reporter and photographer with a film camera on a strap',
};
const LOOK = {
  sex: { f: 'a woman', m: 'a man' },
  age: { y: 'in their twenties', m: 'in their forties', o: 'in their sixties' },
  skin: { 1: 'very fair skin', 2: 'light skin', 3: 'olive skin', 4: 'brown skin', 5: 'deep dark skin' },
  hair: { short: 'short', long: 'long', braid: 'braided', curly: 'curly', bald: '' },
  hc: { black: 'black', brown: 'dark brown', red: 'red', blond: 'blond', grey: 'grey' },
  ex: { glasses: 'round glasses', scar: 'a small scar on the cheek', freckles: 'freckles', beard: 'a beard', tattoo: 'a small spiral tattoo on the wrist' },
};
// Должно совпадать с описаниями в public/js/data.js (поле en).
const GEAR = {
  compass: 'an old brass pocket compass in one hand', rope: 'a coiled climbing rope with a carabiner',
  fang: 'a fang talisman on a leather cord around the neck', flute: 'a chrome harmonica on a cord around the neck',
  lantern: 'a glowing kerosene hurricane lantern', boots: 'tall rubber swamp boots', gauntlet: 'a steel ice axe',
  ring: 'a silver locket medallion on a chain', helmet: 'a khaki pith helmet', goggles: 'aviator goggles pushed up on the head',
  jacket: 'a rugged khaki field jacket with many pockets', flightjacket: 'a brown leather flight jacket with a sheepskin collar',
  mirror: 'a jagged shard of black glass reflecting impossible stars', windblade: 'a machete of dark sky-metal with faint silver veins',
  owlcloak: 'a hooded half-transparent cloak woven from grey mist', crown: 'a thin stone circlet carved with faintly glowing spirals', machete: 'a long machete in a worn leather sheath', shovel: 'a short folding entrenching shovel', crampons: 'steel ice crampons strapped to the boots', flaregun: 'an orange signal flare pistol', binoculars: 'military field binoculars on a strap around the neck', poncho: 'a green military rain poncho', notebook: 'a thick field notebook full of sketches', loupe: 'a geologist loupe on a cord and a canvas hat', camera: 'a 35mm film camera on a strap around the neck', hat: 'a wide-brimmed weathered felt hat', radio: 'a portable walkie-talkie radio with a long antenna', wolfcloak: 'a cloak of grey wolf fur that smokes like mist', silkwings: 'light boots with folded translucent silk wings at the heels', sunstone: 'a warm amber stone glowing like a tiny sun on a chain', shell: 'a spiral sea shell that hums softly', bonemask: 'a pale mask carved from an unknown bone', meteor: 'a heavy blade forged from dark pitted meteoric iron', sporelamp: 'a glass lantern full of softly glowing green spores', resinmail: 'a vest of overlapping plates sealed with amber resin', starcharm: 'a glass vial amulet full of shimmering star dust', quartzlens: 'a brass headband with a large lens of clear desert quartz', scarabmail: 'armour made of iridescent dark scarab chitin plates', nacreshield: 'a round shield inlaid with shimmering mother-of-pearl', kelpboots: 'soft boots woven from glowing sea kelp', sundisk: 'a bronze sun disc on a handle, blazing with captured sunlight', tidebell: 'a small greenish bronze bell on a cord', mirage: 'a small glass flask with a shimmering desert mirage swirling inside', pearl: 'a large black pearl glowing faintly in an open palm', sleeperkey: 'a heavy key of dark stone on a cord, its bow shaped like a glowing eye',
  heart: 'a heart-shaped stone glowing like embers on a chain', feather: 'a glowing iridescent star feather tucked in the hair',
  north: 'a brass compass whose needle points straight up', selfmap: 'a folded map whose lines draw themselves in glowing ink',
};
const pick = (map, v, d) => (Object.prototype.hasOwnProperty.call(map, v) ? map[v] : d);

function buildPrompt(b) {
  const l = b.look || {};
  const hair = l.hair === 'bald' ? 'a shaved head' : `${pick(LOOK.hc, l.hc, 'dark brown')} ${pick(LOOK.hair, l.hair, 'short')} hair`;
  const ex = (Array.isArray(l.ex) ? l.ex : []).map(x => LOOK.ex[x]).filter(Boolean).slice(0, 3);
  const gear = (Array.isArray(b.gear) ? b.gear : []).map(g => GEAR[g]).filter(Boolean).slice(0, 6);
  return `Character portrait, waist-up, facing the viewer, of an expedition member: ${pick(ARCH, b.arch, ARCH.blade)}; ` +
    `${pick(LOOK.sex, l.sex, 'a woman')} ${pick(LOOK.age, l.age, 'in their thirties')}, ${pick(LOOK.skin, String(l.skin), 'light skin')}, ${hair}` +
    `${ex.length ? ', with ' + ex.join(' and ') : ''}. ` +
    `Clearly visible gear: ${gear.length ? gear.join('; ') : 'simple khaki field clothes'}. ` +
    `Behind them a misty wild valley with distant carved monoliths. The person must match the description exactly. ${WORLD} ${STYLE}${COMMON}`;
}

const ipHits = new Map();
let day = new Date().toDateString(), dayCount = 0;
function allow(ip) {
  const now = Date.now(), today = new Date().toDateString();
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= DAILY_LIMIT) return 'Художник устал: дневной лимит портретов исчерпан.';
  const list = (ipHits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= IP_HOURLY) return 'Слишком много портретов за час. Попробуйте позже.';
  list.push(now); ipHits.set(ip, list); dayCount++;
  return null;
}

// 1×1 серый пиксель для проверочного режима
const MOCK_IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN0cOD4DwADBgGAtE5GXQAAAABJRU5ErkJggg==';

async function generate(body, ip) {
  if (!enabled()) throw new Error('Портреты не настроены на сервере.');
  const why = allow(ip);
  if (why) { const e = new Error(why); e.status = 429; throw e; }
  if (MOCK) return { img: MOCK_IMG };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 120000);
  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + OR_KEY, 'Content-Type': 'application/json', 'X-Title': 'Tumanny Kompas portrait' },
      body: JSON.stringify({ model: MODEL, modalities: ['image', 'text'], image_config: { aspect_ratio: '3:4' }, messages: [{ role: 'user', content: buildPrompt(body) }] }),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error('OpenRouter ' + r.status + ': ' + ((j && j.error && j.error.message) || 'ошибка'));
    const msg = j.choices && j.choices[0] && j.choices[0].message;
    const url = msg && msg.images && msg.images[0] && msg.images[0].image_url && msg.images[0].image_url.url;
    if (!url || !/^data:image\/(png|jpeg|webp);base64,/.test(url)) throw new Error('Модель не вернула картинку.');
    if (j.usage) console.log(`[портрет] ${MODEL}${j.usage.cost != null ? ', $' + j.usage.cost : ''}`);
    return { img: url };
  } finally { clearTimeout(timer); }
}

// Хранилище уже уменьшенных портретов (JPEG до 200 КБ), чтобы их видели другие игроки комнаты.
// Живёт в памяти: после перезапуска сервера владелец загружает портрет снова при следующем входе.
const store = new Map();
function save(dataUrl) {
  const m = typeof dataUrl === 'string' && dataUrl.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('Нужен JPEG.');
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length > 200 * 1024 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('Неверная картинка.');
  const id = crypto.createHash('sha1').update(buf).digest('hex');
  store.delete(id); store.set(id, buf);
  while (store.size > 500) store.delete(store.keys().next().value);
  if (persist) persist(id, buf).catch(() => {});
  return id;
}
let persist = null;
const setPersist = fn => { persist = fn; };
const get = id => (/^[a-f0-9]{40}$/.test(id) ? store.get(id) : null);

module.exports = { generate, enabled, save, get, setPersist };
