// Звуки боя (ElevenLabs, генерация звуковых эффектов) → public/sfx/<id>.mp3.
// Короткие: удар, щит, лечение, заклинания, рык врага, победа. Какой звук когда звучит — public/js/sfx.js.
// node scripts/gen-sfx.js [--force] [--only=id1,id2]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
for (const l of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); }
const KEY = process.env.ELEVEN_API_KEY; if (!KEY) { console.error('нет ELEVEN_API_KEY в .env'); process.exit(1); }
const FORCE = process.argv.includes('--force'), ONLY = ((process.argv.find(a => a.startsWith('--only=')) || '').slice(7)).split(',').filter(Boolean);
const G = ', clean isolated sound effect for a fantasy video game, no music, no voice';
const SFX = {
  card: ['a single paper playing card flicked and slapped onto a wooden table, crisp and short', .5],
  hit: ['punchy melee impact on a creature, heavy thud with a short crunch' + G, .7],
  slash: ['fast blade slash, sharp metallic swish' + G, .6],
  heavy: ['crushing heavy blow, deep boom impact with small debris' + G, 1],
  shield: ['magic shield raised, short metallic clang with a shimmering energy hum' + G, 1],
  heal: ['gentle magical healing chime with warm rising sparkles' + G, 1.3],
  buff: ['war drum hit with a surge of fierce energy, power up' + G, 1],
  debuff: ['dark curse spell, low eerie whoosh with a hiss' + G, 1],
  poison: ['acid poison sizzle with bubbling hiss' + G, 1],
  stun: ['stunning blow, bright ringing ping with a dizzy whoosh' + G, 1],
  frost: ['freezing blizzard spell, howling icy wind gust then ice crystals forming and cracking' + G, 2],
  fire: ['roaring wave of fire rushing across the ground, big whoosh and crackling flames' + G, 2],
  storm: ['lightning strike, sharp electric crackle and a close thunder crack' + G, 1.6],
  blast: ['dynamite explosion, deep boom with debris falling and rumble' + G, 1.8],
  sweep: ['wide spinning blade swing, big airy whoosh' + G, .8],
  spirit: ['ghostly spirit wolves rushing past, ethereal howl and whoosh' + G, 1.6],
  wraith: ['eerie ghostly wraiths, whispering shriek and dark whoosh' + G, 1.6],
  mist: ['soft mystical mist spell, airy shimmering whoosh with gentle chimes' + G, 1.4],
  roar: ['fierce tribal war shout with a deep drum boom, rallying cry' + G, 1.3],
  foe: ['monster claw swipe attack with a short growl' + G, .8],
  ult: ['huge monster roar charging a devastating attack, deep and menacing' + G, 1.8],
  break: ['stone armor cracking and shattering into pieces' + G, 1],
  win: ['short triumphant victory sting, brass and drums, heroic', 2.5],
  lose: ['short somber defeat sting, low strings fading with a soft drum', 2.5]
};
(async () => {
  const dir = path.join(root, 'public/sfx'); fs.mkdirSync(dir, { recursive: true }); let n = 0;
  for (const [id, [text, dur]] of Object.entries(SFX)) {
    if (ONLY.length && !ONLY.includes(id)) continue;
    const f = path.join(dir, id + '.mp3'); if (fs.existsSync(f) && !FORCE) continue;
    const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_96', { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify({ text, duration_seconds: dur, prompt_influence: .55 }) });
    if (!r.ok) { console.error(id + ': ' + r.status + ' ' + (await r.text()).slice(0, 200)); continue; }
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); n++; console.log('+ ' + id);
  }
  console.log('готово файлов:', n);
})().catch(e => { console.error(e.message); process.exit(1); });
